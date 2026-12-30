// The queue belongs to the current listening session. No search terms, private
// track references or pending operations are written to browser storage.
const queuePanel=$('queue');
const removals=new Set();
const removalKey=id=>JSON.stringify([viewer?.id,id]);
async function removeRecording(id){
  const key=removalKey(id),button=modal.querySelector('.removalActions .destructive');
  if(leaving||!owner||removals.has(key)||!isShown(modal)||button?.dataset.do!=='confirmRemove:'+id)return;
  removals.add(key);markPending(button,true);
  try{
    await change(id,'remove',undefined,button);
    if(!leaving)toast('曲目已移除');
  }finally{
    removals.delete(key);
    if(button.isConnected)markPending(button,false);
  }
}
function confirmRemoval(title,message,command,label){
  const [op,id]=command.split(':');
  if(op==='confirmRemove'&&removals.has(removalKey(id)))return toast('正在移除这首歌');
  popup(title,'<p class="removalText">'+esc(message)+'</p><div class="removalActions">'+
    '<button class="pill" autofocus data-do="close">取消</button>'+pill(command,label,'trash','destructive')+'</div>');
  // This is the one removal that also deletes a physical audio copy.
  // A playlist edit or removing an online pointer remains a normal dialog.
  if(op==='confirmRemove'&&get(id)?.source==='local'&&effectsAllowed()){
    const trigger=modal.querySelector('.removalActions .destructive');
    window.dmGlass?.confirmLocal?.(trigger,async()=>{
      if(!owner||leaving||!isShown(modal)||!trigger.isConnected||get(id)?.source!=='local')throw Error();
      await action(command);
    });
  }
}
let removedSong;
function syncNext(id){
  if(!playNext.length)return;
  const inQueue=new Set(queue);
  playNext=playNext.filter(key=>key!==id&&inQueue.has(key)&&get(key));
}
const totalTime=tracks=>{
  if(!tracks.length||tracks.some(t=>!t.duration))return '';
  const seconds=tracks.reduce((n,t)=>n+t.duration,0);
  if(seconds<60)return ' · '+Math.round(seconds)+' 秒';
  const minutes=Math.round(seconds/60),hours=Math.floor(minutes/60);
  return ' · '+(hours?hours+' 小时 ':'')+(minutes%60?minutes%60+' 分':'');
};
let localSongs=[];
function collectionHeader(list,mix,title){
  const mine=!!list;
  const art=mix?[{cover:'/art/'+mix.thumb+'.webp'}]:localSongs.slice(0,3);
  const artStack=art.length?art.map(t=>picture(t)).join(''):'<i>'+icon('music',38)+'</i>';
  const label=mine?'我的歌单':'精选歌单';
  return '<div class="collectionTop"><div class="subhead"><div class="coverFan" aria-hidden="true">'+artStack+'</div><div class="collectionInfo">'+
    '<div class="listKind">'+icon('songs',15)+label+'</div><div class="listTitle"><h1>'+esc(title)+'</h1>'+
    (mine?btn('renameList','重命名歌单','edit',18):'')+'</div><small>'+localSongs.length+' 首'+totalTime(localSongs)+'</small></div></div>'+
    (mine?btn('deleteList','删除歌单','trash',18):'')+'</div>';
}
function listFindBar(){
  return '<div class="localSearch" hidden><label class="insetSearch">'+icon('search',18)+
    '<input id="localFind" type="search" autocomplete="off" aria-label="在当前列表中查找" placeholder="查找歌名、歌手或专辑">'+
    '<small id="localHits" role="status"></small>'+btn('stopFinding','收起查找','close',17)+'</label></div>';
}
function filterLocal(){
  const input=$('localFind');
  if(!input)return;
  if(trail[at]?.view===view)trail[at].find=input.closest('.localSearch').hidden?undefined:input.value;
  const needle=lookupText(input.value),matches=[];
  const section=input.closest('.sub'),rows=section.querySelectorAll('.track');
  for(const row of rows){
    const track=get(row.dataset.track),include=track&&matchesSong(track,needle);
    if(row.hidden===!!include)row.hidden=!include;
    if(include)matches.push(track);
  }
  visible=matches;
  $('localHits').textContent=needle?matches.length+' / '+localSongs.length:'';
  $('noLocalResults').hidden=!!matches.length;
  for(const el of section.querySelectorAll('[data-do=all],[data-do=downloadVisible]'))el.disabled=!matches.length;
  const playButton=section.querySelector('[data-do=all]');
  if(playButton){
    playButton.title=needle?'播放结果':'播放全部';
    playButton.setAttribute('aria-label',playButton.title);
  }
}
function findSongs(open,restore){
  const input=$('localFind');
  if(!input)return;
  const trigger=document.querySelector('[data-do=findSongs]'),bar=input.closest('.localSearch');
  bar.hidden=!open;trigger.setAttribute('aria-expanded',String(open));
  if(open){
    if(restore!==undefined)input.value=restore;
    else{input.focus({preventScroll:true});input.select()}
    input.oninput=filterLocal;
    input.onkeydown=e=>{if(e.key==='Escape'&&!e.isComposing){e.preventDefault();e.stopPropagation();findSongs(false)}};
    filterLocal();
  }else{input.value='';filterLocal();trigger.focus({preventScroll:true})}
}
const repeatLabels=['顺序播放','列表循环','单曲循环'];
function queueTrigger(){return $('tools').querySelector('[data-do=queue]')}
function placeQueue(){
  if(!isShown(queuePanel))return;
  const trigger=queueTrigger();
  if(!trigger?.getClientRects().length)return hideQueue(false,true);
  placeListeningMenu(queuePanel,trigger);
}
const queueLayout=new ResizeObserver(placeQueue);
window.addEventListener('resize',placeQueue);
function queueState(){
  const trigger=queueTrigger();
  trigger?.setAttribute('aria-controls','queue');
  trigger?.setAttribute('aria-expanded',String(isShown(queuePanel)));
  if(!isShown(queuePanel))return;
  const shuffle=queuePanel.querySelector('[data-do=queueShuffle]');
  if(!shuffle)return;
  shuffle.setAttribute('aria-pressed',String(random));
  const repeat=queuePanel.querySelector('[data-do=queueLoop]');
  repeat.setAttribute('aria-label',repeatLabels[loop]);
  if(repeat.dataset.mode===String(loop))return;
  repeat.innerHTML=icon('repeat',17)+'<span>'+repeatLabels[loop]+'</span>';
  repeat.dataset.mode=String(loop);
}
function hideQueue(focus=false,immediate=false){
  if(!isShown(queuePanel)&&!immediate)return;
  queueSize.disconnect();
  queueLayout.disconnect();
  if(focus)queueTrigger()?.focus({preventScroll:true});
  setSurface(queuePanel,false,()=>{
    queuePanel.replaceChildren();queuePanel.style.removeProperty('--find-height');queueMatches=[];
  },immediate);
  queueState();
}
function showQueue(){
  if(isShown(queuePanel))return hideQueue(true);
  closePanels(true);
  setSurface($('notice'),false);
  const panel=queuePanel;
  setSurface(panel,true);
  panel.innerHTML='<div class="heading"><div class="queueCap"><h2>播放队列 <small id="queueTotal"></small></h2>'+
    btn('findQueue','搜索队列','search',19)+btn('close','关闭播放队列','close',20)+'</div>'+
    '<div class="queueModes">'+btn('queueShuffle','随机播放','shuffle',17)+
    '<button data-do="queueLoop"></button><button data-do="locateCurrent">'+icon('locate',16)+'当前</button></div>'+
    '<label class="insetSearch" hidden>'+icon('search',17)+'<input type="search" id="queueFind" aria-label="搜索队列" placeholder="搜歌名、歌手或专辑" autocomplete="off">'+btn('resetQueueFind','结束搜索','close',16)+'</label></div>'+
    '<div class="queueRows" tabindex="-1"></div><div class="queueUndo" role="status" hidden>'+
    '<span></span><button class="link" data-do="undoQueue">撤销</button></div>';
  $('queueFind').oninput=filterQueue;
  const container=panel.querySelector('.queueRows');
  container.onscroll=()=>{
    if(queueMatches.length<=queueLimit||!container.isConnected||!isShown(panel))return;
    const top=Math.floor(container.scrollTop/queueStep);
    ensureQueueRows(top);
  };
  placeQueue();
  renderQueue(true);
  placeQueue();
  queueHeight=container.clientHeight;
  queueSize.observe(container);
  queueLayout.observe(panel);queueLayout.observe($('player'));
  (panel.querySelector('.current .rowPlay')||panel.querySelector('[data-do=close]')).focus({preventScroll:true});
  connectSurface(queueTrigger(),panel,'grow');
}
function filterQueue(){renderQueue(false,{reset:true})}
function positionCurrent(focus=false){
  const i=queueMatches.findIndex(t=>t.id===current?.id);
  if(i<0)return;
  ensureQueueRows(i);
  const container=queuePanel.querySelector('.queueRows'),row=container?.querySelector('.current');
  if(!row||row.hidden)return;
  const center=container.clientHeight/2;
  container.scrollTop=Math.max(0,row.offsetTop+row.offsetHeight/2-center);
  if(focus)row.querySelector('.rowPlay').focus({preventScroll:true});
}
function findInQueue(open){
  if(!isShown(queuePanel))return;
  const input=$('queueFind');
  if(open)queuePanel.style.setProperty('--find-height',queuePanel.offsetHeight+'px');
  input.parentElement.hidden=!open;
  queuePanel.querySelector('.queueModes').hidden=open;
  if(open){
    queuePanel.querySelector('[data-do=findQueue]').setAttribute('aria-pressed','true');
    input.focus({preventScroll:true});return;
  }
  queuePanel.querySelector('[data-do=findQueue]').setAttribute('aria-pressed','false');
  input.value='';renderQueue(true,{locate:true});positionCurrent(true);
  queuePanel.style.removeProperty('--find-height');
}
function showUndo(){
  const tray=queuePanel.querySelector('.queueUndo');
  if(!tray)return;
  const t=removedSong&&get(removedSong.id);
  tray.hidden=!t;
  const note=tray.firstElementChild,message=t?'已移除「'+t.title+'」':'';
  if(note.textContent!==message)note.textContent=message;
}
// Only mount a small window for long queues. The two spacers in organize.css
// retain a full scrollbar. Search, undo and keyboard jumps use the whole list.
// The tallest popover shows fewer than eight tracks. Keep ample overscan
// on both sides without building hundreds of rows on the opening frame.
const queueLimit=96,queueStep=60;
let queueMatches=[],queueStart=0,queueHeight=0;
function keepQueueFocus(container){
  if(!isShown(queuePanel)||!container?.isConnected)return;
  const row=document.activeElement.closest('.track'),before=queueHeight;
  queueHeight=container.clientHeight;
  if(!row||!container.contains(row)||queueHeight>=before)return;
  const top=row.offsetTop-container.scrollTop;
  if(top>=0&&top<before&&top+row.offsetHeight>queueHeight)container.scrollTop=row.offsetTop+row.offsetHeight-queueHeight;
}
const queueSize=new ResizeObserver(records=>keepQueueFocus(records[0].target));
// Two rotations can be coalesced into one resize notification. A keyboard
// move in between them already used the intermediate height.
queuePanel.addEventListener('focusin',e=>{
  const pane=e.target.closest('.queueRows');
  if(pane)queueHeight=pane.clientHeight;
});
window.addEventListener('resize',()=>{if(isShown(queuePanel))keepQueueFocus(queuePanel.querySelector('.queueRows'))});
function ensureQueueRows(index){
  if(queueMatches.length<=queueLimit)return;
  const before=index<queueStart+24&&queueStart>0;
  const after=index>=queueStart+queueLimit-24&&queueStart+queueLimit<queueMatches.length;
  if(!before&&!after)return;
  const container=queuePanel.querySelector('.queueRows'),focus=container.contains(document.activeElement);
  paintQueue(container,index);
  if(focus&&!container.contains(document.activeElement))container.focus({preventScroll:true});
}
function paintQueue(container,index){
  const length=queueMatches.length;
  queueStart=Math.max(0,Math.min(length-queueLimit,index-queueLimit/2));
  const entries=queueMatches.slice(queueStart,queueStart+queueLimit);
  container.style.setProperty('--queue-before',queueStart*queueStep+'px');
  container.style.setProperty('--queue-after',(length-queueStart-entries.length)*queueStep+'px');
  if(!container.firstElementChild)container.innerHTML=rows(entries,true)+'<p class="queueEmpty" hidden></p>';
  else{
    // Keep decoded thumbnails and running requests alive across queue edits.
    const existing=new Map([...container.querySelectorAll('.track')].map(row=>[row.dataset.track,row]));
    const keep=new Set(entries.map(t=>t.id));
    for(const [id,row] of existing)if(!keep.has(id)){
      row.remove();existing.delete(id);
    }
    let cursor=container.firstElementChild;
    for(const track of entries){
      let row=existing.get(track.id);
      if(!row){
        cursor.insertAdjacentHTML('beforebegin',rows([track],true));
        row=cursor.previousElementSibling;
      }else{
        existing.delete(track.id);
        if(cursor!==row)container.insertBefore(row,cursor);
        if(row.classList.contains('current')!==(track.id===current?.id)){
          row.insertAdjacentHTML('beforebegin',rows([track],true));
          const replaced=row;row=replaced.previousElementSibling;replaced.remove();
        }
      }
      row.classList.remove('isNext');
      cursor=row.nextElementSibling;
    }
    for(const row of existing.values())row.remove();
  }
  const empty=container.querySelector('.queueEmpty');
  empty.textContent=queue.length?'没有匹配的歌曲':'还没有歌曲';empty.hidden=length>0;
  const selected=container.querySelector('.current');
  selected?.querySelector('.rowPlay')?.setAttribute('aria-current','true');
  const pending=playNext[0]&&container.querySelector('[data-track="'+CSS.escape(playNext[0])+'"]');
  if(pending)pending.classList.add('isNext');
  for(const button of container.querySelectorAll('[data-do^="dequeue:"]'))button.disabled=queue.length<=1;
}
function renderQueue(follow=false,{reset=false,restore,locate=false}={}){
  if(!isShown(queuePanel))return;
  const container=queuePanel.querySelector('.queueRows');
  if(!container)return;
  const y=reset?0:container.scrollTop,old=document.activeElement,focus=container.contains(old);
  const row=focus&&old.closest('.track'),id=row?.dataset?.track;
  const inView=row&&row.offsetTop+row.offsetHeight>y&&row.offsetTop<y+container.clientHeight;
  // The listener may be browsing thousands of rows away or undoing an
  // edit when a track ends. Only "current" deliberately moves that window.
  if(!locate&&queuePanel.contains(old))follow=false;
  const query=lookupText($('queueFind').value),entries=songs(queue);
  queueMatches=query?entries.filter(t=>matchesSong(t,query)):entries;
  const target=restore||(follow?current?.id:null);
  const index=target?queueMatches.findIndex(t=>t.id===target):-1;
  paintQueue(container,index>=0?index:Math.floor(y/queueStep));
  $('queueTotal').textContent=query?queueMatches.length+' / '+entries.length:entries.length+' 首';
  for(const button of queuePanel.querySelectorAll('[data-do=queueShuffle],[data-do=queueLoop],[data-do=locateCurrent],[data-do=findQueue]'))button.disabled=!entries.length;
  queueState();showUndo();
  if(follow)positionCurrent();else container.scrollTop=y;
  if(id&&!locate&&!inView){
    container.focus({preventScroll:true});
  }else if(id&&!locate){
    const kept=id&&container.querySelector('[data-track="'+CSS.escape(id)+'"]:not([hidden])');
    if(!old.isConnected||old.closest('[hidden]')){
      const sameAction=old.dataset.do&&kept?.querySelector('[data-do="'+CSS.escape(old.dataset.do)+'"]:enabled');
      const target=sameAction||kept?.querySelector('.rowPlay')||container.querySelector('.current:not([hidden]) .rowPlay')||queuePanel.querySelector('[data-do=close]');
      target.focus({preventScroll:true});
    }
    if(container.contains(document.activeElement))document.activeElement.scrollIntoView({block:'nearest'});
  }
}
function requestNext(id){
  if(!get(id)||current?.id===id)return;
  if(!current){queue=[id];current=get(id);player();return toast('已加入播放队列')}
  queue=queue.filter(x=>x!==id);queue.splice(queue.indexOf(current.id)+1,0,id);
  playNext=[id,...playNext.filter(x=>x!==id)];
  cancelPreload();
  removedSong=null;
  if(isShown(queuePanel)){
    findInQueue(false);
    queuePanel.querySelector('.isNext [data-do^="prioritize:"]')?.focus({preventScroll:true});
  }else toast('将在下一首播放');
}
function removeFromQueue(id){
  if(queue.length<=1||!queue.includes(id))return;
  const active=current?.id===id,next=active&&adjacent(1);
  const index=queue.indexOf(id);
  removedSong={id,index,after:queue[index+1],requested:playNext.indexOf(id),when:current?.id};
  showUndo();
  queuePanel.querySelector('[data-do=undoQueue]')?.focus({preventScroll:true});
  queue.splice(index,1);playNext=playNext.filter(x=>x!==id&&x!==next);
  if(upcoming?.id===id)cancelPreload();
  if(active){
    if(!audio.paused&&wantPlayback)play(next);
    else{
      stopMedia();current=get(next);temporaryQuality='';
      player();syncTrackStates();
      if(!$('stage').hidden&&current)loadLyrics();
    }
  }else renderQueue();
}
function undoQueueRemoval(){
  if(!removedSong)return;
  const {id,index,after,when,requested}=removedSong;
  removedSong=null;
  if(get(id)&&!queue.includes(id)){
    cancelPreload();
    const following=queue.indexOf(after);
    queue.splice(following>=0?following:index,0,id);
    if(requested>=0&&when===current?.id)playNext.splice(requested,0,id);
  }
  renderQueue(false,{restore:id});
  const restored=queuePanel.querySelector('[data-track="'+CSS.escape(id)+'"]:not([hidden]) .rowPlay');
  (restored||queuePanel.querySelector('[data-do=close]')).focus({preventScroll:true});
  restored?.scrollIntoView({block:'nearest'});
}
queuePanel.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.key==='Escape'){
    e.stopPropagation();e.preventDefault();
    if(!$('queueFind').parentElement.hidden)findInQueue(false);else hideQueue(true);
    return;
  }
  if(e.key==='Tab'){
    const edge=e.shiftKey?queuePanel.querySelector('.heading button:enabled'):lastQueueButton();
    if(e.target===edge){e.preventDefault();hideQueue(true)}
    return;
  }
  if(e.target.tagName==='INPUT')return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.stopPropagation();return}
  if(e.key==='/'){e.preventDefault();e.stopPropagation();findInQueue(true);return}
  if(!['Home','End','ArrowDown','ArrowUp'].includes(e.key))return;
  const row=e.target.closest('.track'),pane=queuePanel.querySelector('.queueRows');
  const i=row?queueMatches.findIndex(t=>t.id===row.dataset.track):-1,last=queueMatches.length-1;
  const offset=row?row.offsetTop-pane.scrollTop:-queueStep;
  const outside=offset<=-queueStep||offset>=pane.clientHeight;
  const next=outside?Math.ceil(pane.scrollTop/queueStep):i+(e.key==='ArrowUp'?-1:1);
  const n=e.key==='Home'?0:e.key==='End'?last:Math.max(0,Math.min(last,next));
  if(!queueMatches[n])return;
  e.preventDefault();ensureQueueRows(n);
  const button=queuePanel.querySelector('[data-track="'+CSS.escape(queueMatches[n].id)+'"] .rowPlay');
  button.focus({preventScroll:true});button.scrollIntoView({block:'nearest'});
});

