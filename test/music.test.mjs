import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import {mkdtemp,readFile,readdir,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {buildServer} from '../server.mjs';

async function listen(s){
 s.listen(0,'127.0.0.1');await once(s,'listening');return 'http://127.0.0.1:'+s.address().port;
}
async function setup(t,handler){
 const folder=await mkdtemp(join(tmpdir(),'donson-music-test-'));
 const password=randomUUID(),up=createServer((req,res)=>{
   if(req.url==='/music/cookies')return res.end('{}');
   if(handler)return handler(req,res);res.writeHead(502).end();
 });
 const upstream=(await listen(up))+'/music';
 const own=createServer(handler||((req,res)=>res.writeHead(502).end()));
 const ownerUpstream=(await listen(own))+'/music';
 const app=buildServer({username:'test-owner',folder,password,upstream,ownerUpstream,ownerSocket:''}),base=await listen(app);
 t.after(async()=>{for(const s of [up,own,app]){s.closeAllConnections();s.close()}await rm(folder,{recursive:true,force:true})});
 let cookie='';
 const call=(path,options={},auth=true)=>fetch(base+path,{...options,headers:{...(auth?{cookie}:{}),...options.headers}});
 const post=(path,data,auth=true)=>call('/api/'+path,{method:'POST',headers:{'content-type':'application/json',origin:base,'x-donson':'1'},body:JSON.stringify(data)},auth);
 const login=async()=>{const r=await post('login',{username:'test-owner',password});assert.equal(r.status,200);cookie=r.headers.get('set-cookie').split(';')[0]};
 return {call,post,login,folder,base,password,upstream};
}
test('login requires both a username and a password without disclosing which failed',async t=>{
 const {post,password,login,call}=await setup(t);
 const messages=new Set();
 for(const invalid of [{password},{username:'other',password},{username:'test-owner',password:'wrong'},{username:'test-owner'}]){
  const r=await post('login',invalid);assert.equal(r.status,401);messages.add((await r.json()).error);
 }
 assert.equal(messages.size,1);await login();assert.equal((await (await call('/api/session')).json()).owner,true);
});
test('only public catalog entries can be accessed, even by exact URL',async t=>{
 const {call,post,login}=await setup(t);
 assert.equal((await call('/private/owner-key.txt')).status,404);
 assert.equal((await call('/starter/audio/morning.mp3')).status,404);
 assert.equal((await call('/server.mjs')).status,404);
 assert.equal((await post('track',{id:'morning',action:'visibility',value:false})).status,401);
 assert.equal((await post('login',{username:'test-owner',password:'wrong'})).status,401);
 await login();
 assert.equal((await post('track',{id:'morning',action:'visibility',value:false})).status,200);
 assert.equal((await (await call('/api/library',{},false)).json()).tracks.length,5);
 assert.equal((await (await call('/api/search?q=晨光',{},false)).json()).length,0);
 for(const kind of ['audio','lyrics','cover','active'])assert.equal((await call('/api/'+kind+'/morning',{},false)).status,404);
 assert.equal((await call('/api/audio/morning')).status,200);
 await post('logout',{});assert.equal((await call('/api/audio/morning')).status,404);
});
test('local GET HEAD 206 416 and suffix ranges',async t=>{
 const {call}=await setup(t);
 const original=await readFile('starter/audio/morning.mp3');
 for(const [method,range,status,from,to] of [['GET',null,200,0,original.length],['HEAD',null,200,0,original.length],['GET','bytes=15-57',206,15,58],['GET','bytes=-4',206,original.length-4,original.length],['GET','bytes=30-',206,30,original.length],['GET','bytes=9000000-',416],['GET','bytes=4-2',416],['HEAD','bytes=0-0',206,0,1]]){
  const r=await call('/api/audio/morning',{method,headers:range?{range}:{}});
  assert.equal(r.status,status);assert.match(r.headers.get('cache-control'),/no-store/);
  assert.equal(r.headers.get('accept-ranges'),'bytes');
  if(status!==416){
   assert.equal(+r.headers.get('content-length'),to-from);
   assert.deepEqual(Buffer.from(await r.arrayBuffer()),method==='GET'?original.subarray(from,to):Buffer.alloc(0));
  }else assert.equal(r.headers.get('content-range'),'bytes */'+original.length);
 }
});
test('streaming source fails, other title and other artist are skipped, identical work is streamed, no audio on disk',async t=>{
 const requests=[];
 const entry=(source,id,title='Blue &amp; Sky',artist='Aria')=>'<li class="song-card" data-id="'+id+'" data-source="'+source+'" data-name="'+title+'" data-artist="'+artist+'" data-duration="60" data-extra=\'{&#34;url&#34;:&#34;https://secret.invalid&#34;}\'></li>';
 const {call,login,post,folder}=await setup(t,(req,res)=>{
   const u=new URL(req.url,'http://example.test');requests.push(u);
   if(u.pathname==='/music/search')return res.end(u.searchParams.get('q')==='blue'?entry('netease','original')+entry('local','unsafe'):entry('qq','wrong','Other')+entry('qq','wrongArtist','Blue &amp; Sky','Another')+entry('kuwo','correct'));
   if(u.pathname==='/music/lyric')return res.end('[00:00]music');
   if(u.searchParams.get('id')!=='correct')return res.writeHead(502).end();
   assert.equal(req.headers.range,'bytes=0-3');
   res.writeHead(206,{'content-type':'audio/mpeg','content-range':'bytes 0-3/99','set-cookie':'bad=1'});res.end('good');
 });
 assert.deepEqual((await (await call('/api/search?q=blue')).json()).map(t=>t.id),['tide']);assert.equal(requests.length,0);
 await login();
 assert.equal((await call('/api/search?q=https%3A%2F%2Fexample.test')).status,400);
 const results=await (await call('/api/search?q=blue')).json();assert.equal(results.length,1);
 const [{id,title}]=results;assert.equal(title,'Blue & Sky');assert(!JSON.stringify(results).includes('secret'));
 assert.equal((await call('/api/audio/'+id,{},false)).status,404);
 const a=await call('/api/audio/'+id,{headers:{range:'bytes=0-3'}});
 assert.equal(a.status,206);assert.equal(await a.text(),'good');assert.equal(a.headers.get('set-cookie'),null);
 assert.equal((await (await call('/api/active/'+id)).json()).source,'kuwo');
 await call('/api/lyrics/'+id);assert.equal(requests.at(-1).searchParams.get('id'),'correct');
 const streams=requests.filter(u=>u.pathname==='/music/download');
 assert.deepEqual(streams.map(u=>u.searchParams.get('id')),['original','correct']);
 for(const u of streams){assert.equal(u.searchParams.get('stream'),'1');assert(!u.searchParams.has('save_local'));assert(!u.href.includes('secret'))}
 assert.deepEqual(await readdir(folder),['files']);assert.deepEqual(await readdir(join(folder,'files')),[]);
 await post('track',{id,action:'like',value:true});
 assert.equal((await call('/api/audio/'+id,{},false)).status,404);
 await post('track',{id,action:'visibility',value:true});
 assert.equal((await call('/api/audio/'+id,{headers:{range:'bytes=0-3'}},false)).status,206);
 await post('track',{id,action:'visibility',value:false});
 assert.equal((await call('/api/audio/'+id,{},false)).status,404);
 assert.deepEqual(await readdir(join(folder,'files')),[]);
});
test('private local import, lyrics and playlists survive restart, no foreign origin writes',async t=>{
 const {call,login,post,folder,password,base,upstream}=await setup(t);await login();
 const data=await readFile('starter/audio/evening.mp3');
 const upload=(b,origin=base)=>call('/api/upload?title=Private&ext=mp3',{method:'POST',headers:{origin,'x-donson':'1'},body:b});
 assert.equal((await upload(data,'https://elsewhere.invalid')).status,403);
 assert.equal((await upload(Buffer.from('plain text'))).status,400);
 const track=await (await upload(data)).json();assert.equal(track.public,false);assert.equal(track.duration,81);
 assert.equal((await call('/api/audio/'+track.id,{},false)).status,404);
 assert.equal((await post('listen',{id:track.id},false)).status,401);
 assert.equal((await post('listen',{id:track.id})).status,404);
 const playback='/api/audio/'+track.id+'?scope=owner';
 assert.equal((await call(playback,{headers:{range:'bytes=0-5'}})).status,206);
 assert.equal((await call(playback,{},false)).status,404);
 assert.equal((await call('/api/audio/'+track.id+'?key=legacy',{},false)).status,404);
 await post('logout',{});assert.equal((await call(playback)).status,404);await login();
 await post('track',{id:track.id,action:'lyrics',value:'[00:02]demo'});
 await post('lists',{name:'My playlist'});
 const list=(await (await call('/api/library')).json()).lists[0];
 await post('lists',{id:list.id,track:track.id});
 const b=buildServer({username:'test-owner',folder,password,upstream});const url=await listen(b);
 try{
  const r=await fetch(url+'/api/login',{method:'POST',body:JSON.stringify({username:'test-owner',password}),headers:{origin:url,'x-donson':'1','content-type':'application/json'}});
  const headers={cookie:r.headers.get('set-cookie').split(';')[0]};
  assert.equal((await (await fetch(url+'/api/lyrics/'+track.id,{headers})).json()).lrc,'[00:02]demo');
  assert.deepEqual((await (await fetch(url+'/api/library',{headers})).json()).lists[0].ids,[track.id]);
 }finally{b.closeAllConnections();b.close()}
 await post('track',{id:track.id,action:'remove'});assert.deepEqual(await readdir(join(folder,'files')),[]);
});
