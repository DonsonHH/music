// The field's native source of truth survives renderer loss. Only a bounded
// preferences pane or search filter is enhanced, never one canvas per song.
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {RangeSlider} from '../vendor/liquid-glass/controls/RangeSlider';
import {Switch} from '../vendor/liquid-glass/controls/Switch';
import {Checkbox} from '../vendor/liquid-glass/controls/Checkbox';
import {GlassButtonGroup,GlassButtonGroupItem} from '../vendor/liquid-glass/glass-button-group';

// Enhance just the one visible batch toolbar. The unmounted native toolbar
// is also the recovery path if the renderer or connection is lost.
let batch;
function releaseBatch(){
  if(!batch)return;
  const {root,slot,bar}=batch;batch=null;
  const command=slot.contains(document.activeElement)&&document.activeElement.dataset.do;
  if(slot.isConnected){
    slot.replaceWith(bar);
    if(command)bar.querySelector(`[data-do="${CSS.escape(command)}"]`)?.focus({preventScroll:true});
  }
  root.unmount();
}
export function actionGroup(bar){
  if(!bar||bar.closest('dm-actions')||bar.contains(document.activeElement)||bar.matches(':active'))return;
  releaseBatch();
  const slot=document.createElement('dm-actions');
  const root=createRoot(slot,{onUncaughtError:()=>queueMicrotask(()=>{if(slot===batch?.slot)releaseBatch()})});
  const buttons=Array.from(bar.querySelectorAll('button'));
  batch={bar,slot,root};
  bar.replaceWith(slot);
  try{
    flushSync(()=>root.render(
      <GlassButtonGroup aria-label={bar.getAttribute('aria-label')} size="lg" surface="hybrid" loop className="browseActions">
        {buttons.map(b=><GlassButtonGroupItem key={b.dataset.do} className={b.className}
            aria-label={b.getAttribute('aria-label')} title={b.title} data-do={b.dataset.do}>
          {/* Only the app's built-in SVG glyph, never provider HTML. */}
          <span aria-hidden="true" dangerouslySetInnerHTML={{__html:b.querySelector('svg').outerHTML}}/>
        </GlassButtonGroupItem>)}
      </GlassButtonGroup>
    ));
  }catch{releaseBatch()}
}

