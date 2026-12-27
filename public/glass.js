// Native hosts use the upstream GlassLayer as a replaceable first paint.
// No runtime, backdrop capture or network is required for the actual actions.
const segmentRail='.prefTabs,.browseTabs,#browsePicker';
const nativeBars='#arrows,#account,#controls,.pager,.queueModes,.subactions';
// Batch actions have their own selection-aware keyboard handler.
const actionBars=nativeBars+',.browseActions';
const focusBars=nativeBars+','+segmentRail;
const glassFields='#search,.insetSearch,.fieldGlass';
const passiveGlass=glassFields+','+segmentRail;
// A changing bitrate, provider or label must not detach the canvas of a
// popover that the listener is still using. Only replace the visible label.
function updateGlassLabel(el,html){
  const fragment=document.createElement('template');fragment.innerHTML=html;
  for(const node of [...el.childNodes])if(!node.matches?.('dm-skin,dm-bridge'))node.remove();
  el.append(fragment.content);
}
// Keep the travelling lens and keyboard position while a tab's content
// changes. A change in available actions (including sign-out) gets a new bar.
function retainSegments(previous,fresh){
  if(!previous||!fresh)return;
  const entries=[...previous.querySelectorAll('button')],next=fresh.querySelectorAll('button');
  if(entries.length!==next.length||entries.some((b,i)=>b.dataset.do!==next[i].dataset.do||b.textContent!==next[i].textContent))return;
  entries.forEach((b,i)=>{
    const state=next[i].getAttribute('aria-checked');
    if(b.getAttribute('aria-checked')!==state)b.setAttribute('aria-checked',state);
  });
  fresh.replaceWith(previous);
}
const glassControls=(()=>{
  const panel=actionBars+','+passiveGlass;
  const separate='.ic,.pill,.glyphAction,.sourceChip,.qualityBadge,.glassChoice,.prefLevel,.browseFilter,.connect,.round,.browseTags button,#lyricSource,.railTools button,.firstList,.sourceActions button,.qualityHead button,.serviceButtons button,.confirmActions button,.removalActions button';
  const ignore='#verses,.queueRows,.dots,.rowPlay,.card,.open,.bigCover,.browseDisc,.brand,.navrow,.choiceOption,.sourceOption,.listPick,.option';
  let wanted,loading=false,failed=false;
  const allow=()=>effectsAllowed()&&!failed;
  function host(node){
    if(!(node instanceof Element))return;
    const shortcut=node.closest('.songQuick button,.newChoice');
    if(shortcut&&!shortcut.matches(':disabled,[aria-disabled=true]'))return shortcut;
    const el=node.closest(panel+','+separate);
    if(!el||node.closest(':disabled,[aria-disabled=true]')||el.closest(ignore))return;
    const parent=el.closest(panel);
    return parent||el;
  }
  function describe(el){
    if(!el||el.hasAttribute('data-glass'))return;
    const passive=el.matches(passiveGlass);
    if(passive)el.setAttribute('data-glass-passive','');
    el.dataset.glass=el.matches('.primary,.destructive')?'tinted':el.matches(glassFields)?'frosted':'hybrid';
  }
  function intent(event){
    const el=host(event.target);
    if(!el||!allow())return;
    describe(el);
    if(window.dmGlass){window.dmGlass.show(el);return}
    wanted=el;
    if(loading)return;
    loading=true;
    const script=document.createElement('script');
    script.async=true;script.fetchPriority='low';
    script.src=glassAsset.src;script.integrity=glassAsset.integrity;
    script.onerror=()=>{failed=true;loading=false;wanted=null;script.remove()};
    script.onload=()=>{
      loading=false;
      if(wanted?.isConnected&&allow())window.dmGlass?.show(wanted);
      wanted=null;
    };
    document.head.append(script);
  }
  for(const type of ['pointerover','pointerdown'])document.addEventListener(type,intent,{capture:true,passive:true});
  function clear(){
    wanted=null;window.dmGlass?.clear();
  }
  window.addEventListener('dm:lens-unavailable',clear);
  // Only turn the whole page on a successful account transition. A blocked
  // driver, interrupted transition or hidden tab cannot stall a login.
  function enter(change){
    if(!allow()||keyboardSurface||!window.dmGlass?.turn||!document.startViewTransition)return change();
    return new Promise((resolve,reject)=>{
      let task,deadline;
      function commit(){
        if(!task){
          clearTimeout(deadline);document.removeEventListener('visibilitychange',commit);
          task=Promise.resolve().then(change);
          task.then(resolve,reject);
        }
        return task.catch(()=>{});
      }
      const anchor=document.querySelector('#account .profile');
      deadline=setTimeout(commit,540);
      document.addEventListener('visibilitychange',commit,{once:true});
      try{if(!window.dmGlass.turn(anchor,commit,'right'))commit()}catch{commit()}
    });
  }
  return {clear,host,enter};
})();

