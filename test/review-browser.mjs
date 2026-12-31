import './quiet.cjs';
import {chooseLevel} from './quality-fixture.mjs';
// Deterministic, offline playback and account lifecycle regression tests.
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
import {buildServer} from '../server.mjs';
import {sendFile} from '../src/files.mjs';

const pw=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const engine=process.env.ENGINE||'chromium';
const browser=await pw[engine].launch({headless:true,...(engine==='chromium'&&process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{})});
const folder=await mkdtemp(join(tmpdir(),'music-qa-')),password=randomUUID(),servers=[];
const fixture={source:'qq',id:'s-clip',title:'Test recording',artist:'Studio',album:'Live',remoteId:'101',duration:81,extra:{},public:true};
await writeFile(join(folder,'library.json'),JSON.stringify({tracks:{[fixture.id]:fixture},likes:[],lists:[]}));
const blocked=Promise.withResolvers(),received=Promise.withResolvers();
const entries=[],bindings={};
async function serve(server){
 servers.push(server);server.listen(0,'127.0.0.1');await once(server,'listening');
 return 'http://127.0.0.1:'+server.address().port;
}
function fake(){
 return createServer(async(req,res)=>{
  const url=new URL(req.url,'http://local.test');
  if(url.pathname==='/music/cookies'){
    if(req.method==='POST'){
      const chunks=[];for await(const chunk of req)chunks.push(chunk);
      Object.assign(bindings,JSON.parse(Buffer.concat(chunks)));return res.end('{}');
    }
    return res.end(JSON.stringify(bindings));
  }
  if(url.pathname==='/music/settings')return res.writeHead(503).end('not available');
  if(url.pathname==='/music/qr_login/netease'){
    if(req.method==='POST')return res.end(JSON.stringify({url:'https://music.163.com/mock',key:'fake-test-key'}));
    bindings.netease='fake-test-session';return res.end(JSON.stringify({status:'success',extra:{cookie_saved:true}}));
  }
  if(url.pathname==='/music/lyric')return res.end('[00:00]Start\n[00:27]Middle\n[01:15]End');
  if(url.pathname!=='/music/download')return res.writeHead(404).end();
  const quality=url.searchParams.get('quality');entries.push(quality);
  if(quality==='standard'){received.resolve();await blocked.promise}
  if(!res.destroyed)await sendFile(req,res,resolve('starter/audio/evening.mp3'),true).catch(()=>res.destroy());
 });
}
const guest=await serve(fake()),personal=await serve(fake());
const origin=await serve(buildServer({folder,username:'listener',password,upstream:guest+'/music',ownerUpstream:personal+'/music',ownerSocket:''}));
const page=await browser.newPage({viewport:{width:1280,height:780},reducedMotion:'reduce'});
const errors=[];page.on('pageerror',e=>errors.push(e.name));page.setDefaultTimeout(14000);
const click=q=>page.locator(q).first().click();
const change=async q=>{
  if(await page.locator('#qualityMenu').isHidden())await click('[data-pref=quality]');
 await chooseLevel(page,{standard:'标准',lossless:'无损',high:'高品质'}[q]);
  assert(await page.locator('#qualityMenu').isVisible());
  assert.equal(await page.locator('[data-pref=quality]').getAttribute('value'),q);
};
const state=()=>page.locator('audio').evaluate(a=>({paused:a.paused,time:a.currentTime,tier:new URL(a.src).searchParams.get('quality')}));
try{
 if(engine==='chromium')await page.addInitScript(()=>{
   const media=navigator.mediaSession,bind=media.setActionHandler.bind(media);
   media.setActionHandler=(action,handler)=>{
     if(action==='seekto')window.externalSeek=handler;
     return bind(action,handler);
   };
 });
 await page.goto(origin,{waitUntil:'domcontentloaded',timeout:50000});
 if(process.env.TRACE_MEDIA)await page.evaluate(()=>{
   const audio=document.querySelector('audio');
   window.events=[];
   for(const event of ['loadstart','loadedmetadata','canplay','playing','seeked','seeking','error','emptied','pause','timeupdate']){
     audio.addEventListener(event,()=>window.events.push([Math.round(performance.now()),event,audio.currentTime,audio.readyState,audio.seeking,audio.paused,new URL(audio.src||location.href).searchParams.get('quality')]));
   }
 });
 const beforeLyrics=[];
 const lyricsRequest=r=>{if(new URL(r.url()).pathname.startsWith('/api/lyrics/'))beforeLyrics.push(r.method())};
 page.on('request',lyricsRequest);
 const hero=await page.locator('main .hero').elementHandle();
 const row=await page.locator('main .track[data-track=s-clip]').elementHandle();
 const transport=await page.locator('.mainPlay').elementHandle();
 await click('#now .open');await page.waitForSelector('#verses button:nth-child(3)');
 const firstVerse=await page.locator('#verses button').first().elementHandle();
 assert.equal(beforeLyrics.length,1);
 assert.equal(await page.locator('audio').getAttribute('src'),null);
 await click('#verses button:nth-child(3)');
 await page.waitForFunction(()=>{const a=document.querySelector('audio');return !a.paused&&!a.seeking&&a.currentTime>=4});
 assert(await firstVerse.evaluate(el=>el.isConnected),'starting at a lyric preserves the existing timeline');
 assert.equal(beforeLyrics.length,1,'starting playback must not re-fetch the timeline');
 page.off('request',lyricsRequest);
 await click('[data-do=collapse]');
 console.log(engine,'single lyric request and stable timeline on first play');
 await click('[data-play=s-clip]');
 await page.waitForFunction(()=>document.querySelector('audio').currentTime>.1);
 assert(await hero.evaluate(el=>el.isConnected),'the home hero survives a track change');
 assert(await row.evaluate(el=>el.isConnected&&el.classList.contains('current')&&el.querySelector('.num svg')!==null),'highlight the live row in place');
 await click('main [data-do="like:s-clip"]');
 await page.waitForSelector('main .liked[data-do="like:s-clip"]');
 assert(await row.evaluate(el=>el.isConnected),'liking does not rebuild the list');
 assert(await transport.evaluate(el=>el.isConnected),'the main play button retains its keyboard focus target');
 await click('.mainPlay');await page.waitForFunction(()=>document.querySelector('audio').paused);
 await page.waitForFunction(()=>!document.querySelector('main .current .num svg'));
 assert(await row.evaluate(el=>el.isConnected&&el.querySelector('.num').textContent==='01'));
 console.log(engine,'stable hero, like, transport and playback markers');
 await page.locator('audio').evaluate(a=>{a.currentTime=42});
 await page.waitForFunction(()=>document.querySelector('audio').currentTime>41&&!document.querySelector('audio').seeking);
 const before=await state();assert(before.paused&&Math.abs(before.time-42)<.5,JSON.stringify(before));
 await click('#account [data-do=preferences]');
 await change('standard');
 await Promise.race([received.promise,new Promise((_,reject)=>setTimeout(()=>reject(Error('missing first rendition')),10000).unref())]);
 // Model a delegated media backend that accepts the seek, then reports
 // completion at zero. Preserve the real media events and subsequent seeks.
 await page.locator('audio').evaluate(a=>{
   const time=Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype,'currentTime');
   Object.defineProperty(a,'currentTime',{configurable:true,get(){return time.get.call(this)},set(value){
     if(value>40){
       delete this.currentTime;
       this.dataset.missedSeek='true';
       time.set.call(this,0);
     }else time.set.call(this,value);
   }});
 });
 await change('lossless');blocked.resolve();
 await page.waitForFunction(()=>{const a=document.querySelector('audio');return a.src.includes('lossless')&&a.readyState>=1&&!a.seeking});
 const early=await state();
 if(process.env.TRACE_MEDIA)console.log('first observable',early,JSON.stringify(await page.evaluate(()=>window.events)));
 await page.waitForFunction(()=>{const a=document.querySelector('audio');return a.readyState>=2&&!a.seeking&&a.currentTime>=41},null,{timeout:6500});
 const paused=await state();assert(paused.paused&&Math.abs(paused.time-before.time)<.25,JSON.stringify(paused));
 assert.equal(await page.locator('audio').getAttribute('data-missed-seek'),'true');
 // Some delegated decoders report a non-zero overshoot while paused.
 // Exercise the same progress control as a user, then check the actual media.
 await page.locator('audio').evaluate(a=>{
   const time=Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype,'currentTime');
   Object.defineProperty(a,'currentTime',{configurable:true,get(){return time.get.call(this)},set(target){
     delete this.currentTime;
     time.set.call(this,target+3.2);
   }});
   const seek=document.querySelector('#seek');
   seek.value=333;seek.dispatchEvent(new Event('input'));
 });
 await page.waitForFunction(()=>{const a=document.querySelector('audio');return a.paused&&!a.seeking&&Math.abs(a.currentTime-a.duration*.333)<.5},null,{timeout:4000});
 await page.locator('#seek').evaluate(el=>{el.value=520;el.dispatchEvent(new Event('input'))});
 await page.waitForFunction(()=>{const a=document.querySelector('audio');return a.paused&&!a.seeking&&Math.abs(a.currentTime-a.duration*.52)<.5});
 if(engine==='chromium'){
   // A user deliberately seeking back to zero must supersede a scheduled repair.
   const result=await page.locator('audio').evaluate(async a=>{
     const time=Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype,'currentTime');
     Object.defineProperty(a,'currentTime',{configurable:true,get(){return time.get.call(this)},set(){
       delete this.currentTime;
       time.set.call(this,0);
     }});
     const done=new Promise(resolve=>a.addEventListener('seeked',resolve,{once:true}));
     const seek=document.querySelector('#seek');
     seek.value=500;seek.dispatchEvent(new Event('input'));
     await done;
     window.externalSeek({seekTime:0});
     await new Promise(resolve=>setTimeout(resolve,400));
     return a.currentTime;
   });
   assert.equal(result,0);
   await page.evaluate(()=>window.externalSeek({seekTime:42}));
   await page.waitForFunction(()=>{const a=document.querySelector('audio');return !a.seeking&&a.currentTime>41});
 }
 await click('.mainPlay');await page.waitForFunction(()=>!document.querySelector('audio').paused);
 await click('.qualityBadge');
 assert.equal(await page.locator('dialog[open]').count(),0);
 assert.equal(await page.locator('#qualityLevel').count(),0,'no speculative provider checks for a public recording');
 await page.evaluate(()=>Object.defineProperty(navigator,'connection',{value:{saveData:true}}));
 await click('[data-do=autoTier]');
 await page.waitForFunction(()=>document.querySelector('audio').src.includes('quality=standard'));
 assert.equal(await page.locator('[data-do=autoTier]').getAttribute('aria-pressed'),'true');
 await page.keyboard.press('Escape');
 await change('high');
 assert.doesNotMatch(await page.locator('.qualityBadge').textContent(),/自动|kbps|MP3/);
 await page.waitForFunction(()=>{const a=document.querySelector('audio');return !a.paused&&a.currentTime>41&&a.src.includes('quality=high')&&!a.seeking});
 assert.equal(await page.locator('[data-pref=quality]').getAttribute('value'),'high');
 await change('lossless');await page.keyboard.press('Escape');
 console.log(engine,'rapid paused changes and guest default playback switch passed');
 await page.goto(origin+'/#settings/accounts',{waitUntil:'domcontentloaded'});
 await page.waitForSelector('#login');await page.fill('[name=username]','listener');await page.fill('[name=password]',password);
 await click('#login button:not([type=button])');await page.waitForSelector('[data-do="connect:qq"]');
 assert.equal(new URL(page.url()).hash,'#settings/accounts');
 assert.equal(await page.locator('[data-do="tab:accounts"]').getAttribute('aria-checked'),'true');
 await click('[data-do="connect:netease"]');
 await page.waitForSelector('#qrFrame img');
 await page.waitForSelector('[data-do="unlink:netease"]');
 await page.waitForSelector('.prefError');
 assert.equal(bindings.netease,'fake-test-session');
 assert(!(await page.locator('body').innerText()).includes('fake-test-session'));
 await click('[data-do="unlink:netease"]');await click('[data-do="disconnect:netease"]');
 await page.waitForSelector('[data-do="unlink:netease"]',{state:'detached'});
 assert(!bindings.netease);
 await click('[data-do="tab:playback"]');
 assert.equal(await page.locator('[data-pref=quality]').getAttribute('value'),'high');
 await click('.profile');await click('[data-do=logout]');
 await page.waitForSelector('[aria-label="登录"]');
 await click('#account [data-do=preferences]');
 assert.equal(await page.locator('[data-pref=quality]').getAttribute('value'),'lossless');
 assert.equal(await page.locator('[data-do="tab:accounts"]').count(),0);
 assert.deepEqual(errors,[]);console.log(engine,'deep link, mock QR success, failed quality probe, unlink and per-role preferences passed');
}catch(e){
 if(process.env.TRACE_MEDIA)console.log('media events',JSON.stringify(await page.evaluate(()=>window.events)));
 throw e;
}finally{
 blocked.resolve();await browser.close();
 for(const server of servers){server.closeAllConnections();server.close()}
 await rm(folder,{force:true,recursive:true});
}
