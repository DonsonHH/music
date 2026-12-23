// The queue belongs to the current listening session. No search terms, private
// track references or pending operations are written to browser storage.
const queuePanel=$('queue');
function confirmRemoval(title,message,action,label){
  popup(title,'<p class="removalText">'+esc(message)+'</p><div class="removalActions">'+
    '<button class="pill" autofocus data-do="close">取消</button>'+pill(action,label,'trash','destructive')+'</div>');
}
let removedSong;
const lookupText=text=>String(text||'').normalize('NFKC').toLowerCase().replace(/\s+/g,'');
const matchesSong=(t,q)=>!q||t&&[t.title,t.artist,t.album].some(x=>lookupText(x).includes(q));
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
    const text=[...playButton.childNodes].find(node=>node.nodeType===Node.TEXT_NODE);
    if(text)text.textContent=needle?'播放结果':'播放全部';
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
  if(focus)queueTrigger()?.focus({preventScroll:true});
  setSurface(queuePanel,false,()=>{queuePanel.replaceChildren();queuePanel.style.removeProperty('--find-height')},immediate);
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
    '<div class="queueRows"></div><div class="queueUndo" role="status" hidden></div>';
  $('queueFind').oninput=filterQueue;
  renderQueue(true);
  const trigger=queueTrigger(),box=panel.getBoundingClientRect(),r=trigger?.getBoundingClientRect();
  if(r)panel.style.transformOrigin=Math.min(box.width-16,Math.max(16,r.x+r.width/2-box.x))+'px bottom';
  (panel.querySelector('.current .rowPlay')||panel.querySelector('[data-do=close]')).focus({preventScroll:true});
}
function filterQueue(){
  const query=lookupText($('queueFind').value),container=queuePanel.querySelector('.queueRows');
  let visible=0;
  for(const row of container.querySelectorAll('.track')){
    const matches=matchesSong(get(row.dataset.track),query);
    row.hidden=!matches;
    if(matches)visible++;
  }
  $('queueTotal').textContent=query?visible+' / '+queue.length:queue.length+' 首';
  container.querySelector('.queueEmpty').hidden=visible>0;
  container.scrollTop=0;
}
function positionCurrent(focus=false){
  const panel=queuePanel,container=panel.querySelector('.queueRows'),row=container?.querySelector('.current');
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
  input.value='';filterQueue();positionCurrent(true);
  queuePanel.style.removeProperty('--find-height');
}
function showUndo(){
  const tray=queuePanel.querySelector('.queueUndo');
  if(!tray)return;
  const t=removedSong&&get(removedSong.id);
  tray.hidden=!t;
  tray.innerHTML=t?'<span>已移除「'+esc(t.title)+'」</span><button class="link" data-do="undoQueue">撤销</button>':'';
}
function renderQueue(follow=false){
  if(!isShown(queuePanel))return;
  const container=queuePanel.querySelector('.queueRows');
  if(!container)return;
  const y=container.scrollTop,old=document.activeElement,focus=container.contains(old);
  const id=focus?old.closest('.track')?.dataset.track:null;
  const entries=songs(queue);
  if(!container.firstElementChild)container.innerHTML=rows(entries,true)+'<p class="queueEmpty" hidden></p>';
  else{
    // Keep decoded thumbnails and running requests alive across queue edits.
    const existing=new Map([...container.querySelectorAll('.track')].map(row=>[row.dataset.track,row]));
    let cursor=container.firstElementChild;
    for(const track of entries){
      let row=existing.get(track.id);
      if(!row||row.classList.contains('current')!==(track.id===current?.id)){
        cursor.insertAdjacentHTML('beforebegin',rows([track],true));
        row=cursor.previousElementSibling;
      }else{
        existing.delete(track.id);
        if(cursor!==row)container.insertBefore(row,cursor);
      }
      row.classList.remove('isNext');
      cursor=row.nextElementSibling;
    }
    for(const row of existing.values())row.remove();
  }
  container.querySelector('.queueEmpty').textContent=entries.length?'没有匹配的歌曲':'还没有歌曲';
  const selected=container.querySelector('.current');
  selected?.querySelector('.rowPlay')?.setAttribute('aria-current','true');
  for(const button of queuePanel.querySelectorAll('[data-do=queueShuffle],[data-do=queueLoop],[data-do=locateCurrent],[data-do=findQueue]'))button.disabled=!entries.length;
  const pending=playNext[0]&&container.querySelector('[data-track="'+CSS.escape(playNext[0])+'"]');
  if(pending)pending.classList.add('isNext');
  for(const button of container.querySelectorAll('[data-do^="dequeue:"]'))button.disabled=entries.length<=1;
  queueState();filterQueue();showUndo();
  if(follow)positionCurrent();else container.scrollTop=y;
  if(focus){
    const kept=id&&container.querySelector('[data-track="'+CSS.escape(id)+'"]:not([hidden])');
    (kept?.querySelector('.rowPlay')||container.querySelector('.current:not([hidden]) .rowPlay')||queuePanel.querySelector('[data-do=close]')).focus({preventScroll:true});
  }
}
function requestNext(id){
  if(!get(id)||current?.id===id)return;
  if(!current){queue=[id];current=get(id);player();return toast('已加入播放队列')}
  queue=queue.filter(x=>x!==id);queue.splice(queue.indexOf(current.id)+1,0,id);
  playNext=[id,...playNext.filter(x=>x!==id)];
  removedSong=null;
  if(isShown(queuePanel)){
    renderQueue();findInQueue(false);
    queuePanel.querySelector('.isNext [data-do^="prioritize:"]')?.focus({preventScroll:true});
  }else toast('将在下一首播放');
}
function removeFromQueue(id){
  if(queue.length<=1||!queue.includes(id))return;
  const active=current?.id===id,next=active&&adjacent(1);
  const index=queue.indexOf(id);
  removedSong={id,index,after:queue[index+1],requested:playNext.indexOf(id),when:current?.id};
  queue.splice(index,1);playNext=playNext.filter(x=>x!==id&&x!==next);
  if(active){
    if(!audio.paused&&wantPlayback)play(next);
    else{
      stopMedia();current=get(next);temporaryQuality='';
      player();syncTrackStates();
      if(!$('stage').hidden&&current)loadLyrics();
    }
  }else renderQueue();
  queuePanel.querySelector('[data-do=undoQueue]')?.focus({preventScroll:true});
}
function undoQueueRemoval(){
  if(!removedSong)return;
  const {id,index,after,when,requested}=removedSong;
  removedSong=null;
  if(get(id)&&!queue.includes(id)){
    const following=queue.indexOf(after);
    queue.splice(following>=0?following:index,0,id);
    if(requested>=0&&when===current?.id)playNext.splice(requested,0,id);
  }
  renderQueue();
  const restored=queuePanel.querySelector('[data-track="'+CSS.escape(id)+'"]:not([hidden]) .rowPlay');
  (restored||queuePanel.querySelector('[data-do=close]')).focus({preventScroll:true});
}
queuePanel.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.key==='Escape'){
    e.stopPropagation();e.preventDefault();
    if(!$('queueFind').parentElement.hidden)findInQueue(false);else hideQueue(true);
    return;
  }
  if(e.key==='Tab'){
    const all=[...queuePanel.querySelectorAll('input,button:not([disabled])')].filter(b=>b.getClientRects().length);
    if(e.target===(e.shiftKey?all[0]:all.at(-1))){e.preventDefault();hideQueue(true)}
    return;
  }
  if(e.target.tagName==='INPUT')return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.stopPropagation();return}
  if(e.key==='/'){e.preventDefault();e.stopPropagation();findInQueue(true);return}
  if(!['Home','End','ArrowDown','ArrowUp'].includes(e.key))return;
  const items=[...queuePanel.querySelectorAll('.track:not([hidden]) .rowPlay')];
  const i=items.indexOf(e.target.closest('.track')?.querySelector('.rowPlay'));
  const n=e.key==='Home'?0:e.key==='End'?items.length-1:Math.max(0,Math.min(items.length-1,i+(e.key==='ArrowUp'?-1:1)));
  if(items[n]){e.preventDefault();items[n].focus();items[n].scrollIntoView({block:'nearest'})}
});

