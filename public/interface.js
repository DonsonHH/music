// The same shell is shared by anonymous and private profiles. Keep only
// display preferences in local storage and never persist the search text.
const rail=$('rail'),pane=$('rightPane'),compactRail=matchMedia('(max-width:1079px)');
const themeItems={system:'跟随系统',light:'浅色',dark:'深色'};
const themeIcons={system:'screen',light:'sun',dark:'moon'};
function railTools(){
  return '<div class="railTools">'+glassChoice('切换主题',themeItems,prefs.theme,'data-rail-theme','quickTheme')+
    '<button data-do="foldRail" aria-controls="rail">'+icon('collapseRail',18)+'<span></span></button></div>';
}
function updateRail(){
  const collapsed=!mobileNav.matches&&read(prefName()+'.compact',compactRail.matches)===true;
  document.body.classList.toggle('compactRail',collapsed);
  const fold=rail.querySelector('[data-do=foldRail]');
  if(!fold)return;
  fold.querySelector('span').textContent=collapsed?'展开':'收起';
  fold.setAttribute('aria-expanded',String(!collapsed));
  fold.setAttribute('aria-label',(collapsed?'展开':'收起')+'侧栏');
  fold.title=fold.getAttribute('aria-label');
  for(const b of rail.querySelectorAll('.navrow,.firstList,.quickTheme')){
    const label=b.textContent.trim();
    b.title=label;
    if(!b.classList.contains('quickTheme'))b.setAttribute('aria-label',label);
    if(b.classList.contains('selected'))b.setAttribute('aria-current','page');
  }
}
let foldTimer;
function foldRail(){
  if(mobileNav.matches)return;
  clearTimeout(foldTimer);
  if(canAnimate()){
    document.body.classList.add('railChanging');
    foldTimer=setTimeout(()=>document.body.classList.remove('railChanging'),370);
  }
  save(prefName()+'.compact',!document.body.classList.contains('compactRail'));
  updateRail();
}
compactRail.addEventListener('change',updateRail);
mobileNav.addEventListener('change',updateRail);
const paneSize=new ResizeObserver(()=>{
  const gutter=pane.offsetWidth-pane.clientWidth;
  document.body.style.setProperty('--gutter',gutter+'px');
});
paneSize.observe(pane);

// The horizontal gesture is restricted to the drawer. Vertical list scrolling,
// button taps and the system back gesture at the viewport edge remain native.
let railSwipe;
rail.addEventListener('pointerdown',e=>{
  if(!mobileNav.matches||!e.isPrimary||e.button!==0||!document.body.classList.contains('menu'))return;
  railSwipe={id:e.pointerId,x:e.clientX,y:e.clientY};
});
rail.addEventListener('pointermove',e=>{
  if(railSwipe?.id!==e.pointerId)return;
  const dx=e.clientX-railSwipe.x,dy=Math.abs(e.clientY-railSwipe.y);
  if(!railSwipe.active){
    if(dy>10&&dy>Math.abs(dx)){railSwipe=null;return}
    if(dx>=-12||-dx<dy*1.5)return;
    railSwipe.active=true;rail.setPointerCapture(e.pointerId);rail.classList.add('swiping');
  }
  rail.style.setProperty('--swipe',Math.min(dx,0)+'px');
});
function finishRailSwipe(e){
  if(railSwipe?.id!==e.pointerId)return;
  const close=railSwipe.active&&e.type==='pointerup'&&railSwipe.x-e.clientX>54;
  railSwipe=null;rail.classList.remove('swiping');rail.style.removeProperty('--swipe');
  if(close)setMenu(false);
}
for(const name of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(name,finishRailSwipe,true);

const queryBox=$('query'),clearQuery=$('clearSearch');
function syncSearch(){
  const hasText=!!queryBox.value;
  $('search').classList.toggle('hasQuery',hasText);
  clearQuery.hidden=!hasText;
}
queryBox.addEventListener('input',syncSearch);
clearQuery.addEventListener('mousedown',e=>e.preventDefault());
clearQuery.addEventListener('click',()=>{
  queryBox.value='';syncSearch();queryBox.focus();
});

function syncThemeControls(){
  const quick=rail.querySelector('.quickTheme'),setting=pane.querySelector('[data-pref=theme]');
  if(quick){
    reflectChoice(quick,prefs.theme);
    quick.querySelector('svg').outerHTML=icon(themeIcons[prefs.theme],18);
    quick.title=themeItems[prefs.theme];
  }
  if(setting)reflectChoice(setting,prefs.theme);
}
rail.addEventListener('change',e=>{
  if(!e.target.hasAttribute('data-rail-theme'))return;
  prefs.theme=e.target.value;save(prefName(),prefs);applyAppearance();syncThemeControls();
});
