// Native controls keep their focus and event handlers throughout the exit.
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let keyboardAction=false;
const closing=new Map();
const canAnimate=()=>!keyboardAction&&prefs.motion>0&&!reduced.matches&&!document.hidden;
const isShown=el=>!!el&&!(el===modal?!el.open:el.hidden)&&!closing.has(el);

function completeExits(){
  for(const {finish} of [...closing.values()])finish();
}
document.addEventListener('pointerdown',()=>{keyboardAction=false},true);
document.addEventListener('keydown',event=>{
  if(event.ctrlKey||event.metaKey||event.altKey)return;
  keyboardAction=true;
  // Closing via Escape must always be immediate, including during a drag.
  if(event.key==='Escape')completeExits();
},true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)completeExits()});
reduced.addEventListener('change',()=>{if(reduced.matches)completeExits()});

function setSurface(el,open,onClosed,immediate=false){
  if(!el)return;
  const pending=closing.get(el);
  if(open){
    pending?.cancel();
    el.inert=false;
    el.classList.toggle('instant',!canAnimate());
    if(el===modal){if(!el.open)el.showModal()}
    else el.hidden=false;
    return;
  }
  if(pending){if(immediate||!canAnimate())pending.finish();return}
  if(!isShown(el))return;
  let timer;
  function cancel(){
    closing.delete(el);clearTimeout(timer);delete el.dataset.closing;
  }
  function finish(){
    if(closing.get(el)?.finish!==finish)return;
    if(el===modal)el.close();else el.hidden=true;
    cancel();el.inert=false;
    onClosed?.();
  }
  closing.set(el,{cancel,finish});
  if(immediate||!canAnimate()||!el.isConnected)return finish();
  el.classList.remove('instant');
  el.dataset.closing='';el.inert=true;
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
function layoutMotion(el,from){
  if(!from?.width||!canAnimate()||!el)return;
  el.getAnimations().forEach(a=>a.cancel());
  const to=el.getBoundingClientRect();
  if(!to.width||!to.height)return;
  const x=from.x-to.x+(from.width-to.width)/2,y=from.y-to.y+(from.height-to.height)/2;
  const scale=el.classList.contains('jacket')?from.width/to.width:1;
  if(Math.abs(x)+Math.abs(y)<1&&scale===1)return;
  glide(el,[{transform:'translate('+x+'px,'+y+'px) scale('+scale+')'},{transform:'none'}],275);
}
function moveIndicator(el,from){
  if(!canAnimate()||!el||!from?.width)return;
  const to=el.getBoundingClientRect();
  if(!to.width||to.x===from.x&&to.y===from.y)return;
  const bar=document.createElement('i');
  bar.className='movingHighlight';bar.setAttribute('aria-hidden','true');el.append(bar);
  const nav=el.classList.contains('navrow');
  const motion=glide(bar,[{transform:nav?'translateY('+(from.y-to.y)+'px)':
    'translateX('+(from.x-to.x)+'px) scaleX('+(from.width/to.width)+')'},{transform:'none'}],205);
  if(motion)motion.finished.finally(()=>bar.remove()).catch(()=>{});else bar.remove();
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