// A native range and a native checkbox keep their keyboard and AT contracts.
// A drag previews the new side without applying settings on each pointermove.
let switchPull,swallowSwitch;
document.addEventListener('pointerdown',event=>{
  swallowSwitch=null;
  const input=event.target.closest('.switchGlass')?.querySelector('input[role=switch]:enabled');
  if(!input||!event.isPrimary||event.button!==0)return;
  switchPull={input,x:event.clientX,y:event.clientY,id:event.pointerId,from:input.checked?1:0};
},true);
document.addEventListener('pointermove',event=>{
  const state=switchPull;
  if(!state||state.id!==event.pointerId)return;
  const {input,x,y,from}=state,dx=event.clientX-x,dy=event.clientY-y;
  if(!state.dragging){
    if(Math.abs(dy)>5&&Math.abs(dy)>Math.abs(dx))return endSwitch();
    if(Math.abs(dx)<4)return;
    state.dragging=true;
    if(!input.isConnected)return endSwitch();
    input.setPointerCapture(state.id);
  }
  const travel=Math.max(1,input.clientWidth-input.clientHeight);
  state.ratio=Math.max(0,Math.min(1,from+dx/travel));
  const drop=input.nextElementSibling;
  switches.get(input)?.move.place(state.ratio);
  drop.style.setProperty('--drop-position',state.ratio*travel+'px');
  input.parentNode.classList.add('sliding');
},true);
function endSwitch(event){
  const state=switchPull;
  if(!state||event?.pointerId!=null&&state.id!==event.pointerId)return;
  switchPull=null;
  const {input,ratio,dragging}=state;
  if(!dragging)return;
  input.parentElement?.classList.remove('sliding');
  input.nextElementSibling?.style.removeProperty('--drop-position');
  if(!input.isConnected)return;
  swallowSwitch=input;
  const commit=event?.type==='pointerup'&&!input.disabled&&Math.abs(event.clientY-state.y)<36;
  const value=ratio>=.5;
  if(commit&&input.checked!==value){
    input.checked=value;
    input.dispatchEvent(new Event('input',{bubbles:true}));
    input.dispatchEvent(new Event('change',{bubbles:true}));
  }else setDrop(input);
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,endSwitch,true);
window.addEventListener('blur',()=>{endSwitch();swallowSwitch=null});
document.addEventListener('click',event=>{
  if(!swallowSwitch||!event.detail||!event.target.closest('.switchGlass')?.contains(swallowSwitch))return;
  event.preventDefault();event.stopImmediatePropagation();swallowSwitch=null;
},true);

// Give native segmented controls and transport groups one Tab stop. Only an
// explicit activation submits a toolbar action. Arrow keys select a segment.
const barLabels={arrows:'浏览历史',account:'设置和账号',controls:'播放控制'};
function barEntries(bar){
  return [...bar.querySelectorAll(':scope > button')].filter(el=>
    !el.matches(':disabled,[aria-disabled=true],[hidden],[inert]')&&el.getClientRects().length);
}
function tabStop(bar,target){
  const entries=barEntries(bar);
  const next=entries.find(el=>el===target)||entries.find(el=>el.getAttribute('aria-checked')==='true'&&bar.matches(segmentRail))||
    entries.find(el=>el.tabIndex===0&&el.hasAttribute('tabindex'))||entries.find(el=>el.matches('.mainPlay'))||entries[0];
  for(const b of bar.querySelectorAll(':scope > button')){
    if(!b.hasAttribute('tabindex')||b.tabIndex!==(b===next?0:-1))b.tabIndex=b===next?0:-1;
  }
  if(!bar.getAttribute('role'))bar.setAttribute('role',bar.matches(segmentRail)?'radiogroup':'toolbar');
  if(!bar.getAttribute('aria-label'))bar.setAttribute('aria-label',barLabels[bar.id]||
    (bar.matches('.prefTabs')?'设置分类':bar.matches(segmentRail)?'搜索类型':bar.matches('.pager')?'切换推荐':bar.matches('.subactions')?'列表操作':'队列操作'));
  return next;
}
// The same toolbar exposes fewer actions in the compact dock. No mutation of
// the buttons accompanies that change, so refresh its single entry explicitly.
function syncTransportFocus(previous){
  const bar=$('controls'),entry=tabStop(bar);
  if(previous&&bar.contains(previous)&&!previous.getClientRects().length)entry?.focus({preventScroll:true});
}
function updateBars(){
  for(const bar of document.querySelectorAll(focusBars))tabStop(bar);
}
function watchBars(records){
  const dirty=new Set();
  for(const record of records){
    const target=record.target;
    if(record.type==='attributes'){
      const parent=target.parentElement;
      if(parent?.matches(focusBars))dirty.add(parent);
      if(target.matches(focusBars))dirty.add(target);
      continue;
    }
    if(target.matches(focusBars))dirty.add(target);
    if(target.matches('main,#search,.discovery,#queue,#content,#player')){
      for(const bar of target.querySelectorAll(focusBars))dirty.add(bar);
    }
  }
  for(const bar of dirty)if(bar.isConnected)tabStop(bar);
}
new MutationObserver(watchBars).observe(document.body,{childList:true,subtree:true,attributes:true,
  attributeFilter:['aria-checked','disabled','aria-disabled','hidden','inert']});
