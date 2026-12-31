// Groups are a private, in-memory index over actual library handles. A saved
// track, a queue slot and a download always resolve to one concrete recording.
const recordingGroups=new Map(),lyricChoices=new Map();
const basePreview=new WeakMap();
function applyAvailability(track,variant){
  if(typeof variant.bound==='boolean')track.bound=variant.bound;
  if(typeof variant.preview==='boolean'){
    if(!basePreview.has(track))basePreview.set(track,!!track.preview);
    track.preview=variant.preview;
  }
}
let sourceSheet,sourceReturn,lockedRecording='',displayedLyric='',lyricProvider='',translationProvider='',requestedLyrics;
function groupFor(id){
  if(!owner)return [];
  const set=recordingGroups.get(id);
  return (set?.ids||[id]).map(get).filter(t=>t&&(t.id===id||allowedTrack(t,prefs)));
}
function registerGroup(items){
  const existing=recordingGroups.get(items[0]?.id);
  if(existing?.items===items)return;
  const ids=[];
  for(const t of items){
    if(!t?.id||ids.includes(t.id))continue;
    const saved=get(t.id);
    if(saved?.saved)applyAvailability(saved,t);
    else db.set(t.id,t);
    const prior=recordingGroups.get(t.id);
    if(prior)for(const id of prior.ids)if(recordingGroups.get(id)===prior)recordingGroups.delete(id);
    ids.push(t.id);
  }
  const group={ids,items};
  for(const id of ids){
    recordingGroups.delete(id);recordingGroups.set(id,group);
  }
  while(recordingGroups.size>2400)recordingGroups.delete(recordingGroups.keys().next().value);
}
function sourceImages(track){
  const covers=[track.cover];
  if(owner&&recordingGroups.has(track.id)){
    for(const t of groupFor(track.id))if(t.cover?.startsWith('/api/cover/s-')&&!covers.includes(t.cover))covers.push(t.cover);
  }
  if(covers.length>1&&covers[0]==='/art/radio.webp')covers.shift();
  return covers;
}
function chipLabel(track,extra){
  return sources[track.source]+(privateTrack(track)?'，私人曲目':'')+'，另有 '+extra+' 个音源';
}
function sourceChip(track){
  const variants=groupFor(track.id);
  if(variants.length<2)return '';
  const label=sources[track.source],extra=variants.length-1;
  return '<button class="sourceChip" data-source-mode="audio" data-song="'+track.id+'" aria-haspopup="dialog" aria-label="'+
    esc(chipLabel(track,extra))+'" data-count="'+extra+'" title="'+esc(label+' · 切换音源')+'"><span class="chipIdentity">'+rowSource(track,true)+'</span><b>+'+extra+'</b>'+icon('down',13)+'</button>';
}
const canChoose=t=>owner&&t&&t.source!=='studio';
const sourcePicker=$('sourcePicker');
function sourceButtons(t,menu=false){
  if(!canChoose(t))return '';
  const options=[['audio','wave',t.source==='local'?'在线匹配音源':'切换音源'],['lyrics','lyrics',t.source==='local'?'在线匹配歌词':'切换歌词源']];
  const buttons=options.map(([mode,symbol,label])=>'<button class="'+(menu?'option':'')+'" data-source-mode="'+mode+
    '" data-song="'+t.id+'" aria-haspopup="dialog">'+icon(symbol,17)+label+'</button>').join('');
  return menu?buttons:'<div class="sourceActions">'+buttons+'</div>';
}
function shownLyricProvider(){
  if(!current)return;
  const selected=lyricChoices.get(current.id);
  const actual=get(displayedLyric||selected);
  return lyricProvider||(actual?.id===current.id&&!selected&&playingDetails?.source)||actual?.source;
}
function paintLyricSource(){
  const source=shownLyricProvider(),label=(sources[source]||'自动')+
    (translationProvider&&prefs.lyricMode!=='original'?' · 译文来自'+sources[translationProvider]:'');
  $('verses').setAttribute('aria-label',source?'歌词 · '+label:'歌词');
  if(sourceSheet?.mode==='lyrics'&&sourceSheet.id===current?.id){
    const note=sourcePicker.querySelector('[data-choice=auto] small');
    if(note)note.textContent=autoLyricLabel(current.id);
  }
  const trigger=$('qualityMenu').querySelector('[data-source-mode=lyrics]');
  if(!trigger||trigger.dataset.song!==current?.id)return;
  const action=current.source==='local'?'在线匹配歌词':'切换歌词源';
  trigger.title=action+'，当前'+label;
  trigger.setAttribute('aria-label',trigger.title);
  updateGlassLabel(trigger,(providerMark(source)||icon('lyrics',17))+action);
}
function closeSource(focus=false,immediate=false){
  const state=sourceSheet;
  state?.request?.abort();sourceSheet=null;
  state?.anchor?.setAttribute('aria-expanded','false');
  setSurface(sourcePicker,false,()=>sourcePicker.replaceChildren(),immediate);
  if(focus&&state){
    const back=state.anchor;
    if(back?.isConnected)back.focus({preventScroll:true});
  }
}
function resetSources(){
  cancelPreload();
  forgetInspection();
  cancelHandover();
  closeSource(false,true);recordingGroups.clear();lyricChoices.clear();
  for(const track of db.values()){
    delete track.bound;
    if(basePreview.has(track)){track.preview=basePreview.get(track);basePreview.delete(track)}
  }
  lyricProvider=translationProvider=displayedLyric=lockedRecording='';sourceReturn=requestedLyrics=null;
  paintLyricSource();
}
function placeSource(){
  if(!sourceSheet)return;
  const el=sourcePicker,target=sourceSheet.anchor;
  if(!target?.isConnected)return closeSource();
  sourceSheet.top=placeListeningMenu(el,target);
}
function autoLyricLabel(id){
  return displayedLyric&&current?.id===id&&!lyricChoices.has(id)&&sources[shownLyricProvider()]||'跟随音源';
}
function drawSourceSheet(message='',busy=false){
  const {id,mode}=sourceSheet,t=get(id),audioMode=mode==='audio';
  const focus=sourcePicker.contains(document.activeElement)?document.activeElement.dataset:null;
  const choices=groupFor(id);
  sourceSheet.message=message;sourceSheet.busy=busy;
  const actual=audioMode&&id===current?.id&&playingDetails?.source;
  const selected=audioMode?(actual?choices.find(t=>t.source===actual)?.id:id):lyricChoices.get(id)||'auto';
  const label=audioMode?'音源':'歌词源';
  sourcePicker.setAttribute('aria-busy',String(busy));
  const row=(track,name,description)=>{
    const value=track?.id||'auto',checked=selected===value;
    return '<button class="sourceOption" data-'+(audioMode?'audio':'lyric')+'-source="'+(track?.source||'auto')+
      '" data-choice="'+value+'" aria-pressed="'+checked+'"><span>'+providerMark(track?.source)+esc(name)+'</span><small>'+esc(description)+'</small>'+
      (checked?icon('check',17):'')+'</button>';
  };
  const entry=track=>row(track,sources[track.source],
    [track.bound?'已连接':'',track.preview?'试听':'',track.duration?fmt(track.duration):''].filter(Boolean).join(' · '));
  const auto=audioMode?'':row(null,'自动',autoLyricLabel(id));
  sourcePicker.innerHTML='<div class="pickerHead"><strong>'+label+'</strong><span>'+esc(t.title)+'</span>'+btn('dismissSources','关闭','close',18)+'</div>'+
    (actual&&!selected?'<div class="matchNote">正在播放 · '+esc(sources[actual])+'</div>':'')+
    '<div class="sourceList">'+auto+choices.map(entry).join('')+'</div>'+
    (audioMode?qqHelp(id):'')+
    (message?'<div class="matchNote" role="status"><span>'+esc(message)+'</span>'+(busy?'':'<button class="link" data-do="rematch">'+(sourceSheet.expired?'重新搜索':'重试')+'</button>')+'</div>':'');
  placeSource();
  if(focus){
    const previous=[...sourcePicker.querySelectorAll('button')].find(b=>
      focus.choice?b.dataset.choice===focus.choice:b.dataset.do===focus.do);
    (previous||sourcePicker.querySelector('[aria-pressed=true]'))?.focus({preventScroll:true});
  }
}
async function matchSources(state,retry=false){
  if(state.expired){
    const t=get(state.id);
    closeSource(false,true);
    if(isShown(stageUI))stage(false,false,true);
    if(t)discovery.findAgain(t);
    return;
  }
  state.request?.abort();const task=state.request=new AbortController();
  const args=new URLSearchParams({op:'match',id:state.id,priority:prefs.priority,clean:prefs.clean?'1':'0',short:prefs.short?'1':'0'});
  if(retry)args.set('retry','1');
  drawSourceSheet('正在匹配其他平台…',true);
  try{
    const data=await request('explore?'+args,undefined,false,task.signal);
    if(task.signal.aborted||!owner||leaving||state!==sourceSheet)return;
    if(data.tracks.length){
      const items=[get(state.id),...data.tracks];
      registerGroup(items);discovery.extendRecording(state.id,items);
    }
    drawSourceSheet(data.tracks.length?'':data.warnings?.[0]||'未找到其他匹配版本');
    if(data.tracks.length)confirmAction(sourcePicker.querySelector('.pickerHead'),'已找到其他匹配版本');
  }catch(error){
    if(state===sourceSheet&&!task.signal.aborted){
      state.expired=error.status===404;
      drawSourceSheet((error.message||'暂时无法匹配')+(error.ref?' · '+error.ref:''));
    }
  }
}
function showSources(button,origin){
  const id=button.dataset.song||current?.id,mode=button.dataset.sourceMode;
  if(!canChoose(get(id)))return;
  if(sourceSheet?.anchor===button)return closeSource(true);
  let anchor=origin||button;
  if(button.closest('#qualityMenu'))anchor=qualityAnchor;
  else if(button.closest('dialog')){
    const row=document.querySelector('main [data-do="more:'+CSS.escape(id)+'"]');
    anchor=!isShown(stageUI)&&row||document.querySelector('.qualityBadge');
  }
  closePanels(true);
  sourceSheet={id,mode,anchor,fromRow:button.classList.contains('sourceChip')};
  setSurface(sourcePicker,true);anchor?.setAttribute('aria-expanded','true');
  if(groupFor(id).length<=1)matchSources(sourceSheet);
  else drawSourceSheet();
  // This element is reused. A short viewport scrolls the whole surface,
  // while a tall one scrolls just the list. Neither should inherit the
  // previous recording's position or scroll the search results behind it.
  sourcePicker.scrollTop=0;
  connectSurface(anchor,sourcePicker,'grow');
  const selected=sourcePicker.querySelector('.sourceOption[aria-pressed=true]')||sourcePicker.querySelector('.sourceOption');
  if(selected){
    selected.focus({preventScroll:true});
    for(const scroller of [selected.parentElement,sourcePicker]){
      if(scroller.scrollHeight<=scroller.clientHeight)continue;
      const within=scroller.getBoundingClientRect(),option=selected.getBoundingClientRect();
      const factor=scroller.offsetHeight/within.height;
      if(option.bottom>within.bottom)scroller.scrollTop+=Math.ceil((option.bottom-within.bottom)*factor)+4;
    }
  }
}
window.addEventListener('resize',placeSource);
$('rightPane').addEventListener('scroll',()=>{
  if(sourceSheet&&anchorMoved(sourceSheet.anchor,sourceSheet.top))closeSource();
},{passive:true});
sourcePicker.addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.stopPropagation();e.preventDefault();closeSource(true);return}
  const buttons=[...sourcePicker.querySelectorAll('button')],index=buttons.indexOf(e.target);
  if(e.key==='Tab'){if(index===(e.shiftKey?0:buttons.length-1))closeSource(true);return}
  if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();e.stopPropagation();
  buttons[(index+buttons.length+(['ArrowDown','ArrowRight'].includes(e.key)?1:-1))%buttons.length].focus();
});
function selectSource(id){
  const state=sourceSheet;
  if(!state||!owner||leaving)return;
  if(id!=='auto'&&!groupFor(state.id).some(t=>t.id===id))return;
  closeSource(true);
  if(state.mode==='lyrics')return chooseLyrics(state.id,id);
  if(id!=='auto')switchRecording(state,id);
}
function replaceRecording(from,to){
  discovery.selectRecording(from,to);
  if(from===to)return [...queue];
  const ids=queue.filter(id=>id!==to);
  const index=ids.indexOf(from);
  if(index>=0)ids[index]=to;
  else ids.push(to);
  return ids;
}
function switchRecording(state,id){
  cancelHandover();
  const playing=current&&groupFor(state.id).some(t=>t.id===current.id);
  const from=playing?current.id:state.id;
  const idle=!audio.getAttribute('src');
  if(!playing||idle&&state.fromRow){
    discovery.selectRecording(state.id,id);
    play(id,visible.length?visible.map(t=>t.id===from?id:t.id):[id],{manualSource:true,fresh:true});
    return;
  }
  if(id===current.id&&!audio.error&&(idle||playingDetails?.source===current.source||playParams.includes('fallback=0'))){
    lockedRecording=id;
    discovery.selectRecording(state.id,id);
    return;
  }
  // A pending automatic request may still return a different provider. Honour
  // the explicit choice even if the row currently has the same song id.
  if(id===current.id&&!playingDetails&&!audio.error&&audio.readyState<2){
    discovery.selectRecording(state.id,id);
    play(id,null,{position:playbackPosition(),paused:!wantPlayback,keepQuality:true,manualSource:true,fresh:true});
    return;
  }
  if(!idle&&!audio.paused&&wantPlayback&&!audio.error&&audio.readyState>=2){
    return prepareRecording(from,id);
  }
  transferLyrics(from,id);
  if(idle){
    const intent=requestedLyrics;
    queue=replaceRecording(from,id);syncNext(id);stopMedia();current=get(id);lockedRecording=id;
    requestedLyrics=intent;
    player();syncTrackStates();
    if(isShown(stageUI))loadLyrics();
    return;
  }
  const wasPlayable=!audio.error&&audio.readyState>=2;
  const rollback=wasPlayable?{id:from,lock:lockedRecording,take:new URLSearchParams(playParams).get('take')}:sourceReturn;
  const position=playbackPosition(),paused=!wantPlayback||audio.ended;
  play(id,replaceRecording(from,id),{position,paused,keepQuality:true,manualSource:true,fresh:true,sameQueue:true,
    rollback:rollback?.id===id&&rollback.lock?null:rollback});
}
// A switch requested during playback may prepare exactly one silent candidate.
// The live stream stays in control until the new decoder is running in sync.
let handover;
function cancelHandover(){handover?.cancel()}
function prepareRecording(from,id){
  cancelPreload();
  const startTime=performance.now();
  const candidate=new Audio(),track=get(id),params=retryQuery(playbackQuery(track,null,true),'manual');
  const key=playKey,src='/api/audio/'+id+params;
  let repair=0,started=false,granted=false;
  const valid=()=>handover?.cancel===cancel&&key===playKey&&current?.id===from&&!leaving;
  function release(){
    clearTimeout(timeout);
    candidate.onloadedmetadata=candidate.onplaying=candidate.onseeked=candidate.onerror=null;
    if(handover?.cancel===cancel)handover=null;
  }
  function cancel(){
    if(audio===candidate)return;
    if(handover?.cancel===cancel)coverQueue.resume();
    release();candidate.pause();candidate.removeAttribute('src');candidate.load();
  }
  function fail(){
    if(valid()){
      toast('所选音源暂不可用，继续使用原音源');
      if(track.source==='qq')showQQHelp(from,'查看 QQ 音乐连接');
    }
    cancel();
  }
  function align(){
    if(!valid()||!get(id))return cancel();
    if(candidate.seeking||candidate.readyState<1)return;
    const target=playbackPosition();
    if(owner&&prefs.short&&shortMedia(track,candidate))return fail();
    if(Number.isFinite(candidate.duration)&&target>=candidate.duration-.05)return fail();
    if(Math.abs(candidate.currentTime-target)>.24){
      if(++repair>3)return fail();
      candidate.currentTime=target;
      return;
    }
    if(!started||candidate.readyState<2)return;
    const paused=!wantPlayback||audio.paused;
    if(paused)candidate.pause();
    release();
    transferLyrics(from,id);
    renditionStart=startTime;
    play(id,replaceRecording(from,id),{paused,keepQuality:true,manualSource:true,sameQueue:true,prepared:{audio:candidate,query:params}});
  }
  function start(url){
    applySpeed(candidate);candidate.src=url;
    candidate.play().catch(e=>{if(valid()&&e.name==='NotAllowedError')fail()});
  }
  const timeout=setTimeout(fail,14500);
  handover={cancel,candidate};
  candidate.crossOrigin='use-credentials';candidate.muted=true;
  candidate.onloadedmetadata=candidate.onseeked=align;
  candidate.onplaying=()=>{started=true;align()};
  candidate.onerror=async()=>{
    if(!valid())return cancel();
    if(!granted&&mayDelegate()){
      granted=true;
      try{
        // WMF may not have sent credentials on its first read. The profile's
        // previous failure must not mask a fresh, user-initiated retry.
        const {grant}=await request('delegate'+params,{id});
        if(!valid())return;
        start(src+'&grant='+grant);return;
      }catch{}
    }
    fail();
  };
  coverQueue.pause();
  toast('正在切换到'+sources[track.source]);
  start(src);
}
function adoptRendition(next){
  const last=audio;
  for(const key of audioHooks){
    next[key]=last[key];last[key]=null;
  }
  streamStarted=false;freshTransfer=false;bandwidth.resetWindow();clearWaiting();clearInterval(fadeTimer);last.pause();
  next.id='audio';gain=1;next.volume=volumeLevel;next.muted=last.muted;applySpeed(next);
  last.replaceWith(next);audio=next;
  last.removeAttribute('src');last.load();
  lastPosition=next.currentTime;
  document.body.classList.toggle('playing',!next.paused);
  coverQueue.resume();
}
function restoreRecording(){
  const target=sourceReturn;
  if(!target||!get(target.id))return false;
  const from=current.id,position=playbackPosition(),paused=!wantPlayback;
  transferLyrics(from,target.id);
  play(target.id,replaceRecording(from,target.id),{position,paused,keepQuality:true,manualSource:!!target.lock,restoring:true,sameQueue:true,take:target.take});
  toast('所选音源暂不可用，正在尝试原音源');
  return true;
}
function setLyricChoice(song,id){
  lyricChoices.delete(song);
  if(id&&id!=='auto'){
    lyricChoices.set(song,id);
    if(lyricChoices.size>200)lyricChoices.delete(lyricChoices.keys().next().value);
  }
}
function transferLyrics(from,to){
  if(requestedLyrics?.song===from)requestedLyrics.song=to;
  setLyricChoice(to,lyricChoices.get(from));
}
function chooseLyrics(song,id){
  if(current?.id===song&&(isShown(stageUI)||prefs.dockLyrics)){
    requestedLyrics={song,id};return loadLyrics(true);
  }
  if(requestedLyrics?.song===song)requestedLyrics=null;
  setLyricChoice(song,id);
  toast('歌词 · '+(id==='auto'?'自动':sources[get(id).source]));
}
// Only a known sibling can supply a missing translation. Its lines can
// supplement existing cues, never replace their text, timing or seek targets.
let translationChecked;
async function checkTranslation(){
  if(!owner||!current?.id.startsWith('s-')||lyricAbort||translationChecked===lyricKey||
    !verses.length||displayedLyric!==current.id||shownLyricProvider()!==current.source||lyricChoices.has(current.id)||
    prefs.lyricMode==='original'||prefs.lyricMode==='both'&&!isShown(stageUI)||current.preview||playingDetails?.preview||
    navigator.onLine===false||saveBandwidth(navigator.connection))return;
  const group=groupFor(current.id);
  if(group.length<2||verses.some(c=>c.translation))return;
  const sibling=translatedSources.map(name=>group.find(t=>t.source===name&&t.source!==current.source&&
    !t.preview&&t.duration&&current.duration&&Math.abs(t.duration-current.duration)<=3)).find(Boolean);
  if(!sibling)return;
  const key=text=>lookupText(text).replace(/[^\p{L}\p{N}]/gu,'');
  const originals=verses.filter(c=>foreignLine(c.text));
  if(originals.length<3)return;
  translationChecked=lyricKey;
  const controller=lyricAbort=new AbortController();
  const timer=setTimeout(()=>controller.abort(),3800);
  const found=await findLyrics(current,controller.signal,{id:sibling.id});
  clearTimeout(timer);
  if(lyricAbort!==controller)return;
  lyricAbort=null;
  if(controller.signal.aborted||!found?.lines||leaving)return;
  // Index by original text so a nearby credit or backing voice cannot
  // mask the right cue. Consume repeated lines in chronological order.
  const candidates=new Map(),matches=new Set(),additions=[];
  for(let i=found.lines.length-1;i>=0;i--){
    const cue=found.lines[i];
    if(!foreignLine(cue.text))continue;
    const line=key(cue.text);
    if(!candidates.has(line))candidates.set(line,[]);
    candidates.get(line).push(cue);
  }
  for(const cue of originals){
    const line=key(cue.text),rows=candidates.get(line);
    if(!rows)continue;
    while(rows.length&&rows.at(-1).time<cue.time-1)rows.pop();
    if(!rows.length||rows.at(-1).time>cue.time+1)continue;
    const other=rows.pop();
    matches.add(line);
    if(other.translation)additions.push([cue,other.translation]);
  }
  if(matches.size<3||!additions.length)return;
  if($('verses').contains(document.activeElement)||scrollUntil){translationChecked=undefined;return}
  for(const [cue,text] of additions)cue.translation=text;
  translationProvider=found.provider||sibling.source;
  if(prefs.lyricMode!=='original')renderLyrics();
}
// Try the current stream first. A timed result outranks plain lyrics. Never
// search for private audio automatically or leave a chain of pending requests.
async function findLyrics(track,signal,selection){
  const pinned=selection?(selection.id==='auto'?'':selection.id):lyricChoices.get(track.id);
  const fallback=owner?groupFor(track.id).filter(t=>t.id!==track.id).slice(0,3):[];
  const order=pinned?[get(pinned)]:[track,...fallback];
  const deadline=Date.now()+11000;
  let plain;
  for(const source of order){
    if(signal.aborted||Date.now()>=deadline||!source)break;
    const primary=source.id===track.id&&!pinned;
    const query=primary?(playParams||mediaQuery(track)):mediaQuery(source,true);
    const ctl=new AbortController(),abort=()=>ctl.abort();
    signal.addEventListener('abort',abort,{once:true});
    const timer=setTimeout(abort,Math.min(order.length>1?3800:11000,deadline-Date.now()));
    try{
      const {lrc,source:provider}=await request('lyrics/'+source.id+query,undefined,false,ctl.signal);
      if(signal.aborted)return;
      if(typeof lrc!=='string'||!lrc.trim())continue;
      const lines=parseLrc(lrc,source.id.startsWith('s-')&&translatedSources.includes(provider||source.source));
      const origin={id:source.id,provider:Object.hasOwn(sources,provider)?provider:''};
      if(lines.length)return {lines,...origin};
      const text=lrc.replace(/^\s*\[(?:by|ti|ar|al|offset|length|re|ve):[^\]]*\]\s*$/gim,'').trim();
      if(text&&!plain)plain={text,...origin};
    }catch{if(signal.aborted)return}
    finally{clearTimeout(timer);signal.removeEventListener('abort',abort)}
  }
  return plain;
}
