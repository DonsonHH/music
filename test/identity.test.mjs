import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash, randomUUID} from 'node:crypto';
import {mkdir, mkdtemp, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createIdentity} from '../src/identity.mjs';

async function fixture(t,ownerUsername='test-owner'){
  const folder=await mkdtemp(join(tmpdir(),'dm-identity-'));
  t.after(()=>rm(folder,{recursive:true,force:true}));
  const password=randomUUID(),events=[];
  const ownerPasswordDigest=createHash('sha256').update(password).digest();
  const start=()=>createIdentity({folder,ownerUsername,ownerPasswordDigest,notify:(...args)=>events.push(args)});
  return {folder,password,events,start,accounts:start(),ownerPasswordDigest,ownerUsername};
}
const ip='192.0.2.3';
const member={email:'listener@example.com',password:' a secure phrase ',name:'听音乐'};
const register={action:'register',...member};
const open=accounts=>accounts.admin({action:'policy',registrationOpen:true});
const wrong=status=>error=>error.status===status;

test('the legacy owner can log in without creating files or exposing the boot secret',async t=>{
  const {accounts,password,ownerUsername,folder}=await fixture(t);
  assert.deepEqual(accounts.policy(),{registrationOpen:false,downloadsEnabled:true,emailVerification:false});
  assert.equal(accounts.get('__proto__'),null);
  assert.equal(accounts.get('constructor'),null);
  const owner=await accounts.login({username:ownerUsername,password},ip);
  assert.equal(owner.id,'owner');
  assert.equal(owner.role,'owner');
  assert.equal(owner.email,'');
  assert.equal(owner.verified,false);
  assert.ok(owner.lastLoginAt>0);
  assert.deepEqual(await readdir(folder),[]);
  assert.equal(await accounts.login({username:ownerUsername,password:'wrong'},ip),null);
  assert.equal(await accounts.login({username:'another',password},ip),null);
  await assert.rejects(accounts.action(register,null,ip),wrong(403));
  await assert.rejects(accounts.admin({action:'disable',id:'owner',disabled:true}),wrong(403));
  assert.deepEqual(await readdir(folder),[]);
});

test('a successful login clears only its own failure counter',async t=>{
  const {accounts,password,ownerUsername:username}=await fixture(t);
  for(let i=0;i<7;i++)assert.equal(await accounts.login({username,password:'wrong'},ip),null);
  assert.ok(await accounts.login({username,password},ip));
  for(let i=0;i<8;i++)assert.equal(await accounts.login({username,password:'wrong'},ip),null);
  await assert.rejects(accounts.login({username,password},ip),wrong(429));
  assert.ok(await accounts.login({username,password},'192.0.2.4'));
});

test('login limits survive other account logins and independent current-password checks',async t=>{
  const {accounts,password,ownerUsername}=await fixture(t);
  const {users}=await accounts.admin({action:'create',...member});
  const id=users.find(u=>u.role==='member').id;
  const attempt=()=>accounts.login({username:member.email.toUpperCase(),password:'wrong'},ip);
  for(let i=0;i<7;i++)assert.equal(await attempt(),null);
  assert.ok(await accounts.login({username:ownerUsername,password},ip));
  await accounts.action({action:'bindEmail',email:'owner@example.org',currentPassword:password},'owner',ip);
  assert.equal(await attempt(),null);
  await assert.rejects(accounts.login({username:member.email,password:member.password},ip),wrong(429));
  const updated=await accounts.action({action:'bindEmail',email:'next@example.org',currentPassword:member.password},id,ip);
  assert.equal(updated.user.email,'next@example.org');
});

test('all sign-ins share a rolling IP budget, including successes',async t=>{
  const {accounts,password,ownerUsername:username}=await fixture(t);
  for(let i=0;i<15;i++)assert.equal(await accounts.login({username:'n'+i},ip),null);
  assert.ok(await accounts.login({username,password},ip));
  await assert.rejects(accounts.login({username:'new'},ip),wrong(429));
  assert.equal(await accounts.login({username:'new'},'192.0.2.4'),null);
});

test('unknown names and the bootstrap owner share the bounded password verification budget',async t=>{
  const {accounts,ownerUsername}=await fixture(t);
  const names=['unknown',ownerUsername,'n@example.net','other','guest','local','listener','missing','extra'];
  const results=await Promise.allSettled(names.map(username=>accounts.login({username,password:'fixture'},ip)));
  for(const r of results.slice(0,8))assert.deepEqual(r,{status:'fulfilled',value:null});
  assert.equal(results[8].reason?.status,503);
});

test('the owner username and bound email share the same failure budget',async t=>{
  const {accounts,ownerUsername,password}=await fixture(t);
  const email='alias@example.org';
  await accounts.action({action:'bindEmail',email,currentPassword:password},'owner',ip);
  for(let i=0;i<8;i++)assert.equal(await accounts.login({username:ownerUsername},ip),null);
  await assert.rejects(accounts.login({username:email.toUpperCase(),password},ip),wrong(429));
});

