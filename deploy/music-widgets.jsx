// The field's native source of truth survives renderer loss. Only a bounded
// preferences pane or search filter is enhanced, never one canvas per song.
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {RangeSlider} from '../vendor/liquid-glass/controls/RangeSlider';
import {Switch} from '../vendor/liquid-glass/controls/Switch';
import {Checkbox} from '../vendor/liquid-glass/controls/Checkbox';
import {GlassButtonGroup,GlassButtonGroupItem,GlassButtonGroupText} from '../vendor/liquid-glass/glass-button-group';
import {GlassDropdownMenu,GlassDropdownMenuContent,GlassDropdownMenuTrigger} from '../vendor/liquid-glass/glass-dropdown-menu';
import {MenuCheckboxItem} from '@ui-sdk/react/menu';
import {GlassSearch} from '../vendor/liquid-glass/glass-search';
import {GlassReveal,GLASS_REVEAL} from '../vendor/liquid-glass/glass-layer';

// Keep the app's original controls for renderer loss. Only the two compact
// groups and one search field are mounted, regardless of the result count.
const tools=new Map();
function releaseTool(slot){
  const entry=tools.get(slot);
  if(!entry)return;
  const {root,bar}=entry;tools.delete(slot);
  const focused=slot.contains(document.activeElement),command=focused&&document.activeElement.dataset.do;
  if(slot.isConnected){
    slot.replaceWith(bar);
    if(command)bar.querySelector(`[data-do="${CSS.escape(command)}"]`)?.focus({preventScroll:true});
    else if(focused)bar.querySelector('input')?.focus({preventScroll:true});
  }
  root.unmount();
}
function mountTool(bar,tag){
  const slot=document.createElement(tag);
  const root=createRoot(slot,{onUncaughtError:()=>queueMicrotask(()=>releaseTool(slot))});
  tools.set(slot,{root,bar});
  bar.replaceWith(slot);
  return slot;
}
export function actionGroup(current,bar,options,onFilter){
  let slot=current.closest('dm-actions');
  if(!slot){
    if(current.contains(document.activeElement)||current.matches(':active'))return;
    slot=mountTool(current,'dm-actions');
  }
  const entry=tools.get(slot);
  if(!entry)return;
  entry.bar=bar;
  const group=<GlassButtonGroup aria-label={bar.getAttribute('aria-label')} size="lg" surface="hybrid" loop className={bar.className}>
    {Array.from(bar.children).map(b=>{
      if(b.matches('[aria-live]'))return <GlassButtonGroupText key="count" aria-live="polite">{b.textContent}</GlassButtonGroupText>;
      if(b.tagName!=='BUTTON')return null;
      const code=b.dataset.do,filter=code==='browse:filter',glyph=b.querySelector('svg');
      // The built-in hover reveal would move a neighbouring target under a
      // stationary pointer. Drive the same reveal from activation and focus.
      const item=<GlassButtonGroupItem key={code} className={b.className+' transition-[padding] '+GLASS_REVEAL} disabled={b.disabled}
          aria-label={b.getAttribute('aria-label')} title={b.title||undefined} data-do={code}
          data-menu-trigger={filter?'':undefined} data-reveal={b.dataset.reveal}
          aria-haspopup={b.getAttribute('aria-haspopup')||undefined} aria-busy={b.getAttribute('aria-busy')||undefined}>
        {glyph?<GlassReveal word={b.dataset.reveal||b.title} shown={!!b.dataset.reveal} keep>
          <span aria-hidden="true" dangerouslySetInnerHTML={{__html:glyph.outerHTML}}/>
        </GlassReveal>:b.textContent}
      </GlassButtonGroupItem>;
      return filter?<GlassDropdownMenuTrigger asChild key={code}>{item}</GlassDropdownMenuTrigger>:item;
    })}
  </GlassButtonGroup>;
  try{
    flushSync(()=>entry.root.render(!options?group:
      <GlassDropdownMenu modal={false} surface="hybrid">
        {group}
        <GlassDropdownMenuContent className="collectionFilters" aria-label="筛选"
            side={innerHeight<540?'top':'bottom'} sideOffset={8} collisionPadding={10}>
          {options.map(([key,title,checked])=>
            <MenuCheckboxItem key={key} value={key} data-discovery-filter={key} checked={checked} closeOnSelect
              onCheckedChange={value=>queueMicrotask(()=>{if(slot.isConnected)onFilter(key,value)})}>
              <span aria-hidden="true">{checked?'✓':''}</span>{title}
            </MenuCheckboxItem>)}
        </GlassDropdownMenuContent>
      </GlassDropdownMenu>));
  }catch{releaseTool(slot)}
}
export function collectionSearch(bar,find){
  const input=bar.querySelector('input');
  if(!input||input.value||input.disabled||bar.contains(document.activeElement))return;
  const slot=mountTool(bar,'dm-find'),{root}=tools.get(slot);
  // The result list already exists on the page. Use the field's expanding
  // area for the match count instead of rendering the library a second time.
  const count=bar.querySelector('small');
  function update(value){
    input.value=value;
    if(!slot.isConnected||slot.closest('[inert]')||slot.matches('[data-composing]'))return;
    count.textContent=find(value);
    const output=slot.querySelector('output');
    if(output)output.textContent=count.textContent;
  }
  try{
    flushSync(()=>root.render(<GlassSearch arrive surface="hybrid" layers={[]} className="songSearch"
      label={input.getAttribute('aria-label')} placeholder={input.placeholder} onQueryChange={update}
      empty={<output ref={el=>{if(el)el.textContent=count.textContent}}/>}/>));
    const field=slot.querySelector('input');
    field.id=input.id;field.type='search';
    field.addEventListener('compositionstart',()=>slot.dataset.composing='');
    field.addEventListener('compositionend',()=>{delete slot.dataset.composing;update(field.value)});
  }catch{releaseTool(slot)}
}

const items=new Map();
const inputSelector='input[data-pref],input[data-discovery-filter]';
const domain=['colorMarks','coverProgress','dockLyrics','short','clean','fallback','preload','merge','font','offset','motion'];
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
  for(const slot of tools.keys())if(all||!slot.isConnected)releaseTool(slot);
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
    if(input.hasAttribute('aria-describedby'))control.setAttribute('aria-describedby',input.getAttribute('aria-describedby'));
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
