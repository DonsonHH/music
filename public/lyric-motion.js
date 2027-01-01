// Keep the real scroll position and native line buttons. Decorate just the
// nearby lines while following, never the entire lyric or an idle timeline.
const lyricFollow=(()=>{
  const pane=$('verses'),back=$('lyricFollow'),moving=new Map();
  let timer,cueTimer,held=false,nextCue,translationPending;
  // Only exceptional multi-line cues get a local size cap. Keep the cap
  // while adjacent lines move, and discard it as soon as the layout changes.
  const fitted=new Set(),layered=new Set();
  let geometry='';
  function clearFit(){
    for(const row of fitted)row.style.removeProperty('font-size');
    fitted.clear();geometry='';pane.classList.remove('extended');
  }
  function fit(row,height){
    const key=[pane.clientWidth,height,prefs.font,stageUI.classList.contains('alternate')].join(':');
    if(key!==geometry){clearFit();geometry=key}
    if(!fitted.has(row)&&row.offsetHeight>height*.9){
      const size=parseFloat(getComputedStyle(row).fontSize);
      const minimum=Math.min(size,15);
      let cap=Math.max(minimum,size*Math.sqrt(height*.82/row.offsetHeight));
      row.style.fontSize=cap+'px';
      if(row.offsetHeight>height*.94&&cap>minimum){
        cap=Math.max(minimum,cap*height*.88/row.offsetHeight);
        row.style.fontSize=cap+'px';
      }
      fitted.add(row);
    }
    pane.classList.toggle('extended',row.offsetHeight>height*.44);
  }
  function schedule(){
    const next=verses[activeLine+1];
    if(!next||audio.paused||audio.seeking||document.hidden||!isShown($('stage'))||audio.readyState<2){
      clearTimeout(cueTimer);nextCue=null;return;
    }
    if(next===nextCue)return;
    clearTimeout(cueTimer);nextCue=null;
    // Media timeupdate can be several hundred milliseconds apart. Wake at
    // the next cue only, and re-read the media clock if playback stalled.
    const seconds=(next.time-prefs.offset-.09-audio.currentTime)/Math.max(.1,audio.playbackRate);
    if(seconds>0&&seconds<30){
      nextCue=next;
      cueTimer=setTimeout(()=>{nextCue=null;syncLyrics()},Math.ceil(seconds*1000)+6);
    }
  }
  const translate=el=>parseFloat(getComputedStyle(el).translate.split(' ')[1])||0;
  function cancel(){
    for(const motion of moving.values())motion.cancel();
    moving.clear();
  }
  function reset(){
    clearTimeout(timer);clearTimeout(cueTimer);nextCue=null;cancel();scrollUntil=0;held=false;
    pane.classList.remove('browsing');back.hidden=true;clearFit();
    clearLayers();
  }
  function showTranslation(force=false){
    if(!translationPending||scrollUntil&&!force)return;
    clearFit();
    for(const [i,cue] of verses.entries())if(translationPending.has(cue))pane.children[i].innerHTML=lyricContent(cue);
    translationPending=null;
  }
  function clearLayers(){
    for(const row of layered)delete row.dataset.distance;
    layered.clear();
  }
  function keyboardLine(index){
    const row=pane.children[Math.max(0,index)];
    if(!row||row.tabIndex===0)return row;
    const old=pane.querySelector('button[tabindex="0"]');
    if(old)old.tabIndex=-1;
    row.tabIndex=0;
    return row;
  }
  function center(index,animate){
    const row=pane.children[index];
    const height=pane.clientHeight;
    if(!row||!height)return;
    fit(row,height);
    // Don't crop the start of an unusually long cue at the minimum size.
    const from=pane.scrollTop,to=row.offsetTop+Math.min(0,(row.offsetHeight-height)/2);
    const distance=to-from;
    if(!animate||!canAnimate()||Math.abs(distance)<1||Math.abs(distance)>pane.clientHeight){
      cancel();pane.scrollTop=to;return;
    }
    // Only read geometry before writing. If interrupted, pick up the
    // current displacement rather than replaying the previous transition.
    const positions=[];
    for(let i=Math.max(0,index-9);i<Math.min(pane.children.length,index+10);i++){
      const item=pane.children[i],top=item.offsetTop;
      if(top<Math.min(from,to)-160||top>Math.max(from,to)+pane.clientHeight+100)continue;
      positions.push([item,i-index,moving.has(item)?translate(item):0]);
    }
    cancel();
    pane.scrollTop=to;
    const dy=pane.scrollTop-from;
    for(const [item,offset,left] of positions){
      const order=Math.max(-2,Math.min(4,Math.sign(dy)*offset));
      const motion=item.animate([
        {translate:'0 '+(dy+left)+'px'},
        {translate:'0 0'}
      ],{duration:410+order*20,delay:(order+2)*18,fill:'backwards',easing:'cubic-bezier(.22,.82,.24,1.025)'});
      moving.set(item,motion);
      motion.onfinish=()=>{if(moving.get(item)===motion)moving.delete(item)};
    }
  }
  function sync(index,previous,instant){
    if(!isShown($('stage')))return;
    showTranslation();
    if(instant)nextCue=null;
    schedule();
    if(index!==previous||instant){
      clearLayers();
      for(let i=Math.max(0,index-8);i<=Math.min(verses.length-1,index+8);i++){
        const row=pane.children[i];
        row.dataset.distance=Math.min(4,Math.abs(index-i));layered.add(row);
      }
    }
    if(!scrollUntil){
      const line=keyboardLine(index);
      center(Math.max(index,0),!instant&&previous>=0&&index===previous+1);
      if(previous!==index&&pane.contains(document.activeElement)&&document.activeElement!==pane)
        line?.focus({preventScroll:true});
    }
  }
  function follow(){
    const focus=document.activeElement===back||pane.contains(document.activeElement);
    clearTimeout(timer);scrollUntil=0;held=false;back.hidden=true;
    pane.classList.remove('browsing');
    showTranslation();
    center(Math.max(activeLine,0),!keyboardSurface);
    const line=keyboardLine(activeLine);
    if(focus)line?.focus({preventScroll:true});
  }
  function browse(){
    if(!verses.length||!isShown($('stage')))return;
    if(moving.size){
      const row=pane.children[activeLine],y=moving.has(row)?translate(row):0;
      cancel();pane.scrollTop-=y;
    }
    pane.classList.add('browsing');back.hidden=false;
    scrollUntil=Date.now()+3100;clearTimeout(timer);
    if(!held)timer=setTimeout(follow,3100);
  }
  pane.addEventListener('wheel',browse,{passive:true});
  pane.addEventListener('touchmove',()=>{held=true;browse()},{passive:true});
  for(const event of ['touchend','touchcancel'])pane.addEventListener(event,()=>{
    if(held){held=false;browse()}
  },{passive:true});
  pane.addEventListener('scroll',()=>{if(scrollUntil&&!held)browse()},{passive:true});
  pane.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    const row=e.target.closest('button'),i=row?Number(row.dataset.do.split(':')[1]):activeLine;
    if(['PageDown','PageUp'].includes(e.key)){browse();return}
    if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key)||!verses.length)return;
    e.stopPropagation();e.preventDefault();
    const index=e.key==='Home'?0:e.key==='End'?verses.length-1:Math.max(0,Math.min(verses.length-1,i+(e.key==='ArrowDown'?1:-1)));
    browse();center(index,false);keyboardLine(index).focus({preventScroll:true});
  });
  back.addEventListener('click',follow);
  // A handoff can replace the audio element. Observe only the player that
  // still owns the timeline, never an unattached preloading candidate.
  document.addEventListener('ratechange',event=>{
    if(event.target!==audio)return;
    nextCue=null;schedule();
  },true);
  reduced.addEventListener('change',()=>{if(reduced.matches)cancel()});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)reset();
    else if(isShown($('stage')))syncLyrics(true);
  });
  return {reset,sync,schedule,follow,translation(changes,remove=false){
    translationPending=changes&&new Set(changes.map(([cue])=>cue));
    if(remove)showTranslation(true);
  }};
})();