test('current-password verification is independent of sign-in and scoped to the user and address',async t=>{
  const {accounts,ownerUsername:username,password}=await fixture(t);
  const {users}=await accounts.admin({action:'create',...member});
  const id=users.find(u=>u.role==='member').id;
  const change={action:'bindEmail',email:'alias@example.org'};
  for(let i=0;i<7;i++)await assert.rejects(accounts.action(change,id,ip),wrong(401));
  assert.ok(await accounts.login({username,password},ip));
  await accounts.action({...change,currentPassword:password},'owner',ip);
  await assert.rejects(accounts.action(change,id,ip),wrong(401));
  await assert.rejects(accounts.action(change,id,ip),wrong(429));
  await assert.rejects(accounts.action(change,id,'192.0.2.4'),wrong(401));
});

test('admin policies and normalized, distinct logins survive restart without returning hashes',async t=>{
  const {accounts,start,folder,password,ownerPasswordDigest}=await fixture(t);
  const policy=(await accounts.admin({action:'policy',registrationOpen:true,downloadsEnabled:false})).policy;
  assert.deepEqual(policy,{registrationOpen:true,downloadsEnabled:false,emailVerification:false});
  const {user,ok,relogin}=await accounts.action({...register,email:' LISTENER@Example.com '},null,ip);
  assert.ok(ok&&!relogin);
  assert.match(user.id,/^[a-f0-9]{32}$/);
  assert.equal(user.role,'member');
  assert.equal(user.name,member.name);
  assert.equal(user.verified,false);
  assert.equal(user.email,member.email);
  assert.ok(user.lastLoginAt>=user.createdAt&&user.createdAt>0);
  const status=await accounts.admin({action:'create',...member,email:'other@example.com'});
  assert.equal(status.users.length,3);
  const other=status.users.find(u=>u.email==='other@example.com');
  assert.notEqual(user.id,other.id);
  assert.equal(other.lastLoginAt,0);
  assert.ok(!JSON.stringify(status).match(/credential|salt|hash|password|scrypt/));
  user.name='changed from outside';
  status.users[1].disabled=true;
  assert.equal(accounts.get(user.id).name,member.name);
  assert.equal(accounts.get(user.id).disabled,false);
  const stored=await readFile(join(folder,'accounts.json'),'utf8');
  for(const value of [member.password,password,ownerPasswordDigest.toString('hex')])assert.ok(!stored.includes(value));
  const records=JSON.parse(stored).users.filter(u=>u.id!=='owner');
  assert.notEqual(records[0].credential.salt,records[1].credential.salt);
  assert.notEqual(records[0].credential.hash,records[1].credential.hash);
  const restarted=start();
  assert.deepEqual(restarted.policy(),policy);
  assert.equal((await restarted.login({username:member.email.toUpperCase(),password:member.password},ip)).id,user.id);
  assert.equal(await restarted.login({username:member.email,password:member.password.trim()},ip),null);
  assert.equal(await restarted.login({username:'missing@example.com',password:member.password},ip),null);
  assert.equal(await restarted.login({username:member.name,password:member.password},ip),null);
});
test('unverified emails cannot reset credentials, and invitations work with registration closed',async t=>{
  const {accounts}=await fixture(t,'owner@example.com');
  for(const action of ['reset','send','forgotPassword','resetPassword'])
    await assert.rejects(accounts.action({...member,action},null,ip),wrong(400));
  await assert.rejects(accounts.admin({action:'create',...member,email:'OWNER@example.com'}),wrong(409));
  const {users}=await accounts.admin({action:'create',...member});
  assert.equal(users.length,2);
  assert.equal(accounts.policy().registrationOpen,false);
  await assert.rejects(accounts.action(register,null,ip),wrong(403));
  await assert.rejects(accounts.action({action:'profile',name:'x'},null,ip),wrong(401));
  await assert.rejects(accounts.action({action:'profile',name:'x'},'__proto__',ip),wrong(401));
  await assert.rejects(accounts.action(register,'owner',ip),wrong(409));
  await assert.rejects(accounts.admin({action:'policy',registrationOpen:'false'}),wrong(400));
  await assert.rejects(accounts.admin({action:'disable',id:users[1].id,disabled:1}),wrong(400));
  await assert.rejects(accounts.admin({action:'revoke',id:'missing'}),wrong(404));
  await assert.rejects(accounts.admin({action:'setPassword',id:users[1].id}),wrong(400));
});
test('enrollment validates input and prevents both duplicate and late registrations',async t=>{
  const {accounts}=await fixture(t);
  await open(accounts);
  for(const email of ['', 'bad', 'foo..bar@example.com','example@localhost',' user@example.-org', 'a@a.com@b.cn','x\r\n@y.cn'])
    await assert.rejects(accounts.admin({...register,action:'create',email}),wrong(400));
  for(const password of ['123456789',' '.repeat(10),'x'.repeat(129),'1abcdefgh\ud800'])
    await assert.rejects(accounts.action({...register,password},null,ip),wrong(400));
  const pair=await Promise.allSettled([
    accounts.action(register,null,ip),
    accounts.action({...register,email:member.email.toUpperCase()},null,ip)
  ]);
  assert.deepEqual(pair.map(r=>r.status).sort(),['fulfilled','rejected']);
  assert.equal(pair.find(r=>r.status==='rejected').reason.status,409);
  const late=accounts.action({...register,email:'next@example.com'},null,ip);
  await accounts.admin({action:'policy',registrationOpen:false});
  await assert.rejects(late,wrong(403));
  assert.equal((await accounts.admin({action:'overview'})).users.length,2);
});
test('email binding and password changes require current credentials and revoke old sessions',async t=>{
  const {accounts,events,start}=await fixture(t);
  await open(accounts);
  const {user:{id}}=await accounts.action(register,null,ip);
  const email='new@example.com',newPassword=randomUUID();
  const bind={action:'bindEmail',email,currentPassword:member.password};
  const update={action:'changePassword',newPassword,currentPassword:member.password};
  for(const change of [bind,update])await assert.rejects(accounts.action({...change,currentPassword:'incorrect'},id,ip),wrong(401));
  assert.deepEqual(events,[]);
  const renamed=await accounts.action({action:'profile',name:'   音乐 🎵    '},id,ip);
  assert.equal(renamed.user.name,'音乐 🎵');
  assert.equal(renamed.relogin,false);
  for(const name of ['','abc\u0000', 'X'.repeat(33)])await assert.rejects(accounts.action({action:'profile',name},id,ip),wrong(400));
  const bound=await accounts.action(bind,id,ip);
  assert.equal(bound.relogin,true);
  assert.equal(bound.user.email,email);
  assert.equal(bound.user.verified,false);
  assert.equal(await accounts.login({username:member.email,password:member.password},ip),null);
  assert.equal((await accounts.login({username:email,password:member.password},ip)).id,id);
  assert.equal((await accounts.action(update,id,ip)).relogin,true);
  assert.deepEqual(events,[[id,'bindEmail'],[id,'changePassword']]);
  const next=start();
  assert.equal(await next.login({username:email,password:member.password},ip),null);
  assert.equal((await next.login({username:email,password:newPassword},ip)).id,id);
  assert.equal((await next.action({action:'signOutAll'},id,ip)).relogin,true);
  assert.deepEqual(events.at(-1),[id,'signOutAll']);
});
test('the owner can bind an email and permanently replace the bootstrap password',async t=>{
  const {accounts,password,start,ownerUsername}=await fixture(t);
  await accounts.admin({action:'create',...member});
  await assert.rejects(accounts.action({action:'bindEmail',email:member.email,currentPassword:password},'owner',ip),wrong(409));
  const email='site-admin@example.com',newPassword=randomUUID();
  await accounts.action({action:'bindEmail',email,currentPassword:password},'owner',ip);
  await accounts.action({action:'changePassword',currentPassword:password,newPassword},'owner',ip);
  const next=start();
  for(const username of [ownerUsername,email]){
    assert.equal(await next.login({username,password},ip),null);
    assert.equal((await next.login({username,password:newPassword},ip)).role,'owner');
  }
});
test('disable, revoke and expired sessions cancel in-flight identity operations',async t=>{
  const {accounts,start,events}=await fixture(t);
  const {users}=await accounts.admin({action:'create',...member});
  const id=users.find(user=>user.role==='member').id;
  const login=()=>accounts.login({username:member.email,password:member.password},ip);
  const update={action:'changePassword',currentPassword:member.password,newPassword:randomUUID()};
  let alive=true;
  const expiring=accounts.action(update,id,ip,()=>alive);
  alive=false;
  await assert.rejects(expiring,wrong(401));
  const pending=login();
  await accounts.admin({action:'revoke',id});
  assert.equal(await pending,null);
  const stale=accounts.action(update,id,ip);
  await accounts.admin({action:'disable',id,disabled:true});
  await assert.rejects(stale,wrong(401));
  assert.equal(start().get(id).disabled,true);
  assert.equal(await login(),null);
  await assert.rejects(accounts.action({action:'profile',name:'edit'},id,ip),wrong(401));
  await accounts.admin({action:'disable',id,disabled:false});
  assert.equal((await login()).id,id);
  assert.deepEqual(events,[[id,'revoke'],[id,'disable'],[id,'enable']]);
});
test('an unsuccessful account write never updates the running configuration or leaves a temp file',async t=>{
  const {accounts,folder}=await fixture(t);
  await mkdir(join(folder,'accounts.json'));
  await assert.rejects(open(accounts),wrong(503));
  assert.equal(accounts.policy().registrationOpen,false);
  assert.deepEqual(await readdir(folder),['accounts.json']);
});

