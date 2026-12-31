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

// This decision sticks to the binding. Accept only an affirmative status,
// never an expiry mentioned in a retry suggestion or list of possible causes.
function qqExpired(warning){
  if(/[?？]|可能|是否|不确定|未过期|未失效|(?:未能|无法)(?:判断|确认|确定)|\b(?:may|might|possibly|not|unknown|unconfirmed|uncertain)\b|(?:cannot|unable to) confirm|[，,。.!！;；]\s*(?:或|or\b)/i.test(warning))return false;
  const status=warning.trim().split(/[，,。.!！;；]/,1)[0].trim()
    .replace(/^QQ\s*(?:音乐)?\s*[:：]?\s*/i,'').replace(/^(?:您的?|你的?|当前|该)?(?:账号|账户)?\s*/,'');
  return status.split('或').every(part=>/^(?:尚?未登录|(?:授权|登录(?:状态|态|凭证)?|凭证|cookie|token|session)\s*(?:已(?:经)?)?(?:失效|过期))$/i.test(part.trim()))||
    /^(?:(?:login )?(?:cookie|token|session) (?:has (?:already )?|is )?expired|(?:invalid|expired) (?:cookie|token|session))$/i.test(status);
}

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
  const revisions=new Map(),reads=new Map();
  // Public, opaque and local to this one profile. No credential hash or
  // binding identifier is needed for another tab/device to discard its UI.
  let version=randomBytes(12).toString('hex');
  function changeVersion(){version=randomBytes(12).toString('hex')}
  function revision(name,value){
    const fingerprint=createHash('sha256').update(value||'').digest('hex');
    const previous=revisions.get(name);
    if(previous?.fingerprint!==fingerprint){
      const id=randomBytes(12).toString('hex');
      // The first read identifies the existing resolver state, even if it
      // already has a saved grant. Writes still invalidate the whole pool.
      const inspection=previous?id:'';
      if(previous)changeVersion();
      revisions.set(name,{fingerprint,id,inspection});
    }
    return revisions.get(name).id;
  }
  const client=()=>ownerPool.get(new URLSearchParams());
  async function api(path,signal,{query={},body,ms=15000}={}){
    const resp=await client().request(path,query,AbortSignal.any([signal,AbortSignal.timeout(ms)]),{},ms,body);
    if(path==='inspect'&&!resp.ok){
      await resp.body?.cancel();
      return {valid:false,reason:resp.status===429?'rate_limited':[401,403].includes(resp.status)?'access_denied':
        [404,410].includes(resp.status)?'not_found':[408,504].includes(resp.status)?'upstream_timeout':'upstream_unavailable'};
    }
    return JSON.parse(await smallText(resp,650000));
  }
  const credentials=signal=>api('cookies',signal);
  let recentQQ,checkRevision=0,bindingGeneration=0;
  function resetCheck(){recentQQ=null;checkRevision++}
  function requireCurrent(signal,version){
    signal.throwIfAborted();
    if(version!==checkRevision)error(409,'平台检查已更新');
  }
  function invalidate(){bindingGeneration++;changeVersion();resetCheck();ownerPool.reset();onBindingChange()}
  // The resolver caches its list of QQ tiers for the life of a binding.
  // Recheck the same public reference on demand, separate from stream startup.
  // Neither the resolved URL nor raw platform diagnostics belong in the API.
  async function checkQQ(signal){
    try{
      // The reference FLAC has 269.747 s of samples. inspect needs whole
      // seconds to estimate bitrate. Report what arrived, never the tier we asked for.
      const result=await api('inspect',signal,{ms:8500,query:{source:'qq',id:'0039MnYb0qxYhV',duration:'270',quality:'high'}});
      if(result.valid===false){
        const reasons=new Map([['rate_limited','limited'],['upstream_timeout','timeout'],['upstream_unavailable','upstream'],
          ['temporary_failure','upstream'],['resolution_failed','resolve'],['not_found','missing'],['access_denied','denied']]);
        const reason=reasons.get(result.reason);
        const playback=['limited','timeout','upstream','missing'].includes(reason)?'unknown':'unconfirmed';
        return {playback,...(reason?{reason}:{})};
      }
      if(result.valid===true&&result.preview_only===true)return {playback:'preview'};
      if(result.valid===true&&result.preview_only===false){
        const kbps=Number(String(result.bitrate).match(/^(\d{2,4})(?:\s*(?:kbps|kb\/s))?$/i)?.[1]);
        return {playback:'available',...(kbps?{probeKbps:kbps}:{})};
      }
    }catch(e){
      signal.throwIfAborted();
      return {playback:'unknown',reason:['AbortError','TimeoutError'].includes(e.name)?'timeout':'upstream'};
    }
    return {playback:'unknown'};
  }
  // Bounded to one scrubbed result per profile. A fresh scan, explicit
  // settings check or change of binding must supersede this immediately.
  function rememberQQ(info){
    const transient=info.playback==='unknown'||info.playback==='unconfirmed';
    const retrySoon=transient&&!['limited','denied'].includes(info.reason);
    recentQQ={info,until:Date.now()+(retrySoon?12000:90000)};
  }
  async function diagnoseQQ(signal,trace){
    const current=checkRevision;
    const before=(await credentials(signal)).qq;
    requireCurrent(signal,current);
    if(!before?.trim())return {bound:false};
    const token=revision('qq',before);
    if(revisions.get('qq').expired)return {bound:true,expired:true,revision:token};
    if(recentQQ?.info.revision===token&&recentQQ.until>Date.now()){
      trace.cached=true;return recentQQ.info;
    }
    const result=await checkQQ(signal);
    requireCurrent(signal,current);
    const after=(await credentials(signal)).qq;
    requireCurrent(signal,current);
    if(after!==before||revisions.get('qq')?.id!==token||busy.has('qq'))
      error(409,'平台连接已变化');
    const info={bound:true,revision:token,...result};
    rememberQQ(info);
    return info;
  }
  async function describe(signal,probe){
    if(probe)resetCheck();
    const current=checkRevision;
    let bindings=await credentials(signal);
    requireCurrent(signal,current);
    let settings,qq;
    if(probe){
      [settings,qq]=await Promise.all([
        api('settings',signal,{ms:26000}).catch(()=>{signal.throwIfAborted()}),
        bindings.qq?.trim()?checkQQ(signal):undefined
      ]);
      requireCurrent(signal,current);
      const latest=await credentials(signal);
      requireCurrent(signal,current);
      if(providers.some(name=>latest[name]!==bindings[name]))settings=qq=null;
      bindings=latest;
    }
    const platforms={};
    for(const name of providers){
      const bound=!!bindings[name]?.trim();
      const warning=String(settings?.audioQualityWarnings?.[name]||'');
      const token=revision(name,bindings[name]),grant=revisions.get(name);
      // A failed membership query can suggest signing in again without
      // claiming that the credential has expired. Keep the two distinct.
      const expiredWarning=name==='qq'?qqExpired(warning):
        /expired|未登录|失效|过期|重新登录|invalid (cookie|token)/i.test(warning);
      const wasExpired=!!grant.expired;
      if(bound&&expiredWarning){
        if(!grant.expired){
          // A later positive status may restore this credential. Neither
          // cached nor still-running inspections can attest its new rights.
          grant.inspection=randomBytes(12).toString('hex');
          onExpired(name);
        }
        grant.expired=true;
      }else if(name!=='qq'&&!warning&&settings?.audioQualityOptions?.[name]?.length)grant.expired=false;
      if(wasExpired!==!!grant.expired)changeVersion();
      // Reading the cookie list alone never clears a confirmed expiry. A
      // new credential gets its own fresh revision in revision() above.
      const expired=bound&&!!grant.expired;
      const live=name==='qq'&&bound&&!expired?qq:null;
      const tiers=name==='qq'?[]:(settings?.audioQualityOptions?.[name]||[]).map(t=>t.value).filter(t=>qualities.includes(t));
      platforms[name]={bound,expired,warning:!!warning||expired||!!live&&live.playback!=='available',tiers,revision:token,...live};
      if(live)rememberQQ({bound,revision:token,...live});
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
  function forget(sid,last=false){
    for(const [src,item] of pending)if(item.sid===sid)pending.delete(src);
    if(last)resetCheck();
    lastStart.delete(sid);
  }
  async function readStatus(action,signal,trace){
    signal.throwIfAborted();
    if(action==='playback'&&busy.has('qq'))error(429,'平台授权正在更新');
    // All these objects are local to one profile. Share read-only work,
    // never a login, QR poll or mutation. A manual check supersedes an
    // earlier background probe, not the reverse.
    const reusable=key=>{
      const entry=reads.get(key);
      return entry?.revision===checkRevision&&!entry.controller.signal.aborted?entry:null;
    };
    let job=action==='playback'&&reusable('status')||reusable(action);
    if(!job){
      const controller=new AbortController(),meta={};
      const result=action==='playback'?diagnoseQQ(controller.signal,meta):describe(controller.signal,action==='status');
      job={action,controller,result,meta,users:0,revision:checkRevision};
      reads.set(action,job);
    }else trace.shared=true;
    job.users++;
    let cancel;
    try{
      const stopped=new Promise((_,reject)=>{
        cancel=()=>reject(signal.reason);
        signal.addEventListener('abort',cancel,{once:true});
      });
      const response=await Promise.race([job.result,stopped]);
      if(job.revision!==checkRevision)error(409,'平台检查已更新');
      if(job.meta.cached)trace.cached=true;
      if(action!=='playback'||job.action==='playback')return response;
      const {bound,expired,revision,playback,probeKbps,reason}=response.platforms.qq;
      return {bound,expired,revision,playback,probeKbps,reason};
    }finally{
      signal.removeEventListener('abort',cancel);
      if(--job.users===0){
        if(reads.get(job.action)===job)reads.delete(job.action);
        if(signal.aborted)job.controller.abort();
      }
    }
  }
  async function handle(data,sid,signal,valid,trace={}){
    const {action,source,id}=data;
    if(!valid())error(401,'请先登录');
    if(action==='status'||action==='bindings'||action==='playback'&&source==='qq'){
      return readStatus(action,signal,trace);
    }
    const supported=action==='disconnect'?providers.includes(source):action==='authorize'?manualProviders.includes(source):
      methods.includes(source)&&['start','poll','cancel'].includes(action);
    if(!supported)error(400,'不支持的操作');
    const name=providerOf(source),item=pending.get(name);
    if(action==='cancel'){
      if(item?.sid===sid&&item.id===id)pending.delete(name);
      return {status:'cancelled'};
    }
    if(busy.has(name))error(429,'上一次授权操作还在处理中，请稍后重试');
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
          revision(name,next);invalidate();
          return {status:'saved'};
        }catch{
          try{await restore(name,before)}
          catch{error(502,'未能确认原授权状态，请重新检查平台连接')}
          error(502,'未能保存授权，请稍后重试');
        }
      }
      if(action==='disconnect'){
        // Bind the confirmation to the exact grant shown in the dialog.
        // Check inside the per-provider write lock, before cancelling a
        // pending scan or invalidating any playback, including across devices.
        const current=(await credentials(signal))[name];
        signal.throwIfAborted();
        if(!valid())error(401,'登录已结束');
        if(!current?.trim()||revision(name,current)!==data.revision)
          error(409,'平台连接已变化，请重新确认');
        pending.delete(name);
        const tx=AbortSignal.timeout(22000);
        try{await api('cookies',tx,{body:{[name]:''}})}finally{invalidate()}
        if((await credentials(tx))[name]?.trim())error(502,'未能清除平台连接');
        revision(name,'');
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
            revision(name,after);invalidate();pending.delete(name);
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
        if(['TimeoutError','AbortError'].includes(e.name)||e.cause?.name==='TimeoutError'){
          trace.kind='timeout';
          error(502,'等待扫码确认超时，请刷新二维码');
        }
        error(502,'授权结果未确认，请刷新二维码');
      }
    }finally{busy.delete(name)}
  }
  async function boundSources(signal){
    // A rebind can abort the upstream read while a ticket is being prepared.
    // Never apply an older snapshot, even if the transport ignored the abort.
    const generation=bindingGeneration;
    let values;
    try{values=await credentials(signal)}
    catch(e){
      if(generation!==bindingGeneration)error(409,'平台连接已变化，请重试');
      throw e;
    }
    if(generation!==bindingGeneration)error(409,'平台连接已变化，请重试');
    signal.throwIfAborted();
    const authorized=new Map();
    for(const p of providers){
      if(!values[p]?.trim()||busy.has(p))continue;
      const id=revision(p,values[p]);
      if(!revisions.get(p).expired)authorized.set(p,id);
    }
    return authorized;
  }
  // A caller may scope a short-lived result to the known grant without
  // exposing it or initiating an account-wide probe for a single song.
  function inspectionGrant(source){
    const grant=revisions.get(source);
    return busy.has(source)||grant?.expired?null:grant?.inspection??'';
  }
  return {handle,forget,boundSources,inspectionGrant,inspectionVersion:()=>version,isBusy:()=>busy.size>0||reads.size>0};
}
