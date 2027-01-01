import {icon} from './icons.js';
const $=id=>document.getElementById(id),modal=$('modal');
let audio=$('audio');
const audioHooks=['onwaiting','onstalled','onprogress','onsuspend','onseeking','onseeked','onloadedmetadata','onloadeddata','ontimeupdate','ondurationchange','onpause','onplay','onplaying','onended','onerror'];
const fmt=n=>Math.floor((n||0)/60)+':'+String(Math.floor((n||0)%60)).padStart(2,'0');
const artworkURL=path=>artworkURLs[path]||path;
let coverRevision=0;
function picture(t,cls=''){
  const big=cls==='large'||cls==='sleeve';
  const images=sourceImages(t);
  // Keep the dock's actual artwork, including an allowed secondary cover.
  // Never borrow an image from another track or an earlier profile.
  if(owner&&cls==='sleeve'&&images[0].startsWith('/api/cover/')){
    const shown=$('now').querySelector('.mini img')?.dataset.coverUrl;
    const key=images.includes(shown)&&coverQueue.reusable(shown)?shown:images.find(coverQueue.reusable);
    if(key){
      images.splice(images.indexOf(key),1);images.unshift(key);
      cls='large';
    }
  }
  const [cover,...other]=images;
  let url=big?cover:cover.replace('/art/','/compact/');
  // Firefox can reuse a decoded, same-document image even with no-store.
  // Direct sleeve artwork must change identity when platform access changes.
  if(owner&&cls==='sleeve'&&url.startsWith('/api/cover/'))
    url+='?'+new URLSearchParams({profile:viewer.id,revision:coverRevision});
  const alternate=other.length?' data-cover-alternates="'+esc(other.slice(0,3).join(' '))+'"':'';
  if(cls!=='sleeve'&&/^\/api\/(?:explore-)?cover\//.test(url))
    return `<img class="${cls}" alt="" data-cover-url="${esc(url)}"${alternate} decoding="async">`;
  if(!owner&&!big&&typeof guestTile==='function'){
    const tile=guestTile(url,cls);if(tile)return tile;
  }
  const hires=!big&&url.startsWith('/compact/')?artworkURLs[url.replace('/compact/','/dense/')]:null;
  return `<img class="${cls==='sleeve'?'large':cls}" alt="" src="${esc(artworkURL(url))}"${alternate}${hires?' srcset="'+esc(hires)+' 2x"':''} decoding="async">`;
}
const menuAttributes='aria-haspopup="menu" aria-controls="playerMenu" aria-expanded="false"';
const btn=(act,label,name,size=20,cls='',filled=false)=>`<button class="ic ${cls}" data-do="${act}" title="${esc(label)}" aria-label="${esc(label)}"${act.startsWith('more:')?' '+menuAttributes:''}>${icon(name,size,filled)}</button>`;
const pill=(act,label,name,cls='')=>['hero','all','fillList','downloadVisible','clearHistory','upload','browse:featured'].includes(act)?
  actionGlyph(act,label,name,cls):`<button class="pill ${cls}" data-do="${act}">${icon(name,16)}${esc(label)}</button>`;
const privateTrack=t=>owner&&t.saved&&!t.public;
const privacyMark=track=>privateTrack(track)?
  '<span class="privateTrack" title="私人曲目">'+icon('lock',13)+'<span class="spoken">私人</span></span>':'';
const rowSource=(track,merged=false)=>platformBadge(track.source,sources[track.source])+(merged?'':privacyMark(track));
const db=new Map(),get=id=>db.get(id),songs=ids=>ids.map(get).filter(Boolean);
const sources={studio:'原创器乐',local:'本地',...sourceNames};
const nav=[['home','发现音乐','compass'],['library','音乐库','library'],['likes','我喜欢的','heart'],['history','最近播放','recent']];
const mixes=[
  {name:'落日飞行',art:'sunset',thumb:'morning',ids:['coast','morning','radio','evening','summit','tide'],desc:'沿着海岸线，听一场橘色的日落。'},
  {name:'山野来信',art:'summit',thumb:'summit',ids:['summit','morning','radio','coast'],desc:'风穿过山谷，轻轻翻开新的一页。'},
  {name:'蓝色时刻',art:'evening',thumb:'evening',ids:['evening','tide','summit'],desc:'留给末班列车和深夜未眠的人。'}
];
const palette={coast:['#d36c44','#255fa5','#12877f'],evening:['#4f4698','#154384','#af6650'],morning:['#138190','#ed925e','#244564'],summit:['#de7d83','#937ab4','#3f7358'],tide:['#343892','#2a74aa','#844cb2'],radio:['#a74e18','#df9844','#6d712b']};
let viewer=null,isAdmin=false,policy={registrationOpen:false,downloadsEnabled:false};
let library=[],owner=false,likes=[],historyIds=[],lists=[],current,queue=[],visible=[],slide=0,view='home',query='',searchId=0,loading=false,results=[],searchError='';
let loop=0,random=false,verses=[],activeLine=-1,scrollUntil=0,noticeTimer,playKey=0,failedOnce=false,lyricKey=0;
let playNext=[];
let trail=[{view:'home',top:0}],at=0;
function read(key,def){try{return JSON.parse(localStorage.getItem('dm.'+key))??def}catch{return def}}
function save(key,value){try{localStorage.setItem('dm.'+key,JSON.stringify(value));return true}catch{return false}}
function saveGuest(key,value){
  if(!save(key,value))throw Error('浏览器无法保存，请检查网站存储权限和可用空间');
}
function toast(text,confirmed=false){
  const notice=$('notice');
  notice.textContent=text;setSurface(notice,true);clearTimeout(noticeTimer);
  if(confirmed)confirmAction(notice);
  noticeTimer=setTimeout(()=>setSurface(notice,false),3500);
}
// spring module
// motion module
// choices module
// recordings module
// settings module
// organize module
// personal module
// discovery module
let expiry,leaving=false,afterLogin='';
// cover module
// stage module
// interface module
function clearSession(){
  if(leaving)return;
  cancelAccountCheck();
  resetSources();
  discoveryStop();disposeQR();stopMedia();coverQueue.reset();leaving=true;owner=false;searchId++;playKey++;lyricKey++;
  for(const key of audioHooks)audio[key]=null;
  audio.pause();audio.removeAttribute('src');audio.load();
  if('mediaSession' in navigator)navigator.mediaSession.metadata=null;
  clearTimeout(expiry);db.clear();library=[];queue=[];playNext=[];removedSong=null;localSongs=[];trail=[];results=[];current=null;tintPlayer(null);
  document.body.hidden=true;location.replace('/');
}
function armExpiry(ms){
  clearTimeout(expiry);
  if(owner)expiry=setTimeout(clearSession,Math.max(0,ms));
}
let checkingSession,loadedLibrary=false;
function recheck(){
  if(!loadedLibrary||leaving||document.hidden)return;
  return checkingSession??=readSession().finally(()=>{checkingSession=null});
}
async function readSession(){
  const previous=viewer?.id,version=inspectionVersion;
  try{
    const data=await request('session');
    if(leaving||viewer?.id!==previous)return;
    if(data.user?.id!==previous)return clearSession();
    const controlsChanged=policy.downloadsEnabled!==data.policy.downloadsEnabled;
    policy=data.policy;
    if(owner){
      armExpiry(data.remaining);
      if(inspectionVersion===version)syncInspectionVersion(data.inspectionVersion);
      if(controlsChanged){
        if(menuTrigger?.dataset.do.startsWith('more:'))closePlayerMenu(true,true);
        if(modal.querySelector('[data-do^="download:"]')||modal.querySelector('[data-do^="downloadPart:"]'))modal.close();
        render();
      }
    }else if(modal.open&&$('login')){
      const button=modal.querySelector('[data-do="register"]');
      if(!policy.registrationOpen)button?.remove();
      else if(!button)$('login').insertAdjacentHTML('afterend',registerLink());
    }
  }catch{
    if(owner&&!leaving&&viewer?.id===previous&&inspectionVersion===version)syncInspectionVersion();
  }
}
window.addEventListener('storage',e=>{if(owner&&e.key==='dm.logout'||e.key==='dm.accountChange')clearSession()});
window.addEventListener('pageshow',event=>{if(event.persisted)recheck()});
window.addEventListener('focus',recheck);
document.addEventListener('visibilitychange',recheck);
async function request(path,data,raw,signal){
  const opts=data===undefined?{}:{method:'POST',headers:{'X-Donson':'1','Content-Type':raw?'application/octet-stream':'application/json'},body:raw?data:JSON.stringify(data)};
  if(owner)opts.headers={...opts.headers,'X-Music-User':viewer.id};
  if(signal)opts.signal=signal;
  if(path==='history')opts.keepalive=true;
  const opening=path==='library'&&data===undefined&&window.dmOpening;
  if(opening)delete window.dmOpening;
  let r;
  function problem(kind,message){
    const after=r?.headers.get('retry-after');
    const wait=after&&(/^\d+$/.test(after)?Number(after)*1000:Date.parse(after)-Date.now());
    const limit=path.startsWith('active/')?Infinity:path.startsWith('lyrics/')?3600000:180000;
    return Object.assign(Error(message),{kind,status:r?.status||0,backoff:after!=null,
      retryMs:Number.isFinite(wait)?Math.min(limit,Math.max(0,wait)):0});
  }
  try{r=(opening&&await opening)||await fetch('/api/'+path,opts)}
  catch(err){
    if(signal?.aborted||err.name==='AbortError')throw err;
    throw navigator.onLine===false?problem('offline','设备已离线，请检查网络'):problem('network','连接中断，请重试');
  }
  if(r.status===413&&raw&&!r.headers.get('content-type')?.includes('application/json'))throw Error('文件超过站点或网络入口的上传限制，请选择较小的音频');
  const ref=r.headers.get('x-music-ref');
  const hasRef=/^[a-f0-9]{12}$/.test(ref);
  if(!r.headers.get('content-type')?.includes('application/json')||path.startsWith('explore?')&&r.status>=500&&!hasRef){
    r.body?.cancel().catch(()=>{});
    if(r.headers.get('cf-mitigated')==='challenge')throw problem('challenge','需要验证访问，请刷新音乐站');
    if(r.status>=500)throw problem('gateway','网站网关暂不可用（'+r.status+'），请重试');
    throw problem('invalid','网站响应格式异常（'+r.status+'），请重试');
  }
  // A stalled error body must not turn a backoff into a provider timeout.
  if(!r.ok&&r.status!==401&&(r.status===429||r.headers.has('retry-after'))&&
     (path.startsWith('lyrics/')||path.startsWith('active/')||path.startsWith('delegate?'))){
    r.body?.cancel().catch(()=>{});
    throw problem('busy',path.startsWith('lyrics/')?'歌词服务繁忙，请稍后重试':'播放服务繁忙，请稍后重试');
  }
  let json;
  try{json=await r.json()}catch(err){
    if(signal?.aborted||err.name==='AbortError')throw err;
    throw err.name==='SyntaxError'?problem('invalid','网站返回的数据不完整，请重试'):problem('interrupted','接收数据时连接中断，请重试');
  }
  if(!r.ok){
    if(r.status===401&&owner&&(path!=='account'||json?.error!=='当前密码不正确'))clearSession();
    throw Object.assign(problem(undefined,json?.error||'连接失败'),{ref:hasRef?ref:''});
  }
  if(path.startsWith('active/')&&(typeof json?.source!=='string'||!Object.hasOwn(sources,json.source)||
     typeof json.failed!=='boolean'||['restart','noRetry','preview'].some(k=>k in json&&typeof json[k]!=='boolean'))||
     path.startsWith('delegate?')&&(typeof json?.grant!=='string'||!/^[\w-]{32}$/.test(json.grant)))
    throw problem('invalid','播放服务响应不完整');
  if(path.startsWith('quality/')){
    if(r.headers.has('x-music-levels-ttl'))json.remainingMs=Number(r.headers.get('x-music-levels-ttl'));
    json.inspectionVersion=r.headers.get('x-music-levels-version');
  }
  return json;
}
async function refresh(initial){
  const data=initial||await request('library');
  if(leaving)return;
  if(owner&&(!data.owner||data.user?.id!==viewer?.id))return clearSession();
  if(!loadedLibrary){
    modal.removeEventListener('close',reloadUnavailable);
    $('shell').inert=false;$('player').inert=false;
  }
  const changed=owner!==data.owner;
  viewer=data.user;policy=data.policy;owner=data.owner;isAdmin=viewer?.role==='owner';
  if(changed){
    glassControls.clear();
    resetSources();
    discoveryReset();stopMedia();coverQueue.reset();tintPlayer(null);current=null;queue=[];db.clear();results=[];visible=[];
    historyIds=[];likes=[];lists=[];playNext=[];removedSong=null;random=false;loop=0;query='';$('query').value='';
    trail=[{view:'home',top:0}];at=0;view='home';settingsTab='playback';platformData={};cancelAccountCheck();
    hydratePreferences();
  }
  syncInspectionVersion(data.inspectionVersion,false);
  armExpiry(data.remaining);library=data.tracks;loadedLibrary=true;
  mixes[0].ids=['coast','morning','radio','evening','summit','tide',...library.filter(t=>t.public&&t.source!=='studio').map(t=>t.id)];
  for(const t of [...(data.recent||[]),...library])db.set(t.id,t);
  if(owner)for(const t of library){
    const variant=recordingGroups.get(t.id)?.items.find(v=>v.id===t.id);
    if(variant)applyAvailability(t,variant);
  }
  likes=owner?data.likes:read('likes',[]).filter(id=>library.some(t=>t.id===id));
  lists=owner?data.lists:read('lists',[]);
  pruneListHistory();
  historyIds=owner?data.recent.map(t=>t.id):read('history',[]).filter(id=>db.has(id));
  if(!current){current=owner?get(historyIds[0])||library[0]:library[0];queue=owner&&historyIds.length?[...historyIds]:library.map(t=>t.id)}
  else current=get(current.id)||current;
  shell();render();player();
}
function playlistRail(){
  const pins=owner?discovery.pinned():'';
  const held=$('playlistNav').contains(document.activeElement)?document.activeElement.dataset:null;
  $('playlistNav').innerHTML=`<div class="sectionLabel">歌单${btn('create','新建歌单','plus',17)}</div>`+
    [...(owner?[]:mixes).map((m,i)=>({...m,id:'mix'+i})),...lists].map(m=>`<button class="navrow mix ${m.id===view?'selected':''}" data-view="${esc(m.id)}">${m.thumb?picture({cover:'/art/'+m.thumb+'.webp'}):get(m.ids[0])?picture(get(m.ids[0])):icon('music')}<span>${esc(m.name)}</span></button>`).join('')+
    (owner&&!lists.length&&!pins?'<button class="firstList" data-do="create">创建第一张歌单</button>':pins);
  if(held)$('playlistNav').querySelector(held.view?`[data-view="${CSS.escape(held.view)}"]`:`[data-do="${CSS.escape(held.do)}"]`)?.focus({preventScroll:true});
}
function shell(){
  $('nav').innerHTML=nav.map(([id,label,ico])=>`<button data-view="${id}" class="navrow ${id===view?'selected':''}">${icon(ico,21)}<span>${label}</span></button>`).join('');
  $('nav').innerHTML+=discoveryNav();
  $('query').maxLength=owner?2000:100;
  updatePlaceholder();
  $('query').setAttribute('aria-label',owner?'搜歌曲、歌单、专辑或粘贴链接':'搜索歌曲、歌手或专辑');
  playlistRail();
  $('sideFoot').innerHTML=railTools();
  updateRail();
  syncSearch();
  $('arrows').innerHTML=btn('menu','菜单','menu',23,'mobile')+btn('back','后退','left',22,'desk')+btn('forward','前进','right',22,'desk');
  $('arrows').querySelector('[data-do=back]').disabled=at===0;
  $('arrows').querySelector('[data-do=forward]').disabled=at>=trail.length-1;
  $('account').innerHTML=btn('preferences','设置','settings',21)+
    `<button class="profile" data-do="account" aria-label="${owner?'账号菜单':'登录'}" ${owner?menuAttributes:'aria-haspopup="dialog"'}><span>${owner?esc([...viewer.name][0]):icon('user',17)}</span><b>${owner?esc(viewer.name):'登录'}</b></button>`;
}
function updatePlaceholder(){
  $('query').placeholder=innerWidth<=360?'搜索音乐':owner?(innerWidth<=425?'搜歌或贴链接':innerWidth<=530?'搜音乐或粘贴链接':'搜歌曲、歌单、专辑或粘贴链接'):
    innerWidth<=425?'搜歌名或歌手':'搜索歌曲、歌手或专辑';
}
window.addEventListener('resize',updatePlaceholder);
function go(target,index){
  afterLogin='';
  const changed=target!==view,prior=canAnimate()&&$('rail').querySelector('.selected')?.getBoundingClientRect();
  const activeTab=canAnimate()&&document.querySelector('.prefTabs [aria-checked=true]')?.getBoundingClientRect();
  const priorType=canAnimate()&&document.querySelector('.browseTabs [aria-checked=true]')?.getBoundingClientRect();
  closePanels();
  trail[at].top=$('rightPane').scrollTop;
  if(view==='search'&&trail[at].query===undefined)trail[at].query=query;
  if(index!==undefined)at=index;
  else if(trail[at].view!==target){
    trail.splice(at+1,Infinity,{view:target,top:0});
    if(trail.length>80)trail.shift();
    at=trail.length-1;
  }
  const hash=target==='settings'?'#settings'+(settingsTab==='playback'?'':'/'+settingsTab):'';
  if(location.hash!==hash)history.replaceState(null,'',location.pathname+location.search+hash);
  view=target;
  if(view==='search'){
    if(index!==undefined)query=trail[at].query||'';
    else trail[at].query=query;
  }
  $('query').value=view==='search'?query:'';
  shell();render();$('rightPane').scrollTop=index===undefined?0:trail[at].top;
  if(changed){
    glide($('content'),[{opacity:.45,transform:'translateY(7px)'},{opacity:1,transform:'none'}],180);
    if(priorType)moveIndicator(document.querySelector('.browseTabs [aria-checked=true]'),priorType);
    if(!mobileNav.matches)moveIndicator($('rail').querySelector('.selected'),prior);
  }else if(target==='settings')moveIndicator(document.querySelector('.prefTabs [aria-checked=true]'),activeTab);
}
function pruneListHistory(){
  const live=new Set(lists.map(list=>list.id));
  const valid=key=>!key.startsWith('p-')||live.has(key);
  if(trail.every(item=>valid(item.view)))return;
  const kept=[];
  let pos=0;
  for(const [i,item] of trail.entries()){
    const next=valid(item.view)?item:i===at?{view:'library',top:0}:null;
    if(next&&next.view!==kept.at(-1)?.view)kept.push(next);
    if(i===at)pos=Math.max(0,kept.length-1);
  }
  trail=kept;at=pos;
  if(!valid(view)){view='library';$('rightPane').scrollTop=0}
}
function hero(){
  const m=mixes[slide],sunset=m.art==='sunset';
  const banner=!owner&&sunset&&typeof guestBanner==='function'?guestBanner():null;
  const wide=banner?.wide||artworkURL(sunset?'/dense/sunset.webp':'/art/'+m.art+'.webp');
  const small=banner?.small||artworkURL(sunset?'/dense/sunsetmobile.webp':'/thumb/'+m.art+'.webp');
  const desktop=banner?.desktop||(sunset?artworkURL('/compact/sunset.webp'):wide);
  const phone=banner?.phone||(sunset?artworkURL('/compact/sunsetmobile.webp'):small);
  return `<section class="hero slide${slide}" style="--wide:url('${desktop}');--small:url('${phone}');--full:url('${wide}');--dense:url('${small}')">
    <div class="heroCopy"><div class="eyebrow">${icon('wave',18)}精选歌单</div><h1>${m.name}</h1><p>${m.desc}</p>
    <div class="heroActs">${pill('hero','播放全部','play','primary') }${btn('mix','查看歌单','queue',20,'round')}</div></div>
    <div class="dots">${mixes.map((m,i)=>`<button data-do="slide:${i}" class="${i===slide?'on':''}" aria-label="${m.name}"></button>`).join('')}</div>
    <div class="pager">${btn('lastSlide','上一组','left',19)}${btn('nextSlide','下一组','right',19)}</div>
  </section>`;
}
function cards(ts){
  return `<div class="cards">${ts.map(t=>`<button class="card" data-play="${t.id}"><div class="art">${picture(t)}<i>${icon('play',19)}</i>${t.id===current?.id&&!audio.paused?'<em>'+icon('wave',19)+'</em>':''}</div><strong>${esc(t.title)}</strong><small>${esc(t.source==='studio'?t.album:t.artist)}</small></button>`).join('')}</div>`;
}
function heart(id){
  const liked=likes.includes(id);
  return btn('like:'+id,liked?'取消喜欢':'喜欢','heart',20,liked?'liked':'',liked);
}
function rows(ts,compact=false,grouped=false,offset=0){
  return ts.map((t,index)=>{
    const i=index+offset,chip=grouped?sourceChip(t):'';
    return `<div class="track ${t.id===current?.id?'current':''}" data-track="${t.id}">
    <button class="rowPlay" data-${compact?'jump':'play'}="${t.id}"><span class="num" data-number="${i+1}">${t.id===current?.id&&!audio.paused?icon('wave',17):String(i+1).padStart(2,'0')}</span>
    ${picture(t)}<span class="meta"><strong>${t.preview?'<em class="previewTag">试听</em>':''}${esc(t.title)}</strong><small>${!compact&&owner?'<span class="phoneSource">'+rowSource(t,!!chip)+'</span>':''}${chip?privacyMark(t):''}<span>${esc(t.artist)}</span></small></span>
    ${compact?'':`<span class="album">${esc(t.album)}</span>`}</button>
    ${compact?'':(chip||`<span class="src">${rowSource(t)}</span>`)+heart(t.id)}<time>${t.duration?fmt(t.duration):'—'}</time>${compact?(t.id===current?.id?'<span class="queueWave">'+icon('wave',18)+'</span>':btn('prioritize:'+t.id,'下一首播放','queue',18)):''}${btn(compact?'dequeue:'+t.id:'more:'+t.id,compact?'从队列移除':'更多',''+(compact?'close':'more'),19)}</div>`;
  }).join('');
}
function syncTrackStates(){
  const id=current?.id,playing=id&&!audio.paused;
  const selector=id?'.track.current,.track[data-track="'+CSS.escape(id)+'"]':'.track.current';
  for(const row of document.querySelectorAll(selector)){
    const selected=row.dataset.track===id;
    row.classList.toggle('current',selected);
    const num=row.querySelector('.num');
    if(selected&&playing){if(!num.firstElementChild)num.innerHTML=icon('wave',17)}
    else if(num.firstElementChild)num.textContent=num.dataset.number.padStart(2,'0');
  }
  for(const card of document.querySelectorAll('main .card[data-play]')){
    const art=card.querySelector('.art'),mark=art?.querySelector('em');
    if(playing&&card.dataset.play===id){
      if(art&&!mark)art.insertAdjacentHTML('beforeend','<em>'+icon('wave',19)+'</em>');
    }else mark?.remove();
  }
}
// History and likes only change by a prepend, a move or a removal. Retain
// existing image elements and focus wherever the song remains in the list.
function syncPersonalRows(ids){
  const list=$('content').querySelector('.sub'),first=list?.querySelector('.track');
  if(!first||!ids.length){render();return}
  visible=songs(ids);
  const previous=new Map([...list.querySelectorAll('.track')].map(row=>[row.dataset.track,row]));
  let cursor=first;
  for(const [index,t] of visible.entries()){
    let row=previous.get(t.id);
    if(!row){
      const tmp=document.createElement('template');tmp.innerHTML=rows([t]);row=tmp.content.firstElementChild;
    }
    if(row!==cursor)list.insertBefore(row,cursor);
    const number=row.querySelector('.num');
    if(+number.dataset.number!==index+1){
      number.dataset.number=index+1;
      if(!number.firstElementChild)number.textContent=String(index+1).padStart(2,'0');
    }
    cursor=row.nextElementSibling;previous.delete(t.id);
  }
  for(const row of previous.values())row.remove();
  list.querySelector('.subhead small').textContent=visible.length+' 首';
  localSongs=visible;
  if($('localFind'))filterLocal();
}
function render(){
  localSongs=[];
  if(discoveryRender())return;
  if(view==='settings'){
    const bar=$('content').querySelector('.prefTabs'),inTabs=bar?.contains(document.activeElement);
    $('content').innerHTML=preferencePage();
    retainSegments(bar,$('content').querySelector('.prefTabs'));
    if(inTabs)$('content').querySelector('.prefTabs [aria-checked=true]')?.focus({preventScroll:true});
    $('content').querySelectorAll('input[type=range]').forEach(drawSlider);
    if(settingsTab==='accounts')enhancePlatformCheck();
    enhanceFields();
    return;
  }
  if(view==='home'){
    const picks=library.filter(t=>t.public&&t.source!=='studio').reverse();
    const featured=library.filter(t=>t.public&&t.source==='studio');
    visible=[...picks,...featured];
    $('content').innerHTML=hero()+`<div class="heading"><h2>原创单曲</h2><button class="link" data-view="library">查看全部 ${icon('right',16)}</button></div>`+cards(featured)+
      `<div class="heading"><h2>全部精选</h2>${btn('shuffleAll','随机播放','shuffle')}</div>`+rows(visible);
    return;
  }
  const list=lists.find(m=>m.id===view),mix=/^mix\d$/.test(view)?mixes[Number(view.slice(3))]:null;
  let title=nav.find(n=>n[0]===view)?.[1]||list?.name||mix?.name||'搜索结果';
  if(view==='search'){
    const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/[\s()·]/g,'');
    const term=normalize(query);
    const local=library.filter(t=>normalize([t.title,t.artist,t.album].join(' ')).includes(term));
    visible=[...local,...results.filter(t=>!local.some(a=>a.id===t.id)).map(t=>get(t.id))];
    title='“'+query+'”';
  }else visible=view==='likes'?songs(likes):view==='history'?songs(historyIds):mix?songs(mix.ids):list?songs(list.ids):[...library].reverse();
  const empty=view==='library'&&owner?'从搜索结果加入歌曲，或补录本地文件。':view==='likes'?'点一下爱心，把想再听的歌留在这里。':view==='history'?'听过的歌会出现在这里。':list?'这张歌单还没有歌曲':'没有找到匹配的歌曲';
  localSongs=visible;
  const searchable=visible.length>0&&view!=='search';
  const head=list||mix?collectionHeader(list,mix,title):`<div class="subhead"><div><div class="listTitle"><h1>${esc(title)}</h1></div><small>${view==='search'?(owner?'曲库及在线音源':'公开精选')+' · ':''}${visible.length} 首</small></div></div>`;
  $('content').innerHTML=`<section class="sub${mix||list?' collection':''}">${head}
    <div class="subactions">${visible.length?pill('all','播放全部','play','primary'):''}${list&&visible.length?pill('fillList','添加歌曲','plus'):''}${owner&&view==='library'?pill('upload','本地补录','upload'):''}${canDownload()&&visible.length?pill('downloadVisible','下载','download'):''}${view==='history'&&visible.length?pill('clearHistory','清空记录','trash'):''}${searchable?btn('findSongs','在当前列表中查找','search'):''}</div>
    ${searchable?listFindBar()+'<p id="noLocalResults" class="empty" hidden>没有匹配的歌曲</p>':''}
    ${view==='search'&&loading?'<p class="empty">正在搜索各个音源…</p>':''}${view==='search'&&searchError?'<p class="empty">'+esc(searchError)+'</p>':''}
    ${visible.length?rows(visible):(view!=='search'||(!loading&&!searchError)?'<div class="empty">'+empty+(list?pill('fillList','添加歌曲','plus','primary'):pill('startSearch','去搜索','search'))+'</div>':'')}</section>`;
  if(searchable&&trail[at]?.find!==undefined)findSongs(true,trail[at].find);
}
async function search(){
  const term=$('query').value.trim();
  if(!term)return;
  if(owner)return discoverySearch(term);
  if(view==='search'&&query!==term){
    trail[at].top=$('rightPane').scrollTop;
    trail.splice(at+1,Infinity,{view:'search',top:0,query:term});
    if(trail.length>80)trail.shift();
    at=trail.length-1;
  }
  query=term;results=[];loading=false;searchError='';go('search');$('query').blur();
}

