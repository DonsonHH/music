'use strict';
const $=id=>document.getElementById(id);
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let state,busy=false,confirmation,pageProof,returnControl;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const inMotion=()=>!reduced.matches&&!document.body.classList.contains('keys')&&!document.hidden;
// A toolbar contributes one stop to the Tab order. Arrow keys explore the
// group, including temporarily busy controls, without running commands.
function toolbarStop(item){
  const group=item?.closest('[role=toolbar]');
  if(!group)return;
  for(const button of group.querySelectorAll('button'))button.tabIndex=button===item?0:-1;
}
document.addEventListener('focusin',e=>toolbarStop(e.target.closest('button')));
document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
  const group=e.target.closest('[role=toolbar]');
  if(!group)return;
  const buttons=[...group.querySelectorAll('button')],n=buttons.length;
  const at=buttons.indexOf(e.target);
  if(at<0)return;
  e.preventDefault();
  buttons[e.key==='Home'?0:e.key==='End'?n-1:(at+(e.key==='ArrowRight'?1:-1)+n)%n].focus();
});
document.addEventListener('click',e=>{
  if(e.target.closest('button[aria-disabled=true]')){e.preventDefault();e.stopImmediatePropagation()}
},true);
const stages={browser:'浏览器',resolver:'音源服务',site:'网站',media:'取流'};
const sources={qq:'QQ 音乐',netease:'网易云音乐',kugou:'酷狗',kuwo:'酷我',migu:'咪咕',soda:'汽水',bilibili:'哔哩哔哩',all:'',spotify:'Spotify',
  apple:'Apple Music',jamendo:'Jamendo',joox:'JOOX',qianqian:'千千音乐',fivesing:'5sing'};
