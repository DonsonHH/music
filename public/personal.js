let pendingBatch=null,downloading=false;
function canDownload(){return owner&&policy.downloadsEnabled}
function registerLink(){return '<button class="switchAuth link" data-do="register">创建账号</button>'}
function accountMenu(trigger,last=false){
  if(owner){
    const profile=trigger?.closest('#account')?trigger:$('account').querySelector('.profile');
    if(profile)openPlayerMenu(profile,'账号菜单',[
      option('tab:profile','我的账号','user')+option('tab:accounts','音乐平台','radio')+option('upload','本地补录','upload'),
      option('logout','退出登录','lock')
    ],last);
    return;
  }
  popup('登录 Donson Music',`<form id="login">
    <label>邮箱或用户名<input required autofocus type="text" name="username" maxlength="254" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="输入登录邮箱或用户名"></label>
    <label>密码<input required type="password" name="password" autocomplete="current-password" placeholder="输入密码"></label>
    <button class="pill primary">登录</button></form>${policy.registrationOpen?registerLink():''}`);
}
const emailField=()=>`<label>邮箱<input name="email" required type="email" maxlength="254" autocomplete="email" placeholder="name@example.com" autocapitalize="none"></label>`;
const passwordField=(key,caption)=>`<label>${caption}<input name="${key}" required type="password" ${key==='currentPassword'?'autocomplete="current-password"':'autocomplete="new-password" minlength="10" maxlength="128" placeholder="至少 10 个字符"'}></label>`;
function register(){
  if(!owner&&policy.registrationOpen)popup('创建账号',`<form id="register">
    ${emailField()}<label>昵称（可选）<input name="name" autofocus maxlength="32" autocomplete="nickname"></label>
    ${passwordField('password','密码')}<small>邮箱暂不验证，暂不支持邮件找回密码。</small>
    <button class="pill primary">创建并登录</button></form><button class="switchAuth link" data-do="account">已有账号，去登录</button>`);
}
function profileSettings(){
  if(!owner)return '';
  return `<section class="prefBox identityRows">
    <button class="prefRow" data-do="change:profile"><span>昵称</span><span>${esc(viewer.name)} ${icon('right',16)}</span></button>
    <button class="prefRow" data-do="change:bindEmail"><span>登录邮箱</span><span>${esc(viewer.email||'绑定邮箱')} ${icon('right',16)}</span></button>
    <button class="prefRow" data-do="change:changePassword"><span>修改密码</span>${icon('right',16)}</button></section>
    <p class="prefHint">邮箱暂不验证，不能用于找回密码。改密或换绑后需要重新登录。</p>
    <section class="prefBox identityRows"><button class="prefRow" data-do="logout">退出登录</button>
    <button class="prefRow danger" data-do="change:signOutAll">退出所有设备</button></section>`;
}
function editProfile(action){
  if(!owner)return;
  const fields={
    profile:['修改昵称',`<label>昵称<input name="name" value="${esc(viewer.name)}" required autofocus maxlength="32" autocomplete="nickname"></label>`],
    bindEmail:[viewer.email?'换绑邮箱':'绑定邮箱',emailField()+passwordField('currentPassword','当前密码')],
    changePassword:['修改密码',passwordField('currentPassword','当前密码')+passwordField('newPassword','新密码')],
    signOutAll:['退出所有设备','<p>这台设备也需要重新登录。</p>']
  };
  if(!Object.hasOwn(fields,action))return;
  const [heading,content]=fields[action];
  popup(heading,`<form id="editAccount" data-action="${action}">${content}<button class="pill primary">${action==='signOutAll'?'确认退出':'保存'}</button></form>`);
}
function manualAuth(source){
  if(!owner||!Object.hasOwn(platformNames,source))return;
  const spotify=source==='spotify';
  const fields=spotify?`<label>Access Token<input name="accessToken" type="password" maxlength="4096" autocomplete="off"></label>
    <small>可单独填写 Access Token，或用下方 Client ID 搭配 Refresh Token 或 Client Secret。</small>
    <label>Client ID<input name="clientId" maxlength="256" autocomplete="off"></label>
    <label>Refresh Token（个人歌单）<input name="refreshToken" type="password" maxlength="4096" autocomplete="off"></label>
    <label>Client Secret（PKCE 无需填写）<input name="clientSecret" type="password" maxlength="512" autocomplete="off"></label>
    <label>地区（可选）<input name="market" maxlength="2" placeholder="US" autocapitalize="characters"></label>`:
    `<label>个人 Cookie<input required type="password" name="authorization" maxlength="12000" autocomplete="off"></label>`;
  popup('连接'+platformNames[source],`<form id="grantSource" data-source="${source}" autocomplete="off">
    ${fields}<small>${spotify?'公开搜索无需配置。个人歌单需要 OAuth 用户授权。':'仅填写本人的授权。'}授权保存在本站的个人音源中，可随时断开。</small>
    <button class="pill primary">保存授权</button></form>`);
}
function bindingChanged(){
  cancelAccountCheck();
  clearQQCheck();
  coverRevision++;
  const onlineLyrics=displayedLyric||lyricChoices.size||lyricAbort;
  resetSources();coverQueue.reset();discoveryReset();tintPlayer(null);
  if(current?.id.startsWith('s-')){
    stopMedia();
    if(!$('stage').hidden)stage(false,false,true);
    player();
  }else if(current&&(onlineLyrics||current.source==='local')){
    clearLyrics();
    if(current.source==='local'){
      sleeve.replaceChildren();wash.getContext('2d')?.clearRect(0,0,wash.width,wash.height);
      player();
    }
    if(isShown(stageUI)||prefs.dockLyrics)loadLyrics();
  }
  if(view!=='settings')render();
}
async function submitPersonal(form,data){
  if(form.id==='register'||form.id==='login'){
    const target=afterLogin;
    const result=form.id==='register'?await request('account?initial=1',{action:'register',...data}):
      await request('login?initial=1',data);
    form.reset();modal.close();save('accountChange',Date.now());
    if(result.libraryPending)return libraryUnavailable(true);
    await glassControls.enter(()=>refresh(result.library));
    if(owner&&['accounts','profile'].includes(target))showPreferences(target);
    if(owner&&!leaving)toast(form.id==='register'?'账号已创建':'已登录',true);
    return;
  }
  if(form.id==='editAccount'){
    const result=await request('account',{action:form.dataset.action,...data});
    form.reset();modal.close();
    if(result.relogin){save('logout',Date.now());clearSession();return}
    viewer=result.user;shell();render();toast('昵称已更新');return;
  }
  if(form.id==='grantSource'){
    const source=form.dataset.source;
    await request('platform',{action:'authorize',source,...data});
    form.reset();modal.close();bindingChanged();save('platformChange',Date.now());
    await refreshAccounts(false);toast('已保存授权');return;
  }
  if(form.id==='importList'){
    const ids=pendingBatch?.ids;
    if(!ids?.length)throw Error('请重新选择歌曲');
    const result=await request('batch',{action:'import',ids,list:data.list,name:data.name});
    pendingBatch=null;modal.close();await refresh();go(result.list);toast('已导入 '+result.count+' 首');
  }
}
async function musicBatch(action,selected,title='我的歌单'){
  if(!owner||leaving)return;
  const ids=[...new Set(selected)].filter(id=>db.has(id));
  if(!ids.length||ids.length>3000)throw Error('请选择 1–3000 首曲目');
  if(action==='play'){closePanels();return play(ids[0],ids)}
  if(action==='queue'){
    queue=[...new Set([...queue,...ids])];
    if(!current){current=get(ids[0]);player()}
    if(!$('queue').hidden)renderQueue();
    return toast('播放队列共 '+queue.length+' 首');
  }
  if(action==='like'){
    const result=await request('batch',{action,ids});
    await refresh();toast('已喜欢 '+result.count+' 首');return;
  }
  if(action==='import'){
    pendingBatch={ids};
    popup('导入 '+ids.length+' 首',`<form id="importList">
      <div class="destination"><span>导入到</span><input type="hidden" name="list" value="">
        ${glassChoice('导入到',[['','新建歌单'],...lists.map(l=>[l.id,l.name])],'','id="destination"')}</div>
      <label id="importName">歌单名<input required maxlength="48" name="name" value="${esc([...title].slice(0,48).join(''))}"></label>
      <button class="pill primary">导入歌单</button></form>`);
    $('destination').onchange=e=>{
      $('importList').elements.list.value=e.target.value;
      $('importName').hidden=!!e.target.value;
      $('importName').querySelector('input').required=!e.target.value;
    };
    return;
  }
  if(action==='download'){
    if(!canDownload())throw Error('管理员已关闭下载');
    if(ids.length>40){
      pendingBatch={ids,title};
      popup('分批下载','<p id="downloadNote" role="status" hidden></p>'+Array.from({length:Math.ceil(ids.length/40)},(_,i)=>
        option('downloadPart:'+i,'第 '+(i*40+1)+'–'+Math.min(ids.length,(i+1)*40)+' 首','download')).join(''));
      return;
    }
    closePanels();return startDownload(ids,title);
  }
}
function downloadNotice(text){
  const note=modal.open&&$('downloadNote');
  if(!note)return toast(text);
  note.hidden=false;note.textContent=text;
}
async function startDownload(ids,name){
  if(downloading)return downloadNotice('请等待当前下载完成');
  downloading=true;
  try{
    downloadNotice('正在准备下载…');
    const track=get(ids[0]);
    const params=new URLSearchParams({quality:ids.length===1&&current?.id===track.id?qualityFor():prefs.quality});
    const job=await request('download?'+params,{ids,name});
    if(leaving)return;
    const a=document.createElement('a');
    a.download='';a.href='/api/download/'+job.key;
    document.body.append(a);a.click();a.remove();
    if(job.skipped)downloadNotice('已跳过 '+job.skipped+' 首未授权或试听曲目');
    const timeout=Date.now()+16*60*1000;
    while(owner&&!leaving&&Date.now()<timeout){
      await new Promise(resolve=>setTimeout(resolve,1500));
      const result=await request('download-status/'+job.key);
      if(result.phase==='failed')throw Error('未取得完整文件，请检查平台授权或稍后重试');
      if(result.phase==='sent'){
        downloadNotice('已发送 '+result.completed+' 首到浏览器'+(result.skipped?'，跳过 '+result.skipped+' 首':''));
        return;
      }
    }
    if(!leaving)downloadNotice('下载状态已过期，请检查浏览器中的下载记录');
  }catch(error){
    if(!leaving)downloadNotice(error.message);
  }finally{downloading=false}
}
