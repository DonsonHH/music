import './quiet.cjs';
import {createRequire} from 'node:module';
import {mkdtemp,rm,mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {tmpdir} from 'node:os';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
import {buildServer} from '../server.mjs';
const require=createRequire(import.meta.url);
const pw=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const folder=await mkdtemp(join(tmpdir(),'dm-ui-')),password=randomUUID();
const server=buildServer({username:'test-owner',folder,password});
if(process.env.DIAG)server.on('request',(req,res)=>{
 if(req.url.startsWith('/api/audio/'))res.on('finish',()=>console.log('stream',req.url.slice(0,14),!!req.headers.cookie,req.headers.range,res.statusCode));
});
server.listen(0,'127.0.0.1');await once(server,'listening');
const url='http://127.0.0.1:'+server.address().port;
const engine=process.env.ENGINE||'chromium',output=resolve('.cache/qa');
await mkdir(output,{recursive:true});
const browser=await pw[engine].launch({headless:true,...(engine==='chromium'?{channel:'chrome'}:{})});
const reports=[];
async function scenario(width,height){
 const context=await browser.newContext({viewport:{width,height},hasTouch:width<600,deviceScaleFactor:1,reducedMotion:'reduce'});
 const page=await context.newPage(),errors=[],requests=[];
 page.setDefaultTimeout(engine==='webkit'?45000:12000);
 page.on('pageerror',err=>errors.push(err.message));page.on('request',r=>requests.push(r.url()));
 const click=sel=>page.locator(sel).first().click(),shot=name=>page.screenshot({path:join(output,engine+'-'+width+'-'+name+'.png')});
 const stat={width,height,engine};
 try{
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});await page.waitForSelector('.card');
  await page.waitForFunction(()=>[...document.querySelectorAll('.art img')].every(i=>i.complete&&i.naturalWidth>0));
  assert.equal(await page.locator('.card').count(),6);
  assert(requests.filter(u=>u.includes('/api/audio')).every(u=>new URL(u).pathname==='/api/audio/coast'&&new URL(u).searchParams.has('preload')));
  assert(await page.locator('#audio').evaluate(a=>a.paused&&!a.getAttribute('src')));
  stat.initialBytes=await page.evaluate(()=>performance.getEntriesByType('resource').reduce((n,x)=>n+x.transferSize,0)+performance.getEntriesByType('navigation')[0].transferSize);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth&&document.querySelector('#rightPane').scrollWidth<=document.querySelector('#rightPane').clientWidth+1));
  await shot('home');
  await page.evaluate(()=>{const a=document.querySelector('audio');window.stats={};document.addEventListener('click',()=>window.stats.start=performance.now(),{once:true,capture:true});a.addEventListener('playing',()=>window.stats.first=performance.now()-window.stats.start,{once:true});a.addEventListener('seeking',()=>window.stats.drag=performance.now());a.addEventListener('seeked',()=>window.stats.seek=performance.now()-window.stats.drag)});
  await click('.card[data-play="morning"]');
  await page.waitForFunction(()=>document.querySelector('audio').currentTime>.1);
  await click('.mainPlay');
  await page.waitForFunction(()=>document.querySelector('audio').paused,null,{timeout:1600});
  assert.equal(await page.locator('.mainPlay').getAttribute('aria-label'),'播放');
  await click('.mainPlay');
  await click('.open');await page.waitForSelector('#verses .active');
  // Capture the active cue at the time of the seek. A slow automation round trip
  // can return after the player has already advanced to the next lyric.
  await page.evaluate(()=>{
    const a=document.querySelector('audio'),cue=document.querySelector('#verses button:nth-child(3)');
    window.stats.cueEvents=[];
    cue.addEventListener('click',()=>{window.stats.chosenAt=performance.now();window.stats.chosenTime=a.currentTime});
    a.addEventListener('seeked',()=>window.stats.cueEvents.push({
      time:a.currentTime,elapsed:performance.now()-window.stats.chosenAt,
      selected:cue.classList.contains('active'),current:cue.getAttribute('aria-current')
    }));
  });
  await click('#verses button:nth-child(3)');
  await page.waitForFunction(()=>window.stats.cueEvents.some(e=>Math.abs(e.time-8.57)<.5&&e.selected&&e.current==='true')&&window.stats.seek>=0);
  if(process.env.DIAG_CUES)console.log('cue',width,await page.evaluate(()=>window.stats));
  Object.assign(stat,await page.evaluate(()=>({firstPlayingMs:Math.round(window.stats.first),seekMs:Math.round(window.stats.seek)})));
  assert(await page.locator('#verses button.active').count()===1);
  await shot('stage');
  await click('[data-do=collapse]');assert(await page.locator('audio').evaluate(a=>!a.paused&&a.currentTime>=6));
  const b=await page.locator('#seek').boundingBox();await page.mouse.click(b.x+.96*b.width,b.y+b.height/2);
  await page.waitForFunction(()=>{const a=document.querySelector('audio');return a.src&&new URL(a.src).pathname==='/api/audio/evening'&&a.currentTime>.05});
  await click('.mainPlay');await click('[data-do=queue]');assert.equal(await page.locator('#queue .track').count(),6);
  await click('#queue [data-do=close]');
  await click('[data-do="like:coast"]');await page.waitForSelector('[data-do="like:coast"].liked');
  if(width<=970)await click('[data-do=menu]');
  await click('[data-view=likes]');await page.waitForSelector('.sub .track');assert.equal(await page.locator('.sub .track').count(),1);
  await page.fill('#query','晨光');await page.press('#query','Enter');await page.waitForSelector('.sub [data-track=morning]');
  assert.equal(requests.filter(u=>u.includes('api/search')).length,0);
  await click('[data-do="more:morning"]');await click('[data-do="addTo:morning"]');await click('[data-do="create:morning"]');
  await page.fill('#newList input','Guest playlist');await click('#newList button:not([type=button])');
  if(width<=970)await click('[data-do=menu]');
  await click('#playlistNav button:has-text("Guest playlist")');await page.waitForSelector('.sub [data-track=morning]');
  assert.equal(await page.locator('.sub .track').count(),1);
  if(width<=970)await click('[data-do=menu]');
  await click('#nav [data-view=home]');
  await click('.profile');await page.fill('#login [name=username]','test-owner');await page.fill('#login [name=password]',password);await click('#login button:not([type=button])');await page.waitForSelector('.profile[aria-label="账号菜单"]');
  await click('.profile');await click('#playerMenu [data-do=upload]');
  await page.setInputFiles('#upload [name=file]',resolve('starter/audio/evening.mp3'));
  await page.fill('#upload [name=title]','Private QA');
  await page.setInputFiles('#upload [name=lyrics]',{name:'song.lrc',mimeType:'text/plain',buffer:Buffer.from('[00:00.00]Opening\n[00:04.00]Second line')});
  await click('#upload button:not([type=button])');await page.waitForSelector('.rowPlay:has-text("Private QA")');
  assert.equal(await page.locator('.track:has-text("Private QA") time').first().textContent(),'1:21');
  if(width<600)assert.match(await page.locator('.track:has-text("Private QA") .meta').first().innerText(),/私人/);
  await click('.rowPlay:has-text("Private QA")');await page.waitForFunction(()=>document.querySelector('audio').currentTime>.05,null,{timeout:16000});
  assert(await page.locator('audio').evaluate(a=>!a.error&&a.currentTime>.05));
  await click('.open');await page.waitForSelector('#verses button:has-text("Opening")');await click('[data-do=collapse]');await click('.mainPlay');
  if(process.env.LIVE==='1'&&width===1440){
   await page.fill('#query','晴天');await page.press('#query','Enter');
   await page.waitForSelector('.track .rowPlay:has-text("周杰伦")',{timeout:25000});
   stat.onlineResults=await page.locator('.track').count();
   const track=page.locator('.track .rowPlay').filter({has:page.getByText('周杰伦',{exact:true})}).filter({has:page.getByText('晴天',{exact:true})}).first();
   const source=await track.locator('xpath=..').locator('.src,.sourceChip').first().textContent();stat.platform=source;
   await track.click();await page.waitForFunction(()=>{let a=document.querySelector('audio');return a.currentTime>.25&&a.src.includes('/s-')},null,{timeout:45000});
   stat.onlineDuration=await page.locator('audio').evaluate(a=>a.duration);
   await click('.mainPlay');await click('.open');await page.waitForSelector('#verses button,#verses p',{timeout:16000});stat.lyricRows=await page.locator('#verses button').count();
   assert(stat.lyricRows>5);
   await page.waitForFunction(()=>document.querySelector('#sleeve img').complete&&document.querySelector('#sleeve img').naturalWidth>0);
   stat.realCover=await page.locator('#sleeve img').evaluate(img=>img.src.includes('/api/cover/')||img.src.startsWith('blob:')&&img.dataset.coverUrl?.startsWith('/api/cover/'));assert(stat.realCover);
   await click('[data-do=collapse]');
  }
  const peer=await context.newPage();
  await peer.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
  await peer.waitForSelector('.profile[aria-label="账号菜单"]');
  if(width<=970)await peer.locator('[data-do=menu]').click();
  await peer.locator('#nav [data-view=library]').click();
  await peer.waitForSelector('.rowPlay:has-text("Private QA")');
  await click('.profile');await click('[data-do=logout]');await page.waitForSelector('.profile:has-text("登录")');
  await peer.waitForSelector('.profile:has-text("登录")');
  assert(!(await peer.locator('body').innerText()).includes('Private QA'));await peer.close();
  assert.equal((await page.locator('body').innerText()).includes('Private QA'),false);assert.deepEqual(errors,[]);
  console.log(JSON.stringify(stat));reports.push(stat);
 }catch(err){await shot('error');console.log(errors,await page.locator('audio').evaluate(a=>[a.error?.message,a.readyState,a.currentTime]),await page.evaluate(()=>window.stats));throw err}
 finally{await context.close()}
}
try{
 for(const [w,h] of [[1440,900],[390,844],[1280,720],[360,740]])await scenario(w,h);
 await writeFile(join(output,engine+'.json'),JSON.stringify(reports,null,2));
}finally{await browser.close();server.closeAllConnections();server.close();await rm(folder,{recursive:true,force:true})}
