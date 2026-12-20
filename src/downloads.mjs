import {randomBytes} from 'node:crypto';
import {createReadStream} from 'node:fs';
import {extname,join} from 'node:path';
import {once} from 'node:events';
import {crc32} from 'node:zlib';

const fail=(status,message)=>{throw Object.assign(Error(message),{status})};
const safeName=value=>[...value.normalize('NFC').replace(/[\p{C}<>:"/\\|?*]/gu,' ').replace(/\s+/g,' ').trim()].slice(0,80).join('').replace(/[. ]+$/,'')||'Music';
const disposition=name=>"attachment; filename*=UTF-8''"+encodeURIComponent(name).replace(/['()*]/g,c=>'%'+c.charCodeAt(0).toString(16));
const types={'audio/mpeg':'mp3','audio/mp3':'mp3','audio/flac':'flac','audio/x-flac':'flac','audio/mp4':'m4a',
  'video/mp4':'m4a','audio/aac':'aac','audio/ogg':'ogg','audio/wav':'wav','audio/x-wav':'wav','audio/opus':'opus'};
const maxBytes=256*1024*1024;
const le16=n=>{const b=Buffer.alloc(2);b.writeUInt16LE(n);return b};
const le32=n=>{const b=Buffer.alloc(4);b.writeUInt32LE(n);return b};

// Stored ZIP entries with UTF-8 names and trailing data descriptors. Keep only
// the central directory in RAM. Never spool another user's music onto the host.
async function writeZip(res,entries,signal){
  const directory=[];let position=0;
  async function output(data){
    signal.throwIfAborted();
    if(position+data.length>0xf0000000)fail(413,'下载包过大，请分批下载');
    if(!res.write(data))await once(res,'drain',{signal});
    position+=data.length;
  }
  for await(const {name,body} of entries){
    const label=Buffer.from(name),start=position;
    const flags=Buffer.concat([le16(20),le16(0x808),le16(0),le16(0),le16(33)]);
    const lengths=Buffer.concat([le16(label.length),le16(0)]);
    await output(Buffer.concat([le32(0x04034b50),flags,Buffer.alloc(12),lengths,label]));
    let bytes=0,crc=0;
    for await(const part of body){
      bytes+=part.length;
      if(bytes>maxBytes)fail(413,'文件过大');
      crc=crc32(part,crc);
      await output(part);
    }
    const stats=Buffer.concat([le32(crc),le32(bytes),le32(bytes)]);
    await output(Buffer.concat([le32(0x08074b50),stats]));
    directory.push(Buffer.concat([le32(0x02014b50),le16(20),flags,stats,lengths,Buffer.alloc(10),le32(start),label]));
  }
  const start=position;
  for(const record of directory)await output(record);
  await output(Buffer.concat([le32(0x06054b50),Buffer.alloc(4),le16(directory.length),le16(directory.length),
    le32(position-start),le32(start),le16(0)]));
}

async function openTrack(track,context,signal){
  const name=safeName(track.artist+' - '+track.title);
  if(track.source==='local'&&track.file){
    return {name:name+extname(track.file),body:createReadStream(join(context.library.folder,'files',track.file),{signal})};
  }
  const response=await context.client.download(track,signal);
  const type=response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  const suffix=response.headers.get('content-disposition')?.match(/\.(mp3|flac|ogg|m4a|aac|wav|opus)(?:["';\s]|$)/i)?.[1];
  const ext=types[type]||suffix?.toLowerCase();
  if(!response.ok||!response.body||!ext||Number(response.headers.get('content-length'))>maxBytes){
    await response.body?.cancel();fail(403,'平台未提供可下载的音频文件');
  }
  return {name:name+'.'+ext,body:response.body};
}

export function downloads(enabled){
  const tickets=new Map();
  const active=new Set();
  function expire(){
    for(const [key,job] of tickets)if(job.expires<Date.now()&&job.phase!=='running')tickets.delete(key);
  }
  const cleanup=setInterval(expire,60000);cleanup.unref();
  function check(){if(!enabled())fail(403,'管理员已关闭下载')}
  function forget(sid){
    for(const [key,job] of tickets)if(job.sid===sid)tickets.delete(key);
    for(const info of active)if(info.sid===sid)info.controller.abort();
  }
  function stop(){
    for(const info of active)info.controller.abort();
    tickets.clear();
  }
  function status(key,sid){
    const job=tickets.get(key);
    if(!job||job.sid!==sid||job.expires<Date.now())fail(404,'下载请求已过期');
    return job;
  }
  async function prepare({ids,name},context,signal){
    check();
    if(!Array.isArray(ids)||!ids.length||ids.length>40)fail(400,'每批最多下载 40 首');
    const tracks=[...new Set(ids)].map(id=>context.library.lookup(id));
    if(tracks.some(t=>!t||t.source==='studio'))fail(404,'请重新打开曲目列表');
    const full=tracks.filter(t=>t.source==='local'||(!t.preview&&!['apple','spotify'].includes(t.source)));
    if(!full.length)fail(403,'所选曲目仅提供试听，无法下载整曲');
    const bound=full.some(t=>t.source!=='local')?await context.accounts.boundSources(signal):new Map();
    signal.throwIfAborted();check();
    const valid=full.filter(t=>t.source==='local'||bound.has(t.source));
    if(!valid.length)fail(403,'下载整曲需要授权，请在设置的「音乐平台」中连接本人的平台账号');
    expire();
    if(tickets.size>=100||[...tickets.values()].filter(t=>t.sid===context.sid&&t.phase==='ready').length>=5)
      fail(429,'请稍后再创建下载');
    const key=randomBytes(18).toString('hex');
    const skipped=tracks.length-valid.length;
    tickets.set(key,{sid:context.sid,userId:context.userId,grants:bound,tracks:valid,name:safeName(typeof name==='string'?name:'我的歌单'),client:context.client,
      phase:'ready',completed:0,skipped,expires:Date.now()+90000});
    return {key,count:valid.length,skipped};
  }
  async function send(key,context,controller,res){
    check();
    const job=status(key,context.sid);
    if(job.phase!=='ready')fail(409,'请重新发起下载');
    if(active.size>=4||[...active].some(task=>task.userId===job.userId)){
      job.phase='failed';fail(429,'请等当前下载结束');
    }
    const task={sid:context.sid,userId:job.userId,controller,job};active.add(task);
    const timeout=setTimeout(()=>controller.abort(),15*60_000);timeout.unref();
    const {signal}=controller;
    context={...context,client:job.client};
    job.phase='running';job.expires=Date.now()+16*60_000;
    const open=async track=>{
      check();signal.throwIfAborted();
      if(!context.library.lookup(track.id))fail(404,'曲目已移除');
      if(track.source!=='local'){
        const grants=await context.accounts.boundSources(signal);
        if(!grants.has(track.source)||grants.get(track.source)!==job.grants.get(track.source))
          fail(403,'平台授权已失效或变更，请重新连接后下载');
      }
      const file=await openTrack(track,context,signal);
      signal.throwIfAborted();check();
      return file;
    };
    try{
      res.setHeader('Content-Type','application/octet-stream');
      if(job.tracks.length===1){
        const file=await open(job.tracks[0]);
        res.setHeader('Content-Disposition',disposition(file.name));
        let size=0;
        for await(const chunk of file.body){
          signal.throwIfAborted();
          if((size+=chunk.length)>maxBytes)fail(413,'文件过大');
          if(!res.write(chunk))await once(res,'drain',{signal});
        }
        if(!size)fail(403,'平台返回了空文件');
        job.completed++;
      }else{
        async function* entries(){
          const missing=[];
          for(const [i,t] of job.tracks.entries()){
            let file;
            try{file=await open(t)}
            catch{
              signal.throwIfAborted();check();job.skipped++;
              missing.push(safeName(t.artist+' - '+t.title));continue;
            }
            yield {name:String(i+1).padStart(2,'0')+' '+file.name,body:file.body};
            job.completed++;
          }
          if(!job.completed)fail(403,'平台未提供整曲下载权限');
          if(missing.length)yield {name:'未下载.txt',body:[Buffer.from(missing.join('\r\n'))]};
        }
        res.setHeader('Content-Type','application/zip');
        res.setHeader('Content-Disposition',disposition(job.name+'.zip'));
        await writeZip(res,entries(),signal);
      }
      res.end();job.phase='sent';
    }catch(e){
      if(!res.headersSent)res.removeHeader('Content-Disposition');
      job.phase='failed';
      throw e;
    }finally{
      clearTimeout(timeout);active.delete(task);job.tracks=[];job.client=null;
      job.expires=Date.now()+60000;
    }
  }
  function invalidate(id,source){
    const affected=job=>job.userId===id&&(!source||job.tracks.some(t=>t.source===source));
    for(const [key,job] of tickets)if(affected(job))tickets.delete(key);
    for(const task of active)if(affected(task.job))task.controller.abort();
  }
  return {prepare,send,forget,stop,invalidate,close(){clearInterval(cleanup);stop()},progress(key,sid){
    const {phase,completed,skipped}=status(key,sid);return {phase,completed,skipped};
  }};
}