function player(){
  dockLayout.disconnect();
  cancelRepeat();hideQuality($('qualityMenu').contains(document.activeElement));
  const refocus=syncPlaybackMenu();
  $('player').classList.toggle('idle',!current);
  if(!current){
    $('now').innerHTML=`<span class="idleMusic">${icon('music',22)}</span><small>选择一首歌</small>`;
    controlButtons();tintPlayer(null);
    if(!queueTrigger()||$('volume'))$('tools').innerHTML='<button class="qualityBadge" data-do="quality"></button>'+btn('queue','播放队列','songs',22);
    progress();updateStream();queueState();renderQueue();return;
  }
  const t=current,priorHeart=heartPosition();
  $('now').innerHTML=`<button data-do="stage" class="open"><span class="mini">${picture(t)}${icon('up',20)}</span><span class="meta"><strong><span>${esc(t.title)}</span></strong><small><span>${esc(t.artist)}</span></small><small class="dockLine" hidden><span></span></small></span></button>${heart(t.id)}`;
  dockLayout.observe($('now').querySelector('.meta'));
  tintPlayer(t);controlButtons();
  // Keep the queue's real trigger and its glass connection across advances.
  if(!$('volume'))$('tools').innerHTML='<button class="qualityBadge" data-do="quality"></button>'+
    '<div class="volumeBox">'+btn('mute','静音','volume',19)+
    '<span class="liquidRange"><input type="range" id="volume" aria-label="音量" min="0" max="100"><i class="rangeOrb" aria-hidden="true"></i></span></div>'+
    btn('lyricView','沉浸歌词','lyrics',21)+btn('queue','播放队列','songs',22);
  updateLyricButton();syncVolume();
  queueState();
  progress();updateStream();
  paintDockLine();moveHeart(priorHeart);
  if(isShown(queuePanel)){renderQueue(true);placeQueue()}
  if(!$('stage').hidden)stageArt();
  if(refocus)sleeve.querySelector('[data-do^="more:"]')?.focus({preventScroll:true});
  if(!audio.getAttribute('src'))preloadAudio();
}
function playbackPaused(){
  return !wantPlayback||audio.paused&&recoveryKey!==playKey;
}
function controlButtons(){
  const bar=$('controls');
  if(!bar.firstElementChild)bar.innerHTML=btn('shuffle','随机播放','shuffle',18)+btn('prev','上一首','prev',21)+
    btn('toggle','播放','play',21,'mainPlay')+btn('next','下一首','next',21)+btn('loop','顺序播放','repeat',19);
  const buttons=bar.querySelectorAll(':scope > button');
  const [shuffle,,toggle,,repeat]=buttons;
  for(const button of buttons)button.disabled=!current;
  shuffle.classList.toggle('accent',random);shuffle.setAttribute('aria-pressed',String(random));
  const paused=playbackPaused();
  const busy=wantPlayback&&$('player').classList.contains('loadingAudio');
  const label=busy?'加载中，暂停':paused?'播放':'暂停';
  if(toggle.title!==label){
    toggle.title=label;toggle.setAttribute('aria-label',label);
    if(busy)toggle.setAttribute('aria-busy','true');else toggle.removeAttribute('aria-busy');
    toggle.innerHTML=busy?'<span class="loadingDots" aria-hidden="true"><i></i><i></i><i></i></span>':icon(paused?'play':'pause',21);
  }
  repeat.className='ic'+(loop?' accent mode'+loop:'');
  repeat.setAttribute('aria-label',repeatLabels[loop]);
  repeat.title=repeatLabels[loop]+' · 长按或按 ↓ 选择模式';
  repeat.setAttribute('aria-keyshortcuts','ArrowDown ArrowUp Shift+F10');
  repeat.setAttribute('aria-haspopup','menu');repeat.setAttribute('aria-controls','playerMenu');
  repeat.setAttribute('aria-expanded',String(menuTrigger===repeat));queueState();
}
function paint(el){drawSlider(el)}
function progress(){
  const duration=Number.isFinite(audio.duration)&&audio.src?audio.duration:current?.duration||0;
  const position=playbackPosition();
  $('duration').textContent=fmt(duration);$('elapsed').textContent=fmt(position);
  if(!$('seek').matches(':active'))$('seek').value=duration?1000*position/duration:0;
  $('seek').setAttribute('aria-valuetext',fmt(position)+' / '+fmt(duration));paint($('seek'));
  if(!$('stage').hidden){paintEdge(position,duration);syncLyrics()}
  else if(prefs.dockLyrics)syncLyrics();
}
let lastReported='',playParams='',delegated=false,resumePosition=null,wantPlayback=false,lastPosition=0,recoveryKey;
let seekRepair,seekRetries=0,previousQuality,rangeRestarted=false,streamStarted=false,starvation,underrun,recheckBuffer;
function cancelStarvation(){clearTimeout(starvation);starvation=null;underrun=null;recheckBuffer=null}
let waitingSince,waitingSeek,waitingBackoff,loadingTimer;
function waitingForAudio(){
  if(waitingSince!==undefined||!wantPlayback||audio.ended||audio.error)return;
  waitingSince=performance.now();
  waitingSeek=audio.seeking||resumePosition!==null;
  // A normal play or a buffered seek should not flash the loading controls.
  loadingTimer=setTimeout(()=>{
    if(!wantPlayback||audio.paused||audio.ended||audio.error||audio.readyState>=3)return clearWaiting();
    $('player').classList.add('loadingAudio');controlButtons();
  },180);
}
function clearWaiting(){
  cancelStarvation();
  clearTimeout(loadingTimer);waitingSince=undefined;waitingSeek=waitingBackoff=false;
  if($('player').classList.contains('loadingAudio')){
    $('player').classList.remove('loadingAudio');controlButtons();
  }
}
function finishWaiting(){
  // timeupdate can precede playing, and seeked can precede both.
  if(waitingSince===undefined)return;
  if(underrun!=null&&performance.now()-underrun>=1000&&!audio.seeking&&!waitingSeek&&wantPlayback&&!handover&&
    !playingDetails?.preview&&navigator.onLine!==false)rememberUnderrun(playingDetails?.source||current.source);
  if(streamStarted&&wantPlayback&&!audio.paused&&performance.now()-waitingSince>1000)reportQQ('playing');
  clearWaiting();
}
function playbackPosition(){
  if(resumePosition!==null)return resumePosition;
  return audio.error&&!audio.currentTime?lastPosition:audio.currentTime;
}
function requestSeek(position){
  if(waitingSince!==undefined)waitingSeek=true;
  cancelStarvation();
  clearTimeout(seekRepair);seekRetries=0;
  lyricFollow.reset();
  resumePosition=Math.max(0,position);
  applySeek();
}
function applySeek(){
  if(resumePosition===null||audio.readyState<1||!Number.isFinite(audio.duration)||audio.error)return;
  resumePosition=Math.min(resumePosition,Math.max(0,audio.duration-.05));
  audio.currentTime=resumePosition;
  if(!audio.seeking)finishSeek();
}
function missedSeek(){
  if(resumePosition===null)return false;
  // A running stream naturally advances before events reach the main thread.
  return audio.paused?Math.abs(audio.currentTime-resumePosition)>.5:
    resumePosition>1&&audio.currentTime<.5;
}
function finishSeek(){
  if(audio.readyState<1||audio.seeking||audio.error)return;
  clearTimeout(seekRepair);
  // A delegated backend may settle at zero or a different non-zero position.
  if(missedSeek()&&seekRetries<2){
    const key=playKey;
    seekRepair=setTimeout(()=>{
      if(key!==playKey||leaving||audio.seeking||resumePosition===null)return;
      if(missedSeek())applySeek();else finishSeek();
    },++seekRetries*80);
    return;
  }
  lastPosition=audio.currentTime;resumePosition=null;progress();
  if(!scrollUntil&&!$('stage').hidden)syncLyrics(true);
}
// Keep the user's level separate from a temporary pause/resume envelope.
let volumeLevel=read('volume',.8),gain=1,fadeTimer;
if(!Number.isFinite(volumeLevel)||volumeLevel<0||volumeLevel>1)volumeLevel=.8;
function applyVolume(level){
  gain=level;audio.volume=volumeLevel*gain;
}
function fadeTo(target){
  clearInterval(fadeTimer);
  const from=gain,start=performance.now();
  function tick(){
    const progress=Math.min(1,(performance.now()-start)/340);
    if(progress<1){applyVolume(from+(target-from)*progress);return}
    clearInterval(fadeTimer);applyVolume(target);
    if(!target)audio.pause();
  }
  // Timers also finish a pause when the tab no longer paints frames.
  fadeTimer=setInterval(tick,16);
}
function pauseAudio(){
  cancelPreload();
  clearInterval(fadeTimer);
  wantPlayback=false;clearWaiting();audio.pause();controlButtons();
}
function fadePause(){
  if(!wantPlayback)return;
  if(recoveryKey===playKey||audio.paused||audio.muted||!volumeLevel||!gain||audio.readyState<2)return pauseAudio();
  cancelPreload();wantPlayback=false;clearWaiting();controlButtons();fadeTo(0);
}
let renditionStart=0,freshTransfer=false;
function bufferEnd(){
  const ranges=audio.buffered,at=audio.currentTime;
  for(let i=0;i<ranges.length;i++)if(ranges.start(i)<=at&&ranges.end(i)>at)return ranges.end(i);
  return at;
}
audio.onsuspend=()=>bandwidth.resetWindow();
audio.onseeking=()=>{
  freshTransfer=false;
  if(waitingSince!==undefined)waitingSeek=true;
  cancelStarvation();bandwidth.resetWindow();
};
function measureSupply(){
  if(!current?.id.startsWith('s-')||!streamStarted||!wantPlayback||audio.paused||audio.seeking||
    audio.error||playingDetails?.preview||resumePosition!==null)return bandwidth.resetWindow();
  const end=bufferEnd(),now=performance.now();
  bandwidth.sample(now,end>audio.currentTime?end:0,bitrate());
  if(freshTransfer&&playingDetails?.bytes&&!playingDetails.failed&&audio.buffered.length===1&&
    audio.buffered.start(0)<.1&&end>=audio.duration-.1){
    freshTransfer=false;
    bandwidth.complete(now,renditionStart,current.id,playingDetails.bytes*8/1000);
  }
  recheckBuffer?.();
}
audio.onprogress=measureSupply;
function reportQQ(kind){
  if(!owner||leaving||current?.source!=='qq')return;
  const take=new URLSearchParams(playParams).get('take');
  if(!take)return;
  const timing={ms:performance.now()-renditionStart};
  if(waitingSince!==undefined&&(streamStarted||kind!=='playing')){
    timing.waitMs=performance.now()-waitingSince;
    timing.seeking=waitingSeek||audio.seeking;timing.bufferedMs=(bufferEnd()-audio.currentTime)*1000;
  }
  request('diagnostics',{op:'audio',kind,take,mediaCode:audio.error?.code,...timing},
    false,AbortSignal.timeout?.(3500)).catch(()=>{});
}
function loadRendition(src){
  recoveryKey=null;
  cancelPreload();
  bandwidth.resetWindow();
  renditionStart=performance.now();
  freshTransfer=wantPlayback&&resumePosition===null;
  streamStarted=false;clearWaiting();clearInterval(fadeTimer);
  if(src.includes('/api/audio/s-'))coverQueue.pause();
  applySpeed(audio);audio.src=src;applyVolume(1);
  if(wantPlayback)startAudio();
  else{audio.preload='metadata';audio.load()}
}
function retryRendition(src){
  clearLyrics();
  loadRendition(src);
  if(!$('stage').hidden)loadLyrics();
}
function restartStream(lower,source=current.source){
  // Keep this play's source policy even if preferences changed mid-track.
  const params=new URLSearchParams(playParams);
  if(lower)params.set('quality',lower);
  for(const key of ['retry','retryId','grant'])params.delete(key);
  if(lockedRecording===current.id)params.set('fallback','0');
  // The profile's substitution is keyed by take across encodings.
  if(owner&&(!lower||source===current.source)){
    if(params.has('take'))params.set('resumeOf',params.get('take'));
    params.set('take',newTake());
  }
  rangeRestarted=true;delegated=false;playParams='?'+params;
  // A new encoding or range keeps the lyrics and their retry windows.
  loadRendition('/api/audio/'+current.id+playParams);
}
function rememberUnderrun(source){
  const requested=new URLSearchParams(playParams).get('quality');
  const cost=streamBudget(source,deliveredTier()||requested);
  backoffRate=cost>320?320:128;
  backoffUntil=performance.now()+90000;
  const target=automaticTarget(current,source);
  if(streamBudget(source,target)<cost&&target!==requested)return target;
}
// A half-open 206 can run dry without ever firing error. Leave the initial
// resolver its full budget and reopen a running track at most once, in seconds.
audio.onwaiting=audio.onstalled=()=>{
  if(!audio.paused&&audio.readyState<3)waitingForAudio();
  if(!current?.id.startsWith('s-')||
    starvation||recheckBuffer||waitingBackoff||rangeRestarted||!streamStarted||!wantPlayback||audio.paused||audio.readyState>=3||
    !lastPosition&&!(audio.currentTime>0))return;
  const actualSource=()=>playingDetails?.source||current.source;
  const isQQ=()=>owner&&actualSource()==='qq';
  const starving=()=>{
    if(audio.seeking||waitingSeek||resumePosition!==null||handover||navigator.onLine===false)return false;
    // A decoder can still be waiting with a few seconds of slowly refilling data.
    const ahead=bufferEnd()-audio.currentTime,rate=bandwidth.estimate(performance.now());
    return audio.duration-audio.currentTime>3&&
      (ahead<.5||ahead<4*prefs.speed&&rate>0&&rate<bitrate()*prefs.speed);
  };
  const auto=()=>qualityFor()==='auto'&&!playingDetails?.preview&&!current.preview&&!previewSource(actualSource());
  if(!isQQ()&&!auto())return;
  const start=performance.now();
  const remaining=()=>7000-(performance.now()-start);
  let checks=0;
  const key=playKey,position=audio.currentTime;
  const stalled=()=>key===playKey&&!leaving&&wantPlayback&&!handover&&!rangeRestarted&&!audio.paused&&!audio.error&&
    !audio.ended&&audio.readyState<3&&Math.abs(audio.currentTime-position)<=.1;
  function watchBuffer(){
    cancelStarvation();
    if(isQQ())starvation=setTimeout(recover,Math.max(0,Math.ceil(remaining())));
    // A partial refill can leave the decoder waiting without a second event.
    if(auto()&&checks<2)recheckBuffer=()=>{
      if(!stalled())return cancelStarvation();
      if(!starving())return;
      recheckBuffer=null;underrun=start;
      clearTimeout(starvation);
      const delay=start<backoffUntil?1000:2500;
      starvation=setTimeout(recover,Math.max(0,delay-(performance.now()-start)));
    };
  }
  async function recover(){
    const timer=starvation;
    const adaptive=underrun!=null;
    recheckBuffer=null;
    if(!stalled())return cancelStarvation();
    if(adaptive&&!starving()&&(!isQQ()||remaining()>0))return watchBuffer();
    // A browser may report only waiting after a refused Range request.
    checks++;
    let status;
    try{status=await readActive(playParams,AbortSignal.timeout?.(1500))}
    catch(err){
      if(starvation===timer&&stalled()&&(err.status===429||err.backoff)){
        cancelStarvation();waitingBackoff=true;
        toast('播放服务繁忙，请稍后重试');return;
      }
    }
    if(key===playKey&&status?.preview&&status.source===actualSource())notePreview(key);
    if(starvation!==timer)return;
    if(!stalled())return cancelStarvation();
    const source=actualSource(),qq=isQQ();
    if(adaptive&&!status?.noRetry&&!starving()&&(!qq||remaining()>0))return watchBuffer();
    const confirmed=status?.source===source&&!status.preview;
    let lower;
    if(adaptive&&auto()&&starving()&&confirmed&&!status.noRetry&&!status.failed)lower=rememberUnderrun(source);
    // Only a confirmed downgrade can spend the recovery attempt early.
    if(qq&&!lower&&!status?.noRetry&&remaining()>0){
      starvation=setTimeout(recover,Math.ceil(remaining()));return;
    }
    cancelStarvation();
    if(!confirmed){
      toast('缓冲暂时无法恢复，请重新点播');
      return;
    }
    const reopenQQ=qq&&(!status.failed||status.restart);
    if(!status.noRetry&&!lower&&!reopenQQ)return;
    resumePosition=playbackPosition()||lastPosition;
    reportQQ('interrupted');
    cancelHandover();beginRecovery();
    if(status.noRetry)return refuseReopen(status);
    restartStream(lower,source);
  }
  watchBuffer();
  recheckBuffer?.();
};
// Only an in-flight quality change may use this one-shot recovery. Resolve
// afresh in the current profile, without replaying a grant or manual retry.
function restoreQuality(){
  if(!previousQuality)return false;
  const {mode,target}=previousQuality;
  previousQuality=null;
  if(previewKey===playKey)restoredPreviewKey=playKey;
  temporaryQuality=mode===prefs.quality?'':mode;
  if(trackQuality())syncOpenQuality();
  playParams=playbackQuery(current,new URLSearchParams(playParams).get('take'),undefined,target);delegated=false;failedOnce=false;
  toast('所选音质暂不可用，正在尝试'+qualityLabels[target]);
  retryRendition('/api/audio/'+current.id+playParams);
  updateStream();
  return true;
}
const newTake=()=>crypto.getRandomValues(new Uint32Array(2)).join('-');
function playbackQuery(track,take,exact,target){
  const query=mediaQuery(track,exact);
  if(!track.id.startsWith('s-'))return query;
  const params=new URLSearchParams(query);
  if(qualityFor()==='auto'&&!track.preview&&!previewSource(track.source))
    params.set('quality',target||automaticTarget(track)||'auto');
  if(owner)params.set('take',take||newTake());
  return '?'+params;
}
function retryQuery(query,mode){
  const params=new URLSearchParams(query);
  if(mode==='manual')params.set('retryId',newTake());
  else params.delete('retryId');
  params.set('retry',mode);return '?'+params;
}
function setRetry(mode){playParams=retryQuery(playParams,mode)}
// One silent decoder at most. Provider tracks may reuse verified quality
// metadata and cover art, but never initiate a speculative provider stream.
let upcoming;
function cancelPreload(){
  if(!upcoming)return;
  const {media,controller}=upcoming;
  upcoming=null;controller.abort();coverQueue.preload();
  if(media&&media!==audio){media.removeAttribute('src');media.load()}
}
function preloadAudio(){
  if(!prefs.preload||!current||leaving||handover||navigator.onLine===false||saveBandwidth(navigator.connection))return cancelPreload();
  const idle=!audio.getAttribute('src');
  if(idle&&document.hidden)return cancelPreload();
  if(!idle){
    if(!wantPlayback||audio.paused||audio.ended||audio.error||!streamStarted||audio.seeking)return;
    const remaining=(audio.duration-audio.currentTime)/audio.playbackRate;
    if(!Number.isFinite(remaining)||remaining>10||timerEnd===-1||timerEnd>0&&timerEnd<=Date.now()+remaining*1000)
      return cancelPreload();
  }
  if(upcoming)return;
  const track=idle?current:get(adjacent(1,true));
  if(!track||track.preview||!idle&&track.id===current.id)return;
  const controller=new AbortController();
  upcoming={id:track.id,controller};
  // The idle dock already requested the correct responsive cover.
  const cover=idle?null:sourceImages(track)[0];
  if(/^\/api\/cover\/[\w-]+$/.test(cover))coverQueue.preload(cover);
  else if(cover?.startsWith('/art/')){
    const image=new Image();image.fetchPriority='low';image.src=artworkURL(cover.replace('/art/','/compact/'));
  }
  if(track.source==='studio'||track.source==='local'){
    // Windows WebKit hands private media to a cookie-less system player.
    // Do not mint a delegated playback grant for a speculative request.
    if(track.source==='local'&&mayDelegate()&&navigator.platform==='Win32')return;
    const media=upcoming.media=new Audio();
    media.muted=true;media.preload='metadata';
    const params=new URLSearchParams(mediaQuery(track));params.set('preload',newTake());
    media.src='/api/audio/'+track.id+'?'+params;
  }else if(owner)preloadTiers(track,controller.signal);
}
window.addEventListener('pagehide',cancelPreload);
window.addEventListener('offline',cancelPreload);
window.addEventListener('online',preloadAudio);
document.addEventListener('visibilitychange',preloadAudio);
navigator.connection?.addEventListener?.('change',()=>{
  bandwidth=playbackBandwidth();
  if(!audio.getAttribute('src')&&qualityFor()==='auto')updateStream();
  preloadAudio();
});
function stopMedia(){
  discovery.endPlay('');clearQQHelp();
  cancelHandover();
  requestedLyrics=null;
  sourceReturn=null;lockedRecording='';
  clearLyrics();
  playKey++;delegated=false;resumePosition=null;lastPosition=0;playParams='';previousQuality=null;
  pauseAudio();audio.removeAttribute('src');audio.load();playingDetails=null;
  if('mediaSession' in navigator)navigator.mediaSession.metadata=null;
  updateStream();
}
function play(id,group,opts={}){
  if(!get(id))return;
  const warm=upcoming?.id===id&&upcoming.media?.readyState>=1&&!upcoming.media.error&&!opts.prepared&&!opts.paused&&!opts.position&&upcoming.media;
  if(warm)upcoming.media=null;
  cancelPreload();
  clearQQHelp();rangeRestarted=false;activeBackoff=null;
  cancelHandover();
  if(requestedLyrics?.song!==id)requestedLyrics=null;
  if(sourceSheet)closeSource(false,true);
  lockedRecording=opts.manualSource?id:'';
  sourceReturn=opts.rollback||null;
  const standby=current?.id===id&&!audio.getAttribute('src')&&lyricSource===id;
  const pinned=displayedLyric&&lyricChoices.get(id)===displayedLyric&&!lyricAbort&&
    shownLyricProvider()===get(displayedLyric)?.source;
  if(!standby&&!pinned)clearLyrics();
  else lyricSource=id;
  if(current?.id!==id)setSurface($('notice'),false);
  const retry=!opts.restoring&&owner&&audio.error&&current?.id===id&&id.startsWith('s-');
  if(group){
    queue=[...new Set(group)].filter(x=>db.has(x));
    if(!opts.sameQueue){playNext=[];removedSong=null}
  }
  syncNext(id);
  if(!queue.includes(id))queue.push(id);
  current=get(id);failedOnce=false;playKey++;
  playingDetails=null;delegated=false;previousQuality=opts.previousQuality;
  if(pinned)checkTranslation();
  if(!opts.keepQuality)temporaryQuality='';
  const take=opts.take||(opts.qualityChange?new URLSearchParams(playParams).get('take'):null);
  playParams=playbackQuery(current,take,undefined,opts.autoTarget);resumePosition=opts.position??null;lastPosition=resumePosition||0;
  if(opts.prepared)playParams=opts.prepared.query;
  else if(retry||owner&&id.startsWith('s-')&&opts.manualSource&&opts.fresh)setRetry('manual');
  wantPlayback=!opts.paused;
  if(warm){
    renditionStart=performance.now();adoptRendition(warm);
    warm.onloadedmetadata();
    // A decoder may need the next range before it can fire "playing".
    loadDetails();
    if(wantPlayback)startAudio();
  }else if(opts.prepared)adoptRendition(opts.prepared.audio);
  else loadRendition('/api/audio/'+id+playParams);
  if(opts.qualityChange){controlButtons();progress();updateStream();paintDockLine()}
  else player();
  syncTrackStates();
  if(!$('stage').hidden)loadLyrics();
  if(opts.prepared){
    if(audio.paused)audio.onloadedmetadata();
    else audio.onplaying();
  }
  if('mediaSession' in navigator){
    navigator.mediaSession.metadata=new MediaMetadata({title:current.title,artist:current.artist,album:current.album,
      artwork:[{src:new URL(artworkURL(current.cover),location.href).href}]});
  }
}
async function startAudio(smooth=false){
  wantPlayback=true;
  // A pending status or grant owns the next load. Only change its play intent.
  if(recoveryKey===playKey)return controlButtons();
  const key=playKey;
  if(audio.readyState<3)waitingForAudio();
  if(smooth){
    clearInterval(fadeTimer);
    if(audio.paused)applyVolume(0);
    controlButtons();
  }
  try{
    await audio.play();
    if(smooth&&key===playKey&&wantPlayback&&!audio.paused)fadeTo(1);
  }catch(e){if(key===playKey&&e.name==='NotAllowedError'){wantPlayback=false;clearWaiting();controlButtons();discovery.endPlay();toast('请点一下播放按钮继续')}}
}
function playFromHere(position){
  play(current.id,null,{position,keepQuality:true,manualSource:lockedRecording===current.id,fresh:true});
}
function toggle(){
  if(!current)return;
  if(!playbackPaused())return fadePause();
  if(audio.error&&recoveryKey!==playKey)return playFromHere(playbackPosition());
  if(!audio.getAttribute('src'))return playFromHere(resumePosition);
  startAudio(true);
}
function canReplaceAudio(){
  return !failedOnce&&lockedRecording!==current.id&&playParams.includes('fallback=1');
}
function adjacent(dir,ended=false){
  if(!current||!queue.length)return;
  syncNext(current.id);
  if(dir===1&&playNext.length)return playNext[0];
  const i=queue.indexOf(current.id);
  let n=i+dir;
  if(ended&&loop===2)n=i;
  else if(random&&queue.length>1){
    if(dir===1&&upcoming&&upcoming.id!==current.id&&queue.includes(upcoming.id))return upcoming.id;
    n=(i+1+Math.floor(Math.random()*(queue.length-1)))%queue.length;
  }
  else if(ended&&n>=queue.length&&loop===0)return;
  return queue[(n+queue.length)%queue.length];
}
function step(dir,ended=false){
  const next=adjacent(dir,ended);
  if(!next)return;
  if(ended&&next===current.id)play(next,null,{keepQuality:true,manualSource:lockedRecording===next});
  else play(next);
}
function beginRecovery(){
  // A transport retry invalidates old callbacks, but keeps confirmed preview restrictions.
  const preview=previewKey===playKey||playingDetails?.preview||shortMedia(),restoring=restoredPreviewKey===playKey;
  recoveryKey=++playKey;playingDetails=null;
  if(preview)notePreview(playKey,restoring);
  return playKey;
}
async function skipSample(){
  const key=beginRecovery(),track=current,position=playbackPosition();
  clearInterval(fadeTimer);audio.pause();clearLyrics();resumePosition=position;
  if(canReplaceAudio()){
    failedOnce=true;delegated=false;
    const info=await recoveryRequest(key);
    if(key!==playKey||!info)return;
    setRetry(info.source);
    toast('当前来源只返回短试听，正在换源');
    return retryRendition('/api/audio/'+track.id+playParams);
  }
  if(restoreQuality()||restoreRecording())return;
  stopMedia();toast('已跳过不足 60 秒的试听，可在筛选中调整');
}
function shortMedia(track=current,media=audio){
  return track?.id.startsWith('s-')&&Number.isFinite(media.duration)&&media.duration>0&&media.duration<60&&
    (!track.duration||track.duration>=60||track.preview);
}
function reconcilePreview(){
  if(playingDetails?.preview||shortMedia())return notePreview(playKey);
  if(playingDetails&&playingDetails.source!==current.source)return checkTranslation();
  if(restoredPreviewKey===playKey&&playingDetails?.preview===false&&!playingDetails.failed&&
     Number.isFinite(audio.duration)&&audio.duration>=60){
    restoredPreviewKey=previewKey=undefined;checkTranslation();
  }
}
audio.onloadedmetadata=()=>{
  applySpeed(audio);
  if(owner&&prefs.short&&shortMedia()){skipSample();return}
  if(shortMedia())checkTranslation();
  if(resumePosition!==null)requestSeek(resumePosition);
  updateStream();
  if(!wantPlayback){
    loadDetails();
    if(prefs.dockLyrics&&$('stage').hidden&&!lyricSource)loadLyrics();
  }
};
audio.onloadeddata=()=>{
  if(audio.readyState>=2&&!audio.error&&!(owner&&prefs.short&&shortMedia())){previousQuality=null;sourceReturn=null}
};
audio.onseeked=finishSeek;
audio.onplay=audio.onpause=()=>{
  if(audio.paused){freshTransfer=false;clearWaiting();bandwidth.resetWindow()}
  controlButtons();syncTrackStates();document.body.classList.toggle('playing',!audio.paused);lyricFollow.schedule();
};
let guestHistoryWarning=false;
audio.onplaying=()=>{
  const t=current;
  if(!t||leaving||owner&&prefs.short&&shortMedia())return;
  if(!streamStarted)reportQQ('playing');
  finishWaiting();
  streamStarted=true;
  historyIds=[t.id,...historyIds.filter(x=>x!==t.id)].slice(0,100);
  if(owner){
    if(lastReported!==t.id){
      lastReported=t.id;
      request('history',{id:t.id}).catch(()=>{if(lastReported===t.id)lastReported=''});
    }
  }else{
    const stored=save('history',historyIds);
    if(!stored&&!guestHistoryWarning)toast('最近播放无法保存，新的记录仅在本页保留');
    guestHistoryWarning=!stored;
  }
  if(view==='history')syncPersonalRows(historyIds);
  loadDetails();
  if(prefs.dockLyrics&&$('stage').hidden&&!lyricSource)loadLyrics();
};
let detailsKey,activeBackoff;
async function readActive(params,signal){
  // A decoder error can follow a stall and start a second recovery for the same play.
  if(activeBackoff?.until>Date.now())throw activeBackoff.error;
  const key=playKey;
  try{return await request('active/'+current.id+params,undefined,false,signal)}
  catch(error){
    if(key===playKey&&(error.status===429||error.backoff)){
      const until=Date.now()+(error.retryMs||30000);
      if(!activeBackoff||until>activeBackoff.until)activeBackoff={error,until};
    }
    throw error;
  }
}
function reopenFile(){
  resumePosition=playbackPosition();
  loadRendition('/api/audio/'+current.id+playParams);
}
async function loadDetails(){
  const t=current,key=playKey;
  if(!t||playingDetails||leaving||key===detailsKey)return;
  detailsKey=key;
  const warm=audio.src.includes('preload=')&&audio.src;
  try{
    const params=warm?new URL(warm).search:playParams;
    const info=await readActive(params,warm?AbortSignal.timeout?.(3000):undefined);
    if(key!==playKey||warm&&audio.src!==warm)return;
    playingDetails={...info,preview:shortMedia()||info.preview};
    reconcilePreview();
    if(streamStarted)measureSupply();
    if(playingDetails.preview||info.failed){forgetInspection(t.id);staleLevels=t.id}
    updateStream();
    if(sourceSheet?.mode==='audio'&&sourceSheet.id===t.id)drawSourceSheet(sourceSheet.message,sourceSheet.busy);
    const rate=bitrate();
    if(t.source==='qq'&&(info.source!=='qq'||highTier(qualityFor())&&standardRate(rate)))
      checkQQPlayback(t.id,info.reason);
    if(current?.id.startsWith('s-')&&['lossless','hires'].includes(qualityFor())&&['MP3','AAC','Ogg'].includes(info.format))
      toast('已选'+qualityLabels[qualityFor()]+'，平台实际返回 '+info.format+(bitrate()?' · 约 '+bitrate()+' kbps':''));
    if(key===playKey){
      if(info.source!==t.source&&(!rangeRestarted||info.source!==lyricStream?.source))toast('已自动切换到'+sources[info.source]+'的同名版本');
      followLyricStream();
    }
  }catch(err){
    if(warm&&key===playKey&&!leaving&&audio.src===warm&&!playingDetails){
      if(err.status===429||err.backoff){stopFailedPlayback();toast('播放服务繁忙，请稍后重试')}
      else reopenFile();
    }
  }finally{if(detailsKey===key)detailsKey=undefined}
};
function mayDelegate(){
  return owner&&/AppleWebKit/.test(navigator.userAgent)&&!/(Chrome|Chromium|CriOS)/.test(navigator.userAgent);
}
async function delegateRendition(attempt,load=loadRendition){
  delegated=true;
  const reply=await recoveryRequest(attempt,true);
  if(attempt===playKey&&reply)load('/api/audio/'+current.id+playParams+'&grant='+reply.grant);
}
function refuseReopen(status){
  if(owner&&streamStarted&&canReplaceAudio()){
    // A delegated player needs a new grant for the switch itself. Its
    // first cookie-less request would otherwise see the old refusal again.
    failedOnce=true;
    setRetry(status.source||current.source);
    if(delegated&&mayDelegate())return delegateRendition(playKey,retryRendition);
    delegated=false;
    return retryRendition('/api/audio/'+current.id+playParams);
  }
  if(restoreRecording())return;
  if(['missing','resolve','slow'].includes(status.reason)&&restoreQuality())return;
  playbackFailure(status.ref,status.reason,status.source);
}
function stopFailedPlayback(){
  recoveryKey=null;pauseAudio();
  if(!audio.error){audio.removeAttribute('src');audio.load()}
  discovery.endPlay();
  updateStream();
}
async function recoveryRequest(key,grant=false){
  const signal=AbortSignal.timeout?.(3500);
  try{return grant?await request('delegate'+playParams,{id:current.id},false,signal):await readActive(playParams,signal)}
  catch(err){
    if(key!==playKey)return;
    // A failed site request says nothing about a provider's authorization.
    stopFailedPlayback();
    toast(signal?.aborted?'恢复播放连接超时，请稍后重试':err.status===429?'播放请求较多，请稍后再试':
      err.status?'播放服务暂不可用，请稍后重试':'连接中断，请稍后重试');
  }
}
function playbackFailure(ref,reason,source=current.source){
  stopFailedPlayback();
  if(!current.id.startsWith('s-'))return toast('无法播放这份音频，请检查文件或格式');
  const fixed=lockedRecording===current.id||playParams.includes('fallback=0');
  const suffix=owner&&/^[a-f0-9]{12}$/.test(ref)?' · '+ref:'';
  if(owner&&source==='qq'){
    const detail={timeout:'连接超时',limited:'正在限流',denied:'未允许本次播放',resolve:'未返回播放地址',slow:'获取播放地址过慢',
      network:'连接中断',missing:'暂时无法提供本曲',upstream:'服务暂不可用',invalid:'返回的音频无效'}[reason];
    toast('QQ 音乐'+(detail||'暂时无法播放')+(fixed?'，请重试或切换音源':'，请稍后重试')+suffix);
    checkQQPlayback(current.id,reason,suffix);
  }else if(owner&&source!==current.source&&Object.hasOwn(sources,source)){
    toast(sources[source]+'暂时无法播放，请重试或切换音源'+suffix);
  }else toast((fixed?'所选音源暂不可用，请重试或切换音源':'暂时没有找到可播放的同名版本，请换一首试试')+suffix);
}
audio.onerror=async()=>{
  if(!current||!audio.getAttribute('src'))return;
  cancelPreload();
  if(audio.src.includes('preload='))return reopenFile();
  if(audio.error?.code!==1)reportQQ(navigator.onLine===false?'offline':
    audio.error?.code===3?'invalid':audio.error?.code===2?'network':'unavailable');
  clearWaiting();
  cancelHandover();
  resumePosition=playbackPosition()||null;
  const attempt=beginRecovery();
  controlButtons();updateStream();
  let status;
  if(owner&&current.id.startsWith('s-')){
    status=await recoveryRequest(attempt);
    if(attempt!==playKey||!status)return;
    if(status.preview)notePreview(attempt);
  }
  // WebKit's first cookie-less read says nothing about a recording's tiers.
  const restart=status?.restart&&!rangeRestarted;
  const rejected=status?.failed||status?.ref;
  if(!status?.noRetry&&!restart&&(!rejected||playParams.includes('retry=manual'))&&
     mayDelegate()&&!delegated&&playParams.includes('scope=owner'))return delegateRendition(attempt);
  forgetInspection(current.id);staleLevels=current.id;
  if(restart&&!status.noRetry)return restartStream();
  clearLyrics();
  if(status?.noRetry)return refuseReopen(status);
  if(rejected){
    if(restoreQuality()||restoreRecording())return;
    return playbackFailure(status.ref,status.reason,status.source);
  }
  if(owner&&current.id.startsWith('s-')&&canReplaceAudio()){
    failedOnce=true;delegated=false;
    setRetry(status?.source||current.source);
    retryRendition('/api/audio/'+current.id+playParams);return;
  }
  if(restoreQuality()||restoreRecording())return;
  playbackFailure();
};
audio.onended=()=>{clearWaiting();cancelHandover();if(timerEnd===-1||timerEnd>0&&Date.now()>=timerEnd){setSleep('off');updateSleep();toast('定时已结束');return}if(wantPlayback)step(1,true)};
audio.ontimeupdate=()=>{
  if(waitingSince!==undefined&&audio.readyState>=3&&!audio.seeking&&audio.currentTime>lastPosition)finishWaiting();
  if(audio.readyState>=1&&!audio.error&&!audio.seeking&&resumePosition===null)lastPosition=audio.currentTime;
  progress();
  if(prefs.preload)preloadAudio();
};
audio.ondurationchange=()=>{
  progress();
  // The preceding stream's duration may still be visible before loadedmetadata.
  if(shortMedia())checkTranslation();
  else if(restoredPreviewKey===playKey&&audio.readyState>=1)reconcilePreview();
};
$('seek').oninput=e=>{
  if(!current)return;
  const ratio=e.target.value/1000;paint(e.target);
  if(!audio.getAttribute('src'))playFromHere();
  if(Number.isFinite(audio.duration))requestSeek(audio.duration*ratio);
  else if(current.duration)requestSeek(current.duration*ratio);
  else {const key=playKey;audio.addEventListener('loadedmetadata',()=>{if(key===playKey)requestSeek(audio.duration*ratio)},{once:true})}
  scrollUntil=0;
};
function syncVolume(){
  const muted=audio.muted||!volumeLevel,volume=$('volume');
  volume.value=muted?0:Math.round(volumeLevel*100);paint(volume);
  const mute=$('tools').querySelector('[data-do="mute"]');
  const label=muted?'取消静音':'静音';
  if(mute.title===label)return;
  updateGlassLabel(mute,icon(muted?'mute':'volume',19));
  mute.title=label;mute.setAttribute('aria-label',label);
}
$('tools').oninput=e=>{
  if(e.target.id!=='volume')return;
  volumeLevel=e.target.value/100;applyVolume(gain);audio.muted=false;save('volume',volumeLevel);syncVolume();
};
// Only labelled production roles count as credits. Ordinary lyrics containing
// a colon and titles without a role stay on the sung timeline.
const creditLine=/^(?:作词|作曲|作词作曲|词曲|词|曲|填词|编曲|制作人|制作|编制|监制|出品人?|发行|策划|人声(?:录音|编辑)?|录音(?:师|室|棚)?|母带(?:处理|工程师)?|混音(?:师|工程师)?|混录|演唱|原唱|演奏|和声(?:编写|编配)?|鼓|弦乐(?:编写|编配)?|贝斯|钢琴|键盘|吉他|电吉他|木吉他|音乐总监|统筹|OP|SP|作詞|編曲|lyrics?(?: by)?|music by|arranged by|produced by|mixed by|mastered by|vocals?|guitar|bass|piano|drums)\s*[:：]\s*\S/iu;
const kanaOrHangul=/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
const han=/\p{Script=Han}/u;
const foreignLine=text=>!creditLine.test(text)&&(kanaOrHangul.test(text)||!han.test(text)&&/\p{L}/u.test(text));
function parseLrc(lrc,orderedReadings){
  const groups=new Map(),offset=Number(lrc.match(/\[offset:([+-]?\d+)\]/i)?.[1]||0)/1000;
  for(const row of lrc.split(/\r?\n/)){
    const text=row.replace(/\[\d+:\d+(?:[.:]\d+)?\]/g,'').replace(/<\d+:\d+(\.\d+)?>/g,'').trim();
    if(!text)continue;
    for(const m of row.matchAll(/\[(\d+):(\d+)(?:[.:](\d+))?\]/g)){
      const at=Math.max(0,Number(m[1])*60+Number(m[2])+Number('0.'+(m[3]||'0'))-offset);
      if(!Number.isFinite(at))continue;
      if(!groups.has(at))groups.set(at,new Set());
      groups.get(at).add(text);
    }
  }
  // Bilingual LRC often puts translations on another row at the exact
  // same time. Keep one seek target and the first non-credit as its lead.
  const lines=[];
  for(const [at,group] of groups){
    const text=[...group].find(s=>!creditLine.test(s))||group.values().next().value;
    group.delete(text);
    // Providers may insert a phonetic reading between the original and
    // Chinese. A second voice or a production credit is not a translation.
    let translation;
    if(group.size&&foreignLine(text)){
      const [reading,after]=group;
      translation=[...group].find(s=>!creditLine.test(s)&&han.test(s)&&!kanaOrHangul.test(s));
      if(translation){
        if(orderedReadings&&after===translation&&kanaOrHangul.test(text)&&!creditLine.test(reading)&&
          /\p{Script=Latin}/u.test(reading)&&!han.test(reading)&&!kanaOrHangul.test(reading))group.delete(reading);
        group.delete(translation);
      }
    }
    lines.push({time:at,text,translation,secondary:[...group]});
  }
  return lines.sort((a,b)=>a.time-b.time);
}
const lyricLead=cue=>prefs.lyricMode==='translation'&&cue.translation||cue.text;
function lyricContent(cue){
  const {secondary,translation}=cue;
  const extras=translation&&prefs.lyricMode==='translation'?[]:
    translation&&prefs.lyricMode==='both'?[translation,...secondary]:secondary;
  const detail=extras.map(value=>'<small dir="auto">'+esc(value)+'</small>').join('');
  return esc(lyricLead(cue))+detail;
}
function lyricRow(cue,i){
  const role=creditLine.test(cue.text)?' class="credit"':'';
  return '<button dir="auto" tabindex="'+(i?-1:0)+'" data-do="line:'+i+'"'+role+'>'+lyricContent(cue)+'</button>';
}
function renderLyrics(){
  if(!verses.length)return;
  lyricFollow.translation();
  lyricFollow.reset();
  $('verses').innerHTML=verses.map(lyricRow).join('');
  paintLyricSource();
  syncLyrics(true);
  checkTranslation();
}
let lyricSource='',lyricStream,lyricAbort,lyricRetryAt=0;
function cancelLyrics(){
  lyricAbort?.abort();lyricAbort=null;lyricKey++;
  translationCheck?.controller?.abort();translationCheck=null;
}
function clearLyrics(){
  cancelLyrics();lyricSource=displayedLyric=lyricProvider='';lyricStream=supplement=null;lyricRetryAt=0;
  lyricFollow.translation();
  lyricFollow.reset();
  verses=[];activeLine=-1;scrollUntil=0;$('verses').replaceChildren();$('verses').tabIndex=0;
  paintDockLine();paintLyricSource();
}
let heartMotion,clipMotion;
function heartPosition(){
  if(canAnimate()&&stageUI.hidden)return $('now').querySelector('[data-do^="like:"]')?.getBoundingClientRect().left;
}
function moveHeart(before){
  heartMotion?.cancel();clipMotion?.cancel();
  if(!before)return;
  const like=$('now').querySelector('[data-do^="like:"]');
  const shift=like&&before-like.getBoundingClientRect().left;
  if(Math.abs(shift)>1){
    const timing={duration:340,easing:'cubic-bezier(.22,.8,.23,1)'};
    heartMotion=like.animate([{translate:shift+'px 0'},{translate:'0 0'}],timing);
    if(shift<0)clipMotion=$('now').querySelector('.meta').animate([{clipPath:'inset(0 '+(-shift)+'px 0 0)'},{clipPath:'inset(0)'}],timing);
  }
}
function paintDockLine(){
  const line=$('now').querySelector('.dockLine');
  if(!line)return;
  const cue=verses[activeLine];
  const text=prefs.dockLyrics&&lyricSource===current?.id&&cue&&!creditLine.test(cue.text)?lyricLead(cue):'';
  if(line.textContent===text&&line.hidden===!text)return;
  const animate=canAnimate()&&stageUI.hidden;
  const before=heartPosition();
  line.hidden=!text;line.previousElementSibling.hidden=!!text;
  const lyric=document.createElement('span');
  lyric.textContent=text;line.replaceChildren(lyric);
  updateDockMotion();
  const shown=text?line:line.previousElementSibling;
  if(animate){
    moveHeart(before);
    for(const motion of shown.getAnimations())motion.cancel();
    shown.animate([{opacity:.18,translate:'0 3px'},{opacity:1,translate:'0 0'}],{duration:230,easing:'ease-out'});
  }
}
function updateDockLyrics(){
  if(!prefs.dockLyrics&&stageUI.hidden){
    // Keep completed lyrics and retry windows until the recording changes.
    if(lyricAbort)clearLyrics();
    else paintDockLine();
  }
  else if(current&&audio.getAttribute('src'))loadLyrics();
}
function followLyricStream(){
  // An in-flight lookup can already belong to the replacement, or be a manual choice.
  const active=playingDetails?.source;
  if(!active||lyricAbort||lyricChoices.has(current.id)||lyricRetryAt>Date.now())return false;
  // A failed primary returns no provider. A lookup after playing used this take.
  if(lyricStream?.play===playKey)lyricStream.source||=active;
  if(active===(lyricStream?.source||current.source))return false;
  if(!stageUI.hidden||prefs.dockLyrics)loadLyrics(true);
  else clearLyrics();
  return true;
}
async function loadLyrics(force=false){
  if(!current||leaving)return;
  if(!force&&lyricSource===current.id&&(!lyricRetryAt||Date.now()<lyricRetryAt)){syncLyrics(true);checkTranslation();return}
  const selection=requestedLyrics?.song===current.id?requestedLyrics:null;
  const retained=lyricSource===current.id&&displayedLyric;
  if(!retained)clearLyrics();
  else cancelLyrics();
  // Recovery advances playKey before replacing the old stream.
  const stream={source:playingDetails?.source,play:streamStarted&&recoveryKey!==playKey?playKey:null};
  lyricSource=current.id;
  lyricAbort=new AbortController();lyricRetryAt=0;
  const seq=lyricKey,id=current.id;
  if(!retained)$('verses').textContent='…';
  const found=await findLyrics(current,lyricAbort.signal,selection);
  if(seq!==lyricKey||id!==current?.id||leaving)return;
  lyricAbort=null;
  if(selection&&selection===requestedLyrics)requestedLyrics=null;
  const busy='歌词服务繁忙，请稍后重试';
  lyricRetryAt=found?.retryAt||0;
  if(found?.busy&&retained){paintLyricSource();toast(busy);return}
  if(!found?.id&&!found?.busy&&selection){
    paintLyricSource();toast('这个来源暂无歌词');
    if(retained)return followLyricStream();
    return loadLyrics(true);
  }
  if(found?.id&&selection)setLyricChoice(id,selection.id);
  if(!lyricChoices.has(id)){
    stream.source||=found?.stream;
    lyricStream=stream;
    if(followLyricStream())return;
  }
  displayedLyric=found?.id||'';
  lyricProvider=found?.provider||'';
  supplement=null;
  verses=found?.lines||[];activeLine=-1;
  $('verses').tabIndex=verses.length?-1:0;
  if(verses.length)return renderLyrics();
  paintLyricSource();
  lyricFollow.reset();
  $('verses').innerHTML=`<p>${esc(found?.busy?busy:found?.text||'纯音乐 · 暂无歌词')}</p>`;
  $('verses').scrollTop=0;paintDockLine();
}
function syncLyrics(force=false){
  if(!verses.length)return;
  const position=playbackPosition()+.09+prefs.offset;
  let lo=0,hi=verses.length;
  while(lo<hi){
    const mid=(lo+hi)>>1;
    if(verses[mid].time<=position)lo=mid+1;else hi=mid;
  }
  const index=lo-1,prior=activeLine;
  if(!force&&index===activeLine){
    if(!audio.paused&&!$('stage').hidden)lyricFollow.schedule();
    return;
  }
  activeLine=index;
  paintDockLine();
  const v=$('verses'),el=v.children[index];
  const old=v.querySelector('.active');
  if(old!==el){
    old?.classList.remove('active');old?.removeAttribute('aria-current');
    el?.classList.add('active');el?.setAttribute('aria-current','true');
  }
  lyricFollow.sync(index,prior,force||audio.seeking||resumePosition!==null);
}
// lyric motion module
function closePanels(immediate=false){
  closePlayerMenu(false,immediate);closeChoice(false,immediate);closeSource(false,immediate);hideQuality(false,immediate);hideDialog(immediate);setMenu(false);hideQueue(false,immediate);
}
function popup(title,content){
  closePanels(true);delete modal.dataset.panel;modal.setAttribute('aria-labelledby','sheetName');
  modal.innerHTML=`<div class="heading"><h2 id="sheetName">${esc(title)}</h2>${btn('close','关闭','close')}</div>${content}`;
  modal.scrollTop=0;setSurface(modal,true);
}
function option(action,label,ico){return `<button class="option" data-do="${action}">${icon(ico,19)}${esc(label)}</button>`}
function more(id,button,last=false){
  const t=get(id),mine=lists.find(l=>l.id===view);
  if(!t)return;
  const quick=(current?.id!==id?option('enqueue:'+id,'下一首播放','queue'):'')+option('addTo:'+id,'添加到歌单','plus');
  const tools=sourceButtons(t,true)+(owner?(!t.saved?option('save:'+id,'加入私人曲库','library'):'')+
     (canDownload()&&!t.preview?option('download:'+id,'下载歌曲','download'):'')+
      (isAdmin?option('visibility:'+id,t.public?'转为私人曲目':'加入公开精选',t.public?'lock':'radio'):''):'');
  const remove=(mine?.ids.includes(id)?option('unlist:'+id,'从这张歌单移除','close'):'')+
    (owner&&t.saved&&t.source!=='studio'?option('remove:'+id,'从曲库移除','trash'):'');
  if(button?.closest('dialog')){
    hideDialog(true);
    const root=isShown(stageUI)?sleeve:$('content');
    button=root.querySelector('[data-do="more:'+CSS.escape(id)+'"]');
  }
  if(button?.isConnected)openPlayerMenu(button,'更多操作',[quick,tools,remove],last);
}
async function change(id,action,value,origin=modal.firstElementChild){
  await request('track',{id,action,value});
  if(leaving)return;
  if(origin&&modal.contains(origin))hideDialog();
  if(action==='remove'){
    if(upcoming?.id===id)cancelPreload();
    db.delete(id);queue=queue.filter(x=>x!==id);playNext=playNext.filter(x=>x!==id);results=results.filter(x=>x.id!==id);
    if(current?.id===id){
      stopMedia();current=null;temporaryQuality='';
      if(isShown(stageUI))stage(false,false,true,{preserveDialog:true});
    }
  }
  await refresh();
}
const pendingLikes=new Set();
async function like(id){
  if(pendingLikes.has(id)||!get(id))return;
  const yes=!likes.includes(id),account=viewer,revision=coverRevision;
  if(owner){
    pendingLikes.add(id);
    let result;
    try{result=await request('track',{id,action:'like',value:yes})}
    finally{pendingLikes.delete(id)}
    if(leaving||viewer?.id!==account.id||!get(id))return;
    const track=get(id);
    if(!track.saved){
      if(typeof result.preview==='boolean'){
        basePreview.set(track,result.preview);
        if(revision!==coverRevision&&!recordingGroups.has(id))track.preview=result.preview;
      }
      track.saved=true;
      if(!library.some(t=>t.id===id))library.push(track);
      for(const el of document.querySelectorAll('[data-track="'+CSS.escape(id)+'"] :is(.src,.phoneSource)')){
        el.innerHTML=rowSource(track,!!el.closest('.track').querySelector('.sourceChip'));
      }
      for(const el of document.querySelectorAll('.sourceChip[data-song="'+CSS.escape(id)+'"]')){
        const byline=el.closest('.track').querySelector('.meta small');
        if(!byline.querySelector('.privateTrack'))byline.lastElementChild.insertAdjacentHTML('beforebegin',privacyMark(track));
        el.setAttribute('aria-label',chipLabel(track,Number(el.dataset.count)));
      }
      if(view==='library')syncPersonalRows(library.map(t=>t.id).reverse());
    }
  }
  const next=likes.filter(x=>x!==id);if(yes)next.unshift(id);
  if(!owner)saveGuest('likes',next);
  likes=next;
  const label=yes?'取消喜欢':'喜欢';
  for(const el of document.querySelectorAll('[data-do="like:'+CSS.escape(id)+'"]')){
    el.classList.toggle('liked',yes);el.title=label;el.setAttribute('aria-label',label);
    el.innerHTML=icon('heart',20,yes);
    el.classList.toggle('celebrate',yes&&canAnimate());
  }
  if(view==='likes')syncPersonalRows(likes);
  toast(yes?'已添加到我喜欢的':'已取消喜欢');
}
function saveGuestLists(next){
  saveGuest('lists',next);
  lists=next;pruneListHistory();shell();render();
}
async function updateList(data,opener){
  const panel=modal.firstElementChild;
  const active=()=>!leaving&&isShown(modal)&&panel&&modal.contains(panel);
  const index=data.track?visible.findIndex(t=>t.id===data.track):-1;
  const neighbors=index<0?[]:[visible[index+1]?.id,visible[index-1]?.id].filter(Boolean);
  let committed=false;
  try{
    if(owner){
      await request('lists',data);committed=true;
      if(!leaving)await refresh();
    }else if(!data.id)saveGuestLists([...lists,{id:'p-'+crypto.randomUUID(),name:data.name,ids:[]}]);
    else if(!data.name&&!data.track)saveGuestLists(lists.filter(l=>l.id!==data.id));
    else saveGuestLists(lists.map(l=>{
      if(l.id!==data.id)return l;
      if(data.name)return {...l,name:data.name};
      return {...l,ids:l.ids.filter(x=>x!==data.track)};
    }));
  }catch(error){
    if(opener){
      if(!leaving)toast(committed?'歌单已更新，刷新页面后查看':error.message);
      return false;
    }
    if(!active())return false;
    if(committed){hideDialog();toast('歌单已更新，刷新页面后查看');return false}
    if(modal.querySelector('form'))throw error;
    formError(modal,error.message);return false;
  }
  if(opener){
    if(leaving)return false;
    toast('已从歌单移除',true);
    // A row can disappear during refresh. Only transfer focus when the
    // listener has not already moved on to a different control or panel.
    if(opener.closest('.stageMeta')||modal.open||menuTrigger||
       document.activeElement!==document.body&&document.activeElement!==opener)return true;
  }else{
    if(!active())return false;
    modal.close();
  }
  if(index>=0&&view===data.id){
    const neighbor=neighbors.map(key=>$('content').querySelector('.track:not([hidden]) [data-do="more:'+CSS.escape(key)+'"]')).find(Boolean);
    const target=neighbor||$('content').querySelector('.localSearch:not([hidden]) input,[data-do=fillList]');
    target?.focus({preventScroll:true});target?.scrollIntoView({block:'nearest'});
  }
  return true;
}
function listEditor(list,track){
  const form=`<form id="newList"><label>歌单名<input autofocus required maxlength="48" name="name" placeholder="输入歌单名" value="${esc(list?.name)}"></label><button type="submit" class="pill primary">${list?'保存':track?'创建并添加':'创建'}</button></form>`;
  if(track&&get(track))songSheet(get(track),form,{title:'新建歌单',back:'addTo:'+track});
  else popup(list?'重命名歌单':'新建歌单',form);
  if(list){$('newList').dataset.list=list.id;$('newList').elements.name.select()}
  if(track)$('newList').dataset.track=track;
}
function login(trigger){accountMenu(trigger)}
function upload(){
  popup('本地补录',`<form id="upload"><label>音频文件<input name="file" type="file" required accept=".mp3,.m4a,.aac,.flac,.ogg,.wav"></label><label>歌名<input name="title" required maxlength="120"></label><label>歌手<input name="artist" maxlength="120"></label><label>同步歌词（可选）<input name="lyrics" type="file" accept=".lrc,.txt"></label><button class="pill primary">加入私人曲库</button></form>`);
  $('upload').elements.file.onchange=e=>{$('upload').elements.title.value=e.target.files[0]?.name.replace(/\.[^.]+$/,'')||''};
}
async function attachLyrics(track,file){
  const saveLyrics=async()=>request('track',{id:track.id,action:'lyrics',value:await file.slice(0,120000).text()});
  try{await saveLyrics();return true}catch{
    if(leaving)return false;
    if(modal.open)return toast('音频已加入私人曲库，歌词未保存');
    popup('音频已加入私人曲库',`<p class="error" role="alert">《${esc(track.title)}》的歌词未保存</p>
      <button class="pill primary" id="retryLyrics">重试歌词</button>`);
    const button=$('retryLyrics');
    button.onclick=async()=>{
      button.disabled=true;
      try{
        await saveLyrics();
        if(button.isConnected)modal.close();
        toast('歌词已保存');
      }catch(error){
        if(button.isConnected)modal.querySelector('.error').textContent='歌词未保存，'+error.message;
      }finally{button.disabled=false}
    };
    return false;
  }
}
async function submit(e){
  e.preventDefault();
  const f=e.target,fields=Object.fromEntries(new FormData(f)),submit=f.querySelector('button:not([type=button])');
  if(submit.disabled)return;
  markPending(submit,true);
  try{
    if(['register','login','editAccount','grantSource','importList'].includes(f.id))return await submitPersonal(f,fields);
    if(f.id==='newList'){
      const {track,list:id}=f.dataset,name=fields.name.trim();
      if(!name)throw Error('请填写歌单名');
      if(track)return await fileInList(track,undefined,name);
      if(!await updateList({id,name}))return;
      if(id)return toast('歌单已重命名');
      toast('歌单已创建');
    }
    if(f.id==='upload'){
      const {file,artist,title,lyrics}=fields;
      const tmp=new Audio(),url=URL.createObjectURL(file);
      const duration=await new Promise(resolve=>{
        const timer=setTimeout(()=>resolve(0),3000);
        tmp.onloadedmetadata=()=>{clearTimeout(timer);resolve(tmp.duration||0)};tmp.onerror=()=>{clearTimeout(timer);resolve(0)};tmp.src=url;
      });
      URL.revokeObjectURL(url);
      const t=await request('upload?'+new URLSearchParams({title,artist,duration,ext:file.name.split('.').pop().toLowerCase()}),file,true);
      // The audio is committed. Any follow-up error must leave no way to resubmit it.
      const foreground=modal.open&&modal.contains(f);
      f.reset();
      if(foreground)modal.close();
      try{await refresh()}catch{
        if(leaving)return;
        if(!db.has(t.id)){db.set(t.id,t);library.push(t)}
      }
      if(leaving)return;
      if(foreground&&!modal.open)go('library');
      if(!lyrics?.size||await attachLyrics(t,lyrics))toast('已加入私人曲库',true);
    }
  }finally{markPending(submit,false)}
}