test('registration and admin-created users default a blank nickname to the email local part',async t=>{
  const {accounts}=await fixture(t);
  await open(accounts);
  const result=await accounts.action({...register,name:'    '},null,ip);
  assert.equal(result.user.name,'listener');
  const {users}=await accounts.admin({action:'create',email:' Another@EXAMPLE.COM ',name:'\t ',password:randomUUID()});
  assert.equal(users.find(u=>u.email==='another@example.com').name,'another');
  await assert.rejects(accounts.action({action:'profile',name:'  '},result.user.id,ip),wrong(400));
});

test('simultaneous policy, profile and last-login writes survive a fresh read',async t=>{
  const {accounts,start,folder}=await fixture(t);
  const {users}=await accounts.admin({action:'create',...member});
  const id=users.find(u=>u.role==='member').id;
  const login=()=>accounts.login({username:member.email,password:member.password},ip);
  const [,a,,,b]=await Promise.all([
    open(accounts),login(),accounts.admin({action:'policy',downloadsEnabled:false}),
    accounts.action({action:'profile',name:'Edited'},id,ip),login()
  ]);
  const fresh=start();
  assert.equal(fresh.get(id).lastLoginAt,Math.max(a.lastLoginAt,b.lastLoginAt));
  assert.equal(fresh.get(id).name,'Edited');
  assert.equal(fresh.policy().registrationOpen,true);
  assert.equal(fresh.policy().downloadsEnabled,false);
  assert.deepEqual((await readdir(folder)).sort(),['accounts.initialized','accounts.json']);
});