function lastQueueButton(){
  const undo=queuePanel.querySelector('.queueUndo:not([hidden]) button');
  if(undo)return undo;
  let row=queuePanel.querySelector('.queueEmpty')?.previousElementSibling;
  while(row?.hidden)row=row.previousElementSibling;
  if(row)return row.querySelector('[data-do^="dequeue:"]:enabled')||row.querySelector('.rowPlay');
  return queuePanel.querySelector('.insetSearch:not([hidden]) [data-do=resetQueueFind]')||queuePanel.querySelector('[data-do=close]');
}

// Keep the recording identifiable while moving through nested actions. The
// title and chosen source stay separate from the actual playback fallback.
const mobileSheet=matchMedia('(max-width:560px)');
const sheetHandle='<div class="sheetHandle" data-dismiss-sheet aria-hidden="true"><i></i></div>';
function installSheetGrip(){
  // A fast downward drag can start a native fling even after the modal closes.
  // Consume that gesture on the grip only, leaving the list free to scroll.
  modal.querySelector('[data-dismiss-sheet]').addEventListener('touchstart',e=>{
    if(e.touches.length===1&&e.cancelable)e.preventDefault();
  },{passive:false});
}
let sheetDrag,sheetReturn;
function resetSheetDrag(){
  sheetDrag=null;
  sheetReturn?.cancel();sheetReturn=null;
  modal.style.removeProperty('translate');modal.removeAttribute('data-release');
}
modal.addEventListener('pointerdown',e=>{
  if(!mobileSheet.matches||e.button!==0||!e.isPrimary||!isShown(modal)||!e.target.closest('[data-dismiss-sheet]'))return;
  if(e.pointerType==='mouse')e.preventDefault();
  const offset=sheetReturn?parseFloat(getComputedStyle(modal).translate.split(' ')[1])||0:0;
  resetSheetDrag();modal.setPointerCapture(e.pointerId);
  sheetDrag={id:e.pointerId,from:e.clientY-offset,at:e.timeStamp,last:e.clientY,speed:0,y:offset};
});
modal.addEventListener('pointermove',e=>{
  const drag=sheetDrag;
  if(drag?.id!==e.pointerId)return;
  const dy=e.clientY-drag.from,dt=e.timeStamp-drag.at;
  if(dt>0){drag.speed=(e.clientY-drag.last)/dt;drag.at=e.timeStamp;drag.last=e.clientY}
  drag.y=dy<0?-10*Math.tanh(-dy/60):dy;
  modal.style.translate='0 '+drag.y+'px';
});
function endSheetDrag(e){
  const drag=sheetDrag;
  if(drag?.id!==e.pointerId)return;
  sheetDrag=null;
  const speed=e.timeStamp-drag.at<=90?drag.speed:0;
  if(e.type==='pointerup'&&(drag.y>Math.min(98,modal.offsetHeight*.26)||drag.y>32&&speed>.65)){
    modal.dataset.release='';hideDialog();return;
  }
  const from=modal.style.translate;
  modal.style.removeProperty('translate');
  if(canAnimate()&&from){
    const motion=sheetReturn=modal.animate([{translate:from},{translate:'0 0'}],{duration:205,easing:'cubic-bezier(.23,1,.32,1)'});
    motion.finished.then(()=>{if(sheetReturn===motion)sheetReturn=null},()=>{});
  }
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])modal.addEventListener(event,endSheetDrag);
mobileSheet.addEventListener('change',resetSheetDrag);
function artistByline(t){
  const source=platformBadge(t.source,sources[t.source]);
  return source+(['local','studio'].includes(t.source)&&t.artist?' · ':'')+esc(t.artist);
}
function songSheet(t,body,{title=t.title,back=''}={}){
  closePanels(true);
  resetSheetDrag();
  const sub=title===t.title?artistByline(t):esc([t.title,t.artist].filter(Boolean).join(' · '));
  modal.dataset.panel='song';
  modal.innerHTML=sheetHandle+'<div class="songCap">'+(back?btn(back,'返回上一步','left',20):'')+picture(t)+
    '<div class="meta"><h2 id="sheetName">'+esc(title)+'</h2><small>'+sub+'</small></div>'+
    btn('close','关闭','close',19)+'</div>'+body;
  modal.setAttribute('aria-labelledby','sheetName');
  installSheetGrip();
  modal.scrollTop=0;
  setSurface(modal,true);
}
function playlistPicker(id){
  const t=get(id);
  if(!t)return;
  const filter=lists.length>5?'<label class="insetSearch">'+icon('search',17)+
    '<input id="findList" type="search" placeholder="查找歌单" aria-label="查找歌单" autocomplete="off"></label>':'';
  const choices=lists.map(list=>{
    const included=list.ids.includes(id);
    const first=get(list.ids.find(track=>get(track)));
    return '<button class="listPick" data-do="put:'+esc(list.id)+':'+id+'" '+(included?'disabled':'')+'>'+
      (first?picture(first):'<i>'+icon('music',20)+'</i>')+'<span class="meta"><strong>'+esc(list.name)+'</strong><small>'+
      list.ids.length+' 首</small></span>'+(included?'<span class="already">'+icon('check',15)+'已添加</span>':icon('plus',17))+'</button>';
  }).join('');
  songSheet(t,'<div class="listChooser">'+filter+
    '<button class="newChoice" data-do="create:'+id+'"><i>'+icon('plus',20)+'</i>新建歌单</button>'+
    (lists.length?'<div class="listChoices">'+choices+
    '<p class="pickEmpty" role="status" hidden>没有匹配的歌单</p></div>':'')+'</div>',{title:'添加到歌单',back:'more:'+id});
  const input=$('findList');
  if(input)input.oninput=()=>{
    const needle=lookupText(input.value),container=modal.querySelector('.listChoices');
    let n=0;
    for(const button of container.querySelectorAll('.listPick')){
      button.hidden=!lookupText(button.querySelector('strong').textContent).includes(needle);
      if(!button.hidden)n++;
    }
    container.querySelector('.pickEmpty').hidden=n>0;container.scrollTop=0;
  };
}
function fileInList(track,id,name){
  if(!get(track))throw Error('曲目已过期，请重新选择');
  const list=id&&lists.find(row=>row.id===id);
  if(id&&!list)throw Error('歌单不存在，请重新打开');
  if(list?.ids.includes(track))return;
  return commitPlaylist(modal.querySelector('.listChooser,#newList'),list,[track],name);
}
// The same import covers a one-song shortcut, creating its destination, and
// picking many from the library. Refresh failures must not resubmit a write.
async function commitPlaylist(panel,list,ids,name){
  if(!panel||panel.getAttribute('aria-busy')==='true'||!isShown(modal))return;
  const picking=panel.id==='addSongs',submit=panel.querySelector('[type=submit]');
  const active=()=>!leaving&&isShown(modal)&&modal.contains(panel);
  panel.setAttribute('aria-busy','true');
  if(picking)markPending(submit,true);
  let committed=false;
  try{
    if(owner){
      await request('batch',{action:'import',ids,list:list?.id,name});
      committed=true;
      if(!leaving)await refresh();
    }else{
      const next=list?lists.map(l=>l.id===list.id?{...l,ids:[...new Set([...l.ids,...ids])]}:l)
        :[...lists,{id:'p-'+crypto.randomUUID(),name,ids}];
      saveGuestLists(next);
    }
    if(!active())return;
    const action=picking?'fillList':'more:'+ids[0];
    const root=!picking&&isShown(stageUI)?sleeve:$('content');
    const opener=root.querySelector('[data-do="'+CSS.escape(action)+'"]');
    hideDialog();toast(picking?'已添加 '+ids.length+' 首':'已加入「'+(list?.name||name)+'」',true);
    const restore=()=>{if(!modal.open&&opener?.isConnected)opener.focus({preventScroll:true})};
    if(modal.open)modal.addEventListener('close',restore,{once:true});else restore();
  }catch(error){
    if(!active())return;
    if(committed){hideDialog();toast('歌曲已加入，刷新页面后查看');return}
    if(picking)return formError(panel,error.message);
    if(panel.id==='newList')throw error;
    const note=panel.querySelector('[role=alert]')||document.createElement('p');
    note.className='error';note.setAttribute('role','alert');note.textContent=error.message;panel.prepend(note);
  }finally{
    panel.removeAttribute('aria-busy');
    if(picking)markPending(submit,false);
  }
}

