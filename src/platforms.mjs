import {randomBytes,createHash} from 'node:crypto';
import qr from './vendor/qrcode.cjs';
import {smallText} from './upstream.mjs';
import {qualities} from './sources.mjs';

const qrProviders=['qq','netease','kugou','bilibili','soda'];
const manualProviders=['spotify','soda','kuwo','migu','joox','qianqian','fivesing','jamendo'];
const providers=[...new Set([...qrProviders,...manualProviders])];
const methods=[...qrProviders,'qq_wx'];
const providerOf=method=>method==='qq_wx'?'qq':method;
const error=(status,message)=>{throw Object.assign(Error(message),{status})};

function validatedAuthorization(name,data){
  const checked=(field,max)=>{
    const value=typeof data[field]==='string'?data[field].trim():'';
    if(!value||value.length>max||/[\x00-\x1f\x7f]/.test(value))error(400,'请检查授权内容');
    return value;
  };
  if(name==='spotify'){
    const value={};
    if(data.clientId)value.client_id=checked('clientId',256);
    if(data.clientSecret)value.client_secret=checked('clientSecret',512);
    if(data.refreshToken)value.refresh_token=checked('refreshToken',4096);
    if(data.accessToken)value.access_token=checked('accessToken',4096);
    if((!value.client_id&&(value.refresh_token||value.client_secret))||
       (!value.access_token&&!(value.client_id&&(value.refresh_token||value.client_secret))))
      error(400,'请填写 Access Token，或填写 Client ID 以及 Refresh Token 或 Client Secret');
    if(data.market){
      value.market=checked('market',2).toUpperCase();
      if(!/^[A-Z]{2}$/.test(value.market))error(400,'请填写两位地区代码');
    }
    return JSON.stringify(value);
  }
  const cookie=checked('authorization',12000);
  if(!/^[\w.-]+=.+/.test(cookie))error(400,'请填写本人的有效平台授权');
  return cookie;
}

async function qrImage(data,source,signal){
  const img=data.image_url||'';
  if(/^data:image\/(?:png|jpeg|gif);base64,[A-Za-z0-9+/=]+$/.test(img)&&img.length<400000)return img;
  if(source==='qq_wx'&&img){
    const u=new URL(img);
    if(u.origin!=='https://open.weixin.qq.com'||!/^\/connect\/qrcode\/[\w-]+$/.test(u.pathname)||u.username||u.password)throw Error('Unexpected QR origin');
    const r=await fetch(u,{signal:AbortSignal.any([signal,AbortSignal.timeout(9000)]),redirect:'error'});
    const type=r.headers.get('content-type')?.split(';')[0];
    if(!r.ok||!['image/png','image/jpeg','image/gif'].includes(type)){await r.body?.cancel();throw Error('QR image')}
    const chunks=[];let bytes=0;
    for await(const chunk of r.body){if((bytes+=chunk.length)>300000)throw Error('QR size');chunks.push(chunk)}
    return 'data:'+type+';base64,'+Buffer.concat(chunks).toString('base64');
  }
  const url=new URL(data.url);
  const allowed={bilibili:'passport.bilibili.com',netease:'music.163.com',kugou:'h5.kugou.com',qq_wx:'open.weixin.qq.com',soda:'bff-pc.qishui.com'};
  if(source==='soda'&&(url.protocol!=='https:'||url.pathname!=='/light/invoke/scan_login'))throw Error('Unexpected Soda login URL');
  if(!['https:','http:'].includes(url.protocol)||allowed[source]!==url.hostname||url.port||url.username||url.password||url.href.length>2048)throw Error('QR link');
  const code=qr(0,'M');code.addData(url.href);code.make();
  return code.createDataURL(6,24);
}

