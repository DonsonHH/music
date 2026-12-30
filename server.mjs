import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {isIP} from 'node:net';
import {readFileSync,writeFileSync,mkdirSync,existsSync,realpathSync} from 'node:fs';
import {unlink} from 'node:fs/promises';
import {join,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {randomBytes} from 'node:crypto';
import {relay,allowedTrack} from './src/upstream.mjs';
import {sources,preferences} from './src/sources.mjs';
import {createIdentity} from './src/identity.mjs';
import {sessionStore} from './src/sessions.mjs';
import {profiles} from './src/profiles.mjs';
import {downloads} from './src/downloads.mjs';
import {upload} from './src/uploads.mjs';
import {serveControl} from './src/control.mjs';
import {buildPage} from './src/page.mjs';
import {artwork} from './src/artwork.mjs';
import {sendFile} from './src/files.mjs';
import {serveMedia} from './src/media.mjs';
import {diagnostics} from './src/diagnostics.mjs';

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
  memberBroker=process.env.MUSIC_MEMBER_BROKER||'',memberSource,writeDiagnostic,
  ownerUpstream=process.env.MUSIC_OWNER_DL_URL||'http://127.0.0.1:37784/music',
  ownerSocket=process.env.MUSIC_OWNER_SOCKET||'',ownerSession=process.env.MUSIC_OWNER_DL_SESSION||'',
  upstream=process.env.MUSIC_DL_URL||'http://127.0.0.1:37783/music',origin=process.env.MUSIC_ORIGIN}={}){
  mkdirSync(join(folder,'files'),{recursive:true,mode:0o700});
  if(origin&&(!origin.startsWith('https://')||new URL(origin).origin!==origin))throw Error('无效的站点来源');
  const raw=passwordDigest?null:(password||ownerKey(folder));
  if(passwordDigest?!/^[a-f\d]{64}$/i.test(passwordDigest):Buffer.byteLength(raw)<12)throw Error('请检查站主口令');
  const secret=passwordDigest?Buffer.from(passwordDigest,'hex'):digest(raw);
  if(!/^[\p{L}\p{N}_.@-]{1,64}$/u.test(username))throw Error('请检查站主用户名');
  const pools=sources({upstream,ownerUpstream,ownerSocket,ownerSession,memberBroker,memberSource});
  const assets=artwork(root);
  const {servePage,serveAsset}=buildPage(root,assets.urls);
  const sessions=sessionStore(sessionMs,(sid,id)=>{people.forget(sid,id,sessions.count(id)===0);files.forget(sid)});
  const identity=createIdentity({folder,ownerUsername:username,ownerPasswordDigest:secret,notify:id=>sessions.revoke(id)});
  const files=downloads(()=>identity.policy().downloadsEnabled);
  const people=profiles(folder,pools,id=>{
    sessions.revokeMedia(id);
    // Invalidate prepared downloads as well as streams on a platform rebind.
    files.invalidate(id);
  },files.invalidate);
  const peer=req=>origin&&isIP(req.headers['cf-connecting-ip']||'')?req.headers['cf-connecting-ip']:req.socket.remoteAddress;
  let searches=0;
  const events=diagnostics(writeDiagnostic,folder);
  const server=createServer(async(req,res)=>{
    const controller=new AbortController(),signal=controller.signal;
    const cleanup=[];
    res.once('close',()=>{
      if(!res.writableFinished)controller.abort();
      for(const release of cleanup)release();
    });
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
      if(!write&&path.startsWith('/v/')){
        if(assets.serve(req,res)||serveAsset(req,res))return;
        fail(404,'未找到');
      }
      const ip=peer(req),sid=sessions.identify(req,path,params,ip,!!origin);
      const session=sessions.get(sid),userId=session?.userId;
      const viewer=identity.get(userId),signedIn=!!viewer;
      if(req.headers['x-music-user']&&req.headers['x-music-user']!==(userId||'guest'))fail(401,'账号已切换，请刷新页面');
      if(params.has('profile')&&params.get('profile')!==userId)fail(404,'曲目不存在');
      const secure=origin?'; Secure':'';
      const setSession=(id,ttl)=>res.setHeader('Set-Cookie',(origin?'__Host-dm=':'dm=')+id+'; HttpOnly; Path=/; SameSite=Strict; Max-Age='+ttl+secure);
      const summary=()=>({owner:signedIn,user:viewer,policy:identity.policy(),remaining:signedIn?session.expires-Date.now():0,
        inspectionVersion:signedIn?people.inspectionVersion(userId):undefined});
      const sessionValid=()=>!signal.aborted&&!!session&&sessions.get(sid)===session;
      function requireUser(){if(!sessionValid())fail(401,'请先登录')}
      async function readChange(limit){
        requireUser();
        const data=await body(req,limit);requireUser();
        return data;
      }
      function enter(user){
        signal.throwIfAborted();
        if(identity.get(user.id)?.disabled!==false)fail(401,'无法登录');
        const initial=params.get('initial')==='1';
        setSession(sessions.signIn(user.id,sid),Math.ceil(sessionMs/1000));
        if(!initial)return json(res,{ok:true,user});
        // Registration has already committed. A busy or unavailable library
        // must never turn successful authentication into a duplicate signup.
        let snapshot;
        try{snapshot=people.use(user.id,cleanup).library.snapshot(true)}
        catch{return json(res,{ok:true,user,libraryPending:true})}
        return json(res,{ok:true,user,library:{owner:true,user,policy:identity.policy(),
          remaining:sessionMs,inspectionVersion:people.inspectionVersion(user.id),...snapshot}});
      }
      if(!write&&path==='/api/session')return json(res,summary());
      if(write&&path==='/api/login'){
        const user=await identity.login(await body(req,4096),ip);
        if(!user)fail(401,'邮箱、用户名或密码不正确');
        return enter(user);
      }
      if(write&&path==='/api/logout'){sessions.signOut(sid);setSession('',0);return json(res,{ok:true})}
      if(session){
        session.controllers.add(controller);
        cleanup.push(()=>session.controllers.delete(controller));
      }
      if(write&&path==='/api/account'){
        const data=await body(req,8192);
        const result=await identity.action(data,userId,ip,()=>session?sessionValid():!signal.aborted);
        if(data.action==='register')return enter(result.user);
        if(result.relogin)setSession('',0);
        return json(res,result);
      }
      if(write)requireUser();
      if(!write&&(path==='/'||path==='/index.html')){
        // A Strict cookie may be missing on the first navigation from a
        // different origin. Let the same-origin API determine the account.
        const external=req.headers['sec-fetch-site']==='cross-site'||
          (req.headers.referer&&!req.headers.referer.startsWith(here+'/'));
        const guest=!session&&!sid&&!external;
        return servePage(req,res,guest?people.publicLibrary():null,identity.policy());
      }
      if(!write&&/^\/(app\.js|icons\.js|style\.css|mark\.svg|(?:art|thumb)\/[a-z]+\.webp)$/.test(path)){
        return await sendFile(req,res,join(root,'public',path));
      }
      if(!write&&params.get('scope')==='owner'&&!signedIn)fail(404,'曲目不存在');
      const personal=signedIn&&(write||params.get('scope')!=='guest');
      const profile=people.use(personal?userId:null,cleanup);
      const {library,accounts,catalog}=profile,pool=personal?profile.pool:pools.guest;
      const lookup=id=>library.lookup(id,personal);
      function followPrivate(){
        profile.active.add(controller);
        cleanup.push(()=>profile.active.delete(controller));
      }
      if(!write&&path==='/api/library')return json(res,{...summary(),...library.snapshot(personal)});
      if(path==='/api/diagnostics'){
        requireUser();
        if(!write)fail(405,'请使用桌面管理中心');
        return json(res,events.report(profile,await readChange(384)));
      }
      if(path==='/api/platform'){
        requireUser();
        if(!write)fail(405,'请使用音乐平台设置');
        const data=await readChange(18000);
        const op=['status','bindings','playback'].includes(data.action)?data.action:
          data.action==='start'?'qrStart':data.action==='poll'?'qrPoll':'platform';
        const check=events.begin(res,op,data.source==='qq_wx'?'qq':data.source,
          op==='playback'&&events.play(profile,data.take));
        let result;
        try{result=await accounts.handle(data,sid,signal,sessionValid,check.info)}
        catch(e){
          if(e.status===429){
            check.info.kind='busy';res.setHeader('Retry-After','3');
          }else if(e.status===502||!e.status){
            check.info.stage='resolver';
            if(e.name==='TimeoutError'||e.name==='AbortError'||e.cause?.name==='TimeoutError')check.info.kind='timeout';
          }
          throw e;
        }
        requireUser();
        const qq=op==='status'?result.platforms?.qq:op==='playback'?result:null;
        if(qq?.bound){
          Object.assign(check.info,{source:'qq',stage:'resolver',reason:qq.reason});
          check.finish(200,qq.expired?'expired':qq.playback==='available'?'checked':qq.playback||'unknown');
        }
        return json(res,result);
      }
      if(!write&&path==='/api/search'&&!personal){
        const q=clean(params.get('q'),100);
        const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/[\s()·]/g,'');
        return json(res,q?library.published().filter(t=>normalize([t.title,t.artist,t.album].join(' ')).includes(normalize(q))).map(t=>library.info(t,false)):[]);
      }
      if(!write&&(path==='/api/explore'||path==='/api/search')){
        requireUser();
        if(!personal)fail(403,'请使用个人曲库');
        const op=params.get('op')||'search',trace=events.begin(res,op,params.get('source'));
        if(searches>=12||profile.searches>=6)fail(429,'搜索繁忙，请稍后重试');
        const now=Date.now();
        profile.queries=profile.queries.filter(t=>t>now-60000);
        const aggregate=op==='match'||(op==='search'&&(params.get('source')||'all')==='all');
        const cost=aggregate?3:1;
        if(profile.queries.length+cost>120)fail(429,'操作过快，请稍后再试');
        for(let i=0;i<cost;i++)profile.queries.push(now);
        searches++;profile.searches++;followPrivate();
        try{
          if(path==='/api/explore'){
            let result;
            try{result=await catalog.explore(params,signal,trace.info);requireUser()}
            catch(e){
              if(e.status===404&&['detail','match','chart','category'].includes(op))trace.info.kind='stale';
              throw e;
            }
            if(result.sources?.length===1)trace.info.source=result.sources[0];
            if(op==='mine'&&result.connected&&!trace.info.kind)trace.info.kind='lists';
            return json(res,result);
          }
          const q=clean(params.get('q'),100);if(!q)return json(res,[]);
          if(/[:/\\]|www\.|[\x00-\x1f]/i.test(q))fail(400,'请输入歌名或歌手');
          const found=(await pool.get(params).search(q,signal)).filter(t=>allowedTrack(t,preferences(params)));
          requireUser();
          for(const t of found)library.remember(t);
          return json(res,found.map(t=>library.info(lookup(t.id))));
        }finally{searches--;profile.searches--}
      }
      const cover=path.match(/^\/api\/explore-cover\/([\w-]+)$/);
      if(!write&&cover){
        if(!personal)fail(404,'封面不存在');
        if(pool.covers>=24)fail(429,'请稍后再试');
        pool.covers++;followPrivate();
        try{return await relay(await catalog.cover(cover[1],signal),res,req.method==='HEAD',true,signal)}
        finally{pool.covers--}
      }
      if(write&&path==='/api/delegate'){
        const {id}=await readChange(1024);
        if(!lookup(id))fail(404,'曲目不存在');
        return json(res,sessions.delegate(sid,id,ip,params));
      }
      if(write&&path==='/api/download'){
        const data=await readChange(8192);
        const first=Array.isArray(data.ids)&&data.ids.length===1?lookup(data.ids[0]):null;
        events.begin(res,'download',first?.source);
        followPrivate();
        const result=await files.prepare(data,{library,accounts,sid,userId,client:pool.get(params)},signal);
        requireUser();return json(res,result);
      }
      const ticket=path.match(/^\/api\/(download|download-status)\/([0-9a-f]{36})$/);
      if(ticket&&req.method==='GET'){
        if(!personal)fail(404,'下载已过期');
        if(ticket[1]==='download-status')return json(res,files.progress(ticket[2],sid));
        events.begin(res,'download');
        followPrivate();
        return await files.send(ticket[2],{library,sid,accounts},controller,res);
      }
      const media=path.match(/^\/api\/(audio|lyrics|cover|active|quality)\/([\w-]+)$/);
      if(!write&&media){
        const [,kind,id]=media;
        if(kind==='quality'){
          requireUser();
          if(!personal)fail(403,'请使用个人曲库');
          if(req.method!=='GET')fail(405,'请读取本曲音质');
        }
        const t=lookup(id);
        if(!t||params.has('key'))fail(404,'曲目不存在');
        if(personal&&!t.file)followPrivate();
        const trace=!t.file&&['audio','lyrics','quality'].includes(kind)?events.begin(res,kind,t.source,
          personal&&t.source==='qq'&&events.play(profile,params.get('take'),true,params.get('resumeOf'))):null;
        return await serveMedia(req,res,kind,t,{root,library,personal,pool,params,signal,json,trace,requireUser,accounts});
      }
      if(write&&path==='/api/upload')return json(res,await upload(req,params,profile,signal,sessionValid));
      if(write&&path==='/api/track'){
        const data=await readChange();
        const t=library.editTrack(data);
        if(data.action==='remove'&&t.source==='local'){
          try{await unlink(join(library.folder,'files',t.file))}catch(e){if(e.code!=='ENOENT')fail(500,'已从曲库移除，但磁盘副本清理失败')}
        }
        if(data.action==='like')return json(res,{ok:true,preview:!!t.preview});
        return json(res,{ok:true});
      }
      if(write&&path==='/api/history'){
        const data=await readChange(1024);
        if(data.action==='clear')library.clearHistory();
        else library.listen(data.id);
        return json(res,{ok:true});
      }
      if(write&&path==='/api/batch')return json(res,library.batch(await readChange()));
      if(write&&path==='/api/lists'){library.editList(await readChange());return json(res,{ok:true})}
      fail(404,'未找到');
    }catch(e){
      if(res.headersSent||res.destroyed)return res.destroy();
      if(e.code==='ENOENT')return json(res,{error:'未找到'},404);
      json(res,{error:e.status?e.message:'暂时无法连接音乐源，请稍后再试'},e.status||502);
    }
  });
  server.requestTimeout=180000;server.headersTimeout=15000;server.maxConnections=256;
  server.manage=async data=>{
    const result=await identity.admin(data);
    if(!result.policy.downloadsEnabled)files.stop();
    return {...result,users:result.users.map(user=>({...user,sessions:sessions.count(user.id)})),
      ...(data.action==='overview'&&data.diagnostics===true?{diagnostics:events.read()}:{})};
  };
  server.on('close',()=>{events.close();sessions.revoke();files.close();people.close()});
  server.flushDiagnostics=events.close;
  return server;
}
if(process.argv[1]&&existsSync(process.argv[1])&&pathToFileURL(realpathSync(process.argv[1])).href===import.meta.url){
  const s=buildServer({writeDiagnostic:line=>process.stderr.write(line+'\n')});
  process.once('exit',s.flushDiagnostics);
  for(const signal of ['SIGTERM','SIGINT'])process.once(signal,()=>{s.flushDiagnostics();process.exit(0)});
  if(process.env.MUSIC_CONTROL_SOCKET)await serveControl(process.env.MUSIC_CONTROL_SOCKET,s.manage);
  s.listen(Number(process.env.PORT||37820),'127.0.0.1',()=>console.log('Donson Music http://127.0.0.1:'+s.address().port));
}
