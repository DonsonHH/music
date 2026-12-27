// The field's native source of truth survives renderer loss. Only a bounded
// preferences pane or search filter is enhanced, never one canvas per song.
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {RangeSlider} from '../vendor/liquid-glass/controls/RangeSlider';
import {Switch} from '../vendor/liquid-glass/controls/Switch';
import {Checkbox} from '../vendor/liquid-glass/controls/Checkbox';

const items=new Map();
const inputSelector='input[data-pref],input[data-discovery-filter]';
const domain=['colorMarks','coverProgress','dockLyrics','short','clean','fallback','merge','font','offset','motion'];
function release(slot){
  const entry=items.get(slot);
  if(!entry)return;
  const {root,source,input,control}=entry;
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
  const entry={source,input,root};
  items.set(slot,entry);
  source.replaceWith(slot);
  const change=value=>{
    if(!slot.isConnected||entry.control?.disabled||!items.has(slot))return;
    if(range)input.value=String(value);else input.checked=value;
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
