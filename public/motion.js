// Native controls keep their focus and event handlers throughout the exit.
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const closing=new Map(),surfaceSprings=new WeakMap();
const canAnimate=()=>prefs.motion>0&&!reduced.matches&&!document.hidden;
const isShown=el=>!!el&&!(el===modal?!el.open:el.hidden)&&!closing.has(el);
let keyboardSurface=false,keyRelease;
document.addEventListener('keydown',e=>{
  clearTimeout(keyRelease);
  keyboardSurface=e.key==='Escape'?modal.open||isShown($('queue')):
    ['Enter',' '].includes(e.key)&&!!e.target.closest?.('button');
},true);
document.addEventListener('keyup',()=>{
  // Space activates a focused button after keyup. Limit the shortcut to
  // this activation so that subsequent unrelated panels still animate.
  if(keyboardSurface)keyRelease=setTimeout(()=>{keyboardSurface=false},0);
},true);
document.addEventListener('pointerdown',()=>{keyboardSurface=false},true);
window.addEventListener('blur',()=>{keyboardSurface=false});

function completeExits(){
  for(const {finish} of [...closing.values()])finish();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)completeExits()});
reduced.addEventListener('change',()=>{if(reduced.matches)completeExits()});

function surfaceScale(el,open){
  const prior=surfaceSprings.get(el);
  prior?.stop();
  if(!canAnimate()||el.classList.contains('filterTray')||el.classList.contains('dismissing')){
    el.style.removeProperty('scale');surfaceSprings.delete(el);return;
  }
  const from=prior?.value??(open ? .955 : 1);
  const spring=springMotion(from,open?1:.965,v=>{el.style.scale=String(v)},{
    omega:open?15:24,zeta:open ? .78 : .95,velocity:prior?.velocity||0,
    done:()=>{el.style.removeProperty('scale');surfaceSprings.delete(el)}
  });
  surfaceSprings.set(el,spring);
}
function setSurface(el,open,onClosed,immediate=false){
  if(!el)return;
  const fast=keyboardSurface&&(el===modal||el.id==='queue');
  if(fast)immediate=true;
  const pending=closing.get(el);
  if(open){
    const enter=!isShown(el);
    pending?.cancel();
    el.inert=false;
    el.classList.toggle('instant',fast||!canAnimate());
    if(el===modal){if(!el.open)el.showModal()}
    else el.hidden=false;
    if(enter&&!immediate)surfaceScale(el,true);
    return;
  }
  if(pending){if(immediate||!canAnimate())pending.finish();return}
  if(!isShown(el))return;
  clearSurfaceLight(el);
  let timer;
  function cancel(){
    closing.delete(el);clearTimeout(timer);delete el.dataset.closing;
  }
  function finish(){
    if(closing.get(el)?.finish!==finish)return;
    surfaceSprings.get(el)?.stop();surfaceSprings.delete(el);el.style.removeProperty('scale');
    if(el===modal){resetSheetDrag();el.close()}else el.hidden=true;
    cancel();el.inert=false;
    onClosed?.();
  }
  closing.set(el,{cancel,finish});
  if(immediate||!canAnimate()||!el.isConnected)return finish();
  el.classList.remove('instant');
  el.dataset.closing='';el.inert=true;
  surfaceScale(el,false);
  const exits=el.getAnimations().filter(a=>a.transitionProperty==='opacity');
  if(!exits.length)return finish();
  timer=setTimeout(finish,350);
  Promise.allSettled(exits.map(a=>a.finished)).then(finish);
}
function hideDialog(immediate=false){
  disposeQR();setSurface(modal,false,null,immediate);
}
modal.addEventListener('cancel',event=>{event.preventDefault();hideDialog()});

