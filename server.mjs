import {createServer} from 'node:http';
import {randomBytes,timingSafeEqual,createHash} from 'node:crypto';
import {isIP} from 'node:net';
import {createWriteStream,readFileSync,writeFileSync,renameSync,mkdirSync,existsSync,realpathSync} from 'node:fs';
import {unlink,rename,stat} from 'node:fs/promises';
import {join,dirname,extname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {pipeline} from 'node:stream/promises';
import {relay} from './src/upstream.mjs';
import {sources} from './src/sources.mjs';
import {platformAccess} from './src/platforms.mjs';
import {selections} from './src/selections.mjs';
import {buildPage} from './src/page.mjs';
import {sendFile,validAudio,mp3Duration} from './src/files.mjs';

const root=dirname(fileURLToPath(import.meta.url));
const token=()=>randomBytes(24).toString('base64url');
const fail=(status,message)=>{throw Object.assign(Error(message),{status})};
const clean=(s,max=120)=>typeof s==='string'?s.trim().slice(0,max):'';
function json(res,data,status=200){
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});
  res.end(JSON.stringify(data));
}
async function body(req,limit=550000){
  if(!req.headers['content-type']?.startsWith('application/json'))fail(415,'请求格式错误');
  const buffers=[];let n=0;
  for await(const b of req){if((n+=b.length)>limit)fail(413,'内容过长');buffers.push(b)}
  try{const data=JSON.parse(Buffer.concat(buffers));if(data&&typeof data==='object'&&!Array.isArray(data))return data}catch{}
  fail(400,'请求格式错误');
}
function ownerKey(folder){
  const file=join(folder,'owner-key.txt');
  if(!existsSync(file))writeFileSync(file,token()+'\n',{mode:0o600,flag:'wx'});
  return readFileSync(file,'utf8').trim();
}
const digest=s=>createHash('sha256').update(s).digest();
export function buildServer({folder=process.env.MUSIC_DATA_DIR||join(root,'private'),password=process.env.MUSIC_PASSWORD,
  username=process.env.MUSIC_USERNAME||'owner',sessionMs=43200000,
  passwordDigest=process.env.MUSIC_PASSWORD_SHA256,
  ownerUpstream=process.env.MUSIC_OWNER_DL_URL||'http://127.0.0.1:37784/music',
  ownerSocket=process.env.MUSIC_OWNER_SOCKET||'',ownerSession=process.env.MUSIC_OWNER_DL_SESSION||'',
  upstream=process.env.MUSIC_DL_URL||'http://127.0.0.1:37783/music',origin=process.env.MUSIC_ORIGIN}={}){
  mkdirSync(join(folder,'files'),{recursive:true,mode:0o700});
  if(origin&&(!origin.startsWith('https://')||new URL(origin).origin!==origin))throw Error('无效的站点来源');
  const raw=passwordDigest?null:(password||ownerKey(folder));
  if(passwordDigest?!/^[a-f\d]{64}$/i.test(passwordDigest):Buffer.byteLength(raw)<12)throw Error('请检查站主口令');
  const secret=passwordDigest?Buffer.from(passwordDigest,'hex'):digest(raw);
  if(!/^[\p{L}\p{N}_.@-]{1,64}$/u.test(username))throw Error('请检查站主用户名');
  const account=digest(username);
  const pools=sources({upstream,ownerUpstream,ownerSocket,ownerSession});
  const activePrivateMedia=new Set();
  const servePage=buildPage(root);
  const sessions=new Map(),hits=new Map(),failed=new Map(),activeRequests=new Map(),grants=new Map(),expiryTimers=new Map();
  const accounts=platformAccess(pools.owner,()=>{
    for(const [key,g] of grants)if(g.id.startsWith('s-'))grants.delete(key);
    for(const ctl of activePrivateMedia)ctl.abort();
    activePrivateMedia.clear();
  });
  const peer=req=>origin&&isIP(req.headers['cf-connecting-ip']||'')?req.headers['cf-connecting-ip']:req.socket.remoteAddress;
  let searches=0;
  function signOut(id){
    if(!id)return;
    clearTimeout(expiryTimers.get(id));expiryTimers.delete(id);
    sessions.delete(id);accounts.forget(id);
    for(const [key,grant] of grants)if(grant.session===id)grants.delete(key);
    for(const c of activeRequests.get(id)||[])c.abort();
    activeRequests.delete(id);
  }
  const db=join(folder,'library.json');
  let state=existsSync(db)?JSON.parse(readFileSync(db,'utf8')):{tracks:{},likes:[],lists:[]};
  function update(change){
    const next=structuredClone(state);
    change(next);
    writeFileSync(db+'.new',JSON.stringify(next),{mode:0o600});
    renameSync(db+'.new',db);state=next;
  }
  const all=()=>[...selections.map(t=>({...t,public:state.tracks[t.id]?.public??true})),...Object.values(state.tracks).filter(t=>t.source!=='studio')];
  function info(t,owner){
    const {id,title,artist,album,duration,source}=t;
    return {id,title,artist,album,duration,source,public:t.public,
      cover:source==='studio'?'/art/'+id+'.webp':t.image?'/api/cover/'+id:'/art/radio.webp',
      ...(owner?{saved:!!state.tracks[id]||source==='studio'}:{})};
  }
  const server=createServer(async(req,res)=>{
    const controller=new AbortController(),signal=controller.signal;
    res.once('close',()=>{if(!res.writableFinished)controller.abort()});
    res.setHeader('Cache-Control','private, no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Cross-Origin-Resource-Policy','same-origin');
    res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    try{
      const host=req.headers.host||'';
      const here=origin||'http://'+host;
      if(origin?host!==new URL(origin).host:!/^((127\.0\.0\.1)|localhost)(:\d+)?$/.test(host))fail(403,'地址不匹配');
      if(origin&&req.headers['x-forwarded-proto']!=='https'){
        if(req.headers['x-forwarded-proto']==='http'&&['GET','HEAD'].includes(req.method)){
          res.writeHead(308,{Location:origin+'/'});return res.end();
        }
        fail(403,'请使用 HTTPS');
      }
      if(origin)res.setHeader('Strict-Transport-Security','max-age=86400');
      if(req.headers['sec-fetch-site']==='cross-site'&&req.headers['sec-fetch-mode']!=='navigate')fail(403,'请在本站操作');
      const {pathname:path,searchParams:params}=new URL(req.url,here);
      const write=req.method==='POST';
      if(!write&&!['GET','HEAD'].includes(req.method))fail(405,'不支持的请求');
      if(write&&(req.headers.origin!==here||req.headers['x-donson']!=='1'))fail(403,'请在本站操作');
      let sid=req.headers.cookie?.match(origin?/(?:^|;\s*)__Host-dm=([\w-]+)/:/(?:^|;\s*)dm=([\w-]+)/)?.[1];
      // Windows WebKit's WMF delegate makes a separate, cookie-less request.
      // Scope its capability to one rendition, one peer and one live login.
      if(params.has('grant')){
        const key=params.get('grant'),g=grants.get(key);
        params.delete('grant');
        if(!g||write||sid||!/^NSPlayer\/[\d.]+ WMFSDK\/[\d.]+/.test(req.headers['user-agent']||'')||
           g.peer!==peer(req)||g.expires<=Date.now()||!(sessions.get(g.session)>Date.now())||
           path!=='/api/audio/'+g.id||g.query!==params.toString())fail(404,'曲目不存在');
        sid=g.session;
      }
      const owner=(sessions.get(sid)||0)>Date.now();
      const secure=here.startsWith('https:')?'; Secure':'';
      const setSession=(id,ttl)=>res.setHeader('Set-Cookie',(origin?'__Host-dm=':'dm=')+id+'; HttpOnly; Path=/; SameSite=Strict; Max-Age='+ttl+secure);
      if(!write&&path==='/api/session')return json(res,{owner,remaining:owner?sessions.get(sid)-Date.now():0});
      if(!write&&path==='/api/library'){
        return json(res,{owner,tracks:all().filter(t=>owner||t.public).map(t=>info(t,owner)),...(owner?{remaining:sessions.get(sid)-Date.now(),likes:state.likes,lists:state.lists}:{})});
      }
      if(write&&path==='/api/login'){
        const ip=peer(req);
        const credentials=await body(req,2048);
        const nameValid=timingSafeEqual(digest(clean(credentials.username,128)),account);
        const passwordValid=timingSafeEqual(digest(typeof credentials.password==='string'?credentials.password:''),secret);
        const attempts=(failed.get(ip)||[]).filter(when=>when>Date.now()-60000);
        if(attempts.length>=8)fail(429,'请稍后再试');
        if(!nameValid||!passwordValid){
          if(failed.size>=4096&&!failed.has(ip))failed.delete(failed.keys().next().value);
          attempts.push(Date.now());failed.set(ip,attempts);fail(401,'用户名或密码不正确')
        }
        failed.delete(ip);
        const id=token();
        for(const [key,expires] of sessions)if(expires<=Date.now())signOut(key);
        signOut(sid);sessions.set(id,Date.now()+sessionMs);
        expiryTimers.set(id,setTimeout(()=>signOut(id),sessionMs).unref());
        setSession(id,Math.ceil(sessionMs/1000));return json(res,{ok:true});
      }
      if(write&&path==='/api/logout'){signOut(sid);setSession('',0);return json(res,{ok:true})}
      const pool=owner&&params.get('scope')!=='guest'?pools.owner:pools.guest;
      if(!write&&params.get('scope')==='owner'&&!owner)fail(404,'曲目不存在');
      if(owner&&path!=='/api/logout'&&path!=='/api/login'){
        const requests=activeRequests.get(sid)||new Set();
        activeRequests.set(sid,requests);requests.add(controller);
        res.once('close',()=>{requests.delete(controller);if(!requests.size)activeRequests.delete(sid)});
      }
      const sessionValid=()=>!signal.aborted&&(sessions.get(sid)||0)>Date.now();
      function requireOwner(){if(!sessionValid())fail(401,'登录已结束')}
      async function readChange(limit){
        requireOwner();
        const data=await body(req,limit);requireOwner();
        return data;
      }
      if(path==='/api/platform'){
        if(!owner)fail(401,'请先登录');
        if(!write)fail(405,'请使用站主设置');
        const data=await readChange(2048);
        const result=await accounts.handle(data,sid,signal,sessionValid);
        requireOwner();
        return json(res,result);
      }
      if(!write&&path==='/api/search'){
        const q=clean(params.get('q'),100);
        if(!q)return json(res,[]);
        if(pool===pools.guest){
          const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/[\s()·]/g,'');
          return json(res,all().filter(t=>t.public&&normalize([t.title,t.artist,t.album].join(' ')).includes(normalize(q))).map(t=>info(t,false)));
        }
        if(/[:/\\]|www\.|[\x00-\x1f]/i.test(q))fail(400,'请输入歌名或歌手');
        if(searches>=4)fail(429,'搜索繁忙，请稍后重试');
        searches++;
        let found;
        try{found=await pools.owner.get(params).search(q,signal)}finally{searches--}
        requireOwner();
        for(const t of found){hits.delete(t.id);hits.set(t.id,t)}
        while(hits.size>1600)hits.delete(hits.keys().next().value);
        return json(res,found.map(t=>info(state.tracks[t.id]||t,true)));
      }
      const lookup=id=>all().find(t=>t.id===id)||(owner?hits.get(id):null);
      if(write&&path==='/api/delegate'){
        if(!owner)fail(401,'请先登录');
        const {id}=await readChange(1024);
        if(!lookup(id)||params.get('scope')!=='owner'||params.has('key'))fail(404,'曲目不存在');
        for(const [key,g] of grants)if(g.expires<=Date.now()||g.session===sid&&g.id===id)grants.delete(key);
        if(grants.size>=120)grants.delete(grants.keys().next().value);
        const grant=token();
        grants.set(grant,{id,session:sid,peer:peer(req),query:params.toString(),expires:Date.now()+180000});
        return json(res,{grant});
      }
      const media=path.match(/^\/api\/(audio|lyrics|cover|active)\/([\w-]+)$/);
      if(!write&&media){
        const [,kind,id]=media;
        const t=lookup(id),personal=pool===pools.owner;
        if(!t||(!personal&&!t.public)||params.has('key'))fail(404,'曲目不存在');
        if(personal&&!t.file){
          activePrivateMedia.add(controller);
          res.once('close',()=>activePrivateMedia.delete(controller));
        }
        const dl=pool.get(params);
        const file=t.file&&join(t.source==='studio'?join(root,'starter','audio'):join(folder,'files'),t.file);
        if(kind==='active'){
          if(!file)return json(res,dl.details(t));
          return json(res,{source:t.source,format:extname(file).slice(1).toUpperCase(),bytes:(await stat(file)).size,failed:false});
        }
        if(kind==='cover'&&!t.image)fail(404,'没有封面');
        if(kind==='lyrics'&&file)return json(res,{lrc:t.lrc||''});
        if(kind==='audio'&&file)return await sendFile(req,res,file,true,signal);
        if(kind==='audio'&&req.headers.range&&!/^bytes=(?:\d{1,14}-\d{0,14}|-\d{1,14})$/.test(req.headers.range))fail(416,'范围无效');
        const slot=kind==='cover'?'covers':kind;
        if(pool[slot]>={audio:8,covers:24,lyrics:6}[slot])fail(429,'音源请求繁忙，请稍后再试');
        pool[slot]++;
        try{
          if(!personal)await pool.requireAnonymous(dl,signal);
          if(kind==='lyrics')return json(res,{lrc:await dl.lyrics(t,signal)});
          if(kind==='cover')return await relay(await dl.cover(t,signal),res,req.method==='HEAD',true,signal);
          const stream=await dl.stream(t,req.headers.range,signal,params.get('retry')===dl.active(t).source&&personal);
          return await relay(stream,res,req.method==='HEAD',false,signal);
        }finally{pool[slot]--}
      }
      if(write&&!owner)fail(401,'请先登录');
      if(write&&path==='/api/upload'){
        const id='l-'+token(),ext=params.get('ext'),title=clean(params.get('title')),artist=clean(params.get('artist'))||'未知歌手';
        if(!title||!['mp3','m4a','wav','aac','flac','ogg'].includes(ext))fail(400,'请选择支持的音频格式');
        const len=Number(req.headers['content-length']);
        if(!len||len>200*1024**2)fail(413,'单个音频请控制在 200 MB 以内');
        const file=id+'.'+ext,dest=join(folder,'files',file);
        try{
          await pipeline(req,createWriteStream(dest+'.part',{flags:'wx',mode:0o600}),{signal});
          requireOwner();
          if(!await validAudio(dest+'.part',ext))fail(400,'音频格式与扩展名不符');
          let duration=Number(params.get('duration'));
          if(!Number.isFinite(duration)||duration<=0)duration=ext==='mp3'?await mp3Duration(dest+'.part'):0;
          requireOwner();
          await rename(dest+'.part',dest);
          if(!sessionValid()){await unlink(dest);fail(401,'登录已结束')}
          const t={id,title,artist,album:'本地补录',duration:Math.min(86400,duration),source:'local',file,public:false};
          try{update(s=>s.tracks[id]=t)}catch{await unlink(dest);fail(500,'曲库写入失败，未保留本次补录')}
          return json(res,info(t,true));
        }finally{await unlink(dest+'.part').catch(()=>{})}
      }
      if(write&&path==='/api/track'){
        const {id,action,value}=await readChange();
        const t=lookup(id);if(!t)fail(404,'请重新搜索这首歌');
        update(s=>{
          let v={...t};
          if(action==='visibility'&&typeof value==='boolean')v.public=value;
          else if(action==='lyrics'&&v.source==='local')v.lrc=clean(value,120000);
          else if(action==='like'&&typeof value==='boolean'){
            s.likes=s.likes.filter(x=>x!==id);if(value)s.likes.unshift(id);
          }else if(action==='remove'&&v.source!=='studio'){
            delete s.tracks[id];s.likes=s.likes.filter(x=>x!==id);
            for(const list of s.lists)list.ids=list.ids.filter(x=>x!==id);
            return;
          }else if(action!=='save')fail(400,'操作无效');
          s.tracks[id]=v;
        });
        if(action==='remove'&&t.source==='local'){
          try{await unlink(join(folder,'files',t.file))}catch(e){if(e.code!=='ENOENT')fail(500,'已从曲库移除，但磁盘副本清理失败')}
        }
        return json(res,{ok:true});
      }
      if(write&&path==='/api/lists'){
        const {name,id,track,remove}=await readChange();
        update(s=>{
          if(!id&&clean(name,32))s.lists.push({name:clean(name,32),id:'p-'+token(),ids:[]});
          else{
            const list=s.lists.find(l=>l.id===id);
            if(!list)fail(404,'歌单不存在');
            if(remove&&!track)s.lists=s.lists.filter(l=>l.id!==id);
            else{
              const t=lookup(track);if(!t)fail(404,'曲目不存在');
              list.ids=list.ids.filter(x=>x!==track);
              if(!remove){list.ids.push(track);s.tracks[track]=t}
            }
          }
        });
        return json(res,{ok:true});
      }
      if(!write&&(path==='/'||path==='/index.html'))return servePage(req,res);
      if(!write&&/^\/(app\.js|icons\.js|style\.css|mark\.svg|(?:art|thumb)\/[a-z]+\.webp)$/.test(path)){
        if(/^\/(art|thumb)\//.test(path)||path==='/mark.svg')res.setHeader('Cache-Control','public, max-age=86400');
        return await sendFile(req,res,join(root,'public',path));
      }
      fail(404,'未找到');
    }catch(e){
      if(res.headersSent||res.destroyed)return res.destroy();
      if(e.code==='ENOENT')return json(res,{error:'未找到'},404);
      json(res,{error:e.status?e.message:'暂时无法连接音乐源，请稍后再试'},e.status||502);
    }
  });
  server.requestTimeout=180000;server.headersTimeout=15000;server.maxConnections=256;
  server.on('close',()=>{for(const sid of sessions.keys())signOut(sid)});
  return server;
}
if(process.argv[1]&&existsSync(process.argv[1])&&pathToFileURL(realpathSync(process.argv[1])).href===import.meta.url){
  const s=buildServer();s.listen(Number(process.env.PORT||37820),'127.0.0.1',()=>console.log('Donson Music http://127.0.0.1:'+s.address().port));
}