test('pending account writes are bounded and a busy queue recovers',async t=>{
  const {accounts}=await fixture(t);
  const ops=await Promise.allSettled(Array.from({length:24},()=>open(accounts)));
  assert.ok(ops.some(r=>r.status==='rejected'&&r.reason.status===503));
  assert.ok(ops.some(r=>r.status==='fulfilled'));
  await accounts.admin({action:'policy',registrationOpen:false});
  assert.equal(accounts.policy().registrationOpen,false);
});
test('the last pending password change cannot overwrite another session’s edit',async t=>{
  const {accounts,start,events,ownerUsername,password}=await fixture(t);
  const passwords=[randomUUID(),randomUUID()];
  const results=await Promise.allSettled(passwords.map(newPassword=>
    accounts.action({action:'changePassword',currentPassword:password,newPassword},'owner',ip)));
  const winner=results.findIndex(result=>result.status==='fulfilled');
  assert.ok(winner>=0);
  assert.equal(results[1-winner].reason.status,401);
  assert.deepEqual(events,[['owner','changePassword']]);
  assert.ok(await start().login({username:ownerUsername,password:passwords[winner]},ip));
});
test('the registration limiter is independent of login and bounded per IP',async t=>{
  const {accounts,password,ownerUsername:username}=await fixture(t);
  await open(accounts);
  const malformed={...register,email:'bad'};
  for(let i=0;i<8;i++)await assert.rejects(accounts.action(malformed,null,ip),wrong(400));
  await assert.rejects(accounts.action(malformed,null,ip),wrong(429));
  await assert.rejects(accounts.action(malformed,null,'192.0.2.5'),wrong(400));
  assert.ok(await accounts.login({username,password},ip));
});
test('losing an initialized account file never silently restores the old owner password',async t=>{
  const {accounts,folder,start,password}=await fixture(t);
  const change={action:'changePassword',currentPassword:password,newPassword:randomUUID()};
  await accounts.action(change,'owner',ip);
  const filename=join(folder,'accounts.json');
  const prior=await readFile(filename);
  await rm(filename);
  assert.throws(()=>start(),/账号数据损坏/);
  await writeFile(filename,prior);
  assert.equal(start().get('owner').role,'owner');
});
test('a damaged identity store fails closed without bootstrapping a new owner',async t=>{
  const {accounts,folder,start}=await fixture(t);
  await open(accounts);
  const file=join(folder,'accounts.json');
  const saved=JSON.parse(await readFile(file,'utf8'));
  for(const bad of ['{','null',JSON.stringify({...saved,users:[]}),JSON.stringify({...saved,users:[...saved.users,...saved.users]}),
    JSON.stringify({...saved,users:[{...saved.users[0],credential:{}}]})]){
    await writeFile(file,bad);
    assert.throws(()=>start(),/账号数据损坏/);
    assert.equal(await readFile(file,'utf8'),bad);
  }
});