window.addEventListener('resize',updateBars);
document.addEventListener('focusin',e=>{
  const group=e.target.parentElement;
  if(group?.matches(nativeBars))tabStop(group,e.target);
});
document.addEventListener('keydown',e=>{
  const bar=e.target.parentElement;
  const vertical=bar?.matches(segmentRail)&&['ArrowUp','ArrowDown'].includes(e.key);
  if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing||!bar?.matches(focusBars)||
     !vertical&&!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  const list=barEntries(bar),index=list.indexOf(e.target);
  if(index<0)return;
  e.preventDefault();e.stopPropagation();
  const to=e.key==='Home'?0:e.key==='End'?list.length-1:(index+(['ArrowRight','ArrowDown'].includes(e.key)?1:-1)+list.length)%list.length;
  const next=list[to];tabStop(bar,next);next.focus({preventScroll:true});
  if(bar.matches(segmentRail)&&bar.id!=='browsePicker'&&next!==e.target)next.click();
},true);

// Keep labels, autocomplete and input identity intact. The clear button is
// outside the label's accessible name and never submits or copies a value.
function prepareField(input){
  if(!input.matches('dialog label input:not([type=file],[type=hidden],[type=range],[type=checkbox],[type=radio])'))return;
  let wrap=input.closest('.fieldGlass');
  if(!wrap){
    const label=input.closest('label');
    const caption=(input.getAttribute('aria-label')||label.firstChild?.textContent||input.placeholder||'内容').trim();
    const focused=document.activeElement===input;
    wrap=document.createElement('span');wrap.className='fieldGlass';
    wrap.setAttribute('data-glass-skip','');
    const clear=document.createElement('button');
    clear.type='button';clear.className='fieldClear';clear.setAttribute('aria-label','清空'+caption);
    clear.innerHTML=icon('close',16);clear.tabIndex=-1;
    clear.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')e.preventDefault()});
    clear.addEventListener('click',e=>{
      e.preventDefault();e.stopPropagation();
      if(input.disabled||input.readOnly)return;
      input.value='';input.dispatchEvent(new Event('input',{bubbles:true}));input.focus({preventScroll:true});
    });
    // Siblings, never two labelable controls inside one <label>. The
    // original label, field, validation and autofill remain associated.
    label.before(wrap);wrap.append(label,clear);
    if(focused)input.focus({preventScroll:true});
  }
  const visible=!!input.value&&!input.disabled&&!input.readOnly;
  wrap.classList.toggle('filled',visible);wrap.querySelector('.fieldClear').inert=!visible;
}
new MutationObserver(records=>{
  if(!modal.open)return;
  for(const event of records){
    for(const node of event.addedNodes)if(node.nodeType===1&&!node.matches('dm-skin,.fieldGlass')){
      if(node.matches('input'))prepareField(node);
      else for(const input of node.querySelectorAll('input'))prepareField(input);
    }
  }
}).observe(modal,{childList:true,subtree:true});
for(const type of ['input','change','focusin'])modal.addEventListener(type,e=>{
  if(e.target instanceof HTMLInputElement&&!e.isComposing)prepareField(e.target);
});
