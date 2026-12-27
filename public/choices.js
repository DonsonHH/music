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
// One keyboard-accessible listbox for fixed settings and dynamic collections.
// Choice data stays with its trigger, so rerendered search views cannot submit
// options from a previous account or list.
function glassChoice(label,choices,value,attributes='',style=''){
  const entries=Array.isArray(choices)?choices:Object.entries(choices);
  const selected=entries.find(([key])=>key===value)||entries[0];
  const glyph=style==='quickTheme'?icon(themeIcons[selected[0]],18):'';
  return '<button type="button" role="combobox" class="glassChoice '+style+'" '+attributes+
    ' aria-haspopup="listbox" aria-expanded="false" aria-label="'+esc(label)+'" value="'+esc(selected[0])+
    '" data-choices="'+esc(JSON.stringify(entries))+'">'+glyph+'<span>'+esc(selected[1])+'</span>'+icon('down',15)+'</button>';
}
function reflectChoice(button,value){
  const option=JSON.parse(button.dataset.choices).find(([key])=>key===value);
  if(!option)return false;
  button.value=value;button.querySelector('span').textContent=option[1];
  return true;
}
let openChoice;
function anchorMoved(button,top){
  return !button?.isConnected||$('rightPane').contains(button)&&Math.abs(button.getBoundingClientRect().top-top)>1;
}
function closeChoice(focus=false,immediate=false){
  if(!openChoice)return;
  const {anchor,panel,watch}=openChoice;openChoice=null;watch.disconnect();
  anchor.setAttribute('aria-expanded','false');
  delete anchor.dataset.opens;
  if(!immediate&&canAnimate()&&anchor.isConnected&&anchor.animate){
    anchor.animate([{scale:'1'},{scale:'1.026 1.04',offset:.45},{scale:'1'}],
      {duration:225,easing:'cubic-bezier(.23,1,.32,1)'});
  }
  anchor.removeAttribute('aria-activedescendant');anchor.removeAttribute('aria-controls');
  panel.removeAttribute('id');
  setSurface(panel,false,()=>panel.remove(),immediate);
  if(focus&&anchor.isConnected)anchor.focus({preventScroll:true});
}
function moveChoice(index){
  const {anchor,panel}=openChoice,rows=panel.children;
  index=(index+rows.length)%rows.length;
  rows[openChoice.index]?.classList.remove('cursor');
  openChoice.index=index;
  const el=rows[index];el.classList.add('cursor');
  anchor.setAttribute('aria-activedescendant',el.id);
  const y=el.offsetTop;
  if(y<panel.scrollTop)panel.scrollTop=y-6;
  else if(y+el.offsetHeight>panel.scrollTop+panel.clientHeight)panel.scrollTop=y+el.offsetHeight-panel.clientHeight+6;
}
function placeChoice(){
  if(!openChoice)return;
  const {anchor,panel}=openChoice;
  if(!anchor.isConnected||!anchor.getClientRects().length)return closeChoice(false,true);
  const r=anchor.getBoundingClientRect(),inDialog=anchor.closest('dialog');
  openChoice.anchorY=r.top;
  const footer=document.querySelector('#player');
  const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
  const bottom=footer&&!anchor.closest('#rail,dialog')?Math.min(innerHeight,footer.getBoundingClientRect().top-4):innerHeight;
  const below=bottom-r.bottom-15,above=r.top-15;
  const upward=below<Math.min(285,panel.scrollHeight)&&above>below;
  panel.style.maxHeight=clamp(upward?above:below,80,354)+'px';
  panel.style.minWidth=Math.min(innerWidth-24,Math.max(r.width,170))+'px';
  const fromLeft=anchor.closest('#rail')||r.x<innerWidth/3;
  const x=clamp(fromLeft?r.x:r.right-panel.offsetWidth,10,innerWidth-10-panel.offsetWidth);
  const y=clamp(upward?r.top-panel.offsetHeight-7:r.bottom+7,8,innerHeight-panel.offsetHeight-8);
  const local=inDialog&&!panel.showPopover?inDialog.getBoundingClientRect():null;
  panel.style.left=(x-(local?.left||0))+'px';
  panel.style.top=(y-(local?.top||0))+'px';
  panel.dataset.side=upward?'above':'below';
  const origin=clamp(r.left+r.width/2-x,16,panel.offsetWidth-16);
  panel.style.transformOrigin=origin+'px '+(upward?'bottom':'top');
  anchor.dataset.opens=panel.dataset.side;
}
function commitChoice(index){
  const {anchor,panel}=openChoice;
  const option=panel.children[index];
  if(!option)return;
  const value=option.dataset.value;
  closeChoice(true);
  if(anchor.value!==value&&reflectChoice(anchor,value))anchor.dispatchEvent(new Event('change',{bubbles:true}));
}
let choiceNumber=0;
function showChoice(anchor){
  if(openChoice?.anchor===anchor)return closeChoice(true);
  closeChoice(false,true);
  const panel=document.createElement('div'),id='choices-'+ ++choiceNumber;
  panel.className='glassOptions';panel.id=id;panel.setAttribute('role','listbox');
  panel.setAttribute('aria-label',anchor.getAttribute('aria-label'));
  const entries=JSON.parse(anchor.dataset.choices);
  const platforms=anchor.matches('[data-browse-source],[data-pref=priority]');
  panel.innerHTML=entries.map(([key,text],i)=>'<div class="choiceOption" style="--glass-i:'+i+'" id="'+id+'-'+i+'" role="option" aria-selected="'+
    (key===anchor.value)+'" data-value="'+esc(key)+'">'+(platforms?providerMark(key):'')+'<span>'+esc(text)+'</span>'+icon('check',16)+'</div>').join('');
  const parent=anchor.closest('dialog')||document.body;
  if(parent!==document.body&&panel.showPopover)panel.popover='manual';
  panel.hidden=true;
  parent.append(panel);
  anchor.setAttribute('aria-controls',id);anchor.setAttribute('aria-expanded','true');
  const watch=new MutationObserver(()=>{
    if(!anchor.isConnected||anchor.closest('dialog:not([open]),[hidden],[inert]'))closeChoice(false,true);
  });
  watch.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open','hidden','inert']});
  openChoice={anchor,panel,watch,index:-1};
  anchor.focus({preventScroll:true});
  setSurface(panel,true);
  if(panel.popover==='manual')panel.showPopover();
  placeChoice();
  moveChoice(Math.max(0,entries.findIndex(([key])=>key===anchor.value)));
  connectSurface(anchor,panel,'stretch');
  panel.addEventListener('mousedown',e=>e.preventDefault());
  panel.addEventListener('click',e=>{
    const row=e.target.closest('[role=option]');
    if(row&&openChoice?.panel===panel){e.stopPropagation();commitChoice([...panel.children].indexOf(row))}
  });
}
document.addEventListener('pointerdown',e=>{
  if(openChoice&&!openChoice.panel.contains(e.target)&&!openChoice.anchor.contains(e.target))closeChoice();
},true);
document.addEventListener('click',e=>{
  const anchor=e.target.closest('.glassChoice');
  if(anchor)showChoice(anchor);
});
document.addEventListener('keydown',e=>{
  const anchor=e.target.closest?.('.glassChoice');
  if(!anchor||e.ctrlKey||e.metaKey||e.isComposing)return;
  if(!openChoice){
    if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
    showChoice(anchor);
  }
  if(openChoice?.anchor!==anchor)return;
  const {index,panel}=openChoice;
  if(e.key==='Tab'){closeChoice(false,true);return}
  e.stopPropagation();
  if(['ArrowDown','ArrowUp','ArrowLeft','ArrowRight','Home','End','Escape','Enter',' '].includes(e.key))e.preventDefault();
  if(e.key==='Escape')closeChoice(true);
  else if(e.key==='Enter'||e.key===' ')commitChoice(index);
  else if(e.key==='Home')moveChoice(0);
  else if(e.key==='End')moveChoice(panel.children.length-1);
  else if(e.key.startsWith('Arrow'))moveChoice(index+(['ArrowUp','ArrowLeft'].includes(e.key)?-1:1));
  else if(e.key.length===1){
    const rows=[...panel.children];
    const match=rows.findIndex(b=>b.textContent.trim().toLowerCase().startsWith(e.key.toLowerCase()));
    if(match>=0)moveChoice(match);
  }
},true);
document.addEventListener('focusin',e=>{
  if(openChoice&&!openChoice.panel.contains(e.target)&&e.target!==openChoice.anchor)closeChoice();
},true);
window.addEventListener('resize',placeChoice);
window.addEventListener('blur',()=>closeChoice());
document.addEventListener('scroll',e=>{
  if(openChoice&&e.target!==openChoice.panel&&e.target.contains?.(openChoice.anchor)){
    // Scrolling a focused control into view can queue a scroll event before
    // the click and dispatch it afterwards. Only a moved anchor is stale.
    if(Math.abs(openChoice.anchor.getBoundingClientRect().top-openChoice.anchorY)>1)closeChoice(false,true);
  }
},true);
