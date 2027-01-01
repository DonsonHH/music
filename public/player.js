// Opening or closing either view keeps the live audio, queue and transport controls.
const compactStage=matchMedia('(max-width: 759px) and (orientation: portrait), (max-width: 519px)');
const stageUI=$('stage'),sleeve=$('sleeve'),wash=$('artWash');
let edgeDrag=null,pull=null;
const portrait=()=>compactStage.matches;
function syncFullscreen(){
  const button=stageUI.querySelector('[data-do=expand]');
  const active=!!(document.fullscreenElement||document.webkitFullscreenElement);
  const name=active?'contract':'expand';
  if(button.dataset.icon!==name){
    closeHint();button.dataset.icon=name;updateGlassLabel(button,icon(name));
  }
  button.title=active?'退出全屏':'进入全屏';
  button.setAttribute('aria-label',button.title);
  button.setAttribute('aria-pressed',String(active));
}
async function toggleFullscreen(){
  const root=document.documentElement;
  const exit=document.exitFullscreen||document.webkitExitFullscreen;
  const enter=root.requestFullscreen||root.webkitRequestFullscreen;
  try{
    if(document.fullscreenElement||document.webkitFullscreenElement)await exit.call(document);
    else if(enter)await enter.call(root);
    else toast('当前浏览器不支持全屏');
  }catch{toast('暂时无法切换全屏')}
  finally{syncFullscreen()}
}
for(const name of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(name,syncFullscreen);
function updateLyricButton(){
  const button=$('tools').querySelector('[data-do="lyricView"]');
  if(!button)return;
  const focus=!stageUI.hidden&&stageUI.classList.contains('alternate');
  const showLyrics=stageUI.hidden||(portrait()?!focus:focus);
  updateGlassLabel(button,icon(showLyrics?'lyrics':'artwork',21));
  button.title=stageUI.hidden?'沉浸歌词':showLyrics?'展开歌词':'大封面';
  button.setAttribute('aria-label',button.title);
  button.setAttribute('aria-pressed',String(!showLyrics));
}
function toggleLyrics(){
  if(!current)return;
  if(!isShown(stageUI)){stage(true,portrait());return}
  lyricFollow.reset();
  const lyrics=$('verses'),elements=[sleeve.querySelector('.jacket'),sleeve.querySelector('.stageMeta'),lyrics];
  const boxes=canAnimate()?elements.map(el=>el.getBoundingClientRect()):[];
  const opacity=Number(getComputedStyle(lyrics).opacity);
  stageUI.classList.toggle('alternate');
  layoutMotion(elements,boxes,opacity);
  updateLyricButton();
  progress();syncLyrics(true);
}
// Measure the actual compact player, including the rail, max width and safe
// area. Resize and fullscreen changes can invalidate it during a long listen.
let dockShape,stageMotion,sceneArrival,transportTravel;
function measureDock(){
  const body=document.body,immersive=body.classList.contains('immersive');
  if(immersive)body.classList.remove('immersive');
  const player=$('player'),box=player.getBoundingClientRect(),controls=$('controls').getBoundingClientRect();
  dockShape={width:innerWidth,height:innerHeight,box,controls,radius:getComputedStyle(player).borderTopLeftRadius};
  if(immersive)body.classList.add('immersive');
}
function finishStageMotion(){
  for(const animation of [stageMotion,sceneArrival,transportTravel])animation?.cancel();
  stageMotion=sceneArrival=transportTravel=null;
}
function moveStage(opening){
  if(!canAnimate()||!stageUI.animate)return;
  const scene=stageUI.querySelector('.scene'),controls=$('controls');
  const read=el=>{
    const {clipPath,opacity,transform}=getComputedStyle(el);
    return {clipPath,opacity,transform};
  };
  const start=stageMotion||pullDistance?read(stageUI):null;
  const contentStart=sceneArrival?read(scene):null;
  const controlsStart=transportTravel?getComputedStyle(controls).translate:null;
  finishStageMotion();
  if(!dockShape||dockShape.width!==innerWidth||dockShape.height!==innerHeight)measureDock();
  const {box,radius,controls:small}=dockShape;
  // The aperture, never the lyrics or artwork, changes aspect ratio.
  const compact={clipPath:`inset(${box.top}px ${innerWidth-box.right}px ${innerHeight-box.bottom}px ${box.left}px round ${radius})`,transform:'none',opacity:1};
  const full={clipPath:'inset(0px 0px 0px 0px round 0px)',transform:'none',opacity:1};
  if(start?.clipPath==='none')start.clipPath=full.clipPath;
  const timing={duration:opening?520:410,easing:opening?'cubic-bezier(.21,.78,.23,1)':'cubic-bezier(.44,.04,.34,1)',fill:'both'};
  const motion=stageMotion=stageUI.animate([start||(opening?compact:full),opening?full:compact],timing);
  const gathered={transform:'translateY(10%) scale(.94)',opacity:0};
  const spread={transform:'none',opacity:1};
  sceneArrival=scene.animate([contentStart||(opening?gathered:spread),opening?spread:gathered],timing);
  const large=controls.getBoundingClientRect();
  const towardDock=`${small.left+small.width/2-large.left-large.width/2}px ${small.top+small.height/2-large.top-large.height/2}px`;
  transportTravel=controls.animate([{translate:controlsStart||(opening?towardDock:'none')},{translate:opening?'none':towardDock}],timing);
  if(opening)motion.finished.then(()=>{if(motion===stageMotion){finishStageMotion();placePlayerMenu();placeSource()}},()=>{});
  return motion;
}
const titleLayout=new ResizeObserver(updateTitleMotion);
const dockLayout=new ResizeObserver(updateDockMotion);
function updateDockMotion(){
  scrollTitles($('now'),stageUI.hidden);
}
function scrollTitles(root,visible){
  for(const label of root.querySelectorAll('.meta>strong,.meta>small')){
    const text=label.firstElementChild;
    const travel=text.offsetWidth-label.clientWidth;
    const move=travel>1&&label.clientWidth>0&&canAnimate()&&visible;
    if(move){
      label.style.setProperty('--travel',-travel+'px');
      const cue=label.classList.contains('dockLine')&&verses[activeLine+1];
      const available=cue?(cue.time-playbackPosition()-prefs.offset)/audio.playbackRate:Infinity;
      label.style.setProperty('--duration',Math.max(1.6,Math.min(Math.max(5,travel/32+2.6),available))+'s');
    }
    label.classList.toggle('movingTitle',move);
  }
}
function updateTitleMotion(){
  scrollTitles(sleeve,isShown(stageUI));updateDockMotion();
}
document.addEventListener('visibilitychange',updateTitleMotion);
reduced.addEventListener('change',updateTitleMotion);
document.fonts?.addEventListener('loadingdone',updateTitleMotion);
function stage(show,alternate=false,immediate=false,{preserveDialog=false}={}){
  if(show&&!current)return;
  if(preserveDialog){hideQuality(false,true);closeSource(false,true)}
  else closePanels(immediate);
  if(show){
    if(!document.body.classList.contains('immersive'))measureDock();
    clearPull();
    stageUI.classList.remove('pulling');
    stageUI.style.removeProperty('--pull');
    document.body.classList.add('immersive');
    setSurface(stageUI,true);$('shell').inert=true;
    syncThemeColor();syncTransportFocus();
    stageUI.classList.toggle('alternate',alternate);
    updateLyricButton();setSurface($('notice'),false);
    syncFullscreen();stageArt();updateDockMotion();loadLyrics();
    stageUI.querySelector('[data-do="collapse"]').focus({preventScroll:true});
  }else{
    closePlayerMenu(false,true);edgeDrag=null;pull=null;lyricFollow.reset();
    setSurface(stageUI,false,()=>{
      clearPull();
      sceneMotion?.stop();
      stageUI.style.removeProperty('--pull');
      stageUI.classList.remove('pulling','alternate');
      const priorFocus=document.activeElement;
      $('shell').inert=false;document.body.classList.remove('immersive');
      syncTransportFocus(priorFocus);
      syncThemeColor();updateLyricButton();
      if(!prefs.dockLyrics)updateDockLyrics();
      titleLayout.disconnect();sleeve.replaceChildren();updateDockMotion();
      wash.getContext('2d')?.clearRect(0,0,wash.width,wash.height);
      for(const key of ['--c0','--c1','--c2','--art-dim'])stageUI.style.removeProperty(key);
      // Transport controls remain usable during exit. Do not take focus away
      // from a picker opened mid-transition, and reanchor it to the dock.
      if(isShown($('qualityMenu')))positionQuality();
      if(sourceSheet)placeSource();
      placePlayerMenu();
      placeQueue();
      if(!modal.open&&!sourceSheet&&!isShown($('qualityMenu'))&&
          (document.activeElement===document.body||stageUI.contains(document.activeElement)))
        $('now').querySelector('button')?.focus({preventScroll:true});
      if(document.fullscreenElement||document.webkitFullscreenElement)toggleFullscreen();
    },immediate);
  }
}
function stageArt(){
  const t=current;if(!t)return;
  paintLyricSource();
  // Repainting a heart or changing volume must not reload large provider art.
  if(sleeve.querySelector('.jacket')?.dataset.song!==t.id){
    edgeDrag=null;
    sleeve.innerHTML=`<div class="jacket" data-song="${esc(t.id)}">
      <button class="bigCover" data-do="toggle" aria-label="播放或暂停">${picture(t,'sleeve')}</button>
      <svg viewBox="0 0 100 100" class="edgeSeek" role="slider" tabindex="0" aria-label="封面播放进度" aria-valuemin="0" aria-valuenow="0">
        <path class="edgePath" d="M6 0 H94 A6 6 0 0 1 100 6 V94 A6 6 0 0 1 94 100 H6 A6 6 0 0 1 0 94 V6 A6 6 0 0 1 6 0Z" pathLength="1"/>
        <circle class="edgeDot" r="1.35" cx="6" cy="0"/>
      </svg><output class="edgeTime" hidden></output></div><div class="stageMeta"></div>`;
    const img=sleeve.querySelector('img');
    const draw=()=>{
      if(!img.isConnected||!img.naturalWidth)return;
      const ctx=wash.getContext('2d',{willReadFrequently:true});
      if(!ctx)return;
      ctx.drawImage(img,0,0,14,14);
      const pixels=ctx.getImageData(0,0,14,14).data;
      const taps=[31,78,149],colors=taps.map(i=>'rgb('+[...pixels.slice(i*4,i*4+3)].join(',')+')');
      // Sample the bright end of the existing thumbnail once. Include the
      // three gradient stops, since even a small patch can fill the scene.
      const light=[];
      for(let i=0;i<pixels.length;i+=4)
        light.push(pixels[i]*.213+pixels[i+1]*.715+pixels[i+2]*.072);
      const stops=palette[t.id]?0:Math.max(...taps.map(i=>light[i]));
      light.sort((a,b)=>a-b);
      const highlight=Math.max(stops,light[Math.floor(light.length*.86)]);
      applyColors(palette[t.id]||colors,Math.max(0,(highlight-139)*.0047));
    };
    wash.getContext('2d')?.clearRect(0,0,14,14);
    applyColors(palette[t.id]||palette.evening);
    if(img.complete&&img.naturalWidth)draw();else img.addEventListener('load',draw);
    const edge=sleeve.querySelector('.edgeSeek');
    const hit=edge.querySelector('path').cloneNode();
    hit.setAttribute('class','edgeHit');edge.append(hit);
    edge.addEventListener('keydown',edgeKey);
    edge.addEventListener('pointerdown',beginEdge);
    edge.addEventListener('pointermove',moveEdge);
    edge.addEventListener('pointerup',endEdge);
    edge.addEventListener('lostpointercapture',cancelEdge);
    edge.addEventListener('pointercancel',cancelEdge);
  }
  const meta=sleeve.querySelector('.stageMeta');
  // A library refresh can complete while the listener has moved focus.
  // Keep both action buttons for this recording, including their glass.
  if(!meta.firstElementChild){
    titleLayout.disconnect();
    meta.innerHTML='<div class="meta"><strong><span></span></strong><small><span></span></small></div>'+heart(t.id)+btn('more:'+t.id,'更多操作','more',24);
    titleLayout.observe(meta.firstElementChild);
    for(const el of meta.querySelectorAll('.meta span'))titleLayout.observe(el);
  }
  for(const [selector,text] of [['strong',t.title],['small',t.artist+(t.album&&t.album!==t.title?' · '+t.album:'')]]){
    const label=meta.querySelector(selector);
    if(label.firstElementChild.textContent!==text){
      label.firstElementChild.textContent=text;label.title=text;
    }
  }
  const like=meta.querySelector('[data-do^="like:"]'),liked=likes.includes(t.id);
  if(like.classList.contains('liked')!==liked){
    like.classList.toggle('liked',liked);like.title=liked?'取消喜欢':'喜欢';
    like.setAttribute('aria-label',like.title);updateGlassLabel(like,icon('heart',20,liked));
  }
  progress();
}
function applyColors(colors,dim=0){
  stageUI.style.setProperty('--art-dim',dim.toFixed(3));
  colors.forEach((color,index)=>stageUI.style.setProperty('--c'+index,color));
}
// Cross-fade two static gradients. Sampling the already visible thumbnail
// costs one tiny readback per cover and never schedules an extra image.
const swatch=document.createElement('canvas');
swatch.width=swatch.height=8;
function ambience(colors,reset=false){
  const layer=$('ambience'),lit=layer.querySelector('.lit');
  if(reset){
    for(const el of layer.children){el.className='';el.removeAttribute('style')}
    return;
  }
  const [a,b]=colors;
  if(lit?.style.getPropertyValue('--a')===a&&lit.style.getPropertyValue('--b')===b)return;
  const next=layer.children[lit===layer.firstElementChild?1:0];
  next.style.setProperty('--a',a);next.style.setProperty('--b',b);
  next.className='lit';if(lit)lit.className='';
}
function tintPlayer(t){
  if(!t)return ambience(null,true);
  if(palette[t.id])return ambience(palette[t.id]);
  const img=$('now').querySelector('.mini img');
  function sample(){
    if(!img.isConnected||current?.id!==t.id||!img.naturalWidth)return;
    const ctx=swatch.getContext('2d',{willReadFrequently:true});
    if(!ctx)return;
    ctx.drawImage(img,0,0,8,8);
    const pixels=ctx.getImageData(0,0,8,8).data;
    const colors=[10,53].map(i=>'rgb('+[...pixels.slice(i*4,i*4+3)].join(',')+')');
    ctx.clearRect(0,0,8,8);ambience(colors);
  }
  if(img?.naturalWidth)sample();else img?.addEventListener('load',sample,{once:true});
}
function trackLength(){
  return Number.isFinite(audio.duration)&&audio.getAttribute('src')?audio.duration:current?.duration||0;
}
function paintEdge(position,duration){
  const edge=sleeve.querySelector('.edgeSeek');
  if(!edge||!prefs.coverProgress||!edge.getClientRects().length)return;
  const value=edgeDrag?edgeDrag.ratio:duration?Math.min(1,Math.max(0,position/duration)):0;
  const path=edge.querySelector('path'),dot=edge.querySelector('circle');
  const point=path.getPointAtLength(path.getTotalLength()*value);
  path.style.strokeDashoffset=String(1-value);
  dot.setAttribute('cx',point.x);dot.setAttribute('cy',point.y);
  edge.setAttribute('aria-valuenow',Math.round(value*100));
  edge.setAttribute('aria-valuetext',fmt(duration*value)+' / '+fmt(duration));
  edge.setAttribute('aria-disabled',String(!duration));
}
function edgeKey(e){
  const total=trackLength(),pos=playbackPosition();
  const key={ArrowUp:pos+5,ArrowRight:pos+5,ArrowLeft:pos-5,ArrowDown:pos-5,Home:0,End:total};
  if(!Object.hasOwn(key,e.key))return;
  e.preventDefault();e.stopPropagation();
  if(total)seekElapsed(Math.max(0,Math.min(key[e.key],total)));
}
function seekElapsed(seconds){
  scrollUntil=0;
  if(!audio.getAttribute('src'))playFromHere(seconds);
  else requestSeek(seconds);
  progress();
}
function beginEdge(e){
  if(!e.isPrimary||e.button!==0||!trackLength())return;
  e.stopPropagation();e.preventDefault();
  e.currentTarget.setPointerCapture(e.pointerId);
  edgeDrag={pointer:e.pointerId,rect:e.currentTarget.getBoundingClientRect(),ratio:0};
  moveEdge(e);
}
function moveEdge(e){
  if(edgeDrag?.pointer!==e.pointerId)return;
  const rect=edgeDrag.rect,clamp=n=>Math.max(0,Math.min(1,n));
  const x=clamp((e.clientX-rect.left)/rect.width),y=clamp((e.clientY-rect.top)/rect.height);
  const sides=[y,1-x,1-y,x],side=sides.indexOf(Math.min(...sides));
  // Project the pointer onto the same rounded path used for playback.
  // Its start is six percent in from the upper-left corner.
  const along=[x,y,1-x,1-y][side],quarter=88+3*Math.PI;
  const straight=Math.min(88,Math.max(0,along*100-6));
  const corner=along>.94?6*Math.atan2(along-.94,Math.max(0,.06-sides[side])):0;
  const leading=along<.06?6*Math.atan2(.06-along,Math.max(0,.06-sides[side])):0;
  const position=side*quarter+straight+corner-leading;
  edgeDrag.ratio=position<0?0:Math.min(1,position/(4*quarter));
  const text=sleeve.querySelector('.edgeTime');
  text.hidden=false;text.textContent=fmt(trackLength()*edgeDrag.ratio);
  paintEdge(0,trackLength());
}
function endEdge(e){
  if(edgeDrag?.pointer!==e.pointerId)return;
  moveEdge(e);
  const time=trackLength()*edgeDrag.ratio;
  cancelEdge(e);seekElapsed(time);
}
function cancelEdge(e){
  if(edgeDrag?.pointer!==e.pointerId)return;
  edgeDrag=null;sleeve.querySelector('.edgeTime').hidden=true;progress();
}
compactStage.addEventListener('change',()=>{
  sceneMotion?.stop();
  stageUI.classList.remove('alternate');updateLyricButton();
});
const stageObserver=new ResizeObserver(()=>{if(!stageUI.hidden)syncLyrics(true)});
stageObserver.observe($('verses'));
// The top handle can be dragged without stealing touches from lyrics or controls.
const stageTop=stageUI.querySelector('.stageTop');
let pullSpring,pullDistance=0;
const lights=stageUI.querySelector('.aurora');
function drawPull(y){
  pullDistance=y;
  const depth=Math.min(.085,Math.max(0,y/innerHeight)*.34);
  stageUI.style.setProperty('--pull',y+'px');
  stageUI.style.setProperty('--pullScale',String(1-depth));
  lights.style.opacity=String(1-depth*3.6);
  const mist=Math.min(1,depth*10);
  stageUI.style.setProperty('--mist',String(mist));
}
function clearPull(){
  pullSpring?.stop();pullSpring=null;pullDistance=0;
  for(const key of ['--pull','--pullScale','--mist'])stageUI.style.removeProperty(key);
  lights.style.removeProperty('opacity');stageUI.classList.remove('recoiling');
}
stageTop.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||e.target.closest('button')||!isShown(stageUI))return;
  finishStageMotion();pullSpring?.stop();
  pull={y:e.clientY-pullDistance,pointer:e.pointerId,at:e.timeStamp,last:e.clientY,speed:0};
  stageTop.setPointerCapture(e.pointerId);
  stageUI.classList.add('pulling');
});
stageTop.addEventListener('pointermove',e=>{
  if(e.pointerId!==pull?.pointer)return;
  const dy=Math.max(0,e.clientY-pull.y);
  pull.speed=(e.clientY-pull.last)/Math.max(1,e.timeStamp-pull.at);
  pull.at=e.timeStamp;pull.last=e.clientY;
  drawPull(dy<160?dy:160+Math.sqrt(dy-160)*6);
});
function releaseStage(e){
  if(e.pointerId!==pull?.pointer)return;
  const dy=e.clientY-pull.y;
  const speed=e.timeStamp-pull.at<90?Math.max(-2,Math.min(2,pull.speed)):0;
  const close=e.type==='pointerup'&&(dy>65||dy>24&&speed>.65);
  stageUI.classList.remove('pulling');pull=null;
  if(!canAnimate()){clearPull();if(close)stage(false);return}
  stageUI.classList.add('recoiling');
  if(close){
    stage(false);
  }else{
    pullSpring=springMotion(pullDistance,0,drawPull,{omega:22,zeta:.75,velocity:speed*1000,done:clearPull});
  }
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])stageTop.addEventListener(event,releaseStage);

