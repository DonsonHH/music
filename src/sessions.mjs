import {randomBytes} from 'node:crypto';
const token=()=>randomBytes(24).toString('base64url');
const denied=()=>{throw Object.assign(Error('曲目不存在'),{status:404})};

export function sessionStore(lifetime,onLogout){
  const sessions=new Map(),grants=new Map();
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
    if(sessions.size>=2048)signOut(sessions.keys().next().value);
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
  function delegate(sid,id,peer,params){
    const session=get(sid);
    if(!session||params.get('scope')!=='owner'||params.has('key')||params.has('grant'))denied();
    for(const [key,g] of grants)if(g.expires<=Date.now()||g.session===sid&&g.id===id)grants.delete(key);
    if(grants.size>=120)grants.delete(grants.keys().next().value);
    const grant=token();
    grants.set(grant,{id,userId:session.userId,session:sid,peer,query:params.toString(),expires:Date.now()+180000});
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