function setMenu(open){
  if(!open&&!document.body.classList.contains('menu'))return;
  const button=$('arrows').querySelector('[data-do=menu]');
  if(open&&innerWidth>970)open=false;
  button?.setAttribute('aria-expanded',String(open));
  document.body.classList.toggle('menu',open);
  $('rightPane').inert=open;$('player').inert=open;
  if(open){
    $('rail').inert=false;
    ($('rail').querySelector('.selected')||$('rail').querySelector('.brand'))?.focus({preventScroll:true});
  }
  else if($('rail').contains(document.activeElement)||document.activeElement===$('shade'))button?.focus({preventScroll:true});
  $('rail').inert=!open&&innerWidth<=970;
}
const mobileNav=matchMedia('(max-width:970px)');
$('rail').inert=mobileNav.matches;
mobileNav.addEventListener('change',()=>{
  if(document.body.classList.contains('menu'))setMenu(false);
  $('rail').inert=mobileNav.matches;
});
function glide(el,frames,ms=205){
  if(!canAnimate()||!el?.animate)return;
  return el.animate(frames,{duration:ms,easing:'cubic-bezier(.16,1,.3,1)'});
}
// Capture each visible box before changing layout. One spring advances
// artwork, metadata and text together, including interrupted transitions.
let sceneMotion;
function layoutMotion(elements,before,opacity){
  const previous=sceneMotion?.spring.velocity||0;
  sceneMotion?.stop();
  if(!canAnimate()||!before.length)return;
  const lyrics=$('verses'),end=Number(getComputedStyle(lyrics).opacity);
  const changes=elements.map((el,i)=>{
    const from=before[i],to=el.getBoundingClientRect();
    if(!from?.width||!to.width||!from.height||!to.height)return;
    return {el,x:from.left-to.left+(from.width-to.width)/2,y:from.top-to.top+(from.height-to.height)/2,
      sx:from.width/to.width-1,sy:from.height/to.height-1};
  }).filter(Boolean);
  const clear=()=>{
    for(const el of elements)el.style.removeProperty('transform');
    lyrics.style.removeProperty('opacity');lyrics.style.removeProperty('visibility');lyrics.inert=false;
    sceneMotion=null;
  };
  lyrics.style.visibility='visible';lyrics.inert=!end;
  const spring=springMotion(0,1,value=>{
    const k=1-value;
    lyrics.style.opacity=end+(opacity-end)*k;
    for(const {el,x,y,sx,sy} of changes){
      const scale=el===lyrics?'':' scale('+Math.max(.06,1+sx*k)+','+Math.max(.06,1+sy*k)+')';
      el.style.transform='translate3d('+x*k+'px,'+y*k+'px,0)'+scale;
    }
  },{omega:22,zeta:.82,velocity:-Math.min(1.5,previous),done:clear});
  sceneMotion={spring,stop(){spring.stop();clear()}};
}
const selectionMotions=new Map();
function moveIndicator(el,from){
  if(!el||!canAnimate()||!from?.width)return;
  const to=el.getBoundingClientRect();
  if(!to.width||Math.abs(to.x-from.x)+Math.abs(to.y-from.y)<1)return;
  const nav=el.classList.contains('navrow');
  const group=nav?'rail':el.closest('#browsePicker')?'picker':el.closest('.prefTabs')?'preferences':'browse';
  const prior=selectionMotions.get(group);
  const priorBox=prior?.node.isConnected?prior.node.getBoundingClientRect():prior?.rect;
  if(priorBox?.width)from=priorBox;
  prior?.stop();
  const node=document.createElement('i');
  node.className='movingHighlight';node.setAttribute('aria-hidden','true');el.append(node);
  const dx=from.x-to.x+(from.width-to.width)/2,dy=nav?from.y-to.y+(from.height-to.height)/2:0;
  const state={node};
  selectionMotions.set(group,state);
  const done=()=>{
    trackLens(node,'travel',false);node.remove();
    if(selectionMotions.get(group)===state)selectionMotions.delete(group);
  };
  trackLens(node,'travel',true);
  const spring=springMotion(0,1,(pos,speed)=>{
    const k=1-pos;
    const stretch=Math.min(.18,Math.abs(speed)*.014);
    const sx=1+(from.width/to.width-1)*k+(nav?0:stretch);
    const sy=1+(from.height/to.height-1)*k+(nav?stretch:0);
    const x=dx*k,y=dy*k;
    node.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+sx+','+sy+')';
    state.rect={width:to.width*sx,height:to.height*sy,x:to.x+x+to.width*(1-sx)/2,y:to.y+y+to.height*(1-sy)/2};
    state.vx=-dx*speed;state.vy=-dy*speed;
  },{omega:16,zeta:.62,velocity:prior?Math.max(-3,Math.min(3,-(dx*prior.vx+dy*prior.vy)/(dx*dx+dy*dy||1))):0,done});
  state.stop=()=>{spring.stop();done()};
}
function changeSlide(next){
  if(slide===next)return;
  slide=next;
  const old=$('content').querySelector('.hero');
  if(!old)return;
  const fragment=document.createElement('template');
  fragment.innerHTML=hero();
  const fresh=fragment.content.firstElementChild;
  const picture=canAnimate()?getComputedStyle(old).backgroundImage:'';
  old.className=fresh.className;
  old.style.cssText=fresh.style.cssText;
  const copy=old.querySelector('.heroCopy');
  for(const selector of ['h1','p'])copy.querySelector(selector).textContent=fresh.querySelector(selector).textContent;
  old.querySelectorAll('.dots button').forEach((el,i)=>el.classList.toggle('on',i===slide));
  old.querySelector('.heroFade')?.remove();
  if(!picture)return;
  const layer=document.createElement('span');layer.className='heroFade';layer.style.backgroundImage=picture;old.prepend(layer);
  const fade=glide(layer,[{opacity:1},{opacity:0}],290);
  if(fade)fade.finished.finally(()=>layer.remove()).catch(()=>{});else layer.remove();
  glide(copy,[{opacity:.6,transform:'translateY(5px)'},{opacity:1,transform:'none'}]);
}
