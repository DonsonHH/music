// The queue belongs to the current listening session. No search terms, private
// track references or pending operations are written to browser storage.
const queuePanel=$('queue');
let removedSong;
const lookupText=text=>String(text||'').normalize('NFKC').toLowerCase().replace(/\s+/g,'');
const matchesSong=(t,q)=>!q||t&&[t.title,t.artist,t.album].some(x=>lookupText(x).includes(q));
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
