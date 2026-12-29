// Native controls keep their focus and event handlers throughout the exit.
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const closing=new Map(),surfaceSprings=new WeakMap();
const canAnimate=()=>prefs.motion>0&&!reduced.matches&&!document.hidden;
const isShown=el=>!!el&&!(el===modal?!el.open:el.hidden)&&!closing.has(el);
// The short popover grows from the actual button edge. Longer source
// lists reserve the transport so it stays reachable during a search.
function placeListeningMenu(el,target){
  const rect=target.getBoundingClientRect(),cx=rect.left+rect.width/2;
  const inset=10,docked=!!target.closest('#player'),inside=!!target.closest('#stage');
  const dock=$('player').getBoundingClientRect(),staged=isShown($('stage'));
  let ceiling=staged?stageUI.querySelector('.stageTop').offsetHeight+5:inset;
  const floor=(dock.height?Math.min(innerHeight,dock.top):innerHeight)-inset;
  const queue=el.id==='queue';
  const popover=docked&&(queue||el.id==='qualityMenu'||el.id==='playerMenu');
  // A docked queue can use the top of a very short landscape viewport.
  if(queue&&rect.top-ceiling<216)ceiling=inset;
  // A wrapped selection toolbar must keep its count and cancel action visible.
  const group=el.id==='batchConfirm'?target.closest('.browseBatch')?.getBoundingClientRect():null;
  const end=popover?rect.top-8:Math.min((group||rect).top-8,floor),start=(group||rect).bottom+8;
  const right=innerWidth-inset;
  let left=inset;
  if(staged&&el.id==='sourcePicker'&&docked&&portrait()){
    const info=$('sleeve').querySelector('.stageMeta')?.getBoundingClientRect();
    if(info&&end-info.bottom>=146)ceiling=info.bottom+8;
  }
  const dropdown=el.classList.contains('filterTray')||group;
  const above=docked||!(dropdown&&floor-start>=el.offsetHeight)&&(end-ceiling>=el.offsetHeight||end-ceiling>=floor-start);
  let limit=above?end-ceiling:floor-start;
  // A short landscape window can fit more items beside the sleeve.
  if(staged&&inside&&!portrait()&&limit<200&&right-rect.right-8>=190){
    left=rect.right+8;limit=floor-ceiling;
  }
  el.style.maxWidth=(right-left)+'px';
  const available=Math.max(44,limit);
  const heightLimit=queue?Math.min(available,Math.max(240,innerHeight*.56),534):
    el.id==='sourcePicker'?Math.min(available,innerHeight*.65,490):available;
  el.style.maxHeight=Math.floor(heightLimit)+'px';
  el.classList.toggle('shortPicker',available<245);
  const width=el.offsetWidth,height=el.offsetHeight;
  const x=Math.max(left,Math.min(right-width,queue?rect.right-width:cx-width/2));
  const y=Math.max(ceiling,Math.min((popover?end:floor)-height,above?end-height:start));
  el.style.top=Math.round(y)+'px';el.style.left=Math.round(x)+'px';
  el.dataset.side=above?'above':'below';
  el.style.transformOrigin=Math.max(16,Math.min(cx-x,width-16))+'px '+(above?'bottom':'top');
  return rect.top;
}
let keyboardSurface=false,keyRelease;
let surfaceAnchor;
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
document.addEventListener('pointerdown',e=>{
  keyboardSurface=false;
  const button=e.target.closest?.('button');
  surfaceAnchor=button&&!button.closest('dialog')&&canAnimate()?{box:button.getBoundingClientRect(),at:performance.now()}:null;
},true);
window.addEventListener('blur',()=>{keyboardSurface=false});

function completeExits(){
  finishStageMotion();
  for(const {finish} of [...closing.values()])finish();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)completeExits()});
reduced.addEventListener('change',()=>{if(reduced.matches)completeExits()});

