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
async function open(theme,reduce){
  const page=await browser.newPage({storageState,viewport:{width:1440,height:900},colorScheme:theme,reducedMotion:reduce?'reduce':'no-preference'});
  page.setDefaultTimeout(18000);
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
  await click('#account [data-do=preferences]');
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
  await height('#modal .songQuick button',48);await photo(page,'quick');
  await page.keyboard.press('Escape');
  for(const [width,height,index] of [[568,320,2],[320,568,4],[844,390,4],[1024,600,4],[1440,900,4]]){
    await page.setViewportSize({width,height});
    const chip=page.locator('.sourceChip').nth(index);
    await chip.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
    await chip.click();const el=page.locator('#sourcePicker');await el.waitFor();
    const bounds=await el.evaluate(p=>{
      const b=p.getBoundingClientRect(),dock=document.querySelector('#player').getBoundingClientRect();
      return [b.top,b.height,b.bottom-dock.top,p.scrollHeight];
    });
    console.log(engine,'source menu',width,height,bounds);
    check(bounds[0]>=0&&bounds[1]>=44&&bounds[2]<=0,width+' picker overlaps dock or loses all usable room');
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
  await page.close();
}
async function fields(){
  const page=await open('dark',false),query=page.locator('#query');
  await query.hover();await query.click();
  await page.waitForFunction(()=>window.dmGlass&&window.dmGlass.status!=='waiting'||
    !window.WebGL2RenderingContext||!window.OffscreenCanvas,null,{timeout:22000});
  const ready=await page.evaluate(()=>window.dmGlass?.status==='ready');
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
  await form.locator('.fieldClear').click();assert.equal(await name.inputValue(),'');
  await page.keyboard.press('Escape');await form.waitFor({state:'hidden'});
  await page.locator('#nav [data-view=library]').click();
  const actions=page.locator('.subactions');
  assert.equal(await actions.getAttribute('role'),'toolbar');
  assert.equal(await actions.locator('button[tabindex="0"]').count(),1);
  assert.equal(await actions.locator('button').evaluateAll(els=>els.filter(b=>!b.getAttribute('aria-label')||b.innerText.trim()).length),0);
  await actions.locator('[tabindex="0"]').focus();await page.keyboard.press('End');
  assert(await actions.locator('[data-do=findSongs]').evaluate(b=>b===document.activeElement));
  await page.close();
}
async function removeLocal(){
  const page=await open('dark',false),click=sel=>page.locator(sel).first().click();
  let removes=0,decline=true;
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
    await route.fulfill({json:{ok:true}});
  });
  await page.reload();await page.locator('#browseHome').waitFor();
  await click('#nav [data-view=library]');
  const more=page.locator('main [data-do="more:file-example"]');
  await more.hover();
  await page.waitForFunction(()=>window.dmGlass&&window.dmGlass.status!=='waiting'||
    !window.WebGL2RenderingContext||!window.OffscreenCanvas,null,{timeout:22000});
  const ready=await page.evaluate(()=>window.dmGlass?.status==='ready');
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
    try{await page.waitForFunction(()=>!document.querySelector('dialog[open]'),null,{timeout:4200})}
    finally{await page.keyboard.up('Enter')}
  }else{decline=false;await click('[data-do="confirmRemove:file-example"]')}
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
  await page.waitForFunction(()=>window.dmGlass&&window.dmGlass.status!=='waiting'||
    !window.OffscreenCanvas||!window.WebGL2RenderingContext,null,{timeout:22000});
  const ready=await page.evaluate(()=>window.dmGlass?.status==='ready');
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
    await page.evaluate(()=>window.dispatchEvent(new Event('dm:lens-unavailable')));
    await button.hover();await page.waitForTimeout(180);
    check(!await page.locator('[data-glass-target]').count(),theme+' failed effects reattached on hover');
  }
  await page.close();
}
async function action(){
  const page=await open('dark',false);
  await page.locator('#account [data-do=preferences]').click();
  const account=page.locator('[data-do="tab:accounts"]');
  await account.hover();
  await page.waitForFunction(()=>window.dmGlass&&window.dmGlass.status!=='waiting'||
    !window.OffscreenCanvas||!window.WebGL2RenderingContext,null,{timeout:22000});
  const mounted=await page.evaluate(()=>window.dmGlass?.status==='ready');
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
async function popovers(){
  const page=await open('dark',false);
  const press=sel=>page.locator(sel).first().click();
  const probe=page.locator('[data-pref=priority]');
  await press('#account [data-do=preferences]');await probe.hover();
  await page.waitForFunction(()=>window.dmGlass&&window.dmGlass.status!=='waiting'||
    !window.WebGL2RenderingContext||!window.OffscreenCanvas,null,{timeout:22000});
  const ready=await page.evaluate(()=>window.dmGlass?.status==='ready');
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
  if(run('optics'))for(const theme of ['dark','light'])await optics(theme);
  if(run('action'))await action();
  if(run('popovers'))await popovers();
  if(run('fields'))await fields();
  if(run('slide'))await removeLocal();
  assert.deepEqual(errors,[]);assert.deepEqual(issues,[]);
  console.log(engine,'signed controls, focus, optical contrast and player access passed');
}finally{await browser.close();server.closeAllConnections();server.close();await rm(folder,{recursive:true,force:true})}
