import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {randomUUID} from 'node:crypto';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {once} from 'node:events';
import {buildServer} from '../server.mjs';

async function listen(t,app){
 app.listen(0,'127.0.0.1');await once(app,'listening');
 t.after(()=>{app.closeAllConnections();app.close()});
 return 'http://127.0.0.1:'+app.address().port;
}
async function fixture(t,opts={}){
 const folder=await mkdtemp(join(tmpdir(),'dm-isolate-'));
 t.after(()=>rm(folder,{recursive:true,force:true}));
 const item={source:'qq',title:'Azure',artist:'Cloud',album:'Sky',id:'s-test',remoteId:'original',duration:100,
   extra:{},image:'https://y.qq.com/example.jpg',public:true};
 await writeFile(join(folder,'library.json'),JSON.stringify({tracks:{[item.id]:item,'s-private':{...item,id:'s-private',public:false}},likes:[],lists:[]}));
 const calls=[],cookies={netease:'hidden-netease'},pw=randomUUID();
 const create=scope=>createServer(async(req,res)=>{
  const u=new URL(req.url,'http://stub'),path=u.pathname.slice(7),params=u.searchParams;
  calls.push({scope,path,quality:params.get('quality'),id:params.get('id'),cookie:req.headers.cookie});
  if(path==='cookies'){
   if(scope==='public')return res.end(JSON.stringify(opts.guestCredentials||{}));
   if(req.method==='POST'){
    const data=[];for await(const b of req)data.push(b);
    Object.assign(cookies,JSON.parse(Buffer.concat(data)));return res.end('{"status":"ok"}');
   }
   return res.end(JSON.stringify(cookies));
  }
  if(path==='settings')return res.end(JSON.stringify({audioQualityOptions:{qq:[{value:'high',secret:'hidden'}]},audioQualityWarnings:{netease:'cookie expired'},private:'hidden'}));
  if(path==='qr_login/qq'){
   if(req.method==='POST')return res.end(JSON.stringify({key:'hidden-key',image_url:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO9pWoYAAAAASUVORK5CYII=',extra:{access:'hidden'}}));
   assert.equal(params.get('key'),'hidden-key');await opts.beforeSuccess?.();cookies.qq='hidden-qq';
   return res.end(JSON.stringify({status:'success',cookie:cookies.qq,extra:{cookie_saved:'true'},cookies}));
  }
  if(path==='search'){
   res.end('<li class="song-card" data-id="alt" data-source="kuwo" data-name="Azure" data-artist="Cloud" data-duration="100"></li>');return;
  }
  if(path==='lyric')return res.end('[00:00]'+scope+'-'+params.get('source'));
  if(path==='cover_proxy')return res.writeHead(200,{'content-type':'image/jpeg'}).end(scope);
  if(path==='download'){
   if(scope==='public'&&params.get('id')==='original')return res.writeHead(404).end();
   res.writeHead(206,{'Content-Type':'audio/mpeg','Content-Range':'bytes 0-4/4000000','set-cookie':'hidden=secret'});
   return res.end(scope);
  }
  res.writeHead(404).end();
 });
 const guest=await listen(t,create('public')),personal=await listen(t,create('owner'));
 const base=await listen(t,buildServer({folder,username:'listener',password:pw,upstream:guest+'/music',ownerUpstream:personal+'/music',ownerSocket:'',ownerSession:'demo-token'}));
 const req=(path,cookie='',data)=>fetch(base+'/api/'+path,{method:data?'POST':'GET',headers:{origin:base,'content-type':'application/json','x-donson':'1',cookie},body:data?JSON.stringify(data):undefined});
 const login=async()=> (await req('login','',{username:'listener',password:pw})).headers.get('set-cookie').split(';')[0];
 return {req,calls,login,cookies,folder,guest,base};
}
test('source choice follows the verified session and has disjoint media state',async t=>{
 const {req,login,calls}=await fixture(t);const owner=await login();
 const a=await req('audio/s-test?quality=lossless',owner);
 assert.equal(await a.text(),'owner');assert(!a.headers.has('set-cookie'));
 assert.equal(await (await req('audio/s-test?quality=standard')).text(),'public');
 assert.equal((await (await req('active/s-test?quality=standard')).json()).source,'kuwo');
 assert.equal((await (await req('active/s-test?quality=lossless',owner)).json()).source,'qq');
 assert.equal((await (await req('lyrics/s-test?quality=standard')).json()).lrc,'[00:00]public-kuwo');
 assert.equal((await (await req('lyrics/s-test?quality=lossless',owner)).json()).lrc,'[00:00]owner-qq');
 assert.equal(await (await req('cover/s-test')).text(),'public');
 assert.equal(await (await req('cover/s-test',owner)).text(),'owner');
 assert(calls.some(c=>c.scope==='public'&&c.quality==='standard'));
 assert(calls.some(c=>c.scope==='owner'&&c.quality==='lossless'));
 assert(calls.filter(c=>c.scope==='public').every(c=>!c.cookie));
 assert(calls.filter(c=>c.scope==='owner').every(c=>c.cookie==='music_dl_session=demo-token'));
 const count=calls.length;
 for(const kind of ['audio','lyrics','cover','active'])assert.equal((await req(kind+'/s-private?scope=owner&key=fake')).status,404);
 assert.equal(calls.length,count);
 assert.equal((await req('audio/s-test?scope=owner')).status,404);
 assert.equal((await req('audio/s-test?fallback=0')).status,502);
 assert.equal(await (await req('audio/s-test?fallback=0',owner)).text(),'owner');
 await req('logout',owner,{});assert.equal((await req('audio/s-private',owner)).status,404);
});
test('only valid owner sessions can authorize, poll and disconnect with no upstream secrets returned',async t=>{
 const {req,login,calls,cookies}=await fixture(t);
 for(const action of ['start','poll','disconnect','cancel','status'])assert.equal((await req('platform','',{action,source:'qq'})).status,401);
 assert.equal(calls.length,0);
 const a=await login(),b=await login();
 async function ask(action,source='qq',session=a,id){
  const r=await req('platform',session,{action,source,id});
  const text=await r.text();assert(!text.includes('hidden'));assert.match(r.headers.get('cache-control'),/no-store/);return {code:r.status,...JSON.parse(text)};
 }
 assert.equal((await ask('start','unsupported')).code,400);
 const challenge=await ask('start');assert.equal(challenge.code,200);
 assert.match(challenge.image,/^data:image\/png;base64,/);assert(challenge.id);
 assert.equal((await ask('poll','qq',b,challenge.id)).code,404);
 assert.equal((await ask('poll','qq',a,challenge.id)).status,'success');
 assert.equal((await ask('poll','qq',a,challenge.id)).code,404);
 const status=await ask('status');assert(status.platforms.qq.bound);assert.equal(status.platforms.netease.expired,true);
 assert.equal((await ask('disconnect')).code,200);
 assert(!cookies.qq);assert.equal(cookies.netease,'hidden-netease');
 const again=await ask('start');await req('logout',a,{});
 assert.equal((await ask('poll','qq',b,again.id)).code,404);
 assert(calls.every(c=>c.scope==='owner'));
});
test('colliding localhost ports are refused, including different paths and aliases',async t=>{
 const {folder,guest}=await fixture(t);
 assert.throws(()=>buildServer({folder,password:randomUUID(),upstream:guest+'/music',ownerUpstream:guest.replace('127.0.0.1','localhost')+'/owner',ownerSocket:''}),/独立/);
});
test('native player grants cannot cross sessions, songs, quality, or survive logout',async t=>{
 const {req,login,base}=await fixture(t);const owner=await login();
 const query='scope=owner&quality=high',path='audio/s-private?'+query;
 const player=url=>fetch(base+'/api/'+url,{headers:{'user-agent':'NSPlayer/12.00.123 WMFSDK/12.00.123'}});
 assert.equal((await req('delegate?'+query,'',{id:'s-private'})).status,401);
 const {grant}=await (await req('delegate?'+query,owner,{id:'s-private'})).json();
 const url=path+'&grant='+grant;
 assert.equal((await req(url)).status,404);
 assert.equal((await player(url.replace('high','standard'))).status,404);
 assert.equal((await player(url.replace('s-private','s-test'))).status,404);
 assert.equal((await player(url.replace('scope=owner','scope=guest'))).status,404);
 assert.equal(await (await player(url)).text(),'owner');
 await req('logout',owner,{});
 assert.equal((await player(url)).status,404);
});
test('a configured guest resolver is quarantined before any track request',async t=>{
 const {req,calls,login}=await fixture(t,{guestCredentials:{qq:'not-anonymous'}});
 for(const resource of ['audio','cover','lyrics'])assert.equal((await req(resource+'/s-test')).status,503);
 assert(calls.every(c=>c.scope==='public'&&c.path==='cookies'));
 assert.equal(await (await req('audio/s-test',await login())).text(),'owner');
});
for(const cancel of ['cancel','logout']){
 test('restore previous binding after a late QR success on '+cancel,async t=>{
  const started=Promise.withResolvers(),finish=Promise.withResolvers();
  const {req,login,cookies}=await fixture(t,{beforeSuccess:async()=>{started.resolve();await finish.promise}});
  const owner=await login();
  cookies.qq='previous';
  const {id}=await (await req('platform',owner,{action:'start',source:'qq'})).json();
  const poll=req('platform',owner,{action:'poll',source:'qq',id});
  await started.promise;
  if(cancel==='logout')await req('logout',owner,{});
  else await req('platform',owner,{action:'cancel',source:'qq',id});
  finish.resolve();
  assert.equal((await poll).status,404);
  assert.equal(cookies.qq,'previous');assert.equal(cookies.netease,'hidden-netease');
 });
}
test('unavailable private socket fails closed even when guest networking works',async t=>{
 const {folder,guest,calls}=await fixture(t);
 const password=randomUUID();
 const base=await listen(t,buildServer({username:'tester',folder,password,upstream:guest+'/music',ownerUpstream:guest+'/music',ownerSocket:join(folder,'absent.sock')}));
 const headers={origin:base,'content-type':'application/json','x-donson':'1'};
 const login=await fetch(base+'/api/login',{method:'POST',headers,body:JSON.stringify({username:'tester',password})});
 const cookie=login.headers.get('set-cookie').split(';')[0];
 const res=await fetch(base+'/api/audio/s-test',{headers:{cookie}});
 assert.equal(res.status,502);assert.equal(calls.length,0);
 assert.equal((await fetch(base+'/api/audio/s-test')).status,206);
});
test('slow or unavailable owner providers do not discard healthy results or use a guest endpoint',async t=>{
 const {MusicDL}=await import('../src/upstream.mjs');
 const called=[];
 const transport=async(socket,url)=>{
  const platform=url.searchParams.get('sources');called.push([socket,platform]);
  if(platform==='qq')throw Error('provider unavailable');
  return new Response('<li class="song-card" data-id="123" data-source="'+platform+'" data-name="Demo" data-artist="Test"></li>');
 };
 const d=new MusicDL('http://127.0.0.1:37784/music','',{socket:'owner-only',priority:'kuwo',transport});
 const rows=await d.search('Demo',new AbortController().signal);
 assert.deepEqual(rows.map(r=>r.source),['kuwo','netease','kugou']);
 assert.equal(called.length,4);assert(called.every(([socket])=>socket==='owner-only'));
});
