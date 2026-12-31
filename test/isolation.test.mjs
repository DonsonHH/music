import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer,request as httpRequest} from 'node:http';
import {randomUUID} from 'node:crypto';
import {mkdtemp,rm,writeFile,readdir,readFile} from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {once} from 'node:events';
import {buildServer} from '../server.mjs';
import {serveMedia} from '../src/media.mjs';
import {sources} from '../src/sources.mjs';

test('quality choices expire after a day, are private to a grant and never retain a partial ladder for a day',async t=>{
  let now=Date.now(),calls=0;
  t.mock.method(Date,'now',()=>now);
  const {owner,guest}=sources({upstream:'http://127.0.0.1:1',ownerUpstream:'http://127.0.0.1:2'});
  const track={source:'qq',remoteId:'demo',duration:100};
  const client={async inspectLevels(_,signal,meta){
    calls++;if(calls===5)meta.reason='timeout';
    return {source:'qq',tiers:['high'],state:'ready'};
  }};
  async function read(pool,grant,refresh=false){
    const trace={};
    await pool.trackLevels(client,track,new AbortController().signal,trace,refresh,grant);
    return trace;
  }
  await read(owner,'a');now+=23*3600000;
  assert.equal((await read(owner,'a')).remainingMs,3600000);
  assert.equal(calls,1);
  await read(guest,'a');await read(owner,'b');assert.equal(calls,3);
  now+=3600000;await read(owner,'a');assert.equal(calls,4);
  owner.retireLevels('qq');await read(owner,'a');
  now+=13000;await read(owner,'a');assert.equal(calls,6);
  await read(owner,'a',true);assert.equal(calls,7);
});

