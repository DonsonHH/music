import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {createServer as netServer} from 'node:net';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {mkdtemp,readdir,readFile,rm} from 'node:fs/promises';
import {buildServer} from '../server.mjs';
import {socketRequest} from '../src/sources.mjs';

const password=randomUUID();
async function fixture(t){
  const folder=await mkdtemp(join(tmpdir(),'dm-profiles-'));
  const servers=[];
  t.after(async()=>{
    for(const s of servers){s.closeAllConnections?.();s.close()}
    await rm(folder,{recursive:true,force:true});
  });
  async function listen(server){
    servers.push(server);server.listen(0,'127.0.0.1');await once(server,'listening');
    return 'http://127.0.0.1:'+server.address().port;
  }
  const authorizations={},warnings={},calls=[];
  async function resolver(name,cookies={}){
    authorizations[name]=cookies;
    const service=createServer(async(req,res)=>{
      const url=new URL(req.url,'http://local');
      const path=url.pathname.substring(7),p=url.searchParams;
      calls.push({name,path,stream:p.has('stream'),save:p.has('save_local'),query:p.get('q'),method:req.method});
      if(path==='cookies'){
        if(req.method==='POST'){
          const chunks=[];for await(const piece of req)chunks.push(piece);
          Object.assign(cookies,JSON.parse(Buffer.concat(chunks)));
          return res.end('{"status":"ok"}');
        }
        return res.end(JSON.stringify(cookies));
      }
      if(path==='settings')return res.end(JSON.stringify({audioQualityWarnings:warnings[name]||{}}));
      if(path==='inspect'){
        const granted=!!cookies.qq,premium=granted&&p.get('quality')==='lossless';
        return res.end(JSON.stringify({valid:true,preview_only:false,bitrate:premium?'982 kbps':'128 kbps',
          url:'https://example.invalid/'+(premium?'F000private.flac':'M500free.mp3')+'?secret=hidden'}));
      }
      if(path==='search'){
        if(p.get('type')==='playlist')return res.end(`<button data-source="qq" data-name="${name}" data-external-id="47" data-content-type="playlist" data-cover="https://y.gtimg.cn/album.jpg"></button>`);
        if(p.get('sources')==='netease'&&['Combined','One '+name].includes(p.get('q'))){
          return res.end(`<li class="song-card" data-source="netease" data-id="alternate-private-id" data-name="One" data-duration="103" data-artist="${name}" data-cover="https://p1.music.126.net/new.jpg"></li>`);
        }
        if(!p.getAll('sources').includes('qq'))return res.end('没有找到');
        const song=(id,title,duration)=>`<li class="song-card" data-source="qq" data-id="${id}" data-name="${title}" data-duration="${duration}" data-artist="${name}" data-extra='{&#34;url&#34;:&#34;private-data&#34;}'></li>`;
        return res.end(song(1,'One',100)+song(2,'Two',103)+song(3,'Demo',102)+song(4,'Short',30));
      }
      if(path==='download'){
        if(!p.get('stream'))res.setHeader('content-disposition','attachment; filename="demo.mp3"');
        res.writeHead(200,{'content-type':'audio/mpeg'});return res.end(name+'-'+p.get('id'));
      }
      if(path==='lyric')return res.end('[00:00]'+name);
      if(path==='cover_proxy')return res.writeHead(200,{'content-type':'image/jpeg'}).end(name);
      return res.writeHead(404).end();
    });
    return await listen(service)+'/music';
  }
  const upstream=await resolver('guest'),ownerUpstream=await resolver('owner',{qq:'owner-fixture'});
  const a=await resolver('alpha',{qq:'member-fixture'}),b=await resolver('beta');
  const memberSources=new Map();
  const options={folder,username:'listener',password,ownerSocket:'',upstream,ownerUpstream,
    memberSource:id=>memberSources.get(id)};
  const app=buildServer(options),origin=await listen(app);
  const api=(base=origin)=>async(path,cookie='',data,headers={})=>fetch(base+'/api/'+path,{
    method:data?'POST':'GET',headers:{origin:base,cookie,'content-type':'application/json','x-donson':'1',...headers},
    body:Buffer.isBuffer(data)?data:data?JSON.stringify(data):undefined
  });
  const request=api();
  const cookie=res=>res.headers.get('set-cookie')?.split(';')[0];
  async function enroll(name,service){
    const response=await request('account','',{action:'register',email:name+'@example.org',password,name});
    assert.equal(response.status,200);
    const {user}=await response.json();
    memberSources.set(user.id,service);
    return {...user,sid:cookie(response)};
  }
  const pair=async()=>{
    await app.manage({action:'policy',registrationOpen:true});
    return [await enroll('alpha',a),await enroll('beta',b)];
  };
  return {app,folder,request,api,pair,authorizations,warnings,calls,cookie,restart:async()=>{
    app.closeAllConnections();app.close();
    return api(await listen(buildServer(options)));
  }};
}
const search='explore?op=search&source=qq&q=one';
test('quality menus are independent for equal song IDs across profiles and forget a disconnected grant',async t=>{
  const {request,pair,calls,warnings}=await fixture(t),[a,b]=await pair();
  const id=(await (await request(search,a.sid)).json()).tracks[0].id;
  assert.equal((await (await request(search,b.sid)).json()).tracks[0].id,id);
  const read=async who=>(await request('quality/'+id+'?scope=owner',who.sid)).json();
  assert.deepEqual((await read(a)).tiers,['standard','lossless']);
  assert.deepEqual((await read(b)).tiers,['standard']);
  assert.equal(calls.filter(c=>c.name==='owner'||c.name==='guest').length,0);
  warnings.alpha={qq:'cookie expired'};
  const verified=(await (await request('platform',a.sid,{action:'status'})).json()).platforms.qq;
  assert(verified.expired);
  const previous=calls.length;
  assert.deepEqual(await read(a),{source:'qq',state:'unknown',tiers:[]},'do not reuse premium choices after explicit expiry');
  assert.equal(previous,calls.length,'a known expired grant is not probed');
  assert.deepEqual((await read(b)).tiers,['standard']);
  const before=(await (await request('platform',a.sid,{action:'bindings'})).json()).platforms.qq;
  assert.equal((await request('platform',a.sid,{action:'disconnect',source:'qq',revision:before.revision})).status,200);
  assert.equal((await request('quality/'+id,a.sid)).status,404);
  await request(search,a.sid);
  assert.deepEqual((await read(a)).tiers,['standard']);
});
test('guest and administrator cannot reach management on the public server, registration defaults closed',async t=>{
  const {app,request,cookie}=await fixture(t);
  const guest=await (await request('library')).json();
  assert.equal(guest.tracks.length,6);assert.equal(guest.user,null);
  assert.deepEqual(guest.policy,{registrationOpen:false,downloadsEnabled:true,emailVerification:false});
  assert.equal((await request('account','',{action:'register',email:'foo@example.org',password})).status,403);
  const owner=cookie(await request('login','',{username:'listener',password}));
  for(const path of ['admin','manage','control','desktop/admin.html']){
    assert.equal((await request(path)).status,404);assert.equal((await request(path,owner,{action:'policy',registrationOpen:true})).status,404);
  }
  assert.equal((await app.manage({action:'overview'})).policy.registrationOpen,false);
  assert.equal((await request(search)).status,401);
  assert.equal((await request('download','',{ids:['morning']})).status,401);
  assert.equal((await (await request('library',owner)).json()).tracks.length,0);
});
test('online history replays after restart without creating a favorite or sharing artist, list, cover, or platform account',async t=>{
  const {request,pair,restart,folder,cookie}=await fixture(t);
  const [a,b]=await pair();
  const one=await (await request(search,a.sid)).json();
  assert.equal(one.filtered,2);
  assert.equal((await (await request(search+'&short=0&clean=0',a.sid)).json()).tracks.length,4);
  const id=one.tracks[0].id;
  assert.equal((await request('history',a.sid,{id})).status,200);
  assert.equal((await request('audio/'+id,b.sid)).status,404);
  const other=await (await request(search,b.sid)).json();
  assert.equal(other.tracks[0].artist,'beta');
  assert.equal((await request('audio/'+id+'?scope=owner&profile='+a.id,b.sid)).status,404);
  assert.equal(await (await request('audio/'+id,b.sid)).text(),'beta-1');
  assert.equal((await request('history',b.sid,{id},{'x-music-user':a.id})).status,401);
  assert.equal((await request('track',b.sid,{action:'visibility',id,value:true})).status,403);
  const playlist=(await (await request(search+'&type=playlist',a.sid)).json()).items[0];
  const cover=playlist.cover.slice(5);
  assert.equal(await (await request(cover,a.sid)).text(),'alpha');
  assert.equal((await request(cover,b.sid)).status,404);
  assert.equal((await request('explore?op=detail&id='+playlist.id,b.sid)).status,404);
  const stored=await readFile(join(folder,'members',a.id,'recent.json'),'utf8');
  assert(!stored.includes('private-data')&&!stored.includes('member-fixture'));
  const again=await restart();
  const auth=cookie(await again('login','',{username:a.email,password}));
  const data=await (await again('library',auth)).json();
  assert.deepEqual(data.tracks,[]);assert.deepEqual(data.likes,[]);
  assert.deepEqual(data.recent.map(t=>t.id),[id]);assert.equal(await (await again('audio/'+id,auth)).text(),'alpha-1');
  assert.equal((await again('history',auth,{action:'clear'})).status,200);
  assert.equal((await (await again('library',auth)).json()).recent.length,0);
});
test('grouped and matched variants stay inside the account, survive explicit selection and never persist as a group',async t=>{
  const {request,pair,calls,restart,cookie,folder}=await fixture(t);
  const [a,b]=await pair();
  const results=await (await request('explore?op=search&q=Combined',a.sid)).json();
  const lead=results.tracks.find(t=>t.title==='One');
  assert.deepEqual(lead.variants.map(t=>[t.source,t.bound]),[['qq',true],['netease',false]]);
  assert.doesNotMatch(JSON.stringify(results),/alternate-private-id|member-fixture|extra|remoteId|https:/);
  const candidate=lead.variants[1];
  const match='explore?op=match&id='+lead.id;
  const initial=calls.length;
  assert.equal((await request(match)).status,401);
  assert.equal((await request(match,b.sid)).status,404);
  assert.equal((await request(match+'&scope=guest',a.sid)).status,403);
  assert.equal((await request('lyrics/'+candidate.id,b.sid)).status,404);
  assert.equal((await request('audio/'+candidate.id)).status,404);
  assert.equal(calls.length,initial);
  const alternatives=await (await request(match,a.sid)).json();
  assert.deepEqual(alternatives.tracks,[candidate]);
  assert.deepEqual(alternatives.warnings,[]);
  assert.deepEqual(await (await request('lyrics/'+candidate.id,a.sid)).json(),{lrc:'[00:00]alpha',source:'netease'});
  assert.equal((await request('download',a.sid,{ids:[candidate.id]})).status,403);
  assert.equal((await request('track',a.sid,{action:'save',id:candidate.id})).status,200);
  assert.equal((await request('history',a.sid,{id:lead.id})).status,200);
  const saved=await (await request('library',a.sid)).json();
  assert.deepEqual(saved.tracks.map(t=>t.id),[candidate.id]);
  assert.deepEqual(saved.recent.map(t=>t.id),[lead.id]);
  for(const file of ['library.json','recent.json']){
    const contents=await readFile(join(folder,'members',a.id,file),'utf8');
    assert.doesNotMatch(contents,/variants|bound|member-fixture/);
  }
  const again=await restart();
  const sid=cookie(await again('login','',{username:a.email,password}));
  assert.deepEqual((await (await again(match,sid)).json()).tracks.map(t=>t.id),[candidate.id]);
  assert.deepEqual((await (await again('explore?op=match&id='+candidate.id,sid)).json()).tracks.map(t=>t.id),[lead.id]);
});
test('local audio stays on the site when its owner explicitly asks for matching lyric providers',async t=>{
  const {request,pair,calls}=await fixture(t);
  const [a,b]=await pair();
  const mp3=await readFile('starter/audio/morning.mp3');
  const upload=await request('upload?title=One&artist=alpha&duration=100&ext=mp3',a.sid,mp3);
  assert.equal(upload.status,200);
  const local=await upload.json();
  assert.equal(local.source,'local');assert.equal(calls.length,0);
  const match='explore?op=match&id='+local.id;
  assert.equal((await request(match,b.sid)).status,404);assert.equal(calls.length,0);
  const res=await request(match,a.sid);
  assert.equal(res.status,200);assert.match(res.headers.get('cache-control'),/no-store/);
  const options=await res.json();
  assert.deepEqual(options.tracks.map(t=>t.source),['qq','netease']);
  assert.ok(calls.every(c=>c.method==='GET'&&c.name==='alpha'&&
    (c.path==='cookies'||c.path==='search'&&c.query==='One alpha')));
  const library=await (await request('library',a.sid)).json();
  assert.deepEqual(library.tracks,[local]);assert.deepEqual(library.recent,[]);
  assert.deepEqual(Buffer.from(await (await request('audio/'+local.id,a.sid)).arrayBuffer()),mp3);
  await request('track',a.sid,{action:'remove',id:local.id});
  assert.equal((await request(match,a.sid)).status,404);
});
test('playlist imports are atomic and duplicate-free, disconnected or unbound members cannot borrow owner downloads',async t=>{
  const {app,request,pair,calls,folder}=await fixture(t);
  const [a,b]=await pair();
  const ids=(await (await request(search,a.sid)).json()).tracks.map(t=>t.id);
  await request(search,b.sid);
  const batch=(action,items)=>request('batch',a.sid,{action,ids:items,name:'Albums'});
  assert.equal((await batch('import',[...ids,'invalid'])).status,404);
  assert.equal((await batch('import',[...ids,...ids])).status,200);
  assert.equal((await batch('like',ids)).status,200);
  const saved=await (await request('library',a.sid)).json();
  assert.equal(saved.lists.length,1);assert.deepEqual(saved.lists[0].ids,ids);assert.deepEqual(saved.likes,ids);
  assert.equal((await (await request('library',b.sid)).json()).lists.length,0);
  assert.equal((await request('download',b.sid,{ids})).status,403);
  const ticket=await (await request('download',a.sid,{ids,name:'../my/album'})).json();
  assert.equal((await request('download/'+ticket.key,b.sid)).status,404);
  const r=await request('download/'+ticket.key,a.sid);
  assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'application/zip');
  const zip=Buffer.from(await r.arrayBuffer());
  assert.equal(zip.readUInt32LE(),0x04034b50);assert.equal(zip.readUInt16LE(zip.length-12),2);
  assert(zip.includes('alpha-1')&&zip.includes('alpha-2')&&!zip.includes('owner-'));
  assert.equal((await request('download/'+ticket.key,a.sid)).status,409);
  const progress=await (await request('download-status/'+ticket.key,a.sid)).json();
  assert.deepEqual(progress,{phase:'sent',completed:2,skipped:0});
  assert.deepEqual(await readdir(join(folder,'members',a.id,'files')),[]);
  assert(calls.filter(c=>c.path==='download').every(c=>!c.stream&&!c.save&&c.name==='alpha'));
  const next=await (await request('download',a.sid,{ids})).json();
  await app.manage({action:'policy',downloadsEnabled:false});
  assert.equal((await request('download/'+next.key,a.sid)).status,403);
  assert.equal((await request('download',a.sid,{ids})).status,403);
  await app.manage({action:'policy',downloadsEnabled:true});
  assert.equal((await request('download/'+next.key,a.sid)).status,404);
  const single=await (await request('download',a.sid,{ids:ids.slice(0,1)})).json();
  const {revision}=(await (await request('platform',a.sid,{action:'bindings'})).json()).platforms.qq;
  assert.equal((await request('platform',a.sid,{action:'disconnect',source:'qq',revision})).status,200);
  assert.equal((await request('download/'+single.key,a.sid)).status,404);
  assert.equal((await request('download',a.sid,{ids})).status,403);
});
test('profile security, settings, platform refresh and session revocation stay scoped to one member',async t=>{
  const {app,request,pair,cookie,authorizations}=await fixture(t);
  const [a,b]=await pair();
  let sid=a.sid;
  const access=await request('platform',sid,{action:'authorize',source:'spotify',clientId:'app-test',clientSecret:'private-test',refreshToken:'mock-oauth'});
  assert.equal(access.status,200);
  assert(!JSON.stringify(await access.json()).includes('private-test'));
  const settings=await request('platform',sid,{action:'bindings'});
  const body=await settings.text();
  assert(JSON.parse(body).platforms.spotify.bound&&!body.includes('private-test'));
  assert(authorizations.alpha.spotify.includes('mock-oauth')&&!authorizations.beta.spotify&&!authorizations.owner.spotify);
  assert.equal((await request('account',sid,{action:'bindEmail',email:'new@example.org',currentPassword:'wrong'})).status,401);
  const bind=await request('account',sid,{action:'bindEmail',email:'new@example.org',currentPassword:password});
  assert.equal(bind.status,200);assert((await bind.json()).relogin);
  assert.equal((await (await request('session',sid)).json()).owner,false);
  sid=cookie(await request('login','',{username:'new@example.org',password}));
  assert(sid);
  const updated=await request('account',sid,{action:'changePassword',currentPassword:password,newPassword:password+'!'});
  assert.equal(updated.status,200);assert(!(await (await request('session',sid)).json()).owner);
  sid=cookie(await request('login','',{username:'new@example.org',password:password+'!'}));assert(sid);
  await app.manage({action:'disable',id:a.id,disabled:true});
  assert.equal((await request(search,sid)).status,401);
  assert.equal((await request(search,b.sid)).status,200);
  assert.equal((await request('login','',{username:'new@example.org',password:password+'!'})).status,401);
  assert.equal((await request('account','',{action:'reset',email:b.email})).status,400);
});
test('confirmed expired grants, stale download tickets and replacement authorizations are distinct',async t=>{
  const {request,pair,authorizations,warnings,calls}=await fixture(t);
  const [a]=await pair();
  const id=(await (await request(search,a.sid)).json()).tracks[0].id;
  const create=()=>request('download',a.sid,{ids:[id]});
  const old=await (await create()).json();
  warnings.alpha={qq:'cookie expired'};
  const status=await (await request('platform',a.sid,{action:'status'})).json();
  assert(status.platforms.qq.expired);
  const read=await (await request('platform',a.sid,{action:'bindings'})).json();
  assert.equal(read.platforms.qq.expired,true);
  assert.equal((await create()).status,403);
  assert([403,404].includes((await request('download/'+old.key,a.sid)).status));
  assert.equal(calls.filter(r=>r.path==='download').length,0);
  authorizations.alpha.qq='fresh-fixture';
  const newGrant=await (await create()).json();assert(newGrant.key);
  authorizations.alpha.qq='a-different-fixture';
  assert([403,404].includes((await request('download/'+newGrant.key,a.sid)).status));
  assert.equal(calls.filter(r=>r.path==='download').length,0);
  const permitted=await (await create()).json();
  assert.equal(await (await request('download/'+permitted.key,a.sid)).text(),'alpha-1');
});
test('the final logout purges discovery handles while another active device keeps them usable',async t=>{
  const {request,pair,cookie}=await fixture(t);
  const [a]=await pair();
  const second=cookie(await request('login','',{username:a.email,password}));
  const id=(await (await request(search,a.sid)).json()).tracks[0].id;
  await request('logout',a.sid,{});
  assert.equal((await request('audio/'+id,second)).status,200);
  await request('logout',second,{});
  const third=cookie(await request('login','',{username:a.email,password}));
  assert.equal((await request('audio/'+id,third)).status,404);
});
test('the rolling discovery budget applies across sessions and is independent per profile',async t=>{
  const {request,pair}=await fixture(t);
  const [a,b]=await pair();
  const query='explore?op=search&source=all&q=one';
  const first=await (await request(query,a.sid)).json();
  const match='explore?op=match&source=qq&id='+first.tracks[0].id;
  for(let i=1;i<40;i++)assert.equal((await request(i%2?query:match,a.sid)).status,200);
  assert.equal((await request(match,a.sid)).status,429);
  assert.equal((await request(query,a.sid)).status,429);
  assert.equal((await request(query,b.sid)).status,200);
});
test('member transport sends one fixed profile header on its dedicated socket, never the owner session',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'dm-unix-'));
  const path=process.platform==='win32'?'\\\\.\\pipe\\music-'+randomUUID():join(dir,'s');
  const key='a'.repeat(32);
  const stub=netServer(conn=>{
    let header='';
    conn.on('data',chunk=>{
      header+=chunk;
      if(!header.includes('\r\n\r\n'))return;
      assert(header.startsWith(key+'\nGET /music/cookies HTTP/1.1\r\n'));
      assert(!header.toLowerCase().includes('cookie:'));
      conn.end('HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: 2\r\nConnection: close\r\n\r\n{}');
    });
  });
  stub.listen(path);await once(stub,'listening');
  t.after(async()=>{stub.close();await rm(dir,{recursive:true,force:true})});
  const res=await socketRequest({broker:path,id:key},new URL('http://127.0.0.1:37784/music/cookies'),{method:'GET',signal:AbortSignal.timeout(2000)});
  assert.deepEqual(await res.json(),{});
});
