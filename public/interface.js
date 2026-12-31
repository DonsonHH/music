// The same shell is shared by anonymous and private profiles. Keep only
// display preferences in local storage and never persist the search text.
const rail=$('rail'),pane=$('rightPane'),compactRail=matchMedia('(max-width:1079px)');
const themeItems={system:'跟随系统',light:'浅色',dark:'深色'};
const themeIcons={system:'screen',light:'sun',dark:'moon'};
function railTools(){
  return '<div class="railTools">'+glassChoice('切换主题',themeItems,prefs.theme,'data-rail-theme','quickTheme')+
    '<button data-do="foldRail" aria-controls="rail">'+icon('collapseRail',18)+'<span></span></button></div>';
}
function updateRail(){
  hideTracker();clearLight();
  const collapsed=!mobileNav.matches&&read(prefName()+'.compact',compactRail.matches)===true;
  document.body.classList.toggle('compactRail',collapsed);
  const fold=rail.querySelector('[data-do=foldRail]');
  if(!fold)return;
  fold.querySelector('span').textContent=collapsed?'展开':'收起';
  fold.setAttribute('aria-expanded',String(!collapsed));
  fold.setAttribute('aria-label',(collapsed?'展开':'收起')+'侧栏');
  fold.title=fold.getAttribute('aria-label');
  for(const b of rail.querySelectorAll('.navrow,.firstList,.quickTheme')){
    const label=b.textContent.trim();
    b.title=label;
    if(!b.classList.contains('quickTheme'))b.setAttribute('aria-label',label);
    if(b.classList.contains('selected'))b.setAttribute('aria-current','page');
  }
}
let foldTimer;
function foldRail(){
  if(mobileNav.matches)return;
  clearTimeout(foldTimer);
  if(canAnimate()){
    document.body.classList.add('railChanging');
    foldTimer=setTimeout(()=>document.body.classList.remove('railChanging'),370);
  }
  save(prefName()+'.compact',!document.body.classList.contains('compactRail'));
  updateRail();
}
compactRail.addEventListener('change',updateRail);
mobileNav.addEventListener('change',updateRail);
const paneSize=new ResizeObserver(()=>{
  const gutter=pane.offsetWidth-pane.clientWidth;
  document.body.style.setProperty('--gutter',gutter+'px');
});
paneSize.observe(pane);

// Native tabbing can leave part of a row under the fixed player. Only
// adjust keyboard navigation: restoring focus after a late response must
// preserve a user's manual scroll. The row owns the sticky toolbar margin.
document.addEventListener('keydown',event=>{
  if(event.key!=='Tab'||event.altKey||event.ctrlKey||event.metaKey)return;
  requestAnimationFrame(()=>{
    const target=document.activeElement;
    if(event.defaultPrevented||target===event.target||!$('content').contains(target))return;
    const row=target.closest('.browseRows.choosing .track');
    if(row){
      // A browser can consider the row visible even under the sticky
      // selection toolbar. Its measured height changes when actions wrap.
      const bar=$('content').querySelector('.browseBatch.selecting');
      if(bar){
        const top=bar.getBoundingClientRect().bottom+4,bottom=$('player').getBoundingClientRect().top-4;
        const box=row.getBoundingClientRect();
        const r=box.height<=bottom-top?box:target.getBoundingClientRect();
        const delta=r.top<top?r.top-top:Math.max(0,r.bottom-bottom);
        if(delta)pane.scrollBy({top:delta,behavior:'instant'});
        return;
      }
    }
    const control=target.closest('dm-widget,.liquidRange,.switchGlass')||target;
    control.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  });
},true);

