import {randomBytes} from 'node:crypto';
import {lstatSync,readFileSync,openSync,writeFileSync,closeSync,renameSync,unlinkSync} from 'node:fs';
import {join} from 'node:path';
import {sourceNames} from './music-rules.mjs';

const browse=new Set(['mine','detail','search','charts','chart','recommend','category','categories','link','match']);
const operations=new Set([...browse,'audio','lyrics','status','bindings','playback','quality','download','platform','qrStart','qrPoll']);
const clientKinds=new Set(['network','gateway','invalid','render','challenge','offline','interrupted']);
const mediaKinds=new Set(['playing','network','offline','invalid','interrupted','unavailable']);
const kinds=new Set([...clientKinds,'opening','playing','timeout','rejected','response','missing','unavailable','slow','partial','fallback','recovered','range','preview','unconfirmed','unknown','expired','checked','lists','cancelled','cooldown','busy','stale']);
const stages=new Set(['browser','site','resolver','media']);
const reasons=new Set(['limited','timeout','upstream','resolve','missing','denied','slow','network','invalid','range','preview']);
const source=x=>typeof x==='string'&&Object.hasOwn(sourceNames,x)?x:'all';
const status=x=>Number.isInteger(x)&&x>=100&&x<=599?x:0;
const duration=x=>Number.isFinite(x)?Math.min(180000,Math.max(0,Math.round(x))):0;
const reference=()=>randomBytes(6).toString('hex');
const fail=(n,msg)=>{throw Object.assign(Error(msg),{status:n})};

