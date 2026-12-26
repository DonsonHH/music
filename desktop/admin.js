'use strict';
const $=id=>document.getElementById(id);
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let state,busy=false,confirmation,pageProof;
const stages={browser:'浏览器',resolver:'音源服务',site:'网站',media:'取流'};
const sources={qq:'QQ 音乐',netease:'网易云音乐',kugou:'酷狗',kuwo:'酷我',migu:'咪咕',soda:'汽水',bilibili:'哔哩哔哩',all:'',spotify:'Spotify',
  apple:'Apple Music',jamendo:'Jamendo',joox:'JOOX',qianqian:'千千音乐',fivesing:'5sing'};
const actions={mine:'我的歌单',detail:'歌单详情',chart:'榜单详情',charts:'排行榜',recommend:'推荐',category:'分类歌单',categories:'歌单分类',audio:'播放',lyrics:'歌词',search:'搜索',link:'识别链接',match:'匹配',playback:'播放检测',bindings:'已连接平台',status:'检查授权',platform:'平台连接',download:'下载',qrStart:'申请二维码',qrPoll:'等待扫码确认'};
const reasons={limited:'平台限流',timeout:'上游超时',upstream:'平台暂不可用',resolve:'未能取流',missing:'测试曲不可用',denied:'平台拒绝播放',slow:'原音源较慢'};
const outcomes={unconfirmed:'测试曲未能播放',preview:'仅试听',unavailable:'暂不可用',expired:'授权失效',rejected:'拒绝访问',response:'请求失败',partial:'部分来源异常',network:'连接中断',gateway:'网关异常',invalid:'响应格式异常',interrupted:'接收中断',offline:'设备离线',challenge:'需要验证访问',render:'页面处理失败',fallback:'自动换源',slow:'响应较慢',timeout:'超时',unknown:'检查未完成',cancelled:'请求取消',range:'分段异常',recovered:'重试成功',lists:'已读取',checked:'测试曲可播'};
Object.assign(outcomes,{busy:'上次操作处理中',cooldown:'短时间内重复请求',stale:'条目已更新'});
function drawEvents(){
  if(!$('diagnostics').open)return;
  const query=$('filterEvents').value.trim().toLowerCase();
  const list=state.diagnostics||[];
  const rows=[];
  for(const row of list){
    const ok=row.recovered||['checked','recovered','lists'].includes(row.kind);
    const platform=(row.failedSources||[row.source]).map(k=>sources[k]??k).join('、');
    const when=new Date(row.time).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
    const action=[platform,actions[row.op]].filter(Boolean).join(' · ');
    const status=row.upstream||row.status>=400&&row.status;
    const label=[outcomes[row.kind],reasons[row.reason],row.actual&&(sources[row.actual]||row.actual),status,row.recovered&&'重试成功',row.cached&&'缓存',row.shared&&'共用检查'].filter(Boolean).join(' · ');
    const cells=[when,stages[row.stage],action,label,row.ms+' ms',row.ref];
    if(query&&!cells.join(' ').toLowerCase().includes(query))continue;
    rows.push('<tr>'+cells.map((value,i)=>'<td'+(i===3&&!ok?' class="eventIssue"':'')+'>'+esc(value)+'</td>').join('')+'</tr>');
  }
  $('events').innerHTML=rows.join('');
  $('noEvents').hidden=!!rows.length;
  $('eventCount').textContent=state.diagnostics?'近 7 天 · '+rows.length+' / '+list.length+' 条':'等待服务返回记录';
}
const time=value=>value?new Date(value).toLocaleString('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}):'尚未登录';
function draw(){
  $('desk').hidden=!state;
  if(!state)return;
  drawEvents();
  $('open').checked=state.policy.registrationOpen;
  $('allow').checked=state.policy.downloadsEnabled;
  $('count').textContent=state.users.length;
  const q=$('search').value.trim().toLowerCase();
  const users=state.users.filter(u=>(u.name+'\n'+u.email).toLowerCase().includes(q));
  $('empty').hidden=!!users.length;
  $('rows').innerHTML=users.map(user=>{
    const owner=user.role==='owner';
    return `<tr><td><div class="who"><i>${esc([...user.name][0])}</i><div><strong>${esc(user.name)}</strong>${owner?'<em>站主</em>':''}<small>${esc(user.email||'尚未绑定邮箱')}</small></div></div></td>
      <td><span class="tag${user.disabled?' off':''}">${user.disabled?'已停用':'正常'}</span></td><td>${time(user.lastLoginAt)}</td><td>${user.sessions}</td>
      <td><div class="actions"><button data-action="revoke" data-id="${esc(user.id)}">退出所有设备</button>
      ${owner?'':`<button data-action="disable" data-id="${esc(user.id)}">${user.disabled?'启用':'停用'}</button>`}</div></td></tr>`;
  }).join('');
}
async function submit(data){
  if(busy)return;
  busy=true;
  const modal=$('modal').open,notice=$(modal?'error':'notice');
  notice.hidden=true;$('connection').textContent=data.action==='overview'?'连接中…':'正在保存…';
  $('connection').dataset.state='pending';
  const reading=data.action==='overview';
  let followUp=false;
  $('desk').inert=!reading;
  for(const el of document.querySelectorAll('button,.switches input')){
    if(reading&&el===document.activeElement&&el.matches('#refresh,#refreshEvents')){
      el.setAttribute('aria-disabled','true');el.setAttribute('aria-busy','true');
    }else el.disabled=true;
  }
  try{
    if(!pageProof){
      const init=await fetch('proof',{headers:{'X-Donson':'1'}});
      pageProof=(await init.json()).proof;
      if(!pageProof)throw Error('请从桌面重新打开管理中心');
    }
    if(data.action==='overview'&&$('diagnostics').open)data={...data,diagnostics:true};
    const res=await fetch('manage',{method:'POST',headers:{'Content-Type':'application/json','X-Donson':'1','X-Page-Proof':pageProof},body:JSON.stringify(data)});
    const result=await res.json();
    if(!res.ok||!result.ok)throw Error(result.error||'操作未确认，请刷新后检查');
    if(data.action==='close'){
      state=null;draw();document.body.innerHTML='<main><h1>管理中心已退出</h1><p>可以关闭这个标签页。</p></main>';return;
    }
    if(data.action!=='overview'&&state?.diagnostics)result.diagnostics=state.diagnostics;
    // The panel may have opened after this overview had already left.
    // Never replay a mutation or loop if a diagnostic response fails.
    followUp=reading&&!data.diagnostics&&$('diagnostics').open;
    state=result;draw();$('modal').close();$('fields').replaceChildren();
    $('connection').textContent=data.action==='overview'?'已连接':'已更新';
    $('connection').dataset.state='ready';
    $('notice').hidden=true;
  }catch(e){
    notice.textContent=e instanceof TypeError?'管理通道已关闭，请从桌面重新打开。':e.message;
    notice.hidden=false;
    $('connection').textContent='未确认';$('connection').dataset.state='unconfirmed';draw();
  }finally{
    busy=false;
    if($('desk'))$('desk').inert=false;
    for(const el of document.querySelectorAll('button,.switches input')){
      el.disabled=false;el.removeAttribute('aria-disabled');el.removeAttribute('aria-busy');
    }
    if(followUp&&$('diagnostics')?.open)submit({action:'overview'});
  }
}
function ask(title,body,action,confirm='确认'){
  if(busy)return;
  confirmation=action;
  $('prompt').textContent=title;$('fields').innerHTML=body;$('confirm').textContent=confirm;$('error').hidden=true;
  $('modal').showModal();
}
$('form').onsubmit=e=>{
  e.preventDefault();
  const values=Object.fromEntries(new FormData(e.target));
  submit({...confirmation,...values});
};
$('modal').oncancel=e=>{if(busy)e.preventDefault()};
$('modal').onclose=()=>{if(!$('modal').open){$('fields').replaceChildren();confirmation=null}};
$('cancel').onclick=()=>$('modal').close();
$('refresh').onclick=()=>submit({action:'overview'});
$('diagnostics').ontoggle=()=>{if($('diagnostics')?.open)submit({action:'overview'})};
$('filterEvents').oninput=drawEvents;
$('refreshEvents').onclick=()=>submit({action:'overview'});
$('close').onclick=()=>submit({action:'close'});
$('search').oninput=draw;
$('open').onchange=()=>{
  const value=$('open').checked;draw();
  ask(value?'开放注册？':'暂停注册？',value?'<p>所有访客都能用邮箱自行注册。目前不会验证邮箱归属。</p>':'<p>已注册用户仍可以登录。</p>',{action:'policy',registrationOpen:value},value?'开放注册':'暂停注册');
};
$('allow').onchange=()=>{
  const value=$('allow').checked;draw();
  ask(value?'允许下载？':'关闭下载？',value?'<p>登录用户可以下载自己的文件和已获授权的曲目。</p>':'<p>正在传输的下载也会停止，播放不受影响。</p>',{action:'policy',downloadsEnabled:value},value?'允许下载':'关闭下载');
};
$('add').onclick=()=>ask('创建账号',`<label>邮箱<input name="email" type="email" required autocomplete="off" maxlength="254"></label>
  <label>昵称<input name="name" required maxlength="32"></label>
  <label>初始密码<input name="password" type="password" autocomplete="new-password" required minlength="10" maxlength="128" placeholder="至少 10 个字符"></label>`,{action:'create'},'创建账号');
$('rows').onclick=e=>{
  const b=e.target.closest('button');
  if(!b)return;
  const u=state.users.find(u=>u.id===b.dataset.id);
  if(!u)return;
  const name=esc(u.email||u.name);
  if(b.dataset.action==='revoke')ask('退出所有设备？',`<p>${name} 的所有网站会话将立即失效。</p>`,{action:'revoke',id:u.id},'退出所有设备');
  if(b.dataset.action==='disable')ask(u.disabled?'启用账号？':'停用账号？',`<p>${name} ${u.disabled?'将可以重新登录。':'将无法登录，原有歌单和收藏会保留。'}</p>`,{action:'disable',id:u.id,disabled:!u.disabled});
};
document.addEventListener('keydown',()=>document.body.classList.add('keys'),true);
document.addEventListener('pointerdown',()=>document.body.classList.remove('keys'),true);
const respond=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
for(const label of document.querySelectorAll('.switches label')){
  label.addEventListener('pointermove',event=>{
    if(!respond.matches)return;
    const r=label.getBoundingClientRect();
    label.style.setProperty('--light-x',Math.round(event.clientX-r.left)+'px');
    label.style.setProperty('--light-y',Math.round(event.clientY-r.top)+'px');
  },{passive:true});
  label.onpointerleave=()=>{label.style.removeProperty('--light-x');label.style.removeProperty('--light-y')};
}
submit({action:'overview'});
