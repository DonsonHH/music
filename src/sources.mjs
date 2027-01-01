import {connect} from 'node:net';
import {MusicDL,smallText,sourceNames,CoverSignatures} from './upstream.mjs';
import {audioLevels} from './music-rules.mjs';
import {request as httpRequest} from 'node:http';
import {Readable} from 'node:stream';

const platforms=Object.keys(sourceNames);
export const qualities=['auto',...Object.keys(audioLevels)];
export function preferences(params){
  const quality=params.get('quality')||'high',priority=params.get('priority')||'auto';
  return {
    quality:qualities.includes(quality)?quality:'high',
    priority:platforms.includes(priority)?priority:'auto',
    fallback:params.get('fallback')!=='0',clean:params.get('clean')!=='0',short:params.get('short')!=='0'
  };
}

// The private daemon can live entirely outside the host's TCP namespace.
// Convert its Unix socket response to the same streaming interface as fetch().
export function socketRequest(socketPath,url,init){
  return new Promise((resolve,reject)=>{
    const route=typeof socketPath==='string'?{socketPath,agent:false}:{
      createConnection(){
        if(!socketPath?.broker||!/^[a-f0-9]{32}$/.test(socketPath.id))throw Error('未配置独立音源');
        const conn=connect({path:socketPath.broker});
        conn.write(socketPath.id+'\n');
        return conn;
      }
    };
    const req=httpRequest({...route,path:url.pathname+url.search,method:init.method,
      headers:{...init.headers,Host:url.host,Connection:'close'},signal:init.signal},res=>{
      const code=res.statusCode;
      if(code<200||code>=300&&code<400){res.destroy();reject(Error('Unexpected redirect'));return}
      const body=[204,205,304].includes(code)?null:Readable.toWeb(res);
      if(!body)res.resume();
      resolve(new Response(body,{status:code,headers:res.headers}));
    });
    req.on('error',reject);req.end(init.body);
  });
}

export function sources({upstream,ownerUpstream,ownerSocket,ownerSession,memberBroker,memberSource}){
  if(!ownerSocket&&new URL(upstream).port===new URL(ownerUpstream).port)throw Error('站主与访客必须使用独立音源');
  function pool(base,cookie,socket,retryTransient=true){
    const clients=new Map();
    const levels=new Map(),checking=new Map();
    let renditions=new Map(),lyricHolds=new Map(),knownQQ=new Map();
    let checks=[];
    let coverSignatures=new CoverSignatures();
    function reset(){
      for(const job of checking.values())job.controller.abort();
      checking.clear();levels.clear();
      renditions=new Map();lyricHolds=new Map();knownQQ=new Map();
      clients.clear();coverSignatures.retire();
      // In-flight calls from the previous login must not refill this cache.
      coverSignatures=new CoverSignatures();
    }
    return {
      audio:0,covers:0,lyrics:0,
      retireLevels(source){
        for(const [key,entry] of levels)if(entry.value.source===source)levels.delete(key);
        for(const [key,job] of checking)if(job.source===source){
          checking.delete(key);
          job.controller.abort();
        }
      },
      async trackLevels(client,track,signal,trace,refresh,revision,cachedOnly=false){
        signal.throwIfAborted();
        const key=JSON.stringify([track.source,track.remoteId,track.duration,track.extra,revision]);
        const now=Date.now(),cached=levels.get(key);
        if(cached?.until>now&&(!refresh||cached.meta.reason==='limited')){
          Object.assign(trace,cached.meta,{cached:true,remainingMs:cached.until-now});
          return cached.value;
        }
        if(cachedOnly)return;
        let job=checking.get(key);
        if(!job){
          checks=checks.filter(t=>now-t<60000);
          if(checking.size||checks.length>=12){
            trace.kind='busy';
            throw Object.assign(Error('音质检查繁忙，请稍后重试'),{status:429});
          }
          checks.push(now);
          const controller=new AbortController(),meta={};
          job={source:track.source,controller,users:0,meta,result:client.inspectLevels(track,controller.signal,meta)};
          checking.set(key,job);
          job.result.then(value=>{
            if(controller.signal.aborted||checking.get(key)!==job)return;
            if(levels.size>=48)levels.delete(levels.keys().next().value);
            // Per-profile memory only. Partial checks are short-lived and
            // binding changes retire this provider's entries and in-flight work.
            levels.set(key,{value,meta,until:Date.now()+(value.state==='ready'&&!meta.reason?86400000:12000)});
          },()=>{});
        }else trace.shared=true;
        job.users++;
        let cancel;
        try{
          const aborted=new Promise((_,reject)=>{
            cancel=()=>reject(signal.reason);
            signal.addEventListener('abort',cancel,{once:true});
          });
          const value=await Promise.race([job.result,aborted]);
          Object.assign(trace,job.meta);
          return value;
        }finally{
          signal.removeEventListener('abort',cancel);
          if(--job.users===0){
            if(checking.get(key)===job)checking.delete(key);
            if(signal.aborted)job.controller.abort();
          }
        }
      },
      get(params){
        const config=preferences(params);
        const key=JSON.stringify(config);
        const existing=clients.get(key);
        clients.delete(key);
        if(clients.size>=8)clients.delete(clients.keys().next().value);
        const client=existing||new MusicDL(base,cookie,{...config,socket,transport:socketRequest,coverSignatures,retryTransient,renditions,lyricHolds,knownQQ});
        clients.set(key,client);
        return client;
      },
      async requireAnonymous(client,signal){
        const check=AbortSignal.any([signal,AbortSignal.timeout(2500)]);
        const r=await client.request('cookies',{},check);
        const state=JSON.parse(await smallText(r,256000));
        if(!state||typeof state!=='object'||Array.isArray(state)||Object.values(state).some(Boolean)){
          reset();
          throw Object.assign(Error('匿名音源暂不可用'),{status:503});
        }
      },
      reset
    };
  }
  function member(id){
    if(!/^[a-f0-9]{32}$/.test(id))throw Error('用户标识无效');
    // Tests and single-machine development may inject a separate per-user fixture.
    if(memberSource){
      const base=memberSource(id);
      if(!base||[upstream,ownerUpstream].some(u=>new URL(u).port===new URL(base).port))throw Error('需要独立的用户音源');
      return pool(base,'',null);
    }
    return pool('http://127.0.0.1:37784/music','',{broker:memberBroker,id});
  }
  return {guest:pool(upstream,'',null,false),owner:pool(ownerUpstream,ownerSession,ownerSocket),member};
}