// A single local selection survives changes to the filter. Submitting adds
// songs in the order they were picked and never replaces the playing queue.
function pickSongsForList(){
  const list=lists.find(l=>l.id===view);
  if(!list)return;
  const available=[...library].reverse(),included=new Set(list.ids),chosen=new Set();
  if(!available.length){
    popup('添加歌曲','<p>音乐库里还没有歌曲。</p>'+pill('startSearch','去搜索','search','primary')+
      (owner?option('upload','本地补录','upload'):''));
    return;
  }
  popup('添加歌曲','<form id="addSongs"><div class="targetList">'+icon('music',15)+'<span>'+esc(list.name)+'</span></div>'+
    '<label class="insetSearch">'+icon('search',17)+'<input type="search" aria-label="在音乐库中查找" placeholder="搜歌名、歌手或专辑" autocomplete="off"></label>'+
    '<div class="listChoices"></div><button class="pill primary" type="submit" disabled>添加到歌单</button></form>');
  modal.dataset.panel='library';
  modal.insertAdjacentHTML('afterbegin',sheetHandle);
  installSheetGrip();
  const form=$('addSongs'),container=form.querySelector('.listChoices'),input=form.querySelector('input'),saveButton=form.querySelector('[type=submit]');
  let limit=60;
  function update(){
    saveButton.disabled=!chosen.size;
    saveButton.textContent=chosen.size?'添加 '+chosen.size+' 首':'添加到歌单';
  }
  function show(){
    const query=lookupText(input.value),matches=available.filter(t=>matchesSong(t,query));
    if(query)matches.sort((a,b)=>Number(lookupText(b.title)===query)-Number(lookupText(a.title)===query));
    container.innerHTML=matches.slice(0,limit).map(t=>{
      const already=included.has(t.id),selected=chosen.has(t.id);
      return '<button class="listPick" data-pick="'+t.id+'" type="button" aria-pressed="'+(already||selected)+'" '+(already?'disabled':'')+'>'+
        picture(t)+'<span class="meta"><strong>'+esc(t.title)+'</strong><small>'+artistByline(t)+'</small></span>'+
        (already?'<span class="already">已添加</span>':'<i class="pickMark">'+icon('check',15)+'</i>')+'</button>';
    }).join('')+(matches.length>limit?'<button class="link morePicks" type="button">加载更多</button>':'')+
      (!matches.length?'<p class="pickEmpty">音乐库中没有匹配的歌曲</p>':'');
  }
  input.oninput=()=>{limit=60;show();container.scrollTop=0};
  input.onkeydown=e=>{if(e.key==='Enter')e.preventDefault()};
  container.onclick=e=>{
    if(saveButton.hasAttribute('aria-busy'))return;
    const row=e.target.closest('button');
    if(!row)return;
    if(row.classList.contains('morePicks')){
      const n=limit;limit+=60;show();
      const first=[...container.children].slice(n).find(button=>button.matches('button:enabled'));
      (first||input).focus({preventScroll:true});first?.scrollIntoView({block:'nearest'});return;
    }
    const id=row.dataset.pick;
    if(!id||included.has(id))return;
    if(chosen.has(id))chosen.delete(id);else chosen.add(id);
    row.setAttribute('aria-pressed',String(chosen.has(id)));update();
  };
  form.onsubmit=async event=>{
    event.preventDefault();event.stopPropagation();
    if(!chosen.size||saveButton.disabled)return;
    await commitPlaylist(form,list,[...chosen]);update();
  };
  show();
}
