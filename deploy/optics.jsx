// The optical layer owns only the canvas in each dm-skin. The app owns the
// native controls, focus, forms, accessible names, gesture state and audio.
import {createRoot} from 'react-dom/client';
import {createPortal} from 'react-dom';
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
function paint(){
  root.render([...surfaces.values()].map(({skin,key,still,tinted,face,native})=>
    createPortal(<GlassLayer material={tinted?'tinted':'clear'} surface={face} trigger="[data-glass-target]"
      backdrop={backdrop} except={except} live={false} swell={!still&&!native} pull={!still&&!native}
      darkSurface={native&&face==='hybrid'?'liquid':undefined}
      optics={native?{dark:{tint:.84}}:undefined} />,skin,key)));
}
function remove(el){
  const item=surfaces.get(el);
  if(!item)return;
  surfaces.delete(el);item.watch.disconnect();item.skin.remove();
  el.removeAttribute('data-glass-target');el.removeAttribute('data-glass-mounted');
}
function clear(){
  wanted=null;
  if(!surfaces.size)return;
  for(const el of surfaces.keys())remove(el);
  paint();
}
function detach(){
  let changed=false;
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
  const watch=new MutationObserver(()=>el.toggleAttribute('data-glass-mounted',skin.hasAttribute('data-glass-ready')));
  watch.observe(skin,{attributes:true,attributeFilter:['data-glass-ready']});
  el.setAttribute('data-glass-target','');
  el.prepend(skin);
  // The native music host already moves its label and backing as a unit.
  // A second, full button swell would stretch and illuminate the face twice.
  surfaces.set(el,{key:String(++serial),skin,still,tinted,face,watch,native:!!document.getElementById('player')});
  paint();
}
function activate(){
  if(!eligible()||!enabled)return false;
  if(root)return true;
  try{
    if(!getGlassEngine()){enabled=false;return false}
    setGlassTempo('quick');
    root=createRoot(document.createDocumentFragment(),{onUncaughtError:()=>{enabled=false;clear()}});
    const watch=new MutationObserver(mutations=>{
      if(!surfaces.size)return;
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
  show,clear,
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
const current=document.querySelector('[data-glass]:hover,[data-glass]:active');
if(current&&!document.getElementById('player'))show(current);
