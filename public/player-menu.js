// One contextual menu for tracks, the account and repeat choices. Forms
// opened from here continue to use the native modal and its focus return.
const playerMenu=$('playerMenu');
let menuTrigger,menuTop;
const menuLayout=new ResizeObserver(placePlayerMenu);
function syncPlaybackMenu(){
  if(!menuTrigger)return;
  if(!menuTrigger.isConnected||!current&&menuTrigger.dataset.do==='loop'){
    closePlayerMenu(false,true);return;
  }
  // Only a change in this recording's eligibility for "play next"
  // invalidates its actions. Leave unrelated tracks and the account alone.
  const action=menuTrigger.dataset.do;
  if(!action.startsWith('more:'))return;
  const queuedAction=!!playerMenu.querySelector('[data-do^="enqueue:"]');
  if(queuedAction===(action.slice(5)!==current?.id))return;
  const focused=playerMenu.contains(document.activeElement),onSleeve=sleeve.contains(menuTrigger);
  closePlayerMenu(focused&&!onSleeve,true);
  return focused&&onSleeve;
}
function closePlayerMenu(focus=false,immediate=false){
  const button=menuTrigger;menuTrigger=null;
  menuLayout.disconnect();
  button?.setAttribute('aria-expanded','false');
  setSurface(playerMenu,false,()=>playerMenu.replaceChildren(),immediate);
  if(focus&&button?.isConnected)button.focus({preventScroll:true});
}
function placePlayerMenu(){
  if(!menuTrigger)return;
  if(!menuTrigger.isConnected||!menuTrigger.getClientRects().length){
    const returnToPlay=menuTrigger.dataset.do==='loop'&&playerMenu.contains(document.activeElement);
    closePlayerMenu(false,true);
    if(returnToPlay)$('controls').querySelector('.mainPlay')?.focus({preventScroll:true});
    return;
  }
  menuTop=placeListeningMenu(playerMenu,menuTrigger);
}
function openPlayerMenu(button,label,groups,last=false){
  if(menuTrigger===button)return closePlayerMenu(true);
  closePanels(true);closeHint();setSurface($('notice'),false);
  menuTrigger=button;
  button.setAttribute('aria-expanded','true');
  playerMenu.setAttribute('aria-label',label);
  playerMenu.innerHTML=groups.filter(Boolean).join('<hr role="separator">');
  const entries=[...playerMenu.querySelectorAll('button')];
  for(const item of entries){
    item.tabIndex=-1;
    if(!item.hasAttribute('role'))item.setAttribute('role','menuitem');
    item.setAttribute('data-glass-item','');
  }
  setSurface(playerMenu,true);playerMenu.scrollTop=0;
  placePlayerMenu();
  menuLayout.observe(button);
  const active=last?entries.at(-1):entries.find(item=>item.getAttribute('aria-checked')==='true')||entries[0];
  active.focus({preventScroll:true});active.scrollIntoView({block:'nearest'});
  connectSurface(button,playerMenu,'grow');
}
playerMenu.addEventListener('keydown',event=>{
  if(!menuTrigger||event.isComposing)return;
  event.stopPropagation();
  if(event.key==='Tab')return closePlayerMenu(true,true);
  if(event.key==='Escape'){event.preventDefault();return closePlayerMenu(true)}
  const entries=[...playerMenu.querySelectorAll('button:enabled')];
  const i=entries.indexOf(event.target);
  if(event.key==='ArrowDown'||event.key==='ArrowUp'||event.key==='Home'||event.key==='End'){
    const next=event.key==='Home'?0:event.key==='End'?entries.length-1:
      (i+entries.length+(event.key==='ArrowDown'?1:-1))%entries.length;
    event.preventDefault();entries[next].focus();
  }
});
playerMenu.addEventListener('click',event=>{
  event.stopPropagation();
  const item=event.target.closest('button');
  if(!menuTrigger||!item)return;
  const trigger=menuTrigger;
  if(item.dataset.sourceMode)return showSources(item,trigger);
  closePlayerMenu(true);
  if(item.dataset.repeat!==undefined)return selectRepeat(Number(item.dataset.repeat));
  if(item.dataset.do)action(item.dataset.do,trigger).catch(e=>toast(e.message));
});
function dismissPlayerMenu(event){
  if(menuTrigger&&!playerMenu.contains(event.target)&&!menuTrigger.contains(event.target))closePlayerMenu();
}
document.addEventListener('pointerdown',dismissPlayerMenu,true);
document.addEventListener('focusin',dismissPlayerMenu,true);
$('rightPane').addEventListener('scroll',()=>{
  if(menuTrigger&&anchorMoved(menuTrigger,menuTop))closePlayerMenu(false,true);
},{passive:true});
window.addEventListener('resize',placePlayerMenu);
window.addEventListener('blur',()=>closePlayerMenu());
document.addEventListener('keydown',event=>{
  const button=event.target.closest('button[aria-haspopup=menu]:not([data-do=loop])');
  if(!button||!['ArrowUp','ArrowDown'].includes(event.key)||event.isComposing||event.defaultPrevented)return;
  event.preventDefault();event.stopPropagation();
  if(button.dataset.do==='account')accountMenu(button,event.key==='ArrowUp');
  else if(button.dataset.do?.startsWith('more:'))more(button.dataset.do.slice(5),button,event.key==='ArrowUp');
});
function selectRepeat(value,announce=true){
  loop=value;cancelPreload();controlButtons();
  if(announce)toast(repeatLabels[loop]);
}
function openRepeat(button){
  const items=repeatLabels.map((text,i)=>
    `<button class="option" role="menuitemradio" aria-checked="${loop===i}" data-repeat="${i}">${text}${loop===i?icon('check',17):''}</button>`);
  openPlayerMenu(button,'播放模式',[items.join('')]);
}
// A short press uses the same native click as the keyboard. Consume only
// the pointer's follow-up click after a hold or an abandoned gesture.
const repeatControl=$('controls');
// Feedback belongs to the activated glyph, not a second circular surface.
// Cancelled holds never dispatch an activation to this listener.
repeatControl.addEventListener('click',event=>{
  const glyph=event.target.closest('button:enabled:not(.mainPlay)')?.querySelector('svg');
  if(!glyph||!canAnimate())return;
  for(const motion of glyph.getAnimations())if(motion.id==='transport-press')motion.cancel();
  glyph.animate([{transform:'scale(.8)'},{transform:'scale(1.17)',offset:.5},{transform:'scale(1)'}],
    {id:'transport-press',duration:270,easing:'cubic-bezier(.25,.65,.32,1)'});
});
const repeatHoldMs=470;
let repeatPress,skipRepeatClick;
function cancelRepeat(){
  if(!repeatPress)return;
  clearTimeout(repeatPress.timer);skipRepeatClick=repeatPress.button;repeatPress=null;
}
repeatControl.addEventListener('pointerdown',event=>{
  if(!event.isPrimary||event.button!==0)return;
  cancelRepeat();skipRepeatClick=null;
  const button=event.target.closest('[data-do=loop]:enabled');
  if(!button)return;
  if(menuTrigger===button){closePlayerMenu(true);skipRepeatClick=button;return}
  const press=repeatPress={button,id:event.pointerId,x:event.clientX,y:event.clientY,at:event.timeStamp};
  button.setPointerCapture(event.pointerId);
  press.open=()=>{
    if(repeatPress!==press)return;
    cancelRepeat();
    if(current&&button.isConnected&&!button.disabled&&button.getClientRects().length)openRepeat(button);
  };
  press.timer=setTimeout(press.open,repeatHoldMs);
});
repeatControl.addEventListener('pointermove',e=>{
  if(repeatPress?.id===e.pointerId&&Math.hypot(e.clientX-repeatPress.x,e.clientY-repeatPress.y)>10)cancelRepeat();
},{passive:true});
repeatControl.addEventListener('pointerup',e=>{
  if(repeatPress?.id!==e.pointerId)return;
  // A busy compositor can deliver pointerup before a due timer. The two
  // event timestamps still measure how long the listener actually held.
  if(Math.hypot(e.clientX-repeatPress.x,e.clientY-repeatPress.y)>10)return cancelRepeat();
  if(e.timeStamp-repeatPress.at>=repeatHoldMs)return repeatPress.open();
  clearTimeout(repeatPress.timer);repeatPress=null;
});
for(const type of ['lostpointercapture','pointercancel'])repeatControl.addEventListener(type,e=>{
  if(repeatPress?.id===e.pointerId)cancelRepeat();
});
repeatControl.addEventListener('click',event=>{
  if(skipRepeatClick?.contains(event.target)&&event.detail){event.preventDefault();event.stopImmediatePropagation()}
  skipRepeatClick=null;
},true);
repeatControl.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&repeatPress){event.stopPropagation();cancelRepeat();return}
  const button=event.target.closest('[data-do=loop]:enabled');
  if(!button||event.isComposing||!['ArrowDown','ArrowUp','ContextMenu'].includes(event.key)&&!(event.shiftKey&&event.key==='F10'))return;
  event.preventDefault();event.stopPropagation();cancelRepeat();openRepeat(button);
});
repeatControl.addEventListener('contextmenu',event=>{
  const button=event.target.closest('[data-do=loop]:enabled');
  if(!button)return;
  event.preventDefault();cancelRepeat();if(menuTrigger!==button)openRepeat(button);
});
window.addEventListener('blur',cancelRepeat);
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelRepeat();closePlayerMenu(false,true)}});