function surfaceScale(el,open){
  const prior=surfaceSprings.get(el);
  prior?.stop();
  if(!canAnimate()||el.classList.contains('filterTray')){
    el.style.removeProperty('scale');surfaceSprings.delete(el);return;
  }
  const picker=el.matches('.glassOptions,#qualityMenu,#playerMenu,#sourcePicker,#queue');
  const from=prior?.value??(open ? (picker ? .86 : .955) : 1);
  const spring=springMotion(from,open?1:picker ? .88 : .965,v=>{el.style.scale=String(v)},{
    omega:open?(picker&&el.id!=='qualityMenu'?23:15):24,zeta:open ? .78 : .95,velocity:prior?.velocity||0,
    done:()=>{el.style.removeProperty('scale');surfaceSprings.delete(el)}
  });
  surfaceSprings.set(el,spring);
}
function connectSurface(anchor,panel,opening){
  if(!effectsAllowed()||keyboardSurface||!window.dmGlass?.connect(anchor,panel,opening))return;
  surfaceSprings.get(panel)?.stop();surfaceSprings.delete(panel);
  panel.style.removeProperty('scale');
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
    if(el===modal){
      if(!el.open){
        el.showModal();
        const anchor=surfaceAnchor;surfaceAnchor=null;
        // The origin follows the initiating control, while native focus,
        // dialog centring and the phone sheet's swipe gesture remain intact.
        if(!fast&&!immediate&&canAnimate()&&anchor&&performance.now()-anchor.at<520){
          const a=anchor.box,b=el.getBoundingClientRect();
          const x=Math.max(16,Math.min(b.width-16,a.x+a.width/2-b.left));
          const y=Math.max(16,Math.min(b.height-16,a.y+a.height/2-b.top));
          el.style.transformOrigin=x+'px '+y+'px';
        }else el.style.removeProperty('transform-origin');
        // Some engines auto-focus the close button before the form field.
        // The entry animation must not leave an unsolicited tooltip over it.
        closeHint();
      }
    }
    else el.hidden=false;
    if(enter&&!immediate){
      if(el.id==='stage')moveStage(true);else surfaceScale(el,true);
    }
    return;
  }
  if(pending){if(immediate||!canAnimate())pending.finish();return}
  if(!isShown(el))return;
  clearSurfaceLight(el);
  let timer;
  function cancel(){
    closing.delete(el);clearTimeout(timer);delete el.dataset.closing;
    window.dmGlass?.detachPopup?.(el);
  }
  function finish(){
    if(closing.get(el)?.finish!==finish)return;
    surfaceSprings.get(el)?.stop();surfaceSprings.delete(el);el.style.removeProperty('scale');
    if(el.id==='stage')finishStageMotion();
    if(el===modal){resetSheetDrag();el.close()}else el.hidden=true;
    cancel();el.inert=false;
    onClosed?.();
  }
  closing.set(el,{cancel,finish});
  if(immediate||!canAnimate()||!el.isConnected)return finish();
  el.classList.remove('instant');
  el.dataset.closing='';el.inert=true;
  if(el.id==='stage'){
    const animation=moveStage(false);
    if(!animation)return finish();
    animation.finished.then(finish,finish);return;
  }
  if(window.dmGlass?.closePopup?.(el,finish))return;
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
// The highlighted segment is the handle. Panning through it previews the
// adjacent choices. Commit once on release and leave vertical swipes alone.
let segmentDrag,segmentOrigin;
document.addEventListener('pointerdown',event=>{
  const pressed=event.target.closest('button[aria-checked]');
  const bar=pressed?.closest('.prefTabs,.browseTabs,#browsePicker');
  if(!bar||event.button||!event.isPrimary||pressed.disabled)return;
  const first=bar.querySelector('button[aria-checked=true]');
  if(!first)return;
  const items=[...bar.querySelectorAll('button')].map(el=>({el,box:el.getBoundingClientRect()}));
  segmentDrag={bar,first,items,id:event.pointerId,x:event.clientX,y:event.clientY};
  if(event.pointerType==='touch')bar.addEventListener('touchmove',holdSegment,{passive:false});
});
function holdSegment(event){
  if(!segmentDrag||segmentDrag.cancelled||event.touches.length!==1||!event.cancelable)return;
  const t=event.touches[0],dx=Math.abs(t.clientX-segmentDrag.x),dy=Math.abs(t.clientY-segmentDrag.y);
  if(dx>=6&&dx>dy)event.preventDefault();
}
document.addEventListener('pointermove',event=>{
  const drag=segmentDrag;
  if(!drag||drag.cancelled||event.pointerId!==drag.id)return;
  const {bar,items}=drag;
  if(!bar.isConnected)return releaseSegment();
  const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
  if(!drag.bounds){
    if(Math.abs(dy)>8&&Math.abs(dy)>Math.abs(dx)){
      // Retain the pointer identity until release. The kit listens on
      // window and may see horizontal movement after a vertical scroll.
      drag.cancelled=true;bar.removeEventListener('touchmove',holdSegment);return;
    }
    if(Math.abs(dx)<6)return;
    bar.setPointerCapture(drag.id);
    drag.bounds=bar.getBoundingClientRect();
    if(!bar.hasAttribute('data-lens-tabs')){
      const lens=drag.lens=document.createElement('i');
      lens.className='tabLens';lens.setAttribute('aria-hidden','true');
      bar.classList.add('sliding');bar.append(lens);trackLens(lens,'travel',true);
    }
  }
  const {lens,bounds}=drag,x=event.clientX;
  const next=items.find(item=>item.box.right>=x)||items.at(-1);
  if(!lens){drag.next=next;return}
  const w=next.box.width,h=next.box.height;
  const left=items[0].box.left,right=items.at(-1).box.right-w;
  const pos=Math.min(right,Math.max(left,x-w/2));
  const extra=canAnimate()?8*Math.tanh((x-w/2-pos)/55):0;
  if(next!==drag.next){
    drag.next?.el.classList.remove('target');
    drag.next=next;next.el.classList.add('target');
    lens.style.width=w+'px';lens.style.height=h+'px';
  }
  const offset=canAnimate()?pos+extra:next.box.left;
  lens.style.transform='translate3d('+(offset-bounds.left-1)+'px,'+(next.box.top-bounds.top-1)+'px,0) scaleX('+(1+Math.abs(extra)/130)+')';
},{passive:true});
function releaseSegment(event){
  const drag=segmentDrag;
  if(!drag||event?.pointerId!=null&&event.pointerId!==drag.id)return;
  // Touch starts with implicit capture on the button. Its loss is the
  // expected hand-off to the bar, not a cancellation of the gesture.
  if(event?.type==='lostpointercapture'&&event.target!==drag.bar)return;
  segmentDrag=null;
  drag.bar.removeEventListener('touchmove',holdSegment);
  if(!drag.bounds&&!drag.cancelled)return;
  const {bar,lens,next,bounds}=drag;
  const commit=!drag.cancelled&&event?.type==='pointerup'&&next?.el.isConnected&&Math.abs(event.clientY-drag.y)<bounds.height*1.35;
  if(!lens){
    // GlassLens dispatches an untrusted choice click on window pointerup.
    // Match the native cancellation boundary if the finger left this row.
    if(!commit&&event?.type==='pointerup'){
      const cancel=click=>{
        if(!click.isTrusted&&click.target.closest('[role=radio]')){
          click.preventDefault();click.stopImmediatePropagation();
        }
      };
      bar.addEventListener('click',cancel,true);
      setTimeout(()=>bar.removeEventListener('click',cancel,true),0);
    }
    // GlassLens commits on window pointerup. A first gesture can start
    // before its canvas has been measured. Complete just that missed drag
    // after dispatch, never replay a successful activation or cancellation.
    if(commit&&next.el!==drag.first)setTimeout(()=>{
      if(next.el.isConnected&&!bar.closest('[inert],[hidden]')&&drag.first.getAttribute('aria-checked')==='true')
        next.el.click();
    },0);
    return;
  }
  const origin=lens.getBoundingClientRect();
  trackLens(lens,'travel',false);lens.remove();bar.classList.remove('sliding');next?.el.classList.remove('target');
  if(!bar.isConnected)return;
  if(commit&&next.el!==drag.first){
    segmentOrigin={scope:bar.id==='browsePicker'?'#browsePicker':bar.classList.contains('prefTabs')?'.prefTabs':'.browseTabs',origin};
    try{next.el.click()}finally{segmentOrigin=null}
  }else if(canAnimate())moveIndicator(drag.first,origin);
}
for(const key of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(key,releaseSegment,true);
window.addEventListener('blur',releaseSegment);
window.addEventListener('resize',releaseSegment);
function moveIndicator(el,from){
  if(!el||el.closest('[data-lens-tabs]')||!canAnimate()||keyboardSurface||!from?.width)return;
  if(segmentOrigin&&el.closest(segmentOrigin.scope))from=segmentOrigin.origin;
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
