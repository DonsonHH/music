import './quiet.cjs';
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
const delivered=[];
site.on('request',req=>{if(req.url.startsWith('/v/')&&/\.(?:css|js)$/.test(req.url))delivered.push(req.url)});
try{
 // Behind a slow application script even a browser without an AVIF decoder
 // should already be able to transfer every visible cover and the banner.
 for(const width of [390,1024,320]){
  const ctx=await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce'});
  const page=await ctx.newPage(),started=new Set(),gate=Promise.withResolvers();
  let firstCover,lastCover;
  page.on('request',r=>{
    const path=new URL(r.url()).pathname;
    if(/\/(coast|morning|radio|tide|summit|evening|sunset(?:mobile)?)\.(avif|webp)$/.test(path))started.add(path);
  });
  await page.route('**/app.js',async route=>{await gate.promise;await route.continue().catch(()=>{})});
  try{
    await page.goto(base,{waitUntil:'commit'});
    await page.waitForFunction(()=>document.readyState!=='loading',null,{timeout:40000});
    await page.waitForFunction(()=>[...document.querySelectorAll('picture[data-tile] img')].filter(i=>i.naturalWidth>0).length===6,null,{timeout:10000});
    assert.equal(started.size,7,'exactly one supported format per visible image, before app.js');
    assert.equal(await page.locator('.hero').count(),0);
    assert(await page.locator('main #guestArt .previewBanner').isVisible(),'the public picture is visible during a slow transfer');
    assert(await page.locator('#shell').evaluate(el=>el.inert),'unfinished controls must not receive clicks');
    assert.equal(await page.locator('main [data-tile]:visible').count(),6);
    assert.equal(await page.locator('audio').count(),0);
    const art=page.locator('main [data-tile]').first();
    await art.evaluate(img=>img.querySelector('img').decode());
    firstCover=await art.boundingBox();
    lastCover=await page.locator('main [data-tile]').last().boundingBox();
  }finally{gate.resolve()}
  await page.waitForSelector('.hero');
  const first=await page.locator('main .card .art').first().boundingBox();
  const last=await page.locator('main .card .art').last().boundingBox();
  console.log(engine,width,'cover delta',Number((first.y-firstCover.y).toFixed(2)),Number((last.y-lastCover.y).toFixed(2)));
  for(const field of ['x','y','width','height'])for(const [ready,preview] of [[first,firstCover],[last,lastCover]])
    assert(Math.abs(ready[field]-preview[field])<2,width+'px, no cover jump at '+field);
  assert.equal(await page.locator('#guestArt,#pendingClient').count(),0);
  assert(!await page.locator('#shell').evaluate(el=>el.inert));
  await ctx.close();console.log(engine,'seven responsive images start before the application');
 }
 for(const [width,scale] of [[1440,1],[390,1],[390,3],[1440,2],[320,2],[1800,1],[390,1.495],[1440,1.5]]){
  const ctx=await browser.newContext({viewport:{width,height:900},deviceScaleFactor:scale,reducedMotion:'reduce'});
  const page=await ctx.newPage(),requests=[],issues=[];
  delivered.length=0;
  page.setDefaultTimeout(42000);
  page.on('pageerror',e=>issues.push(e.name));
  page.on('request',r=>{
    const u=new URL(r.url());
    if(u.pathname==='/api/audio/coast'&&u.searchParams.has('preload'))return;
    requests.push(u.pathname);
  });
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelectorAll('.card .art img').length===6&&
    [...document.querySelectorAll('.card .art img')].every(i=>i.complete&&i.naturalWidth>0));
  const rendering=await page.evaluate(async()=>{
    const hero=document.querySelector('.hero');
    const selected=()=>getComputedStyle(hero).backgroundImage.match(/url\(["']?([^"')]+)["']?\)/)[1];
    const url=selected(),image=new Image();image.src=url;await image.decode();
    const scheduled=[...document.querySelectorAll('link[rel=preload][data-banner]')].filter(l=>matchMedia(l.media).matches);
    const images=[...document.querySelectorAll('.card .art img')];
    return {banner:new URL(url).pathname,card:new URL(document.querySelector('.card img').currentSrc).pathname,
      cards:images.map(i=>new URL(i.currentSrc).pathname),
      preloads:document.querySelectorAll('main .art picture[data-guest-art]').length,
      scheduled:scheduled.map(l=>new URL(l.href).pathname),
      fits:document.querySelector('#rightPane').scrollWidth<=document.querySelector('#rightPane').clientWidth+1};
  });
  assert(rendering.fits);
  const target=width<761?(scale>=1.5?'dense/sunsetmobile.avif':'compact/sunsetmobile.avif'):
    (scale>=1.5||width>=1700?'dense/sunset.avif':'compact/sunset.avif');
  const avif=rendering.card.endsWith('.avif');
  assert(avif||engine==='webkit','use AVIF on engines with a decoder');
  assert.equal(rendering.scheduled.length,1);
  assert(rendering.scheduled[0].endsWith('/'+target));
  assert(rendering.banner.endsWith('/'+(avif?target:target.replace('.avif','.webp'))),JSON.stringify(rendering));
  if(avif)assert.deepEqual(rendering.scheduled,[rendering.banner]);
  // The browser is free to choose either srcset candidate at fractional DPR.
  // The hero, by contrast, must match exactly one explicit preload at every DPR.
  assert.equal(rendering.preloads,6);
  if(Number.isInteger(scale)){
     const density=avif?(scale>=2||width>1500?'dense':width<481?'small':'regular'):(scale>=2?'dense':'regular');
    assert(rendering.card.includes('/'+density+'/'));
  }
   assert.match(rendering.card,/^\/v\/[a-f0-9]{20}\/(?:(?:small|regular|dense)\/coast\.avif|(?:regular|dense)\/coast\.webp)$/);
  assert.equal(new Set(rendering.cards).size,6);
  for(const path of rendering.cards)assert.equal(requests.filter(p=>p===path).length,1);
  assert.equal(new Set(requests.filter(p=>/\/(?:coast|morning|summit|tide|evening|radio)\.(?:avif|webp)$/.test(p))).size,6,'preloads must match the selected card density');
  const banners=requests.filter(x=>x.includes('sunset'));
  assert.equal(new Set(banners.filter(x=>x.endsWith(avif?'.avif':'.webp'))).size,1,'responsive preloads must match CSS');
  assert.equal(new Set(banners).size,1,'do not fetch both image formats on a healthy connection');
  assert(!requests.some(p=>p==='/api/library'||p.startsWith('/api/audio/')));
  assert(!requests.some(p=>/\.woff|\.ttf/.test(p)));
  assert.deepEqual(delivered.map(path=>path.split('/').at(-1)).sort(),['app.css','app.js']);
  assert(!requests.some(p=>p.endsWith('/lens.js')),'reduced motion must not start the optical layer');
  assert.equal(await page.locator('.card').count(),6);
  if(scale===1&&width<=1440){
    await page.click('.profile');await page.fill('#login [name=username]','example-owner');await page.fill('#login [name=password]',password);
    await page.click('#login button:not([type=button])');await page.waitForSelector('#browseHome');
    assert.equal(requests.filter(x=>x==='/api/library').length,0);
    requests.length=0;
    // Navigate again without a hard reload. Request events alone also count
    // cache hits, so check actual arrivals at the server.
    delivered.length=0;
    await page.goto('about:blank');
    const response=await page.goto(base,{waitUntil:'domcontentloaded'});
    await page.waitForSelector('#browseHome');
    assert.deepEqual(delivered,[],'a returning account must reuse the application cached as a guest');
    const html=await response.text();
    assert(!html.includes('Fixture track')&&!html.includes('example-owner')&&!html.includes('id="guest-library"'));
    assert.equal(requests.filter(p=>p==='/api/library').length,1);
    assert(!requests.some(p=>/\/coast\.(?:avif|webp)$/.test(p)));
    if(width<=970)await page.click('#arrows [data-do=menu]');
    await page.click('#nav [data-view=library]');await page.waitForSelector('.rowPlay:has-text("Fixture track")');
    await page.click('.profile');await page.click('[data-do=logout]');await page.waitForSelector('.hero');
    assert(!((await page.locator('body').innerText()).includes('Fixture track')));
  }
  assert.deepEqual(issues,[]);
  await ctx.close();console.log(engine,width,scale,'passed');
 }
 // A slow AVIF may not have currentSrc populated at module evaluation.
 // Keep the one initial transfer, with no webp request racing its decoder.
 if(engine==='chromium'){
  const ctx=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
  const page=await ctx.newPage(),release=Promise.withResolvers(),banners=[];
  page.on('request',r=>{if(r.url().includes('sunset'))banners.push(r.url())});
  await page.route('**/*sunset*.avif',async route=>{
    await release.promise;
    await route.continue().catch(()=>{});
  });
  try{
    await page.goto(base,{waitUntil:'domcontentloaded'});
    await page.waitForSelector('main .hero');
    assert(await page.locator('.hero').evaluate(h=>getComputedStyle(h).backgroundImage.includes('.avif')));
  }finally{release.resolve()}
  await page.waitForLoadState('load');
  assert(banners.length>0&&banners.every(url=>url.endsWith('.avif')));
  await ctx.close();console.log(engine,'delayed banner remains a single format');
 }
 // Old decoders, bad image bytes and network failures use the original WebP
 // without requesting both formats on the healthy path.
 {
  const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,reducedMotion:'reduce'});
  const page=await ctx.newPage();
  await page.route('**/*.avif',route=>route.request().url().includes('sunset')?
    route.fulfill({status:502}):route.fulfill({contentType:'image/avif',body:'invalid'}));
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>{
    const images=[...document.querySelectorAll('.art img')],hero=document.querySelector('.hero');
    return images.length===6&&images.every(i=>i.naturalWidth&&i.currentSrc.endsWith('.webp'))&&
      getComputedStyle(hero).backgroundImage.includes('/compact/sunsetmobile.webp');
  });
  await page.locator('.card .art img').first().evaluate(img=>img.decode());
  await page.locator('#now .open').click();await page.waitForSelector('#sleeve img');
  await page.waitForFunction(()=>document.querySelector('#sleeve img')?.naturalWidth>0);
  assert.match(await page.locator('#sleeve img').getAttribute('src'),/\/art\/coast\.webp$/);
  await ctx.close();console.log(engine,'fallback images and full-size artwork passed');
 }
 if(engine==='chromium'){
  const ctx=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
  const page=await ctx.newPage();
  await page.route('**/app.js',route=>route.abort(),{times:1});
  await page.goto(base);
  await page.waitForSelector('#pendingClient:visible',{timeout:14000});
  await page.click('#pendingClient');
  await page.waitForSelector('main .hero .primary');
  assert.equal(await page.locator('#pendingClient').count(),0);
  await ctx.close();console.log(engine,'entry script failure still offers an accessible retry');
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
 await page.click('#login button:not([type=button])');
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
