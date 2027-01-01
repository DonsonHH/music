import './quiet.cjs';
import {ageInspection,chooseLevel,inspected} from './quality-fixture.mjs';
// Deliberately vary the resolver response between two searches in one signed session.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {mkdtemp,writeFile,rm,mkdir,copyFile,readFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {buildServer} from '../server.mjs';
import {sendFile} from '../src/files.mjs';

const pw=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const engine=process.env.ENGINE||'chromium';
const browser=await pw[engine].launch({headless:true,...(engine==='chromium'&&process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{})});
const folder=await mkdtemp(join(tmpdir(),'dm-retry-')),password=randomUUID();
const track=(id,source,title='月光曲')=>({id,source,artist:'星海',album:'夏至',title,duration:81,cover:'/art/morning.webp',public:false,saved:true});
const a=track('s-a','soda'),b=track('s-b','qq'),c=track('s-c','netease'),other=track('s-d','kugou','春日');
const data=[a,b,c,other].map(t=>({...t,remoteId:t.id.slice(2),extra:{}}));
await mkdir(join(folder,'files'));
await copyFile('starter/audio/summit.mp3',join(folder,'files','short.mp3'));
const local={...track('l-brief','local','短歌'),duration:58,file:'short.mp3'};
data.push(local);
await writeFile(join(folder,'library.json'),JSON.stringify({tracks:Object.fromEntries(data.map(t=>[t.id,t])),likes:[],lists:[]}));
await writeFile(join(folder,'recent.json'),JSON.stringify([data[0],data[3]]));
const servers=[];
async function serve(s){
 servers.push(s);s.listen(0,'127.0.0.1');await once(s,'listening');
 return 'http://127.0.0.1:'+s.address().port;
}
let gate,handoff,autoFallback=false,searchCalls=0,qqFailure=false,probeCalls=0,limitedCalls=0,stall,lyricBusy;
const provider=await serve(createServer(async(req,res)=>{
 const u=new URL(req.url,'http://localhost'),source=u.searchParams.get('source');
 if(u.pathname.endsWith('/cookies'))return res.end(JSON.stringify(qqFailure?{qq:qqFailure}:{}));
 if(u.pathname.endsWith('/inspect')){
   if(u.searchParams.get('duration')!=='270')return res.end(inspected(u.searchParams,['standard','high']));
   probeCalls++;
   return res.end(JSON.stringify({valid:false,reason:'resolution_failed',url:'not-for-the-page'}));
 }
 if(u.pathname.endsWith('/search')&&qqFailure)
   return res.end('<li class="song-card" data-source="netease" data-id="C" data-name="月光曲" data-artist="星海" data-duration="81"></li>');
 if(u.pathname.endsWith('/search')&&autoFallback){
   if(++searchCalls>1)return res.writeHead(502).end();
   return res.end('<li class="song-card" data-source="qq" data-id="B" data-name="月光曲" data-artist="星海" data-duration="81"></li>');
 }
 if(u.pathname.endsWith('/lyric')){
   if(lyricBusy){
     lyricBusy.calls.push(source);
     if(source===lyricBusy.source)return res.writeHead(lyricBusy.status,lyricBusy.status===401?{}:{'retry-after':'47'}).end('private detail');
     return res.end('[00:00]Glass house\n[00:10]Morning light\n[00:20]Empty road');
   }
   if(gate&&source==='netease'){gate.started.resolve();await gate.hold.promise}
   if(gate&&source==='qq')return res.end('');
   return res.end('[00:00]'+source+' 起点\n[00:30]午夜');
 }
 if(u.pathname.endsWith('/download')){
   if(qqFailure==='limited'&&source==='qq'){limitedCalls++;return res.writeHead(429,{'retry-after':'60'}).end()}
   if(qqFailure==='slow-lookup'&&source==='qq'){
     await new Promise(resolve=>setTimeout(resolve,10000));
     return res.writeHead(404,{'content-type':'text/plain','content-length':17}).end('Failed to get URL');
   }
   if(qqFailure&&source==='qq')return res.writeHead(404).end();
   if(stall&&source==='qq'&&(!req.headers.range||req.headers.range==='bytes=0-')){
     const file=stall;stall=null;
     res.writeHead(206,{'content-type':'audio/mpeg','accept-ranges':'bytes','content-length':file.length,
       'content-range':`bytes 0-${file.length-1}/${file.length}`});
     res.write(file.subarray(0,98304));return;
   }
   if(autoFallback&&source==='soda')return res.writeHead(502).end();
   if(handoff&&source==='qq'){
     const h=handoff;h.started.resolve();await h.release.promise;
     if(h.fail)return res.writeHead(502).end();
   }
   return sendFile(req,res,resolve('starter/audio/evening.mp3'),true).catch(()=>res.destroy());
 }
 res.writeHead(404).end();
}));
const app=buildServer({folder,password,username:'test',ownerSocket:'',ownerUpstream:provider+'/music',upstream:'http://127.0.0.1:1/music'});
const base=await serve(app);
async function autoStart(page,click,downlink=10){
  await page.evaluate(d=>Object.defineProperty(navigator,'connection',{value:Object.assign(new EventTarget(),{downlink:d})}),downlink);
  await click('#account [data-do=preferences]');await click('[data-pref=quality]');await click('[data-do=autoTier]');
  await page.keyboard.press('Escape');
}
function freezePlayback(a){
  const at=a.currentTime;
  Object.defineProperties(a,{currentTime:{configurable:true,value:at},readyState:{configurable:true,value:2},
    buffered:{configurable:true,value:{length:0}}});
  a.addEventListener('loadstart',()=>{delete a.currentTime;delete a.readyState;delete a.buffered},{once:true});
  a.dispatchEvent(new Event('waiting'));return at;
}
async function disableDockLyrics(page,click){
  await click('#account [data-do=preferences]');await click('[data-do="tab:appearance"]');
  await page.uncheck('[data-pref=dockLyrics]');
}
async function fallbackLyricOrder({page,click,search,audio},order){
 const h=handoff={started:Promise.withResolvers(),release:Promise.withResolvers()};
 const status=Promise.withResolvers(),selection=Promise.withResolvers();
 const manual=order==='empty'||order==='pinned';
 let source=manual||order==='original'?'qq':'netease',statuses=0;
 const reads=[];
 await page.route('**/api/lyrics/**',async r=>{
   const id=new URL(r.request().url()).pathname.split('/').pop();
   reads.push(id);
   if(order==='alternate')return r.fulfill({json:{source:id==='s-a'?'soda':'netease',lrc:id==='s-a'?'[00:00]备用歌词':''}});
   if(id==='s-a'){
     await selection.promise;
     return r.fulfill({json:{source:'soda',lrc:order==='empty'?'':'[00:00]手选歌词'}});
   }
   const provider=order==='original'&&reads.length===1?'qq':source;
   if(order==='original'&&reads.length===1)await selection.promise;
   return r.fulfill({json:{source:provider,lrc:'[00:00]'+provider+' 起点'}});
 });
 const shown=text=>page.locator('#verses button').filter({hasText:text}).first().waitFor();
 const choose=async()=>{
   await click('.qualityBadge');await click('#qualityMenu [data-source-mode=lyrics]');
   const pending=page.waitForRequest('**/api/lyrics/s-a?*');
   await click('[data-lyric-source=soda]');await pending;
 };
 try{
   await search('授权状态');await click('main [data-track=s-b] .rowPlay');
   // Let the browser finish any grant exchange before delaying playback status.
   await Promise.race([h.started.promise,new Promise((_,reject)=>setTimeout(()=>reject(Error('missing QQ request')),15000).unref())]);
   await page.route('**/api/active/s-b?*',async r=>{
     if(++statuses===1&&order==='resume')return r.fulfill({status:503,json:{}});
     await status.promise;
     return r.fulfill({json:{source:'netease',failed:false}});
   });
   const opened=page.waitForRequest('**/api/lyrics/s-b?*');
   await click('#now .open');await opened;
   if(order!=='original')await shown(order==='alternate'?'备用歌词':source+' 起点');
   if(order==='pinned')await choose();
   source='netease';h.release.resolve();
   await page.waitForFunction(()=>document.querySelector('audio').currentTime>.1);
   if(order==='empty'){
     selection.resolve();await choose();
     await page.getByText('这个来源暂无歌词',{exact:true}).waitFor();
   }
   if(order==='resume'){
     await page.waitForFunction(()=>document.querySelector('audio').currentTime>.4);
     await click('.mainPlay');await page.waitForFunction(()=>document.querySelector('audio').paused);
     await click('.mainPlay');
   }
   status.resolve();
   await page.waitForFunction(()=>document.querySelector('.qualityBadge').title.includes('网易云'));
   selection.resolve();
   const expected=order==='pinned'?'手选歌词':order==='alternate'?'备用歌词':'netease 起点';
   await shown(expected);
   await click('[data-do=collapse]');await click('#now .open');
   await shown(expected);
   const sequences={empty:['s-b','s-a','s-b'],pinned:['s-b','s-a'],original:['s-b','s-b'],alternate:['s-b','s-c','s-a']};
   assert.deepEqual(reads,sequences[order]||['s-b']);
   assert.equal(statuses,order==='resume'?2:1);
   assert(!await audio.evaluate(a=>a.paused||!!a.error));
 }finally{h.release.resolve();handoff=null;selection.resolve();status.resolve()}
}
const scenarios={
 async earlyFallbackLyrics({page,click,search,audio}){await fallbackLyricOrder({page,click,search,audio},'early')},
 async fallbackLyricsResume({page,click,search,audio}){await fallbackLyricOrder({page,click,search,audio},'resume')},
 async failedLyricSelection({page,click,search,audio}){await fallbackLyricOrder({page,click,search,audio},'empty')},
 async pendingLyricSelection({page,click,search,audio}){await fallbackLyricOrder({page,click,search,audio},'pinned')},
 async pendingOriginalLyrics({page,click,search,audio}){await fallbackLyricOrder({page,click,search,audio},'original')},
 async alternateFallbackLyrics({page,click,search,audio}){await fallbackLyricOrder({page,click,search,audio},'alternate')},
 async failedFallbackLookup({page,click,search,audio}){
   const status=Promise.withResolvers(),reads=[];
   await page.route('**/api/active/s-b?*',async r=>{
     if(await audio.evaluate(a=>!!a.error))return r.continue();
     await status.promise;
     await r.fulfill({json:{source:'netease',failed:false}});
   });
   await page.route('**/api/lyrics/**',r=>{
     const id=new URL(r.request().url()).pathname.split('/').pop();
     reads.push(id);
     return id==='s-b'?r.fulfill({status:502,json:{}}):r.fulfill({json:{source:'netease',lrc:'[00:00]备用歌词'}});
   });
   try{
     await search('授权状态');await click('main [data-track=s-b] .rowPlay');
     await page.locator('#now .dockLine').filter({hasText:'备用歌词'}).waitFor();
     status.resolve();
     await page.waitForFunction(()=>document.querySelector('.qualityBadge').title.includes('网易云'));
     await click('#now .open');await page.locator('#verses .active').filter({hasText:'备用歌词'}).waitFor();
     assert.deepEqual(reads,['s-b','s-c'],'a failed primary already queried after playing must not restart the whole chain');
   }finally{status.resolve()}
 },
 async lyricsDuringRecovery({page,click,search,audio}){
   await disableDockLyrics(page,click);
   await search('授权状态');await click('main [data-track=s-b] .rowPlay');
   await page.waitForFunction(()=>document.querySelector('audio').currentTime>.5&&document.querySelector('.qualityBadge').title.includes('QQ'));
   const take=new URL(await audio.getAttribute('src'),base).searchParams.get('take');
   const status=Promise.withResolvers(),reads=[];
   await page.route('**/api/lyrics/**',r=>{
     const u=new URL(r.request().url());
     if(u.pathname.endsWith('/s-c')){
       reads.push('alternate');return r.fulfill({json:{source:'netease',lrc:'[00:00]原来的候选'}});
     }
     if(u.searchParams.get('take')===take){reads.push('old');return r.fulfill({status:502,json:{}})}
     reads.push('new');return r.fulfill({json:{source:'netease',lrc:'[00:00]恢复后的录音'}});
   });
   await page.route('**/api/active/s-b?*',async r=>{
     if(new URL(r.request().url()).searchParams.get('take')===take){
       await status.promise;return r.fulfill({json:{source:'qq',failed:true,restart:true}});
     }
     return r.fulfill({json:{source:'netease',failed:false}});
   });
   try{
     const pending=page.waitForRequest('**/api/active/s-b?*');
     await audio.evaluate(a=>a.dispatchEvent(new Event('error')));await pending;
     await click('#now .open');await page.getByText('原来的候选',{exact:true}).waitFor();
     status.resolve();
     await page.waitForFunction(()=>document.querySelector('.qualityBadge').title.includes('网易云'));
     await page.getByText('恢复后的录音',{exact:true}).waitFor();
     assert.deepEqual(reads,['old','alternate','new']);
   }finally{status.resolve()}
 },
 async repeatSelection({page,click,search,pick,audio}){
   // Do not populate the shared resolver's tier cache for later cold-start cases.
   await page.route('**/api/quality/s-b?*',r=>r.fulfill({json:{source:'qq',state:'ready',tiers:['standard','high']}}));
   await autoStart(page,click);await search('指定音源');await pick('qq');
   await page.waitForFunction(()=>document.querySelector('#audio').currentTime>.35);
   await click('.qualityBadge');await chooseLevel(page,'标准');await page.keyboard.press('Escape');
   await page.waitForFunction(()=>{
     const a=document.querySelector('#audio');return a.src.includes('quality=standard')&&!a.paused&&!a.seeking&&a.currentTime>.25;
   });
   const query=()=>audio.evaluate(a=>Object.fromEntries(new URL(a.src).searchParams));
   const initial=await query();
   assert.equal(initial.fallback,'0');
   await click('#controls [data-do=loop]');await click('#controls [data-do=loop]');
   assert.equal(await page.locator('#controls [data-do=loop]').getAttribute('aria-label'),'单曲循环');
   await audio.evaluate(a=>{a.currentTime=a.duration-.4});
   await page.waitForFunction(take=>{
     const a=document.querySelector('#audio');
     return new URL(a.src).searchParams.get('take')!==take&&a.currentTime>.1&&a.currentTime<10&&!a.paused;
   },initial.take);
   const repeated=await query();
   assert.equal(repeated.quality,'standard','a loop is the same song');
   assert.equal(repeated.fallback,'0','keep the user-selected source on repeat');
   await click('#nav [data-view=library]');await click('main [data-track=s-c] .rowPlay');
   assert.equal((await query()).fallback,'1');
   assert.equal((await query()).quality,'lossless','a different song goes back to automatic mode');
 },
 async waitingCause({page,click,search,audio}){
   const reports=[];
   page.on('request',r=>{if(new URL(r.url()).pathname==='/api/diagnostics')reports.push(r.postDataJSON())});
   await search('授权状态');await click('main [data-track=s-b] .rowPlay');
   await page.waitForFunction(()=>document.querySelector('audio').currentTime>.5);
   const src=await audio.evaluate(a=>a.src);
   await audio.evaluate(async a=>{
     let at=a.currentTime,ready=4,seeking=false;
     Object.defineProperties(a,{currentTime:{configurable:true,get:()=>at},readyState:{configurable:true,get:()=>ready},
       seeking:{configurable:true,get:()=>seeking},buffered:{configurable:true,value:{length:0}}});
     const emit=name=>a.dispatchEvent(new Event(name));
     for(const order of ['seek','late-seek','buffer']){
       ready=2;
       if(order==='seek'){seeking=true;emit('seeking')}
       emit('waiting');
       if(order==='late-seek'){seeking=true;emit('seeking')}
       await new Promise(done=>setTimeout(done,1200));
       ready=4;at+=.3;
       if(seeking){seeking=false;emit('seeked')}
       at+=.3;
       if(order!=='seek')emit('timeupdate');
       emit('playing');emit('timeupdate');
     }
     for(const k of ['currentTime','readyState','seeking','buffered'])delete a[k];
   });
   await page.waitForTimeout(250);
   const resumed=reports.filter(r=>r.kind==='playing'&&r.waitMs>=1000);
   assert.deepEqual(resumed.map(r=>r.seeking),[true,true,false],'one report per wait, including seeks completed before playing');
   assert.equal(await audio.evaluate(a=>a.src),src);
 },
 async adaptivePartial({page,click,search,audio}){
   await page.evaluate(()=>Object.defineProperty(navigator,'connection',{value:{saveData:true}}));
   await search('授权状态');await click('main [data-track=s-b] .rowPlay');
   await page.waitForFunction(()=>document.querySelector('audio').currentTime>.2);
   await page.route('**/api/quality/**',r=>r.fulfill({json:{source:'qq',state:'ready',tiers:['lossless'],partial:true}}));
   await click('.qualityBadge');await page.locator('[data-do=onlyTier]').waitFor();
   await click('#qualityMenu [data-do=autoTier]');
   assert.equal(await audio.evaluate(a=>new URL(a.src).searchParams.get('quality')),'standard','a partial ladder must not force lossless');
 },
 async adaptivePreload({page,click,audio}){
   await autoStart(page,click);
   const {inspectionVersion}=await (await page.request.get(base+'/api/session')).json();
   await click('#nav [data-view=library]');await click('main [data-track=s-b] .rowPlay');
   await page.waitForFunction(()=>document.querySelector('audio').currentTime>.2);
   await click('main [data-track=s-c] [data-do="more:s-c"]');await click('[data-do="enqueue:s-c"]');
   await ageInspection(page,1);
   await page.route('**/api/quality/s-c?*cached=1',r=>r.fulfill({headers:{'X-Music-Levels-Version':inspectionVersion,
     'X-Music-Levels-TTL':'600000'},json:{source:'netease',state:'ready',tiers:['standard']}}));
   const cached=page.waitForResponse(r=>r.url().includes('/api/quality/s-c?')&&r.url().includes('cached=1'));
   await audio.evaluate(a=>a.currentTime=a.duration-7);
   await (await cached).finished();await page.waitForTimeout(150);
   await click('#controls [data-do=next]');
   assert.equal(await audio.evaluate(a=>new URL(a.src).searchParams.get('quality')),'standard','use the just-verified next track after a long session');
 },
 async adaptiveSubstitute({page,click,search,audio}){
   await autoStart(page,click);qqFailure='fixture-fallback';
   try{
     await search('授权状态');await click('main [data-track=s-b] .rowPlay');
     await page.waitForFunction(()=>document.querySelector('.qualityBadge').title.includes('网易云')&&document.querySelector('audio').currentTime>.5);
     const first=new URL(await audio.evaluate(a=>a.src));qqFailure=false;
     const at=await audio.evaluate(freezePlayback);
     await page.waitForFunction(t=>{
       const a=document.querySelector('audio');
       return a.currentTime>t+.1&&!a.seeking&&!a.paused&&document.querySelector('.qualityBadge').title.includes('网易云');
     },at,{timeout:7000});
     const next=new URL(await audio.evaluate(a=>a.src));
     assert.equal(next.searchParams.get('take'),first.searchParams.get('take'),'keep the same replacement recording');
     assert(['standard','high'].includes(next.searchParams.get('quality')));
   }finally{qqFailure=false}
 },
 async substituteRestart({page,click,search,audio}){
   qqFailure='fixture-fallback';
   const lyrics=Promise.withResolvers();
   let reads=0;
   await page.route('**/api/lyrics/s-b?*',async r=>{
     reads++;await lyrics.promise;await r.continue();
   });
   try{
     await search('授权状态');await click('main [data-track=s-b] .rowPlay');
     await page.waitForFunction(()=>document.querySelector('.qualityBadge').title.includes('网易云')&&document.querySelector('audio').currentTime>.5);
     qqFailure=false;lyrics.resolve();
     await click('#now .open');
     const line=await page.locator('#verses button').filter({hasText:'netease 起点'}).elementHandle();
     assert.equal(reads,1,'the pending dock request already follows the fallback stream');
     const first=new URL(await audio.evaluate(a=>a.src));
     await page.route('**/api/active/**',r=>r.fulfill({json:{source:'netease',failed:true,restart:true}}),{times:1});
     await audio.evaluate(a=>a.dispatchEvent(new Event('error')));
     await page.waitForFunction(take=>{
       const a=document.querySelector('audio'),u=new URL(a.src);
       return u.searchParams.get('resumeOf')===take&&u.searchParams.get('take')!==take&&
         document.querySelector('.qualityBadge').title.includes('网易云')&&a.currentTime>.5&&!a.seeking&&!a.paused;
     },first.searchParams.get('take'),{timeout:12000});
     assert(await line.evaluate(el=>el.isConnected),'a resumed substitute keeps its own lyrics');
     assert.equal(reads,1);
   }finally{lyrics.resolve();qqFailure=false}
 },
 async restartSourceChange({page,click,search,audio}){
   await disableDockLyrics(page,click);
   let source='netease';
   await page.route('**/api/active/s-b?*',r=>r.fulfill({json:{source,failed:false}}));
   await page.route('**/api/lyrics/s-b?*',r=>r.fulfill({json:{source,lrc:'[00:00]'+source+' 起点'}}));
   await search('授权状态');await click('main [data-track=s-b] .rowPlay');
   await page.waitForFunction(()=>document.querySelector('.qualityBadge').title.includes('网易云')&&document.querySelector('audio').currentTime>.1);
   await click('#now .open');await page.locator('#verses button').filter({hasText:'netease 起点'}).waitFor();
   source='qq';
   await page.route('**/api/active/s-b?*',r=>r.fulfill({json:{source:'netease',failed:true,restart:true}}),{times:1});
   await audio.evaluate(a=>a.dispatchEvent(new Event('error')));
   await page.locator('#verses button').filter({hasText:'qq 起点'}).waitFor();
   assert.equal(await page.locator('#verses button').count(),1);
 },
 async adaptiveGuard({page,click,search,audio}){
   await autoStart(page,click);await page.locator('[data-pref=fallback]').uncheck();
   await search('授权状态');await click('main [data-track=s-b] .rowPlay');
   await page.waitForFunction(()=>document.querySelector('audio').currentTime>.5);
   const checks=[],first=await audio.evaluate(a=>a.src);
   const start=Date.now();
   await page.route('**/api/active/**',r=>{
     checks.push(Date.now()-start);
     return checks.length===1?r.fulfill({status:503,json:{}}):r.fulfill({json:{source:'qq',failed:true,noRetry:true,reason:'limited',ref:'acbd01234567'}});
   });
   await audio.evaluate(freezePlayback);
   await page.waitForTimeout(3500);
   assert.equal(await audio.evaluate(a=>a.src),first,'unknown status does not spend the recovery attempt');
   await page.locator('#notice').filter({hasText:/限流.*acbd01234567/}).waitFor({timeout:7500});
   assert.equal(checks.length,2);assert(checks[1]>=6900);
   assert(!await audio.evaluate(a=>a.getAttribute('src')));
 },
 async adaptiveBackoff({page,click,search,audio}){
   await autoStart(page,click);await search('授权状态');
   await audio.evaluate(a=>{
     const send=window.fetch;
     window.checks=0;window.cancelled=false;
     window.fetch=async(url,opts)=>{
       if(!url.startsWith('/api/active/')||a.error)return send(url,opts);
       if(!window.releaseDetails){
         await new Promise(resolve=>window.releaseDetails=resolve);
         return Response.json({},{status:429,headers:{'Retry-After':'30'}});
       }
       if(++window.checks>1)return send(url,opts);
       const body=new ReadableStream({
         start(c){opts.signal.addEventListener('abort',()=>c.error(opts.signal.reason))},
         cancel(){window.cancelled=true}
       });
       return new Response(body,{status:503,headers:{'Content-Type':'application/json','Retry-After':'600'}});
     };
   });
   await click('main [data-track=s-b] .rowPlay');
   await page.waitForFunction(()=>window.releaseDetails&&document.querySelector('audio').currentTime>.5);
   const first=await audio.evaluate(a=>a.src);
   await audio.evaluate(freezePlayback);
   await page.waitForFunction(()=>window.checks>0);
   await page.waitForTimeout(1700);
   await page.evaluate(()=>window.releaseDetails());
   await audio.evaluate(a=>a.dispatchEvent(new Event('stalled')));
   await page.waitForTimeout(6400);
   assert.deepEqual(await audio.evaluate((a,src)=>[window.checks,window.cancelled,a.src===src,!a.paused],first),[1,true,true,true]);
   await audio.evaluate(a=>{
     const now=Date.now();Date.now=()=>now+181000;
     a.dispatchEvent(new Event('error'));
   });
   await page.waitForFunction(()=>window.checks>1||document.querySelector('#audio').paused);
   assert.equal(await page.evaluate(()=>window.checks),1,'a subsequent decoder error must respect the same backoff');
 },
 async adaptiveFloor({page,click,search,audio}){
   await autoStart(page,click,.2);await search('授权状态');await click('main [data-track=s-b] .rowPlay');
   await page.waitForFunction(()=>document.querySelector('audio').currentTime>.5);
   const first=await audio.evaluate(a=>a.src);
   await audio.evaluate(freezePlayback);
   await page.waitForTimeout(3400);
   assert.equal(await audio.evaluate(a=>a.src),first,'do not reopen the lowest tier early');
   await click('.mainPlay');await page.waitForTimeout(4100);
   assert(await audio.evaluate((a,src)=>a.paused&&a.src===src,first),'pause cancels the remaining deadline');
 },
 async adaptiveUnavailable({page,click,search,audio}){
   await autoStart(page,click);await search('授权状态');await click('main [data-track=s-b] .rowPlay');
   await page.waitForFunction(()=>document.querySelector('audio').currentTime>.5);
   const first=await audio.evaluate(a=>a.src);
   let count=0;
   await page.route('**/api/active/**',r=>{count++;return r.fulfill({status:503,json:{}})});
   await audio.evaluate(freezePlayback);
   await page.locator('#notice').filter({hasText:/缓冲.*重新点播/}).waitFor({timeout:11500});
   assert.equal(await audio.evaluate(a=>a.src),first);
   assert.equal(count,2,'a missing status cannot cause a retry loop');
 },
 async adaptiveStart({page,click,search,audio}){
   await autoStart(page,click,.25);await search('授权状态');
   await click('main [data-track=s-b] .rowPlay');
   const target=()=>audio.evaluate(a=>new URL(a.src).searchParams.get('quality'));
   await page.waitForFunction(()=>document.querySelector('audio').currentTime>.1);
   assert.equal(await target(),'standard');
   assert.match(await page.locator('.qualityBadge').innerText(),/自动/);
   await page.evaluate(()=>{navigator.connection.downlink=10;navigator.connection.dispatchEvent(new Event('change'))});
   await click('#nav [data-view=library]');await click('main [data-track=s-c] .rowPlay');
   assert.equal(await target(),'lossless');
   await page.waitForFunction(()=>document.querySelector('audio').currentTime>.1);
   await page.evaluate(()=>{navigator.connection.saveData=true;navigator.connection.dispatchEvent(new Event('change'))});
   await click('.qualityBadge');await chooseLevel(page,'高品质');
   assert.equal(await target(),'high','manual tier overrides data saver');
   await page.keyboard.press('Escape');await click('main [data-track=s-b] .rowPlay');
   assert.equal(await target(),'standard','a per-track override expires on advance');
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('dm.owner.preferences')).quality),'auto');
 },
 async adaptiveStarved({page,click,search,audio}){
   await autoStart(page,click);await page.locator('[data-pref=fallback]').uncheck();
   await search('授权状态');
   if(engine==='chromium')stall=await readFile('starter/audio/evening.mp3');
   try{
     await click('main [data-track=s-b] .rowPlay');
     await page.waitForFunction(()=>document.querySelector('audio').currentTime>.15);
     const first=new URL(await audio.evaluate(a=>a.src));
     assert.equal(first.searchParams.get('quality'),'lossless');
     const stuck=engine==='chromium'?await audio.evaluate(a=>new Promise(resolve=>{
       a.addEventListener('waiting',()=>resolve(a.currentTime),{once:true});
       setTimeout(()=>resolve(-1),7000);
     })):await audio.evaluate(freezePlayback);
     assert(stuck>.15);
     await page.waitForFunction(at=>{
       const a=document.querySelector('audio');
       return a.currentTime>at+.1&&!a.seeking&&!a.paused;
     },stuck,{timeout:6500});
     const next=new URL(await audio.evaluate(a=>a.src));
     // A decoder that reports slow buffer growth can already justify standard.
     assert(['high','standard'].includes(next.searchParams.get('quality')),'a frozen lossless stream resumes below lossless');
     console.log(engine,'starvation',stuck,first.searchParams.get('quality'),next.searchParams.get('quality'));
     assert.equal(next.searchParams.get('resumeOf'),first.searchParams.get('take'));
     assert.equal(next.searchParams.get('fallback'),'0');
     assert(await audio.evaluate((a,at)=>a.currentTime<at+2,stuck));
     await click('#nav [data-view=library]');await click('main [data-track=s-c] .rowPlay');
     assert(['high','standard'].includes(await audio.evaluate(a=>new URL(a.src).searchParams.get('quality'))),'do not bounce straight back to lossless');
   }finally{stall=null}
 },
 async adaptiveEarlyWait({page,click,search,audio}){
   await autoStart(page,click);await search('授权状态');
   await page.route('**/api/active/s-b?*',r=>r.fulfill({json:{source:'qq',failed:false,observedQuality:'lossless'}}));
   await audio.evaluate(a=>{
     // A decoder can play its initial buffer before sending the first timeupdate.
     const defer=e=>e.stopImmediatePropagation();
     a.addEventListener('timeupdate',defer,true);
     a.addEventListener('waiting',e=>{
       if(!e.isTrusted)a.removeEventListener('timeupdate',defer,true);
     });
   });
   await click('main [data-track=s-b] .rowPlay');
   await page.waitForFunction(()=>document.querySelector('audio').currentTime>.25&&document.querySelector('.qualityBadge').title.includes('无损'));
   const at=await audio.evaluate(freezePlayback);
   await page.waitForFunction(at=>{
     const a=document.querySelector('audio');
     return a.src.includes('resumeOf=')&&!a.paused&&!a.seeking&&a.currentTime>at+.1;
   },at,{timeout:6500});
   assert.equal(await audio.evaluate(a=>new URL(a.src).searchParams.get('quality')),'high');
 },
 async adaptiveRefill({page,click,search,audio}){
   await autoStart(page,click,0);
   await page.route('**/api/active/s-b?*',r=>r.fulfill({json:{source:'qq',failed:false,bytes:3240000,observedDuration:81,observedQuality:'high'}}));
   await search('授权状态');await click('main [data-track=s-b] .rowPlay');
   await page.waitForFunction(()=>document.querySelector('audio').currentTime>.5&&document.querySelector('.qualityBadge').title.includes('高品质'));
   const first=await audio.evaluate(a=>a.src);
   assert.equal(new URL(first).searchParams.get('quality'),'high');
   // The decoder can remain at HAVE_CURRENT_DATA as a short range refills too slowly.
   await audio.evaluate(async a=>{
     const at=a.currentTime;
     let ahead=6;
     Object.defineProperties(a,{currentTime:{configurable:true,value:at},readyState:{configurable:true,value:2},
       buffered:{configurable:true,value:{length:1,start:()=>0,end:()=>at+ahead}}});
     a.addEventListener('loadstart',()=>{delete a.currentTime;delete a.readyState;delete a.buffered},{once:true});
     a.dispatchEvent(new Event('suspend'));a.dispatchEvent(new Event('progress'));
     await new Promise(resolve=>setTimeout(resolve,1400));
     ahead+=.65;a.dispatchEvent(new Event('progress'));a.dispatchEvent(new Event('waiting'));
     await new Promise(resolve=>setTimeout(resolve,3000));
     if(a.buffered.end(0)!==at+ahead)throw Error('do not replace a stream with a healthy buffer');
     a.dispatchEvent(new Event('playing'));
     ahead=1.65;a.dispatchEvent(new Event('waiting'));
   });
   await page.waitForFunction(src=>{
     const a=document.querySelector('audio');
     return a.src!==src&&new URL(a.src).searchParams.get('quality')==='standard'&&!a.paused&&!a.seeking&&a.currentTime>.5;
   },first,{timeout:6000});
 },
 async adaptiveLateSample({page,click,audio}){
   await page.route('**/api/active/**',r=>{
     const id=new URL(r.request().url()).pathname.split('/').pop();
     return r.fulfill({json:{source:id==='s-b'?'qq':'netease',failed:false,bytes:3240000,observedDuration:81,observedQuality:'high'}});
   });
   for(const id of ['s-b','s-c']){
     if(id==='s-b')await autoStart(page,click,0);
     else{
       // Preserve the user's automatic mode, discard the first trial's backoff.
       await page.reload({waitUntil:'domcontentloaded'});
       await page.waitForSelector('#browseHome');
       await page.evaluate(()=>Object.defineProperty(navigator,'connection',{value:undefined}));
     }
     await click('#nav [data-view=library]');
     await click(`main [data-track=${id}] .rowPlay`);
     await page.waitForFunction(id=>{
       const a=document.querySelector('#audio');
       return a.src.includes('/'+id+'?')&&a.currentTime>.5&&document.querySelector('.qualityBadge').title.includes('高品质');
     },id);
     const src=await audio.evaluate(a=>a.src);
     assert.equal(new URL(src).searchParams.get('quality'),'high');
     await audio.evaluate(async a=>{
       let ahead=1;
       const at=a.currentTime;
       Object.defineProperties(a,{currentTime:{configurable:true,value:at},readyState:{configurable:true,value:2},
         buffered:{configurable:true,value:{length:1,start:()=>0,end:()=>at+ahead}}});
       a.addEventListener('loadstart',()=>{delete a.currentTime;delete a.readyState;delete a.buffered},{once:true});
       a.dispatchEvent(new Event('suspend'));a.dispatchEvent(new Event('waiting'));a.dispatchEvent(new Event('progress'));
       await new Promise(done=>setTimeout(done,1450));
       ahead=1.65;a.dispatchEvent(new Event('progress'));
     });
     await page.waitForFunction(src=>{
       const a=document.querySelector('#audio');
       return a.src!==src&&new URL(a.src).searchParams.get('quality')==='standard'&&!a.seeking&&!a.paused&&a.currentTime>.4;
     },src,{timeout:4700});
   }
 },
 async adaptiveRegrowth({page,click,audio}){
   await autoStart(page,click,0);
   await page.route('**/api/active/s-c?*',r=>r.fulfill({json:{source:'netease',failed:false,bytes:3240000,observedDuration:81,observedQuality:'high'}}));
   await click('#nav [data-view=library]');await click('main [data-track=s-c] .rowPlay');
   await page.waitForFunction(()=>document.querySelector('#audio').currentTime>.5&&document.querySelector('.qualityBadge').title.includes('高品质'));
   const first=await audio.evaluate(a=>a.src);
   await audio.evaluate(async a=>{
     const at=a.currentTime;
     let ahead=.05;
     Object.defineProperties(a,{currentTime:{configurable:true,value:at},readyState:{configurable:true,value:2},
       buffered:{configurable:true,value:{length:1,start:()=>0,end:()=>at+ahead}}});
     a.addEventListener('loadstart',()=>{delete a.currentTime;delete a.readyState;delete a.buffered},{once:true});
     a.dispatchEvent(new Event('waiting'));
     await new Promise(done=>setTimeout(done,1750));
     ahead=1.2;a.dispatchEvent(new Event('suspend'));a.dispatchEvent(new Event('progress'));
     await new Promise(done=>setTimeout(done,1450));
     ahead=1.8;a.dispatchEvent(new Event('progress'));
   });
   await page.waitForFunction(src=>{
     const a=document.querySelector('#audio');
     return a.src!==src&&a.src.includes('quality=standard')&&!a.paused&&!a.seeking&&a.currentTime>.4;
   },first,{timeout:3100});
 },
 async adaptiveLateSource({page,click,search,audio}){
   await autoStart(page,click,0);
   const release=Promise.withResolvers();
   await page.route('**/api/active/s-b?*',async r=>{
     // Allow WebKit's failed first read to complete its normal delegation.
     if(engine==='webkit'&&await audio.evaluate(a=>!!a.error))return r.continue();
     await release.promise;
     await r.fulfill({json:{source:'netease',failed:false,bytes:3240000,observedDuration:81,observedQuality:'high'}});
   });
   await search('授权状态');await click('main [data-track=s-b] .rowPlay');
   await page.waitForFunction(()=>document.querySelector('#audio').currentTime>.5);
   const first=new URL(await audio.evaluate(a=>a.src));
   let at;
   try{at=await audio.evaluate(freezePlayback)}finally{release.resolve()}
   await page.waitForFunction(()=>document.querySelector('.qualityBadge').title.includes('网易云'));
   await page.waitForFunction(at=>{
     const a=document.querySelector('#audio');
     return a.src.includes('quality=standard')&&a.currentTime>at+.1&&!a.paused&&!a.seeking&&
       document.querySelector('.qualityBadge').title.includes('网易云');
   },at,{timeout:5600});
   const next=new URL(await audio.evaluate(a=>a.src));
   assert.equal(next.searchParams.get('take'),first.searchParams.get('take'),'late metadata still identifies the active replacement');
 },
 async adaptiveWait({page,click,search,audio}){
   // The fixture is MP3. Pin the delivered tier so decoder metadata timing
   // cannot turn this lossless-to-high case into a standard-to-standard one.
   await page.route('**/api/active/s-b?*',r=>r.fulfill({json:{source:'qq',failed:false,observedQuality:'lossless'}}));
   await autoStart(page,click);await search('授权状态');await click('main [data-track=s-b] .rowPlay');
   await page.waitForFunction(()=>document.querySelector('audio').currentTime>.5&&document.querySelector('.qualityBadge').title.includes('无损'));
   const first=await audio.evaluate(a=>a.src);
   // A later buffered range is useless if a gap surrounds the playhead.
   await audio.evaluate(async a=>{
     const at=a.currentTime;
     Object.defineProperties(a,{
       currentTime:{configurable:true,value:at},readyState:{configurable:true,value:2},
       buffered:{configurable:true,value:{length:2,start:i=>i?at+10:0,end:i=>i?at+20:at+.05}}
     });
     a.dispatchEvent(new Event('waiting'));
     await new Promise(resolve=>setTimeout(resolve,1300));
     delete a.currentTime;delete a.readyState;delete a.buffered;
     a.dispatchEvent(new Event('playing'));
   });
   assert.equal(await audio.evaluate(a=>a.src),first,'leave a recovered stream playing');
   await click('#nav [data-view=library]');await click('main [data-track=s-c] .rowPlay');
   assert.equal(await audio.evaluate(a=>new URL(a.src).searchParams.get('quality')),'high','the next start remembers the underrun');
 },
 async adaptiveRefusal({page,click,search,audio}){
   await autoStart(page,click);await page.locator('[data-pref=fallback]').uncheck();
   await search('授权状态');await click('main [data-track=s-b] .rowPlay');
   await page.waitForFunction(()=>document.querySelector('audio').currentTime>.5);
   const attempts=[];
   page.on('request',r=>{if(/\/api\/(audio\/|delegate)/.test(r.url()))attempts.push(r.method())});
   await page.route('**/api/active/**',route=>route.fulfill({json:{source:'qq',failed:true,noRetry:true,reason:'limited',ref:'acbd01234567'}}));
   await audio.evaluate(freezePlayback);
   await page.locator('#notice').filter({hasText:/限流.*acbd01234567/}).waitFor({timeout:7000});
   assert.deepEqual(attempts,[],'a rate limit cannot be bypassed with a lower rendition');
 },
 async adaptiveLocked({page,click,audio}){
   await autoStart(page,click);await page.locator('[data-pref=fallback]').uncheck();
   await click('#nav [data-view=library]');await click('main [data-track=s-c] .rowPlay');
   await page.waitForFunction(()=>document.querySelector('#audio').currentTime>.5);
   const attempts=[];
   page.on('request',r=>{if(/\/api\/(audio\/|delegate)/.test(r.url()))attempts.push(r.method())});
   await page.route('**/api/active/**',r=>r.fulfill({json:{source:'netease',failed:true,noRetry:true,reason:'limited',ref:'acbd01234567'}}));
   await audio.evaluate(freezePlayback);
   await page.locator('#notice').filter({hasText:/所选音源.*acbd01234567/}).waitFor({timeout:7000});
   assert.deepEqual(attempts,[]);assert(!await page.locator('.mainPlay .loadingDots').count());
 },
 async pauseRecovery({page,search,click,audio,pick}){
   await search('授权状态');
   for(const mode of ['restart','short','refused']){
     await click('main [data-track=s-b] .rowPlay');
     await page.waitForFunction(()=>document.querySelector('#audio').currentTime>.4&&!document.querySelector('#audio').paused&&document.querySelector('.qualityBadge').title.includes('QQ'));
     if(mode==='refused')await pick('qq');
     const first=await audio.evaluate(a=>a.src),hold=Promise.withResolvers();
     const status=page.waitForRequest('**/api/active/s-b?*');
     await page.route('**/api/active/s-b?*',async route=>{
       await hold.promise;
       await route.fulfill({json:{source:'qq',...(mode==='refused'?{failed:true,noRetry:true,reason:'limited',ref:'acbd01234567'}:{failed:true,restart:true})}});
     },{times:1});
     try{
       await audio.evaluate((a,mode)=>{
         const src=a.src,short=mode==='short',key=short?'duration':'error';
         const read=Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype,key).get;
         Object.defineProperty(a,key,{configurable:true,get:()=>a.src===src?(short?20:{code:4}):read.call(a)});
         a.dispatchEvent(new Event(short?'loadedmetadata':'error'));
       },mode);
       await status;
       assert.equal(await page.locator('.mainPlay').getAttribute('aria-label'),'暂停');
       await click('.mainPlay');
       assert(await audio.evaluate((a,src)=>a.paused&&a.src===src,first),'pause must not start a manual retry');
       assert.equal(await page.locator('.mainPlay').getAttribute('aria-label'),'播放');
       if(mode==='refused'){
         await click('.mainPlay');
         assert.equal(await audio.evaluate(a=>a.src),first,'resume waits for the outstanding decision');
       }
       if(mode==='short')qqFailure='fixture-fallback';
     }finally{hold.resolve()}
     if(mode==='refused'){
       await page.locator('#notice').filter({hasText:/限流.*acbd01234567/}).waitFor();
       assert.equal(await audio.evaluate(a=>a.src),first);
       assert.equal(await page.locator('.mainPlay').getAttribute('aria-label'),'播放');
       await click('.mainPlay');
       assert.equal(await audio.evaluate(a=>new URL(a.src).searchParams.get('retry')),'manual');
     }else{
       try{
         await page.waitForFunction(src=>document.querySelector('#audio').src!==src&&document.querySelector('#audio').readyState>=1,first);
       }finally{qqFailure=false}
       assert(await audio.evaluate(a=>a.paused),'a late response must preserve pause');
       await click('.mainPlay');
     }
     await page.waitForFunction(()=>document.querySelector('#audio').currentTime>.4&&!document.querySelector('#audio').paused);
     await audio.evaluate(a=>{delete a.error;delete a.duration});
   }
 },
 async recoveryTimeout({page,search,click,audio,pick}){
   for(const manual of [false,true]){
     await search(manual?'指定音源':'授权状态');
     if(manual)await pick('qq');else await click('main [data-track=s-b] .rowPlay');
     await page.waitForFunction(()=>document.querySelector('#audio').currentTime>.4&&document.querySelector('.qualityBadge').title.includes('QQ'));
     if(manual)assert.equal(await audio.evaluate(a=>new URL(a.src).searchParams.get('retry')),'manual');
     const hold=Promise.withResolvers(),attempts=[];
     await page.route('**/api/active/s-b?*',async route=>{
       if(!manual)return route.fulfill({status:503,headers:{'Retry-After':'60'},json:{error:'稍后重试'}});
       await hold.promise;await route.abort().catch(()=>{});
     },{times:1});
     const watch=r=>{if(/\/api\/(audio\/|delegate|platform)/.test(r.url()))attempts.push(r.method())};
     page.on('request',watch);
     try{
       await audio.evaluate((a,manual)=>{
         if(manual)Object.defineProperty(navigator,'userAgent',{value:'AppleWebKit'});
         a.dispatchEvent(new Event('error'));
       },manual);
       await page.locator('#notice').filter({hasText:manual?/连接超时/:/服务暂不可用/}).waitFor({timeout:8000});
       assert.equal(await page.locator('.mainPlay').getAttribute('aria-label'),'播放');
       assert(await audio.evaluate(a=>a.paused));
       assert.deepEqual(attempts,[],'an unknown source cannot be retried or treated as an expired account');
     }finally{hold.resolve();page.off('request',watch)}
     if(!manual){await page.reload();await page.waitForSelector('#browseHome')}
   }
 },
 async shortQualityBackoff({page,search,click,audio}){
   await page.route('**/api/quality/s-b?*',r=>r.fulfill({json:{source:'qq',state:'ready',tiers:['standard','high']}}));
   await search('授权状态');await click('main [data-track=s-b] .rowPlay');
   await page.waitForFunction(()=>document.querySelector('#audio').currentTime>.4&&document.querySelector('.qualityBadge').title.includes('QQ'));
   const attempts=[];
   await audio.evaluate(a=>{
     a.addEventListener('loadedmetadata',()=>Object.defineProperty(a,'duration',{value:20,configurable:true}),{capture:true,once:true});
   });
   await page.route('**/api/active/s-b?*',async r=>{
     if(!await audio.evaluate(a=>a.duration===20))return r.continue();
     page.on('request',req=>{if(/\/api\/(audio\/|delegate|platform)/.test(req.url()))attempts.push(req.method())});
     return r.fulfill({status:429,headers:{'Retry-After':'60'},json:{error:'播放请求较多，请稍后再试'}});
   });
   await click('.qualityBadge');
   await Promise.all([page.locator('#notice').filter({hasText:/播放请求较多/}).waitFor(),chooseLevel(page,'标准')]);
   assert.deepEqual(attempts,[],'an unavailable preview check must not reopen the previous tier');
   assert(await audio.evaluate(a=>a.paused&&!a.getAttribute('src')));
 },
 async shortQualityLateDuration({page,search,pick,click,audio}){
   await scenarios.shortQualityRestored({page,search,pick,click,audio},true);
 },
 async shortQualityRestored({page,search,pick,click,audio},late=false){
   const first='[00:00]Amber room\n[00:12]Garden wall\n[00:24]White lilies';
   await page.route('**/api/quality/s-b?*',r=>r.fulfill({json:{source:'qq',state:'ready',tiers:['standard','high']}}));
   await page.route('**/api/lyrics/**',r=>r.fulfill({json:{lrc:first+(r.request().url().includes('/s-c?')?'\n[00:00]琥珀色的房间':'')}}));
   await search('授权状态');await pick('qq');
   await page.waitForFunction(()=>document.querySelector('#audio').currentTime>.4);
   await audio.evaluate(a=>{
     a.addEventListener('loadedmetadata',()=>{
       Object.defineProperty(a,'duration',{value:20,configurable:true});
       a.addEventListener('loadedmetadata',()=>{delete a.duration;window.restored=true},{capture:true,once:true});
     },{capture:true,once:true});
     const send=window.fetch;
     window.fetch=async(url,opts)=>{
       if(!window.restored||!url.startsWith('/api/active/'))return send(url,opts);
       await new Promise(resolve=>window.releaseStatus=resolve);
       const r=await send(url,opts),read=r.json.bind(r);
       r.json=async()=>{
         const data=await read();
         setTimeout(()=>window.confirmed=data.preview===false&&!data.failed,0);
         return data;
       };
       return r;
     };
   });
   await click('.qualityBadge');await chooseLevel(page,'标准');await page.keyboard.press('Escape');
   await page.waitForFunction(()=>window.releaseStatus&&document.querySelector('#audio').duration>=60);
   await click('#now .open');await page.locator('#verses button').first().waitFor();
   assert.equal(await page.locator('#verses small').count(),0,'keep the restriction until the restored stream is confirmed');
   if(late)await audio.evaluate(a=>{Object.defineProperty(a,'duration',{value:Infinity,configurable:true})});
   await page.evaluate(()=>window.releaseStatus());await page.waitForFunction(()=>window.confirmed);
   if(late){
     assert.equal(await page.locator('#verses small').count(),0,'an unknown duration is not a full track');
     await audio.evaluate(a=>{delete a.duration;a.dispatchEvent(new Event('durationchange'))});
   }
   await page.locator('#verses small').filter({hasText:'琥珀色的房间'}).waitFor({timeout:3500});
   await audio.evaluate(a=>{
     Object.defineProperty(a,'duration',{value:20,configurable:true});
     a.dispatchEvent(new Event('durationchange'));
   });
   assert.equal(await page.locator('#verses small').count(),0,'a late short duration must withdraw the supplement');
 },
 async grantBackoff({page,search,click,audio}){
   await search('授权状态');
   await page.evaluate(()=>{
     Object.defineProperty(navigator,'userAgent',{value:'AppleWebKit'});
     // Capture the visible toast before a slow media process returns control to the test.
     const notice=document.querySelector('#notice');
     window.shownNotices=[];
     new MutationObserver(()=>{
       if(!notice.hidden&&notice.getClientRects().length)window.shownNotices.push(notice.innerText);
     }).observe(notice,{attributes:true,childList:true});
   });
   let grants=0;
   await page.route('**/api/audio/s-b?*',r=>r.fulfill({status:404}));
   await page.route('**/api/active/s-b?*',r=>r.fulfill({json:{source:'qq',failed:false}}));
   await page.route('**/api/delegate?*',r=>{
     grants++;
     if(grants===2)return r.fulfill({json:{}});
     return r.fulfill({status:429,headers:{'Retry-After':'60'},json:{error:'播放请求较多，请稍后再试'}});
   });
   await click('main [data-track=s-b] .rowPlay');
   await page.waitForFunction(()=>window.shownNotices.some(text=>text.includes('播放请求较多')));
   assert.equal(grants,1);
   assert(await audio.evaluate(a=>a.paused&&!new URL(a.src).searchParams.has('retry')));
   assert.equal(await page.locator('.mainPlay').getAttribute('aria-label'),'播放');
   await click('.mainPlay');
   await page.waitForFunction(()=>window.shownNotices.some(text=>text.includes('播放服务暂不可用')));
   assert.equal(grants,2);
   assert(await audio.evaluate(a=>a.paused&&!new URL(a.src).searchParams.has('grant')));
   for(const json of [{source:['qq'],failed:false},{source:'qq'},{source:'qq',failed:false,restart:'false'}]){
     await page.evaluate(()=>{window.shownNotices=[]});
     await page.route('**/api/active/s-b?*',r=>r.fulfill({json}),{times:1});
     await click('.mainPlay');
     await page.waitForFunction(()=>window.shownNotices.length);
     assert.equal(grants,2,'a malformed status cannot authorize a new grant');
     assert(await page.evaluate(()=>window.shownNotices.some(text=>text.includes('播放服务暂不可用'))));
     assert(await audio.evaluate(a=>a.paused&&!new URL(a.src).searchParams.has('resumeOf')));
   }
 },
 async bufferingControls({page,search,click,audio}){
   await page.emulateMedia({reducedMotion:'no-preference'});
   await search('授权状态');
   const h=handoff={started:Promise.withResolvers(),release:Promise.withResolvers()};
   try{
     await click('main [data-track=s-b] .rowPlay');
     await page.waitForFunction(()=>document.querySelector('.mainPlay')?.getAttribute('aria-busy')==='true',null,{timeout:5000});
     for(const full of [false,true]){
       if(full)await click('#now .open');
       const state=await page.evaluate(()=>{
         const el=document.querySelector('.timeline .liquidRange'),line=getComputedStyle(el,'::after');
         return [document.querySelector('.mainPlay').getAttribute('aria-label'),document.querySelectorAll('.mainPlay .loadingDots i').length,
          line.backgroundImage.includes('linear-gradient'),line.animationName!=='none',getComputedStyle(el.querySelector('.rangeOrb')).opacity];
       });
       assert.deepEqual(state,['加载中，暂停',3,true,true,'0']);
       const toggle=page.locator('.mainPlay');
       if(process.env.UI_SHOTS){
         await mkdir(process.env.UI_SHOTS,{recursive:true});
         await page.waitForFunction(()=>{
           const x=parseFloat(getComputedStyle(document.querySelector('.timeline .liquidRange'),'::after').backgroundPositionX);
           return x>24&&x<66;
         });
         await page.locator('#player').screenshot({path:join(process.env.UI_SHOTS,engine+'-buffer-'+(full?'stage':'dock')+'.png')});
       }
       assert(await toggle.evaluate(b=>{
         const box=b.getBoundingClientRect(),dots=b.querySelector('.loadingDots').getBoundingClientRect();
         return Math.abs(box.x+box.width/2-dots.x-dots.width/2)<2&&getComputedStyle(b,'::before').animationName!=='turn';
       }),'only the three loading dots should be visible at the center');
     }
     await page.emulateMedia({reducedMotion:'reduce'});
     assert.equal(await page.locator('.timeline .liquidRange').evaluate(e=>getComputedStyle(e,'::after').animationName),'none');
     await click('.mainPlay');
     await page.waitForFunction(()=>document.querySelector('audio').paused&&!document.querySelector('.mainPlay [aria-hidden].loadingDots'));
     assert.equal(await page.locator('.mainPlay').getAttribute('aria-label'),'播放');
     h.release.resolve();handoff=null;
     await click('.mainPlay');
     await page.waitForFunction(()=>document.querySelector('audio').currentTime>.4);
     assert.equal(await audio.evaluate(a=>a.volume),0);
     assert.equal(await page.locator('.mainPlay').getAttribute('aria-label'),'暂停');
     assert.equal(await page.locator('.loadingDots').count(),0);
   }finally{h.release.resolve();handoff=null}
 },
 async volumeFade({page,search,click,audio}){
   await search('授权状态');await click('main [data-track=s-b] .rowPlay');
   await page.waitForFunction(()=>document.querySelector('audio').currentTime>.5&&document.querySelector('audio').readyState>=3);
   await audio.evaluate(a=>{
     const volume=Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype,'volume');
     window.samples=[];
     Object.defineProperty(a,'volume',{...volume,set(value){
       samples.push([performance.now(),value]);
       volume.set.call(this,value);
       if(volume.get.call(this)!==0)throw Error('quiet preload is required');
     }});
     const slider=document.querySelector('#volume');slider.value=74;slider.dispatchEvent(new Event('input',{bubbles:true}));
   });
   const ramp=async pause=>{
     await page.evaluate(()=>{samples.length=0;window.begin=performance.now();document.querySelector('.mainPlay').click()});
     await page.waitForFunction(pause=>document.querySelector('audio').paused===pause&&samples.length>1&&samples.at(-1)[1]===(pause?0:.74),pause,{timeout:3500})
       .catch(async err=>{console.error('volume ramp',pause,await audio.evaluate(a=>[a.paused,a.readyState,a.muted,samples.length,samples.at(-1),a.currentTime]));throw err});
     const {values,ms,level,stored}=await page.evaluate(()=>({values:samples.map(s=>s[1]),ms:samples.at(-1)[0]-begin,
       level:document.querySelector('#volume').value,stored:localStorage.getItem('dm.volume')}));
     assert(values.some(x=>x>.05&&x<.7)&&values.every((v,i)=>!i||(pause?v<=values[i-1]:v>=values[i-1])),JSON.stringify(values));
     assert(ms>=285&&ms<900,`volume ramp ${ms} ms`);assert.equal(level,'74');assert.equal(stored,'0.74');
     console.log(engine,pause?'pause':'resume',Math.round(ms),'ms',values.length,'samples');
   };
   await ramp(true);await ramp(false);
   await click('.mainPlay');
   await page.waitForFunction(()=>samples.at(-1)[1]<.71);
   await page.evaluate(()=>document.querySelector('.mainPlay').click());
   await page.waitForFunction(()=>samples.at(-1)[1]===.74);
   assert(await audio.evaluate(a=>!a.paused&&a.volume===0));
   await click('[data-do=mute]');await click('.mainPlay');
   await page.waitForFunction(()=>document.querySelector('audio').paused);
   await click('.mainPlay');await page.waitForFunction(()=>!document.querySelector('audio').paused);
   assert(await audio.evaluate(a=>a.muted&&a.volume===0));
   await click('[data-do=mute]');assert.equal(await page.locator('#volume').inputValue(),'74');
   await page.waitForFunction(()=>samples.at(-1)[1]===.74);
   await page.evaluate(()=>{
     document.querySelector('.mainPlay').click();
     document.querySelector('#controls [data-do=next]').click();
   });
   await page.waitForFunction(()=>document.querySelector('audio').currentTime>.6);
   assert(await audio.evaluate(a=>!a.paused&&samples.at(-1)[1]===.74),'old fade must not pause the next track');
 },
 async qqStarved({page,search,click,audio}){
   // Chromium can wait indefinitely on an open 206 without dispatching error.
   if(engine!=='chromium'){
     await search('授权状态');await click('main [data-track=s-b] .rowPlay');
     await page.waitForFunction(()=>document.querySelector('audio').currentTime>.4);
     const url=await audio.evaluate(a=>{a.dispatchEvent(new Event('waiting'));return a.src});
     await click('.mainPlay');await page.waitForFunction(()=>document.querySelector('audio').paused);
     assert.equal(await audio.evaluate(a=>a.src),url);return;
   }
   await click('#account [data-do=preferences]');await page.locator('[data-pref=fallback]').uncheck();
   await search('授权状态');
   stall=await readFile('starter/audio/evening.mp3');
   try{
     await click('main [data-track=s-b] .rowPlay');
     await page.waitForFunction(()=>document.querySelector('audio').currentTime>.15);
     const first=await audio.evaluate(a=>a.src);
     const stuck=await audio.evaluate(a=>new Promise(resolve=>{
       a.addEventListener('waiting',()=>resolve(a.currentTime),{once:true});
       setTimeout(()=>resolve(-1),7000);
     }));
     assert(stuck>.15,'fixture must run out of data after starting');
     await page.locator('.mainPlay .loadingDots').waitFor({timeout:2500});
     assert.equal(new URL(first).searchParams.get('fallback'),'0');
     await click('#account [data-do=preferences]');await page.locator('[data-pref=fallback]').check();
     await page.waitForFunction(({first,stuck})=>{
       const a=document.querySelector('audio');
       return a.src!==first&&!a.paused&&!a.error&&!a.seeking&&a.currentTime>stuck+.1;
     },{first,stuck},{timeout:11000});
     const next=await audio.evaluate(a=>a.src);
     assert(await audio.evaluate((a,stop)=>a.currentTime<stop+2,stuck),'resume near the saved timestamp');
     assert.equal(new URL(next).pathname,new URL(first).pathname);
     assert.notEqual(new URL(next).searchParams.get('take'),new URL(first).searchParams.get('take'));
     const events=(await app.manage({action:'overview',diagnostics:true})).diagnostics;
     const wait=events.find(e=>e.kind==='interrupted'&&e.stage==='browser');
     assert(wait?.waitMs>=6900&&wait.bufferedMs<500&&!wait.seeking);
     assert.equal(await page.locator('.mainPlay .loadingDots').count(),0);
     assert.equal(new URL(next).searchParams.get('fallback'),'0','a new preference only affects the next play');
   }finally{stall=null}
 },
 async qqPinnedRestart({page,search,click,audio,pick}){
   await search('授权状态');await click('main [data-track=s-b] .rowPlay');
   await page.waitForFunction(()=>document.querySelector('audio').currentTime>.4&&document.querySelector('.qualityBadge').title.includes('QQ'));
   const take=()=>audio.evaluate(a=>new URL(a.src).searchParams.get('take'));
   const first=await take();await pick('qq');
   assert.equal(await take(),first,'pinning the current stream does not interrupt it');
   await page.route('**/api/active/**',route=>route.fulfill({json:{source:'qq',failed:true,restart:true}}));
   await audio.evaluate(a=>a.dispatchEvent(new Event('error')));
   await page.waitForFunction(id=>new URL(document.querySelector('audio').src).searchParams.get('take')!==id,first);
   assert.equal(await audio.evaluate(a=>new URL(a.src).searchParams.get('fallback')),'0','a manual pin takes precedence over the original request');
 },
 async slowQQ({page,search,click,audio}){
   await search('授权状态');await click('main [data-track=s-b] .rowPlay');
   await page.waitForFunction(()=>document.querySelector('audio').currentTime>.3);
   await audio.evaluate(a=>a.currentTime=16);
   await page.waitForFunction(()=>!document.querySelector('audio').seeking);
   await click('.qualityBadge');
   const h=handoff={started:Promise.withResolvers(),release:Promise.withResolvers()};
   try{
     await chooseLevel(page,'标准');
     await page.waitForFunction(()=>document.querySelector('audio').src.includes('quality=standard'));
     const take=()=>audio.evaluate(a=>new URL(a.src).searchParams.get('take'));
     const first=await take();assert(first);
     await Promise.race([h.started.promise,new Promise((_,reject)=>setTimeout(()=>reject(Error('missing QQ request')),12000).unref())]);
     await audio.evaluate(a=>a.dispatchEvent(new Event('waiting')));
     await page.waitForTimeout(7350);
     // Windows WebKit can add a media grant without starting another take.
     assert.equal(await take(),first,'the pending first response still owns its full deadline');
   }finally{h.release.resolve();handoff=null}
   await page.waitForFunction(()=>{const a=document.querySelector('audio');return !a.paused&&!a.seeking&&a.currentTime>=16});
 },
 async collectionRecovery({page,click}){
   let attempts=0;
   const summaries=[];
   page.on('request',r=>{if(new URL(r.url()).pathname==='/api/diagnostics')summaries.push(r.postDataJSON())});
   await page.route('**/api/explore?*',async route=>{
     const params=new URL(route.request().url()).searchParams;
     if(params.get('op')!=='mine')return route.fallback();
     attempts++;
     if(attempts===1)return route.abort('connectionreset');
     if(attempts===2)return route.fulfill({json:{connected:true,items:[{id:'sample',title:'已恢复歌单',source:'qq',type:'playlist'}],tracks:[],warnings:[]}});
     if(attempts<=4)return route.fulfill({status:502,contentType:'text/html',body:'hidden-provider-error'});
     if(attempts===6)return route.fulfill({status:503,headers:{'Retry-After':'60'},contentType:'text/html',body:'hidden-backoff'});
     if(attempts===7)return route.fulfill({status:503,json:{error:'hidden-json-gateway'}});
     if(attempts===8)return route.fulfill({json:{connected:true,items:[{id:'ready',title:'网关恢复',source:'qq',type:'playlist'}],tracks:[]}});
     if(attempts===9)return route.fulfill({status:403,headers:{'cf-mitigated':'challenge'},contentType:'text/html',body:'hidden-challenge'});
     return route.fulfill({status:429,json:{error:'请稍后重试'}});
   });
   await page.reload();
   try{await page.getByText('已恢复歌单',{exact:true}).first().waitFor({timeout:engine==='webkit'?16000:5000})}
   catch(err){
     console.error('collection recovery',attempts,summaries,await page.locator('.browseWarning').allTextContents());throw err;
   }
   assert.equal(attempts,2);assert.equal(summaries.length,1);
   assert.equal(summaries[0].kind,'network');assert.equal(summaries[0].recovered,true);
   await page.reload();
   await page.waitForFunction(()=>/网关.*502.*[a-f0-9]{12}/.test(document.querySelector('.browseWarning')?.textContent),null,{timeout:6000});
   assert.equal(attempts,4);
   const events=(await app.manage({action:'overview',diagnostics:true})).diagnostics;
   const last=events.find(r=>r.stage==='browser'&&r.kind==='gateway');
   assert(last?.status===502&&last.op==='mine');
   assert((await page.locator('.browseWarning').first().innerText()).includes(last.ref));
   assert.doesNotMatch(JSON.stringify(summaries),/sample|hidden|https|playlist|已恢复|歌单/);
   await click('[data-do="browse:retry:mine"]');await page.getByText('请稍后重试',{exact:true}).waitFor();
   assert.equal(attempts,5);
   await page.reload();
   await page.waitForFunction(()=>document.querySelector('.browseWarning')?.textContent.includes('503'),null,{timeout:3500});
   assert.equal(attempts,6);
   await page.reload();await page.getByText('网关恢复',{exact:true}).first().waitFor({timeout:6000});assert.equal(attempts,8);
   await page.reload();await page.waitForFunction(()=>document.querySelector('.browseWarning')?.textContent.includes('验证访问'),null,{timeout:3500});
   assert.equal(attempts,9);
   assert.doesNotMatch(JSON.stringify(summaries),/hidden|sample|https|playlist/);
 },
 async cancelStart({page,search,click,audio}){
   const h=handoff={started:Promise.withResolvers(),release:Promise.withResolvers()};
   try{
     await search('授权状态');
     // Expire the former loading-label timer while the response is still pending.
     await page.evaluate(()=>{
       const schedule=window.setTimeout;
       window.setTimeout=(fn,ms,...args)=>schedule(fn,ms===25000?0:ms,...args);
     });
     await page.locator('[data-do="browse:batch:play"]').press('Enter');
     await page.waitForFunction(()=>document.querySelector('audio').src.includes('/s-b?'));
     assert.equal(await page.evaluate(()=>document.activeElement.dataset.do),'browse:cancel','keep the start control focused');
     await click('[data-do="browse:select"]');await page.keyboard.press('Escape');
     await page.locator('.browseActions button').first().focus();
     const button=page.locator('.browseActions button').first();
     assert.equal(await button.getAttribute('aria-label'),'取消加载');
     await page.keyboard.press('Enter');
     assert(await audio.evaluate(a=>a.paused&&!a.getAttribute('src')));
     assert.equal(await page.locator('.browseActions [aria-busy=true]').count(),0);
     assert.equal(await page.evaluate(()=>document.activeElement.dataset.do),'browse:batch:play');
   }finally{h.release.resolve();handoff=null}
   await audio.evaluate(a=>a.addEventListener('playing',()=>{
     window.startFeedback=document.querySelector('.browseActions button').getAttribute('aria-label');
   },{once:true}));
   await click('[data-do="browse:batch:play"]');
   await page.waitForFunction(()=>document.querySelector('audio').currentTime>.1&&window.startFeedback);
   assert.equal(await page.evaluate(()=>window.startFeedback),'已播放');

   const pending=handoff={started:Promise.withResolvers(),release:Promise.withResolvers()};
   try{
     await click('[data-do="browse:batch:play"]');
     await click('[data-do="browse:select"]');
     pending.release.resolve();
     await page.waitForFunction(()=>document.querySelector('audio').currentTime>.1);
     await page.locator('[data-track-select]').first().check();
     await click('[data-do="browse:batch:play"]');
     assert.equal(await page.locator('#batchConfirm [data-do="browse:confirm"]').innerText(),'确认播放 1 首');
   }finally{pending.release.resolve();handoff=null}
 },
 async qqPending({page,search,click,audio,pick}){
   const h=handoff={started:Promise.withResolvers(),release:Promise.withResolvers(),fail:true};
   try{
     await search('授权状态');await click('main [data-track=s-b] .rowPlay');
     const chip=page.locator('main [data-track=s-b] .sourceChip');
     assert.match(await chip.getAttribute('aria-label'),/私人/);
     assert.equal(await chip.locator('.privateTrack').count(),0);
     assert(await page.locator('main [data-track=s-b] .meta .privateTrack').isVisible(),'the lock is visible beside the artist');
     await Promise.race([h.started.promise,new Promise(done=>setTimeout(done,1800))]);
     assert((await audio.evaluate(a=>a.src)).includes('fallback=1'));
     await pick('qq');
     const pinned=await audio.evaluate(a=>a.src.includes('fallback=0'));
     assert(pinned,'a manual choice must pin the stream even before the first byte');
   }finally{h.release.resolve();handoff=null}
 },
 async qqRestoredTier({page,search,click,audio}){
   qqFailure='quality-change';probeCalls=0;
   try{
     await page.evaluate(()=>Object.defineProperty(navigator,'connection',{value:{downlink:10}}));
     await search('授权状态');await click('main [data-track=s-b] .rowPlay');
     await page.waitForFunction(()=>document.querySelector('.qualityBadge').title.includes('网易云')&&document.querySelector('audio').currentTime>.1);
     await click('.qualityBadge');await page.waitForSelector('#qualityMenu .qqHelp');
     qqFailure=false;
     await chooseLevel(page,'标准');
     await page.waitForFunction(()=>document.querySelector('.qualityBadge').title.includes('网易云')&&document.querySelector('audio').src.includes('quality=standard')&&document.querySelector('audio').currentTime>.1);
     assert.equal(await page.locator('#qualityMenu .levelStops i').count(),2,'only the verified substitute tiers');
     const take=await audio.evaluate(a=>new URL(a.src).searchParams.get('take'));
     await click('#qualityMenu [data-do=autoTier]');
     assert.equal(await audio.evaluate(a=>new URL(a.src).searchParams.get('quality')),'high','auto uses verified tiers of the active replacement');
     assert.equal(await audio.evaluate(a=>new URL(a.src).searchParams.get('take')),take);
     await page.waitForFunction(()=>document.querySelector('.qualityBadge').title.includes('网易云')&&document.querySelector('audio').currentTime>.1);
     await click('#qualityMenu [data-source-mode=audio]');
     await click('#sourcePicker [data-audio-source=qq]');
     await page.waitForFunction(()=>document.querySelector('.qualityBadge').title.includes('QQ')&&document.querySelector('audio').src.includes('fallback=0')&&document.querySelector('audio').currentTime>.1);
     await click('.qualityBadge');await page.locator('#qualityLevel').waitFor();
     assert.equal(await page.locator('#qualityMenu .qqHelp').count(),0);
     assert(await page.locator('#qualityMenu').isVisible());
     assert(!await audio.evaluate(a=>a.paused||!!a.error));
   }finally{qqFailure=false}
 },
 async qqRecovery({page,search,click,audio}){
   // This case counts a fresh probe even when another fallback ran seconds ago.
   qqFailure='fixture-recovery';probeCalls=0;
   const status=Promise.withResolvers();
   let reads=0;
   page.on('request',r=>{if(r.url().includes('/api/lyrics/s-b?'))reads++});
   await page.route('**/api/active/s-b?*',async r=>{
     if(!await audio.evaluate(a=>!!a.error))await status.promise;
     await r.continue();
   });
   try{
     await search('授权状态');await click('main [data-track=s-b] .rowPlay');
     await page.waitForFunction(()=>document.querySelector('#now .dockLine')?.textContent.includes('netease'));
     status.resolve();
     await page.waitForFunction(()=>document.querySelector('.qualityBadge').title.includes('网易云')&&document.querySelector('audio').currentTime>.1);
     await click('#now .open');
     await page.waitForFunction(()=>document.querySelector('#verses button')?.textContent.includes('netease'));
     assert.equal(reads,1,'late status must reuse the completed fallback lyrics');
     const auto=page.locator('#sourcePicker [data-choice=auto]');
     const ensureSource=async()=>{
       assert.match(await page.locator('#verses').getAttribute('aria-label'),/网易云/);
       await click('.qualityBadge');await click('#qualityMenu [data-source-mode=lyrics]');await auto.waitFor();
       assert.match(await auto.innerText(),/网易云/,'the auto entry should agree with the sung text and the active stream');
     };
     const original=await audio.getAttribute('src');
     await ensureSource();
     await click('#sourcePicker [data-lyric-source=qq]');
     await page.waitForFunction(()=>document.querySelector('#verses button')?.textContent.includes('qq'));
     assert.match(await page.locator('#verses').getAttribute('aria-label'),/QQ/);
     await click('.qualityBadge');await click('#qualityMenu [data-source-mode=lyrics]');await auto.click();
     await page.waitForFunction(()=>document.querySelector('#verses button')?.textContent.includes('netease'));
     await ensureSource();assert.equal(await audio.getAttribute('src'),original);
     await page.keyboard.press('Escape');await click('[data-do=collapse]');
     await page.locator('#stage').waitFor({state:'hidden'});
     await click('.qualityBadge');await click('#qualityMenu [data-source-mode=audio]');
     assert.equal(await page.locator('#sourcePicker [aria-pressed=true]').getAttribute('data-audio-source'),'netease');
     await page.waitForSelector('#sourcePicker [data-do="checkQQ"]');
     assert.equal(probeCalls,1);
     assert(!await audio.evaluate(a=>a.paused||!!a.error));
     assert.doesNotMatch(await page.locator('#sourcePicker').innerText(),/not-for-the-page/);
     await click('#sourcePicker [data-do="checkQQ"]');
     await page.waitForSelector('[data-do="connect:qq"]');
     const line=page.locator('.platformLine').filter({has:page.locator('[data-do="connect:qq"]')});
     assert.match(await line.innerText(),/重新扫码/);assert.match(await line.innerText(),/测试曲/);
     assert.equal(await page.locator('dialog[open]').count(),0);
     assert(!await audio.evaluate(a=>a.paused||!!a.error));
     qqFailure=false;
     await search('原源恢复');await click('main [data-track=s-b] .rowPlay');
     await page.waitForFunction(()=>document.querySelector('.qualityBadge').title.includes('QQ')&&document.querySelector('audio').currentTime>.1);
   }finally{status.resolve();qqFailure=false}
 },
 async qqLimited({page,search,pick,audio,click}){
   qqFailure='limited';probeCalls=0;limitedCalls=0;
   try{
     await search('授权状态');await click('main [data-track=s-b] .rowPlay');
     await page.waitForFunction(()=>document.querySelector('.qualityBadge').title.includes('网易云')&&document.querySelector('audio').currentTime>.3);
     assert.equal(probeCalls,0,'a rate-limited provider must not be asked to test a second recording');
     await page.reload();await page.waitForSelector('#browseHome');
     await search('指定音源');await pick('qq');
     await page.waitForFunction(()=>!!document.querySelector('audio').error);
     await page.locator('#notice').filter({hasText:'限流'}).waitFor();
     assert.match(await page.locator('#notice').innerText(),/[a-f0-9]{12}/);
     assert.equal(probeCalls,0);assert(await audio.evaluate(a=>a.src.includes('fallback=0')));
   }finally{qqFailure=false}
 },
 async qqBackoffSwitch({page,search,click,audio}){
   await search('授权状态');await click('main [data-track=s-b] .rowPlay');
   await page.waitForFunction(()=>document.querySelector('audio').currentTime>.4);
   qqFailure='limited';probeCalls=0;limitedCalls=0;
   try{
     const code=await audio.evaluate(async a=>{
       const url=new URL(a.src);url.searchParams.delete('grant');
       return (await fetch(url,{headers:{Range:'bytes=10-'}})).status;
     });
     assert.equal(code,502);
     await audio.evaluate(a=>a.dispatchEvent(new Event('error')));
     await page.waitForFunction(()=>document.querySelector('.qualityBadge').title.includes('网易云')&&document.querySelector('audio').currentTime>.5);
     assert.equal(await audio.evaluate(a=>new URL(a.src).searchParams.get('retry')),'qq');
     assert.equal(limitedCalls,1,'switch directly without retrying the refused provider');
     assert.equal(probeCalls,0);
   }finally{qqFailure=false}
 },
 async qqRejectedResume({page,search,pick,audio}){
   await search('指定音源');await pick('qq');
   await page.waitForFunction(()=>document.querySelector('audio').currentTime>.3);
   const initial=await audio.evaluate(a=>a.src);
   const hits=[];
   page.on('request',r=>{if(/\/api\/(audio\/|delegate)/.test(r.url()))hits.push(r.method())});
   await page.route('**/api/active/**',route=>route.fulfill({json:{source:'kuwo',failed:true,noRetry:true,
     reason:'denied',ref:'acab01234567'}}));
   await audio.evaluate(a=>a.dispatchEvent(new Event('error')));
   await page.locator('#notice').filter({hasText:/酷我音乐.*acab01234567/}).waitFor();
   assert(await audio.evaluate((a,initial)=>a.paused&&(!a.getAttribute('src')||a.src===initial),initial));
   assert.deepEqual(hits,[]);
 },
 async qqExpiry({page,search,pick}){
   qqFailure='fixture-expired';probeCalls=0;
   try{
     await page.route('**/api/platform',route=>route.request().postDataJSON()?.action==='playback'?
       route.fulfill({json:{bound:true,expired:true,revision:'expired-grant'}}):route.continue());
     await search('指定音源');await pick('qq');
     await page.waitForFunction(()=>/授权已失效.*扫码.*[a-f0-9]{12}/.test(document.querySelector('#notice')?.textContent));
     assert.equal(probeCalls,0);
   }finally{qqFailure=false}
 },
 async qqExact({page,search,pick,audio}){
   await page.setViewportSize({width:390,height:844});
   qqFailure='fixture-explicit';probeCalls=0;
   try{
     await search('指定音源');await pick('qq');
     await page.waitForFunction(()=>document.querySelector('audio').error);
     await page.waitForFunction(()=>/QQ 音乐.*重试.*[a-f0-9]{12}/.test(document.querySelector('#notice')?.textContent));
     const ref=(await page.locator('#notice').innerText()).match(/[a-f0-9]{12}/)[0];
     await page.locator('.qualityBadge').first().click();
     await page.locator('#qualityMenu .qqHelp').filter({hasText:'测试曲未能播放'}).waitFor();
     await page.keyboard.press('Escape');
     const rows=(await app.manage({action:'overview',diagnostics:true})).diagnostics;
     const play=rows.find(r=>r.ref===ref)?.play;
     assert(play&&rows.some(r=>r.play===play&&r.stage==='browser'&&r.mediaCode));
     assert(rows.some(r=>r.play===play&&r.op==='playback'&&r.reason==='resolve'));
     assert.doesNotMatch(await page.locator('#notice').innerText(),/授权|扫码/,'a missing stream and unresolved reference do not prove an expired grant');
     assert.doesNotMatch(await page.locator('#notice').innerText(),/同名版本/);
     assert((await audio.evaluate(a=>a.src)).includes('fallback=0'));
     assert.equal(probeCalls,1);
     const first=await audio.evaluate(a=>a.src);
     await page.locator('.mainPlay').first().click();
     await page.waitForFunction(first=>document.querySelector('audio').src!==first,first);
     await page.waitForFunction(()=>document.querySelector('audio').error);
     assert.equal(probeCalls,1,'use the recent check during a replay');
     assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   }finally{qqFailure=false}
 },
 async slowLookup({page,search,pick}){
   qqFailure='slow-lookup';probeCalls=0;
   try{
     await search('指定音源');await pick('qq');
     await page.waitForFunction(()=>/QQ 音乐.*重试.*[a-f0-9]{12}/.test(document.querySelector('#notice')?.textContent),null,{timeout:23000});
     await page.waitForTimeout(420);
     assert.equal(probeCalls,0,'a ten-second resolver failure must not start a second platform check');
     assert.match(await page.locator('#notice').innerText(),/播放地址/);
   }finally{qqFailure=false}
 },
 async shortLocal({click,page,audio}){
   await click('#nav [data-view=library]');
   await click('main [data-track="l-brief"] [data-do^="more:"]');
   assert.match(await page.locator('main [data-track="l-brief"] .meta small').innerText(),/星海/);
   assert(await page.locator('#playerMenu [data-source-mode=audio]').isVisible());
   await page.keyboard.press('Escape');await page.locator('#playerMenu').waitFor({state:'hidden'});
   await click('main [data-track="l-brief"] .rowPlay');
   await page.waitForFunction(()=>{const a=document.querySelector('audio');return a.currentTime>.1&&a.duration>0&&a.duration<60});
   await click('.qualityBadge');await click('#qualityMenu [data-source-mode=audio]');
   await click('[data-audio-source=qq]');
   await page.waitForFunction(()=>document.querySelector('audio').src.includes('/s-b?'));
   await click('.qualityBadge');await click('#qualityMenu [data-source-mode=audio]');await click('[data-audio-source=local]');
   await page.waitForFunction(()=>{const a=document.querySelector('audio');return !a.paused&&a.src.includes('/l-brief?')&&a.currentTime>.1});
   assert(await audio.evaluate(a=>a.duration<60),'short uploads are not platform previews');
 },
 async originalFailure({page,click,audio,search}){
   autoFallback=true;
   try{
     await search('切换中');await click('main [data-track=s-a] .rowPlay');
     await page.waitForFunction(()=>document.querySelector('.qualityBadge').title.includes('QQ')&&document.querySelector('audio').currentTime>.1);
     const prior=await audio.evaluate(a=>a.src);
     await click('.qualityBadge');await click('#qualityMenu [data-source-mode=audio]');await click('[data-audio-source=soda]');
     await page.waitForFunction(()=>document.querySelector('#notice').textContent.includes('原音源')||document.querySelector('audio').error);
     assert(await audio.evaluate((a,prior)=>a.src===prior&&!a.error&&!a.paused,prior),'reselecting the failed primary must leave the playing alternative intact');
     await click('.mainPlay');
     await audio.evaluate(a=>a.currentTime=15);await page.waitForFunction(()=>!document.querySelector('audio').seeking);
     await click('.qualityBadge');await click('#qualityMenu [data-source-mode=audio]');await click('[data-audio-source=soda]');
     await page.waitForFunction(()=>{const a=document.querySelector('audio');return a.src.includes('fallback=1')&&a.paused&&a.readyState>=2&&!a.seeking&&document.querySelector('.qualityBadge').title.includes('QQ')});
     assert(!new URL(await audio.evaluate(a=>a.src)).searchParams.has('retry'),'recovery must not throw away the prior stream');
     await page.waitForFunction(()=>{const a=document.querySelector('audio');return !a.error&&a.paused&&a.readyState>=2&&Math.abs(a.currentTime-15)<.5});
     assert.equal(searchCalls,1,'automatic recovery must reuse the original successful match');
     await click('#tools [data-do=queue]');
     assert.equal(await page.locator('#queue .track').first().getAttribute('data-track'),'s-a');
   }finally{autoFallback=false}
 },
 async collapseLyrics({page,click,search,pick}){
   await search('快速切换');await pick('soda');await click('#now .open');
   await page.waitForFunction(()=>document.querySelector('#verses .active')?.textContent.includes('soda'));
   gate={started:Promise.withResolvers(),hold:Promise.withResolvers()};
   try{
     await click('.qualityBadge');await click('#qualityMenu [data-source-mode=lyrics]');await click('[data-lyric-source=netease]');
     await Promise.race([gate.started.promise,new Promise((_,reject)=>setTimeout(()=>reject(Error('missing delayed request')),7000).unref())]);
     await click('[data-do=collapse]');
   }finally{gate.hold.resolve();gate=null}
   await click('#now .open');await page.waitForSelector('#verses .active');
   assert.match(await page.locator('#verses .active').textContent(),/netease/,'closing a view must not forget the requested provider');
 },
 async interrupt({page,audio,click,search,pick}){
   await search('切换中');await pick('soda');
   await page.waitForFunction(()=>document.querySelector('audio').currentTime>.15);
   for(const action of ['fail','pause','next','rebind']){
     if(action==='rebind'){await click('main .sourceChip');await click('[data-audio-source=soda]')}
     await page.waitForFunction(()=>{const a=document.querySelector('audio');return !a.paused&&!a.seeking&&a.readyState>=2&&a.currentTime>.1});
     const previous=await audio.evaluate(a=>({time:a.currentTime,src:a.src}));
     const job=handoff={started:Promise.withResolvers(),release:Promise.withResolvers(),fail:action==='fail'};
     try{
       await click('.qualityBadge');await click('#qualityMenu [data-source-mode=audio]');
       await click('#sourcePicker [data-audio-source=qq]');
       await Promise.race([job.started.promise,new Promise((_,reject)=>setTimeout(()=>reject(Error('missing handover request '+action)),engine==='webkit'?26000:13000).unref())]);
       if(action==='pause'){
         await click('.mainPlay');await page.waitForFunction(()=>document.querySelector('audio').paused);
         previous.pauseAt=await audio.evaluate(a=>a.currentTime);
       }
       if(action==='next')await click('[data-do=next]');
       if(action==='rebind')await page.evaluate(()=>window.dispatchEvent(new StorageEvent('storage',{key:'dm.platformChange',newValue:'updated'})));
       job.release.resolve();
       if(action==='fail'){
         await page.waitForFunction(()=>document.querySelector('#notice').textContent.includes('继续使用原音源'));
         assert(await audio.evaluate((a,p)=>!a.paused&&a.src===p.src&&a.currentTime>=p.time,previous));
       }else if(action==='pause'){
         await page.waitForFunction(()=>{const a=document.querySelector('audio');return a.paused&&a.src.includes('/s-b?')&&!a.seeking});
         const landed=await audio.evaluate(a=>a.currentTime);
         assert(Math.abs(landed-previous.pauseAt)<.5,JSON.stringify({pauseAt:previous.pauseAt,landed}));
         await click('.mainPlay');await page.waitForFunction(()=>!document.querySelector('audio').paused);
         await pick('soda');await page.waitForFunction(()=>document.querySelector('audio').src.includes('/s-a?'));
       }else if(action==='next'){
         await page.waitForTimeout(300);
         assert(!await audio.evaluate(a=>a.src.includes('/s-b?')),'a cancelled candidate cannot replace the next song');
       }else{
         await page.waitForTimeout(300);
         assert.equal(await audio.getAttribute('src'),null);
         assert.equal(await page.locator('.sourceChip').count(),0);
         assert(await page.locator('#sourcePicker').isHidden());
       }
     }finally{job.release.resolve();handoff=null}
   }
 },
 async expand({page,click}){
   await page.fill('#query','新候选');await page.press('#query','Enter');
   await page.waitForSelector('main [data-track=s-a]');
   await click('main [data-do="more:s-a"]');await click('#playerMenu [data-source-mode=audio]');
   await click('#sourcePicker [data-audio-source=qq]');
   assert.equal(await page.locator('main .track').first().getAttribute('data-track'),'s-b','a new match must be the selected row');
   await click('[data-do="browse:select"]');
   assert.equal(await page.locator('input[data-track-select]').first().getAttribute('data-track-select'),'s-b');
 },
 async rebind({page,click,search}){
   let stale=0;
   const misses=async route=>{
     stale++;
     return route.fulfill({status:404,json:{error:'请重新打开这首歌。'}});
   };
   await page.route('**/api/explore?op=match*',misses);
   await click('#nav [data-view=library]');
   await click('main [data-track=s-b] [data-do^="more:"]');
   await click('#playerMenu [data-source-mode=audio]');
   await page.locator('#sourcePicker .matchNote button').waitFor();
   assert.equal(await page.locator('#sourcePicker .matchNote button').innerText(),'重新搜索');
   await click('#sourcePicker .matchNote button');
   await page.locator('main .browseTitle').waitFor();
   assert.equal(stale,1);assert.match(await page.locator('main .browseTitle').innerText(),/月光曲/);
   await page.unroute('**/api/explore?op=match*',misses);
   await search('受限');await click('.browseFilter');await click('[data-discovery-filter=short]');
   await page.waitForSelector('main .sourceChip');
   await click('#nav [data-view=library]');
   const saved=page.locator('main .track[data-track=s-a]');
   await saved.locator('.previewTag').waitFor();
   await page.evaluate(()=>window.dispatchEvent(new StorageEvent('storage',{key:'dm.platformChange',newValue:'updated'})));
   assert.equal(await saved.locator('.previewTag').count(),0,'a new binding must not reuse the prior preview projection');
   await saved.locator('[data-do^="more:"]').click();
   assert.equal(await page.locator('#playerMenu [data-do^="download:"]').count(),1);
 },
 async lateLike({page,click,search}){
   await search('新收藏');await click('.browseFilter');await click('[data-discovery-filter=short]');
   const row=page.locator('[data-track=s-new]');
   await row.locator('.previewTag').waitFor();
   const delay=Promise.withResolvers(),start=Promise.withResolvers();
   await page.route('**/api/track',async r=>{
     start.resolve();await delay.promise;
     return r.fulfill({json:{ok:true,preview:false}});
   });
   await click('[data-do="like:s-new"]');await start.promise;
   await page.evaluate(()=>window.dispatchEvent(new StorageEvent('storage',{key:'dm.platformChange',newValue:'updated'})));
   delay.resolve();await page.waitForFunction(()=>document.querySelector('#notice').textContent.includes('已添加'));
   await click('#nav [data-view=library]');await row.waitFor();
   assert.equal(await row.locator('.previewTag').count(),0,'a late like uses the saved flag after a binding change');
 },
 async entry({page,click,audio}){
   for(const method of ['timeline','line','edge']){
     if(method==='edge'){
       await click('#account [data-do=preferences]');await click('[data-do="tab:appearance"]');
       await page.locator('[data-pref=coverProgress]').check();
       await click('#nav [data-view=home]');
     }
     await click('.qualityBadge');await click('#qualityMenu [data-source-mode=audio]');
     const prior=await page.locator('#sourcePicker [aria-pressed=true]').getAttribute('data-audio-source');
     const next=prior==='soda'?'qq':'soda';
     await click('[data-audio-source='+next+']');
     assert.equal(await audio.getAttribute('src'),null);
     if(method==='timeline')await page.locator('#seek').evaluate(e=>{e.value='360';e.dispatchEvent(new Event('input'))});
     else{
       await click('#now .open');await page.waitForSelector('#verses button');
       if(method==='line')await click('#verses button:nth-child(2)');
       else{await page.locator('.edgeSeek').focus();await page.keyboard.press('ArrowRight')}
     }
     await page.waitForFunction(()=>document.querySelector('audio').currentTime>3);
     const target=await audio.evaluate(a=>new URL(a.src).searchParams.get('fallback'));
     assert.equal(target,'0',method+' must request the selected source');
     await page.reload({waitUntil:'domcontentloaded',timeout:60000});await page.waitForSelector('#browseHome');
   }
 },
 async pendingStandbyLyrics({page,click,audio}){
   const hold=Promise.withResolvers(),calls=[];
   await page.route('**/api/lyrics/**',async r=>{
     calls.push(new URL(r.request().url()).pathname);
     await hold.promise;
     await r.fulfill({json:{lrc:'[00:00]清晨的窗户'}});
   });
   const pending=page.waitForRequest(r=>r.url().includes('/api/lyrics/'));
   try{
     await click('#now .open');await pending;
     assert.equal(await audio.getAttribute('src'),null);
     // Hold the reply across the play action, independently of decoder startup.
     await page.locator('.mainPlay').first().evaluate(button=>button.click());
     await page.waitForFunction(()=>document.querySelector('audio').hasAttribute('src'));
   }finally{hold.resolve()}
   await page.waitForFunction(()=>document.querySelector('audio').currentTime>.15);
   await page.locator('#verses .active').waitFor();
   assert.equal(await page.locator('#verses .active').textContent(),'清晨的窗户');
   assert.equal(calls.length,1,'starting the same recording must reuse the pending lyrics');
 },
 async plainStandbyLyrics({page,click}){
   let calls=0;
   await page.route('**/api/lyrics/**',r=>{calls++;return r.fulfill({json:{lrc:'无时间轴的文字'}})});
   await click('#now .open');await page.getByText('无时间轴的文字',{exact:true}).waitFor();
   await click('.mainPlay');await page.waitForFunction(()=>document.querySelector('audio').currentTime>.15);
   assert.equal(await page.locator('#verses p').textContent(),'无时间轴的文字');
   assert.equal(calls,1);
 },
 async busyStandbyLyrics({page,click,audio}){
   await disableDockLyrics(page,click);
   let calls=0;
   await page.route('**/api/lyrics/**',r=>{
     calls++;
     return r.fulfill({status:503,headers:{'Retry-After':'600'},json:{error:'稍后重试'}});
   });
   await click('#now .open');await page.getByText(/歌词服务繁忙/).waitFor();
   await audio.evaluate(a=>{
     window.seeks=0;a.addEventListener('seeking',()=>window.seeks++);
     const now=Date.now();Date.now=()=>now+240000;
   });
   await click('.mainPlay');await page.waitForFunction(()=>document.querySelector('audio').currentTime>.3);
   await click('[data-do=collapse]');await click('#now .open');
   assert.equal(calls,1,'respect the full retry window across the first play');
   assert.equal(await page.evaluate(()=>window.seeks),0,'starting from zero needs no seek');
   await page.evaluate(()=>{const now=Date.now();Date.now=()=>now+380000});
   await click('[data-do=collapse]');await click('#now .open');
   await page.getByText(/歌词服务繁忙/).waitFor();
   assert.equal(calls,2,'reopening after the retry window allows a fresh lookup');
 },
 async plainRetry({page,click,search}){
   const requests=[];
   await page.route('**/api/lyrics/**',r=>{
     requests.push(new URL(r.request().url()).pathname.split('/').pop());
     if(requests.length===1)return r.fulfill({json:{lrc:'先保留无时间轴的文字'}});
     if(requests.length<=3)return r.fulfill({status:503,headers:{'Retry-After':'60'},json:{}});
     return r.fulfill({json:{lrc:'[00:00]同步文字'}});
   });
   await search('补齐译文');await click('main [data-track=s-b] .rowPlay');await click('#now .open');
   const text=page.locator('#verses p').filter({hasText:'先保留无时间轴的文字'});
   const reopen=async(ms=0)=>{
     await click('[data-do=collapse]');
     await page.evaluate(t=>{const now=Date.now();Date.now=()=>now+t},ms);
     await click('#now .open');
   };
   await text.waitFor();await reopen();await text.waitFor();
   assert.deepEqual(requests,['s-b','s-c']);
   await reopen(61000);await page.locator('#notice').filter({hasText:'歌词服务繁忙'}).waitFor({timeout:3000});
   await reopen();await text.waitFor();
   assert.deepEqual(requests,['s-b','s-c','s-b'],'keep the text and respect a renewed hold');
   await reopen(61000);await page.locator('#verses button').filter({hasText:'同步文字'}).waitFor({timeout:3000});
   assert.deepEqual(requests,['s-b','s-c','s-b','s-b']);
 },
 async lyricUpstreamDenied({page,click,search}){
   lyricBusy={calls:[],source:'qq',status:401};
   try{
     await search('授权状态');
     const response=page.waitForResponse(r=>r.url().includes('/api/lyrics/s-b?'));
     await click('main [data-track=s-b] .rowPlay');await click('#now .open');
     const reply=await response;
     assert.equal(reply.status(),502);assert.doesNotMatch(await reply.text(),/private detail/);
     await page.locator('#verses .active').waitFor();
     assert.deepEqual(lyricBusy.calls,['qq','netease']);
     assert(await page.locator('main .sourceChip').count());
   }finally{lyricBusy=null}
 },
 async translatedGroup({page,click,search,audio}){
   const original='[00:00]The paper boat\n[00:11]Night at the pier\n[00:22]Three windows';
   const paired=original+'\n[00:00]纸船\n[00:10.50]作词：示例\n[00:11]夜晚的码头\n[00:22]三扇窗';
   const full=original+'\n[00:34]The lighthouse\n[00:45]Summer rain\n[00:55]The last tram';
   const requests=[],hold=Promise.withResolvers();
   await page.route('**/api/lyrics/**',async r=>{
     const id=new URL(r.request().url()).pathname.split('/').pop();
     requests.push(id);
     if(id==='s-c')await hold.promise;
     await r.fulfill({json:{lrc:id==='s-c'?paired:full,source:id==='s-c'?'netease':'qq'}});
   });
   await search('授权状态');await click('main [data-track=s-b] .rowPlay');
   await page.waitForFunction(()=>document.querySelector('#now .dockLine').textContent.includes('paper boat'));
   assert.deepEqual(requests,['s-b'],'the single-line dock needs only the current lyrics');
   const stream=await audio.evaluate(a=>a.src);
   await click('#now .open');
   await page.locator('#verses .active').waitFor();
   assert.equal(await page.locator('#verses .active').textContent(),'The paper boat','show the original immediately');
   hold.resolve();
   await page.waitForSelector('#verses .active small',{timeout:5000});
   assert.equal(await page.locator('#verses .active small').textContent(),'纸船');
   assert.equal(await page.locator('#verses').getAttribute('aria-label'),'歌词 · QQ 音乐 · 译文来自网易云音乐');
   assert.equal(await page.locator('#verses button').count(),6,'a truncated alternate must not remove any seek targets');
   assert.equal(await page.locator('#verses button').last().textContent(),'The last tram');
   assert.deepEqual(requests,['s-b','s-c']);
   await click('.qualityBadge');await click('#qualityMenu [data-source-mode=lyrics]');await click('[data-lyric-source=qq]');
   await page.waitForFunction(()=>document.querySelector('#verses')?.getAttribute('aria-label')==='歌词 · QQ 音乐');
   await click('[data-do=collapse]');await click('#now .open');
   assert.equal(await page.locator('#verses small').count(),0,'respect manual selection');
   assert.deepEqual(requests,['s-b','s-c','s-b']);
   assert.equal(await audio.evaluate(a=>a.src),stream);
 },
 async translatedPinnedDock({page,click,search,audio}){
   const first='[00:00]The paper boat\n[00:25]A blue doorway\n[00:50]Three windows';
   const requests=[];
   await page.route('**/api/lyrics/**',r=>{
     const id=new URL(r.request().url()).pathname.split('/').pop();
     requests.push(id);
     return r.fulfill({json:id==='s-c'?{lrc:first+'\n[00:00]纸船',source:'netease'}:{lrc:first,source:'qq'}});
   });
   await search('授权状态');await click('#nav [data-view=library]');await click('main [data-track=s-c] .rowPlay');
   await click('#now .open');await page.waitForSelector('#verses .active small');
   await click('.qualityBadge');await click('#qualityMenu [data-source-mode=lyrics]');await click('[data-lyric-source=qq]');
   await page.waitForFunction(()=>document.querySelector('#verses')?.getAttribute('aria-label')==='歌词 · QQ 音乐');
   await click('[data-do=collapse]');await click('#account [data-do=preferences]');await click('[data-do="tab:appearance"]');
   await page.getByRole('combobox',{name:'歌词显示'}).click();
   await page.getByRole('option',{name:'仅译文',exact:true}).click();
   await click('#nav [data-view=library]');await click('main [data-track=s-b] .rowPlay');
   await page.waitForFunction(()=>document.querySelector('#now .dockLine').textContent==='纸船');
   const count=requests.length;
   await click('main [data-track=s-c] .rowPlay');
   await page.waitForFunction(()=>document.querySelector('audio').currentTime>.1);
   assert.match(await audio.getAttribute('src'),/\/s-c\?/);
   assert.equal(await page.locator('#now .dockLine').textContent(),'The paper boat','pinned lyrics must not inherit automatic translations');
   assert.equal(requests.length,count,'reuse the pinned original');
 },
 async translatedPinnedProvider({page,click,search}){
   const requests=[];
   page.on('request',r=>{
     const u=new URL(r.url());
     if(u.pathname==='/api/lyrics/s-b')requests.push(u.searchParams.get('fallback'));
   });
   await search('授权状态');await click('#nav [data-view=library]');await click('main [data-track=s-c] .rowPlay');
   await click('#now .open');
   await page.waitForFunction(()=>document.querySelector('#verses button')?.textContent.includes('netease 起点'));
   await click('.qualityBadge');await click('#qualityMenu [data-source-mode=lyrics]');await click('[data-lyric-source=qq]');
   await page.waitForFunction(()=>document.querySelector('#verses button')?.textContent.includes('qq 起点'));
   await click('[data-do=collapse]');
   qqFailure='fixture-fallback';
   try{
     await click('main [data-track=s-b] .rowPlay');
     await page.waitForFunction(()=>document.querySelector('.qualityBadge').title.includes('网易云')&&
       document.querySelector('#now .dockLine').textContent==='netease 起点');
   }finally{qqFailure=false}
   const count=requests.length;
   await click('main [data-track=s-c] .rowPlay');
   await page.waitForFunction(()=>document.querySelector('audio').src.includes('/s-c?')&&
     document.querySelector('audio').currentTime>.1&&document.querySelector('#now .dockLine')?.textContent);
   assert.equal(await page.locator('#now .dockLine').textContent(),'qq 起点','the substitute must not pass for the pinned provider');
   assert.deepEqual(requests.slice(count),['0']);
 },
 async translatedAlternates({page,click,search,audio}){
   const lrc='[00:00]Yellow desk\n[00:12]Four blank cards\n[00:24]Glass jar\n[00:34]Tulips';
   const replies={'s-b':lrc+'\n[00:00]原有译文\n[00:12]A second voice',
     's-c':lrc.replaceAll('[00:','[01:')+'\n[01:12]错版',
     's-alt':lrc+'\n[00:00]不能覆盖\n[00:12]四张空白卡片\n[00:24]玻璃罐'};
   const requests=[];
   await page.route('**/api/lyrics/**',r=>{
     const id=new URL(r.request().url()).pathname.split('/').pop();
     requests.push(id);return r.fulfill({json:{lrc:replies[id]}});
   });
   await search('补齐译文');await click('main [data-track=s-b] .rowPlay');await click('#now .open');
   await page.waitForFunction(()=>document.querySelector('#verses')?.ariaLabel?.includes('译文来自酷狗音乐'),null,{timeout:5000});
   assert.deepEqual(await page.locator('#verses button').allTextContents(),
     ['Yellow desk原有译文','Four blank cards四张空白卡片A second voice','Glass jar玻璃罐','Tulips']);
   await click('[data-do=collapse]');await click('#now .open');
   assert.deepEqual(requests,['s-b','s-c','s-alt']);
   assert.match(await audio.getAttribute('src'),/\/s-b\?/);
 },
 async translatedLateGroup({page,click,audio}){
   const first='[00:00]Green door\n[00:12]Garden wall\n[00:24]White lilies';
   const requests=[];
   await page.route('**/api/lyrics/**',r=>{
     const id=new URL(r.request().url()).pathname.split('/').pop();
     requests.push(id);return r.fulfill({json:{lrc:id==='s-c'?first+'\n[00:00]绿门':first}});
   });
   let searches=0;
   page.on('request',r=>{if(r.url().includes('/api/explore?op=match'))searches++});
   await click('#nav [data-view=library]');await click('main [data-track=s-b] .rowPlay');await click('#now .open');
   await page.locator('#verses .active').waitFor();
   assert.deepEqual(requests,['s-b']);assert.equal(searches,0);
   await click('.qualityBadge');await click('#qualityMenu [data-source-mode=lyrics]');
   await page.waitForSelector('[data-lyric-source=netease]');
   await page.waitForSelector('#verses .active small',{timeout:4000});
   assert.equal(await page.locator('#verses .active small').textContent(),'绿门');
   assert.deepEqual(requests,['s-b','s-c']);assert.equal(searches,1);
   assert.match(await audio.getAttribute('src'),/\/s-b\?/);
 },
 async translatedBudget({page,click,search,audio}){
   const first='[00:00]Green door\n[00:12]Garden wall\n[00:24]White lilies';
   const requests=[],hold=Promise.withResolvers(),budgets=[];
   await page.route('**/api/lyrics/**',async r=>{
     const url=new URL(r.request().url()),id=url.pathname.split('/').pop();
     budgets.push(url.searchParams.get('supplementMs'));
     requests.push(id);
     if(id==='s-c'){await hold.promise;return r.abort().catch(()=>{})}
     return r.fulfill({json:{lrc:id==='s-alt'?first+'\n[00:00]绿门':first}});
   });
   await page.evaluate(()=>Object.defineProperty(navigator,'connection',{value:Object.assign(new EventTarget(),{effectiveType:'2g'})}));
   await search('补齐译文');await click('main [data-track=s-b] .rowPlay');await click('#now .open');
   await page.locator('#verses .active').waitFor();
   assert.deepEqual(requests,['s-b']);
   const url=await audio.getAttribute('src');
   try{
     await click('[data-do=collapse]');
     await page.evaluate(()=>{navigator.connection.effectiveType='4g';navigator.connection.saveData=true});
     await click('#now .open');await click('[data-do=collapse]');assert.deepEqual(requests,['s-b']);
     await page.evaluate(()=>{navigator.connection.saveData=false});
     await click('#now .open');
     await page.waitForSelector('#verses .active small',{timeout:5000});
     assert.equal(await page.locator('#verses .active small').textContent(),'绿门');
     assert.deepEqual(requests,['s-b','s-c','s-alt']);
     assert.equal(budgets[0],null);
     assert(budgets[1]<=1900&&budgets.slice(1).every(ms=>Number.isInteger(Number(ms))&&ms>0&&ms<=3800),budgets);
     assert.equal(await audio.getAttribute('src'),url);
   }finally{hold.resolve()}
 },
 async translatedExpired({page,click,search}){
   const first='[00:00]Green door\n[00:12]Garden wall\n[00:24]White lilies';
   const requests=[];
   await page.route('**/api/lyrics/**',r=>{
     const id=new URL(r.request().url()).pathname.split('/').pop();
     requests.push(id);
     return r.fulfill({json:{lrc:first+(id==='s-c'?'\n[00:00]绿门':'')}});
   });
   await page.evaluate(()=>{
     const json=Response.prototype.json;
     Response.prototype.json=async function(){
       const value=await json.call(this);
       if(this.url.includes('/api/lyrics/s-c?')){
         // The tab resumes after the deadline, before its timer can run.
         const now=performance.now.bind(performance);
         performance.now=()=>now()+4000;
         setTimeout(()=>window.returnedLyrics=true,0);
       }
       return value;
     };
   });
   await search('补齐译文');await click('main [data-track=s-b] .rowPlay');await click('#now .open');
   await page.waitForFunction(()=>window.returnedLyrics);
   assert.deepEqual(await page.locator('#verses button').allTextContents(),['Green door','Garden wall','White lilies']);
   assert.deepEqual(requests,['s-b','s-c']);
 },
 async translatedBusyBody({page,click,search}){
   await page.evaluate(()=>{
     const send=window.fetch;
     window.lyricRequests=[];
     window.fetch=(url,opts)=>{
       if(!String(url).startsWith('/api/lyrics/'))return send(url,opts);
       const id=url.split('?')[0].split('/').pop();
       window.lyricRequests.push(id);
       if(id!=='s-c')return Promise.resolve(Response.json({lrc:'[00:00]Blue glass\n[00:10]A glass door\n[00:20]A small key'}));
       const body=new ReadableStream({
         start(stream){
           stream.enqueue(new TextEncoder().encode('{'));
           opts.signal.addEventListener('abort',()=>{stream.error(opts.signal.reason);window.busyDone=true},{once:true});
         },
         cancel(){window.busyDone=true}
       });
       return Promise.resolve(new Response(body,{status:503,headers:{'Content-Type':'application/json','Retry-After':'60'}}));
     };
   });
   await search('补齐译文');await click('main [data-track=s-b] .rowPlay');await click('#now .open');
   await page.waitForFunction(()=>window.busyDone);
   await click('[data-do=collapse]');await click('#now .open');
   assert.deepEqual(await page.evaluate(()=>window.lyricRequests),['s-b','s-c'],'honor Retry-After even when the JSON body stalls');
   assert.equal(await page.locator('#verses button').first().textContent(),'Blue glass');
 },
 async translatedRateLimit({page,click,search,audio}){
   await disableDockLyrics(page,click);
   const first='[00:00]Blue glass\n[00:10]A glass door\n[00:20]A small key';
   const requests=[];
   await page.route('**/api/lyrics/**',r=>{
     const id=new URL(r.request().url()).pathname.split('/').pop();
     requests.push(id);
     if(id==='s-c'&&requests.length===2)return r.fulfill({status:429,headers:{'Retry-After':'60'},json:{error:'请稍后重试'}});
     if(id==='s-c')return r.fulfill({json:{lrc:first+'\n[00:00]蓝色玻璃'}});
     return r.fulfill({json:{lrc:first}});
   });
   await search('补齐译文');await click('main [data-track=s-b] .rowPlay');
   const limited=page.waitForResponse(r=>r.status()===429&&r.url().includes('/api/lyrics/s-c?'));
   await click('#now .open');assert.equal(await (await limited).headerValue('retry-after'),'60');
   await click('[data-do=collapse]');await click('#now .open');await page.locator('#verses .active').waitFor();
   const firstLine=await page.locator('#verses button').first().elementHandle();
   const take=await audio.evaluate(a=>new URL(a.src).searchParams.get('take'));
   await page.route('**/api/active/**',r=>r.fulfill({json:{source:'qq',failed:true,restart:true}}),{times:1});
   await audio.evaluate(a=>a.dispatchEvent(new Event('error')));
   await page.waitForFunction(take=>{
     const a=document.querySelector('audio');
     return new URL(a.src).searchParams.get('resumeOf')===take&&!a.paused&&a.currentTime>.1;
   },take);
   assert(await firstLine.evaluate(el=>el.isConnected),'restarting the same recording must keep its original lines');
   assert.deepEqual(requests,['s-b','s-c'],'a busy lyric endpoint must not trigger another automatic lookup');
   if(!await audio.evaluate(a=>new URL(a.src).searchParams.has('grant'))){
     // Exercise a first grant after playback starts, even on a decoder that sends cookies.
     await page.waitForFunction(()=>document.querySelector('.qualityBadge').title.includes('QQ')&&document.querySelector('audio').readyState>=3&&!document.querySelector('audio').seeking);
     await page.evaluate(()=>Object.defineProperty(navigator,'userAgent',{value:'AppleWebKit'}));
     await page.route('**/api/audio/s-b?*',r=>{
       const url=new URL(r.request().url());url.searchParams.delete('grant');
       return r.continue({url:url.href});
     });
     await audio.evaluate(a=>a.dispatchEvent(new Event('error')));
     await page.waitForFunction(()=>{
       const a=document.querySelector('audio');return a.src.includes('grant=')&&!a.paused&&a.currentTime>.1;
     });
     assert(await firstLine.evaluate(el=>el.isConnected),'a first grant on the same recording must preserve lyrics');
     assert.deepEqual(requests,['s-b','s-c'],'a transport change must preserve Retry-After');
   }
   await click('[data-do=collapse]');
   await page.evaluate(()=>{const now=Date.now();Date.now=()=>now+61000});
   await click('#now .open');await page.getByText('蓝色玻璃',{exact:true}).first().waitFor({timeout:4000});
   assert.deepEqual(requests,['s-b','s-c','s-c'],'reopening after Retry-After retries only the missing translation');
 },
 async translatedManualRetry({page,click,search}){
   const first='[00:00]Blue glass\n[00:10]A glass door\n[00:20]A small key';
   const requests=[];
   await page.route('**/api/lyrics/**',r=>{
     const id=new URL(r.request().url()).pathname.split('/').pop();
     requests.push(id);
     if(id==='s-c'&&requests.length===2)return r.fulfill({status:503,headers:{'Retry-After':'60'},json:{}});
     return r.fulfill({json:{lrc:id==='s-c'?first+'\n[00:00]蓝色玻璃':first}});
   });
   await page.evaluate(()=>Object.defineProperty(navigator,'connection',{value:Object.assign(new EventTarget(),{saveData:true})}));
   await search('授权状态');await click('main [data-track=s-b] .rowPlay');await click('#now .open');
   await page.locator('#verses .active').waitFor();
   await click('.qualityBadge');await click('#qualityMenu [data-source-mode=lyrics]');await click('[data-lyric-source=netease]');
   await page.locator('#notice').filter({hasText:'歌词服务繁忙'}).waitFor();
   await click('[data-do=collapse]');await page.evaluate(()=>{navigator.connection.saveData=false});
   await click('#now .open');await click('[data-do=collapse]');
   assert.deepEqual(requests,['s-b','s-c'],'a manual retry window must also hold automatic translations');
   assert.equal(await page.locator('#verses button').first().textContent(),'Blue glass');
   await page.evaluate(()=>{const now=Date.now();Date.now=()=>now+61000});
   await click('#now .open');await page.locator('#verses small').waitFor({timeout:4000});
   assert.deepEqual(requests,['s-b','s-c','s-b','s-c']);
 },
 async translatedSecondRetry({page,click,search,audio}){
   const first='[00:00]Blue house\n[00:10]Bright sun\n[00:20]Small garden';
   const requests=[];
   await page.route('**/api/lyrics/**',r=>{
     const id=new URL(r.request().url()).pathname.split('/').pop();
     requests.push(id);
     if(id!=='s-alt')return r.fulfill({json:{lrc:first}});
     if(requests.length===3)return r.fulfill({status:503,headers:{'Retry-After':'60'},json:{}});
     return r.fulfill({json:{lrc:first+'\n[00:00]蓝房子'}});
   });
   await page.route('**/api/quality/s-b?*',r=>r.fulfill({json:{source:'qq',state:'preview',tiers:[]}}));
   await search('补齐译文');
   const limited=page.waitForResponse(r=>r.status()===503&&r.url().includes('/api/lyrics/s-alt?'));
   await click('#now .open');assert.equal(await (await limited).headerValue('retry-after'),'60');
   await click('.qualityBadge');await page.locator('#qualityMenu').filter({hasText:'试听'}).waitFor();
   assert.equal(await audio.getAttribute('src'),null);
   await page.keyboard.press('Escape');await click('.mainPlay');
   await page.waitForFunction(()=>document.querySelector('audio').currentTime>.1);
   await click('[data-do=collapse]');await click('#now .open');
   assert.deepEqual(requests,['s-b','s-c','s-alt']);
   await click('[data-do=collapse]');
   await page.evaluate(()=>{const now=Date.now();Date.now=()=>now+61000});
   await click('#now .open');await page.locator('#verses small').waitFor({timeout:4000});
   assert.deepEqual(requests,['s-b','s-c','s-alt','s-alt']);
 },
 async translatedPause({page,click,search}){
   const first='[00:00]Blue house\n[00:10]Bright sun\n[00:20]Small garden';
   const requests=[],hold=Promise.withResolvers();
   await page.route('**/api/lyrics/**',async r=>{
     const id=new URL(r.request().url()).pathname.split('/').pop();
     requests.push(id);
     if(id==='s-c')await hold.promise;
     return r.fulfill({json:{lrc:id==='s-alt'?first+'\n[00:00]蓝房子':first}});
   });
   await search('补齐译文');await click('main [data-track=s-b] .rowPlay');
   const pending=page.waitForRequest(r=>r.url().includes('/api/lyrics/s-c?'));
   const reply=page.waitForResponse(r=>r.url().includes('/api/lyrics/s-c?'));
   try{await click('#now .open');await pending;await click('[data-do=collapse]')}
   finally{hold.resolve()}
   await (await reply).finished();await page.waitForTimeout(120);
   assert.deepEqual(requests,['s-b','s-c']);
   await click('#now .open');await page.locator('#verses small').waitFor({timeout:3500});
   assert.deepEqual(requests,['s-b','s-c','s-alt'],'resume at the untried provider');
 },
 async translatedStallPreview({page,click,search,audio}){
   const first='[00:00]Green door\n[00:12]Garden wall\n[00:12]原有译文\n[00:24]White lilies';
   await page.route('**/api/lyrics/**',r=>r.fulfill({json:{lrc:first+(r.request().url().includes('/s-c?')?'\n[00:00]绿门':'')}}));
   await search('授权状态');await click('main [data-track=s-b] .rowPlay');await click('#now .open');
   await page.waitForSelector('#verses .active small');
   await page.waitForFunction(()=>document.querySelector('audio').currentTime>.5);
   const url=await audio.getAttribute('src');
   await page.route('**/api/active/s-b?*',r=>r.fulfill({json:{source:'qq',failed:false,preview:true}}));
   const checked=page.waitForResponse(r=>r.url().includes('/api/active/s-b?'));
   await audio.evaluate(freezePlayback);await (await checked).finished();
   await page.waitForFunction(()=>document.querySelector('#verses')?.ariaLabel==='歌词 · QQ 音乐',null,{timeout:2500});
   assert.deepEqual(await page.locator('#verses button').allTextContents(),['Green door','Garden wall原有译文','White lilies']);
   assert.equal(await audio.getAttribute('src'),url);
 },
 async translatedStandbyPreview({page,click,search,audio}){
   const first='[00:00]Amber room\n[00:12]Garden wall\n[00:24]White lilies';
   await page.route('**/api/lyrics/**',r=>r.fulfill({json:{lrc:first+(r.request().url().includes('/s-c?')?'\n[00:00]琥珀色的房间':'')}}));
   await page.route('**/api/quality/s-a?*',r=>new URL(r.request().url()).searchParams.has('cached')?r.fallback():
     r.fulfill({json:{source:'soda',state:'preview',tiers:[]}}));
   // Measure the DOM change in the page. A stalled automation process can miss the entire transition.
   await page.evaluate(()=>{
     const read=Response.prototype.json,verses=document.querySelector('#verses');
     window.lyricChanges=[];
     Response.prototype.json=async function(...args){
       const data=await read.apply(this,args);
       const preview=data?.state==='preview'&&this.url.includes('/api/quality/s-a?');
       if(preview||this.url.includes('/api/lyrics/s-c?')){
         const start=performance.now();
         const observer=new MutationObserver(()=>{
           const text=verses.querySelector('small')?.textContent;
           if(preview?text!==undefined:text!=='琥珀色的房间')return;
           observer.disconnect();window.lyricChanges.push({preview,ms:performance.now()-start});
         });
         observer.observe(verses,{subtree:true,childList:true});
       }
       return data;
     };
   });
   await search('授权状态');await click('#now .open');
   await page.locator('#verses small').waitFor();
   await click('.qualityBadge');await page.waitForFunction(()=>window.lyricChanges.length===2);
   assert.equal(await page.locator('#verses small').count(),0);
   assert.equal(await audio.getAttribute('src'),null);
   await page.keyboard.press('Escape');await click('.mainPlay');
   await page.waitForFunction(()=>document.querySelector('audio').currentTime>.1);
   await page.locator('#verses small').waitFor();
   const changes=await page.evaluate(()=>window.lyricChanges);
   assert.deepEqual(changes.map(x=>x.preview),[false,true,false]);
   assert(changes.every(x=>x.ms<(x.preview?2500:3500)),JSON.stringify(changes));
 },
 async translatedPreviewRace({page,click,search,audio}){
   const first='[00:00]Green door\n[00:12]Garden wall\n[00:24]White lilies';
   const hold=Promise.withResolvers(),details=Promise.withResolvers();
   await page.route('**/api/active/s-b?*',async r=>{
     if(await audio.evaluate(a=>!!a.error))return r.continue();
     await details.promise;await r.fulfill({json:{source:'qq',failed:false,preview:true}});
   });
   await page.route('**/api/lyrics/**',async r=>{
     const alt=r.request().url().includes('/s-c?');
     if(alt)await hold.promise;
     await r.fulfill({json:{lrc:alt?first+'\n[00:00]绿门':first}});
   });
   await search('授权状态');
   const pending=page.waitForRequest(r=>r.url().includes('/api/lyrics/s-c?'));
   const response=page.waitForResponse(async r=>r.url().includes('/api/active/s-b?')&&(await r.json()).preview);
   try{
     await click('main [data-track=s-b] .rowPlay');await click('#now .open');await pending;
     details.resolve();await (await response).finished();await page.waitForTimeout(80);
   }finally{details.resolve();hold.resolve()}
   await page.waitForTimeout(180);
   assert.equal(await page.locator('#verses .active').textContent(),'Green door');
   assert.equal(await page.locator('#verses small').count(),0);
 },
 async translatedLatePreview({page,click,search,audio}){
   const first='[00:00]Green door\n[00:12]Garden wall\n[00:12]原有译文\n[00:24]White lilies';
   const details=Promise.withResolvers(),requests=[];
   await page.route('**/api/active/s-b?*',async r=>{
     if(await audio.evaluate(a=>!!a.error))return r.continue();
     await details.promise;await r.fulfill({json:{source:'qq',failed:false,preview:true}});
   });
   await page.route('**/api/lyrics/**',r=>{
     requests.push(new URL(r.request().url()).pathname);
     return r.fulfill({json:{lrc:first+(r.request().url().includes('/s-c?')?'\n[00:00]绿门':'')}});
   });
   await search('授权状态');
   const response=page.waitForResponse(async r=>r.url().includes('/api/active/s-b?')&&(await r.json()).preview);
   try{
     await click('main [data-track=s-b] .rowPlay');await click('#now .open');
     await page.waitForSelector('#verses .active small');
   }finally{details.resolve()}
   await (await response).finished();
   await page.waitForFunction(()=>document.querySelector('#verses')?.ariaLabel==='歌词 · QQ 音乐',null,{timeout:2500});
   assert.deepEqual(await page.locator('#verses button').allTextContents(),['Green door','Garden wall原有译文','White lilies']);
   const count=requests.length,hold=Promise.withResolvers();
   await page.route('**/api/active/s-b?*',async r=>{
     await hold.promise;await r.fulfill({status:503,json:{error:'繁忙'}}).catch(()=>{});
   },{times:1});
   const checking=page.waitForRequest('**/api/active/s-b?*');
   await audio.evaluate(a=>a.dispatchEvent(new Event('error')));
   try{
     await checking;await click('[data-do=collapse]');await click('#now .open');
     assert.equal(requests.length,count,'a recovery check must retain preview restrictions');
   }finally{hold.resolve()}
   await page.waitForFunction(()=>document.querySelector('.mainPlay').title==='播放');
   await click('[data-do=collapse]');await click('#now .open');
   assert.equal(requests.length,count,'a failed recovery check must retain preview restrictions');
   assert.deepEqual(await page.locator('#verses button').allTextContents(),['Green door','Garden wall原有译文','White lilies']);
 },
 async translatedSiblingPreview({page,click,search}){
   const first='[00:00]Green door\n[00:12]Garden wall\n[00:12]原有译文\n[00:24]White lilies';
   await page.route('**/api/lyrics/**',r=>r.fulfill({json:{lrc:first+(r.request().url().includes('/s-c?')?'\n[00:00]绿门':'')}}));
   await search('授权状态');await click('main [data-track=s-b] .rowPlay');await click('#now .open');
   await page.waitForSelector('#verses .active small');
   await click('[data-do=collapse]');await page.fill('#query','译文试听');await page.press('#query','Enter');
   await page.waitForFunction(()=>document.querySelector('.browseTitle h1')?.textContent.includes('译文试听')&&!document.querySelector('.browseWait'));
   assert.deepEqual(await page.locator('#verses button').allTextContents(),['Green door','Garden wall原有译文','White lilies']);
   await click('#now .open');await page.waitForSelector('#verses .active');
   assert.equal(await page.locator('#verses').getAttribute('aria-label'),'歌词 · QQ 音乐');
 },
 async translatedWords({page,click,search}){
   const shared='[00:00]A small door\n[00:02]Amber lights\n[00:04]Three bells';
   const original=shared+'\n[00:08]Now here\n[00:12]We’re ready\n[00:18]Red, blue!';
   const paired=shared+'\n[00:00]木门\n[00:08]Nowhere\n[00:08]错误合词\n[00:12]Were ready\n[00:12]错误时态\n[00:18]RED   BLUE\n[00:18]红与蓝';
   await page.route('**/api/lyrics/**',r=>r.fulfill({json:{lrc:r.request().url().includes('/s-c?')?paired:original}}));
   await search('授权状态');await click('main [data-track=s-b] .rowPlay');await click('#now .open');
   await page.waitForSelector('#verses small');
   assert.deepEqual(await page.locator('#verses small').allTextContents(),['木门','红与蓝']);
 },
 async translatedInsufficient({page,click,search}){
   const requests=[];
   await page.route('**/api/lyrics/**',r=>{
     requests.push(new URL(r.request().url()).pathname);
     return r.fulfill({json:{lrc:'[00:00]North\n[00:04]South\n[00:10]NORTH!\n[00:14]South'}});
   });
   await search('补齐译文');await click('main [data-track=s-b] .rowPlay');await click('#now .open');
   await page.locator('#verses .active').waitFor();await click('[data-do=collapse]');await click('#now .open');
   assert.deepEqual(requests,['/api/lyrics/s-b']);
 },
 async translatedRepeats({page,click,search}){
   const shared='[00:00]A paper kite\n[00:02]Three bells\n[00:04]A blue umbrella';
   const original=shared+'\n[00:07]Hello\n[00:07.80]Hello\n[00:10]Yes\n[00:10.60]Yes\n[00:13]Turn\n[00:14]Turn\n[00:17]Light\n[00:20]Road';
   const paired=shared+'\n[00:00]纸鸢\n[00:07.80]Hello\n[00:07.80]你好\n[00:09.1]Yes\n[00:09.1]旧句\n[00:10]Yes\n[00:10]是\n[00:10.60]Yes\n[00:10.60]对\n[00:13.5]Turn\n[00:13.5]转弯\n[00:16.25]Light\n[00:16.25]远处\n[00:17.1]Light\n[00:17.1]灯光\n[00:19.5]Road\n[00:19.5]左路\n[00:20.5]Road\n[00:20.5]右路';
   await page.route('**/api/lyrics/**',r=>r.fulfill({json:{lrc:r.request().url().includes('/s-c?')?paired:original}}));
   await search('授权状态');await click('main [data-track=s-b] .rowPlay');await click('#now .open');
   await page.waitForSelector('#verses small');
   assert.deepEqual(await page.locator('#verses button').allTextContents(),
     ['A paper kite纸鸢','Three bells','A blue umbrella','Hello','Hello你好','Yes是','Yes对','Turn','Turn','Light灯光','Road']);
 },
 async translatedBrowse({page,click,search,audio}){
   const first='[00:00]Blue room\n[00:10]Painted steps\n[00:20]Amber light';
   const hold=Promise.withResolvers();
   let checks=0;
   await page.route('**/api/lyrics/**',async r=>{
     const alt=r.request().url().includes('/s-c?');
     if(alt){checks++;await hold.promise}
     await r.fulfill({json:{lrc:alt?first+'\n[00:00]蓝屋\n[00:10]彩阶':first}});
   });
   await search('授权状态');await click('main [data-track=s-b] .rowPlay');await click('#now .open');
   const pane=page.locator('#verses'),active=pane.locator('button.active');
   const reply=page.waitForResponse(r=>r.url().includes('/api/lyrics/s-c?'));
   try{
     await active.press('ArrowDown');
     await page.waitForSelector('#verses.browsing button:focus');
   }finally{hold.resolve()}
   await (await reply).finished();await page.waitForTimeout(120);
   assert.equal(await pane.locator('button:focus').textContent(),'Painted steps');
   await page.keyboard.press('Escape');
   assert.equal(await pane.locator('button:focus').textContent(),'Blue room蓝屋');
   assert.equal(await pane.locator('small').count(),2);
   await click('[data-do=collapse]');await click('#now .open');
   assert.equal(checks,1);
   assert(await audio.evaluate(a=>!a.paused&&!a.seeking&&a.volume===0));
 },
 async translatedPreferenceRace({page,click,search}){
   const original='[00:00]The paper boat\n[00:11]Night at the pier\n[00:22]Three windows';
   const hold=Promise.withResolvers();
   let checks=0;
   await page.route('**/api/lyrics/**',async r=>{
     const alt=r.request().url().includes('/s-c?');
     if(alt){checks++;await hold.promise}
     await r.fulfill({json:{lrc:alt?original+'\n[00:00]纸船':original,source:alt?'netease':'qq'}});
   });
   await search('授权状态');await click('main [data-track=s-b] .rowPlay');
   const reply=page.waitForResponse(r=>r.url().includes('/api/lyrics/s-c?'));
   await click('#now .open');await page.locator('#verses .active').waitFor();
   const select=async label=>{
     await page.getByRole('combobox',{name:'歌词显示'}).click();
     await page.getByRole('option',{name:label,exact:true}).click();
   };
   try{
     await click('[data-do=collapse]');await click('#account [data-do=preferences]');await click('[data-do="tab:appearance"]');
     await select('仅原文');
   }finally{hold.resolve()}
   await (await reply).finished();await page.waitForTimeout(120);
   assert.equal(await page.locator('#verses small').count(),0);
   await select('仅译文');
   await page.waitForFunction(()=>document.querySelector('#verses button')?.textContent==='纸船');
   assert.equal(checks,1,'reuse a verified translation received while viewing originals');
 },
 async translatedGuard({page,click,search}){
   const original='[00:00]The paper boat\n[00:11]Night at the pier\n[00:22]Three windows';
   const translated=original+'\n[00:00]纸船\n[00:11]夜晚的码头\n[00:22]三扇窗';
   const started=Promise.withResolvers(),hold=Promise.withResolvers();
   let checks=0;
   await page.route('**/api/lyrics/**',async r=>{
     const alt=r.request().url().includes('/s-c?');
     if(alt&&++checks===2){started.resolve();await hold.promise}
     const lrc=alt?(checks===1?translated.replaceAll('[00:','[01:'):translated):original;
     await r.fulfill({json:{lrc,source:alt?'netease':'qq'}});
   });
   await search('授权状态');await click('main [data-track=s-b] .rowPlay');
   const miss=page.waitForResponse(r=>r.url().includes('/api/lyrics/s-c?'));
   await click('#now .open');await (await miss).finished();
   await page.locator('#verses .active').waitFor();
   const originalStillShown=async()=>{
     assert.equal(await page.locator('#verses').getAttribute('aria-label'),'歌词 · QQ 音乐');
     assert.equal(await page.locator('#verses small').count(),0);
   };
   await click('[data-do=collapse]');await click('#now .open');await originalStillShown();
   assert.equal(checks,1,'reject a different timeline and do not repeatedly probe it');
   const select=async name=>{
     await click('.qualityBadge');await click('#qualityMenu [data-source-mode=lyrics]');await click(`[data-lyric-source=${name}]`);
   };
   try{
     await select('qq');await select('auto');
     await Promise.race([started.promise,new Promise((_,reject)=>setTimeout(()=>reject(Error('no delayed lyrics')),7000).unref())]);
     const pin=page.waitForResponse(r=>r.url().includes('/api/lyrics/s-b?'));
     await select('qq');await (await pin).finished();
   }finally{hold.resolve()}
   await page.waitForTimeout(150);await originalStillShown();assert.equal(checks,2);
 },
 async rapidLyrics({page,click,search,pick}){
   await search('快速切换');await pick('soda');await click('#now .open');
   await page.waitForFunction(()=>document.querySelector('#verses .active')?.textContent.includes('soda'));
   gate={started:Promise.withResolvers(),hold:Promise.withResolvers()};
   try{
     await click('.qualityBadge');await click('#qualityMenu [data-source-mode=lyrics]');await click('[data-lyric-source=netease]');
     await Promise.race([gate.started.promise,new Promise((_,reject)=>setTimeout(()=>reject(Error('missing delayed request')),7000).unref())]);
     await click('.qualityBadge');await click('#qualityMenu [data-source-mode=lyrics]');await click('[data-lyric-source=qq]');
     await page.waitForFunction(()=>document.querySelector('#notice').textContent.includes('暂无歌词'));
     await click('.qualityBadge');await click('#qualityMenu [data-source-mode=lyrics]');
     assert.equal(await page.locator('#sourcePicker [aria-pressed=true]').getAttribute('data-lyric-source'),'auto','a cancelled request must not become the selected lyric');
   }finally{gate.hold.resolve();gate=null}
 },
 async idle({click,page,audio}){
   await click('#tools [data-do=queue]');
   const initial=await page.locator('#queue .track').evaluateAll(l=>l.map(e=>e.dataset.track));
   const selected=await page.locator('#queue .current').getAttribute('data-track');
   assert(initial.length>1&&initial.includes(selected));
   await page.keyboard.press('Escape');
   await click('#nav [data-view=library]');await click('.qualityBadge');await click('#qualityMenu [data-source-mode=audio]');
   await click('#sourcePicker [data-audio-source=qq]');
   assert.equal(await audio.getAttribute('src'),null,'switching an idle dock must not start the song');
   await click('#tools [data-do=queue]');
   const expected=initial.filter(id=>id===selected||id!=='s-b').map(id=>id===selected?'s-b':id);
   assert.deepEqual(await page.locator('#queue .track').evaluateAll(l=>l.map(e=>e.dataset.track)),expected);
   await page.keyboard.press('Escape');await click('.mainPlay');
   await page.waitForFunction(()=>document.querySelector('audio').currentTime>.1);
   assert((await audio.getAttribute('src')).includes('/s-b?'));
 },
 async focus({click,page,audio}){
   await click('.qualityBadge');await click('#qualityMenu [data-source-mode=audio]');
   await page.waitForSelector('[data-audio-source=qq]');
   assert(await page.locator('#sourcePicker').evaluate(e=>e.contains(document.activeElement)),'matching results retain focus');
   await page.keyboard.press('ArrowRight');
   assert.equal(await audio.getAttribute('src'),null);
   assert(await page.locator('#sourcePicker').evaluate(e=>e.contains(document.activeElement)));
 },
 async retry({click,page,search,pick}){
   await search('重试');await pick('qq');
   await page.waitForSelector('main [data-track=s-b] .sourceChip');
   await click('main [data-do="browse:retry"]');
   await page.waitForFunction(()=>!document.querySelector('.browseWait')&&!document.querySelector('.browseWarning'));
   assert.equal(await page.locator('main .track').first().getAttribute('data-track'),'s-a','a missing choice must not survive refresh');
   assert.equal(await page.locator('main .sourceChip').count(),0,'do not offer variants from an older response');
   await click('[data-do="browse:batch:play"]');
   assert.match(await page.locator('audio').getAttribute('src'),/\/s-a\?/);
 },
 async reselect({page,search,pick,audio}){
   await search('首轮');await pick('qq');await page.waitForFunction(()=>document.querySelector('audio').currentTime>.1);
   await audio.evaluate(a=>a.pause());
   const before=await audio.getAttribute('src');
   await search('第二轮');await pick('qq');
   assert.equal(await page.locator('main .track').first().getAttribute('data-track'),'s-b','the playing choice must update a freshly searched row');
   assert.equal(await audio.getAttribute('src'),before);
   assert(await audio.evaluate(a=>a.paused));
 },
 async preview({page,search,click}){
   await search('受限');await click('.browseFilter');await click('[data-discovery-filter=short]');
   await page.waitForSelector('main .sourceChip');
   await click('.sourceChip');await page.waitForSelector('[data-audio-source=soda]');
   assert.match(await page.locator('[data-audio-source=soda]').innerText(),/试听/,'preserve current entitlement on a saved candidate');
   await click('[data-audio-source=soda]');
   await page.waitForSelector('main .previewTag');await click('main [data-do="more:s-a"]');
   assert.equal(await page.locator('#playerMenu [data-do^="download:"]').count(),0);
 },
 async automatic({page,search,pick,click}){
   await search('歌词');await pick('soda');await page.waitForFunction(()=>document.querySelector('audio').currentTime>.1);
   await click('#now .open');await page.waitForSelector('#verses .active');
   await click('.qualityBadge');await click('#qualityMenu [data-source-mode=lyrics]');await click('[data-lyric-source=netease]');
   await page.waitForFunction(()=>document.querySelector('#verses .active')?.textContent.includes('netease'));
   const switchTo=async src=>{
     await click('.qualityBadge');await click('#qualityMenu [data-source-mode=audio]');
     const target=page.locator('[data-audio-source='+src+']'),id=await target.getAttribute('data-choice');
     await target.click();
     await page.waitForFunction(id=>{
       const a=document.querySelector('audio');
       return new URL(a.src).pathname==='/api/audio/'+id&&a.readyState>=2&&!a.seeking;
     },id);
   };
   await switchTo('qq');await click('.qualityBadge');await click('#qualityMenu [data-source-mode=lyrics]');await click('[data-lyric-source=auto]');
   await page.waitForFunction(()=>document.querySelector('#verses .active')?.textContent.includes('qq'));
   await switchTo('soda');await page.waitForSelector('#verses .active');
   assert.match(await page.locator('#verses .active').textContent(),/soda/,'automatic lyrics must not resurrect a previous manual selection');
 },
 async alternateLyricBusy({page,click,search}){
   lyricBusy={calls:[],source:'netease',status:429};
   try{
     await search('补齐译文');
     const response=page.waitForResponse(r=>r.url().includes('/api/lyrics/s-c?'));
     await click('main [data-track=s-b] .rowPlay');await click('#now .open');
     const reply=await response;
     await click('[data-do=collapse]');await click('#now .open');
     assert.equal(reply.status(),429);
     assert.equal(await reply.headerValue('retry-after'),'47');
     assert.deepEqual(lyricBusy.calls,['qq','netease']);
     assert.equal(await page.locator('#verses .active').textContent(),'Glass house');
   }finally{lyricBusy=null}
 },
 async primaryLyricBusy({page,click,search}){
   lyricBusy={calls:[],source:'qq',status:503};
   try{
     // Inspect the server body before the player discards it on receipt of the headers.
     let body;
     await page.route('**/api/lyrics/s-b?*',async route=>{
       const response=await route.fetch();
       body=await response.text();
       await route.fulfill({response});
     });
     await search('授权状态');
     const response=page.waitForResponse(r=>r.url().includes('/api/lyrics/s-b?'));
     await click('main [data-track=s-b] .rowPlay');await click('#now .open');
     const reply=await response;
     await page.locator('#verses p, #verses button').first().waitFor();
     assert.deepEqual(lyricBusy.calls,['qq']);
     assert.equal(reply.status(),503);
     assert.equal(await reply.headerValue('retry-after'),'47');
     assert.doesNotMatch(body,/private detail/);
     assert.match(await page.locator('#verses').textContent(),/稍后重试/);
   }finally{lyricBusy=null}
 },
};
const failures=[];
// Share one synthetic login across isolated pages. The suite has more cases
// than the normal per-minute sign-in budget and must keep that budget intact.
const signing=await pw.request.newContext();
const signIn=await signing.post(base+'/api/login',{headers:{origin:base,'x-donson':'1'},data:{username:'test',password}});
assert(signIn.ok());
const storageState=await signing.storageState();
await signing.dispose();
async function run(name,test){
 const page=await browser.newPage({viewport:{width:name==='volumeFade'?1550:1300,height:820},reducedMotion:'reduce',storageState});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(engine==='webkit'?48000:13000);
 const click=s=>page.locator(s).first().click(),audio=page.locator('audio');
 const search=async text=>{
   await page.fill('#query',text);await page.press('#query','Enter');
   await page.waitForFunction(word=>document.querySelector('.browseTitle h1')?.textContent.includes(word)&&!document.querySelector('.browseWait'),text);
   await page.waitForSelector('main .sourceChip');
 };
 const pick=async source=>{await click('main .sourceChip');await click('[data-audio-source='+source+']')};
 try{
   if(name==='translatedStandbyPreview'||name==='translatedSecondRetry'){
     // An earlier case may have warmed the server's ladder for this recording.
     const recent=name==='translatedStandbyPreview'?a:b;
     await page.route(`**/api/quality/${recent.id}?*cached=1`,r=>r.fulfill({json:{state:'uncached'}}));
     await page.route('**/api/library',async route=>{
       const response=await route.fetch();
       await route.fulfill({response,json:{...await response.json(),recent:[recent]}});
     });
   }
   await page.route('**/api/explore?*',async route=>{
     const p=new URL(route.request().url()).searchParams;
     const reply={items:[],tracks:[],warnings:[]};
     if(p.get('op')==='match'){
       await new Promise(done=>setTimeout(done,120));
       reply.tracks=p.get('id')==='l-brief'?[{...b,title:local.title,duration:61}]:[a,b,c].filter(t=>t.id!==p.get('id'));
     }
     if(p.get('op')==='search'){
       let variants=[a,b,c];
       if(['授权状态','原源恢复'].includes(p.get('q')))variants=[b,c,a];
       if(p.get('q')==='补齐译文')variants=[b,c,track('s-alt','kugou'),track('s-extra','kuwo')];
       if(p.get('q')==='新候选')variants=[a];
       if(p.get('q')==='译文试听')variants=[a,{...c,preview:true}];
       if(p.get('q')==='受限')variants=p.get('short')==='1'?[b,c]:[b,{...a,preview:true}];
       if(p.get('q')==='重试'){
         if(p.has('retry'))variants=[a];else reply.warnings=['部分来源暂不可用'];
       }
       reply.tracks=[{...variants[0],variants}];
       if(p.get('q')==='新收藏'&&p.get('short')==='0'){
         const item={...a,id:'s-new',title:'新收藏',saved:false,preview:true};
         reply.tracks=[{...item,variants:[item]}];
       }
       if(p.get('q')==='切换中')reply.tracks.push({...other,variants:[other]});
     }
     return route.fulfill({json:reply});
   });
   await page.goto(base,{waitUntil:'domcontentloaded',timeout:60000});await page.waitForSelector('#browseHome');
   await test({click,page,audio,search,pick});
   assert.deepEqual(errors,[]);console.log(engine,name,'passed');
 }catch(err){failures.push(name);console.error(engine,name,err.message.slice(0,325),errors)}
 finally{await page.close()}
}
try{
 for(const [name,fn] of Object.entries(scenarios))if(!process.env.CASES||process.env.CASES.split(',').includes(name))await run(name,fn);
 assert.deepEqual(failures,[]);
}finally{await browser.close();for(const s of servers){s.closeAllConnections();s.close()}await rm(folder,{force:true,recursive:true})}
