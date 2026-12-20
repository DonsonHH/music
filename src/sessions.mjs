import {randomBytes} from 'node:crypto';
const token=()=>randomBytes(24).toString('base64url');
const denied=()=>{throw Object.assign(Error('曲目不存在'),{status:404})};
const busy=()=>{throw Object.assign(Error('播放请求较多，请稍后再试'),{status:429})};
const grantsPerUser=8,memberCapacity=120-grantsPerUser;

export function sessionStore(lifetime,onLogout){
  const sessions=new Map(),grants=new Map(),issuance=new Map();
  function get(sid){
    const record=sessions.get(sid);
    if(record?.expires>Date.now())return record;
    if(record)signOut(sid);
  }
  function signOut(sid){
    const s=sessions.get(sid);
    if(!s)return;
    clearTimeout(s.timer);
    sessions.delete(sid);onLogout(sid,s.userId);
    for(const [key,g] of grants)if(g.session===sid)grants.delete(key);
    for(const ctl of s.controllers)ctl.abort();
  }
  function signIn(userId,previous){
    const key=token();
    signOut(previous);
    // Bound idle sessions even if a client repeatedly discards its cookies.
    const existing=[...sessions.keys()].filter(k=>sessions.get(k).userId===userId);
    if(existing.length>=20)signOut(existing[0]);
    if(sessions.size>=2048){
      for(const [sid,s] of sessions)if(s.userId!=='owner'){signOut(sid);break}
    }
    sessions.set(key,{userId,expires:Date.now()+lifetime,controllers:new Set(),
      timer:setTimeout(()=>signOut(key),lifetime).unref()});
    return key;
  }
  function revoke(userId){
    for(const [sid,s] of sessions)if(!userId||s.userId===userId)signOut(sid);
  }
  function revokeMedia(userId){
    for(const [key,g] of grants)if(g.userId===userId&&g.id.startsWith('s-'))grants.delete(key);
  }
  function reserve(userId,now){
    // Keep the rolling quota across session rotation. The map is ordered by
    // last use, so the oldest inactive accounts can be pruned cheaply.
    const recent=(issuance.get(userId)||[]).filter(at=>at>now-60000);
    if(recent.length>=30)busy();
    issuance.delete(userId);
    for(const [id,times] of issuance){
      if(times.at(-1)>now-60000)break;
      issuance.delete(id);
    }
    if(issuance.size>=2048&&userId!=='owner')busy();
    issuance.set(userId,[...recent,now]);
  }
  function delegate(sid,id,peer,params){
    const session=get(sid);
    if(!session||params.get('scope')!=='owner'||params.has('key')||params.has('grant'))denied();
    const now=Date.now(),{userId}=session,own=[];
    reserve(userId,now);
    let members=0;
    for(const [key,g] of grants){
      if(g.expires<=now||g.session===sid&&g.id===id){grants.delete(key);continue}
      if(g.userId===userId)own.push(key);
      if(g.userId!=='owner')members++;
    }
    // Only rotate the requesting account's grants, reserving owner capacity.
    if(own.length>=grantsPerUser||userId!=='owner'&&members>=memberCapacity){
      if(!own.length)busy();
      grants.delete(own[0]);
    }
    const grant=token();
    grants.set(grant,{id,userId,session:sid,peer,query:params.toString(),expires:now+180000});
    return {grant};
  }
  function identify(req,path,params,peer,secure){
    const sid=req.headers.cookie?.match(secure?/(?:^|;\s*)__Host-dm=([\w-]+)/:/(?:^|;\s*)dm=([\w-]+)/)?.[1];
    if(!params.has('grant'))return sid;
    // Windows WebKit's WMF delegate issues a separate, cookie-less request.
    const g=grants.get(params.get('grant'));params.delete('grant');
    if(!g||req.method==='POST'||sid||!/^NSPlayer\/[\d.]+ WMFSDK\/[\d.]+/.test(req.headers['user-agent']||'')||
        g.peer!==peer||g.expires<=Date.now()||!get(g.session)||path!=='/api/audio/'+g.id||g.query!==params.toString())denied();
    return g.session;
  }
  function count(id){let n=0;for(const s of sessions.values())if(s.userId===id)n++;return n}
  return {get,signIn,signOut,revoke,revokeMedia,identify,delegate,count};
}