async function action(code,trigger){
  if(code.startsWith('browse:'))return discoveryAction(code);
  const [act,id,extra]=code.split(':');
  switch(act){
  case 'back':if(at>0)go(trail[at-1].view,at-1);break;
  case 'forward':if(at<trail.length-1)go(trail[at+1].view,at+1);break;
  case 'menu':setMenu(true);break;
  case 'foldRail':foldRail();break;
  case 'preferences':showPreferences();break;
  case 'tab':showPreferences(id);break;
  case 'resetPrefs':resetPreferences();break;
  case 'quality':qualityPopup();break;
  case 'dismissSources':closeSource(true);break;
  case 'rematch':if(sourceSheet)await matchSources(sourceSheet,true);break;
  case 'autoTier':autoQuality();break;
  case 'speed':toggleSpeed();break;
  case 'onlyTier':if(qualitySheet?.tiers.length===1)selectQuality(qualitySheet.tiers[0]);break;
  case 'retryTiers':if(qualitySheet?.kind==='track')inspectQuality(qualitySheet);break;
  case 'change':editProfile(id);break;
  case 'register':register();break;
  case 'download':await musicBatch('download',[id],get(id).title);break;
  case 'downloadVisible':await musicBatch('download',visible.map(t=>t.id),lists.find(l=>l.id===view)?.name||'我的音乐');break;
  case 'downloadPart':{
    const part=Number(id);
    if(pendingBatch)await startDownload(pendingBatch.ids.slice(part*40,(part+1)*40),pendingBatch.title+' '+(part+1));
    break;
  }
  case 'clearHistory':confirmRemoval('清空最近播放？','将清空最近播放的 '+historyIds.length+' 条记录，音乐库和歌单会保留。','confirmClear','确认清空');break;
  case 'confirmClear':{
    const panel=modal.firstElementChild;
    try{if(owner)await request('history',{action:'clear'});else saveGuest('history',[])}
    catch(error){
      if(isShown(modal)&&modal.contains(panel))formError(modal,error.message);
      break;
    }
    if(leaving)break;
    historyIds=[];lastReported='';guestHistoryWarning=false;
    if(isShown(modal)&&modal.contains(panel))hideDialog();
    if(view==='history')render();break;
  }
  case 'refreshAccounts':if(!checking)await refreshAccounts(true);break;
  case 'checkQQ':if(owner)showPreferences('accounts');break;
  case 'connect':connectSource(id);break;
  case 'manual':if(id==='soda')manualAuth(id);break;
  case 'qr':await startQR(id);break;
  case 'unlink':unlinkSource(id);break;
  case 'disconnect':await disconnectSource(id);break;
  case 'close':if(isShown(queuePanel))hideQueue(true);else closePanels();break;
  case 'retryLibrary':location.reload();break;
  case 'account':login(trigger);recheck();break;
  case 'upload':upload();break;
  case 'logout':await request('logout',{});save('logout',Date.now());clearSession();break;
  case 'lastSlide':case 'nextSlide':case 'slide':
    changeSlide(act==='slide'?Number(id):(slide+(act==='lastSlide'?2:1))%3);break;
  case 'mix':go('mix'+slide);break;
  case 'hero':{const ids=mixes[slide].ids.filter(id=>get(id)?.public);
    if(ids.length)play(ids[0],ids);else toast('这张歌单还没有公开曲目');break}
  case 'all':case 'shuffleAll':{
    const ids=visible.map(t=>t.id);if(!ids.length)break;
    random=act==='shuffleAll';play(ids[random?Math.floor(Math.random()*ids.length):0],ids);break}
  case 'stage':stage(!isShown($('stage')));break;
  case 'lyricView':toggleLyrics();break;
  case 'collapse':stage(false);break;
  case 'expand':await toggleFullscreen();break;
  case 'toggle':toggle();break;
  case 'next':step(1);break;
  case 'prev':step(-1);break;
  case 'loop':case 'queueLoop':selectRepeat((loop+1)%3,act==='loop');break;
  case 'shuffle':case 'queueShuffle':random=!random;cancelPreload();controlButtons();if(act==='shuffle')toast(random?'随机播放':'已关闭随机播放');break;
  case 'mute':audio.muted=!audio.muted;if(!volumeLevel){volumeLevel=.65;applyVolume(gain);audio.muted=false}syncVolume();break;
  case 'queue':showQueue();break;
  case 'findQueue':findInQueue($('queueFind').parentElement.hidden);break;
  case 'resetQueueFind':case 'locateCurrent':findInQueue(false);break;
  case 'enqueue':requestNext(id);break;
  case 'prioritize':requestNext(id);break;
  case 'undoQueue':undoQueueRemoval();break;
  case 'dequeue':removeFromQueue(id);break;
  case 'line':{
    const line=verses[Number(id)];if(!line||!current)break;
    const time=Math.max(0,line.time-prefs.offset);scrollUntil=0;
    if(!audio.getAttribute('src'))playFromHere(time);
    else{requestSeek(time);if(playbackPaused())startAudio(true)}
    syncLyrics(true);break}
  case 'like':await like(id);break;
  case 'more':more(id,trigger);break;
  case 'save':await change(id,'save');toast('已加入私人曲库');break;
  case 'visibility':
    if(get(id).public){await change(id,'visibility',false);toast('已转为私人曲目')}
    else popup('加入公开精选',`<p>访客将能听到《${esc(get(id).title)}》。请确认你有权公开播放这首歌及其匹配版本。</p>${pill('publish:'+id,'确认公开','radio','primary')}`);
    break;
  case 'publish':await change(id,'visibility',true);toast('已加入公开精选');break;
  case 'remove':confirmRemoval('从曲库移除？','《'+get(id).title+'》将从曲库、喜欢和相关歌单中移除。'+(get(id).source==='local'?'同时删除这次补录的音频副本。':''),'confirmRemove:'+id,'确认移除');break;
  case 'confirmRemove':await removeRecording(id);break;
  case 'create':listEditor(null,id);break;
  case 'fillList':pickSongsForList();break;
  case 'findSongs':findSongs($('localFind')?.closest('.localSearch').hidden);break;
  case 'stopFinding':findSongs(false);break;
  case 'startSearch':closePanels(true);$('query').focus();$('query').select();break;
  case 'renameList':listEditor(lists.find(l=>l.id===view));break;
  case 'deleteList':{
    const list=lists.find(l=>l.id===view);
    if(list)confirmRemoval('删除歌单？','「'+list.name+'」将被删除，歌曲仍保留在音乐库。','confirmList:'+list.id,'确认删除');
    break;
  }
  case 'confirmList':if(view===id&&lists.some(l=>l.id===id)){
    if(await updateList({id,remove:true})&&view===id)go('library');
  }break;
  case 'addTo':playlistPicker(id);break;
  case 'put':await fileInList(extra,id);break;
  case 'unlist':await updateList({id:view,track:id,remove:true},trigger);break;
  }
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(b?.dataset.sourceMode)return showSources(b);
  if(sourceSheet&&!sourcePicker.contains(e.target))closeSource();
  if(b?.dataset.choice)return selectSource(b.dataset.choice);
  if(isShown($('qualityMenu'))&&!$('qualityMenu').contains(e.target)&&b?.dataset.do!=='quality')hideQuality();
  if(b?.dataset.do==='quality'){
    if(qualityAnchor!==b)hideQuality();
    qualityAnchor=b;
  }
  if(isShown(queuePanel)&&!queuePanel.contains(e.target)&&b?.dataset.do!=='queue')hideQueue();
  if(!b||b.matches('.platformCheck [data-glass-host]'))return;
  if(b.closest('.prefTabs,.browseTabs'))b.focus({preventScroll:true});
  const d=b.dataset;
  if(d.view)go(d.view);
  else if(d.play)play(d.play,visible.map(t=>t.id));
  else if(d.jump)play(d.jump);
  else if(d.do&&!b.hasAttribute('data-menu-trigger')&&b.ariaDisabled!=='true')action(d.do,b).catch(e=>toast(e.message));
});
document.addEventListener('keydown',e=>{
  if(modal.open||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('.collectionFilters,#batchConfirm'))return;
  if(sourceSheet&&e.key==='Escape'){closeSource(true);return}
  if(sourceSheet)return;
  if(isShown($('qualityMenu'))&&qualityKey(e))return;
  if(e.key==='Escape'){
    if(!$('queue').hidden||document.body.classList.contains('menu'))closePanels();
    else if(isShown(stageUI)&&(document.fullscreenElement||document.webkitFullscreenElement)){e.preventDefault();toggleFullscreen()}
    else if(isShown($('stage'))&&scrollUntil){e.preventDefault();lyricFollow.follow()}
    else if(isShown($('stage')))stage(false);
    else if(e.target!==$('query')&&discovery.escapeSelection())e.preventDefault();
    else $('query').blur();
  }
  if(e.defaultPrevented||['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)||
     e.target.closest('.glassChoice,dm-widget,[role=switch],[role=checkbox],[role=slider],[contenteditable=true]'))return;
  if(e.key==='/'&&$('stage').hidden){e.preventDefault();$('query').focus()}
  if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();toggle()}
  if(e.key==='ArrowRight')step(1);if(e.key==='ArrowLeft')step(-1);
});
$('search').onsubmit=e=>{e.preventDefault();search()};
let touch;
$('content').addEventListener('touchstart',e=>{touch=e.target.closest('.hero')?e.touches[0]:null},{passive:true});
$('content').addEventListener('touchend',e=>{
  if(!touch)return;
  const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;
  touch=null;
  if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.8)action(dx<0?'nextSlide':'lastSlide');
},{passive:true});
modal.onsubmit=e=>submit(e).catch(err=>formError(e.target,err.message));
modal.onclick=e=>{
  if(e.target!==modal)return;
  const {left,right,top,bottom}=modal.getBoundingClientRect();
  if(e.clientX<left||e.clientX>right||e.clientY<top||e.clientY>bottom)hideDialog();
};
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
hydratePreferences();
applyVolume(1);
if('mediaSession' in navigator){
  for(const [action,fn] of Object.entries({play:()=>playbackPaused()&&toggle(),pause:fadePause,previoustrack:()=>step(-1),nexttrack:()=>step(1),seekto:e=>requestSeek(e.seekTime)})){
    try{navigator.mediaSession.setActionHandler(action,fn)}catch{}
  }
}
function openSettingsLink(){
  const match=location.hash.match(/^#settings(?:\/(appearance|accounts|profile))?$/);
  if(['accounts','profile'].includes(match?.[1])&&!owner){
    afterLogin=match[1];login();return;
  }
  if(match)showPreferences(match[1]||'playback');
  else if(view==='settings')go('home');
}
window.addEventListener('hashchange',openSettingsLink);
function openingLibrary(){
  const seed=$('guest-library');
  if(!seed)return;
  try{
    const data=JSON.parse(seed.content.textContent);
    if(data?.owner===false&&data.user===null&&Array.isArray(data.tracks)&&data.tracks.every(t=>t.public===true))return data;
  }catch{}finally{seed.remove()}
}
function reloadUnavailable(){
  // A delayed close can belong to the login form or the previous error dialog.
  if(!modal.open&&!leaving&&!loadedLibrary)location.reload();
}
function libraryUnavailable(signedIn=false){
  if(leaving)return;
  loadedLibrary=false;
  stopMedia();discoveryReset();coverQueue.reset();closePanels(true);
  document.body.classList.remove('menu');
  $('shell').inert=true;
  $('player').inert=true;
  const actions=pill('retryLibrary','重新加载','repeat','primary')+
    (signedIn?option('logout','退出登录','user'):'');
  popup(signedIn?'登录成功，曲库暂时无法加载':'曲库暂时无法加载',actions);
  modal.addEventListener('close',reloadUnavailable);
}
refresh(openingLibrary()).then(openSettingsLink).catch(()=>{
  libraryUnavailable();
  // The protected library endpoint can be unavailable while sessions still work.
  request('session').then(info=>{
    if(leaving||!modal.open||!modal.querySelector('[data-do=retryLibrary]')||modal.querySelector('[data-do=logout]'))return;
    policy=info.policy;
    modal.insertAdjacentHTML('beforeend',info.owner?option('logout','退出登录','user'):option('account','登录','user'));
  }).catch(()=>{});
});