const items=new Map();
const inputSelector='input[data-pref],input[data-discovery-filter]';
const domain=['colorMarks','coverProgress','dockLyrics','short','clean','fallback','merge','font','offset','motion'];
function keepSwitchOnScroll(slot,control){
  let press,cancelled=false;
  // A click on the caption is forwarded by the outer label. That is a
  // fresh gesture, even if the last pointer was released off the switch.
  slot.closest('label').addEventListener('pointerdown',()=>{cancelled=false},{capture:true,signal:items.get(slot).events.signal});
  slot.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button)return;
    press={id:e.pointerId,x:e.clientX,y:e.clientY};cancelled=false;
  },true);
  slot.addEventListener('pointermove',e=>{
    if(e.pointerId!==press?.id)return;
    const dx=Math.abs(e.clientX-press.x),dy=Math.abs(e.clientY-press.y);
    if(dy<9||dy<=dx&&dy<36)return;
    press=null;cancelled=true;
    // Forward the same cancellation a touch scroll sends. A captured
    // pointer can otherwise deliver a tap after leaving the settings row.
    control.dispatchEvent(new PointerEvent('pointercancel',{bubbles:true,pointerId:e.pointerId,pointerType:e.pointerType}));
    if(control.hasPointerCapture(e.pointerId))control.releasePointerCapture(e.pointerId);
  },true);
  slot.addEventListener('click',e=>{
    if(cancelled&&e.detail){e.stopImmediatePropagation();e.preventDefault()}
    cancelled=false;
  },true);
  slot.addEventListener('pointerup',()=>{press=null},true);
}
function keepMotionDrag(slot,entry,onInput){
  const {input}=entry;
  slot.addEventListener('pointerdown',e=>{if(e.isPrimary&&e.button===0)entry.pointer=e.pointerId},true);
  const release=e=>{
    if(entry.pointer!==e.pointerId)return;
    entry.pointer=null;
    // Let the range controller finish the gesture before zero disables
    // the renderer. Until release a listener can still drag back up.
    queueMicrotask(()=>{if(slot.isConnected&&input.value==='0')onInput(input)});
  };
  for(const type of ['pointerup','pointercancel','lostpointercapture'])slot.addEventListener(type,release,true);
}
function release(slot){
  const entry=items.get(slot);
  if(!entry)return;
  const {root,source,input,control}=entry;
  entry.events.abort();
  const focused=slot.contains(document.activeElement);
  items.delete(slot);
  if(control)input.disabled=!!control.disabled;
  if(slot.isConnected){
    slot.replaceWith(source);
    if(input.type==='range')input.dispatchEvent(new Event('dm:redraw-range'));
    if(focused&&!input.disabled)input.focus({preventScroll:true});
  }
  root.unmount();
}
export function releaseFields(all=false){
  if(batch&&(all||!batch.slot.isConnected))releaseBatch();
  for(const el of items.keys())if(all||!el.isConnected)release(el);
}
function mount(input,onInput){
  const filter=input.dataset.discoveryFilter,key=filter||input.dataset.pref;
  if(!domain.includes(key)||input.disabled||input.matches(':focus,:active')||input.closest('dm-widget'))return;
  const range=input.type==='range',row=input.closest('label');
  const source=filter?input:input.closest(range?'.liquidRange':'.switchGlass');
  if(!row||!source||!source.isConnected)return;
  const label=input.getAttribute('aria-label')||(filter?row:row.querySelector('span')).textContent.trim();
  const slot=document.createElement('dm-widget');
  slot.dataset[filter?'filter':'setting']=key;slot.className=range?'levelWidget':'tickWidget';
  const root=createRoot(slot,{onUncaughtError:()=>queueMicrotask(()=>release(slot))});
  const entry={source,input,root,events:new AbortController()};
  items.set(slot,entry);
  source.replaceWith(slot);
  const change=value=>{
    if(!slot.isConnected||entry.control?.disabled||!items.has(slot))return;
    if(range)input.value=String(value);else input.checked=value;
    if(key==='motion'&&entry.pointer!=null&&value===0){
      row.querySelector('output').textContent='0%';return;
    }
    // The opt-out slider may remove its own renderer. Finish the current
    // control's event before unmounting it and restoring keyboard focus.
    if(key==='motion')queueMicrotask(()=>{if(slot.isConnected)onInput(input)});
    else onInput(input);
  };
  const props={onChange:change,label:'',color:'#906ad7',size:'md'};
  try{
    flushSync(()=>root.render(<>
      {range?<RangeSlider {...props} startIcon="none" endIcon="none" showValue={false} step={+input.step}
        value={+input.value} min={+input.min} max={+input.max}/>:
        filter?<Checkbox {...props} checked={input.checked} shape="circle"/>:<Switch {...props} checked={input.checked}/>}
    </>));
    const control=entry.control=slot.querySelector(range?'input[type=range]':filter?'[role=checkbox]':'[role=switch]');
    if(!control)return release(slot);
    control.setAttribute('aria-label',label);
    control.dataset[filter?'discoveryFilter':'pref']=key;
    if(key==='motion')keepMotionDrag(slot,entry,onInput);
    if(!range&&!filter)keepSwitchOnScroll(slot,control);
    if(range)slot.addEventListener('pointerdown',()=>control.focus({preventScroll:true}),true);
  }catch{release(slot)}
}
export function fields(container,onInput){
  releaseFields();
  if(!container?.isConnected)return;
  for(const input of container.querySelectorAll(inputSelector)){
    if(items.size>=8)break;
    mount(input,onInput);
  }
}