// Keep the recording identifiable while moving through nested actions. The
// title and chosen source stay separate from the actual playback fallback.
function songSheet(t,body,{title=t.title,back=''}={}){
  closePanels(true);
  const sub=title===t.title?[t.artist,sources[t.source]]:[t.title,t.artist];
  modal.dataset.panel='song';
  modal.innerHTML='<div class="songCap">'+(back?btn(back,'返回上一步','left',20):'')+picture(t)+
    '<div class="meta"><h2 id="sheetName">'+esc(title)+'</h2><small>'+esc(sub.filter(Boolean).join(' · '))+'</small></div>'+
    btn('close','关闭','close',19)+'</div>'+body;
  modal.setAttribute('aria-labelledby','sheetName');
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
async function fileInList(track,id,name){
  if(!get(track))throw Error('曲目已过期，请重新选择');
  const list=id&&lists.find(row=>row.id===id);
  if(id&&!list)throw Error('歌单不存在，请重新打开');
  if(list?.ids.includes(track))return;
  const panel=modal.querySelector('.listChooser,#newList');
  if(!panel||panel.getAttribute('aria-busy')==='true')return;
  panel.setAttribute('aria-busy','true');
  let committed=false;
  try{
    if(owner){
      // The existing import transaction handles create + add as one operation
      // and appends only missing ids, even if another tab beat this one.
      await request('batch',{action:'import',ids:[track],list:id,name});
      committed=true;
      await refresh();
    }else{
      if(list)list.ids.push(track);
      else lists.push({id:'p-'+crypto.randomUUID(),name,ids:[track]});
      save('lists',lists);shell();render();
    }
    if(panel.isConnected&&modal.open){hideDialog();toast('已加入「'+(list?.name||name)+'」',true)}
  }catch(error){
    if(!panel.isConnected||leaving)return;
    if(committed){hideDialog();toast('歌曲已加入，刷新页面后查看');return}
    if(panel.id==='newList')throw error;
    const note=panel.querySelector('[role=alert]')||document.createElement('p');
    note.className='error';note.setAttribute('role','alert');note.textContent=error.message;panel.prepend(note);
  }finally{panel.removeAttribute('aria-busy')}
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
        picture(t)+'<span class="meta"><strong>'+esc(t.title)+'</strong><small>'+esc(t.artist)+' · '+esc(sources[t.source])+'</small></span>'+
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
      const n=limit;limit+=60;show();container.children[n]?.focus({preventScroll:true});return;
    }
    const id=row.dataset.pick;
    if(!id||included.has(id))return;
    if(chosen.has(id))chosen.delete(id);else chosen.add(id);
    row.setAttribute('aria-pressed',String(chosen.has(id)));update();
  };
  form.onsubmit=async event=>{
    event.preventDefault();event.stopPropagation();
    if(!chosen.size||saveButton.disabled)return;
    const ids=[...chosen];markPending(saveButton,true);
    let added=false;
    try{
      if(owner){
        await request('batch',{action:'import',list:list.id,ids});
        added=true;await refresh();
      }else{
        list.ids=[...new Set([...list.ids,...ids])];save('lists',lists);shell();render();
      }
      if(form.isConnected&&modal.open){hideDialog();toast('已添加 '+ids.length+' 首',true)}
    }catch(error){
      if(!form.isConnected||leaving)return;
      if(added){hideDialog();toast('已加入歌单，刷新页面后查看')}
      else formError(form,error.message);
    }finally{markPending(saveButton,false);update()}
  };
  show();
}