export function platformAccess(ownerPool,onBindingChange=()=>{},onExpired=()=>{}){
  const pending=new Map(),busy=new Set(),lastStart=new Map();
  const revisions=new Map();
  function revision(name,value){
    const fingerprint=createHash('sha256').update(value||'').digest('hex');
    if(revisions.get(name)?.fingerprint!==fingerprint){
      revisions.set(name,{fingerprint,id:randomBytes(12).toString('hex')});
    }
    return revisions.get(name).id;
  }
  const client=()=>ownerPool.get(new URLSearchParams());
  async function api(path,signal,{query={},body,ms=15000}={}){
    const resp=await client().request(path,query,AbortSignal.any([signal,AbortSignal.timeout(ms)]),{},ms,body);
    return JSON.parse(await smallText(resp,650000));
  }
  const credentials=signal=>api('cookies',signal);
  function invalidate(){ownerPool.reset();onBindingChange()}
  async function describe(signal,probe){
    let bindings=await credentials(signal);
    let settings;
    if(probe){
      try{settings=await api('settings',signal,{ms:26000})}
      catch{signal.throwIfAborted()}
      const latest=await credentials(signal);
      if(providers.some(name=>latest[name]!==bindings[name]))settings=null;
      bindings=latest;
    }
    const platforms={};
    for(const name of providers){
      const bound=!!bindings[name]?.trim();
      const warning=String(settings?.audioQualityWarnings?.[name]||'');
      const token=revision(name,bindings[name]),grant=revisions.get(name);
      if(bound&&/expired|未登录|失效|过期|重新登录|invalid (cookie|token)/i.test(warning)){
        if(!grant.expired)onExpired(name);
        grant.expired=true;
      }else if(!warning&&settings?.audioQualityOptions?.[name]?.length)grant.expired=false;
      // Reading the cookie list alone never clears a confirmed expiry. A
      // new credential gets its own fresh revision in revision() above.
      const expired=bound&&!!grant.expired;
      const tiers=(settings?.audioQualityOptions?.[name]||[]).map(t=>t.value).filter(t=>qualities.includes(t));
      platforms[name]={bound,expired,warning:!!warning||expired,tiers,revision:token};
    }
    return {platforms,checked:!!settings};
  }
  async function restore(name,before){
    // Recovery must outlive the browser request, including a cancelled poll.
    const cleanup=AbortSignal.timeout(12000);
    const after=(await credentials(cleanup))[name]||'';
    if(after===before)return;
    invalidate();
    await api('cookies',cleanup,{body:{[name]:before}});
    if(((await credentials(cleanup))[name]||'')!==before)throw Error('restore failed');
  }
  function forget(sid){
    for(const [src,item] of pending)if(item.sid===sid)pending.delete(src);
    lastStart.delete(sid);
  }
  async function handle(data,sid,signal,valid){
    const {action,source,id}=data;
    if(!valid())error(401,'请先登录');
    if(action==='status'||action==='bindings'){
      if(busy.has(action))error(429,'正在检查连接');
      busy.add(action);
      try{return await describe(signal,action==='status')}finally{busy.delete(action)}
    }
    const supported=action==='disconnect'?providers.includes(source):action==='authorize'?manualProviders.includes(source):
      methods.includes(source)&&['start','poll','cancel'].includes(action);
    if(!supported)error(400,'不支持的操作');
    const name=providerOf(source),item=pending.get(name);
    if(action==='cancel'){
      if(item?.sid===sid&&item.id===id)pending.delete(name);
      return {status:'cancelled'};
    }
    if(busy.has(name))error(429,'请稍后再试');
    busy.add(name);
    try{
      if(action==='authorize'){
        const value=validatedAuthorization(name,data);
        pending.delete(name);
        const before=(await credentials(signal))[name]||'';
        if(!valid())error(401,'登录已结束');
        const tx=AbortSignal.timeout(22000);
        try{
          await api('cookies',tx,{body:{[name]:value}});
          const next=(await credentials(tx))[name];
          if(!valid()||next!==value)throw Error('grant not confirmed');
          invalidate();
          return {status:'saved'};
        }catch{
          try{await restore(name,before)}
          catch{error(502,'未能确认原授权状态，请重新检查平台连接')}
          error(502,'未能保存授权，请稍后重试');
        }
      }
      if(action==='disconnect'){
        pending.delete(name);
        const tx=AbortSignal.timeout(22000);
        try{await api('cookies',tx,{body:{[name]:''}})}finally{invalidate()}
        if((await credentials(tx))[name]?.trim())error(502,'未能清除平台连接');
        return {status:'disconnected'};
      }
      if(action==='start'){
        if(Date.now()-(lastStart.get(sid)||0)<1200)error(429,'操作过快，请稍后刷新');
        lastStart.set(sid,Date.now());pending.delete(name);
        const session=await api('qr_login/'+source,signal,{body:{}});
        if(typeof session.key!=='string'||!session.key||session.key.length>8192)throw Error('QR session');
        const image=await qrImage(source==='soda'&&session.extra?.scan_login_url?
          {...session,url:session.extra.scan_login_url}:session,source,signal);
        if(!valid())error(401,'登录已结束');
        const expires=Math.min(Date.now()+180000,Number(session.expires_at)*1000||Infinity);
        const ticket=randomBytes(18).toString('base64url');
        pending.set(name,{source,sid,id:ticket,key:session.key,expires,next:0});
        return {id:ticket,image,remaining:Math.max(0,expires-Date.now())};
      }
      if(!item||item.sid!==sid||item.id!==id||item.source!==source)error(404,'请重新获取二维码');
      if(item.expires<=Date.now()){pending.delete(name);return {status:'expired'}}
      if(item.next>Date.now())error(429,'请稍后再试');
      item.next=Date.now()+1500;
      // The upstream writes a successful grant before answering the poll. Keep
      // this transaction alive through cancellation so a late write can be undone.
      const before=(await credentials(signal))[name]||'';
      const current=()=>valid()&&pending.get(name)===item&&item.expires>Date.now();
      if(!current())error(404,'授权已取消');
      try{
        const tx=AbortSignal.timeout(52000);
        const result=await api('qr_login/'+source,tx,{query:{key:item.key},ms:40000});
        if(!current())error(404,'授权已取消');
        if(source==='soda'&&result.status==='scanned'&&
           [result.extra?.need_sms,result.extra?.need_sms_code].some(flag=>String(flag)==='true')){
          pending.delete(name);
          return {status:'verification'};
        }
        if(['waiting','scanned'].includes(result.status))return {status:result.status};
        if(result.status==='success'){
          const after=(await credentials(tx))[name]||'';
          if(!current())error(404,'授权已取消');
          const saved=String(result.extra?.cookie_saved)==='true';
          if(after.trim()&&(after!==before||saved)){
            invalidate();pending.delete(name);
            return {status:'success'};
          }
        }
        pending.delete(name);
        await restore(name,before);
        return {status:result.status==='expired'?'expired':'failed'};
      }catch(e){
        pending.delete(name);
        try{await restore(name,before)}
        catch{error(502,'未能确认原授权状态，请重新检查平台连接')}
        if(e.status===404)throw e;
        error(502,'授权结果未确认，请刷新二维码');
      }
    }finally{busy.delete(name)}
  }
  async function boundSources(signal){
    const values=await credentials(signal);
    const authorized=new Map();
    for(const p of providers){
      if(!values[p]?.trim()||busy.has(p))continue;
      const id=revision(p,values[p]);
      if(!revisions.get(p).expired)authorized.set(p,id);
    }
    return authorized;
  }
  return {handle,forget,boundSources,isBusy:()=>busy.size>0};
}
