// GlassPopup is the same building block used by the kit's Select, Menu and
// Popover. It draws the connection. The application still owns the live
// form, listbox, queue, scroll position, playback shortcuts and focus.
import {createPortal,flushSync} from 'react-dom';
import {createRoot} from 'react-dom/client';
import {GlassPopupAnchor,GlassPopupSurface,useGlassPopup} from '../vendor/liquid-glass/glass-popup';

const open=new Map();
function Connected({trigger,frame,opening}){
  const popup=useGlassPopup({opening,tempo:opening==='morph'?'default':'quick',surface:'hybrid'});
  return <>
    {createPortal(<GlassPopupAnchor popup={popup}/>,trigger)}
    {createPortal(<GlassPopupSurface popup={popup}/>,frame)}
  </>;
}
function move(parent,child,before=null){
  if(parent.moveBefore)parent.moveBefore(child,before);
  else{
    const focus=child.contains(document.activeElement)&&document.activeElement;
    parent.insertBefore(child,before);
    if(focus&&focus.isConnected)focus.focus({preventScroll:true});
  }
}
export function detachPopup(panel){
  const item=open.get(panel);
  if(!item)return;
  open.delete(panel);
  const {root,frame,trigger,watch,alarm}=item;
  watch.disconnect();clearTimeout(alarm);
  root.unmount();
  trigger.remove();
  if(panel.parentNode===frame&&frame.parentNode)move(frame.parentNode,panel,frame);
  frame.remove();panel.removeAttribute('data-glass-list');
  for(const key of ['--glass-out','--glass-items','--glass-ride-x','--glass-ride-y','--glass-list-lit'])
    panel.style.removeProperty(key);
}
export function clearPopups(){
  for(const panel of open.keys())detachPopup(panel);
}
export function closePopup(panel,done){
  const item=open.get(panel);
  if(!item)return false;
  const {frame}=item;
  frame.removeAttribute('data-open');frame.setAttribute('data-ending-style','');
  // The kit releases its hold animation when the two surfaces have rejoined.
  // A hidden tab or lost context must not leave an invisible overlay behind.
  const hold=frame.querySelector('[data-glass-hold]')?.getAnimations()[0];
  if(!hold)return false;
  item.alarm=setTimeout(done,650);
  hold.finished.then(done,done);
  return true;
}
export function openPopup(anchor,panel,opening){
  if(open.has(panel))return true;
  if(!anchor?.isConnected||!panel?.isConnected||panel.closest('dialog')||
     anchor.closest('[hidden],[inert]')||!anchor.getClientRects().length)return false;
  const trigger=document.createElement('dm-bridge');
  trigger.setAttribute('aria-hidden','true');trigger.setAttribute('data-glass-host','');
  trigger.setAttribute('data-glass-fill','');
  const frame=document.createElement('dm-popup');
  frame.dataset.glassPopup=frame.dataset.glassSkip=frame.dataset.open='';
  frame.dataset.opening=opening;
  const style=getComputedStyle(panel);
  frame.style.zIndex=style.zIndex;frame.style.borderRadius=style.borderRadius;
  const position=()=>{
    if(frame.style.left!==panel.style.left)frame.style.left=panel.style.left;
    if(frame.style.top!==panel.style.top)frame.style.top=panel.style.top;
    const side=panel.dataset.side==='above'?'top':'bottom';
    if(frame.dataset.side!==side)frame.dataset.side=side;
  };
  position();anchor.prepend(trigger);panel.before(frame);
  const watch=new MutationObserver(()=>{
    if(!panel.isConnected||!trigger.isConnected||panel.hidden)return detachPopup(panel);
    position();
  });
  const root=createRoot(document.createDocumentFragment(),{onUncaughtError:()=>queueMicrotask(()=>detachPopup(panel))});
  open.set(panel,{frame,root,trigger,watch});
  try{
    panel.setAttribute('data-glass-list','');
    flushSync(()=>root.render(<Connected frame={frame} trigger={trigger} opening={opening}/>));
    move(frame,panel);
    watch.observe(panel,{attributes:true,attributeFilter:['hidden','data-side','style']});
    watch.observe(anchor,{childList:true});
    return true;
  }catch{
    detachPopup(panel);return false;
  }
}
