import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {randomUUID,createHash} from 'node:crypto';
import {once} from 'node:events';
import {buildServer} from '../server.mjs';

async function app(t,options={}){
 const folder=await mkdtemp(join(tmpdir(),'music-delivery-')),password=randomUUID();
 const published={id:'l-guest',source:'local',title:'</template><script>fixture()</script>&"回声',public:true,artist:'Artist',file:'not-public.mp3',lrc:'private lyrics'};
 const hidden={id:'l-personal',source:'local',title:'Private track record',public:false,artist:'Private artist',file:'hidden.mp3'};
 await writeFile(join(folder,'library.json'),JSON.stringify({tracks:{[hidden.id]:hidden,[published.id]:published},likes:[hidden.id],lists:[]}));
 const server=buildServer({folder,password,username:'local-owner',origin:'',...options});
 server.listen(0,'127.0.0.1');await once(server,'listening');
 const origin='http://127.0.0.1:'+server.address().port;
 t.after(async()=>{server.closeAllConnections();server.close();await rm(folder,{recursive:true,force:true})});
 const request=(path,cookie='',data,headers={})=>fetch(origin+path,{method:data?'POST':'GET',headers:{cookie,origin,'x-donson':'1','content-type':'application/json',...headers},body:data?JSON.stringify(data):undefined});
 const login=async()=>{
   const response=await request('/api/login?initial=1','',{username:'local-owner',password});
   assert.equal(response.status,200);
   assert.match(response.headers.get('cache-control'),/private, no-store/);
   return {cookie:response.headers.get('set-cookie').split(';')[0],result:await response.json()};
 };
 return {request,login,published,hidden,server};
}
const guestData=html=>{
 const found=html.match(/<template id="guest-library">([^<]*)<\/template>/);
 return found&&JSON.parse(found[1]);
};
test('the first guest document includes only the current published library with inert, escaped text',async t=>{
 const {request,login,published,hidden}=await app(t);
 const first=await request('/');
 assert.match(first.headers.get('cache-control'),/private, no-store/);
 const html=await first.text(),data=guestData(html);
 assert(data);
 assert.deepEqual(data,await (await request('/api/library')).json());
 assert.equal(data.tracks.at(-1).title,published.title);
 assert(!html.includes(published.title)&&!html.includes(hidden.title)&&!html.includes(published.file)&&!html.includes(published.lrc));
 const {cookie}=await login();
 assert.equal((await request('/api/track',cookie,{id:published.id,action:'visibility',value:false})).status,200);
 const refreshed=guestData(await (await request('/')).text());
 assert(!refreshed.tracks.find(track=>track.id===published.id));
 assert.deepEqual(refreshed,await (await request('/api/library')).json());
});
test('login can return the private view without a second round trip and the document never contains it',async t=>{
 const {request,login,hidden}=await app(t);
 const {cookie,result}=await login();
 assert(result.library?.owner);
 assert.deepEqual(result.library.tracks,(await (await request('/api/library',cookie)).json()).tracks);
 assert(result.library.tracks.some(t=>t.title===hidden.title));
 const page=await request('/',cookie),html=await page.text();
 assert(!guestData(html));assert.match(page.headers.get('cache-control'),/no-store/);
 assert(!html.includes(hidden.title)&&!html.includes(cookie)&&!html.includes('local-owner'));
 assert(!html.includes('rel="preload" href="/v/')||!/<link[^>]+preload[^>]+sunset/.test(html));
 const cross=await request('/','',undefined,{referer:'https://example.org/'});
 assert.equal(cross.status,200);assert(!guestData(await cross.text()));
 for(const match of html.matchAll(/<script(?: type="module")?>([\s\S]*?)<\/script>/g)){
   assert(page.headers.get('content-security-policy').includes("'sha256-"+createHash('sha256').update(match[1]).digest('base64')+"'"));
 }
 await request('/api/logout',cookie,{});
 assert(!JSON.stringify(await (await request('/api/library',cookie)).json()).includes(hidden.title));
});
test('the cached anonymous projection follows registration and download policy immediately',async t=>{
 const {server,request}=await app(t);
 const guest=async()=>guestData(await (await request('/')).text());
 assert.equal((await guest()).policy.registrationOpen,false);
 await server.manage({action:'policy',registrationOpen:true,downloadsEnabled:false});
 assert.deepEqual((await guest()).policy,{registrationOpen:true,downloadsEnabled:false,emailVerification:false});
 await server.manage({action:'policy',registrationOpen:false,downloadsEnabled:true});
 assert.equal((await guest()).policy.registrationOpen,false);
});
test('credentialed and anonymous requests cannot share cached dynamic results',async t=>{
 const {request,login,hidden}=await app(t);
 const a=await login();
 for(const path of ['/api/library','/api/session','/api/lyrics/'+hidden.id,'/api/audio/'+hidden.id,'/api/download/000000000000000000000000000000000000']){
   const member=await request(path,a.cookie),guest=await request(path);
   for(const r of [member,guest])assert.equal(r.headers.get('cache-control'),'private, no-store');
   if(path==='/api/library')assert((await member.text()).includes(hidden.title));
   else await member.body?.cancel();
   assert(!(await guest.text()).includes(hidden.title));
 }
 const br=await request('/','',undefined,{'accept-encoding':'br, gzip'});assert.equal(br.headers.get('content-encoding'),'br');
 const gz=await request('/','',undefined,{'accept-encoding':'gzip, br;q=0'});assert.equal(gz.headers.get('content-encoding'),'gzip');
 const plain=await request('/','',undefined,{'accept-encoding':'br;q=0,gzip;q=0'});
 assert(!plain.headers.has('content-encoding'));const html=await plain.text();
 assert.equal(await br.text(),html);assert.equal(await gz.text(),html);
});
test('account creation remains successful when the optional initial library is unavailable',async t=>{
 const {request,server}=await app(t,{memberSource:()=>{throw Object.assign(Error('busy'),{status:503})}});
 await server.manage({action:'policy',registrationOpen:true});
 const email='synthetic@example.org',password=randomUUID();
 const response=await request('/api/account?initial=1','',{action:'register',email,password});
 assert.equal(response.status,200);
 const registered=await response.json();
 assert(registered.ok&&!registered.library);
 const cookie=response.headers.get('set-cookie').split(';')[0];
 assert.equal((await (await request('/api/session',cookie)).json()).user.email,email);
 assert.equal((await request('/api/library',cookie)).status,503);
 const again=await request('/api/login?initial=1','',{username:email,password});
 assert.equal(again.status,200);assert(again.headers.has('set-cookie'));
 assert.equal((await server.manage({action:'overview'})).users.length,2);
});
test('HTML representation honors relative weights and explicit exclusions',async t=>{
 const {request}=await app(t);
 for(const [accept,expected] of [['gzip;q=1, br;q=0.1','gzip'],['br;q=0, gzip;q=0',null],['gzip;q=0.1,identity;q=1',null],['br;q=0,*;q=0.5','gzip']]){
   const r=await request('/','',undefined,{'accept-encoding':accept});
   assert.equal(r.headers.get('content-encoding'),expected);await r.body.cancel();
 }
 const denied=await request('/','',undefined,{'accept-encoding':'identity;q=0, gzip;q=0, br;q=0'});
 assert.equal(denied.status,406);assert.equal((await denied.arrayBuffer()).byteLength,0);
 assert.match(denied.headers.get('cache-control'),/no-store/);
});
test('only exact, successful content-addressed images receive shared caching',async t=>{
 const {request,login}=await app(t),{cookie}=await login();
 const html=await (await request('/')).text();
 const paths=[...new Set(html.match(/\/v\/[0-9a-f]{20}\/(?:[a-z]+\/)?[a-z]+\.(?:webp|svg)/g))];
 assert(paths.length>=19);
 for(const path of paths){
  const r=await request(path,cookie);
  assert.equal(r.status,200);assert.match(r.headers.get('cache-control'),/^public, max-age=\d+, immutable$/);
  assert(!r.headers.has('set-cookie'));
  const body=Buffer.from(await r.arrayBuffer());
  assert.equal(createHash('sha256').update(body).digest('hex').slice(0,20),path.split('/')[2]);
  assert.equal(r.headers.get('content-length'),String(body.length));
  const other=await request(path);
  assert.deepEqual(Buffer.from(await other.arrayBuffer()),body);
 }
 for(const path of ['/api/library','/api/session','/api/audio/coast','/api/lyrics/coast','/api/cover/missing','/art/sunset.webp','/mark.svg','/art/missing.webp',paths[0]+'?key=other',paths[0].replace(/\/v\/[^/]+/,'/v/00000000000000000000')]){
   const r=await request(path);
   assert.match(r.headers.get('cache-control'),/no-store/,path);
   await r.body?.cancel();
 }
});
