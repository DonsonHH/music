'use strict';
const $=id=>document.getElementById(id);
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let state,busy=false,confirmation,pageProof;
const time=value=>value?new Date(value).toLocaleString('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}):'尚未登录';
function draw(){
  $('desk').hidden=!state;
  if(!state)return;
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
  $('desk').inert=true;
  for(const el of document.querySelectorAll('button'))el.disabled=true;
  try{
    if(!pageProof){
      const init=await fetch('proof',{headers:{'X-Donson':'1'}});
      pageProof=(await init.json()).proof;
      if(!pageProof)throw Error('请从桌面重新打开管理中心');
    }
    const res=await fetch('manage',{method:'POST',headers:{'Content-Type':'application/json','X-Donson':'1','X-Page-Proof':pageProof},body:JSON.stringify(data)});
    const result=await res.json();
    if(!res.ok||!result.ok)throw Error(result.error||'操作未确认，请刷新后检查');
    if(data.action==='close'){
      state=null;draw();document.body.innerHTML='<main><h1>管理中心已退出</h1><p>可以关闭这个标签页。</p></main>';return;
    }
    state=result;draw();$('modal').close();$('fields').replaceChildren();
    $('connection').textContent=data.action==='overview'?'已连接':'已更新';
    $('notice').hidden=true;
  }catch(e){
    notice.textContent=e instanceof TypeError?'管理通道已关闭，请从桌面重新打开。':e.message;
    notice.hidden=false;
    $('connection').textContent='未确认';draw();
  }finally{
    busy=false;
    if($('desk'))$('desk').inert=false;
    for(const el of document.querySelectorAll('button'))el.disabled=false;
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
$('modal').onclose=()=>{$('fields').replaceChildren();confirmation=null};
$('cancel').onclick=()=>$('modal').close();
$('refresh').onclick=()=>submit({action:'overview'});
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
submit({action:'overview'});
