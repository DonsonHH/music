import './quiet.cjs';
import assert from 'node:assert/strict';
import {ageInspection} from './quality-fixture.mjs';
import {createRequire} from 'node:module';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildServer} from '../server.mjs';
import {sendFile} from '../src/files.mjs';

const engine=process.env.ENGINE||'chromium';
const pw=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const browser=await pw[engine].launch({headless:true,...(engine==='chromium'&&process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{})});
const folder=await mkdtemp(join(tmpdir(),'dm-transport-')),password=randomUUID();
const sample={id:'s-demo',source:'qq',remoteId:'example',title:'潮汐来信',artist:'北岸',duration:120,extra:{},public:false};
await writeFile(join(folder,'library.json'),JSON.stringify({tracks:{'s-demo':sample},likes:[],lists:[]}));
const app=buildServer({folder,username:'demo',password,ownerSocket:'',upstream:'http://127.0.0.1:1/music',ownerUpstream:'http://127.0.0.1:2/music'});
const audio=join(folder,'silence.wav');
await writeFile(audio,silence());
const handler=app.listeners('request')[0];app.removeListener('request',handler);
app.on('request',(req,res)=>req.url.startsWith('/api/audio/s-demo')?sendFile(req,res,audio,true).catch(()=>res.destroy()):handler(req,res));
app.listen(0,'127.0.0.1');await once(app,'listening');
const origin='http://127.0.0.1:'+app.address().port;
const page=await browser.newPage({viewport:{width:2278,height:1237},colorScheme:'light',hasTouch:true,reducedMotion:'no-preference'});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
page.setDefaultTimeout(engine==='webkit'?40000:14000);
const shot=async name=>{if(process.env.UI_SHOTS)await page.screenshot({path:join(process.env.UI_SHOTS,engine+'-'+name+'.png')})};
const badge=page.locator('.qualityBadge'),panel=page.locator('#qualityMenu'),stage=page.locator('#stage');
const click=selector=>page.locator(selector).click();
const waitForPanel=async()=>{
  await panel.locator('#qualityLevel').waitFor();
  await page.waitForFunction(()=>{
    const p=document.querySelector('#qualityMenu'),s=getComputedStyle(p);
    return s.scale==='none'&&+s.opacity>.99&&!p.closest('[data-glass-arriving]');
  });
};
const metrics=()=>panel.evaluate(p=>{
  const rect=el=>{const {x,y,width,height}=el.getBoundingClientRect();return [x,y,width,height].map(Math.round)};
  const b=document.querySelector('.qualityBadge'),r=p.getBoundingClientRect(),a=b.getBoundingClientRect();
  return {panel:rect(p),button:rect(b),dx:Math.round(a.left+a.width/2-r.x-r.width/2),gap:Math.round(a.top-r.bottom),
    overflow:[p.scrollWidth-p.clientWidth,p.scrollHeight-p.clientHeight],painted:!!p.parentNode.querySelector(':scope>canvas[data-painted]'),
    label:b.innerText,title:p.querySelector('#qualityTitle').innerText,level:p.querySelector('input')?.value};
});
try{
  const login=await page.request.post(origin+'/api/login',{headers:{origin,'x-donson':'1'},data:{username:'demo',password}});
  assert(login.ok());
  await page.addInitScript(()=>localStorage.setItem('dm.owner.preferences',JSON.stringify({quality:'auto'})));
  await page.route('**/api/explore?*',r=>r.fulfill({json:{items:[],tracks:[]}}));
  let tiers=['standard','high','lossless'];
  await page.route('**/api/quality/*',r=>r.fulfill({json:{source:'qq',state:'ready',tiers}}));
  let waitDetails;
  let delivered={source:'qq',format:'FLAC',observedDuration:120,bytes:25560000,preview:false};
  await page.route('**/api/active/*',async r=>{
    await waitDetails?.promise;
    await r.fulfill(delivered?{json:{...delivered,failed:false}}:{status:503,json:{error:'未能确认音质'}});
  });
  await page.route('**/api/lyrics/*',r=>r.fulfill({json:{source:'netease',lrc:'[00:00]窗边落下一场雨\n[00:09]远处亮起第一盏灯\n[00:19]听见海风\n[00:41]沿着海岸走'}}));
  await page.goto(origin,{waitUntil:'domcontentloaded'});await page.locator('#browseHome').waitFor();
  await click('#now .open');await stage.locator('.stageMeta').waitFor();
  await page.waitForTimeout(510);await badge.click();await waitForPanel();
  console.log(engine,'waiting',await metrics());await shot('waiting');
  await page.keyboard.press('Escape');await panel.waitFor({state:'hidden'});
  await click('#controls .mainPlay');await page.waitForFunction(()=>document.querySelector('audio').currentTime>0);
  await click('#controls .mainPlay');await badge.click();await waitForPanel();
  await page.waitForTimeout(580);
  const open=await metrics();console.log(engine,'active',open);await shot('active');
  assert(Math.abs(open.dx)<20&&open.gap>=4&&open.gap<=12,'anchor to the quality button');
  assert.deepEqual(open.overflow,[0,0]);
  assert.equal(open.title,'自动（无损）');
  assert.equal(open.level,'200');
  assert.equal(await badge.innerText(),'自动（无损）');
  assert(await badge.locator('.pm-qq').count());
  assert.doesNotMatch(await badge.getAttribute('title'),/FLAC|kbps|1704/);
  assert.match(await panel.locator('#qualityReadout').innerText(),/FLAC.*1704/);
  const resize=async(width,height)=>{
    await page.setViewportSize({width,height});
    // WebKit can report its new viewport before firing resize. Observe
    // the first painted layout and its ResizeObserver delivery.
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  };
  await resize(568,320);
  const landscape=await metrics();console.log(engine,'landscape',landscape);
  assert.deepEqual(landscape.overflow,[0,0],'no scrollbar on the short landscape picker');
  assert(Math.abs(landscape.gap-8)<3,JSON.stringify(landscape));
  await resize(2278,1237);
  assert(Math.abs((await metrics()).gap-8)<3);
  for(const selector of ['#seek','#volume']){
    const rail=await page.locator(selector).evaluate(input=>{
      const style=side=>getComputedStyle(input.parentElement,side);
      return [input.getBoundingClientRect().height,...['::before','::after'].map(side=>{
        const s=style(side);return s.content!=='none'&&parseFloat(s.borderRadius)>=parseFloat(s.height)/2;
      })];
    });
    assert(rail[0]>=24&&rail[1]&&rail[2],'both ends of track and fill are rounded without shrinking '+selector);
  }
  delivered={source:'qq',format:'MP3',observedDuration:120,bytes:4800000,preview:false};
  await panel.locator('#qualityLevel').press('Home');await panel.locator('#qualityLevel').press('Enter');
  await page.waitForFunction(()=>document.querySelector('#qualityReadout').innerText.includes('320 kbps'));
  assert.equal(await badge.innerText(),'高品质','the actual stream wins over a mismatched manual request');
  await click('[data-do=autoTier]');
  await page.waitForFunction(()=>document.querySelector('#qualityTitle').innerText==='自动（高品质）');
  assert.equal((await metrics()).level,'100');
  assert.equal(await badge.innerText(),'自动（高品质）');
  assert.equal(await page.locator('#stage [data-source-mode=lyrics]').count(),0);
  assert.match(await panel.locator('[data-source-mode=lyrics]').getAttribute('aria-label'),/网易云/);
  await page.keyboard.press('Escape');await panel.waitFor({state:'hidden'});
  await ageInspection(page);tiers=['standard'];await badge.click();await panel.locator('#qualityLevel,[data-do=onlyTier]').first().waitFor();
  assert.equal(await panel.locator('#qualityTitle').innerText(),'自动（高品质）');
  assert.equal(await panel.locator('#qualityLevel').count(),1,'actual auto level and the sole verified manual choice are distinct');
  assert.equal(await panel.locator('#qualityLevel').inputValue(),'100');
  await panel.locator('#qualityLevel').press('Enter');
  assert.equal(await panel.locator('[data-do=autoTier]').getAttribute('aria-pressed'),'true','the current auto-only mark cannot request an unverified tier');
  await panel.locator('#qualityLevel').press('Home');await panel.locator('#qualityLevel').press('Enter');
  assert.equal(await panel.locator('[data-do=autoTier]').getAttribute('aria-pressed'),'false');
  await page.keyboard.press('Escape');await panel.waitFor({state:'hidden'});
  await ageInspection(page);tiers=['standard','high','lossless'];await badge.click();await waitForPanel();
  delivered={source:'qq',format:'MP3',observedDuration:120,bytes:3840000,preview:false};
  await panel.locator('#qualityLevel').press('End');await panel.locator('#qualityLevel').press('Enter');
  await page.waitForFunction(()=>document.querySelector('#qualityReadout').innerText.includes('256 kbps'));
  assert.equal(await badge.innerText(),'待确认','a 256 kbps MP3 must not be labelled lossless');
  await page.keyboard.press('Escape');await panel.waitFor({state:'hidden'});
  await ageInspection(page);tiers=['standard','high'];await badge.click();await waitForPanel();
  waitDetails=Promise.withResolvers();delivered={source:'qq',format:'FLAC',observedDuration:120,bytes:25560000,preview:false};
  await click('[data-do=autoTier]');
  const range=panel.locator('#qualityLevel');const box=await range.boundingBox();
  await range.evaluate(el=>el.addEventListener('pointerdown',e=>window.activePointer=e.pointerId,{once:true}));
  await page.mouse.move(box.x+box.width-25,box.y+box.height/2);await page.mouse.down();
  waitDetails.resolve();await page.waitForFunction(()=>document.querySelector('#qualityReadout').innerText.includes('FLAC'));
  assert.equal(await range.getAttribute('max'),'100','a late automatic tier never moves a held slider');
  await range.evaluate(el=>el.dispatchEvent(new PointerEvent('pointercancel',{pointerId:window.activePointer})));
  await page.mouse.up();assert.equal(await range.inputValue(),'200','cancel exposes the newly confirmed actual position');
  assert.equal(await panel.locator('#qualityTitle').innerText(),'自动（无损）');
  await page.keyboard.press('Escape');await panel.waitFor({state:'hidden'});
  await ageInspection(page);
  await page.route('**/api/quality/*',r=>r.fulfill({json:{source:'qq',state:'unknown',tiers:[]}}),{times:1});
  await badge.click();await panel.locator('[data-do=retryTiers]').waitFor();
  assert.equal(await panel.locator('#qualityTitle').innerText(),'自动（无损）','the current stream remains known when manual inspection fails');
  assert.equal(await range.count(),0);
  tiers=['standard','high','lossless'];await click('[data-do=retryTiers]');await waitForPanel();
  delivered=null;const unavailable=page.waitForResponse(r=>r.url().includes('/api/active/')&&r.status()===503);
  await range.press('End');await range.press('Enter');await unavailable;
  await page.waitForFunction(()=>document.querySelector('.qualityBadge b').textContent==='待确认');
  await click('[data-do=autoTier]');
  assert.equal(await panel.locator('#qualityTitle').innerText(),'自动','a failed active lookup cannot certify the best available tier');
  assert.equal(await badge.innerText(),'自动');
  // Reverse the order too. A failed inspection must not freeze the title
  // if the current stream is identified afterwards, including manual mode.
  waitDetails=Promise.withResolvers();
  delivered={source:'qq',format:'FLAC',observedDuration:120,bytes:25560000,preview:false};
  const started=page.waitForRequest(r=>r.url().includes('/api/active/')&&r.url().includes('quality=high'));
  await range.press('Home');await range.press('ArrowRight');await range.press('Enter');await started;
  await page.keyboard.press('Escape');await panel.waitFor({state:'hidden'});
  await ageInspection(page);
  await page.route('**/api/quality/*',r=>r.fulfill({json:{source:'qq',state:'unknown',tiers:[]}}),{times:1});
  await badge.click();await panel.locator('[data-do=retryTiers]').waitFor();
  assert.equal(await panel.locator('#qualityTitle').innerText(),'音质待确认');
  waitDetails.resolve();await page.waitForFunction(()=>document.querySelector('.qualityBadge b').textContent==='无损');
  assert.equal(await panel.locator('#qualityTitle').innerText(),'无损','late playback evidence reconciles a manual choice too');
  assert.equal(await panel.locator('[data-do=autoTier]').getAttribute('aria-pressed'),'false');
  assert(await panel.locator('[data-do=retryTiers]').isVisible());
  await page.keyboard.press('Escape');await panel.waitFor({state:'hidden'});
  const more=stage.getByRole('button',{name:'更多操作'}),menu=page.getByRole('menu');
  await more.click();
  assert.equal(await page.locator('dialog[open]').count(),0,'the sleeve opens a contextual menu');
  await menu.waitFor();await shot('song-menu');
  assert(await menu.getByRole('menuitem',{name:'添加到歌单'}).count());
  assert(await menu.locator(':focus').count());
  await page.keyboard.press('End');assert(await menu.locator('button:last-of-type:focus').count());
  await page.keyboard.press('Escape');await menu.waitFor({state:'hidden'});
  assert(await more.evaluate(b=>document.activeElement===b));
  await more.press('ArrowDown');await menu.waitFor();
  await menu.getByRole('menuitem',{name:'切换歌词源'}).click();
  await page.locator('#sourcePicker:not([hidden])').waitFor();await page.keyboard.press('Escape');
  assert(await more.evaluate(b=>document.activeElement===b));
  await more.click();await menu.waitFor();await page.mouse.click(23,220);await menu.waitFor({state:'hidden'});
  assert(await stage.isVisible());
  await more.click();await menu.getByRole('menuitem',{name:'添加到歌单'}).click();
  await page.locator('dialog[open]').waitFor();
  await page.getByRole('button',{name:'返回上一步'}).click();
  assert.equal(await page.locator('dialog[open]').count(),0,'back from the playlist picker returns to the ellipsis menu');
  await menu.waitFor();await menu.getByRole('menuitem',{name:'添加到歌单'}).click();
  await page.locator('dialog[open]').waitFor();await page.keyboard.press('Escape');
  await page.locator('dialog').waitFor({state:'hidden'});
  const repeat=page.locator('#controls [data-do=loop]');
  const mode=()=>repeat.getAttribute('aria-label');
  assert.equal(await mode(),'顺序播放');
  await repeat.click();assert.equal(await mode(),'列表循环');
  await click('#controls [data-do=shuffle]');
  await repeat.click({delay:625});
  assert.equal(await mode(),'列表循环','a long press cannot also cycle repeat');
  await menu.waitFor();await page.waitForTimeout(540);await shot('repeat');
  assert.equal(await page.locator('#actionHint').count(),0,'no delayed tooltip over repeat choices');
  assert.equal(await menu.getByRole('menuitemradio').count(),3);
  assert.equal(await menu.locator('[aria-checked=true]').innerText(),'列表循环');
  await menu.getByRole('menuitemradio',{name:'单曲循环'}).click();
  await menu.waitFor({state:'hidden'});assert.equal(await mode(),'单曲循环');
  assert.equal(await page.locator('#controls [data-do=shuffle]').getAttribute('aria-pressed'),'true');
  assert(await repeat.evaluate(b=>b===document.activeElement));
  await repeat.press('ArrowDown');await menu.waitFor();await page.keyboard.press('Home');await page.keyboard.press('Enter');
  assert.equal(await mode(),'顺序播放');await menu.waitFor({state:'hidden'});
  const r=await repeat.boundingBox();await page.mouse.move(r.x+r.width/2,r.y+r.height/2);await page.mouse.down();
  await page.mouse.move(r.x+90,r.y);await page.mouse.move(r.x+r.width/2,r.y+r.height/2);await page.mouse.up();
  assert.equal(await mode(),'顺序播放','slipping off the button cancels the gesture');assert(await menu.isHidden());
  await repeat.press('Enter');assert.equal(await mode(),'列表循环');
  const fullscreen=stage.locator('[data-do=expand]');
  assert.equal(await fullscreen.getAttribute('aria-label'),'进入全屏');
  const shape=()=>fullscreen.locator('svg:not(dm-skin svg) path').last().getAttribute('d');
  const normal=await shape();
  if(engine==='chromium'&&await page.evaluate(()=>document.fullscreenEnabled)){
    await fullscreen.click();await page.waitForFunction(()=>!!document.fullscreenElement);
    await stage.getByRole('button',{name:'退出全屏'}).waitFor();assert.notEqual(await shape(),normal);
    assert.equal(await fullscreen.getAttribute('aria-pressed'),'true');
    await page.evaluate(()=>document.exitFullscreen());
    await stage.getByRole('button',{name:'进入全屏'}).waitFor();assert.equal(await shape(),normal);
    await fullscreen.click();await stage.getByRole('button',{name:'退出全屏'}).click();
    await stage.getByRole('button',{name:'进入全屏'}).waitFor();
  }
  await page.evaluate(()=>document.documentElement.requestFullscreen=()=>Promise.reject(new Error('unsupported')));
  await fullscreen.click();await page.waitForFunction(()=>document.querySelector('#notice').innerText.includes('全屏'));
  assert.equal(await fullscreen.getAttribute('aria-pressed'),'false');assert.equal(await shape(),normal);
  // Also sample the compositor timeline deterministically. On software
  // WebKit a large viewport can miss an entire animation between two rAFs.
  for(const selector of ['[data-do=collapse]','#now .open']){
    const samples=await page.evaluate(selector=>{
      const stage=document.querySelector('#stage');document.querySelector(selector).click();
      const motion=stage.getAnimations().find(a=>a.effect.getKeyframes().some(k=>k.clipPath));
      motion.pause();
      return [0,.2,.5,.8,1].map(t=>{
        motion.currentTime=t*motion.effect.getTiming().duration;
        const clip=getComputedStyle(stage).clipPath;
        const v=[parseFloat(clip.slice(6)),clip];
        if(t===1)motion.finish();return v;
      });
    },selector);
    const [start,end]=[samples[0],samples.at(-1)];
    assert(Math.min(start[0],end[0])<1&&Math.max(start[0],end[0])>180);
    assert(samples.some(([y])=>y>5&&y<Math.max(start[0],end[0])-5),'aperture grows continuously');
    await stage.waitFor({state:selector==='#now .open'?'visible':'hidden'});
    if(selector==='[data-do=collapse]'){
      const dock=await page.locator('#player').boundingBox();
      assert(Math.abs(end[0]-dock.y)<2&&end[1].includes('round'),'ends on the rounded compact player');
    }
  }
  await page.setViewportSize({width:390,height:844});await page.waitForTimeout(350);
  for(const selector of ['[data-do=collapse]','#now .open']){
    const frames=await page.evaluate(async selector=>{
      const stage=document.querySelector('#stage'),samples=[];
      document.querySelector(selector).click();
      const t=performance.now();
      do{
        if(stage.hidden)break;
        const clip=getComputedStyle(stage).clipPath;
        samples.push([Math.round(performance.now()-t),Math.round(parseFloat(clip.slice(6))||0),+getComputedStyle(stage.querySelector('.scene')).opacity]);
        await new Promise(r=>requestAnimationFrame(r));
      }while(performance.now()-t<560);
      return samples;
    },selector);
    console.log(engine,'stage',selector,frames.length,frames[0],frames.at(-1));
    assert(frames.some(([,y,opacity])=>y>10&&opacity>.01&&opacity<.99),'visible frames during the transition');
  }
  const touch=page.locator('#controls [data-do=loop]');
  const gesture=await touch.boundingBox(),x=gesture.x+gesture.width/2,y=gesture.y+gesture.height/2;
  if(engine==='chromium'){
    const input=await page.context().newCDPSession(page);
    await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    await menu.waitFor();await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await page.waitForTimeout(350);assert.equal(await mode(),'列表循环');
    assert.equal(await page.locator('#actionHint').count(),0);
    await menu.getByRole('menuitemradio',{name:'单曲循环'}).tap();assert.equal(await mode(),'单曲循环');
    await menu.waitFor({state:'hidden'});await touch.tap();assert.equal(await mode(),'顺序播放');
    await input.detach();
  }
  // The toolbar stays interactive throughout exit. Interrupt it before
  // the compact dock hides the repeat button and its anchored menu.
  await touch.focus();
  const duringExit=await page.evaluate(()=>{
    const press=key=>document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));
    press('Escape');press('ArrowDown');
    return !document.querySelector('#playerMenu').hidden;
  });
  assert(duringExit);
  await stage.waitFor({state:'hidden'});
  assert(await menu.isHidden(),'a menu must close when the compact dock hides its anchor');
  assert(await page.locator('#controls .mainPlay:focus').count(),'return to the visible transport control');
  await click('#now .open');await page.waitForTimeout(475);
  await page.emulateMedia({reducedMotion:'reduce'});
  await click('[data-do=collapse]');assert(await stage.isHidden());
  await click('#now .open');assert.equal(await stage.evaluate(el=>el.getAnimations().length),0);
  assert.deepEqual(errors,[]);
}finally{
  await browser.close();app.closeAllConnections();app.close();await rm(folder,{recursive:true,force:true});
}
function silence(){
  const n=120*8000,b=Buffer.alloc(44+n,128);
  b.write('RIFF');b.writeUInt32LE(n+36,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);
  b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(8000,24);b.writeUInt32LE(8000,28);
  b.writeUInt16LE(1,32);b.writeUInt16LE(8,34);b.write('data',36);b.writeUInt32LE(n,40);
  return b;
}
