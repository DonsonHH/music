// Keep the music app in charge of playback and forms. Mount the kit's
// controls where they own an action, and its optics on the native hosts.
import {createRoot} from 'react-dom/client';
import {createPortal,flushSync} from 'react-dom';
import {GlassActionButton} from '../vendor/liquid-glass/glass-action-button';
import {GlassSlideToConfirm} from '../vendor/liquid-glass/glass-slide-to-confirm';
import {GlassLens} from '../vendor/liquid-glass/glass-lens';
import {openPopup,closePopup,detachPopup,clearPopups} from './music-popup';
import {fields,releaseFields,actionGroup,collectionSearch} from './music-widgets';
import {GlassLayer} from '../vendor/liquid-glass/glass-layer';
import {getGlassEngine,setGlassTempo} from '../vendor/liquid-glass/engine';
import {sweepFrom,sweepPage} from '../vendor/liquid-glass/glass-sweep';

const surfaces=new Map();
const reduce=matchMedia('(prefers-reduced-motion: reduce),(forced-colors: active),(prefers-reduced-transparency: reduce)');
const eligible=()=>!document.hidden&&!document.body.classList.contains('still')&&!reduce.matches&&!navigator.connection?.saveData;
let wanted,serial=0,enabled=true,root,preflight,ready=false;
const url=document.currentScript?.src||document.currentScript?.dataset.glassWorker;
const selector='[data-glass]';
const backdrop='header,#player,#rail,#stage,.prefBox,.hero,.browseFeature,.browseTools,.browseBatch,.subactions,#queue,dialog,.sheet,.switches,.userRow,main';
// Exclude the native label from the very first capture, before the skin
// reports that it is ready. Otherwise it can be painted behind itself.
const except='input,textarea,svg,video,canvas,audio,iframe,[data-glass-host],[data-glass-skip],[data-glass-target],#verses,.queueRows,#qrFrame,.profile,#rows,#events,#fields';
const cap=12;
// The official snapshot and sweep both honour data-glass-skip. Exclude
// sensitive subtrees and inline icons at the DOM boundary so no inlined
// SVG data URL or credential can enter the decorative pass.
const privatePaint='svg,dialog,form,input,textarea,video,audio,iframe,#rows,#events,#verses,#qrFrame,.profile,.queueRows,[data-glass-target]';
function excludeContent(node){
  if(node.nodeType!==1||node.hasAttribute('data-glass-skip'))return;
  if(node.matches(privatePaint)){node.setAttribute('data-glass-skip','');return}
  if(node.firstElementChild)for(const child of node.querySelectorAll(privatePaint))child.setAttribute('data-glass-skip','');
}
let check,confirmation;
// These utilities are scoped to the kit's controls. Keep one stylesheet
// regardless of the number of sliders, switches or dialogs on the page.
function installUtilities(){
  if(document.getElementById('dm-utilities'))return;
  const css=document.createElement('style');css.id='dm-utilities';
  css.textContent=MUSIC_ACTION_CSS;document.head.append(css);
}
function endConfirmation(){
  if(!confirmation)return;
  const {trigger,slot,watch}=confirmation;
  confirmation=null;
  watch.disconnect();slot.remove();trigger.hidden=false;
}
function confirmLocal(trigger,run){
  if(!trigger?.isConnected||!ready||!activate())return;
  endConfirmation();
  const dialog=trigger.closest('dialog');
  const slot=document.createElement('div');slot.className='confirmSlide';
  const watch=new MutationObserver(()=>{
    if(!slot.isConnected||!dialog.open){endConfirmation();paint()}
  });
  // A fast half-width flick is a valid generic Slide gesture. Removing a
  // stored audio copy needs explicit travel as well, regardless of speed.
  // Preserve the kit's keyboard and assistive-technology activation.
  let drag;
  slot.addEventListener('pointerdown',event=>{
    if(event.button||!event.isPrimary)return;
    const rect=slot.getBoundingClientRect();
    drag={pointer:event.pointerId,start:event.clientX,distance:(rect.width-rect.height)*.9};
  },true);
  slot.addEventListener('pointermove',event=>{
    if(event.pointerId===drag?.pointer&&event.clientX-drag.start>=drag.distance)drag.complete=true;
  },true);
  slot.addEventListener('keydown',event=>{
    if([' ','Enter','End','ArrowRight','ArrowUp','PageUp'].includes(event.key)&&slot.contains(document.activeElement))
      drag=null;
  },true);
  confirmation={slot,trigger,watch,key:String(++serial),run:async()=>{
    if((drag&&!drag.complete)||confirmation?.slot!==slot||!slot.isConnected||dialog.inert)throw Error('未确认');
    return run();
  }};
  watch.observe(dialog,{childList:true,attributes:true,attributeFilter:['open']});
  trigger.hidden=true;trigger.after(slot);
  try{flushSync(paint)}catch{endConfirmation();paint()}
}
function mountCheck(slot,run){
  if(!slot?.isConnected||check?.slot===slot||!ready||!activate())return;
  const original=slot.querySelector('button:not([data-glass-host])');
  // Never replace a focused or pending native action during a cold start.
  if(!original||original.matches(':focus,:active,:disabled,[aria-busy=true]'))return;
  unmountCheck();
  check={slot,original,run,key:String(++serial)};
  original.remove();
  flushSync(paint);
}
function unmountCheck(){
  if(!check)return;
  const {slot,original}=check;
  check=null;
  if(!slot.isConnected)return;
  const wasFocused=slot.contains(document.activeElement);
  slot.prepend(original);
  if(wasFocused)original.focus({preventScroll:true});
  slot.dispatchEvent(new Event('dm:restore-action'));
}
function selectedSegment(el){
  const selected=el.querySelector('button[role=radio][aria-checked=true]');
  let highlight=el.querySelector('[data-glass-highlight]');
  if(!selected){highlight?.remove();return null}
  if(!highlight){
    highlight=document.createElement('i');highlight.setAttribute('aria-hidden','true');
    highlight.setAttribute('data-glass-highlight','');
  }
  if(highlight.parentNode!==selected)selected.prepend(highlight);
  return selected.dataset.do||selected.dataset.browseKind;
}
function paint(){
  const nodes=[];
  if(confirmation)nodes.push(createPortal(<>
    <GlassSlideToConfirm size="md" fillClassName="bg-rose-600 text-white" shimmer={false}
      pendingLabel="正在移除…" successLabel="已移除" errorLabel="滑动重试"
      onConfirm={confirmation.run}>滑动删除音频副本</GlassSlideToConfirm>
  </>,confirmation.slot,confirmation.key));
  for(const [host,{skin,key,still,tinted,face,native,segment,field}] of surfaces){
    const apart=field&&host.matches('.hasQuery,.filled');
    nodes.push(createPortal(<><GlassLayer material={tinted?'tinted':'clear'} surface={face} trigger="[data-glass-target]"
      backdrop={backdrop} except={except} live={false} swell={!still&&!native} pull={!still&&!native}
      darkSurface={native&&face==='hybrid'?'liquid':undefined}
      droplet={field?(apart?'apart':'merged'):'none'}
      optics={native?{dark:{tint:.84}}:undefined} />
      {field&&<i aria-hidden="true" data-glass-drop=""/>}</>,skin,key));
    if(segment)nodes.push(createPortal(<GlassLens surface="liquid" orientation="horizontal"
      value={selectedSegment(host)}/>,host,key+'-tabs'));
  }
  if(check)nodes.push(createPortal(<>
    <GlassActionButton data-do="refreshAccounts" material="tinted" className="bg-violet-200 text-violet-950"
      pendingLabel="正在检查…" successLabel="检查完成" errorLabel="重新检查"
      resetAfter={2400} onAction={check.run}>检查授权与音质</GlassActionButton>
  </>,check.slot,check.key));
  root.render(nodes);
}
function remove(el){
  const item=surfaces.get(el);
  if(!item)return;
  surfaces.delete(el);item.watch.disconnect();item.skin.remove();
  if(item.segment){
    el.removeAttribute('data-lens-tabs');el.removeAttribute('data-glass-host');
    el.querySelector('[data-glass-highlight]')?.remove();
  }
  el.removeAttribute('data-glass-target');el.removeAttribute('data-glass-mounted');
}
function clear(){
  wanted=null;
  releaseFields(true);
  clearPopups();
  if(!surfaces.size&&!check&&!confirmation)return;
  endConfirmation();
  unmountCheck();
  for(const el of surfaces.keys())remove(el);
  paint();
}
function detach(){
  let changed=false;
  if(check&&!check.slot.isConnected){unmountCheck();changed=true}
  for(const [el,{skin}] of surfaces){
    if(!el.isConnected||skin.parentNode!==el||el.closest('[hidden],[inert],dialog:not([open])')||el.matches(':disabled,[aria-disabled=true]')){
      remove(el);changed=true;
    }
  }
  if(changed)paint();
}
function mount(el){
  if(!el||!enabled||!eligible()||el.matches(':disabled,[aria-disabled=true],input,select,textarea,details,dialog')||
    el.closest('[inert],[hidden],dialog:not([open]),#rows,#events'))return;
  if(surfaces.has(el)){
    const entry=surfaces.get(el);
    if(entry.skin.parentNode===el){
      surfaces.delete(el);surfaces.set(el,entry);return;
    }
    remove(el);
  }
  const rect=el.getBoundingClientRect();
  if(rect.width<12||rect.height<12||rect.height>192||rect.width>900||rect.bottom<0||rect.top>innerHeight)return;
  while(surfaces.size>=cap)remove(surfaces.keys().next().value);
  const skin=document.createElement('dm-skin');
  skin.setAttribute('aria-hidden','true');skin.setAttribute('data-glass-host','');
  const still=el.hasAttribute('data-glass-passive'),tinted=el.dataset.glass==='tinted';
  const face=tinted?'liquid':el.dataset.glass==='frosted'?'frosted':'hybrid';
  const segment=el.matches('[role=radiogroup]'),field=el.matches('#search,.fieldGlass');
  const watch=new MutationObserver(changes=>{
    el.toggleAttribute('data-glass-mounted',skin.hasAttribute('data-glass-ready'));
    if(segment&&changes.some(c=>c.attributeName==='aria-checked')&&el.isConnected)paint();
    if(field&&changes.some(c=>c.attributeName==='class')&&el.isConnected)paint();
  });
  watch.observe(skin,{attributes:true,attributeFilter:['data-glass-ready']});
  if(field)watch.observe(el,{attributes:true,attributeFilter:['class']});
  if(segment){
    el.setAttribute('data-glass-host','');el.setAttribute('data-lens-tabs','');
    watch.observe(el,{subtree:true,attributes:true,attributeFilter:['aria-checked']});
  }
  el.setAttribute('data-glass-target','');
  el.setAttribute('data-glass-skip','');
  el.prepend(skin);
  // The native music host already moves its label and backing as a unit.
  // A second, full button swell would stretch and illuminate the face twice.
  surfaces.set(el,{key:String(++serial),skin,still,tinted,face,watch,segment,field,native:!!document.getElementById('player')});
  paint();
}
function activate(){
  if(!eligible()||!enabled)return false;
  if(root)return true;
  try{
    if(!getGlassEngine()){enabled=false;return false}
    if(document.getElementById('player'))installUtilities();
    excludeContent(document.body);
    setGlassTempo('quick');
    root=createRoot(document.createDocumentFragment(),{onUncaughtError:()=>{enabled=false;clear()}});
    const watch=new MutationObserver(mutations=>{
      for(const record of mutations)for(const node of record.addedNodes)excludeContent(node);
      releaseFields();
      if(!surfaces.size&&!check)return;
      if(mutations.some(m=>m.type==='attributes'||m.removedNodes.length))detach();
    });
    watch.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','open','inert','disabled','aria-disabled']});
    return true;
  }catch{enabled=false;return false}
}
function show(el){
  if(!el||!eligible()||!enabled)return;
  if(ready){if(activate())mount(el);return}
  wanted=el;
  if(preflight)return;
  if(!url||!window.Worker||!window.OffscreenCanvas||new URL(url,location.href).origin!==location.origin){
    enabled=false;return;
  }
  try{
    const worker=preflight=new Worker(url);
    const timer=setTimeout(()=>finish(false),13000);
    function finish(ok){
      if(worker!==preflight)return;
      clearTimeout(timer);preflight=null;worker.terminate();
      enabled=ready=ok;
      const next=wanted;wanted=null;
      // A cold driver may finish well after the pointer left, or while a
      // new page has keyboard focus. Never animate that stale target.
      if(ok&&next?.isConnected&&next.matches(':hover,:active')&&eligible())show(next);
      if(ok)window.dispatchEvent(new Event('dm:glass-ready'));
    }
    worker.onmessage=event=>finish(event.data===true);
    worker.onerror=e=>{e.preventDefault();finish(false)};
  }catch{enabled=false}
}
function intent(e){
  if(e.target instanceof Element)show(e.target.closest(selector));
}
function sync(){
  if(!eligible())clear();
}
window.dmGlass={
  show,clear,mountCheck,confirmLocal,
  actionGroup(...args){
    if(ready&&activate())actionGroup(...args);
  },
  collectionSearch(...args){
    if(ready&&activate())collectionSearch(...args);
  },
  fields(container,onInput){
    if(ready&&activate())fields(container,onInput);
  },
  connect(anchor,panel,opening){
    return ready&&activate()&&openPopup(anchor,panel,opening);
  },
  closePopup,detachPopup,
  get status(){return !enabled?'fallback':ready?'ready':'waiting'},
  turn(control,change,direction='left'){
    if(!eligible()||!control?.isConnected||!root||!enabled)return false;
    try{
      return sweepPage({...sweepFrom(control,direction),work:Promise.resolve(),change,
        colors:['#755ac6','#ab91fb','#d4beff','#f1e9ff'],tune:{gather:0,letGo:140,run:320,wake:190,beat:0,look:'wave'}});
    }catch{return false}
  }
};
// Native music controls already dispatch intent and own the renderer
// failure policy. A second listener would remount a failed lens.
if(!document.getElementById('player')){
  document.addEventListener('pointerover',intent,{passive:true,capture:true});
  document.addEventListener('pointerdown',intent,{passive:true,capture:true});
}
document.addEventListener('visibilitychange',sync);
window.addEventListener('pagehide',clear);
reduce.addEventListener('change',sync);
navigator.connection?.addEventListener?.('change',sync);
// A retained lens is only a rendering cache. Never keep old account surfaces.
window.addEventListener('dm:glass-clear',clear);
window.addEventListener('dm:glass-unavailable',()=>{
  // Existing hosts get their lost() callback first. Keep the open native
  // controls and focus in place, but do not enhance any new ones.
  enabled=ready=false;
},{once:true});
const current=document.querySelector('[data-glass]:hover,[data-glass]:active');
if(current&&!document.getElementById('player'))show(current);
