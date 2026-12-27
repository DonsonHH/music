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
  await page.route('**/*',r=>{
    const u=new URL(r.request().url()),p=u.pathname;
    if(![origin,'null'].includes(u.origin)||p.startsWith('/api/audio/')){errors.push('unexpected request');return r.abort()}
    if(p==='/api/explore')return r.fulfill({json:{items:[],tracks:u.searchParams.get('op')==='search'?records:[],warnings:[]}});
    if(p==='/api/platform')return r.fulfill({json:{checked:true,platforms:{qq:{bound:true,playback:'available',probeKbps:320}}}});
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
try{
  if(process.env.CASES!=='optics')await layout();
  if(process.env.CASES!=='layout')for(const theme of ['dark','light'])await optics(theme);
  assert.deepEqual(errors,[]);assert.deepEqual(issues,[]);
  console.log(engine,'signed controls, focus, optical contrast and player access passed');
}finally{await browser.close();server.closeAllConnections();server.close();await rm(folder,{recursive:true,force:true})}