// The horizontal gesture is restricted to the drawer. Vertical list scrolling,
// button taps and the system back gesture at the viewport edge remain native.
let railSwipe;
rail.addEventListener('pointerdown',e=>{
  if(!mobileNav.matches||!e.isPrimary||e.button!==0||!document.body.classList.contains('menu'))return;
  railSwipe={id:e.pointerId,x:e.clientX,y:e.clientY};
});
rail.addEventListener('pointermove',e=>{
  if(railSwipe?.id!==e.pointerId)return;
  const dx=e.clientX-railSwipe.x,dy=Math.abs(e.clientY-railSwipe.y);
  if(!railSwipe.active){
    if(dy>10&&dy>Math.abs(dx)){railSwipe=null;return}
    if(dx>=-12||-dx<dy*1.5)return;
    railSwipe.active=true;rail.setPointerCapture(e.pointerId);rail.classList.add('swiping');
  }
  rail.style.setProperty('--swipe',Math.min(dx,0)+'px');
});
function finishRailSwipe(e){
  if(railSwipe?.id!==e.pointerId)return;
  const close=railSwipe.active&&e.type==='pointerup'&&railSwipe.x-e.clientX>54;
  railSwipe=null;rail.classList.remove('swiping');rail.style.removeProperty('--swipe');
  if(close)setMenu(false);
}
for(const name of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(name,finishRailSwipe,true);

const queryBox=$('query'),clearQuery=$('clearSearch');
function syncSearch(){
  const hasText=!!queryBox.value;
  $('search').classList.toggle('hasQuery',hasText);
  clearQuery.inert=!hasText;
  if(hasText)clearQuery.hidden=false;
  else if(!canAnimate())clearQuery.hidden=true;
  else if(!clearQuery.hidden){
    const motions=clearQuery.getAnimations();
    Promise.allSettled(motions.map(m=>m.finished)).then(()=>{if(!queryBox.value)clearQuery.hidden=true});
  }
}
queryBox.addEventListener('input',syncSearch);
clearQuery.addEventListener('mousedown',e=>e.preventDefault());
clearQuery.addEventListener('click',()=>{
  queryBox.value='';syncSearch();queryBox.focus();
});

function syncThemeControls(){
  const quick=rail.querySelector('.quickTheme'),setting=pane.querySelector('[data-pref=theme]');
  if(quick){
    reflectChoice(quick,prefs.theme);
    quick.querySelector('svg').outerHTML=icon(themeIcons[prefs.theme],18);
    quick.title=themeItems[prefs.theme];
  }
  if(setting)reflectChoice(setting,prefs.theme);
}
rail.addEventListener('change',e=>{
  if(!e.target.hasAttribute('data-rail-theme'))return;
  prefs.theme=e.target.value;save(prefName(),prefs);applyAppearance();syncThemeControls();
});
// The optional renderer is a static same-origin script. It sees only screen
// geometry and palette colours. Controls stay usable if it never arrives.
const lowGlass=matchMedia('(prefers-reduced-transparency:reduce),(forced-colors:active)');
const finePointer=matchMedia('(hover:hover) and (pointer:fine)');
const effectsAllowed=()=>!lensFailed&&canAnimate()&&!lowGlass.matches&&!navigator.connection?.saveData;
let lensFailed=false,lensLoading=false,lensUsed=false,lensIdle=0,lightFrame=0;
const awaitingLens=new Map();
function lensUnavailable(){
  lensFailed=true;lensLoading=false;syncEffects();
}
window.addEventListener('dm:lens-unavailable',lensUnavailable,{once:true});
function requestLens(){
  if(!effectsAllowed()||lensLoading||window.dmLens)return;
  const entry=document.querySelector('script[data-lens-src]');
  if(!entry)return lensUnavailable();
  const {lensSrc,lensIntegrity}=entry.dataset;
  if(!/^\/v\/[0-9a-f]{64}\/lens\.js$/.test(lensSrc)||!/^sha256-[A-Za-z0-9+/]{43}=$/.test(lensIntegrity))return lensUnavailable();
  const script=document.createElement('script');
  lensLoading=true;script.async=true;script.src=lensSrc;script.integrity=lensIntegrity;
  script.fetchPriority='low';
  script.onload=()=>{
    lensLoading=false;
    if(!window.dmLens)return lensUnavailable();
    if(effectsAllowed()){
      // Preload just the script on idle. Starting an OffscreenCanvas worker
      // as the page is being reloaded can crash Firefox on a rapid retry.
      for(const [el,kind] of awaitingLens)if(el.isConnected)window.dmLens.track(el,kind,true);
    }
    awaitingLens.clear();
  };
  script.onerror=()=>{script.remove();lensUnavailable()};
  document.head.append(script);
}
function trackLens(el,kind,active){
  if(!el)return;
  if(kind==='press'&&el.hasAttribute('data-glass-mounted'))active=false;
  if(!active){
    awaitingLens.delete(el);
    window.dmLens?.track(el,kind,false);
    return;
  }
  if(!effectsAllowed()||!el.isConnected||el.closest('dialog'))return;
  lensUsed=true;
  if(window.dmLens)return window.dmLens.track(el,kind,true);
  if(awaitingLens.size>=6)awaitingLens.delete(awaitingLens.keys().next().value);
  awaitingLens.set(el,kind);requestLens();
}
let activeEffects=false;
function syncEffects(){
  if(!effectsAllowed()){
    activeEffects=false;
    window.dmGlass?.clear();
    awaitingLens.clear();
    if(lensIdle){
      if(window.cancelIdleCallback)cancelIdleCallback(lensIdle);else clearTimeout(lensIdle);
      lensIdle=0;
    }
    releasePresses();
    for(const pulse of document.querySelectorAll('.control-pulse')){for(const a of pulse.getAnimations())a.cancel();pulse.remove()}
    window.dmLens?.destroy();
    return;
  }
  if(!activeEffects){
    activeEffects=true;
    if(window.dmGlass?.status==='ready')queueMicrotask(()=>{
      if(effectsAllowed())window.dispatchEvent(new Event('dm:glass-ready'));
    });
  }
  if(!lensLoading&&!lensIdle&&!$('lensLayer')&&document.readyState==='complete'){
    const idle=()=>{
      lensIdle=0;
      if(!effectsAllowed())return;
      if(!window.dmLens)requestLens();
      else if(lensUsed)window.dmLens.warm();
    };
    lensIdle=window.requestIdleCallback?requestIdleCallback(idle,{timeout:2200}):setTimeout(idle,280);
  }
}
for(const query of [lowGlass,reduced])query.addEventListener('change',syncEffects);
navigator.connection?.addEventListener?.('change',syncEffects);
window.addEventListener('load',syncEffects,{once:true});
window.addEventListener('pageshow',event=>{if(event.persisted)syncEffects()});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)activeEffects=false;
  else syncEffects();
});

