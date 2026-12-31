import './quiet.cjs';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import {mkdtemp,writeFile,mkdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildServer} from '../server.mjs';

const engine=process.env.ENGINE||'chromium';
const pw=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const folder=await mkdtemp(join(tmpdir(),'music-signed-')),password=randomUUID();
const sample={id:'s-demo',source:'qq',remoteId:'example',title:'潮汐来信',artist:'北岸',duration:120,extra:{},public:false};
await writeFile(join(folder,'library.json'),JSON.stringify({tracks:{'s-demo':sample},likes:[],lists:[]}));
const server=buildServer({folder,username:'demo',password,ownerSocket:'',upstream:'http://127.0.0.1:1/music',ownerUpstream:'http://127.0.0.1:2/music'});
server.listen(0,'127.0.0.1');await once(server,'listening');
const origin='http://127.0.0.1:'+server.address().port;
const output=process.env.UI_SHOTS,errors=[],issues=[];
const check=(ok,label)=>{if(!ok)issues.push(label)};
if(output)await mkdir(output,{recursive:true});
const browser=await pw[engine].launch({headless:true,...engine==='chromium'&&process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{}});
const records=Array.from({length:13},(_,i)=>{
  const variants=['qq','netease','kugou','kuwo','soda','bilibili','migu','joox','apple','spotify'].slice(0,i===2?3:10)
    .map(source=>({...sample,id:'s-'+source+'-'+i,source,title:'海风练习曲 '+(i+1),cover:'/art/radio.webp'}));
  return {...variants[0],variants};
});
const auth=await pw.request.newContext();
const signed=await auth.post(origin+'/api/login',{headers:{origin,'x-donson':'1'},data:{username:'demo',password}});
assert(signed.ok());
const storageState=await auth.storageState();await auth.dispose();
async function waitForOptics(page){
  await page.waitForFunction(()=>window.testNative||!window.WebGL2RenderingContext||!window.OffscreenCanvas||
    window.dmGlass&&window.dmGlass.status!=='waiting',null,{timeout:22000});
}
async function open(theme,reduce){
  const page=await browser.newPage({storageState,viewport:{width:1440,height:900},colorScheme:theme,reducedMotion:reduce?'reduce':'no-preference'});
  page.setDefaultTimeout(18000);
  await page.addInitScript(()=>addEventListener('dm:lens-unavailable',()=>{window.testNative=true}));
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error'&&/content security policy/i.test(m.text()))errors.push('blocked by CSP')});
  await page.route('**/*',r=>{
    const u=new URL(r.request().url()),p=u.pathname;
    if(![origin,'null'].includes(u.origin)||p.startsWith('/api/audio/')){errors.push('unexpected request');return r.abort()}
    if(p==='/api/explore')return r.fulfill({json:{items:[],tracks:u.searchParams.get('op')==='search'?records:[],warnings:[]}});
    if(p==='/api/platform')return r.fulfill({json:{checked:true,platforms:{qq:{bound:true,playback:'available',probeKbps:320}}}});
    if(p.startsWith('/api/quality/'))return r.fulfill({json:{source:'qq',state:'ready',tiers:['standard','high','lossless']}});
    return r.continue();
  });
  await page.goto(origin,{waitUntil:'commit'});await page.locator('#browseHome').waitFor();
  return page;
}
const photo=async(page,name)=>{if(output)await page.screenshot({path:join(output,engine+'-signed-'+name+'.png')})};
async function layout(){
  const page=await open('dark',true),click=sel=>page.locator(sel).first().click();
  const height=async(selector,h)=>{
    const sizes=await page.locator(selector).evaluateAll(els=>els.filter(b=>b.offsetWidth).map(b=>[b.offsetWidth,b.offsetHeight]));
    check(sizes.length&&sizes.every(([w,y])=>w>=h&&y===h),selector+' '+JSON.stringify(sizes));
  };
  const group=sel=>page.locator(sel+' button[aria-checked=true]').evaluate(b=>{
    const s=getComputedStyle(b);return [s.backgroundImage,s.boxShadow,s.color,b.offsetHeight];
  });
  await height('#now>.ic,#player .volumeBox .ic,#controls button,#tools>.ic',40);
  check(await page.locator('#rail').evaluate(el=>{
    const s=getComputedStyle(el);return /blur\(/.test(s.backdropFilter||s.webkitBackdropFilter)&&
      !el.querySelector('canvas')&&s.backgroundImage.includes('gradient');
  }),'the sidebar uses the frosted chrome without a second renderer');
  await click('#account [data-do=preferences]');
  await height('.prefHead .qualityJump',48);
  const tabs=await group('.prefTabs');
  await click('[data-do="tab:accounts"]');await page.locator('[data-do="unlink:qq"]').waitFor();
  await height('.serviceButtons button',40);await photo(page,'accounts');
  await page.setViewportSize({width:320,height:568});
  await photo(page,'compact');
  check(await page.locator('.accounts').evaluate(el=>[...el.querySelectorAll('.platformLine')].every(row=>
    row.scrollWidth<=row.clientWidth+1&&[...row.querySelectorAll('button')].every(b=>b.offsetWidth>=40&&b.offsetHeight===40))),
    'compact account actions must fit their row');
  await page.setViewportSize({width:1440,height:900});
  const query=page.locator('#query');
  await query.focus();await page.locator('#browsePicker').waitFor();
  const picker=await group('#browsePicker');
  await query.fill('海风');await query.press('Enter');
  await page.locator('.sourceChip').first().waitFor();
  const results=await group('.browseTabs');
  check([tabs,results].every(s=>JSON.stringify(s)===JSON.stringify(picker)),'segment selection changed skin between search, results and preferences');
  await click('main .track [data-do^="more:"]');
  await height('#playerMenu .option',40);check(!await page.locator('dialog').isVisible(),'track menu is anchored');await photo(page,'quick');
  await page.keyboard.press('Escape');
  for(const [width,h,index] of [[568,320,2],[320,568,4],[844,390,4],[1024,600,4],[1440,900,4]]){
    await page.setViewportSize({width,height:h});
    const chip=page.locator('.sourceChip').nth(index);
    await chip.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
    await chip.click();const el=page.locator('#sourcePicker');await el.waitFor();
    const bounds=await el.evaluate(p=>{
      const b=p.getBoundingClientRect(),dock=document.querySelector('#player').getBoundingClientRect();
      return [b.top,b.height,b.bottom-dock.top,p.scrollHeight];
    });
    await height('#sourcePicker .pickerHead .ic',40);
    console.log(engine,'source menu',width,h,bounds);
    check(bounds[0]>=0&&bounds[1]>=44&&bounds[2]<=0,width+' picker overlaps dock or loses all usable room');
    const initial=await el.evaluate(panel=>{
      const visible=node=>{
        const r=node?.getBoundingClientRect(),box=panel.getBoundingClientRect();
        return !!r&&r.top>=box.top-1&&r.bottom<=box.bottom+1;
      };
      return [panel.scrollTop,visible(panel.querySelector('[data-do=dismissSources]')),
        visible(panel.querySelector('.sourceOption[aria-pressed=true]')||panel.querySelector('.sourceOption'))];
    });
    check(initial[0]===0&&initial[1]&&initial[2],width+' new picker opens on its title and current source '+initial);
    await photo(page,'sources-'+width);
    const last=el.locator('.sourceOption').last();
    const reachable=await last.evaluate(b=>{
      b.scrollIntoView({block:'nearest',behavior:'instant'});
      const r=b.getBoundingClientRect();
      return b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
    });
    check(reachable,width+' last rendition cannot be selected');
    await page.keyboard.press('Escape');await el.waitFor({state:'hidden'});
  }
  for(const width of [1440,971,760,679,390,320]){
    await page.setViewportSize({width,height:820});
    const spacing=await page.evaluate(()=>{
      const box=sel=>document.querySelector(sel).getBoundingClientRect();
      const row=document.querySelector('.track:has(.sourceChip)');
      return {gap:box('#tools .qualityBadge').left-box('#controls').right,
        title:box('#now .open .meta').width,
        heights:[...new Set([...row.querySelectorAll(':scope > button:not(.rowPlay)')].filter(e=>e.offsetWidth).map(e=>e.offsetHeight))]};
    });
    check(spacing.gap>=7.5&&spacing.heights.length===1&&spacing.title>=32,width+' toolbar spacing '+JSON.stringify(spacing));
    await page.locator('#tools [data-do=queue]').click();await page.locator('#queue .queueCap').waitFor();
    await height('#queue .queueCap>.ic,#queue .queueModes button',40);
    await page.keyboard.press('Escape');await page.locator('#queue').waitFor({state:'hidden'});
  }
  await page.close();
}
async function focusClearance(){
  const page=await open('dark',false);
  await page.setViewportSize({width:568,height:320});
  async function step(key){
    await page.keyboard.press(key);
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const box=await page.evaluate(()=>{
      const el=document.activeElement;
      if(!el.closest('main'))return null;
      const node=el.closest('dm-widget,.liquidRange,.switchGlass')||el;
      const r=node.getBoundingClientRect(),header=document.querySelector('header'),dock=document.querySelector('#player');
      const bar=el.closest('.browseRows')&&document.querySelector('.browseBatch.selecting');
      return {label:el.getAttribute('aria-label')||el.className,top:r.top-(bar||header).getBoundingClientRect().bottom,
        bottom:dock.getBoundingClientRect().top-r.bottom};
    });
    if(!box)return false;
    assert(box.top>=-1&&box.bottom>=-1,`${key} focused control behind a fixed bar: ${JSON.stringify(box)}`);
    return true;
  }
  await page.locator('#account [data-do=preferences]').click();
  const tab=page.locator('[data-do="tab:appearance"]');
  await tab.hover();await waitForOptics(page);await tab.click();await tab.focus();
  for(let i=0;i<7;i++)assert(await step('Tab'));
  const query=page.locator('#query');
  await query.fill('海风');await query.press('Enter');
  const first=page.locator('.sourceChip').first();
  await first.waitFor();await first.focus();
  for(const key of ['Tab','Shift+Tab'])for(let i=0;i<12;i++)assert(await step(key));
  assert(await first.evaluate(e=>document.activeElement===e));
  await page.locator('[data-do="browse:select"]').click();
  const checkboxes=page.locator('[data-track-select]');
  for(const [width,height] of [[568,320],[320,568],[390,844]]){
    await page.setViewportSize({width,height});
    await checkboxes.first().focus();
    for(const key of ['Tab','Shift+Tab'])for(let i=0;i<12;i++)assert(await step(key));
    assert(await checkboxes.first().evaluate(e=>document.activeElement===e));
  }
  assert.equal(await page.locator('[data-track-select]:checked').count(),0);
  console.log(engine,'settings and search keyboard focus clear of both fixed bars');
  await page.close();
}
async function lateResultsFocus(){
  const page=await open('dark',true);
  await page.setViewportSize({width:390,height:650});
  let finish;
  const pending=new Promise(resolve=>{finish=resolve});
  await page.route('**/api/explore?*',async route=>{
    const second=new URL(route.request().url()).searchParams.get('page')==='2';
    if(second)await pending;
    await route.fulfill({json:{items:[],warnings:[],more:!second,tracks:second?[{...sample,cover:'/art/radio.webp',id:'s-extra',title:'补充结果'}]:records}});
  });
  const query=page.locator('#query');
  await query.fill('海风');await query.press('Enter');
  const more=page.locator('[data-do="browse:more"]');
  await more.waitFor();await more.focus();await page.keyboard.press('Enter');
  await page.locator('[data-do="browse:more"][aria-busy=true]').waitFor();
  await page.keyboard.press('Shift+Tab');
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const focused=await page.evaluate(()=>document.activeElement.closest('.track')?.dataset.track);
  assert(focused);
  await page.locator('#rightPane').evaluate(el=>{el.scrollTop=0});
  await page.waitForFunction(()=>document.querySelector('#rightPane').scrollTop===0);
  finish();
  await page.locator('.track[data-track="s-extra"]').waitFor({state:'attached'});
  assert.equal(await page.evaluate(()=>document.activeElement.closest('.track')?.dataset.track),focused);
  assert.equal(await page.locator('#rightPane').evaluate(el=>el.scrollTop),0,'a late page must not undo a manual scroll');
  console.log(engine,'late page keeps keyboard focus without undoing a manual scroll');
  await page.close();
}

async function fields(){
  const page=await open('dark',false),query=page.locator('#query');
  await query.hover();await query.click();
  await waitForOptics(page);
  const ready=await page.evaluate(()=>window.dmGlass?.status==='ready'&&!window.testNative);
  await query.fill('海风与蓝色公路');
  if(ready)await page.locator('#search[data-glass-mounted] dm-skin>[data-glass-drop]').waitFor({state:'attached',timeout:3000});
  await page.waitForTimeout(460);await photo(page,'find');
  const clear=page.locator('#clearSearch');
  assert(await clear.evaluate(b=>{
    const r=b.getBoundingClientRect(),field=b.closest('form').getBoundingClientRect();
    return Math.abs(r.y+r.height/2-field.y-field.height/2)<1;
  }),'search clear glyph is centred on its droplet');
  await clear.click();assert.equal(await query.inputValue(),'');assert(await query.evaluate(b=>b===document.activeElement));
  await query.press('Escape');
  const create=page.locator('#rail [data-do=create]').first();await create.click();
  const form=page.locator('#newList'),name=form.locator('[name=name]');
  await name.hover();await name.fill('云端的风');
  if(ready)await page.locator('#newList .fieldGlass[data-glass-mounted] dm-skin>[data-glass-drop]').waitFor({state:'attached',timeout:3000});
  await page.waitForTimeout(450);await photo(page,'name');
  if(ready){
    await form.locator('.primary').hover();
    const submit=form.locator('.primary[data-glass-mounted]');
    await submit.waitFor({timeout:3000});
    assert(await submit.evaluate(b=>getComputedStyle(b).backgroundImage!=='none'),
      'a primary button keeps its backing while the glass fades in');
  }
  await form.locator('.fieldClear').click();assert.equal(await name.inputValue(),'');
  await page.keyboard.press('Escape');await form.waitFor({state:'hidden'});
  await page.locator('#nav [data-view=library]').click();
  const actions=page.locator('.subactions');
  assert.equal(await actions.getAttribute('role'),'toolbar');
  assert.equal(await actions.locator('button[tabindex="0"]').count(),1);
  assert.equal(await actions.locator('button').evaluateAll(els=>els.filter(b=>!b.getAttribute('aria-label')||b.innerText.trim()).length),0);
  await actions.locator('[tabindex="0"]').focus();await page.keyboard.press('End');
  assert(await actions.locator('[data-do=findSongs]').evaluate(b=>b===document.activeElement));
  if(ready){
    await page.locator('main [data-do="more:s-demo"]').click();
    await page.locator('#playerMenu [data-do="remove:s-demo"]').click();
    const remove=page.locator('.removalActions .destructive');
    await remove.hover();await page.waitForTimeout(320);
    assert(await contrast(remove)>=4.5,'the warning label stays readable on hover');
    await page.keyboard.press('Escape');
  }
  await page.close();
}
async function removeLocal(){
  const page=await open('dark',false),click=sel=>page.locator(sel).first().click();
  // This removal fixture supplies metadata only. No private audio file exists.
  await page.addInitScript(()=>localStorage.setItem('dm.owner.preferences',JSON.stringify({preload:false})));
  let removes=0,decline=true;
  const waiting=Promise.withResolvers(),done=Promise.withResolvers();
  await page.route('**/api/library',async route=>{
    const result=await route.fetch(),library=await result.json();
    library.tracks=[{...sample,id:'file-example',source:'local',saved:true,cover:'/art/morning.webp'}];
    await route.fulfill({response:result,json:library});
  });
  await page.route('**/api/track',async route=>{
    assert.equal(route.request().postDataJSON().action,'remove');
    assert.equal(route.request().postDataJSON().id,'file-example');
    removes++;
    if(decline)return route.fulfill({status:409,json:{error:'现在无法移除'}});
    waiting.resolve();await done.promise;
    await route.fulfill({json:{ok:true}});
  });
  await page.reload();await page.locator('#browseHome').waitFor();
  await click('#nav [data-view=library]');
  const more=page.locator('main [data-do="more:file-example"]');
  await more.hover();
  await waitForOptics(page);
  const ready=await page.evaluate(()=>window.dmGlass?.status==='ready'&&!window.testNative);
  const show=async()=>{
    await more.click();await click('[data-do="remove:file-example"]');
    await page.locator('.removalActions').waitFor();
    assert.equal(removes,0);
  };
  await show();
  const thumb=page.locator('dialog [role=slider],dialog input[type=range]').first();
  if(ready){
    await thumb.waitFor({state:'attached',timeout:2800});
    await page.waitForTimeout(550);await photo(page,'slide');
    const track=page.locator('.confirmSlide [data-glass-value]');
    const r=await track.boundingBox();
    await page.mouse.move(r.x+24,r.y+r.height/2);await page.mouse.down();
    await page.mouse.move(r.x+r.width*.52,r.y+r.height/2,{steps:6});await page.mouse.up();
    await page.waitForTimeout(560);
    assert.equal(removes,0,'a partial slide cannot remove a local file');
  }
  await page.keyboard.press('Escape');await page.locator('dialog[open]').waitFor({state:'detached'});
  await show();
  if(ready){
    await page.waitForTimeout(400);
    const r=await page.locator('.confirmSlide [data-glass-value]').boundingBox();
    await page.mouse.move(r.x+24,r.y+r.height/2);await page.mouse.down();
    await page.mouse.move(r.x+r.width-22,r.y+r.height/2,{steps:15});await page.mouse.up();
    await page.getByText('滑动重试',{exact:true}).first().waitFor({state:'attached'});
    assert.equal(removes,1);assert(await page.locator('#modal').isVisible());
    await page.waitForTimeout(720);decline=false;
    await thumb.focus();await page.keyboard.down('Enter');
    try{await page.locator('.removalActions .destructive[aria-busy=true]').waitFor({state:'attached',timeout:4600})}
    finally{await page.keyboard.up('Enter')}
  }else{decline=false;await click('[data-do="confirmRemove:file-example"]')}
  await waiting.promise;
  await page.emulateMedia({reducedMotion:'reduce'});
  const fallback=page.locator('[data-do="confirmRemove:file-example"]');
  await fallback.waitFor();
  assert(await fallback.isDisabled(),'a visual fallback cannot offer an already pending removal');
  await page.keyboard.press('Escape');
  await click('#rail [data-do=create]');const draft=page.locator('#newList [name=name]');
  await draft.fill('保持编辑');
  done.resolve();
  await page.locator('#notice').filter({hasText:'曲目已移除'}).waitFor({state:'attached'});
  assert(await draft.isVisible()&&await draft.inputValue()==='保持编辑','late removal cannot replace a new draft');
  assert.equal(removes,ready?2:1);
  await page.close();console.log(engine,'local copy removal, cancel and deliberate confirmation passed');
}
// Sample the painted, text-free band inside the control. The canvas can
// contain a bright backdrop even when CSS reports a transparent background.
async function contrast(button){
  const ink=await button.evaluate(b=>getComputedStyle(b).color);
  const png=await button.screenshot({scale:'css'});
  return button.page().evaluate(async({bytes,ink})=>{
    const img=new Image();
    const object=URL.createObjectURL(new Blob([Uint8Array.from(atob(bytes),c=>c.charCodeAt(0))],{type:'image/png'}));
    img.src=object;await img.decode();URL.revokeObjectURL(object);
    const canvas=document.createElement('canvas');canvas.width=img.width;canvas.height=img.height;
    const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);
    const lum=([r,g,b])=>[r,g,b].map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
      .reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],.05);
    ctx.fillStyle=ink;ctx.fillRect(0,0,1,1);
    const fg=lum(ctx.getImageData(0,0,1,1).data),samples=[];
    for(const x of [.28,.4,.5,.6,.72])for(const y of [.24,.76]){
      const bg=lum(ctx.getImageData(Math.floor(img.width*x),Math.floor(img.height*y),1,1).data);
      samples.push(Math.max(fg,bg)/Math.min(fg,bg));
    }
    return +samples.sort((a,b)=>a-b)[2].toFixed(2);
  },{bytes:png.toString('base64'),ink});
}
async function optics(theme){
  const page=await open(theme,false);
  const settings=page.locator('#account [data-do=preferences]');
  await settings.click();const button=page.locator('[data-pref=priority]');await button.waitFor();
  await button.hover();
  await waitForOptics(page);
  const ready=await page.evaluate(()=>window.dmGlass?.status==='ready'&&!window.testNative);
  if(ready)await page.locator('[data-pref=priority][data-glass-mounted]').waitFor();
  const ratios=[await contrast(button)];
  await page.mouse.down();await page.waitForTimeout(145);
  ratios.push(await contrast(button));await photo(page,theme+'-press');
  await page.mouse.up();await page.keyboard.press('Escape');
  await page.mouse.move(1,1);await page.waitForTimeout(320);
  ratios.push(await contrast(button));await photo(page,theme+'-released');
  console.log(engine,theme,ready?'mounted':'native','contrast',ratios);
  check(Math.min(...ratios)>=4.5,theme+' unreadable control '+ratios.join('/'));
  if(ready){
    await page.emulateMedia({colorScheme:theme==='light'?'dark':'light'});
    await page.waitForFunction(t=>document.querySelector('[data-pref=priority] dm-skin')?.dataset.glassTone===t,
      theme==='light'?'dark':'light',{timeout:4200});
    await page.waitForTimeout(240);
    check((await contrast(button))>=4.5,'a mounted surface must follow the updated theme');
    await page.evaluate(()=>window.dispatchEvent(new Event('dm:lens-unavailable')));
    await button.hover();await page.waitForTimeout(180);
    check(!await page.locator('[data-glass-target]').count(),theme+' failed effects reattached on hover');
  }
  await page.close();
}
async function cancelDrag(){
  const page=await open('dark',false);
  const query=page.locator('#query'),bar=page.locator('#browsePicker');
  await query.fill('雨林');await bar.waitFor();
  const from=bar.locator('[data-browse-kind=song]'),to=bar.locator('[data-browse-kind=album]');
  const submitted=[];
  page.on('request',r=>{if(new URL(r.url()).searchParams.get('op')==='search')submitted.push('search')});
  await from.hover();await waitForOptics(page);
  await page.waitForTimeout(300);
  for(const vertical of [true,false]){
    const a=await from.boundingBox(),b=await to.boundingBox();
    await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.mouse.down();
    if(vertical)await page.mouse.move(a.x+a.width/2,a.y+130,{steps:8});
    else await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:8});
    await page.mouse.move(b.x+b.width/2,b.y+165,{steps:5});await page.mouse.up();
    await page.waitForTimeout(180);
    assert.deepEqual(submitted,[],'dragging away cannot submit a search');
    assert.equal(await from.getAttribute('aria-checked'),'true');
  }
  await to.click();await page.locator('.browseTabs').waitFor();
  assert.deepEqual(submitted,['search'],'a subsequent deliberate click submits once');
  await page.close();
}
async function action(){
  const page=await open('dark',false);
  await page.locator('#account [data-do=preferences]').click();
  const account=page.locator('[data-do="tab:accounts"]');
  await account.hover();
  await waitForOptics(page);
  const mounted=await page.evaluate(()=>window.dmGlass?.status==='ready'&&!window.testNative);
  if(mounted)await page.locator('.prefTabs>canvas').waitFor({state:'attached',timeout:3000});
  await account.click();
  const probe=page.locator('[data-do=refreshAccounts]');
  await page.locator('[data-do="unlink:qq"]').waitFor();
  if(mounted)await page.locator('[data-do=refreshAccounts][data-state=idle]').waitFor({timeout:4000});
  await probe.scrollIntoViewIfNeeded();await page.waitForTimeout(620);await photo(page,'check-idle');
  let runs=0,release=Promise.withResolvers();
  await page.route('**/api/platform',async r=>{
    assert.equal(r.request().postDataJSON().action,'status');
    runs++;await release.promise;
    await r.fulfill({json:{checked:runs===2,platforms:{qq:{bound:true,playback:'available',probeKbps:320}}}});
  });
  await probe.focus();await page.keyboard.press('Enter');
  await page.locator('[data-do=refreshAccounts][aria-busy=true]').waitFor();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(520);await photo(page,'check-pending');
  if(mounted){
    assert(await probe.locator('[data-glass-spin]').isVisible(),'the async component owns its spinner');
    assert(await probe.evaluate(b=>getComputedStyle(b).opacity==='1'&&getComputedStyle(b,'::before').content==='none'),
      'pending feedback cannot be dimmed or doubled by a second loader');
  }
  assert.equal(runs,1);assert(await probe.evaluate(b=>b===document.activeElement));
  release.resolve();await page.locator('.prefError').waitFor();
  if(mounted)await probe.locator('[role=status]').filter({hasText:'重新检查'}).waitFor({state:'attached'});
  await probe.click();
  if(mounted){
    await page.locator('[data-do=refreshAccounts][data-state=success]').waitFor();
    assert.match(await probe.locator('[role=status]').textContent(),/检查完成/);
    assert.equal(await probe.locator('[data-glass-draw]').count(),1);
    await page.waitForTimeout(620);
    assert.deepEqual(await probe.evaluate(b=>[getComputedStyle(b).opacity,b.offsetHeight]),['1',40]);
  }else await probe.locator('svg').waitFor();
  assert.equal(runs,2);assert(!await page.locator('.prefError').count());
  await photo(page,'check-success');
  await page.locator('[data-do="tab:profile"]').click();
  assert.equal(await probe.count(),0);
  console.log(engine,'platform probe',mounted?'GlassActionButton':'native','failure, retry, success and cleanup passed');
  await page.close();
}
async function sessionActions(){
  const page=await open('dark',false);
  const press=sel=>page.locator(sel).first().click();
  const settings='[data-do="tab:accounts"]',button=page.locator('[data-do=refreshAccounts]');
  await press('#account [data-do=preferences]');await page.locator(settings).hover();
  await waitForOptics(page);
  await press(settings);await page.locator('[data-do="unlink:qq"]').waitFor();
  const gate=Promise.withResolvers(),start=Promise.withResolvers(),calls=[];
  await page.route('**/api/platform',async r=>{
    const op=r.request().postDataJSON().action;
    calls.push(op);if(op==='status'){start.resolve();await gate.promise}
    await r.fulfill({json:{checked:op==='status',platforms:{qq:{bound:true,playback:'available',probeKbps:777}}}});
  });
  try{
    await button.focus();await page.keyboard.press('Enter');
    await start.promise;
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.locator('[data-do=refreshAccounts]:not([data-glass-host])').waitFor();
    assert(await button.evaluate(b=>b===document.activeElement),'the focused action stays focused on renderer fallback');
    assert(await button.isDisabled());
    await press('[data-do="tab:appearance"]');await press(settings);
    await page.waitForTimeout(230);
    assert(await button.isDisabled(),'a pending check survives navigating to another tab and back');
    assert.deepEqual(calls,['status']);
  }finally{gate.resolve()}
  await page.locator('.platformLine small').filter({hasText:'777'}).waitFor();
  assert(await button.isEnabled());
  await page.close();
}
async function contrastMode(){
  if(engine!=='chromium')return;
  const page=await open('dark',true);
  await page.emulateMedia({forcedColors:'active',reducedMotion:'reduce'});
  await page.locator('#account [data-do=preferences]').click();
  const current=page.locator('.prefTabs [aria-checked=true]');
  const outline=b=>b.evaluate(el=>getComputedStyle(el).outlineStyle!=='none'&&parseFloat(getComputedStyle(el).outlineWidth)>=2);
  assert(await outline(current),'high-contrast tabs must indicate the current section');
  await page.locator('[data-pref=priority]').click();await page.keyboard.press('ArrowDown');
  assert(await outline(page.locator('.choiceOption.cursor')),'high-contrast listbox cursor');
  await photo(page,'high-contrast');await page.keyboard.press('Escape');
  await page.locator('[data-pref=quality]').click();
  assert(await page.locator('.levelStops i').first().evaluate(el=>getComputedStyle(el).forcedColorAdjust==='none'||
    parseFloat(getComputedStyle(el).borderWidth)>=1),'the manual stops remain visible in forced colors');
  await page.close();
}
async function settingsControls(){
  const page=await open('dark',false);
  const press=sel=>page.locator(sel).first().click();
  await press('#account [data-do=preferences]');
  await page.locator('[data-do="tab:appearance"]').hover();
  await waitForOptics(page);
  const ready=await page.evaluate(()=>window.dmGlass?.status==='ready'&&!window.testNative);
  const warm=page.getByRole('switch',{name:'智能预加载',exact:true});
  if(ready)await page.locator('dm-widget[data-setting=preload] [role=switch]').waitFor({timeout:3200});
  assert(await warm.isChecked());
  assert(await warm.evaluate(b=>document.getElementById(b.getAttribute('aria-describedby'))?.textContent.includes('下一首')));
  await warm.press('Space');assert(!await warm.isChecked());
  await warm.press('Space');assert(await warm.isChecked());
  await press('[data-do="tab:appearance"]');
  if(ready){
    await page.locator('dm-widget[data-setting=font] canvas').first().waitFor({state:'attached',timeout:3200});
    assert.equal(await page.locator('.prefBox .levelWidget').count(),3,'all appearance ranges use one slider treatment');
  }
  const font=page.getByRole('slider',{name:'歌词大小'}),toggle=page.getByRole('switch',{name:'彩色平台图标'});
  assert.equal(await toggle.count(),1);assert.equal(await font.count(),1);
  await page.waitForTimeout(400);await photo(page,'adjust');
  const selected=page.locator('.prefTabs [aria-checked=true]');
  const ratio=await contrast(selected);
  console.log('tab contrast during travel',ratio);
  assert(ratio>=4.5);
  if(ready){
    const sample=await selected.evaluate(el=>{
      const ink=getComputedStyle(el.querySelector('[data-glass-highlight]')).backgroundColor;
      return [ink,getComputedStyle(el).color];
    });
    assert.match(sample[0],/^rgb\(/,'the moving lens takes its opaque color from the highlight');
  }
  await font.press('ArrowRight');await page.locator('[data-value=font]').filter({hasText:'105%'}).waitFor();
  const offset=page.getByRole('slider',{name:'歌词提前量'});
  await offset.press('ArrowLeft');await page.locator('[data-value=offset]').filter({hasText:'-0.1'}).waitFor();
  if(ready){
    const row=page.locator('dm-widget[data-setting=font]'),area=await row.boundingBox();
    await page.mouse.click(area.x+area.width*.82,area.y+area.height/2);
    await page.waitForFunction(()=>parseInt(document.querySelector('[data-value=font]').textContent)>115);
    await font.press('Home');
    for(let i=0;i<5;i++)await font.press('ArrowRight');
    await page.locator('[data-value=font]').filter({hasText:'105%'}).waitFor();
  }
  await toggle.press('ArrowRight');
  assert.equal(await page.locator('audio').getAttribute('src'),null,'an arrow on a switch must not skip to a different song');
  await toggle.press('Space');assert(await toggle.isChecked());
  if(ready){
    const b=await toggle.boundingBox();
    assert.match(await toggle.evaluate(el=>getComputedStyle(el).touchAction),/pan-y/);
    await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();
    await page.mouse.move(b.x+b.width/2,b.y+105,{steps:9});await page.mouse.up();
    await page.waitForTimeout(130);
    assert(await toggle.isChecked(),'a vertical swipe starting on the switch must not change it');
  }
  await page.locator('.iconPref').getByText('彩色平台图标',{exact:true}).click();
  assert(!await toggle.isChecked(),'clicking the visible switch caption toggles once');
  await toggle.press('Space');assert(await toggle.isChecked());
  if(ready)assert.equal(await page.locator('dm-widget[data-setting=colorMarks] canvas').count(),1);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.locator('dm-widget').first().waitFor({state:'detached'});
  assert(await toggle.isChecked()&&await toggle.evaluate(b=>b===document.activeElement));
  assert.equal(await page.locator('[data-pref=font]').inputValue(),'105');
  await page.emulateMedia({reducedMotion:'no-preference'});
  if(ready)await page.locator('dm-widget[data-setting=font] canvas').waitFor({state:'attached',timeout:2900});
  const motion=page.getByRole('slider',{name:'动态光影'});
  if(ready){
    await motion.press('End');await page.waitForTimeout(380);
    const track=page.locator('dm-widget[data-setting=motion]');
    await track.scrollIntoViewIfNeeded();const b=await track.boundingBox();
    const y=b.y+b.height/2;
    await page.mouse.move(b.x+b.width-15,y);await page.mouse.down();
    await page.mouse.move(b.x-15,y,{steps:15});await page.waitForTimeout(140);
    await page.mouse.move(b.x+b.width*.65,y,{steps:16});await page.mouse.up();
    await page.waitForTimeout(160);
    assert(+await motion.inputValue()>=55,'crossing zero mid-drag must not detach the active thumb');
    await page.mouse.move(b.x+b.width*.65,y);await page.mouse.down();
    await page.mouse.move(b.x-12,y,{steps:14});
    await page.locator('[data-value=motion]').filter({hasText:/^0%$/}).waitFor();
    await page.emulateMedia({reducedMotion:'reduce'});
    await track.waitFor({state:'detached'});await page.mouse.up();
    const applied=await page.evaluate(()=>Number(document.body.style.getPropertyValue('--glow'))*100);
    assert.equal(+await motion.inputValue(),Math.round(applied),'an interrupted motion preview must match the applied value');
    assert.equal(await page.locator('[data-value=motion]').innerText(),Math.round(applied)+'%');
    await page.locator('#query').focus();
    await page.emulateMedia({reducedMotion:'no-preference'});await track.waitFor({state:'attached'});
  }
  await motion.press('Home');await page.locator('dm-widget').first().waitFor({state:'detached'});
  assert.equal(await motion.inputValue(),'0');
  assert(await motion.evaluate(el=>el===document.activeElement),'turning off motion cannot discard keyboard focus');
  await motion.press('End');
  assert.equal(await motion.inputValue(),'100');
  if(ready)await page.locator('dm-widget[data-setting=font] canvas').waitFor({state:'attached',timeout:2900});
  await page.locator('#query').fill('海风');await page.locator('#query').press('Enter');
  await page.waitForSelector('.browseRows .track');
  const filter=page.locator('[data-discovery-filter=short]');
  for(const checked of [true,false]){
    await press('.browseFilter');await filter.waitFor();
    assert.equal(await filter.count(),1);
    const menu=await filter.evaluate(el=>el.getAttribute('role')==='menuitemcheckbox');
    if(ready)assert(menu,'registry dropdown uses checkable menu entries');
    assert.equal(await filter.isChecked(),checked);
    if(checked)await photo(page,'filters');
    if(menu){
      await page.keyboard.press('End');await page.keyboard.press('Space');
    }else await filter.press('Space');
    await filter.waitFor({state:'hidden'});await page.waitForSelector('.browseRows .track');
    await page.waitForFunction(()=>document.activeElement?.matches('.browseFilter'));
  }
  await press('.browseFilter');await filter.waitFor();assert(await filter.isChecked());
  await page.keyboard.press('Escape');await filter.waitFor({state:'hidden'});
  assert.equal(await page.locator('audio').getAttribute('src'),null,'filter navigation never starts playback');
  await page.locator('[data-do="browse:select"]').click();
  assert(!await page.locator('.browseFilter').count());
  await page.locator('[data-do="browse:select"]').click();
  assert(await page.locator('.browseFilter').isEnabled());
  await page.close();console.log(engine,'settings controls',ready?'registry widgets':'native');
}
async function coldPopup(){
  if(engine!=='chromium')return;
  const page=await open('dark',false);
  await page.locator('#account [data-do=preferences]').click();
  const priority=page.locator('[data-pref=priority]');
  await priority.hover();await waitForOptics(page);
  if(!await page.evaluate(()=>window.dmGlass?.status==='ready'&&!window.testNative)){
    await page.close();return;
  }
  await page.locator('[data-pref=priority][data-glass-mounted]').waitFor();
  // Hold only the driver's completion signal for new programs. Keep real
  // compilation and rendering, and detect calls that would synchronously wait.
  await page.evaluate(()=>{
    const gl=WebGL2RenderingContext.prototype,link=gl.linkProgram,read=gl.getProgramParameter;
    const source=gl.shaderSource,attach=gl.attachShader,frames=new WeakSet(),menus=new WeakSet();
    const pending=new WeakSet(),state=window.coldLinks={menus:0,queries:0,blocked:0,hold:true};
    gl.shaderSource=function(shader,code){
      if(code.includes('#define FRAME\n'))frames.add(shader);
      return source.call(this,shader,code);
    };
    gl.attachShader=function(p,shader){
      if(frames.has(shader)){menus.add(p);state.menus++}
      return attach.call(this,p,shader);
    };
    gl.linkProgram=function(p){pending.add(p);return link.call(this,p)};
    gl.getProgramParameter=function(p,key){
      if(state.hold&&pending.has(p)){
        if(key===0x91b1){ // COMPLETION_STATUS_KHR
          if(menus.has(p))state.queries++;
          return false;
        }
        if(key===this.LINK_STATUS)state.blocked++;
      }
      return read.call(this,p,key);
    };
  });
  const menu=page.getByRole('listbox',{name:'优先音源'});
  await priority.click();await menu.waitFor();
  await page.keyboard.press('Escape');await menu.waitFor({state:'detached'});
  await page.waitForTimeout(600);
  assert.equal(await page.evaluate(()=>window.coldLinks.menus),0,'a dismissed popup should not queue a cold menu shader');
  await priority.click();await menu.waitFor();
  await page.waitForFunction(()=>window.coldLinks.menus>0);
  await page.waitForTimeout(560);
  const result=await menu.evaluate(el=>{
    const frame=el.parentElement,box=el.getBoundingClientRect();
    return {...window.coldLinks,opaque:getComputedStyle(frame).backgroundColor,
      legible:+getComputedStyle(el).opacity>.95,interactive:el.contains(document.elementFromPoint(box.left+box.width/2,box.top+30))};
  });
  assert.equal(result.blocked,0,'a menu cannot wait on a cold GL link on the UI thread');
  assert.match(result.opaque,/^rgb\(/,'an unpainted popup needs a readable solid backing');
  assert(result.legible&&result.interactive);
  await photo(page,'cold-menu');
  await page.getByRole('option',{name:'QQ 音乐',exact:true}).click();
  await menu.waitFor({state:'detached'});
  assert.equal(await priority.getAttribute('value'),'qq');
  await page.waitForTimeout(450);
  const abandoned=await page.evaluate(()=>window.coldLinks.queries);
  assert(abandoned>0,'the driver probe must observe an unfinished menu shader');
  await page.waitForTimeout(650);
  assert.equal(await page.evaluate(()=>window.coldLinks.queries),abandoned,
    'closing a cold popup stops polling its driver even if it never finishes');
  await page.evaluate(()=>{window.coldLinks.hold=false});
  await priority.click();await menu.waitFor();
  await page.waitForFunction(()=>{
    const frame=document.querySelector('.glassOptions')?.parentElement;
    return frame?.matches('dm-popup')&&frame.querySelector(':scope > canvas[data-painted]')?.width>1&&
      getComputedStyle(frame).backgroundColor==='rgba(0, 0, 0, 0)';
  },null,{timeout:25000});
  await page.keyboard.press('Escape');await menu.waitFor({state:'detached'});
  assert(await priority.evaluate(el=>el===document.activeElement));
  console.log(engine,'cold menu stays readable and interactive without a blocking link, then draws glass');
  await page.close();
}
async function popovers(){
  const page=await open('dark',false);
  const press=sel=>page.locator(sel).first().click();
  const probe=page.locator('[data-pref=priority]');
  await press('#account [data-do=preferences]');await probe.hover();
  await waitForOptics(page);
  const ready=await page.evaluate(()=>window.dmGlass?.status==='ready'&&!window.testNative);
  const surface=async(selector,kind)=>{
    const el=page.locator(selector);await el.waitFor();
    if(ready)assert.equal(await el.evaluate(p=>p.parentElement.dataset.opening),kind);
    await page.waitForTimeout(510);await photo(page,'popup-'+kind);
    const geo=await el.evaluate(p=>{
      const b=p.getBoundingClientRect(),d=document.querySelector('#player').getBoundingClientRect();
      return [getComputedStyle(p).opacity,b.left,b.right<=innerWidth+1,b.top,b.bottom-d.top,p.scrollHeight,p.clientHeight];
    });
    console.log(engine,kind,geo);
    assert(+geo[0]>.95&&geo[1]>=0&&geo[2]&&geo[3]>=0&&geo[4]<1);
  };
  await probe.click();await surface('.glassOptions','stretch');
  await page.getByRole('option',{name:'QQ 音乐',exact:true}).click();
  await page.locator('.glassOptions').waitFor({state:'detached'});
  assert.equal(await probe.getAttribute('value'),'qq');
  await press('[data-pref=quality]');await surface('#qualityMenu','morph');
  await press('#qualityMenu [data-do=speed]');
  assert.equal(await page.locator('#qualityLevel').getAttribute('aria-label'),'播放倍速');
  await page.keyboard.press('Escape');
  await page.locator('#qualityMenu').waitFor({state:'hidden'});
  await press('#tools .qualityBadge');
  await page.locator('#qualityLevel').waitFor();
  await page.waitForTimeout(400);
  if(ready)assert.equal(await page.locator('#qualityMenu').evaluate(el=>el.parentElement.dataset.opening),'morph','the mini player retains its popover');
  await page.locator('#qualityLevel').press('End');await page.locator('#qualityLevel').press('Enter');
  if(ready)await page.waitForFunction(()=>document.querySelector('#tools .qualityBadge dm-bridge')!==null,null,{timeout:1400});
  await page.keyboard.press('Escape');await page.locator('#qualityMenu').waitFor({state:'hidden'});
  const query=page.locator('#query');await query.fill('海风');await query.press('Enter');
  const chip=page.locator('.sourceChip').first();await chip.click();
  await surface('#sourcePicker','grow');await page.keyboard.press('Escape');
  await page.locator('#sourcePicker').waitFor({state:'hidden'});
  assert(await chip.evaluate(b=>b===document.activeElement));
  assert.equal(await page.locator('dm-popup,dm-bridge').count(),0);
  await page.close();
}
try{
  const run=key=>!process.env.CASES||process.env.CASES.split(',').includes(key);
  if(run('layout'))await layout();
  if(run('focus'))await focusClearance();
  if(run('latefocus'))await lateResultsFocus();
  if(run('optics'))for(const theme of ['dark','light'])await optics(theme);
  if(run('action'))await action();
  if(run('session'))await sessionActions();
  if(run('cancel'))await cancelDrag();
  if(run('forced'))await contrastMode();
  if(run('widgets'))await settingsControls();
  if(run('cold'))await coldPopup();
  if(run('popovers'))await popovers();
  if(run('fields'))await fields();
  if(run('slide'))await removeLocal();
  assert.deepEqual(errors,[]);assert.deepEqual(issues,[]);
  console.log(engine,'signed controls, focus, optical contrast and player access passed');
}finally{await browser.close();server.closeAllConnections();server.close();await rm(folder,{recursive:true,force:true})}