// A horizontal flick belongs to the cover, never to the perimeter or lyrics.
function bindSkipGesture(surface){
  let gesture;
  surface.addEventListener('touchstart',e=>{
    const target=e.target.closest('.open,.bigCover');
    const t=e.touches[0];
    gesture=e.touches.length===1&&target?{target,x:t.clientX,y:t.clientY,key:playKey}:null;
  },{passive:true});
  surface.addEventListener('touchmove',e=>{
    if(!gesture||e.touches.length!==1)return;
    const dx=Math.abs(e.touches[0].clientX-gesture.x),dy=Math.abs(e.touches[0].clientY-gesture.y);
    if(dx>12&&dx>dy*1.8&&e.cancelable)e.preventDefault();
  },{passive:false});
  surface.addEventListener('touchcancel',()=>{gesture=null},{passive:true});
  surface.addEventListener('touchend',e=>{
    const start=gesture;gesture=null;
    if(!start||start.key!==playKey||!start.target.isConnected||e.touches.length)return;
    const finger=e.changedTouches[0],dx=finger.clientX-start.x,dy=finger.clientY-start.y;
    if(Math.abs(dx)<48||Math.abs(dx)<Math.abs(dy)*1.8)return;
    if(e.cancelable)e.preventDefault();
    step(dx<0?1:-1);
  },{passive:false});
}
bindSkipGesture($('now'));
bindSkipGesture(sleeve);
