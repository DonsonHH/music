import {stat} from 'node:fs/promises';
import {join,extname} from 'node:path';
import {sendFile} from './files.mjs';
import {relay} from './upstream.mjs';

const fail=(status,message)=>{throw Object.assign(Error(message),{status})};
const slots={audio:8,covers:24,lyrics:6};
const validTake=/^[a-zA-Z0-9_-]{1,40}$/;

export async function serveMedia(req,res,kind,track,context){
  const {root,library,personal,pool,params,signal,json}=context;
  const file=track.file&&join(track.source==='studio'?join(root,'starter','audio'):join(library.folder,'files'),track.file);
  const dl=pool.get(params);
  // Keep the chosen rendition with this play, including its Range requests
  // and lyrics. A later play or another tab may try the original source again.
  const take=personal&&params.get('take');
  if(take&&!file&&kind!=='cover'&&validTake.test(take)){
    track={...track,originalId:track.id,id:track.id+'@'+take};
    const prior=params.get('resumeOf');
    if(kind==='audio'&&prior&&prior!==take&&validTake.test(prior)&&!params.has('retry')&&
       (!req.headers.range||/^bytes=0+-/.test(req.headers.range))){
      dl.resumeRecording(track,prior);
    }
  }
  if(kind==='quality'){
    if(file)return json(res,{source:track.source,tiers:[],state:'original'});
    const active=dl.active(track);
    if(active.preview||dl.details(track).preview)return json(res,{source:active.source,tiers:[],state:'preview'});
    const trace=context.trace.info;
    Object.assign(trace,{stage:'resolver',source:active.source});
    const grant=()=>context.accounts.inspectionGrant(active.source);
    const revision=grant();
    if(revision===null){
      trace.kind='unconfirmed';
      return json(res,{source:active.source,state:'unknown',tiers:[]});
    }
    let levels;
    try{levels=await pool.trackLevels(dl,active,signal,trace,params.has('refresh'),revision,params.get('cached')==='1')}
    catch(e){
      if(signal.aborted||grant()!==revision){trace.kind='stale';fail(409,'平台连接已变化，请重试')}
      throw e;
    }
    context.requireUser();
    if(grant()!==revision)fail(409,'平台连接已变化，请重试');
    if(!levels)return json(res,{source:active.source,state:'uncached',tiers:[]});
    const latest=dl.active(track);
    if(latest.source!==active.source||latest.remoteId!==active.remoteId)fail(409,'播放音源已变化');
    if(latest.preview||dl.details(track).preview){
      trace.kind='preview';
      return json(res,{source:latest.source,tiers:[],state:'preview'});
    }
    if(levels.state!=='ready')trace.kind=levels.state;
    if(personal)res.setHeader('X-Music-Levels-Version',context.accounts.inspectionVersion());
    if(trace.cached&&levels.state==='ready')res.setHeader('X-Music-Levels-TTL',String(trace.remainingMs));
    // A rate limit or timeout can leave a usable but incomplete subset.
    // It may be displayed now, never remembered as a whole day's ladder.
    return json(res,trace.reason&&levels.state==='ready'?{...levels,partial:true}:levels);
  }
  let preload;
  if((kind==='active'||kind==='audio')&&params.has('preload')){
    const id=params.get('preload');
    if(!file||!/^\d{1,10}(-\d{1,10})?$/.test(id))fail(404,'仅站内文件支持音频预加载');
    const key=track.id+'@'+id;
    const reads=pool.filePreloads??=new Map();
    preload=reads.get(key);
    if(kind==='active'){
      if(!preload)fail(409,'预加载已失效，请重新播放');
      preload.started.abort();
    }else if(!req.headers.range)fail(416,'预加载需要分段读取');
    else if(!preload){
      // An evicted continuation must fall back to a normal read, never block or prefetch the tail.
      if(!/^bytes=0+-\d*$/.test(req.headers.range))fail(416,'预加载已失效');
      if(reads.size>=16){
        const available=[...reads].find(([,entry])=>!entry.waiting);
        if(!available)fail(429,'预加载繁忙');
        reads.delete(available[0]);
      }
      preload={duration:track.duration,started:new AbortController()};
      reads.set(key,preload);
    }
  }
  if(kind==='active'){
    if(!file)return json(res,dl.details(track));
    return json(res,{source:track.source,format:extname(file).slice(1).toUpperCase(),bytes:(await stat(file)).size,failed:false});
  }
  if(kind==='cover'&&!track.image)fail(404,'没有封面');
  if(kind==='lyrics'&&file)return json(res,{lrc:track.lrc||''});
  if(kind==='audio'&&file)return sendFile(req,res,file,true,signal,preload);
  if(kind==='audio'&&req.headers.range&&!/^bytes=(?:\d{1,14}-\d{0,14}|-\d{1,14})$/.test(req.headers.range))fail(416,'范围无效');
  const slot=kind==='cover'?'covers':kind;
  if(pool[slot]>=slots[slot])fail(429,'音源请求繁忙，请稍后再试');
  pool[slot]++;
  try{
    if(!personal)await pool.requireAnonymous(dl,signal);
    if(kind==='lyrics'){
      const budget=params.get('supplementMs');
      if(budget!==null&&(!/^[1-9]\d{0,3}$/.test(budget)||Number(budget)>3800))fail(400,'歌词等待时间无效');
      // Capture the provider when the request starts. Another rendition may
      // already have taken over by the time a slow lyric response returns.
      const source=personal?dl.active(track).source:undefined;
      if(context.trace&&source&&source!==track.source)context.trace.info.actual=source;
      try{return json(res,{lrc:await dl.lyrics(track,signal,budget===null?undefined:Number(budget)),source})}
      catch(e){
        if(e.retryAfter>0)res.setHeader('Retry-After',String(Math.ceil(e.retryAfter/1000)));
        if(context.trace&&['TimeoutError','AbortError'].includes(e.name)&&!signal.aborted)context.trace.info.kind='timeout';
        throw e;
      }
    }
    if(kind==='cover')return await relay(await dl.cover(track,signal),res,req.method==='HEAD',true,signal);
    const requested=personal&&params.get('retry');
    const retry=requested==='manual'?'manual':requested===dl.active(track).source;
    const trace=context.trace;
    if(trace)trace.info.stage='media';
    const stream=await dl.stream(track,req.headers.range,signal,retry,params.get('retryId'),trace);
    if(trace){
      const actual=dl.active(track).source;
      if(actual!==track.source)trace.info.actual=actual;
      const initial=!req.headers.range||/^bytes=0+-/.test(req.headers.range);
      if(stream.status===416)trace.info.kind='range';
      else if(actual!==track.source&&initial)trace.info.kind='fallback';
      else if(trace.info.retried)trace.info.kind='recovered';
      trace.started(req.method==='HEAD'?0:stream.status);
    }
    const opened=dl.observed.get(track.id);
    return await relay(stream,res,req.method==='HEAD',false,signal,()=>{
      // A later seek may already have succeeded or received a refusal.
      if(dl.observed.get(track.id)===opened&&!dl.failures.has(track.id))dl.markFailure(track,trace?.ref,{interrupted:true});
      trace?.finish(stream.status,'interrupted');
    });
  }finally{pool[slot]--}
}
