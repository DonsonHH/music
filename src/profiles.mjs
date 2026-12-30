import {join} from 'node:path';
import {openLibrary} from './library.mjs';
import {createCatalog} from './catalog.mjs';
import {platformAccess} from './platforms.mjs';

export function profiles(folder,pools,onChange,onExpired){
  const entries=new Map();
  function load(id){
    if(id!=='owner'&&!/^[a-f0-9]{32}$/.test(id))throw Error('Invalid account');
    const admin=id==='owner';
    const pool=admin?pools.owner:pools.member(id);
    const library=openLibrary(admin?folder:join(folder,'members',id),admin);
    const active=new Set();
    const catalog=createCatalog({profileId:id,getClient:p=>pool.get(p),getBindings:signal=>accounts.boundSources(signal),
      remember:library.remember,lookup:library.lookup,
      info:t=>library.info(library.lookup(t.id)||t)});
    const accounts=platformAccess(pool,()=>{
      catalog.reset();library.reset();onChange(id);
      for(const ctl of active)ctl.abort();
    },source=>{pool.retireLevels(source);onExpired(id,source)});
    return {id,pool,library,active,catalog,accounts,requests:0,searches:0,queries:[],uploads:0,touched:Date.now()};
  }
  function expire(now=Date.now()){
    for(const [key,p] of entries){
      if(key==='owner'||p.requests||p.accounts.isBusy()||p.touched>now-10*60_000)continue;
      p.pool.reset();entries.delete(key);
    }
  }
  function use(id,cleanup){
    const key=id||'owner';
    if(key==='owner'&&ownerError)throw ownerError;
    if(!entries.has(key)){
      expire();
      if(entries.size>=24){
        // Do not evict an active profile. Evicted sessions keep their durable
        // library, but must refresh expired discovery cards and search results.
        const idle=[...entries.values()].filter(p=>p.id!=='owner'&&!p.requests&&!p.accounts.isBusy()&&p.touched<Date.now()-185000);
        if(!idle.length)throw Object.assign(Error('正在使用的账号较多，请稍后再试'),{status:503});
        const oldest=idle.sort((a,b)=>a.touched-b.touched)[0];
        oldest.pool.reset();entries.delete(oldest.id);
      }
      entries.set(key,load(key));
    }
    const p=entries.get(key);
    p.requests++;p.touched=Date.now();
    cleanup.push(()=>{p.requests--;p.touched=Date.now()});
    return p;
  }
  let ownerError;
  try{entries.set('owner',load('owner'))}catch(error){
    if(error.code!=='LIBRARY_UNREADABLE')throw error;
    ownerError=error;
  }
  const timer=setInterval(expire,60000);timer.unref();
  function forget(sid,id,last){
    const entry=entries.get(id);
    if(!entry)return;
    entry.accounts.forget(sid,last);
    if(last){entry.catalog.reset();entry.library.reset();entry.pool.reset()}
  }
  function close(){
    clearInterval(timer);
    for(const p of entries.values())p.pool.reset();
  }
  // Session checks must not load a library or wake an idle resolver.
  const inspectionVersion=id=>entries.get(id)?.accounts.inspectionVersion();
  return {use,forget,inspectionVersion,publicLibrary:()=>entries.get('owner')?.library.snapshot(false),close};
}