test('an active preview discovered during an outstanding quality inspection overrides its manual tiers',async()=>{
 const active={source:'qq',remoteId:'demo',id:'s-private'};
 const pending=Promise.withResolvers();
 let preview=false;
 const dl={active:()=>active,details:()=>({preview})};
 const response=serveMedia({},null,'quality',active,{
   personal:true,params:new URLSearchParams(),signal:new AbortController().signal,
   trace:{info:{}},accounts:{inspectionGrant:()=>1},requireUser(){},
   pool:{get:()=>dl,trackLevels:()=>pending.promise},json:(_,value)=>value
 });
 preview=true;
 pending.resolve({source:'qq',tiers:['high'],state:'ready'});
 assert.deepEqual(await response,{source:'qq',state:'preview',tiers:[]});
});
import {platformAccess} from '../src/platforms.mjs';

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
  await writeFile(join(folder,'library.json'),JSON.stringify({tracks:{[item.id]:item,'s-private':{...item,id:'s-private',public:false,...opts.recording}},likes:[],lists:[]}));
 const calls=[],cookies={netease:'hidden-netease'},pw=randomUUID();
 const create=scope=>createServer(async(req,res)=>{
  const u=new URL(req.url,'http://stub'),path=u.pathname.slice(7),params=u.searchParams;
  calls.push({scope,path,quality:params.get('quality'),id:params.get('id'),cookie:req.headers.cookie});
  if(path==='cookies'){
   if(scope==='public')return res.end(JSON.stringify(opts.guestCredentials||{}));
   if(req.method==='POST'){
    const data=[];for await(const b of req)data.push(b);
    const update=JSON.parse(Buffer.concat(data));
    if(opts.refuseDisconnect&&update.netease==='')return res.end('{"status":"ignored"}');
    Object.assign(cookies,update);return res.end('{"status":"ok"}');
   }
   const snapshot=JSON.stringify(cookies);
   await opts.beforeBindings?.();
   return res.end(snapshot);
  }
  if(path==='settings'&&opts.probeFailed)return res.writeHead(503).end('hidden');
  if(path==='settings'&&opts.settings)return res.end(JSON.stringify(opts.settings()));
  if(path==='settings')return res.end(JSON.stringify({audioQualityOptions:{qq:[{value:'high',secret:'hidden'}]},audioQualityWarnings:{netease:'cookie expired',qq:opts.warning},private:'hidden'}));
  if(path==='inspect'&&opts.inspectStatus)return res.writeHead(opts.inspectStatus,{'retry-after':'30'}).end('hidden');
  if(path==='inspect'&&opts.inspect)return res.end(JSON.stringify(await opts.inspect(params)));
  if(path==='qr_login/soda'){
   if(req.method==='POST')return res.end(JSON.stringify({key:'hidden-soda',url:'https://bff-pc.qishui.com/light/invoke/scan_login?token=hidden-soda'}));
   if(opts.sms)return res.end(JSON.stringify({status:'scanned',extra:{need_sms:'true',mobile:'hidden-mobile'}}));
   cookies.soda='hidden-soda-cookie';
   return res.end(JSON.stringify({status:'success',cookie:cookies.soda,extra:{cookie_saved:'true'}}));
  }
  if(path==='qr_login/qq'){
   if(req.method==='POST')return res.end(JSON.stringify({key:'hidden-key',image_url:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO9pWoYAAAAASUVORK5CYII=',extra:{access:'hidden'}}));
   assert.equal(params.get('key'),'hidden-key');await opts.beforeSuccess?.();
   if(opts.unchanged)return res.end('{"status":"success"}');
   cookies.qq='hidden-qq';
   if(opts.lostReply)return res.destroy();
   if(opts.badReply)return res.end('{');
   return res.end(JSON.stringify({status:'success',cookie:cookies.qq,extra:{cookie_saved:'true'},cookies}));
  }
  if(path==='search'){
   res.end('<li class="song-card" data-id="alt" data-source="kuwo" data-name="Azure" data-artist="Cloud" data-duration="100" data-cover="https://y.qq.com/cover.jpg?token=do-not-store#private"></li>');return;
  }
  if(path==='lyric'&&opts.lyricDown)return res.writeHead(502).end();
  if(path==='lyric')return res.end('[00:00]'+scope+'-'+params.get('source'));
  if(path==='cover_proxy')return res.writeHead(200,{'content-type':'image/jpeg'}).end(scope);
  if(path==='download'){
   if(opts.rejectRange&&req.headers.range==='bytes=5-')return res.writeHead(opts.rejectRange,{'retry-after':'60'}).end();
   if(opts.qqDown&&params.get('source')==='qq')return res.writeHead(404).end();
   if(opts.resume&&req.headers.range==='bytes=10-'){
    const total=opts.mismatched?4000:3000;
    return res.writeHead(206,{'content-type':'audio/mpeg','content-range':'bytes 10-13/'+total,'content-length':4}).end('next');
   }
   if(opts.midstream){
    res.writeHead(200,{'content-type':'audio/mpeg','content-length':'3000'});
    res.write('ID3-header');
    setTimeout(()=>res.destroy(),opts.midstream).unref();
    return;
   }
   if(scope==='public'&&params.get('id')==='original')return res.writeHead(404).end();
   res.writeHead(206,{'Content-Type':'audio/mpeg','Content-Range':'bytes 0-4/4000000','set-cookie':'hidden=secret'});
   return res.end(scope);
  }
  res.writeHead(404).end();
 });
 const guest=await listen(t,create('public')),personal=await listen(t,create('owner'));
 const app=buildServer({folder,username:'listener',password:pw,upstream:guest+'/music',ownerUpstream:personal+'/music',ownerSocket:'',ownerSession:'demo-token',sessionMs:opts.sessionMs,writeDiagnostic:opts.writeDiagnostic});
 const base=await listen(t,app);
 const req=(path,cookie='',data)=>fetch(base+'/api/'+path,{method:data?'POST':'GET',headers:{origin:base,'content-type':'application/json','x-donson':'1',cookie},body:data?JSON.stringify(data):undefined});
 const login=async()=> (await req('login','',{username:'listener',password:pw})).headers.get('set-cookie').split(';')[0];
 return {req,calls,login,cookies,folder,guest,base,app};
}
test('preloading bounds the first file range and never starts an external stream or an inspection',async t=>{
 const {base,login,calls,req}=await fixture(t);
 const cookie=await login();
 const read=(path,range)=>fetch(base+'/api/audio/'+path+'?preload=1&scope=owner&profile=owner',
   {headers:{cookie,...range&&{range}}});
 const first=await read('morning','bytes=0-'),head=Buffer.from(await first.arrayBuffer());
 const media=await readFile('starter/audio/morning.mp3');
 assert.equal(first.status,206);assert(head.length>=65536&&head.length<=262144&&head.length<media.length);
 assert.equal(first.headers.get('content-range'),`bytes 0-${head.length-1}/${media.length}`);
 assert.deepEqual(head,media.subarray(0,head.length));
 let delivered=false;
 const continuation=read('morning',`bytes=${head.length}-`).then(r=>{delivered=true;return r});
 await delay(120);
 assert(!delivered,'a speculative continuation must wait for the chosen recording');
 await req('active/morning?scope=owner&profile=owner&preload=2',cookie);
 assert(!delivered,'another decoder cannot release this one');
 await req('active/morning?scope=owner&profile=owner&preload=1',cookie);
 const tail=await continuation;
 assert.deepEqual(Buffer.from(await tail.arrayBuffer()),media.subarray(head.length));
 assert.equal((await read('morning','bytes=0-1')).headers.get('content-length'),'2');
 assert.equal((await read('morning')).status,416);
 assert.equal((await read('s-private','bytes=0-')).status,404);
 for(let i=2;i<=17;i++){
   const r=await fetch(base+'/api/audio/morning?preload='+i,{headers:{cookie,range:'bytes=0-1'}});
   assert.equal(r.status,206);await r.arrayBuffer();
 }
 assert.equal((await req('active/morning?scope=owner&profile=owner&preload=1',cookie)).status,409);
 const expired=await fetch(base+'/api/audio/morning?preload=1',{headers:{cookie,range:'bytes=343000-'},signal:AbortSignal.timeout(1500)});
 assert.equal(expired.status,416,'a displaced speculative request must not read the whole tail');
 const seek=await fetch(base+'/api/audio/morning',{headers:{cookie,range:'bytes=343000-343003'},signal:AbortSignal.timeout(1500)});
 assert.equal(seek.status,206);assert.deepEqual(Buffer.from(await seek.arrayBuffer()),media.subarray(343000,343004));
 const quality=await req('quality/s-private?scope=owner&profile=owner&cached=1',cookie);
 assert.deepEqual(await quality.json(),{source:'qq',state:'uncached',tiers:[]});
 assert.equal(calls.length,0);
});
test('the private quality picker only offers verified renditions for this recording, never a preview or a downgraded tier',async t=>{
 const {req,login,calls}=await fixture(t,{inspect:async p=>{
   assert.equal(p.get('id'),'original');
   assert.equal(p.get('source'),'qq');
   const standard=p.get('quality')==='standard';
   return {valid:true,preview_only:false,bitrate:standard?'128 kbps':'320 kbps',
     url:'https://example.invalid/'+(standard?'M500':'M800')+'fixture.mp3?private=hidden'};
 }});
 const sid=await login();
 const url='quality/s-private?scope=owner&profile=owner&quality=high&take=demo';
 assert.equal((await req('quality/s-test')).status,401);
 assert.equal((await req('quality/s-private?scope=guest',sid)).status,403);
 assert.equal((await req(url.replace('s-private','s-absent'),sid)).status,404);
 assert.equal((await req(url.replace('profile=owner','profile=other'),sid)).status,404);
 assert.equal(calls.length,0,'untrusted requests cannot trigger a platform check');
 const res=await req(url,sid);
 assert.equal(res.status,200);assert.match(res.headers.get('cache-control'),/no-store/);
 const rated=await res.json();
 assert.deepEqual(rated,{source:'qq',tiers:['standard','high'],state:'ready'});
 assert(calls.length>0&&calls.length<=7&&calls.every(c=>c.path==='inspect'&&c.scope==='owner'));
 const count=calls.length;
 assert.deepEqual(await (await req(url+'&cached=1',sid)).json(),rated);
 assert.deepEqual(await (await req(url,sid)).json(),rated);
 assert.equal(calls.length,count,'short-lived results can be reused within one account');
 assert.deepEqual(await (await req('quality/morning',sid)).json(),{source:'studio',tiers:[],state:'original'});
 assert.equal(calls.length,count,'local samples do not call the resolver');
});
test('overlapping Jamendo bitrate windows cannot turn one MP3 into two selectable encodings',async t=>{
 const {req,login}=await fixture(t,{recording:{source:'jamendo',remoteId:'124'},inspect:async p=>({
   valid:true,preview_only:false,bitrate:'96 kbps',url:'https://example.invalid/shared.mp3?token='+p.get('quality')
 })});
 assert.deepEqual((await (await req('quality/s-private',await login())).json()).tiers,['low']);
});
test('unusable media URLs cannot attest a selectable version even with a plausible bitrate',async t=>{
 const invalid={standard:'not a URL',high:'https://example.invalid/error.html',lossless:'file:///tmp/not-a-song.flac',master:'https://secret@example.invalid/F000auth.flac'};
 const {req,login}=await fixture(t,{inspect:async p=>({valid:true,preview_only:false,
   bitrate:p.get('quality')==='high'?'320 kbps':'128 kbps',url:invalid[p.get('quality')]
 })});
 assert.deepEqual(await (await req('quality/s-private',await login())).json(),{source:'qq',state:'unknown',tiers:[]});
});
test('the same lossless path and small bitrate changes never prove a hi-res version',async t=>{
 const {req,login}=await fixture(t,{recording:{source:'netease',remoteId:'123'},inspect:async p=>({
   valid:true,preview_only:false,bitrate:p.get('quality')==='hires'?'970 kbps':'950 kbps',
   url:'https://example.invalid/shared.flac?sig='+p.get('quality')
 })});
 assert.deepEqual((await (await req('quality/s-private',await login())).json()).tiers,['lossless']);
});
test('Bilibili hi-res requires the corresponding DASH audio identifier, not an ordinary FLAC',async t=>{
 let name='ordinary.flac';
 const {req,login}=await fixture(t,{recording:{source:'bilibili',remoteId:'BV123|456'},inspect:async()=>({
   valid:true,preview_only:false,bitrate:'940 kbps',url:'https://example.invalid/'+name
 })});
 const sid=await login();
 assert.deepEqual((await (await req('quality/s-private',sid)).json()).tiers,[]);
 name='audio-30251.m4s';
 assert.deepEqual((await (await req('quality/s-private?refresh=1',sid)).json()).tiers,['hires']);
});
test('a single signed media path cannot appear twice when inspect reports conflicting tiers',async t=>{
 const {req,login}=await fixture(t,{recording:{source:'netease',remoteId:'123'},inspect:async p=>({
   valid:true,preview_only:false,bitrate:p.get('quality')==='hires'?'1770 kbps':'960 kbps',
   url:'https://example.invalid/song-hires.flac?token='+p.get('quality')
 })});
 const result=await (await req('quality/s-private',await login())).json();
 assert.deepEqual(result,{source:'netease',tiers:['hires'],state:'ready'});
});
test('contradictory bitrate estimates on the same unmarked media cannot prove distinct versions',async t=>{
 const {req,login}=await fixture(t,{recording:{source:'kuwo',remoteId:'123'},inspect:async p=>({
   valid:true,preview_only:false,bitrate:p.get('quality')==='high'?'320 kbps':'128 kbps',
   url:'https://example.invalid/shared.mp3?token='+p.get('quality')
 })});
 const result=await (await req('quality/s-private',await login())).json();
 assert.deepEqual(result,{source:'kuwo',tiers:[],state:'unknown'});
});
test('verified QQ extended tiers use their actual filenames, never a guessed Hi-Res alias',async t=>{
 const files={standard:'M500track.mp3',high:'M800track.mp3',lossless:'F000track.flac',ultra:'O801track.ogg',
   master:'F000track.flac'};
 const {req,login,calls}=await fixture(t,{inspect:async p=>{
   const filename=files[p.get('quality')];
   return filename?{valid:true,preview_only:false,url:'https://example.invalid/'+filename+'?do-not-return=1'}:{valid:false};
 }});
 const sid=await login();
 const pick=await (await req('quality/s-private?scope=owner',sid)).json();
 assert.deepEqual(pick,{source:'qq',state:'ready',tiers:['standard','high','ultra','lossless']});
 assert.equal(calls.some(c=>c.quality==='hires'),false);
 assert.equal((await req('audio/s-private?scope=owner&quality=ultra',sid)).status,206);
 assert.equal(calls.at(-1).quality,'ultra');
});
test('changing quality after automatic replacement stays on the audible version and never changes a locked source',async t=>{
 const opts={qqDown:true,inspect:async p=>{
   const high=p.get('quality')==='high';
    return {valid:true,preview_only:false,bitrate:high?'320 kbps':'128 kbps',url:'https://example.invalid/'+(high?'demo-320':'demo-128')+'.mp3'};
 }};
 const {req,login,calls}=await fixture(t,opts),sid=await login();
 const query='?scope=owner&quality=high&take=one';
 assert.equal((await req('audio/s-private'+query,sid)).status,206);
 opts.qqDown=false;
 assert.equal((await (await req('active/s-private'+query,sid)).json()).source,'kuwo');
 const result=await (await req('quality/s-private'+query,sid)).json();
 assert.deepEqual(result,{source:'kuwo',state:'ready',tiers:['standard','high']});
 assert(calls.filter(c=>c.path==='inspect').every(c=>c.id==='alt'));
 const changed=query.replace('high','standard');
 assert.equal((await req('audio/s-private'+changed,sid)).status,206);
 assert.equal(calls.at(-1).id,'alt','keep the real provider through a quality change');
 assert.equal((await (await req('active/s-private'+changed,sid)).json()).source,'kuwo');
 assert.equal((await req('audio/s-private'+changed+'&fallback=0',sid)).status,206);
 assert.equal(calls.at(-1).id,'original','a lock starts at the explicitly chosen provider');
 assert.equal((await req('audio/s-private'+changed.replace('one','two'),sid)).status,206);
 assert.equal(calls.at(-1).id,'original','a fresh play gets a fresh source choice');
});
test('the quality picker shares bounded work and never promotes ambiguous or preview-only files',async t=>{
 const start=Promise.withResolvers(),release=Promise.withResolvers();let active=0,peak=0;
 const {req,login,base,calls}=await fixture(t,{inspect:async p=>{
   start.resolve();peak=Math.max(++active,peak);await release.promise;active--;
   if(p.get('quality')==='standard')return {valid:true,preview_only:true,bitrate:'128 kbps'};
   if(p.get('quality')==='high')return {valid:true,preview_only:false,bitrate:'-',url:'https://example.invalid/hidden'};
   return {valid:false,reason:'resolution_failed'};
 }});
 const first=await login(),second=await login();
 const ctl=new AbortController();
 const abandoned=fetch(base+'/api/quality/s-private?take=one',{headers:{cookie:first},signal:ctl.signal}).catch(e=>e.name);
 await start.promise;
 const other=req('quality/s-private?take=two&quality=lossless',second);
 await delay(60);ctl.abort();assert.equal(await abandoned,'AbortError');
 release.resolve();
 assert.deepEqual(await (await other).json(),{source:'qq',state:'preview',tiers:[]});
 assert(peak<=2&&calls.filter(c=>c.path==='inspect').length<=4);
});
function expiringSource(){
 const state={expired:false,premium:true};
 const opts={recording:{source:'netease',remoteId:'123'},
   settings:()=>({audioQualityOptions:{netease:[{value:'standard'}]},audioQualityWarnings:{netease:state.expired?'expired':''}}),
   inspect:async params=>{
     const premium=state.premium&&params.get('quality')==='lossless';
     return {valid:true,preview_only:false,bitrate:premium?'945 kbps':'128 kbps',url:'https://example.invalid/song.'+(premium?'flac':'mp3')};
   }};
 return {opts,state};
}
test('expiry followed by confirmation of the same binding must not revive cached premium tiers',async t=>{
 const {opts,state}=expiringSource(),{login,req}=await fixture(t,opts),sid=await login();
 const peer=await login(),version=async()=> (await (await req('session',peer)).json()).inspectionVersion;
 assert(!Object.hasOwn(await (await req('session')).json(),'inspectionVersion'));
 const baseline=await version();
 assert.match(baseline,/^[a-f0-9]{24}$/);
 assert.equal((await (await req('library',sid)).json()).inspectionVersion,baseline);
 const status=async()=> (await (await req('platform',sid,{action:'status'})).json()).platforms.netease;
 const read=async()=> (await (await req('quality/s-private',sid)).json()).tiers;
 const before=await status();
 assert.deepEqual(await read(),['standard','lossless']);
 assert.equal(await version(),baseline,'reading a saved binding preserves the cache');
 state.expired=true;state.premium=false;
 assert((await status()).expired);
 const expired=await version();
 assert.notEqual(expired,baseline);
 assert.deepEqual(await read(),[]);
 state.expired=false;const restored=await status();
 assert(!restored.expired);
 assert.notEqual(await version(),expired);
 assert.notEqual(await version(),baseline);
 assert.equal(restored.revision,before.revision,'no credential was changed');
 assert.deepEqual(await read(),['standard']);
});
test('expiry frees an in-flight inspection slot and the old reply cannot supersede fresh rights',async t=>{
 const {opts,state}=expiringSource(),answer=opts.inspect;
 const started=Promise.withResolvers(),release=Promise.withResolvers();
 opts.inspect=async params=>{
   const data=await answer(params);
   if(state.premium){started.resolve();await release.promise}
   return data;
 };
 const {login,req}=await fixture(t,opts),sid=await login();
 const status=async()=> (await (await req('platform',sid,{action:'status'})).json()).platforms.netease;
 await status();
 const pending=req('quality/s-private',sid);
 try{
   await started.promise;
   state.expired=true;state.premium=false;assert((await status()).expired);
   state.expired=false;assert(!(await status()).expired);
   const fresh=await req('quality/s-private',sid);
   assert.equal(fresh.status,200);
   assert.deepEqual((await fresh.json()).tiers,['standard']);
 }finally{release.resolve()}
 assert.equal((await pending).status,409);
});
test('first read-only binding check leaves concurrent inspections intact, with or without a saved grant',async t=>{
 for(const bound of [false,true]){
   const started=Promise.withResolvers(),release=Promise.withResolvers();
   const {req,login,cookies}=await fixture(t,{inspect:async()=>{
     started.resolve();await release.promise;
     return {valid:true,preview_only:false,url:'https://example.invalid/M500test.mp3'};
   }});
   if(bound)cookies.qq='simulated-unchanged';
   const first=await login(),second=await login(),quality=req('quality/s-private',first);
   try{
     await started.promise;
     const status=await (await req('platform',second,{action:'bindings'})).json();
     assert.equal(status.platforms.qq.bound,bound);
   }finally{release.resolve()}
   const result=await quality;
   assert.equal(result.status,200,'first read while bound='+bound);
   assert.deepEqual((await result.json()).tiers,['standard']);
 }
});
test('a replaced grant cancels its pending track inspection and cached checks cannot leak into the replacement',async t=>{
 const started=Promise.withResolvers(),release=Promise.withResolvers();let replacement=false;
 const {req,login,cookies,calls}=await fixture(t,{inspect:async()=>{
   const old=!replacement;
   if(old){started.resolve();await release.promise}
   return {valid:true,preview_only:false,url:'https://example.invalid/'+(old?'F000old.flac':'M500new.mp3')};
 }});
 cookies.qq='old-cookie';const sid=await login();
 const other=await login(),version=async()=> (await (await req('session',other)).json()).inspectionVersion;
 const oldVersion=await version();
 const inspect=()=>req('quality/s-private?scope=owner',sid);
 const previous=inspect();await started.promise;
 const {id}=await (await req('platform',sid,{action:'start',source:'qq'})).json();
 const result=await req('platform',sid,{action:'poll',source:'qq',id});
 replacement=true;release.resolve();
 assert.equal(result.status,200);assert.equal((await result.json()).status,'success');
 assert.equal((await previous).status,409,'the superseded request is stale, not a resolver outage');
 const fresh=await inspect(),newVersion=await version();
 assert.notEqual(newVersion,oldVersion);
 assert.equal(fresh.headers.get('x-music-levels-version'),newVersion);
 assert.deepEqual((await fresh.json()).tiers,['standard']);
 assert(calls.filter(c=>c.path==='inspect').length<=6);
});
test('unconfirmed quality inspections and limits have a private reference without resolver details',async t=>{
 const {req,login,app,calls}=await fixture(t,{inspect:async()=>({valid:false,reason:'rate_limited',url:'hidden'})});
 const sid=await login(),r=await req('quality/s-private',sid);
 const ref=r.headers.get('x-music-ref');assert.match(ref||'',/^[a-f0-9]{12}$/);
 assert.deepEqual(await r.json(),{state:'unknown',source:'qq',tiers:[]});
 const rows=(await app.manage({action:'overview',diagnostics:true})).diagnostics;
 const row=rows.find(v=>v.ref===ref);assert.equal(row.op,'quality');assert.equal(row.kind,'unknown');
 assert.equal(row.reason,'limited');assert.equal(row.source,'qq');assert.equal(row.stage,'resolver');
 assert.doesNotMatch(JSON.stringify(rows),/hidden|s-private|demo-token/);
 assert(calls.length<=2,'do not continue the ladder after receiving a limit');
});
test('private diagnostics explain QQ failures and keep browser reports bounded, redacted and off the web',async t=>{
 const journal=[];
 const {req,login,cookies,app}=await fixture(t,{writeDiagnostic:line=>journal.push(line),
   inspect:async()=>({valid:false,reason:'resolution_failed',url:'hidden-upstream-url'})});
 const owner=await login();cookies.qq='hidden-qq';
 const read=async()=> (await app.manage({action:'overview',diagnostics:true})).diagnostics;
 assert.equal((await req('diagnostics')).status,401);
 assert.equal((await req('diagnostics',owner)).status,405);
 assert.equal((await req('diagnostics','',{op:'mine',kind:'network'})).status,401);
 assert.equal((await app.manage({action:'overview'})).diagnostics,undefined);
 assert.equal((await req('diagnostics',owner,{kind:'raw',op:'mine',message:'hidden-raw'})).status,400);
 const probe=await req('platform',owner,{action:'playback',source:'qq'});
 assert.equal(probe.status,200);const ref=probe.headers.get('x-music-ref');assert.match(ref,/^[a-f0-9]{12}$/);
 const rows=await read();
 assert(rows.some(row=>row.ref===ref&&row.source==='qq'&&row.kind==='unconfirmed'&&row.op==='playback'));
 const response=await req('explore?op=mine&source=qq&q=hidden-search',owner);
 const failedRef=response.headers.get('x-music-ref');
 assert.equal(response.status,502);
 assert((await read()).some(r=>r.ref===failedRef&&r.source==='qq'&&r.op==='mine'&&r.stage==='resolver'&&r.ms>=0));
 const report={op:'mine',kind:'gateway',status:502,source:'qq',ms:340,recovered:true,body:'hidden-body',q:'hidden-search'};
 const post=()=>req('diagnostics',owner,report);
 const reported=await post();assert.equal(reported.status,200);
 const receipt=await reported.json();assert.deepEqual(Object.keys(receipt),['ref']);
 const log=await read();
 assert(log.some(r=>r.ref===receipt.ref&&r.stage==='browser'&&r.recovered&&r.status===502));
 assert.doesNotMatch(JSON.stringify({journal,log}),/hidden|listener|Azure|Cloud|https?:|cookie|s-test|127\.0\.0\.1/i);
 assert(journal.some(line=>line.includes(ref)));
 for(let i=1;i<8;i++)assert.equal((await post()).status,200);
 assert.equal((await post()).status,429);
 assert.equal((await req('library',owner)).status,200);
});
test('QQ plays link provider, media and browser events without storing the supplied take or arbitrary fields',async t=>{
 const journal=[];
 const {req,login,cookies,app,folder}=await fixture(t,{qqDown:true,lyricDown:true,writeDiagnostic:line=>journal.push(line),
   inspect:async()=>({valid:false,reason:'upstream_timeout'})});
 cookies.qq='hidden';const sid=await login(),take='private-take';
 const first=await req('audio/s-private?take='+take+'&fallback=0',sid);
 assert.equal(first.status,502);
 const state=await (await req('active/s-private?take='+take+'&fallback=0',sid)).json();
 assert.equal(state.reason,'missing');
 const report={op:'audio',kind:'network',take,ms:1600,mediaCode:2,source:'netease',url:'hidden'};
 assert.equal((await req('diagnostics',sid,{...report,take:'unknown'})).status,400);
 assert.equal((await req('diagnostics',sid,{...report,kind:'expired'})).status,400);
 assert.equal((await req('diagnostics',sid,report)).status,200);
 await req('platform',sid,{action:'playback',source:'qq',take});
 const next=await req('audio/s-private?take=another',sid);
 assert.equal(await next.text(),'owner');
 assert.equal((await req('diagnostics',sid,{...report,take:'another',kind:'playing',mediaCode:92})).status,200);
 assert.equal((await req('lyrics/s-private?take=another',sid)).status,502);
 await req('diagnostics',sid,{...report,take:'another',kind:'interrupted',waitMs:7210,bufferedMs:50,seeking:true,actual:'qq',position:211});
 app.flushDiagnostics();
 const rows=JSON.parse(await readFile(join(folder,'diagnostics.json'),'utf8'));
 const failed=rows.find(r=>r.ref===state.ref);assert.match(failed.play,/^[a-f0-9]{12}$/);
 assert.equal(failed.phase,'headers');assert.equal(failed.upstream,404);
 assert.equal(failed.reason,'missing');assert(Number.isInteger(failed.headersMs));
 const linked=rows.filter(r=>r.play===failed.play);
 assert(linked.some(r=>r.op==='playback'&&r.reason==='timeout'));
 assert(linked.some(r=>r.stage==='browser'&&r.mediaCode===2&&r.source==='qq'));
 const switched=rows.find(r=>r.kind==='fallback');
 assert.notEqual(switched.play,failed.play);assert.equal(switched.actual,'kuwo');
 assert(rows.some(r=>r.play===switched.play&&r.kind==='playing'&&!r.mediaCode&&r.actual==='kuwo'));
 assert(rows.some(r=>r.play===switched.play&&r.op==='lyrics'&&r.actual==='kuwo'));
 const stall=rows.find(r=>r.play===switched.play&&r.kind==='interrupted');
 assert.equal(stall.actual,'kuwo');assert.equal(stall.waitMs,7210);assert.equal(stall.bufferedMs,50);
 assert.equal(stall.seeking,true);assert(!('position' in stall));
 assert.doesNotMatch(JSON.stringify([rows,journal]),/private|hidden|another|s-test|listener|127\.0\.0\.1|Azure|Cloud|cookie|https?:/i);
});
test('a server restart retains only recent, allowlisted diagnostics outside every web route',async t=>{
 const {folder,app,login,req}=await fixture(t);
 const sid=await login();
 const result=await req('diagnostics',sid,{op:'mine',kind:'gateway',source:'qq',status:502,ms:320,q:'hidden-title'});
 const {ref}=await result.json();
 assert.equal((await req('download',sid,{ids:['s-private']})).status,403);
 const read=async server=>(await server.manage({action:'overview',diagnostics:true})).diagnostics;
 const prior=await read(app);assert(prior.some(r=>r.op==='download'&&r.source==='qq'&&r.status===403));
 await new Promise(resolve=>app.close(resolve));
 const reopen=async()=>{
   const next=buildServer({folder,password:randomUUID(),ownerSocket:''});
   const address=await listen(t,next);
   assert.equal((await fetch(address+'/diagnostics.json')).status,404);
   assert.equal((await fetch(address+'/api/diagnostics')).status,401);
   return next;
 };
 const second=await reopen();
 assert((await read(second)).some(r=>r.ref===ref&&r.kind==='gateway'),'a restart must not erase a recent incident');
 const file=join(folder,'diagnostics.json'),rows=JSON.parse(await readFile(file,'utf8'));
 assert.doesNotMatch(JSON.stringify(rows),/hidden|listener|s-private|cookie|127\.0\.0\.1/i);
 await new Promise(resolve=>second.close(resolve));
 const fake={time:Date.now(),stage:'site',op:'audio',kind:'response',source:'qq',status:502,ms:44,secret:'hidden'};
 const saved=Array.from({length:137},(_,i)=>({...fake,ref:i.toString(16).padStart(12,'0')}));
 saved.push({...fake,ref:'aa0000000000',time:Date.now()-8*86400000},{...fake,ref:'<bad>'},{...fake,ref:'ab0000000000',time:Date.now()+86400000});
 await writeFile(file,JSON.stringify(saved));
 const third=await reopen(),restored=await read(third);
 assert.equal(restored.length,120);assert.equal(restored[0].ref,'000000000088');
 assert.doesNotMatch(JSON.stringify(restored),/hidden|aa0000000000|ab0000000000|<bad>/);
 await new Promise(resolve=>third.close(resolve));
 await writeFile(file,'{broken');
 const fourth=await reopen();
 assert.deepEqual(await read(fourth),[]);
 assert.equal((await fourth.manage({action:'overview'})).ok,true);
});
test('normal streams stay quiet, fallback is traceable and a broken log sink never blocks playback',async t=>{
 const {req,login,app}=await fixture(t,{writeDiagnostic:()=>{throw Error('sink failed')}});
 const sid=await login();
 const events=async()=> (await app.manage({action:'overview',diagnostics:true})).diagnostics;
 assert.equal((await req('audio/s-test',sid)).status,206);
 assert.deepEqual(await events(),[]);
 const response=await req('audio/s-test');
 assert.equal(response.status,206);assert.equal(await response.text(),'public');
 const rows=await events();
 assert(rows.some(e=>e.op==='audio'&&e.kind==='fallback'&&e.source==='qq'&&e.actual==='kuwo'));
 assert(!JSON.stringify(rows).includes('s-test'));
 const missing=await req('audio/s-test?fallback=0');
 assert.equal(missing.status,502);
 const failRef=missing.headers.get('x-music-ref');
 assert.match(failRef,/^[a-f0-9]{12}$/);
 const failed=(await events()).find(row=>row.ref===failRef);
 assert.equal(failed.kind,'unavailable');assert.equal(failed.upstream,404);
});
test('mid-stream origin loss, user cancellation and an unbound playlist are different outcomes',async t=>{
 const opts={midstream:90}, {req,login,app}=await fixture(t,opts);
 const sid=await login();
 const events=async()=> (await app.manage({action:'overview',diagnostics:true})).diagnostics;
 const mine=await req('explore?op=mine&source=qq',sid);assert.equal((await mine.json()).connected,false);
 assert.equal((await events()).length,0);
 const first=await req('audio/s-test?take=first',sid);
 await assert.rejects(first.arrayBuffer());
 await delay(25);
 const found=(await events()).find(e=>e.ref===first.headers.get('x-music-ref'));
 assert.equal(found?.kind,'interrupted');assert.equal(found?.stage,'media');
 const state=await (await req('active/s-test?take=first',sid)).json();
 assert.equal(state.ref,found.ref);assert(state.restart);
 const stopped=await req('audio/s-test?take=cancelled',sid);
 await stopped.body.cancel();await delay(170);
 assert(!(await events()).some(e=>e.ref===stopped.headers.get('x-music-ref')));
});
test('a rejected continuation must not reopen the provider or blame QQ for a substitute error',async t=>{
 const opts={};const {app,base,req,login,calls}=await fixture(t,opts),sid=await login();
 for(const [code,reason,fallback] of [[401,'denied',0],[403,'denied',0],[404,'missing',0],[429,'limited',0],[503,'upstream',0],[403,'denied',1]]){
   opts.qqDown=!!fallback;opts.rejectRange=code;
   const key='s-test?take=stop-'+code+'-'+fallback+'&fallback='+fallback;
   await (await req('audio/'+key,sid)).text();
   const before=calls.length;
   const r=await fetch(base+'/api/audio/'+key,{headers:{cookie:sid,range:'bytes=5-'}});
   assert.equal(r.status,502);assert.equal(calls.length,before+1);
   const status=await (await req('active/'+key,sid)).json();
   assert.equal(status.reason,reason);assert(!status.restart);assert.equal(status.noRetry,true);
   assert.equal(status.source,fallback?'kuwo':'qq');
   const event=(await app.manage({action:'overview',diagnostics:true})).diagnostics.find(row=>row.ref===status.ref);
   assert.equal(event.upstream,code);assert.equal(event.noRetry,true);
   assert.equal(event.actual,fallback?'kuwo':undefined);
 }
});
test('reopening a broken substitute keeps its recording but starts a fresh file',async t=>{
 const opts={qqDown:true,midstream:75}, {req,login,calls,base}=await fixture(t,opts),sid=await login();
 const first=await req('audio/s-test?take=first',sid);
 await assert.rejects(first.arrayBuffer());
 await delay(25);
 const state=await (await req('active/s-test?take=first',sid)).json();
 assert(state.restart);assert.equal(state.source,'kuwo');
 opts.midstream=0;opts.qqDown=false;
 const before=calls.length;
 const second='s-test?take=next&resumeOf=first';
 assert.equal(await (await req('audio/'+second,sid)).text(),'owner');
 assert.deepEqual(calls.slice(before).map(c=>c.id),['alt']);
 assert.equal((await (await req('active/'+second,sid)).json()).source,'kuwo');
 assert.equal((await (await req('lyrics/'+second,sid)).json()).source,'kuwo');
 for(const key of ['s-private?take=other&resumeOf=first','s-test?take=locked&resumeOf=first&fallback=0','s-test?take=unrelated']){
   await (await req('audio/'+key,sid)).text();
   assert.equal(calls.at(-1).id,'original');
 }
 opts.rejectRange=429;
 const denied=await fetch(base+'/api/audio/'+second,{headers:{cookie:sid,range:'bytes=5-'}});
 assert.equal(denied.status,502);
 const count=calls.length;
 assert.equal((await req('audio/s-test?take=third&resumeOf=next',sid)).status,409);
 assert.equal(calls.length,count,'a refused recording cannot be reopened by a resume');
});
test('a player can immediately resume the same QQ bytes after a broken response without mixing files',async t=>{
 const opts={midstream:55,resume:true};
 const {req,base,login,calls,app}=await fixture(t,opts),sid=await login();
 for(const changed of [false,true]){
   opts.mismatched=changed;
   const key='s-test?take=resume-'+changed;
   const first=await req('audio/'+key,sid);
   await assert.rejects(first.arrayBuffer());
   await delay(22);
   const state=await (await req('active/'+key,sid)).json();assert(state.restart);
   const resume=()=>fetch(base+'/api/audio/'+key,{headers:{cookie:sid,range:'bytes=10-'}});
   const response=await resume();
   assert.equal(response.status,changed?502:206,'an interrupted response can be resumed at the exact byte');
   if(changed){
     assert((await (await req('active/'+key,sid)).json()).restart);
     const n=calls.length;
     assert.equal((await resume()).status,502);assert.equal(calls.length,n,'a bad resume cannot spin');
   }else{
     assert.equal(await response.text(),'next');
     assert.equal((await (await req('active/'+key,sid)).json()).restart,undefined);
     const log=(await app.manage({action:'overview',diagnostics:true})).diagnostics;
     assert(log.some(r=>r.ref===response.headers.get('x-music-ref')&&r.kind==='recovered'));
   }
 }
 assert.equal(calls.filter(c=>c.path==='search').length,0);
});
test('private playback history stays bounded across restarts, isolates profiles and leaves room for fault reports',async t=>{
 const {diagnostics}=await import('../src/diagnostics.mjs');
 const folder=await mkdtemp(join(tmpdir(),'dm-history-'));
 t.after(()=>rm(folder,{recursive:true,force:true}));
 const profile={},other={},events=diagnostics(null,folder);
 let now=Date.now();t.mock.method(Date,'now',()=>now);
 const report={op:'audio',kind:'playing',take:'example',mediaCode:9,ms:1e20,play:'not-from-server'};
 const first=events.play(profile,'example',true);
 assert.equal(events.play(profile,'retry',true,'example'),first);
 assert.notEqual(events.play(other,'example',true),first);
 assert.throws(()=>events.report(other,{...report,take:'retry'}),{status:400});
 for(let i=0;i<16;i++)events.report(profile,report);
 assert.throws(()=>events.report(profile,report),{status:429});
 for(let i=0;i<8;i++)events.report(profile,{...report,kind:'network'});
 assert.throws(()=>events.report(profile,{...report,kind:'network'}),{status:429});
 const {ref}=events.report(profile,{op:'search',kind:'gateway',source:'qq'});
 for(let i=0;i<1023;i++){
   if(i%16===0)now+=61000;
   const take='hidden-'+i;events.play(profile,take,true);
   events.report(profile,{...report,take});
 }
 assert.equal(events.play(profile,'example'),undefined);
 assert.deepEqual(events.read().map(e=>e.ref),[ref]);
 events.close();
 const file=join(folder,'diagnostics.json'),data=await readFile(file,'utf8');
 assert.equal(JSON.parse(data).length,1024);assert(Buffer.byteLength(data)<1024*1024);
 assert.doesNotMatch(data,/hidden|example|not-from-server|mediaCode/);
 const reopened=diagnostics(null,folder);
 assert.equal(reopened.read()[0].ref,ref);assert.equal(reopened.play(profile,'retry'),undefined);
 now+=7*86400000;reopened.close();
 assert.deepEqual(JSON.parse(await readFile(file,'utf8')),[]);
});
test('diagnostic history is bounded across time windows, a full journal cannot acknowledge lost reports',async t=>{
 const {diagnostics}=await import('../src/diagnostics.mjs');const events=diagnostics();
 let now=Date.now();t.mock.method(Date,'now',()=>now);
 const data={op:'mine',kind:'network',source:'qq',status:0,ms:10};
 for(let i=0;i<120;i++)events.report({},data);
 assert.equal(events.read().length,120);
 assert.throws(()=>events.report({},data),{status:429});
 now+=61000;
 const {ref}=events.report({},data);
 const rows=events.read();assert.equal(rows.length,120);assert.equal(rows[0].ref,ref);
 rows[0].kind='mutated';assert.equal(events.read()[0].kind,'network');
});
test('an expired QR poll deadline is attributed to the resolver without overwriting the old connection',async()=>{
 const signal=new AbortController().signal;
 const paths=[];
 const client={request:async(path,params,_,headers,ms,body)=>{
   paths.push([path,!!body]);
   if(path==='cookies')return Response.json({qq:'old'});
   if(body)return Response.json({key:'fixture',image_url:'data:image/png;base64,YQ=='});
   throw new DOMException('deadline exceeded','TimeoutError');
 }};
 const access=platformAccess({get:()=>client});
 const trace={},call=data=>access.handle({source:'qq',...data},'sid',signal,()=>true,trace);
 const {id}=await call({action:'start'});
 await assert.rejects(call({action:'poll',id}),e=>e.status===502&&/超时/.test(e.message));
 assert.equal(trace.kind,'timeout');
 assert.deepEqual(paths,[['qr_login/qq',true],['cookies',false],['qr_login/qq',false],['cookies',false]]);
});
test('a superseded QQ scan cannot replace a new in-flight sign-in or masquerade as a lost connection',async t=>{
 const started=Promise.withResolvers(),finish=Promise.withResolvers();
 const {req,login,cookies,app}=await fixture(t,{beforeSuccess:async()=>{started.resolve();await finish.promise}});
 const sid=await login(),other=await login();cookies.qq='original';
 const ask=(action,id,session=sid)=>req('platform',session,{action,id,source:'qq'});
 const {id}=await (await ask('start')).json();
 const poll=ask('poll',id);await started.promise;
 try{
   await ask('cancel',id);
   const busy=await ask('start',undefined,other);
   assert.equal(busy.status,429);assert.match(busy.headers.get('retry-after')||'',/^[1-9]/);
   assert.match((await busy.json()).error,/授权/);
   const rows=(await app.manage({action:'overview',diagnostics:true})).diagnostics;
   assert(rows.some(r=>r.op==='qrStart'&&r.source==='qq'&&r.status===429&&r.kind==='busy'));
 }finally{finish.resolve();await poll}
 assert.equal(cookies.qq,'original');
});
test('Soda QR supports confirmation or secondary verification without disclosing upstream details',async t=>{
 for(const sms of [false,true]){
  const {req,login,cookies}=await fixture(t,{sms}),sid=await login();
  const call=async(action,id)=>{
   const response=await req('platform',sid,{action,source:'soda',id});
   assert.equal(response.status,200);
   const text=await response.text();assert(!text.includes('hidden-'));
   return JSON.parse(text);
  };
  const started=await call('start');assert.match(started.image,/^data:image\//);
  assert.deepEqual(await call('poll',started.id),{status:sms?'verification':'success'});
  assert.equal(cookies.soda,sms?undefined:'hidden-soda-cookie');
  assert.equal((await req('platform',sid,{source:'soda',action:'poll',id:started.id})).status,404);
 }
});
test('Spotify accepts PKCE or standalone user access without requiring an app secret',async t=>{
 const {req,login,cookies}=await fixture(t),sid=await login();
 const save=fields=>req('platform',sid,{action:'authorize',source:'spotify',...fields});
 for(const [fields,expected] of [
  [{clientId:'app',refreshToken:'hidden-refresh',clientSecret:'',market:'gb'},{client_id:'app',refresh_token:'hidden-refresh',market:'GB'}],
  [{clientId:'',clientSecret:'',accessToken:'hidden-user'},{access_token:'hidden-user'}]
 ]){
  const response=await save(fields);
  assert.equal(response.status,200);assert.deepEqual(await response.json(),{status:'saved'});
  assert.deepEqual(JSON.parse(cookies.spotify),expected);
 }
 for(const bad of [{},{refreshToken:'missing-client'},{clientId:'app'},{clientSecret:'missing-client'},{accessToken:'a\nb'},{accessToken:'x',market:'!'}]){
  assert.equal((await save(bad)).status,400);
 }
 assert.deepEqual(JSON.parse(cookies.spotify),{access_token:'hidden-user'});
});
test('source choice follows the verified session and has disjoint media state',async t=>{
 const {req,login,calls}=await fixture(t);const owner=await login();
 const a=await req('audio/s-test?quality=lossless',owner);
 assert.equal(await a.text(),'owner');assert(!a.headers.has('set-cookie'));
 assert.equal(await (await req('audio/s-test?quality=standard')).text(),'public');
 assert.equal((await (await req('active/s-test?quality=standard')).json()).source,'kuwo');
 assert.equal((await (await req('active/s-test?quality=lossless',owner)).json()).source,'qq');
 assert.equal((await (await req('lyrics/s-test?quality=standard')).json()).lrc,'[00:00]public-kuwo');
 assert.deepEqual(await (await req('lyrics/s-test?quality=lossless',owner)).json(),{lrc:'[00:00]owner-qq',source:'qq'});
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
 async function ask(action,source='qq',session=a,id,revision){
  const r=await req('platform',session,{action,source,id,revision});
  const text=await r.text();assert(!text.includes('hidden'));assert.match(r.headers.get('cache-control'),/no-store/);return {code:r.status,...JSON.parse(text)};
 }
 assert.equal((await ask('start','unsupported')).code,400);
 const challenge=await ask('start');assert.equal(challenge.code,200);
 assert.match(challenge.image,/^data:image\/png;base64,/);assert(challenge.id);
 assert.equal((await ask('poll','qq',b,challenge.id)).code,404);
 assert.equal((await ask('poll','qq',a,challenge.id)).status,'success');
 assert.equal((await ask('poll','qq',a,challenge.id)).code,404);
 const status=await ask('status');assert(status.platforms.qq.bound);assert.equal(status.platforms.netease.expired,true);
 assert.equal((await ask('disconnect','qq',a,undefined,status.platforms.qq.revision)).code,200);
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
for(const kind of ['lostReply','badReply','unchanged']){
 test('an ambiguous authorization does not replace or falsely validate the old binding: '+kind,async t=>{
  const {req,login,cookies}=await fixture(t,{[kind]:true});
  cookies.qq='previous';
  const owner=await login();
  const {id}=await (await req('platform',owner,{action:'start',source:'qq'})).json();
  const poll=await req('platform',owner,{action:'poll',source:'qq',id});
  assert.equal(cookies.qq,'previous');assert.equal(cookies.netease,'hidden-netease');
  assert.notEqual((await poll.json()).status,'success');
 });
}
test('capability probe failure preserves binding and disconnect support without returning credentials',async t=>{
 const {req,login,cookies}=await fixture(t,{probeFailed:true});
 const owner=await login();
 const res=await req('platform',owner,{action:'status'});
 const text=await res.text();assert(!text.includes('hidden'));
 const result=JSON.parse(text);assert.equal(result.checked,false);assert(result.platforms.netease.bound);
 assert.equal((await req('platform',owner,{action:'disconnect',source:'netease',revision:result.platforms.netease.revision})).status,200);
 assert(!cookies.netease);
});
test('QQ connection check distinguishes cached settings, live playback and the measured test bitrate',async t=>{
 const opts={inspect:async p=>{
   assert.equal(p.get('source'),'qq');assert.equal(p.get('id'),'0039MnYb0qxYhV');
   return {valid:false,reason:'resolution_failed',retryable:true,url:'hidden-link'};
 }};
 const {req,login,cookies,calls}=await fixture(t,opts),owner=await login();
 const read=async(action='status')=>{
   const response=await req('platform',owner,{action,id:'untrusted',source:'qq'});
   assert.equal(response.status,200);
   const text=await response.text();assert.doesNotMatch(text,/hidden|untrusted/);
   return JSON.parse(text).platforms.qq;
 };
 assert.equal((await read()).bound,false);
 cookies.qq='hidden-qq';
 assert.equal((await read('bindings')).bound,true);
 assert.equal(calls.filter(r=>r.path==='inspect').length,0);
 const unavailable=await read();
 assert.equal(unavailable.playback,'unconfirmed');
 assert.deepEqual(unavailable.tiers,[]);
 assert(unavailable.bound&&unavailable.warning&&!unavailable.expired);
 opts.inspect=async()=>({valid:true,preview_only:true,bitrate:'320 kbps',url:'hidden-url'});
 const preview=await read();
 assert.equal(preview.playback,'preview');assert.deepEqual(preview.tiers,[]);
 opts.inspect=async()=>({valid:true,preview_only:false,bitrate:'128 kbps',url:'hidden-url'});
 const good=await read();
 assert.equal(good.playback,'available');assert.equal(good.probeKbps,128);
 assert.deepEqual(good.tiers,[]);assert(!good.warning);
 assert.equal(calls.filter(r=>r.path==='inspect'&&r.scope==='owner').length,3);
 assert.equal(calls.filter(r=>r.path==='download').length,0);
 opts.warning='cookie expired';
 assert((await read()).expired);
 opts.warning='';
 assert((await read()).expired,'neither cached options nor one playable song revives an expired grant');
 cookies.qq='hidden-new';
 assert(!(await read()).expired);
});
test('a retry suggestion from a QQ membership or quality lookup is not an expired credential',async t=>{
 const opts={inspect:async()=>({valid:true,preview_only:false,bitrate:'320 kbps'})};
 const {login,req,cookies}=await fixture(t,opts),sid=await login();cookies.qq='not-a-real-cookie';
 const probe=async()=> (await (await req('platform',sid,{action:'status'})).json()).platforms.qq;
 for(const warning of ['未能查询 QQ 音乐会员状态，重新登录或重启服务后可重试','音质查询失败，请重新登录后重试','未能确认 QQ 音乐登录状态，请重新扫码登录',
   '暂时无法确认授权是否已过期，请稍后重试','Cookie 尚未过期','会员已过期','无法确认 Cookie 已失效','login token may have expired',
   '网络连接超时，如授权已失效请重新登录','超时或授权过期，请稍后重试','网络繁忙，无法确定登录状态已过期',
   '若授权已过期，请重新登录','如果 Cookie 过期，请重新扫码','只有未登录用户会受限','未登录时无法提供高音质',
   '登录过期！或网络错误','Invalid session. Or network timeout','登录状态已失效，未能确认，请重试',
   '授权过期，暂时无法判断，请稍后重试','Session expired. Status unknown','Invalid token. Might be a temporary error',
   '登录状态已过期，网络异常，无法判断','授权过期，实际并未过期','Cookie expired. Not confirmed',
   '登录过期，当前未能核实，请重试','登录已失效，网络异常时也会出现此提示','Session expired. Check your connection first.',
   'Session expired. Cannot confirm status','授权已失效，但无法确定','登录状态失效。也可能是网络问题',
   '登录状态已失效或网络异常','timeout: check if the login token has expired','Possible invalid session','Invalid session or connection timed out']){
   opts.warning=warning;
   const state=await probe();
   assert(state.bound&&state.warning&&!state.expired,warning);
   assert.equal(state.playback,'available');
 }
 for(const warning of ['该账号授权已过期，请重新登录','登录状态已失效，请重新登录','账号登录状态过期，请重新扫码','Cookie has expired',
   'QQ 音乐未登录，请扫码','您的账号登录态已经失效，请重新登录或扫码','Invalid session','QQ 音乐：Cookie 已过期',
   '登录凭证已过期，请重新登录','未登录或登录状态已失效，请重新登录','Session expired. Please sign in again.']){
   cookies.qq='fixture-'+warning;opts.warning=warning;
   assert((await probe()).expired,warning);
 }
});
for(const action of ['bindings','download'])test('a late '+action+' read cannot replace the current revision or clear a confirmed QQ expiry',async t=>{
 const opts={warning:'QQ 音乐授权过期',inspect:async()=>({valid:false,reason:'resolution_failed'})};
 const {req,login,cookies}=await fixture(t,opts);cookies.qq='old';
 const a=await login(),b=await login();
 const read=(action,sid=b)=>req('platform',sid,{action,source:'qq'});
 const previous=(await (await read('bindings')).json()).platforms.qq;
 const {id}=await (await read('start')).json();
 const started=Promise.withResolvers(),release=Promise.withResolvers();
 opts.beforeBindings=()=>{delete opts.beforeBindings;started.resolve();return release.promise};
 const stale=action==='download'?req('download',a,{ids:['s-private']}):read('bindings',a);
 await Promise.race([started.promise,stale.then(()=>assert.fail('request ended before the binding check'))]);
 try{
   const poll=await req('platform',b,{action:'poll',source:'qq',id});
   assert.equal((await poll.json()).status,'success');
   const fresh=(await (await read('status')).json()).platforms.qq;
   assert.notEqual(fresh.revision,previous.revision);assert(fresh.expired);
   release.resolve();assert.equal((await stale).status,409);
   const after=(await (await read('bindings')).json()).platforms.qq;
   assert(after.expired);assert.equal(after.revision,fresh.revision);
 }finally{release.resolve()}
});
test('concurrent QQ checks share the current diagnosis, logs count real probes separately from repeats',async t=>{
 const started=Promise.withResolvers(),finish=Promise.withResolvers();
 const {req,login,cookies,app,calls}=await fixture(t,{inspect:async()=>{
   started.resolve();await finish.promise;return {valid:false,retryable:true,reason:'upstream_timeout',url:'private'};
 }});
 cookies.qq='hidden';const a=await login(),b=await login();
 const ask=(sid,action='playback')=>req('platform',sid,{action,source:'qq'});
 const active=ask(a,'status');await started.promise;
 const later=ask(b);await delay(60);finish.resolve();
 const [manual,shared]=await Promise.all([active,later]);
 assert.equal(shared.status,200,'a pending manual check should not cause a 429 on playback');
 assert.equal((await manual.json()).platforms.qq.playback,'unknown');
 assert.equal((await shared.json()).playback,'unknown');
 const cached=await ask(b);
 assert.equal((await cached.json()).playback,'unknown');
 assert.equal(calls.filter(x=>x.path==='inspect').length,1);
 const rows=(await app.manage({action:'overview',diagnostics:true})).diagnostics;
 const check=ref=>rows.find(r=>r.ref===ref.headers.get('x-music-ref'));
 assert(!check(manual).cached);assert(check(shared).shared);assert(check(cached).cached);
 assert.equal(check(manual).reason,'timeout');
 assert.doesNotMatch(JSON.stringify(rows),/private|hidden|upstream_timeout/);
});
test('HTTP limits and denials from QQ checks do not trigger quick repeat probes or imply an expired login',async t=>{
 let now=Date.now();
 t.mock.method(Date,'now',()=>now);
 const opts={};
 const {req,login,cookies,calls}=await fixture(t,opts);const sid=await login();
 const probe=async()=>(await req('platform',sid,{action:'playback',source:'qq'})).json();
 for(const [code,reason] of [[429,'limited'],[403,'denied'],[401,'denied']]){
   cookies.qq='fixture-'+code;opts.inspectStatus=code;
   const state=await probe();
   assert(state.bound&&!state.expired);assert.equal(state.reason,reason);
   now+=21000;assert.deepEqual(await probe(),state);
 }
 assert.equal(calls.filter(x=>x.path==='inspect').length,3);
});
test('a transient QQ check cannot follow a recovered account into the next track for 90 seconds',async t=>{
 let now=Date.now(),healthy=false;
 t.mock.method(Date,'now',()=>now);
 const {req,login,cookies,calls}=await fixture(t,{inspect:async()=>healthy?
   {valid:true,preview_only:false,bitrate:'320 kbps'}:{valid:false,reason:'upstream_timeout'}});
 cookies.qq='fixture';const sid=await login();
 const probe=async action=>(await req('platform',sid,{action,source:'qq'})).json();
 assert.equal((await probe('status')).platforms.qq.reason,'timeout');
 healthy=true;now+=5000;
 assert.equal((await probe('playback')).reason,'timeout');
 now+=15000;assert.equal((await probe('playback')).playback,'available');
 now+=40000;assert.equal((await probe('playback')).playback,'available');
 assert.equal(calls.filter(x=>x.path==='inspect').length,2);
});
test('on-demand QQ playback diagnosis is private, bounded and drops the previous binding result',async t=>{
 let available=false;
 const opts={inspect:async()=>({valid:available,preview_only:false,bitrate:'320 kbps',url:'hidden-url'})};
 const {req,login,cookies,calls}=await fixture(t,opts),sid=await login();
 const check=(session=sid,source='qq')=>req('platform',session,{action:'playback',source});
 assert.equal((await check('')).status,401);assert.equal((await check(sid,'kuwo')).status,400);
 assert.equal((await (await check()).json()).bound,false);
 assert.equal(calls.filter(r=>r.path==='inspect').length,0);
 cookies.qq='hidden-old';
 const failed=await (await check()).json();
 assert(failed.bound);assert.equal(failed.playback,'unconfirmed');
 assert.doesNotMatch(JSON.stringify(failed),/hidden|url|cookie/);
 assert.deepEqual(await (await check()).json(),failed);
 assert.equal(calls.filter(r=>r.path==='inspect').length,1);
 assert.equal(calls.filter(r=>r.path==='settings').length,0);
 available=true;cookies.qq='hidden-new';
 const fresh=await (await check()).json();
 assert.equal(fresh.playback,'available');assert.equal(fresh.probeKbps,320);
 assert.notEqual(fresh.revision,failed.revision);
 assert.equal(calls.filter(r=>r.path==='inspect').length,2);
 assert.equal(calls.filter(r=>r.scope==='public').length,0);
});
test('the last logout drops the QQ diagnosis and an explicit check supersedes a slower player check',async t=>{
 let working=false;
 const opts={inspect:async()=>({valid:working,preview_only:false,bitrate:'320 kbps'})};
 const {req,login,cookies}=await fixture(t,opts);
 cookies.qq='hidden';let sid=await login();
 const check=async(action='playback')=>req('platform',sid,{action,source:'qq'});
 assert.equal((await (await check()).json()).playback,'unconfirmed');
 working=true;
 assert.equal((await req('logout',sid,{})).status,200);sid=await login();
 assert.equal((await (await check()).json()).playback,'available');
 const start=Promise.withResolvers(),resume=Promise.withResolvers();
 cookies.qq='different';
 opts.inspect=async()=>{
   start.resolve();await resume.promise;
   return {valid:false};
 };
 const old=check();await start.promise;
 opts.inspect=async()=>({valid:true,preview_only:false,bitrate:'320 kbps'});
 let status;
 try{status=await check('status')}finally{resume.resolve()}
 const stale=await old;
 assert.equal(status.status,200);assert.equal((await status.json()).platforms.qq.playback,'available');
 assert.equal(stale.status,409);
 assert.equal((await (await check()).json()).playback,'available');
});
test('late QQ checks cannot validate a replacement connection or expose resolver errors',async t=>{
 const opts={inspect:async()=>{cookies.qq='new-private';return {valid:true,preview_only:false,bitrate:'320 kbps'}}};
 const {req,login,cookies}=await fixture(t,opts),owner=await login();
 cookies.qq='previous';
 const read=async()=> (await req('platform',owner,{action:'status'})).json();
 const late=await read();
 assert(!late.checked);assert.equal(late.platforms.qq.playback,undefined);
 opts.inspect=null;
 const failed=await read();
 assert.equal(failed.platforms.qq.playback,'unknown');
 assert.deepEqual(failed.platforms.qq.tiers,[]);assert(!failed.platforms.qq.expired);
 assert.doesNotMatch(JSON.stringify(failed),/hidden|private|previous/);
});
test('saved covers never persist temporary query data',async t=>{
 const {req,login,folder}=await fixture(t);const owner=await login();
 const [track]=await (await req('search?q=Azure',owner)).json();
 assert.equal((await req('track',owner,{action:'save',id:track.id})).status,200);
 const data=await readFile(join(folder,'library.json'),'utf8');
 assert(!data.includes('do-not-store'));assert(!data.includes('#private'));
});
async function waitFor(condition){
 for(let i=0;i<100;i++){if(await condition())return;await delay(15)}
 assert.fail('Condition did not become true');
}
for(const end of ['logout','expiry']){
 test('an upload in progress is cancelled at session '+end,async t=>{
  const {req,login,folder,base}=await fixture(t,{sessionMs:end==='expiry'?450:undefined});
  const cookie=await login(),path=join(folder,'files');
  const pending=httpRequest(base+'/api/upload?title=Interrupted&ext=mp3',{method:'POST',headers:{cookie,origin:base,'x-donson':'1','content-length':'65536'}});
  pending.on('error',()=>{});pending.on('response',r=>r.resume());t.after(()=>pending.destroy());
  pending.write(Buffer.from('ID3'));
  await waitFor(async()=> (await readdir(path)).some(x=>x.endsWith('.part')));
  if(end==='logout')await req('logout',cookie,{});else await delay(550);
  pending.end(Buffer.alloc(65533));
  await delay(120);
  assert.deepEqual(await readdir(path),[]);
  assert(!((await readFile(join(folder,'library.json'),'utf8')).includes('Interrupted')));
 });
}
test('a partially received metadata change cannot commit after sign-out',async t=>{
 const {req,login,base}=await fixture(t);const cookie=await login();
 const text=JSON.stringify({action:'visibility',id:'s-private',value:true});
 const pending=httpRequest(base+'/api/track',{method:'POST',headers:{cookie,origin:base,'x-donson':'1','content-type':'application/json','content-length':Buffer.byteLength(text)}});
 pending.on('error',()=>{});pending.on('response',r=>r.resume());t.after(()=>pending.destroy());
 pending.write(text.slice(0,4));await delay(60);await req('logout',cookie,{});pending.end(text.slice(4));await delay(80);
 assert.equal((await req('audio/s-private')).status,404);
});
test('disconnect only clears the exact binding the user confirmed, even after another window reconnects',async t=>{
 const {req,login,cookies}=await fixture(t),owner=await login(),other=await login();
 const binding=async sid=>(await (await req('platform',sid,{action:'bindings'})).json()).platforms.netease;
 const disconnect=revision=>req('platform',owner,{action:'disconnect',source:'netease',revision});
 const first=await binding(owner);
 cookies.netease='replacement-from-another-device';
 const stale=await disconnect(first.revision);
 assert.equal(stale.status,409);
 assert.equal(cookies.netease,'replacement-from-another-device');
 assert(!JSON.stringify(await stale.json()).includes(cookies.netease));
 for(const token of [undefined,'',{},first.revision]){
   assert.equal((await disconnect(token)).status,409);
   assert.equal(cookies.netease,'replacement-from-another-device');
 }
 const second=await binding(other);
 assert.notEqual(first.revision,second.revision);
 assert.equal((await disconnect(second.revision)).status,200);
 assert(!cookies.netease);
 cookies.netease='replacement-from-another-device';
 assert.equal((await disconnect(second.revision)).status,409);
 assert.equal(cookies.netease,'replacement-from-another-device');
});
test('an unsuccessful disconnect does not clear a known expiry',async t=>{
 const {req,login}=await fixture(t,{refuseDisconnect:true}),owner=await login();
 const read=async action=>(await (await req('platform',owner,{action})).json()).platforms.netease;
 const first=await read('status');assert(first.expired);
 const result=await req('platform',owner,{action:'disconnect',source:'netease',revision:first.revision});
 assert.equal(result.status,502);
 const after=await read('bindings');
 assert(after.bound&&after.expired);
});
test('disconnect revokes outstanding delegated streams while leaving guest playback independent',async t=>{
 const {req,login,base}=await fixture(t);
 const sid=await login();
 const response=await req('delegate?scope=owner',sid,{id:'s-private'});
 const {grant}=await response.json();
 const player=()=>fetch(base+'/api/audio/s-private?scope=owner&grant='+grant,{headers:{'user-agent':'NSPlayer/12.00.123 WMFSDK/12.00.123'}});
 assert.equal((await player()).status,206);
 const {revision}=(await (await req('platform',sid,{action:'bindings'})).json()).platforms.netease;
 assert.equal((await req('platform',sid,{source:'netease',action:'disconnect',revision})).status,200);
 assert.equal((await player()).status,404);
 assert.equal((await req('audio/s-test')).status,206);
});
test('binding revisions change only when the platform account changes',async t=>{
 const {req,login,cookies}=await fixture(t);const sid=await login();
 const read=async()=> (await (await req('platform',sid,{action:'bindings'})).json()).platforms;
 const a=await read(),b=await read();assert(a.netease.revision);
 assert.equal(a.netease.revision,b.netease.revision);
 cookies.netease='new-credential';
 const next=await read();assert.notEqual(next.netease.revision,b.netease.revision);
 assert.equal(next.qq.revision,b.qq.revision);
 assert(!JSON.stringify(next).includes('credential'));
});
test('a stalled first audio chunk is cancelled and the replacement keeps its first bytes',async t=>{
 const {MusicDL}=await import('../src/upstream.mjs');
 let stalledClosed=false;
 const server=createServer((req,res)=>{
  const u=new URL(req.url,'http://local');
  if(u.pathname==='/music/search')return res.end('<li class="song-card" data-id="replacement" data-source="kuwo" data-name="Azure" data-artist="Cloud" data-duration="100"></li>');
  if(u.searchParams.get('id')==='original'){
   // A runtime that loses the abort must fail promptly, not hang for five minutes.
   const watchdog=setTimeout(()=>res.end('too late'),4000);
   res.once('close',()=>{clearTimeout(watchdog);stalledClosed=!res.writableEnded});
   res.writeHead(206,{'content-type':'audio/mpeg'});res.flushHeaders();return;
  }
  res.writeHead(206,{'content-type':'audio/mpeg','content-range':'bytes 0-8/3000'});
  res.write('123');setTimeout(()=>res.end('456789'),25);
 });
 const base=await listen(t,server);
 const dl=new MusicDL(base+'/music','',{firstByteMs:150});
 const track={id:'s-time',remoteId:'original',source:'qq',title:'Azure',artist:'Cloud',album:'Sky',duration:100,extra:{}};
 const r=await dl.stream(track,'bytes=0-8',AbortSignal.timeout(2500));
 assert.equal(await r.text(),'123456789');
 assert.equal(r.headers.get('content-range'),'bytes 0-8/3000');
 assert.equal(dl.details(track).source,'kuwo');await waitFor(()=>stalledClosed);
});
