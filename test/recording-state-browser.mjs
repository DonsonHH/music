// Deliberately vary the resolver response between two searches in one signed session.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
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
await writeFile(join(folder,'library.json'),JSON.stringify({tracks:Object.fromEntries(data.map(t=>[t.id,t])),likes:[],lists:[]}));
await writeFile(join(folder,'recent.json'),JSON.stringify([data[0],data[3]]));
const servers=[];
async function serve(s){
 servers.push(s);s.listen(0,'127.0.0.1');await once(s,'listening');
 return 'http://127.0.0.1:'+s.address().port;
}
const provider=await serve(createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost'),source=u.searchParams.get('source');
 if(u.pathname.endsWith('/cookies'))return res.end('{}');
 if(u.pathname.endsWith('/lyric'))return res.end('[00:00]'+source+' 起点\n[00:30]午夜');
 if(u.pathname.endsWith('/download'))return sendFile(req,res,resolve('starter/audio/evening.mp3'),true).catch(()=>res.destroy());
 res.writeHead(404).end();
}));
const base=await serve(buildServer({folder,password,username:'test',ownerSocket:'',ownerUpstream:provider+'/music',upstream:'http://127.0.0.1:1/music'}));
const scenarios={
 async idle({click,page,audio}){
   await click('#nav [data-view=library]');await click('.qualityBadge');await click('#qualityMenu [data-source-mode=audio]');
   await click('#sourcePicker [data-audio-source=qq]');
   assert.equal(await audio.getAttribute('src'),null,'switching an idle dock must not start the song');
   await click('#tools [data-do=queue]');
   assert.deepEqual(await page.locator('#queue .track').evaluateAll(l=>l.map(e=>e.dataset.track)),['s-b','s-d']);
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
   await search('受限');await click('.browseFilter');await page.uncheck('[data-discovery-filter=short]');
   await page.waitForSelector('main .sourceChip');
   await click('.sourceChip');await page.waitForSelector('[data-audio-source=soda]');
   assert.match(await page.locator('[data-audio-source=soda]').innerText(),/试听/,'preserve current entitlement on a saved candidate');
   await click('[data-audio-source=soda]');
   await page.waitForSelector('main .previewTag');await click('main [data-do="more:s-a"]');
   assert.equal(await page.locator('dialog [data-do^="download:"]').count(),0);
 },
 async automatic({page,search,pick,click}){
   await search('歌词');await pick('soda');await page.waitForFunction(()=>document.querySelector('audio').currentTime>.1);
   await click('#now .open');await page.waitForSelector('#verses .active');
   await click('#lyricSource');await click('[data-lyric-source=netease]');
   await page.waitForFunction(()=>document.querySelector('#verses .active')?.textContent.includes('netease'));
   const switchTo=async src=>{
     await click('.qualityBadge');await click('#qualityMenu [data-source-mode=audio]');await click('[data-audio-source='+src+']');
     await page.waitForFunction(()=>document.querySelector('audio').readyState>=2);
   };
   await switchTo('qq');await click('#lyricSource');await click('[data-lyric-source=auto]');
   await page.waitForFunction(()=>document.querySelector('#verses .active')?.textContent.includes('qq'));
   await switchTo('soda');await page.waitForSelector('#verses .active');
   assert.match(await page.locator('#verses .active').textContent(),/soda/,'automatic lyrics must not resurrect a previous manual selection');
 }
};
const failures=[];
async function run(name,test){
 const page=await browser.newPage({viewport:{width:1300,height:820},reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(engine==='webkit'?48000:13000);
 const click=s=>page.locator(s).first().click(),audio=page.locator('audio');
 const search=async text=>{
   await page.fill('#query',text);await page.press('#query','Enter');
   await page.waitForFunction(word=>document.querySelector('.browseTitle h1')?.textContent.includes(word)&&!document.querySelector('.browseWait'),text);
   await page.waitForSelector('main .sourceChip');
 };
 const pick=async source=>{await click('main .sourceChip');await click('[data-audio-source='+source+']')};
 try{
   const r=await page.request.post(base+'/api/login',{headers:{origin:base,'x-donson':'1'},data:{username:'test',password}});
   assert(r.ok());
   await page.route('**/api/explore?*',async route=>{
     const p=new URL(route.request().url()).searchParams;
     const reply={items:[],tracks:[],warnings:[]};
     if(p.get('op')==='match'){await new Promise(done=>setTimeout(done,120));reply.tracks=[b,c]}
     if(p.get('op')==='search'){
       let variants=[a,b,c];
       if(p.get('q')==='受限')variants=p.get('short')==='1'?[b,c]:[b,{...a,preview:true}];
       if(p.get('q')==='重试'){
         if(p.has('retry'))variants=[a];else reply.warnings=['部分来源暂不可用'];
       }
       reply.tracks=[{...variants[0],variants}];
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
 for(const [name,fn] of Object.entries(scenarios))await run(name,fn);
 assert.deepEqual(failures,[]);
}finally{await browser.close();for(const s of servers){s.closeAllConnections();s.close()}await rm(folder,{force:true,recursive:true})}
