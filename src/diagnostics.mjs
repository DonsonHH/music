import {randomBytes} from 'node:crypto';
import {lstatSync,readFileSync,openSync,writeFileSync,closeSync,renameSync,unlinkSync} from 'node:fs';
import {join} from 'node:path';
import {sourceNames} from './music-rules.mjs';

const browse=new Set(['mine','detail','search','charts','chart','recommend','category','categories','link','match']);
const operations=new Set([...browse,'audio','lyrics','status','bindings','playback','quality','download','platform','qrStart','qrPoll']);
const clientKinds=new Set(['network','gateway','invalid','render','challenge','offline','interrupted']);
const kinds=new Set([...clientKinds,'timeout','rejected','response','missing','unavailable','slow','partial','fallback','recovered','range','preview','unconfirmed','unknown','expired','checked','lists','cancelled','cooldown','busy','stale']);
const stages=new Set(['browser','site','resolver','media']);
const reasons=new Set(['limited','timeout','upstream','resolve','missing','denied','slow']);
const source=x=>typeof x==='string'&&Object.hasOwn(sourceNames,x)?x:'all';
const status=x=>Number.isInteger(x)&&x>=100&&x<=599?x:0;
const duration=x=>Number.isFinite(x)?Math.min(180000,Math.max(0,Math.round(x))):0;
const reference=()=>randomBytes(6).toString('hex');
const fail=(n,msg)=>{throw Object.assign(Error(msg),{status:n})};

// The same projection feeds the private desktop and the service journal.
// No paths, query strings, cookies, identities or provider replies enter it.
export function diagnostics(write,folder){
  const history=[],submissions=new WeakMap();
  const file=folder&&join(folder,'diagnostics.json'),maxAge=7*86400000;
  let windowStart=0,count=0,flushTimer,expiry,dirty=false,closed=false;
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
    if(stat.isFile()&&stat.size<=128*1024){
      const stored=JSON.parse(readFileSync(file,'utf8')),now=Date.now();
      if(Array.isArray(stored)){
        for(const data of stored){
          if(!data||typeof data.ref!=='string'||!/^[a-f0-9]{12}$/.test(data.ref)||
            !Number.isSafeInteger(data.time)||data.time<=now-maxAge||data.time>now||
            !stages.has(data.stage)||!operations.has(data.op)||!kinds.has(data.kind))continue;
          history.push(project(data.ref,data,data.time));
        }
        history.sort((a,b)=>a.time-b.time);history.splice(0,Math.max(0,history.length-120));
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
    history.push(row);if(history.length>120)history.shift();schedule();
    if(count<120){
      count++;
      try{write?.('MUSIC_DIAG '+JSON.stringify(row))}catch{}
    }
  }
  function begin(res,op,provider){
    const ref=reference(),start=performance.now();
    res.setHeader('X-Music-Ref',ref);
    const info={op,source:provider,stage:'site'};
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
    return {ref,info,finish,started(){info.firstByteMs=performance.now()-start}};
  }
  function report(profile,data){
    if(!browse.has(data?.op)||!clientKinds.has(data?.kind))fail(400,'无效的故障类型');
    const now=Date.now(),recent=(submissions.get(profile)||[]).filter(at=>now-at<60000);
    if(recent.length>=8)fail(429,'记录过于频繁');
    recent.push(now);submissions.set(profile,recent);
    const ref=reference();
    emit(ref,{stage:'browser',op:data.op,source:data.source,kind:data.kind,status:data.status,
      ms:data.ms,recovered:data.recovered});
    return {ref};
  }
  function read(){trim();return structuredClone(history).reverse()}
  function close(){closed=true;flush()}
  return {begin,report,read,close};
}
