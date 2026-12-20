import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
import {buildServer} from '../server.mjs';

const pw=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const engine=process.env.ENGINE||'chromium';
const browser=await pw[engine].launch({headless:true,...(engine==='chromium'&&process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{})});
const folder=await mkdtemp(join(tmpdir(),'dm-delivery-')),password=randomUUID();
const track={id:'l-private',source:'local',file:'mock.mp3',title:'Fixture track',artist:'Test',public:false};
await writeFile(join(folder,'library.json'),JSON.stringify({tracks:{[track.id]:track},likes:[],lists:[]}));
const provider=createServer((req,res)=>{
 if(req.url==='/music/cookies')return res.end('{}');
 res.end('没有找到');
});
provider.listen(0,'127.0.0.1');await once(provider,'listening');
const site=buildServer({folder,username:'example-owner',password,ownerSocket:'',ownerUpstream:'http://127.0.0.1:'+provider.address().port+'/music',upstream:'http://127.0.0.1:1/music'});
site.listen(0,'127.0.0.1');await once(site,'listening');
const base='http://127.0.0.1:'+site.address().port;
try{
 for(const [width,scale] of [[1440,1],[390,1],[390,3],[1440,2],[320,2],[1800,1],[390,1.495],[1440,1.5]]){
  const ctx=await browser.newContext({viewport:{width,height:900},deviceScaleFactor:scale,reducedMotion:'reduce'});
  const page=await ctx.newPage(),requests=[],issues=[];
  page.setDefaultTimeout(42000);
  page.on('pageerror',e=>issues.push(e.name));
  page.on('request',r=>requests.push(new URL(r.url()).pathname));
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelectorAll('.card .art img').length===6&&
    [...document.querySelectorAll('.card .art img')].every(i=>i.complete&&i.naturalWidth>0));
  const rendering=await page.evaluate(async()=>{
    const hero=document.querySelector('.hero');
    const url=getComputedStyle(hero).backgroundImage.match(/url\(["']?([^"')]+)["']?\)/)[1];
    const image=new Image();image.src=url;await image.decode();
    const scheduled=[...document.querySelectorAll('link[rel=preload]')].filter(l=>matchMedia(l.media).matches);
    return {banner:new URL(url).pathname,card:new URL(document.querySelector('.card img').currentSrc).pathname,
      scheduled:scheduled.map(l=>new URL(l.href).pathname),
      fits:document.querySelector('#rightPane').scrollWidth<=document.querySelector('#rightPane').clientWidth+1};
  });
  assert(rendering.fits);
  const target=width<761?(scale>=1.5?'dense/sunsetmobile.webp':'compact/sunsetmobile.webp'):
    (scale>=1.5||width>=1700?'dense/sunset.webp':'compact/sunset.webp');
  assert(rendering.banner.endsWith('/'+target),JSON.stringify(rendering));
  assert.deepEqual(rendering.scheduled,[rendering.banner]);
  // The browser is free to choose either srcset candidate at fractional DPR.
  // The hero, by contrast, must match exactly one explicit preload at every DPR.
  if(Number.isInteger(scale))assert(rendering.card.includes(scale>=2?'/dense/':'/compact/'));
  assert.match(rendering.card,/^\/v\/[a-f0-9]{20}\/(?:compact|dense)\/coast\.webp$/);
  assert.equal(new Set(requests.filter(x=>x.includes('sunset'))).size,1,'responsive preloads must match CSS');
  assert(!requests.some(p=>p==='/api/library'||p.startsWith('/api/audio/')));
  assert(!requests.some(p=>/\.woff|\.ttf|\.css$|\.js$/.test(p)));
  assert.equal(await page.locator('.card').count(),6);
  if(scale===1&&width<=1440){
    await page.click('.profile');await page.fill('#login [name=username]','example-owner');await page.fill('#login [name=password]',password);
    await page.click('#login button');await page.waitForSelector('#browseHome');
    assert.equal(requests.filter(x=>x==='/api/library').length,0);
    requests.length=0;
    const response=await page.reload({waitUntil:'domcontentloaded'});
    await page.waitForSelector('#browseHome');
    const html=await response.text();
    assert(!html.includes('Fixture track')&&!html.includes('example-owner')&&!html.includes('id="guest-library"'));
    assert.equal(requests.filter(p=>p==='/api/library').length,1);
    assert(!requests.some(p=>p.includes('/compact/coast.webp')||p.includes('/thumb/coast.webp')));
    if(width<=970)await page.click('#arrows [data-do=menu]');
    await page.click('#nav [data-view=library]');await page.waitForSelector('.rowPlay:has-text("Fixture track")');
    await page.click('.profile');await page.click('[data-do=logout]');await page.waitForSelector('.hero');
    assert(!((await page.locator('body').innerText()).includes('Fixture track')));
  }
  assert.deepEqual(issues,[]);
  await ctx.close();console.log(engine,width,scale,'passed');
 }
 // A successfully committed registration must not show the signup form again
 // just because the initial private library is temporarily unavailable.
 const ctx=await browser.newContext();
 const page=await ctx.newPage();
 await page.route('**/api/login?initial=1',async route=>{
   const response=await route.fetch();
   const body=await response.json();assert(body.library.owner);
   await route.fulfill({response,json:{ok:true,user:body.user,libraryPending:true}});
 });
 await page.goto(base,{waitUntil:'domcontentloaded'});
 await page.waitForSelector('.hero');
 await page.click('.profile');await page.fill('#login [name=username]','example-owner');await page.fill('#login [name=password]',password);
 await page.click('#login button');
 await page.waitForSelector('[data-do=retryLibrary]');
 assert.equal(await page.locator('#login').count(),0);
 let remainingFailures=2;
 await page.route('**/api/library',async route=>{
   if(remainingFailures-->0)return route.fulfill({status:503,json:{error:'Busy'}});
   return route.continue();
 });
 for(let retry=0;retry<2;retry++){
   const reload=page.waitForEvent('domcontentloaded');
   await page.click('[data-do=retryLibrary]');await reload;
   await page.waitForSelector('[data-do=retryLibrary]',{timeout:6000});
   await page.waitForSelector('[data-do=logout]',{timeout:6000});
   assert(!await page.locator('#login').count());
 }
 await page.click('[data-do=retryLibrary]');await page.waitForSelector('#browseHome');
 remainingFailures=1;
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForSelector('[data-do=logout]');await page.click('[data-do=logout]');
 await page.waitForSelector('.hero');
 assert.equal((await (await ctx.request.get(base+'/api/session')).json()).owner,false);
 await ctx.close();console.log(engine,'login, repeated library errors, recovery and logout passed');
}finally{
 await browser.close();
 for(const s of [site,provider]){s.closeAllConnections();s.close()}
 await rm(folder,{recursive:true,force:true});
}
