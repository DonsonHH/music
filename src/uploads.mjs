import {randomBytes} from 'node:crypto';
import {createWriteStream} from 'node:fs';
import {unlink,rename,statfs,readdir,stat} from 'node:fs/promises';
import {join} from 'node:path';
import {pipeline} from 'node:stream/promises';
import {validAudio,mp3Duration} from './files.mjs';

const fail=(status,message)=>{throw Object.assign(Error(message),{status})};
const MB=1024**2;
let reserved=0;
export async function upload(req,params,profile,signal,valid){
  const id='l-'+randomBytes(24).toString('base64url');
  const ext=params.get('ext'),title=params.get('title')?.trim().slice(0,120),artist=params.get('artist')?.trim().slice(0,120)||'未知歌手';
  if(!title||!['mp3','m4a','wav','aac','flac','ogg'].includes(ext))fail(400,'请选择支持的音频格式');
  const len=Number(req.headers['content-length']);
  if(!Number.isSafeInteger(len)||len<=0||len>200*MB)fail(413,'单个音频请控制在 200 MB 以内');
  const library=profile.library,path=join(library.folder,'files'),file=id+'.'+ext,dest=join(path,file);
  if(profile.uploads)fail(429,'请等待当前上传完成');
  profile.uploads++;
  reserved+=len;
  try{
    if(profile.id!=='owner'){
      const free=await statfs(path);
      if(free.bavail*free.bsize<reserved+4096*MB)fail(507,'可用空间不足');
      let total=0;
      for(const name of await readdir(path)){
        if(!valid())fail(401,'登录已结束');
        total+=(await stat(join(path,name))).size;
        if(total+len>512*MB)fail(413,'个人补录空间上限为 512 MB');
      }
    }
    await pipeline(req,createWriteStream(dest+'.part',{flags:'wx',mode:0o600}),{signal});
    if(!valid())fail(401,'登录已结束');
    if(!await validAudio(dest+'.part',ext))fail(400,'音频格式与扩展名不符');
    let duration=Number(params.get('duration'));
    if(!Number.isFinite(duration)||duration<=0)duration=ext==='mp3'?await mp3Duration(dest+'.part'):0;
    if(!valid())fail(401,'登录已结束');
    await rename(dest+'.part',dest);
    if(!valid()){await unlink(dest);fail(401,'登录已结束')}
    const t={id,title,artist,album:'本地补录',duration:Math.min(86400,duration),source:'local',file,public:false};
    try{library.saveLocal(t)}catch{await unlink(dest);fail(500,'曲库写入失败，未保留本次补录')}
    return library.info(t);
  }finally{
    reserved-=len;
    profile.uploads--;
    await unlink(dest+'.part').catch(()=>{});
  }
}