// Every range remains a native input for assistive devices and keyboard use.
// Only its visual thumb moves. A programmatic playhead update never wakes GL.
const rangeStates=new WeakMap();
const rangeSize=new ResizeObserver(entries=>{
  for(const {target,contentRect} of entries){
    if(!target.isConnected){rangeSize.unobserve(target);continue}
    const input=target.querySelector('input'),state=rangeStates.get(input);
    if(state&&contentRect.width){state.width=contentRect.width;state.draw()}
  }
});
function paintRange(input,ratio){
  const parent=input.parentElement;
  if(!parent.classList.contains('liquidRange'))return;
  let state=rangeStates.get(input);
  if(!state){
    const orb=input.nextElementSibling;
    state={width:parent.clientWidth,ratio:0,held:false,scale:0};
    state.draw=()=>{
      const x=state.width*state.ratio;
      const s=state.scale;
      orb.style.transform='translate3d('+x+'px,-50%,0) scale('+(1+.76*s)+','+(1+.28*s)+')';
    };
    state.resize=held=>{
      state.held=held;
      if(held)trackLens(orb,'range',true);
      if(state.ease)state.ease.to(Number(held));
      else state.ease=springMotion(0,Number(held),v=>{
        state.scale=v;state.draw();
      },{omega:22,zeta:.68,done:()=>{if(!state.held)trackLens(orb,'range',false)}});
    };
    rangeStates.set(input,state);rangeSize.observe(parent);
  }
  state.ratio=Math.min(1,Math.max(0,ratio));
  const rail=input.id==='seek'||input.id==='volume'?parent:input;
  rail.style.setProperty('--pct',100*state.ratio+'%');state.draw();
}
const switches=new WeakMap();
function setDrop(input,press){
  const drop=input.nextElementSibling;
  if(!drop?.classList.contains('switchDrop'))return;
  let controller=switches.get(input);
  if(!controller){
    const side=input.checked?1:0;
    let position=press===undefined?1-side:side,held=0,dx=0;
    const draw=()=>{
      const speed=Math.min(.38,Math.abs(dx)*.032);
      const stretch=1+speed+held*.22;
      drop.style.transform='translate3d('+(position*20)+'px,0,0) scale('+stretch+','+(1-.32*speed+held*.06)+')';
    };
    const done=()=>{if(!input.matches(':active')&&held===0&&Math.abs(position-Number(input.checked))<.0005)trackLens(drop,'switch',false)};
    const move=springMotion(position,position,(v,speed)=>{position=v;dx=speed;draw()},{omega:22,zeta:.68,done});
    const grip=springMotion(0,0,v=>{held=v;draw()},{omega:18,zeta:.48,done});
    controller={move,grip};switches.set(input,controller);
  }
  trackLens(drop,'switch',true);
  if(press===undefined)controller.move.to(input.checked?1:0);
  else controller.grip.to(press?1:0);
}
document.addEventListener('change',e=>{
  if(e.target.matches('.switchGlass input'))setDrop(e.target);
},true);

