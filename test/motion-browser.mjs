import './quiet.cjs';
import {chooseLevel} from './quality-fixture.mjs';
// Verify the real animation lifecycle, including mid-close reopen and no-motion users.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {randomUUID} from 'node:crypto';
import {join} from 'node:path';
import {buildServer} from '../server.mjs';
const pw=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const engine=process.env.ENGINE||'chromium';
const browser=await pw[engine].launch({headless:true,...(engine==='chromium'&&process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{})});
const folder=await mkdtemp(join(tmpdir(),'dm-motion-')),password=randomUUID();
const app=buildServer({folder,password,username:'demo',ownerSocket:'',ownerUpstream:'http://127.0.0.1:2/music',upstream:'http://127.0.0.1:1/music'});
app.listen(0,'127.0.0.1');await once(app,'listening');
const base='http://127.0.0.1:'+app.address().port;
async function scenario(width){
 const page=await browser.newPage({viewport:{width,height:width===390?844:880},reducedMotion:'no-preference'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(engine==='webkit'?45000:12000);
 const click=q=>page.locator(q).first().click(),wait=fn=>page.waitForFunction(fn);
 const settle=q=>page.locator(q).first().evaluate(e=>Promise.allSettled(e.getAnimations().filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished)));
 const hasMotion=async q=>page.locator(q).first().evaluate(e=>e.getAnimations().length>0);
 const closeTest=async(trigger,target)=>{
   await click(trigger);await page.waitForSelector(target);
   await settle(target);
   await waitForPopup(target);
   const closing=await page.evaluate(([button,selector])=>{
     const el=document.querySelector(selector);
     document.querySelector(button).click();
     const frame=el.closest('dm-popup[data-ending-style]');
     return !el.hidden&&el.inert&&(el.getAnimations().length>0||
       !!frame?.querySelector('[data-glass-hold]')?.getAnimations().length);
   },[trigger,target]);
   assert(closing,target+' exits visibly and cannot be clicked while closing');
   await page.locator(trigger).evaluate(el=>el.click());
   await settle(target);
   await waitForPopup(target);
   assert(await page.locator(target).evaluate(el=>!el.hidden&&!el.inert&&getComputedStyle(el).opacity==='1'),'a new open cancels the previous close');
   await page.keyboard.press('Escape');
   await page.waitForSelector(target,{state:'hidden'});
 };
 async function waitForPopup(selector){
   await page.waitForFunction(s=>{
     const p=document.querySelector(s);
     return !p.closest('dm-popup')||Number(getComputedStyle(p).opacity)===1;
   },selector);
 }
 try{
   await page.goto(base,{waitUntil:'domcontentloaded',timeout:60000});await page.waitForSelector('main .hero');
   await closeTest('.qualityBadge','#qualityMenu');
   await closeTest('#tools [data-do=queue]','#queue');
   await click('.profile');await page.waitForSelector('#login');await settle('dialog');
   const modal=await page.evaluate(()=>{
     const panel=document.querySelector('dialog');panel.querySelector('[data-do=close]').click();
     return panel.inert&&panel.open&&panel.getAnimations().length>0;
   });
   assert(modal);await page.waitForSelector('dialog',{state:'hidden'});
   await click('.profile');await page.keyboard.press('Escape');await page.waitForSelector('dialog',{state:'hidden'});
   await click('#now .open');await page.waitForSelector('#verses button');await settle('#stage');
   if(width>970){
     await wait(()=>document.querySelector('#stage').style.scale==='');
     if(process.env.UI_SHOTS){
       const {mkdir}=await import('node:fs/promises');
       await mkdir(process.env.UI_SHOTS,{recursive:true});
       await page.screenshot({path:join(process.env.UI_SHOTS,engine+'-stage.png')});
     }
     assert(await page.locator('#stage').evaluate(stage=>{
       const rail=document.querySelector('#rail');
       return stage.contains(document.elementFromPoint(36,96))&&
         (getComputedStyle(rail).visibility==='hidden'||Number(getComputedStyle(stage).zIndex)>Number(getComputedStyle(rail).zIndex));
     }),'immersive stage covers the whole desktop rail');
   }
   // A user can open the quality picker before the old view finishes leaving.
   await page.evaluate(()=>{
     document.querySelector('[data-do=collapse]').click();
     document.querySelector('.qualityBadge').click();
   });
   await page.waitForSelector('#stage',{state:'hidden'});
   assert(await page.locator('#qualityMenu').evaluate(el=>!el.hidden&&!el.inert&&el.contains(document.activeElement)),
     'a finishing stage exit must not dismiss a newly opened picker');
   await page.waitForFunction(()=>{
     const p=document.querySelector('#qualityMenu'),b=document.querySelector('.qualityBadge');
     return Math.abs(b.getBoundingClientRect().top-p.getBoundingClientRect().bottom-8)<3;
   },null,{timeout:2500});
   const dock=await page.locator('.qualityBadge').boundingBox();
   const settledPicker=await page.locator('#qualityMenu').boundingBox();
   assert(Math.abs(dock.y-settledPicker.y-settledPicker.height-8)<3,'the surviving picker is anchored to the compact badge');
   await click('[data-do=speed]');await chooseLevel(page,'1.25×');
    assert.equal(await page.locator('audio').evaluate(a=>a.playbackRate),1.25);
   assert(await page.locator('#qualityMenu').isVisible());
   await page.keyboard.press('Escape');
   await page.waitForSelector('#qualityMenu',{state:'hidden'});
   await click('#now .open');await page.waitForSelector('#verses button');await settle('#stage');
   await wait(()=>getComputedStyle(document.querySelector('#stage')).scale==='none');
   if(width===390){
     const flip=await page.evaluate(()=>{
       const meta=document.querySelector('.stageMeta'),before=meta.getBoundingClientRect();
       const toggle=document.querySelector('[data-do=lyricView]');
       toggle.click();
       const start=meta.getBoundingClientRect();
       return {before:before.width,start:start.width,end:meta.offsetWidth};
     });
     assert(Math.abs(flip.before-flip.end)>30,'metadata width changes with the layout');
     assert(Math.abs(flip.before-flip.start)<3,'the metadata starts at its actual prior width');
     await wait(()=>Math.abs(document.querySelector('.stageMeta').getBoundingClientRect().width-document.querySelector('.stageMeta').offsetWidth)<1);
     await click('[data-do=lyricView]');
   }
   if(width>970){
     const fold=await page.evaluate(()=>new Promise(resolve=>{
       const lyrics=document.querySelector('#verses'),cover=document.querySelector('.jacket');
       const start=cover.getBoundingClientRect().x;
       document.querySelector('[data-do=lyricView]').click();
       requestAnimationFrame(()=>requestAnimationFrame(()=>{
         const progress=1-Number(getComputedStyle(lyrics).opacity);
         const matrix=new DOMMatrix(getComputedStyle(lyrics).transform);
         resolve({progress,scale:[matrix.a,matrix.d],withCover:cover.getBoundingClientRect().x>start,
           shift:lyrics.getBoundingClientRect().left-lyrics.offsetLeft-lyrics.offsetParent.getBoundingClientRect().left});
       }));
     }));
     assert(fold.progress>0&&fold.progress<1&&fold.withCover,'lyrics and cover move together');
     assert(Math.abs(fold.shift-14*fold.progress)<1,'lyric fade and position must follow the same spring');
     assert(fold.scale.every(v=>Math.abs(v-1)<.01),'lyrics never stretch');
     await wait(()=>getComputedStyle(document.querySelector('#verses')).visibility==='hidden');
   }else await click('[data-do=lyricView]');
   await wait(()=>document.querySelector('#stage').classList.contains('alternate'));
   await settle('.jacket');await click('[data-do=lyricView]');await settle('.jacket');
   const pull=await page.locator('#grabber').boundingBox();
   await page.mouse.move(pull.x+15,pull.y+1);await page.mouse.down();
   await page.mouse.move(pull.x+15,pull.y+21,{steps:3});
   const preview=await page.locator('#stage').evaluate(el=>({
     y:el.getBoundingClientRect().top,width:el.getBoundingClientRect().width,
     fog:getComputedStyle(el.querySelector('.aurora')).opacity,viewport:innerWidth
   }));
   assert(preview.y>10&&preview.width<preview.viewport&&Number(preview.fog)<1,'drag has depth before release');
   await page.mouse.up();
   await wait(()=>Math.abs(document.querySelector('#stage').getBoundingClientRect().top)<.8);
   assert(await page.locator('#stage').isVisible(),'short pull springs back');
   await page.mouse.move(pull.x+15,pull.y+1);await page.mouse.down();
   await page.mouse.move(pull.x+15,pull.y+96,{steps:5});
   const drag=await page.locator('#stage').evaluate(s=>s.getBoundingClientRect().y);
   assert(drag>60);
   await page.mouse.up();
   const exit=await page.locator('#stage').evaluate(s=>s.hidden||s.inert&&s.getBoundingClientRect().top>60&&!!s.querySelector('img'));
   assert(exit,'dismiss from the dragged location without clearing the artwork early');
   await page.waitForSelector('#stage',{state:'hidden'});
   assert.equal(await page.locator('#sleeve img').count(),0);
   assert.equal(await page.locator('#shell').evaluate(el=>el.inert),false);
   const card=await page.locator('.card').first().elementHandle();
   await page.locator('[data-do=nextSlide]').evaluate(el=>el.click());
   await page.waitForSelector('.hero.slide1');assert(await card.evaluate(el=>el.isConnected));
   if(width===390){
     await click('#arrows [data-do=menu]');await page.waitForSelector('#shade');await settle('#rail');
     await page.locator('#shade').evaluate(el=>el.click());
     assert(await page.locator('#rail').evaluate(el=>el.inert),'the closing menu cannot take focus');
     await Promise.all(['#rail','#shade'].map(q=>page.waitForSelector(q,{state:'hidden'})));
   }
   await click('#account [data-do=preferences]');await click('[data-do="tab:appearance"]');
   await page.locator('[data-pref=motion]').fill('0');await click('.qualityBadge');
   assert(!(await hasMotion('#qualityMenu')));
   await page.locator('.qualityBadge').evaluate(el=>el.click());
   assert(await page.locator('#qualityMenu').isHidden());
   await page.locator('[data-pref=motion]').fill('80');
   const login=await page.request.post(base+'/api/login',{headers:{origin:base,'x-donson':'1'},data:{username:'demo',password}});
   assert(login.ok());
   await page.route('**/api/explore?*',r=>r.fulfill({json:{tracks:[],items:[],filtered:0,more:false,warnings:[]}}));
   await page.goto(base,{waitUntil:'domcontentloaded',timeout:60000});await page.waitForSelector('#browseHome');
   await click('#query');await page.waitForSelector('#browsePicker');await settle('#browsePicker');
   await page.fill('#query','月亮');await page.press('#query','Enter');await page.waitForSelector('main .browseFilter');
   await page.waitForSelector('#browsePicker',{state:'detached'});
   await wait(()=>!document.querySelector('.browseWait'));
   await page.locator('#query').focus();await settle('#browsePicker');
   const travel=await page.evaluate(()=>new Promise((resolve,reject)=>{
     const tabs=document.querySelector('.browseTabs');
     const bounds=tabs.getBoundingClientRect();
     document.querySelector('[data-browse-kind=album]').click();
     const marker=document.querySelector('.browseTabs .movingHighlight');
     const start=marker?.getBoundingClientRect();
     const timeout=setTimeout(()=>{observe.disconnect();reject(Error('search results did not settle'))},8000);
     const observe=new MutationObserver(()=>{
       if(document.querySelector('.browseWait'))return;
       clearTimeout(timeout);observe.disconnect();
       resolve({inside:!!start&&start.x>=bounds.left-2&&start.right<=bounds.right+2&&Math.abs(start.y-bounds.y)<16,
         connected:marker?.isConnected});
     });
     observe.observe(document.querySelector('main'),{childList:true,subtree:true});
   }));
   assert(travel.inside,'the inline selection starts in its own group, not the search popup');
   assert(travel.connected,'a fast search response keeps the moving indicator attached');
   await click('[data-do="browse:type:song"]');await page.waitForSelector('main .browseFilter');
   const filters=page.locator('[data-discovery-filter=clean]');
   await click('.browseFilter');await filters.waitFor();
   await page.keyboard.press('Escape');await filters.waitFor({state:'hidden'});
   await click('.browseFilter');await filters.waitFor();
   assert.equal(await filters.count(),1);
   await page.keyboard.press('Escape');await filters.waitFor({state:'hidden'});
   await page.emulateMedia({reducedMotion:'reduce'});
   await click('.profile');await page.waitForSelector('#playerMenu');
   assert(!(await hasMotion('#playerMenu')));
   await page.keyboard.press('Escape');
   assert(await page.locator('#playerMenu').isHidden());
   assert(await page.locator('dialog').isHidden());
   assert.deepEqual(errors,[]);console.log(engine,width,'reversible panels, modal, drag, hero, menu, picker, filter and motion opt-out passed');
 }finally{await page.close()}
}
try{for(const w of (process.env.WIDTHS||'1440,390').split(',').map(Number))await scenario(w)}
finally{await browser.close();app.closeAllConnections();app.close();await rm(folder,{recursive:true,force:true})}
