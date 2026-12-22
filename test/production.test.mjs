import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {once} from 'node:events';
import {randomUUID,createHash} from 'node:crypto';
import {mkdtemp,rm,readdir,mkdir,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildServer} from '../server.mjs';
import {MusicDL} from '../src/upstream.mjs';

async function listen(t,server){
 server.listen(0,'127.0.0.1');await once(server,'listening');
 t.after(()=>{server.closeAllConnections();server.close()});
 return server.address().port;
}
test('production entry requires expected HTTPS host, protects sessions and separates client limits',async t=>{
 const folder=await mkdtemp(join(tmpdir(),'dm-gateway-')),password=randomUUID();
 t.after(()=>rm(folder,{recursive:true,force:true}));
 const origin='https://music.example.com',host=new URL(origin).host;
 const port=await listen(t,buildServer({username:'test-owner',folder,origin,passwordDigest:createHash('sha256').update(password).digest('hex')}));
 const request=(path,headers={},data)=>new Promise((resolve,reject)=>{
   const r=http.request({host:'127.0.0.1',port,path,method:data?'POST':'GET',headers:{host,origin,'x-forwarded-proto':'https','cf-connecting-ip':'192.0.2.1','x-donson':'1','content-type':'application/json',...headers}},res=>{
    const out=[];res.on('data',x=>out.push(x));res.on('end',()=>resolve({code:res.statusCode,h:res.headers,body:Buffer.concat(out).toString()}));
   });r.on('error',reject);r.end(data?JSON.stringify(data):null)
 });
 assert.equal((await request('/',{host:'invalid.example'})).code,403);
 assert.equal((await request('/',{'x-forwarded-proto':'http'})).code,308);
 assert.equal((await request('/api/login',{'x-forwarded-proto':'http'},{username:'test-owner',password})).code,403);
 assert.equal((await request('/api/login',{origin:'https://else.example'},{username:'test-owner',password})).code,403);
 const page=await request('/');assert.equal(page.code,200);assert.match(page.h['content-security-policy'],/media-src 'self' blob:/);
 const [,path,integrity]=page.body.match(/<script type="module" src="(\/v\/[a-f0-9]{64}\/app\.js)" integrity="([^"]+)"/);
 const script=await request(path);assert.equal(script.code,200);
 assert.equal(integrity,'sha256-'+createHash('sha256').update(script.body).digest('base64'));
 const policy=page.h['content-security-policy'].split(';').find(v=>v.trim().startsWith('script-src'));
 assert.match(policy,/script-src 'self'/);assert.doesNotMatch(policy,/unsafe-|data:|blob:/);
 const blocked=await request(path,{'sec-fetch-site':'cross-site','sec-fetch-mode':'cors'});
 assert.equal(blocked.code,403);assert.equal(blocked.h['cache-control'],'private, no-store');
 assert(!page.body.includes('src="/app.js"')&&!page.body.includes(password));
 assert.equal(page.body,(await request('/index.html')).body);
 for(let i=0;i<8;i++)assert.equal((await request('/api/login',{},{username:'test-owner',password:'qa-invalid'})).code,401);
 assert.equal((await request('/api/login',{},{username:'test-owner',password})).code,429);
 const auth=await request('/api/login',{'cf-connecting-ip':'192.0.2.2'},{username:'test-owner',password});assert.equal(auth.code,200);
 const session=auth.h['set-cookie'][0];assert.match(session,/^__Host-dm=.*HttpOnly; Path=\/; SameSite=Strict; Max-Age=43200; Secure/);
 const cookie=session.split(';')[0];assert.equal(JSON.parse((await request('/api/session',{cookie})).body).owner,true);
 assert.equal(JSON.parse((await request('/api/session')).body).owner,false);
 assert.equal((await request('/api/logout',{cookie},{})).code,200);
 assert.equal(JSON.parse((await request('/api/session',{cookie})).body).owner,false);
 assert.deepEqual(await readdir(folder),['files']);
});
test('retries exclude the prior recording, failed matches have a bounded budget and backoff',async t=>{
 const records=[],track={id:'id',title:'Test',artist:'Artist',remoteId:'first',duration:60,source:'qq',album:'',extra:{}};
 const port=await listen(t,http.createServer((req,res)=>{
  const u=new URL(req.url,'http://localhost');
  if(u.pathname==='/music/search')return res.end(['kuwo','kugou','netease','netease'].map((source,i)=>'<li class="song-card" data-id="id'+i+'" data-source="'+source+'" data-artist="Artist" data-name="Test" data-duration="60"></li>').join(''));
  const id=u.searchParams.get('id');records.push(id);
  if(id==='id0')return res.writeHead(200,{'content-type':'audio/mpeg'}).end('a');
  res.writeHead(502).end();
 }));
 const d=new MusicDL('http://127.0.0.1:'+port+'/music'),signal=new AbortController().signal;
 const first=await d.stream(track,undefined,signal);await first.text();assert.equal(d.active(track).source,'kuwo');
 await assert.rejects(d.stream(track,undefined,signal,true));assert(d.failed(track));
 await assert.rejects(d.stream(track,undefined,signal));assert.deepEqual(records,['first','id0','id1','id2']);
});
test('a failed metadata transaction leaves no uploaded audio on disk',async t=>{
 const folder=await mkdtemp(join(tmpdir(),'dm-storage-')),password=randomUUID();
 t.after(()=>rm(folder,{recursive:true,force:true}));
 const port=await listen(t,buildServer({username:'test-owner',folder,password})),origin='http://127.0.0.1:'+port,headers={origin,'x-donson':'1','content-type':'application/json'};
 const login=await fetch(origin+'/api/login',{method:'POST',headers,body:JSON.stringify({username:'test-owner',password})});
 const cookie=login.headers.get('set-cookie').split(';')[0];
 // Block the final destination, regardless of how temporary files are named.
 await mkdir(join(folder,'library.json'));
 const r=await fetch(origin+'/api/upload?title=Example&ext=mp3',{method:'POST',headers:{...headers,cookie},body:await readFile('starter/audio/morning.mp3')});
 assert.equal(r.status,500);assert.deepEqual(await readdir(join(folder,'files')),[]);
});
