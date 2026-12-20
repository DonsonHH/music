import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readdir,readFile,writeFile,rm,mkdir} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {openLibrary} from '../src/library.mjs';
import {buildServer} from '../server.mjs';

async function fixture(t){
  const folder=await mkdtemp(join(tmpdir(),'dm-storage-test-'));
  t.after(()=>rm(folder,{recursive:true,force:true}));
  return folder;
}

test('a damaged history is preserved separately without losing saved tracks or new listens',async t=>{
  const folder=await fixture(t),file=join(folder,'recent.json');
  const song={id:'l-local',file:'fixture.mp3',source:'local',public:false,title:'Fixture'};
  openLibrary(folder,true).saveLocal(song);
  for(const bad of ['','[','{}','[null]']){
    await writeFile(file,bad);
    const library=openLibrary(folder,true);
    assert.deepEqual(library.snapshot(true).recent,[]);
    assert.equal(library.lookup(song.id).title,song.title);
    library.listen(song.id);
    assert.equal(openLibrary(folder,true).snapshot(true).recent[0].id,song.id);
    const archives=(await readdir(folder)).filter(name=>name.startsWith('recent.json.corrupt-'));
    const saved=await Promise.all(archives.map(name=>readFile(join(folder,name),'utf8')));
    assert.ok(saved.includes(bad));
  }
});

test('a damaged owner library is unavailable without republishing selections or blocking member sign-in',async t=>{
  const folder=await fixture(t),file=join(folder,'library.json'),password=randomUUID();
  for(const bad of ['', '{','null','{"tracks":{},"likes":[],"lists":[{}]}']){
    await writeFile(file,bad);
    const server=buildServer({folder,password,username:'fixture',origin:''});
    server.listen(0,'127.0.0.1');await once(server,'listening');
    try{
      const base='http://127.0.0.1:'+server.address().port;
      assert.equal((await fetch(base+'/api/library')).status,503);
      assert.equal((await fetch(base+'/api/audio/morning')).status,503);
      assert.doesNotMatch(await (await fetch(base+'/')).text(),/<template id="guest-library">/);
      assert.equal((await (await fetch(base+'/api/session')).json()).owner,false);
      const headers={origin:base,'x-donson':'1','content-type':'application/json'};
      const owner=await fetch(base+'/api/login?initial=1',{method:'POST',headers,
        body:JSON.stringify({username:'fixture',password})});
      assert.equal(owner.status,200);
      assert.equal((await owner.json()).libraryPending,true);
      await server.manage({action:'policy',registrationOpen:true});
      const email=randomUUID()+'@example.org';
      const response=await fetch(base+'/api/account?initial=1',{method:'POST',headers,
        body:JSON.stringify({action:'register',email,password})});
      assert.equal(response.status,200);
      const result=await response.json();
      assert.equal(result.user.email,email);
      assert.deepEqual(result.library.tracks,[]);
      const cookie=response.headers.get('set-cookie').split(';')[0];
      assert.equal((await fetch(base+'/api/library',{headers:{cookie}})).status,200);
      assert.equal(await readFile(file,'utf8'),bad);
    }finally{server.closeAllConnections();server.close()}
  }
});

test('catalog and history commits ignore stale staging paths and clean up failed replacements',async t=>{
  const folder=await fixture(t);
  for(const name of ['library.json.new','recent.json.new'])await mkdir(join(folder,name));
  const library=openLibrary(folder,false);
  library.saveLocal({id:'l-track',file:'track.mp3',source:'local',public:false,title:'Track'});
  library.listen('l-track');
  const reopened=openLibrary(folder,false);
  assert.equal(reopened.snapshot(true).recent[0].id,'l-track');
  const db=join(folder,'library.json');
  await rm(db);await mkdir(db);
  assert.throws(()=>reopened.editList({name:'Unsaved'}),{status:503});
  assert.deepEqual(reopened.snapshot(true).lists,[]);
  assert.deepEqual((await readdir(folder)).filter(name=>name.endsWith('.tmp')),[]);
});