const actions={mine:'我的歌单',detail:'歌单详情',chart:'榜单详情',charts:'排行榜',recommend:'推荐',category:'分类歌单',categories:'歌单分类',audio:'播放',quality:'本曲音质',lyrics:'歌词',search:'搜索',link:'识别链接',match:'匹配',playback:'播放检测',bindings:'已连接平台',status:'检查授权',platform:'平台连接',download:'下载',qrStart:'申请二维码',qrPoll:'等待扫码确认'};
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
function restoreControl(button){
  if(button?.dataset.action&&!button.isConnected){
    const {id,action}=button.dataset;
    button=[...$('rows').querySelectorAll('[data-action]')].find(el=>el.dataset.id===id&&el.dataset.action===action);
  }
  (button?.isConnected?button:$('search')).focus({preventScroll:true});
}
function draw(){
  $('desk').hidden=!state;
  if(!state)return;
  drawEvents();
  $('open').checked=state.policy.registrationOpen;
  $('allow').checked=state.policy.downloadsEnabled;
  $('count').textContent=state.users.length;
  drawUsers();
}
function drawUsers(){
  const focused=document.activeElement;
  const q=$('search').value.trim().toLowerCase();
  const users=state.users.filter(u=>(u.name+'\n'+u.email).toLowerCase().includes(q));
  $('empty').hidden=!!users.length;
  $('rows').innerHTML=users.map(user=>{
    const owner=user.role==='owner';
    return `<tr><td><div class="who"><i>${esc([...user.name][0])}</i><div><strong>${esc(user.name)}</strong>${owner?'<em>站主</em>':''}<small>${esc(user.email||'尚未绑定邮箱')}</small></div></div></td>
      <td><span class="tag${user.disabled?' off':''}">${user.disabled?'已停用':'正常'}</span></td><td>${time(user.lastLoginAt)}</td><td>${user.sessions}</td>
      <td><div class="actions group" role="toolbar" aria-label="${esc(user.name)}的管理操作" data-glass="hybrid">
      <button type="button" data-action="revoke" data-id="${esc(user.id)}">退出所有设备</button>
      ${owner?'':`<button type="button" tabindex="-1" data-action="disable" data-id="${esc(user.id)}">${user.disabled?'启用':'停用'}</button>`}</div></td></tr>`;
  }).join('');
  if(focused?.dataset.action)restoreControl(focused);
}
async function submit(data){
  if(busy)return;
  busy=true;
  cancelSwitchDrag?.();
  const modal=$('modal').open,notice=$(modal?'error':'notice');
  notice.hidden=true;$('connection').textContent=data.action==='overview'?'连接中…':'正在保存…';
  $('connection').dataset.state='pending';
  const reading=data.action==='overview';
  let followUp=false,committed=false;
  $('desk').inert=!reading;
  const submitted=modal?[...$('fields').querySelectorAll('input')]:[];
  for(const input of submitted)input.readOnly=true;
  for(const el of document.querySelectorAll('button,.switches input')){
    if(reading&&(el.closest('[role=toolbar]')||el===document.activeElement&&el.id==='refreshEvents')){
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
    state=result;draw();
    committed=modal;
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
    for(const input of submitted)input.readOnly=false;
    for(const el of document.querySelectorAll('button,.switches input')){
      el.disabled=false;el.removeAttribute('aria-disabled');el.removeAttribute('aria-busy');
    }
    if(committed)dismiss();
    else if(modal)$('fields').querySelector('input')?.focus();
    if(followUp&&$('diagnostics')?.open)submit({action:'overview'});
  }
}
function prepareField(input,label){
  const shell=input.closest('.entry');
  const clear=document.createElement('button');
  clear.type='button';clear.className='clear';clear.dataset.glass='hybrid';clear.setAttribute('aria-label','清空'+label);
  clear.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg>';
  shell.append(clear);
  function update(){
    clear.inert=!input.value;clear.tabIndex=input.value?0:-1;
    clear.setAttribute('aria-hidden',String(!input.value));
    if(input.hasAttribute('aria-invalid')){
      input.removeAttribute('aria-invalid');input.removeAttribute('aria-describedby');
      $(input.id+'-issue').hidden=true;
    }
  }
  input.addEventListener('input',update);update();
  clear.onclick=()=>{
    input.value='';input.dispatchEvent(new Event('input',{bubbles:true}));
    input.focus({preventScroll:true});
  };
}
prepareField($('search'),'账号搜索');
prepareField($('filterEvents'),'记录搜索');
function ask(title,body,action,confirm='确认',trigger=document.activeElement){
  if(busy||$('modal').open)return;
  confirmation=action;returnControl=trigger;
  $('prompt').textContent=title;$('fields').innerHTML=body;$('confirm').textContent=confirm;$('error').hidden=true;
  const modal=$('modal'),description=$('fields').querySelector('p');
  modal.setAttribute('role',description?'alertdialog':'dialog');
  if(description){description.id='question';modal.setAttribute('aria-describedby','question')}
  else modal.removeAttribute('aria-describedby');
  for(const input of $('fields').querySelectorAll('input'))prepareField(input,input.labels[0].textContent);
  modal.showModal();($('fields').querySelector('input')||$('cancel')).focus();
}
let finishing=false;
function dismiss(){
  const modal=$('modal');
  if(!modal.open||finishing||busy)return;
  finishing=true;
  function close(){
    modal.close();delete modal.dataset.exiting;
    $('fields').replaceChildren();confirmation=null;finishing=false;
    restoreControl(returnControl);returnControl=null;
  }
  if(!inMotion()){close();return}
  modal.dataset.exiting='';
  const animations=modal.getAnimations().filter(a=>a.transitionProperty==='opacity');
  if(!animations.length){close();return}
  Promise.allSettled(animations.map(a=>a.finished)).then(close);
}
$('form').onsubmit=e=>{
  e.preventDefault();
  if(!confirmation||finishing||busy)return;
  const values=Object.fromEntries(new FormData(e.target));
  submit({...confirmation,...values});
};
$('modal').oncancel=e=>{e.preventDefault();dismiss()};
let outside=false;
function backdrop(event){
  if(event.target!==$('modal'))return false;
  const r=event.target.getBoundingClientRect();
  return event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom;
}
$('modal').onpointerdown=e=>{outside=backdrop(e)};
$('modal').onclick=e=>{
  if(outside&&backdrop(e)&&confirmation?.action==='create'&&
    ![...$('fields').querySelectorAll('input')].some(input=>input.value))dismiss();
  outside=false;
};
$('cancel').onclick=()=>dismiss();
$('refresh').onclick=()=>submit({action:'overview'});
const logPanel=$('diagnostics'),toggle=logPanel.querySelector('summary');
logPanel.ontoggle=()=>{if(logPanel.open)submit({action:'overview'})};
logPanel.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||!logPanel.open||e.isComposing)return;
  e.preventDefault();
  if(e.target===$('filterEvents')&&e.target.value){
    e.target.value='';e.target.dispatchEvent(new Event('input',{bubbles:true}));return;
  }
  logPanel.open=false;toggle.focus({preventScroll:true});
});
$('filterEvents').oninput=drawEvents;
$('refreshEvents').onclick=()=>submit({action:'overview'});
$('close').onclick=()=>submit({action:'close'});
$('search').oninput=drawUsers;
$('open').onchange=()=>{
  const value=$('open').checked;$('open').checked=state.policy.registrationOpen;
  ask(value?'开放注册？':'暂停注册？',value?'<p>所有访客都能用邮箱自行注册。目前不会验证邮箱归属。</p>':'<p>已注册用户仍可以登录。</p>',{action:'policy',registrationOpen:value},value?'开放注册':'暂停注册',$('open'));
};
$('allow').onchange=()=>{
  const value=$('allow').checked;$('allow').checked=state.policy.downloadsEnabled;
  ask(value?'允许下载？':'关闭下载？',value?'<p>登录用户可以下载自己的文件和已获授权的曲目。</p>':'<p>正在传输的下载也会停止，播放不受影响。</p>',{action:'policy',downloadsEnabled:value},value?'允许下载':'关闭下载',$('allow'));
};
function field(label,name,attributes){
  const id='new-'+name;
  return `<div class="field"><label for="${id}">${label}</label>
    <div class="entry" data-glass="hybrid" data-glass-passive><input id="${id}" name="${name}" ${attributes}></div>
    <small id="${id}-issue" class="issue" hidden></small></div>`;
}
$('form').addEventListener('invalid',e=>{
  e.preventDefault();
  const input=e.target,issue=$(input.id+'-issue');
  const name=input.labels[0].textContent;
  issue.textContent=input.validity.valueMissing?'请填写'+name:
    input.validity.tooShort?name+'至少需要 '+input.minLength+' 个字符':
    input.validity.tooLong?name+'最多可填 '+input.maxLength+' 个字符':'请检查'+name+'格式';
  issue.hidden=false;
  input.setAttribute('aria-invalid','true');input.setAttribute('aria-describedby',issue.id);
  $('fields').querySelector('[aria-invalid=true]')?.focus();
},true);
$('add').onclick=()=>ask('创建账号',
  field('邮箱','email','required type="email" autocomplete="off" maxlength="254"')+
  field('昵称','name','maxlength="32" placeholder="选填"')+
  field('初始密码','password','required type="password" autocomplete="new-password" minlength="10" maxlength="128" placeholder="至少 10 个字符"'),
  {action:'create'},'创建账号',$('add'));