const motionTarget='button:not(:disabled):not(.rowPlay,.open,.bigCover,.browseDisc,.brand,.card,#verses button,.platformCheck [data-glass-host],[data-lens-tabs] button,dm-widget button,dm-actions button,#controls .ic:not(.mainPlay)),.choiceOption,.glassChoice';
const lightTarget=motionTarget+',.card,.browseConnect,.browseWarning,.browseFeature,.prefHead,.prefRow,.collectionTop,.remoteAlbum,.platformLine,#search,dialog input';
// A shared surface for related controls. Stay under the renderer's six
// active targets and avoid any WebGL work per song or per table row.
function opticalTarget(el){
  if(!el||el.closest('.queueRows'))return null;
  const host=glassControls.host(el);
  return host&&!host.matches(passiveGlass)?host:null;
}
let light,lightTargetNode,lightX=0,lightY=0,hoverButton;
const pressTargets=new Map(),pressure=new WeakMap();
// Hover and keyboard users get the same short label. Holding an icon on
// touch reveals its meaning without accidentally downloading or playing.
const helpSelector='.glyphAction:not(:disabled),.sourceChip,.platformBadge[title],button.ic[title]:enabled,.qualityHead button[title]:enabled';
let hintWait,hintNode,hintOwner,heldHint,blockHintClick;
function closeHint(){
  clearTimeout(hintWait);
  hintNode?.remove();hintNode=hintOwner=heldHint=null;
}
function showHint(el){
  const dialog=el.closest('dialog');
  if(!el.isConnected||!el.title||el.getAttribute('aria-expanded')==='true'||el.closest('[hidden],[inert]')||modal.open!==!!dialog||dialog&&!isShown(dialog))return closeHint();
  const node=hintNode=document.createElement('div');
  node.id='actionHint';node.setAttribute('aria-hidden','true');node.textContent=el.title;
  (dialog||document.body).append(node);
  const r=el.getBoundingClientRect(),w=node.offsetWidth,h=node.offsetHeight;
  const box=dialog?.getBoundingClientRect()||{left:0,top:0,right:innerWidth,bottom:innerHeight};
  const x=Math.min(box.right-w-9,Math.max(box.left+9,r.left+(r.width-w)/2));
  const y=r.top-h>box.top+16?r.top-h-9:Math.min(r.bottom+9,box.bottom-h-9);
  if(dialog)node.style.position='absolute';
  node.style.left=x-box.left+(dialog?.scrollLeft||0)+'px';
  node.style.top=y-box.top+(dialog?.scrollTop||0)+'px';
}
function helpOwner(node){
  return node.closest('.glyphAction:not(:disabled),.sourceChip')||node.closest(helpSelector);
}
document.addEventListener('pointerover',event=>{
  if(event.pointerType!=='mouse'||!finePointer.matches||event.buttons)return;
  const el=helpOwner(event.target);
  if(!el||el===hintOwner)return;
  const warm=!!hintNode;closeHint();hintOwner=el;
  hintWait=setTimeout(()=>showHint(el),warm?50:460);
});
document.addEventListener('pointerout',event=>{
  if(event.pointerType==='mouse'&&hintOwner&&!hintOwner.contains(event.relatedTarget)&&!heldHint)closeHint();
});
document.addEventListener('focusin',event=>{
  if(heldHint||event.target===hintOwner)return;
  closeHint();
  const el=helpOwner(event.target);
  if(el&&el.matches(':focus-visible')){hintOwner=el;showHint(el)}
});
document.addEventListener('pointerdown',event=>{
  blockHintClick=null;closeHint();
  if(event.pointerType!=='touch'||!event.isPrimary||event.target.closest('[data-do=loop]'))return;
  const el=helpOwner(event.target);
  if(!el)return;
  hintOwner=el;heldHint={id:event.pointerId,x:event.clientX,y:event.clientY};
  hintWait=setTimeout(()=>{
    showHint(el);
    if(hintNode)blockHintClick=el.closest('button')||el;
  },470);
},true);
document.addEventListener('pointermove',event=>{
  if(heldHint?.id===event.pointerId&&Math.hypot(event.clientX-heldHint.x,event.clientY-heldHint.y)>10)closeHint();
},{passive:true});
document.addEventListener('pointerup',event=>{
  if(event.pointerId!==heldHint?.id)return;
  heldHint=null;
  if(!hintNode)return closeHint();
  hintWait=setTimeout(closeHint,1150);
},true);
document.addEventListener('click',event=>{
  if(blockHintClick&&blockHintClick.contains(event.target)&&event.detail){
    event.preventDefault();event.stopImmediatePropagation();
  }else closeHint();
  blockHintClick=null;
},true);
document.addEventListener('keydown',closeHint,true);
document.addEventListener('pointercancel',closeHint,true);
document.addEventListener('scroll',event=>{
  if(hintOwner&&event.target!==$('verses'))closeHint();
},{capture:true,passive:true});
window.addEventListener('blur',closeHint);
window.addEventListener('resize',closeHint);
modal.addEventListener('close',closeHint);
function forgetDetachedHint(){if(hintOwner&&!hintOwner.isConnected)closeHint()}
new MutationObserver(forgetDetachedHint).observe($('content'),{childList:true,subtree:true});
function hoverControl(button){
  if(hoverButton===button)return;
  const old=hoverButton;hoverButton=button;
  if(old){trackLens(old,'press',false);pressControl(old,false)}
  if(button){trackLens(button,'press',true);pressControl(button,false)}
}
function clearLight(){
  cancelAnimationFrame(lightFrame);lightFrame=0;
  hoverControl(null);lightTargetNode=null;
  light?.remove();
}
function illuminate(x,y,el){
  if(!el||!finePointer.matches||!effectsAllowed()||el.classList.contains('destructive'))return clearLight();
  const button=opticalTarget(el);
  hoverControl(button);
  if(button?.hasAttribute('data-glass-mounted')){
    cancelAnimationFrame(lightFrame);lightFrame=0;lightTargetNode=null;light?.remove();return;
  }
  lightTargetNode=el;lightX=x;lightY=y;
  if(lightFrame)return;
  lightFrame=requestAnimationFrame(()=>{
    lightFrame=0;
    const target=lightTargetNode;
    if(!target?.isConnected)return clearLight();
    const r=target.getBoundingClientRect();
    if(!light){
      light=document.createElement('i');light.className='control-light';light.setAttribute('aria-hidden','true');
    }
    const host=target.closest('dialog')||document.body;
    if(light.parentNode!==host)host.append(light);
    const origin=host===modal?host.getBoundingClientRect():null;
    Object.assign(light.style,{width:r.width+'px',height:r.height+'px',borderRadius:getComputedStyle(target).borderRadius,
      transform:'translate3d('+(r.x-(origin?.x||0))+'px,'+(r.y-(origin?.y||0))+'px,0)',
      background:'radial-gradient(ellipse 105px 72px at '+(lightX-r.x)+'px '+(lightY-r.y)+'px,#ffffff21,transparent 95%)'});
  });
}
function pressControl(el,active){
  if(!el)return;
  if(!effectsAllowed()||!el.isConnected){
    const state=pressure.get(el);
    state?.x.stop();state?.y.stop();pressure.delete(el);el.style.removeProperty('scale');return;
  }
  let state=pressure.get(el);
  if(!state){
    let x=1,y=1;
    const draw=()=>{el.style.scale=x+' '+y};
    state={
      x:springMotion(1,1,v=>{x=v;draw()},{omega:18,zeta:.48}),
      y:springMotion(1,1,v=>{y=v;draw()},{omega:13,zeta:.40})
    };
    pressure.set(el,state);
  }
  const hover=el===hoverButton,group=el.matches(actionBars);
  const width=group?1.016:1.038;
  state.x.to(active?(group?1.033:1.075):hover?width:1,active ? .26 : undefined);
  state.y.to(active?1.08:hover?1.04:1,active ? .38 : undefined);
}
function ripple(el,x,y){
  const b=el.getBoundingClientRect(),surface=el.closest('dialog')||document.body;
  const origin=surface===modal?surface.getBoundingClientRect():null;
  const wave=document.createElement('i');
  wave.className='control-pulse';wave.setAttribute('aria-hidden','true');
  const size=Math.min(132,Math.max(40,b.width*.82));
  Object.assign(wave.style,{left:(x-size/2-(origin?.x||0))+'px',top:(y-size/2-(origin?.y||0))+'px',
    width:size+'px',height:size+'px',clipPath:'inset('+(b.top-y+size/2)+'px '+(x-b.right+size/2)+'px '+(y-b.bottom+size/2)+'px '+(b.left-x+size/2)+'px round '+getComputedStyle(el).borderRadius+')'});
  surface.append(wave);
  const pulse=wave.animate([{transform:'scale(.2)',opacity:.56},{transform:'scale(1)',opacity:0}],{duration:420,easing:'cubic-bezier(.15,.82,.31,1)'});
  pulse.finished.then(()=>wave.remove(),()=>wave.remove());
}
function pressEnd(event){
  const state=pressTargets.get(event.pointerId);
  if(!state)return;
  pressTargets.delete(event.pointerId);
  if(state.range)return state.range.resize(false);
  if(state.toggle)return setDrop(state.toggle,false);
  const target=state.optic||state.el;
  if(state.pulled){
    const offset=target.style.translate;
    target.style.removeProperty('translate');
    if(effectsAllowed()&&target.isConnected)target.animate([{translate:offset},{translate:'0 0'}],
      {duration:320,easing:'cubic-bezier(.18,1.48,.37,1)'});
  }
  pressControl(target,false);
  if(state.optic&&state.optic!==hoverButton)trackLens(state.optic,'press',false);
}
document.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary)return;
  const range=rangeStates.get(e.target);
  if(range){pressTargets.set(e.pointerId,{range});range.resize(true);return}
  const toggle=e.target.closest('.switchGlass')?.querySelector('input');
  if(toggle){pressTargets.set(e.pointerId,{toggle});setDrop(toggle,true);return}
  const el=e.target.closest(motionTarget);
  if(!el||!effectsAllowed())return;
  const optic=opticalTarget(el);
  pressTargets.set(e.pointerId,{el,optic,x:e.clientX,y:e.clientY});
  if(optic||!el.closest(segmentRail+',.option,.choiceOption,.sourceOption,.navrow'))pressControl(optic||el,true);
  if(optic)trackLens(optic,'press',true);
  if(!optic?.hasAttribute('data-glass-mounted'))ripple(el,e.clientX,e.clientY);
},true);
for(const event of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(event,pressEnd,true);
function releasePresses(){
  for(const pointerId of pressTargets.keys())pressEnd({pointerId});
  clearLight();hideTracker();
}
window.addEventListener('blur',releasePresses);
window.addEventListener('pagehide',releasePresses);
document.addEventListener('visibilitychange',()=>{if(document.hidden)releasePresses()});
document.addEventListener('pointermove',e=>{
  const state=pressTargets.get(e.pointerId);
  if(state?.optic&&effectsAllowed()&&state.optic.isConnected){
    const dx=e.clientX-state.x,dy=e.clientY-state.y;
    if(e.pointerType==='touch'&&Math.abs(dy)>Math.abs(dx))return;
    if(!state.pulled&&Math.hypot(dx,dy)<4)return;
    state.pulled=true;
    state.optic.style.translate=8*Math.tanh(dx/45)+'px '+6*Math.tanh(dy/45)+'px';
    return;
  }
  if(e.pointerType==='mouse'&&!e.buttons)illuminate(e.clientX,e.clientY,e.target.closest(lightTarget));
},{passive:true});
document.addEventListener('pointerout',e=>{if(!e.relatedTarget||hoverButton&&!hoverButton.contains(e.relatedTarget))clearLight()});
function clearSurfaceLight(surface){
  if(lightTargetNode&&(!lightTargetNode.isConnected||surface.contains(lightTargetNode)))clearLight();
}
modal.addEventListener('close',()=>clearSurfaceLight(modal));
document.addEventListener('scroll',clearLight,{capture:true,passive:true});

// One hover tracker independent of the persistent selection. The anchored
// tooltip lives outside the scrolling drawer so clipped labels remain legible.
const tracker=document.createElement('i'),railTip=document.createElement('div');
tracker.className='rail-tracker';tracker.hidden=true;tracker.setAttribute('aria-hidden','true');rail.append(tracker);
railTip.className='railTip';railTip.setAttribute('role','tooltip');railTip.hidden=true;document.body.append(railTip);
let hoverRail=null,trackerY,tipTimer;
function hideTracker(){
  clearTimeout(tipTimer);railTip.hidden=true;hoverRail=null;
  trackerY?.stop();tracker.hidden=true;
  trackLens(tracker,'travel',false);
}
function followRail(button){
  if(!button||mobileNav.matches||!finePointer.matches)return hideTracker();
  if(hoverRail===button)return;
  hoverRail=button;
  const r=button.getBoundingClientRect(),base=rail.getBoundingClientRect();
  if(document.body.classList.contains('compactRail')){
    clearTimeout(tipTimer);
    const show=()=>{
      if(!button.isConnected||hoverRail!==button)return;
      railTip.textContent=button.getAttribute('aria-label')||button.title;
      railTip.style.left=(base.right+8)+'px';railTip.style.top=(r.top+r.height/2)+'px';railTip.hidden=false;
    };
    if(railTip.hidden)tipTimer=setTimeout(show,270);else show();
  }
  if(!effectsAllowed())return;
  const y=r.top-base.top-1;
  tracker.style.width=r.width+'px';tracker.style.height=r.height+'px';tracker.style.left=r.left-base.left-1+'px';
  const draw=(v,speed)=>{tracker.style.transform='translate3d(0,'+v+'px,0) scaleY('+(1+Math.min(.13,Math.abs(speed)/6000))+')'};
  if(tracker.hidden||!trackerY){
    trackerY?.stop();trackerY=springMotion(y,y,draw,{omega:16,zeta:.62});
    tracker.hidden=false;trackLens(tracker,'travel',true);
  }else{trackerY.to(y);trackLens(tracker,'travel',true)}
}
rail.addEventListener('pointerover',e=>{
  if(e.pointerType==='mouse')followRail(e.target.closest('.navrow,.railTools button'));
});
rail.addEventListener('focusin',e=>{
  if(e.target.matches(':focus-visible'))followRail(e.target.closest('.navrow,.railTools button'));
});
rail.addEventListener('focusout',hideTracker);
rail.addEventListener('pointerleave',hideTracker);
rail.addEventListener('scroll',hideTracker,true);
window.addEventListener('resize',()=>{hideTracker();clearLight()});
// A promise belongs to the form that started it. A late login error must
// never appear over a different dialog, even if both contain a password field.
function markPending(button,pending){
  button.disabled=pending;
  if(pending){button.setAttribute('aria-busy','true');return}
  button.removeAttribute('aria-busy');
}
function confirmAction(target,label){
  if(!target)return;
  const mark=document.createElement('i');
  mark.className='taskDone';mark.innerHTML=icon('check',16);
  if(label){mark.setAttribute('role','status');mark.setAttribute('aria-label',label);mark.title=label}
  else mark.setAttribute('aria-hidden','true');
  target.prepend(mark);
  if(canAnimate())glide(mark,[{opacity:0,transform:'scale(.6)'},{opacity:1,transform:'scale(1.14)'},{transform:'none'}],260);
}
function formError(form,message,input){
  if(!form?.isConnected||!modal.open||!modal.contains(form))return;
  let note=form.querySelector('.error');
  if(!note){
    note=document.createElement('p');note.className='error';note.setAttribute('role','alert');note.id='fieldError';
    form.append(note);
  }
  note.textContent=message;
  const target=input||form.querySelector('input:invalid,input[name=currentPassword],input[name=password]')||
    form.querySelector('input:not([type=hidden])');
  target?.setAttribute('aria-invalid','true');target?.setAttribute('aria-describedby',note.id);
  if(canAnimate()&&target){
    springMotion(0,0,v=>{target.style.translate=v+'px 0'},{omega:29,zeta:.53,velocity:275,
      done:()=>target.style.removeProperty('translate')});
    glide(note,[{transform:'translateY(-4px)',opacity:.3},{transform:'none',opacity:1}],160);
  }
}
modal.addEventListener('invalid',e=>{
  const field=e.target;
  if(!field.form||field.form.querySelector(':invalid')!==field)return;
  formError(field.form,field.validationMessage,field);
},true);
modal.addEventListener('input',e=>{
  const form=e.target.form;
  if(!form)return;
  for(const item of form.querySelectorAll('[aria-invalid]')){
    item.removeAttribute('aria-invalid');item.removeAttribute('aria-describedby');
  }
  form.querySelector('#fieldError')?.remove();
});