// The same projection feeds the private desktop and the service journal.
// No paths, query strings, cookies, identities or provider replies enter it.
export function diagnostics(write,folder){
  const history=[],submissions=new WeakMap(),mediaSubmissions=new WeakMap(),plays=new WeakMap();
  const capacity=1024;
  const file=folder&&join(folder,'diagnostics.json'),maxAge=7*86400000;
  let windowStart=0,count=0,flushTimer,expiry,dirty=false,closed=false;
  // Only the server-generated reference survives this profile's memory.
  function play(profile,take,create=false,resumeOf){
    if(typeof take!=='string'||!/^[a-zA-Z0-9_-]{1,40}$/.test(take))return;
    let recent=plays.get(profile);
    if(!create||recent?.has(take))return recent?.get(take);
    if(!recent)plays.set(profile,recent=new Map());
    const id=recent.get(resumeOf)||reference();
    if(recent.size>=128)recent.delete(recent.keys().next().value);
    recent.set(take,id);
    return id;
  }
  function project(ref,data,now){
    const row={time:now,ref,stage:stages.has(data.stage)?data.stage:'site',
      op:operations.has(data.op)?data.op:'platform',source:source(data.source),
      kind:kinds.has(data.kind)?data.kind:'unavailable',status:status(data.status),ms:duration(data.ms)};
    if(source(data.actual)!=='all')row.actual=source(data.actual);
    if(Array.isArray(data.failedSources))row.failedSources=data.failedSources.map(source).filter(s=>s!=='all').slice(0,13);
    if(data.recovered===true)row.recovered=true;
    if(data.cached===true)row.cached=true;
    if(data.shared===true)row.shared=true;
    if(reasons.has(data.reason))row.reason=data.reason;
    if(data.upstream)row.upstream=status(data.upstream);
    if(typeof data.play==='string'&&/^[a-f0-9]{12}$/.test(data.play))row.play=data.play;
    if(['headers','body'].includes(data.phase))row.phase=data.phase;
    for(const key of ['headersMs','firstMs','firstByteMs','waitMs','bufferedMs'])if(Number.isFinite(data[key]))row[key]=duration(data[key]);
    if(typeof data.seeking==='boolean')row.seeking=data.seeking;
    if(data.retried===true)row.retried=true;
    if(data.noRetry===true)row.noRetry=true;
    if(Number.isFinite(data.retryAfter))row.retryAfter=Math.max(0,Math.min(3600000,Math.round(data.retryAfter)));
    if(data.continuation===true)row.continuation=true;
    if([1,2,3,4].includes(data.mediaCode))row.mediaCode=data.mediaCode;
    return row;
  }
  function trim(){
    const before=Date.now()-maxAge;
    while(history.length&&history[0].time<=before){history.shift();dirty=true}
  }
  function armExpiry(){
    clearTimeout(expiry);
    if(!file||closed||!history.length)return;
    expiry=setTimeout(flush,Math.max(1,history[0].time+maxAge-Date.now()));
    expiry.unref();
  }
  // Bounded, atomic snapshots. Coalesce bursts outside the media request.
  // A disk failure must not prevent playback or expose an unfiltered record.
  function flush(){
    clearTimeout(flushTimer);flushTimer=null;
    trim();armExpiry();
    if(!file||!dirty)return;
    const staging=file+'.'+reference()+'.tmp';
    let created=false;
    try{
      const fd=openSync(staging,'wx',0o600);created=true;
      try{writeFileSync(fd,JSON.stringify(history))}finally{closeSync(fd)}
      renameSync(staging,file);dirty=false;
    }catch{
      if(created)try{unlinkSync(staging)}catch{}
    }
  }
  function schedule(){
    dirty=true;
    if(!file||closed||flushTimer)return;
    flushTimer=setTimeout(flush,1500);flushTimer.unref();
  }
  if(file)try{
    const stat=lstatSync(file);
    if(stat.isFile()&&stat.size<=1024*1024){
      const stored=JSON.parse(readFileSync(file,'utf8')),now=Date.now();
      if(Array.isArray(stored)){
        for(const data of stored){
          if(!data||typeof data.ref!=='string'||!/^[a-f0-9]{12}$/.test(data.ref)||
            !Number.isSafeInteger(data.time)||data.time<=now-maxAge||data.time>now||
            !stages.has(data.stage)||!operations.has(data.op)||!kinds.has(data.kind))continue;
          history.push(project(data.ref,data,data.time));
        }
        history.sort((a,b)=>a.time-b.time);history.splice(0,Math.max(0,history.length-capacity));
        if(JSON.stringify(stored)!==JSON.stringify(history))schedule();
        armExpiry();
      }
    }
  }catch{}
  function emit(ref,data){
    if(closed)return;
    const now=Date.now();
    if(now-windowStart>=60000){count=0;windowStart=now}
    if(count>=120&&data.stage==='browser')fail(429,'记录过于频繁');
    const row=project(ref,data,now);
    history.push(row);if(history.length>capacity)history.shift();schedule();
    if(count<120){
      count++;
      try{write?.('MUSIC_DIAG '+JSON.stringify(row))}catch{}
    }
  }
  function begin(res,op,provider,play){
    const ref=reference(),start=performance.now();
    res.setHeader('X-Music-Ref',ref);
    const info={op,source:provider,stage:'site',play};
    let done=false;
    function finish(code,kind){
      if(done)return;
      done=true;
      const ms=kind==='interrupted'?performance.now()-start:info.firstByteMs??performance.now()-start;
      kind=kind||info.kind||(code>=400?'response':ms>=4500?'slow':null);
      if(kind)emit(ref,{...info,status:code,ms,kind});
    }
    res.once('close',()=>{
      if(res.writableFinished)finish(res.statusCode);
      else if(op!=='audio'&&op!=='lyrics'&&performance.now()-start>2500)finish(0,'cancelled');
    });
    return {ref,info,finish,started(code){
      info.firstByteMs=performance.now()-start;
      if(play&&!info.continuation&&[200,206].includes(code))
        emit(reference(),{...info,status:code,kind:'opening',ms:info.firstByteMs});
    }};
  }
  function report(profile,data){
    const media=data?.op==='audio',id=media&&play(profile,data.take);
    if(media?!id||!mediaKinds.has(data.kind):!browse.has(data?.op)||!clientKinds.has(data?.kind))fail(400,'无效的故障类型');
    const limits=media?mediaSubmissions:submissions;
    const now=Date.now(),recent=(limits.get(profile)||[]).filter(at=>now-at<60000);
    // Rapid track changes must not crowd out the following playback error.
    const limit=!media?8:data.kind==='playing'?16:24;
    if(recent.length>=limit)fail(429,'记录过于频繁');
    recent.push(now);limits.set(profile,recent);
    const ref=reference();
    // The browser knows the requested track. Only the service knows which
    // provider supplied its audio, including a switch during recovery.
    const actual=media&&history.findLast(r=>r.play===id&&r.kind==='opening')?.actual;
    emit(ref,{stage:'browser',op:data.op,kind:data.kind,ms:data.ms,...(media?
      {source:'qq',actual,play:id,mediaCode:data.mediaCode,waitMs:data.waitMs,bufferedMs:data.bufferedMs,seeking:data.seeking}:
      {source:data.source,status:data.status,recovered:data.recovered})});
    return {ref};
  }
  function read(){
    trim();
    return structuredClone(history.filter(r=>!['opening','playing'].includes(r.kind)).slice(-120)).reverse();
  }
  function close(){closed=true;flush()}
  return {begin,play,report,read,close};
}