$('rows').onclick=e=>{
  const b=e.target.closest('button');
  if(!b)return;
  const u=state.users.find(u=>u.id===b.dataset.id);
  if(!u)return;
  const name=esc(u.email||u.name);
  if(b.dataset.action==='revoke')ask('退出所有设备？',`<p>${name} 的所有网站会话将立即失效。</p>`,{action:'revoke',id:u.id},'退出所有设备',b);
  if(b.dataset.action==='disable')ask(u.disabled?'启用账号？':'停用账号？',`<p>${name} ${u.disabled?'将可以重新登录。':'将无法登录，原有歌单和收藏会保留。'}</p>`,{action:'disable',id:u.id,disabled:!u.disabled},u.disabled?'启用账号':'停用账号',b);
};
let cancelSwitchDrag;
for(const input of document.querySelectorAll('.switches input')){
  input.setAttribute('aria-haspopup','dialog');
  input.addEventListener('keydown',e=>{
    if(e.key==='Enter'){e.preventDefault();if(!e.repeat&&!input.disabled)input.click()}
  });
  let drag,suppress=false;
  input.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||input.disabled||busy)return;
    suppress=false;
    drag={id:e.pointerId,x:e.clientX,initial:input.checked,travel:input.offsetWidth-input.offsetHeight};
    input.setPointerCapture(e.pointerId);
    cancelSwitchDrag=()=>end({type:'pointercancel',pointerId:e.pointerId});
    input.classList.add('holding');
  });
  input.addEventListener('pointermove',e=>{
    if(e.pointerId!==drag?.id||input.disabled)return;
    const dx=e.clientX-drag.x;
    if(!drag.moved&&Math.abs(dx)<3)return;
    drag.moved=true;
    const pos=Math.max(0,Math.min(drag.travel,(drag.initial?drag.travel:0)+dx));
    drag.target=pos>=drag.travel/2;
    input.style.setProperty('--travel',(reduced.matches?Number(drag.target)*drag.travel:pos)+'px');
  });
  function end(e){
    if(!drag||e.pointerId!==drag.id)return;
    const {initial,target,moved}=drag;drag=null;cancelSwitchDrag=null;
    input.classList.remove('holding');input.style.removeProperty('--travel');
    suppress=!!moved||e.type!=='pointerup';
    if(e.type==='pointerup'&&moved&&target!==initial&&initial===input.checked&&!busy&&!input.disabled)input.click();
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])input.addEventListener(type,end);
  // Preserve native label, Space and assistive activation. A drag has already
  // resolved its end position and must not receive a second toggle on release.
  input.addEventListener('click',e=>{
    if(suppress&&e.detail>0){e.preventDefault();suppress=false}
  });
}
// Touching an unfamiliar icon should never sign the operator out or erase
// a field just because they held it long enough to see its label.
const hint=$('hint');
let over,held,blocked,hintTimer;
function hideHint(){
  clearTimeout(hintTimer);hint.hidden=true;over=null;
}
function queueHint(button,delay){
  hideHint();over=button;
  hintTimer=setTimeout(()=>{
    if(!button.isConnected||button.disabled||button.inert)return;
    const modal=button.closest('dialog');
    (modal||document.body).append(hint);
    hint.textContent=button.ariaLabel||button.getAttribute('aria-label');
    hint.hidden=false;
    const r=button.getBoundingClientRect(),h=hint.offsetHeight,w=hint.offsetWidth;
    const left=Math.max(8,Math.min(r.left+(r.width-w)/2,innerWidth-w-8));
    const top=r.top>h+12?r.top-h-8:r.bottom+8;
    hint.style.left=left+'px';hint.style.top=top+'px';
    if(held?.button===button)blocked=button;
  },delay);
}
const hinted=e=>e.target.closest('button[aria-label]:enabled:not([aria-disabled=true])');
document.addEventListener('pointerover',e=>{
  const button=hinted(e);
  if(button&&e.pointerType==='mouse'&&button!==over)queueHint(button,450);
});
document.addEventListener('focusin',e=>{
  const button=hinted(e);
  if(button&&document.body.classList.contains('keys'))queueHint(button,250);
});
document.addEventListener('pointerout',e=>{if(!held&&hinted(e)===over)hideHint()});
document.addEventListener('focusout',hideHint);
document.addEventListener('keydown',hideHint,true);
document.addEventListener('pointerdown',e=>{
  hideHint();blocked=null;held=null;
  const button=hinted(e);
  if(!button||e.pointerType!=='touch'||!e.isPrimary)return;
  held={button,x:e.clientX,y:e.clientY,id:e.pointerId};queueHint(button,490);
},true);
document.addEventListener('pointermove',e=>{
  if(held?.id===e.pointerId&&Math.hypot(e.clientX-held.x,e.clientY-held.y)>9)hideHint();
},{passive:true});
for(const t of ['pointerup','pointercancel'])document.addEventListener(t,e=>{
  if(held?.id===e.pointerId){held=null;hideHint()}
},true);
document.addEventListener('click',e=>{
  if(blocked&&blocked===hinted(e)&&e.detail>0){e.preventDefault();e.stopImmediatePropagation()}
  blocked=null;hideHint();
},true);
window.addEventListener('blur',hideHint);
window.addEventListener('resize',hideHint);
document.addEventListener('scroll',hideHint,true);
// Independent CSS fallback for the isolated desk. Once the shared renderer
// owns a surface, do not add a second transform or another reflection.
const respond=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
let pull,lit,lightFrame,point;
function clearLight(){
  cancelAnimationFrame(lightFrame);lightFrame=0;
  if(!lit)return;
  lit.style.removeProperty('--light-x');lit.style.removeProperty('--light-y');lit=null;
}
function light(){
  lightFrame=0;
  if(!lit?.isConnected||lit.hasAttribute('data-glass-mounted')||!respond.matches)return clearLight();
  const r=lit.getBoundingClientRect();
  lit.style.setProperty('--light-x',Math.round(point.x-r.left)+'px');
  lit.style.setProperty('--light-y',Math.round(point.y-r.top)+'px');
}
function releasePull(e){
  if(!pull||e?.pointerId!==undefined&&e.pointerId!==pull.id)return;
  pull.surface.classList.remove('pulling');
  pull.surface.style.removeProperty('--pull');
  pull=null;
}
function resetPointer(){releasePull();clearLight()}
document.addEventListener('keydown',()=>{resetPointer();document.body.classList.add('keys')},true);
document.addEventListener('pointerdown',e=>{
  document.body.classList.remove('keys');
  if(!e.isPrimary||e.button!==0||!inMotion())return;
  const button=e.target.closest('button:enabled:not([aria-disabled=true])');
  if(!button)return;
  const surface=button.closest('[data-glass]');
  if(!surface||surface.hasAttribute('data-glass-mounted'))return;
  pull={surface,id:e.pointerId,rect:surface.getBoundingClientRect(),x:e.clientX,y:e.clientY};
  surface.classList.add('pulling');
},true);
document.addEventListener('pointermove',event=>{
  if(!event.isPrimary)return;
  const {clientX:x,clientY:y}=event;
  if(pull?.id===event.pointerId){
    const {surface,rect}=pull;
    if(!surface.isConnected||surface.hasAttribute('data-glass-mounted')||!inMotion())return releasePull();
    const dx=rect.width<=72?x-pull.x:x-Math.max(rect.left,Math.min(x,rect.right));
    const dy=rect.width<=72?y-pull.y:y-Math.max(rect.top,Math.min(y,rect.bottom));
    const d=Math.hypot(dx,dy),factor=d?10*Math.tanh(d/42)/d:0;
    const stretch=Math.min(1,d/64)*.055;
    const alongX=Math.abs(dx)>Math.abs(dy);
    surface.style.setProperty('--pull','translate('+dx*factor+'px,'+dy*factor+'px) scale('+
      ((alongX?1:-1)*stretch+1.055)+','+((alongX?-1:1)*stretch+1.055)+')');
  }
  if(!respond.matches||event.pointerType==='touch')return;
  const surface=event.target.closest('[data-glass]');
  if(surface!==lit)clearLight();
  if(!surface||surface.hasAttribute('data-glass-mounted'))return;
  lit=surface;point={x,y};
  if(!lightFrame)lightFrame=requestAnimationFrame(light);
},{passive:true});
for(const type of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,releasePull,true);
document.addEventListener('pointerleave',clearLight);
window.addEventListener('blur',()=>{resetPointer();cancelSwitchDrag?.()});
respond.addEventListener('change',resetPointer);
reduced.addEventListener('change',resetPointer);
submit({action:'overview'});
