import {stat,open} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {pipeline} from 'node:stream/promises';
import {once} from 'node:events';
import {extname} from 'node:path';

const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8',
  '.mp3':'audio/mpeg','.wav':'audio/wav','.flac':'audio/flac','.ogg':'audio/ogg','.m4a':'audio/mp4','.aac':'audio/aac','.webp':'image/webp','.svg':'image/svg+xml'};
export async function sendFile(req,res,file,media=false,signal,preload){
  const {size}=await stat(file);
  signal?.throwIfAborted();
  let start=0,end=size-1;
  res.setHeader('Content-Type',types[extname(file)]);
  if(media)res.setHeader('Accept-Ranges','bytes');
  if(media&&(req.headers.range||preload)){
    const match=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range||'');
    if(match){
      start=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]));
      if(match[1]&&match[2])end=Math.min(end,Number(match[2]));
    }
    if(!match||start>end||start>=size){
      res.writeHead(416,{'Content-Range':'bytes */'+size});return res.end();
    }
    // Firefox can immediately continue a partial metadata response. Do not
    // open the file for that continuation until the player adopts the decoder.
    if(preload&&!preload.started.signal.aborted){
      const bytes=preload.duration>0?Math.ceil(size*4/preload.duration):98304;
      const prefix=Math.max(65536,Math.min(262144,bytes));
      if(start<prefix)end=Math.min(end,prefix-1);
      else if(size-start>16384){
        if(preload.waiting){res.writeHead(416,{'Content-Range':'bytes */'+size});return res.end()}
        preload.waiting=true;
        try{await once(preload.started.signal,'abort',{signal:AbortSignal.any([signal,AbortSignal.timeout(15000)])})}
        catch{signal.throwIfAborted();res.writeHead(416,{'Content-Range':'bytes */'+size});return res.end()}
        finally{preload.waiting=false}
      }
    }
    res.statusCode=206;
    res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size);
  }
  res.setHeader('Content-Length',end-start+1);
  if(req.method==='HEAD')return res.end();
  await pipeline(createReadStream(file,{start,end}),res,{signal});
}

// Shared by local uploads and the remote preview check. The optional CRC
// precedes side information, which varies by MPEG version and channel mode.
export function mp3FrameDuration(b){
  if(b.length<4||b[0]!==255||(b[1]&0xe6)!==0xe2)return;
  const version=(b[1]>>3)&3,mono=(b[3]>>6)===3;
  const rate=[44100,48000,32000][(b[2]>>2)&3]/[4,0,2,1][version];
  const pos=4+(b[1]&1?0:2)+(version===3?(mono?17:32):(mono?9:17));
  if(!Number.isFinite(rate)||pos+12>b.length||!['Xing','Info'].includes(b.toString('ascii',pos,pos+4))||!(b[pos+7]&1))return;
  return b.readUInt32BE(pos+8)*(version===3?1152:576)/rate;
}

// Some WebKit media backends cannot probe a Blob. Read only the first MP3 frame.
export async function mp3Duration(file){
  const handle=await open(file,'r');
  try{
    const b=Buffer.alloc(256);
    await handle.read(b,0,10,0);
    const offset=b.toString('ascii',0,3)==='ID3'?10+b.subarray(6,10).reduce((v,x)=>v*128+(x&127),0):0;
    const {bytesRead}=await handle.read(b,0,b.length,offset);
    const secs=Math.round(mp3FrameDuration(b.subarray(0,bytesRead))||0);
    return secs<=86400?secs:0;
  }finally{await handle.close()}
}
export async function validAudio(file,ext){
  const handle=await open(file,'r');
  const b=Buffer.alloc(16);
  try{await handle.read(b)}finally{await handle.close()}
  const s=b.toString('latin1');
  return {mp3:s.startsWith('ID3')||(b[0]===255&&(b[1]&224)===224),flac:s.startsWith('fLaC'),
    ogg:s.startsWith('OggS'),wav:s.startsWith('RIFF')&&s.slice(8,12)==='WAVE',m4a:s.slice(4,8)==='ftyp',
    aac:b[0]===255&&(b[1]&240)===240}[ext];
}
