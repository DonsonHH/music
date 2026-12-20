import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sessionStore} from '../src/sessions.mjs';

const peer='192.0.2.3';
function fixture(t){
  const store=sessionStore(3600000,()=>{});
  t.after(()=>store.revoke());
  const grant=(sid,id)=>store.delegate(sid,id,peer,new URLSearchParams('scope=owner')).grant;
  const check=(id,grant)=>store.identify({method:'GET',headers:{'user-agent':'NSPlayer/12.0 WMFSDK/12.0'}},
    '/api/audio/'+id,new URLSearchParams({scope:'owner',grant}),peer,false);
  return {store,grant,check};
}

test('member session pressure preserves an active owner session and its media',t=>{
  const {store,grant,check}=fixture(t);
  const owner=store.signIn('owner'),token=grant(owner,'s-owner');
  const oldest=store.signIn('first');
  for(let i=0;i<2047;i++)store.signIn('member'+i);
  assert.ok(store.get(owner));
  assert.equal(check('s-owner',token),owner);
  assert.equal(store.get(oldest),undefined);
});

test('the grant limit is per account across sessions and never revokes someone else’s track',t=>{
  const {store,grant,check}=fixture(t);
  const other=store.signIn('other'),prior=grant(other,'s-other');
  const a=store.signIn('listener'),b=store.signIn('listener'),first=grant(a,'s-first');
  const next=grant(b,'s-second');
  for(let i=0;i<7;i++)grant(a,'s-'+i);
  assert.throws(()=>check('s-first',first),{status:404});
  assert.equal(check('s-second',next),b);
  assert.equal(check('s-other',prior),other);
});

test('media delegation has a rolling per-account rate independent of session replacement',t=>{
  const {store,grant,check}=fixture(t);
  const sid=store.signIn('listener');
  for(let i=0;i<30;i++)grant(sid,'s-song');
  const next=store.signIn('listener',sid);
  assert.throws(()=>grant(next,'s-song'),{status:429});
  const other=store.signIn('other');
  assert.equal(check('s-song',grant(other,'s-song')),other);
});

test('a full grant pool refuses new members instead of interrupting existing playback',t=>{
  const {store,grant,check}=fixture(t);
  const first=store.signIn('first'),token=grant(first,'s-first');
  for(let i=1;i<112;i++)grant(store.signIn('member'+i),'s-song');
  assert.throws(()=>grant(store.signIn('late'),'s-late'),{status:429});
  const owner=store.signIn('owner');
  assert.equal(check('s-owner',grant(owner,'s-owner')),owner);
  assert.equal(check('s-first',token),first);
  store.signOut(first);
  const late=store.signIn('late');
  assert.equal(check('s-late',grant(late,'s-late')),late);
});
