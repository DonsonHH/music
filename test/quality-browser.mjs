import './quiet.cjs';
// Real input, rendering and media. Only the private network is replaced by a local QA server.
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

const pw=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const engine=process.env.ENGINE||'chromium';
const browser=await pw[engine].launch({headless:true,...(engine==='chromium'&&process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{})});
const folder=await mkdtemp(join(tmpdir(),'music-quality-'));
const password=randomUUID();
const sample={id:'s-demo',source:'qq',remoteId:'example',title:'演示录音',artist:'演示歌手',duration:120,extra:{},public:false};
await writeFile(join(folder,'library.json'),JSON.stringify({tracks:{'s-demo':sample},likes:[],lists:[]}));
const app=buildServer({folder,username:'demo',password,ownerSocket:'',upstream:'http://127.0.0.1:1/music',ownerUpstream:'http://127.0.0.1:2/music'});
const silentFile=join(folder,'silence.wav');
await writeFile(silentFile,silence());
// WebKit's native media pipeline needs a real loopback Range response.
const handler=app.listeners('request')[0];
app.removeListener('request',handler);
app.on('request',(req,res)=>req.url.startsWith('/api/audio/s-demo')?
  sendFile(req,res,silentFile,true).catch(()=>res.destroy()):handler(req,res));
app.listen(0,'127.0.0.1');await once(app,'listening');
try{
  const page=await browser.newPage({viewport:{width:1100,height:820},colorScheme:'dark',reducedMotion:'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(engine==='webkit'?50000:13000);
  const panel=page.locator('#qualityMenu'),badge=page.locator('.qualityBadge');
  const shot=async name=>{
    if(process.env.QUALITY_SHOTS)
      await panel.screenshot({path:join(process.env.QUALITY_SHOTS,engine+'-'+name+'.png')});
  };
  const slider=panel.getByRole('slider');
  const wait=fn=>page.waitForFunction(fn);
  const settlePanel=async()=>{
    await panel.evaluate(el=>Promise.allSettled(el.getAnimations().map(a=>a.finished)));
    // The panel's spring outlasts its CSS entry transition. Sampling the
    // stops before both settle would compare them in different coordinates.
    await wait(()=>{
      const p=document.querySelector('#qualityMenu'),style=getComputedStyle(p);
      return style.scale==='none'&&+style.opacity>.99&&!p.closest('[data-glass-arriving]');
    });
  };
  await page.goto('http://127.0.0.1:'+app.address().port,{waitUntil:'domcontentloaded',timeout:60000});
  await badge.click();await panel.waitFor();
  const speed=panel.locator('[data-do=speed]'),automatic=panel.locator('[data-do=autoTier]');
  assert.equal(await panel.locator('.tiers,[data-do^="tier:"]').count(),0,'no duplicate tier row');
  assert.equal(await slider.count(),0,'original files retain their original encoding');
  assert.equal((await panel.innerText()).split('原文件').length,2,'do not repeat the local-file status');
  assert(await automatic.isDisabled());assert.match(await panel.locator('#qualityTitle').innerText(),/原文件/);
  assert((await speed.boundingBox()).x<(await automatic.boundingBox()).x);
  await speed.click();await slider.waitFor();
  assert.equal(await slider.getAttribute('aria-label'),'播放倍速');
  await slider.press('ArrowRight');await slider.press('Enter');
  assert.equal(await page.locator('audio').evaluate(a=>a.playbackRate),1.25);
  assert.equal(await page.locator('audio').getAttribute('src'),null,'changing speed cannot start playback');
  await shot('speed');
  await page.keyboard.press('Escape');await panel.waitFor({state:'hidden'});
  await page.locator('#account [data-do=preferences]').click();
  const preference=page.locator('[data-pref=quality]');
  await preference.click();await slider.waitFor();
  await settlePanel();
  const points=await panel.locator('.levelStops i').evaluateAll(stops=>stops.map(el=>{
    const r=el.getBoundingClientRect();return r.x+r.width/2;
  }));
  assert.equal(points.length,4,'global targets are separate from the auto action');
  assert.equal(await slider.getAttribute('max'),'300');
  const selected=()=>preference.getAttribute('value');
  const step=await panel.evaluate(async el=>{
    const thumb=el.querySelector('.levelThumb'),fill=el.querySelector('.levelFill');
    const frames=[];
    function read(){
      const r=thumb.getBoundingClientRect();
      frames.push({x:r.x+r.width/2,end:fill.getBoundingClientRect().right,width:r.width,at:performance.now(),open:!el.hidden&&!el.inert});
    }
    const input=el.querySelector('#qualityLevel');
    read();input.value=input.max;input.dispatchEvent(new Event('change'));read();
    const start=performance.now();
    do{await new Promise(requestAnimationFrame);read()}
    while(performance.now()-start<15000&&(performance.now()-start<760||frames.length<14));
    return frames;
  });
  const moving=step.filter(f=>f.x>points[1]+1&&f.x<points[3]-1);
  if(moving.length<2)console.log('transit sample',points,step.slice(0,15));
  console.log(engine,'tier change',{initial:step[0].x,immediate:step[1].x,settled:step.at(-1).x,frames:step.length,intermediate:moving.length,open:step.at(-1).open});
  assert(step.every(f=>f.open),'selecting a tier keeps the picker open');
  assert(Math.abs(step[1].x-points[1])<1&&moving.length>=2,'travel to the chosen tier without jumping');
  assert(Math.abs(step.at(-1).x-points[3])<1,'settle on the selected stop');
  assert(step.every(f=>f.end>=f.x-1&&f.end<=f.x+23),'the fill follows the lens within the rounded end cap');
  assert(Math.abs(step[0].end-step[0].x)<1&&Math.abs(step.at(-1).end-points.at(-1)-22)<1,'only the high end extends to the cap');
  assert.equal(await selected(),'hires');
  assert.equal(await slider.getAttribute('aria-valuetext'),'Hi-Res');
  await shot('rest');
  const thumb=panel.locator('.levelThumb'),rail=panel.locator('.levelTrack');
  const rest=await thumb.boundingBox(),track=await rail.boundingBox();
  const middle=rest.y+rest.height/2,span=points[3]-points[0];
  const center=async()=>{const box=await thumb.boundingBox();return box.x+box.width/2};
  await page.mouse.move(points[3],middle);await page.mouse.down();
  await wait(()=>{
    const r=document.querySelector('.levelThumb').getBoundingClientRect();
    return r.width>48&&r.height>30;
  });
  const held=await thumb.boundingBox();
  assert(Math.abs(rest.width-28)<1&&held.width>48&&held.height>30,'pressing widens the resting bead into a lens');
  const drag=[];
  for(const fraction of [.91,.81,.684,.58,.535,.49,.44,.41,.375,.32]){
    const x=points[0]+fraction*span;await page.mouse.move(x,middle);
    drag.push({x,actual:await center(),value:+await slider.inputValue()});
  }
  assert.equal(new Set(drag.map(r=>r.value)).size,drag.length,'the pointer can stop between tiers');
  assert(drag.every(r=>Math.abs(r.actual-r.x)<2),'lens follows the pointer continuously');
  assert.equal(await selected(),'hires');
  assert.equal(await slider.getAttribute('aria-valuetext'),'高品质');
  // Reversing quickly must not inject fresh velocity into the width spring
  // every frame. An extended grip must stay within 8 px of its held width.
  await thumb.evaluate(el=>{
    window.dragWidths=[];
    const measure=()=>{if(!el.isConnected||window.endWidthStudy)return;
      window.dragWidths.push(el.getBoundingClientRect().width);requestAnimationFrame(measure)};
    measure();
  });
  for(const index of [3,0,2,1,3])await page.mouse.move(points[index],middle,{steps:24});
  await wait(()=>Math.abs(document.querySelector('.levelThumb').getBoundingClientRect().width-52)<.5);
  const peak=await page.evaluate(()=>{window.endWidthStudy=true;return Math.max(...window.dragWidths)});
  console.log(engine,'120 rapid pointer moves, widest lens',peak);
  assert(peak<=60,'a fast drag should stretch the lens only slightly');
  // Keep both edge gestures inside the viewport. Firefox drops mousemove
  // when automation jumps beyond the window, even under pointer capture.
  await page.mouse.move(points[0]-32,middle);
  const left=(await rail.boundingBox()).x-track.x;
  assert(left<-2&&left>=-6.1,'left edge resists overtravel');
  await page.mouse.move(points[3]+32,middle);
  const right=(await rail.boundingBox()).x-track.x;
  assert(right>2&&right<=6.1,'right edge resists overtravel');
  await page.mouse.move(points[0]+.1*span,middle);
  await shot('hold');
  await page.mouse.up();
  await page.waitForFunction(x=>{
    const t=document.querySelector('.levelThumb').getBoundingClientRect();
    return Math.abs(t.width-28)<.5&&Math.abs(t.x+t.width/2-x)<.5;
  },points[0]);
  assert(await panel.isVisible());
  assert.equal(await slider.inputValue(),'0');
  await shot('settled');
  assert.equal(await selected(),'standard');
  console.log(engine,'continuous drag, lens and release',{samples:drag.length,rest:rest.width,held:held.width,left,right});
  await slider.press('End');
  assert.equal(await slider.getAttribute('aria-valuetext'),'Hi-Res');
  assert.equal(await selected(),'standard');
  await slider.press('Home');await slider.press('ArrowUp');
  assert.equal(await slider.getAttribute('aria-valuetext'),'高品质');
  await slider.press('Enter');
  assert.equal(await selected(),'high');
  const adjust=direction=>slider.evaluate((el,direction)=>{
    if(direction>0)el.stepUp();else el.stepDown();
    el.dispatchEvent(new Event('input',{bubbles:true}));
    el.dispatchEvent(new Event('change',{bubbles:true}));
  },direction);
  await adjust(1);
  assert.equal(await selected(),'lossless','native increment adjusts one tier');
  await adjust(-1);
  assert.equal(await selected(),'high','native decrement adjusts one tier');
  await slider.press('ArrowLeft');await slider.press('Escape');
  await panel.waitFor({state:'hidden'});
  assert(await preference.evaluate(el=>el===document.activeElement));
  await preference.click();await slider.waitFor();
  assert.equal(await slider.inputValue(),'100','Escape discards the unconfirmed choice');
  await settlePanel();
  await page.mouse.move(points[1],middle);await page.mouse.down();await page.mouse.move(points[0],middle);
  await page.keyboard.press('Enter');
  assert.equal(await selected(),'high','a second input method must not commit a pointer preview');
  await page.keyboard.press('Escape');await page.mouse.up();await panel.waitFor({state:'hidden'});
  await preference.click();await slider.waitFor();
  assert.equal(await slider.inputValue(),'100','aborted pointer work must not commit after dismissal');
  await settlePanel();
  const gap=await slider.evaluate(input=>{
    const x=()=>{const r=document.querySelector('.levelThumb').getBoundingClientRect();return r.x+r.width/2};
    const stop=document.querySelector('.levelStops i').getBoundingClientRect();
    const before=x();
    input.addEventListener('pointerdown',()=>window.dialContact=x(),{once:true});
    return {before,x:stop.x+stop.width/2,y:stop.y+stop.height/2};
  });
  await page.mouse.click(gap.x,gap.y);
  assert(Math.abs((await page.evaluate(()=>window.dialContact))-gap.before)<1,'tap-to-jump starts from the current lens position');
  assert.equal(await selected(),'standard');
  await automatic.click();assert.equal(await selected(),'auto');
  assert.equal(await automatic.getAttribute('aria-pressed'),'true');
  await slider.focus();await slider.press('End');
  assert(await slider.evaluate(el=>el===document.activeElement),'the native slider keeps keyboard focus');
  assert.equal(await slider.getAttribute('aria-valuetext'),'Hi-Res');
  await page.keyboard.press('Enter');
  assert.equal(await selected(),'hires');
  // A locator click can scroll the pane before dispatching pointerdown.
  // That gesture already dismisses an anchored popover. Hit its actual
  // onscreen control here to exercise a single toggle without that scroll.
  const anchor=await preference.boundingBox();
  await page.mouse.click(anchor.x+anchor.width/2,anchor.y+anchor.height/2);
  await panel.waitFor({state:'hidden'});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.mouse.click(anchor.x+anchor.width/2,anchor.y+anchor.height/2);await slider.waitFor();
  await slider.press('Home');assert(Math.abs(await center()-points[0])<1);
  await slider.press('Space');
  assert.equal(await selected(),'standard');
  await page.locator('#query').click();assert(await panel.isHidden());
  console.log(engine,'keyboard, competing input, cancellation and reduced motion passed');
  // Simulate a slow compositor for this menu only. A struggling browser
  // should spend its budget on the thumb while the track stays interactive.
  if(engine==='chromium'){
    await page.emulateMedia({reducedMotion:'no-preference'});
    await preference.click();await settlePanel();
    await page.evaluate(()=>{
      const native=requestAnimationFrame;
      window.requestAnimationFrame=fn=>native(t=>setTimeout(()=>fn(performance.now()),31));
    });
    const p=await thumb.boundingBox();
    await page.mouse.move(p.x+p.width/2,p.y+p.height/2);await page.mouse.down();
    await page.waitForFunction(()=>document.body.classList.contains('lightQuality')&&getComputedStyle(document.querySelector('#qualityMenu')).backdropFilter==='none',
      null,{timeout:2700});
    await page.mouse.move(points[1],middle,{steps:15});await page.mouse.up();
    assert.equal(await slider.getAttribute('aria-valuetext'),'高品质');
    assert(await panel.isVisible());
    await page.keyboard.press('Escape');await panel.waitFor({state:'hidden'});
    assert.notEqual(await page.locator('#player').evaluate(el=>getComputedStyle(el).backdropFilter),'none');
    console.log(engine,'slow-frame fallback keeps drag active and restores the dock');
  }
  assert.equal(await page.locator('audio').getAttribute('src'),null);
  const base='http://127.0.0.1:'+app.address().port;
  const login=await page.request.post(base+'/api/login',{headers:{origin:base,'x-donson':'1'},data:{username:'demo',password}});
  assert(login.ok());
  const {inspectionVersion}=await (await page.request.get(base+'/api/session')).json();
  const versionHeader={'X-Music-Levels-Version':inspectionVersion};
  const started=Promise.withResolvers(),finish=Promise.withResolvers(),seen=[];
  const capability=async route=>{
    const params=new URL(route.request().url()).searchParams;
    if(params.get('cached')==='1')return route.fulfill({json:{source:'qq',state:'uncached',tiers:[]}});
    seen.push([params.get('scope'),params.has('refresh')]);
    if(seen.length===1){started.resolve();await finish.promise}
    const modes=[['standard','lossless'],['high'],[],['standard','high','lossless']];
    const tiers=modes[seen.length-1];
    await route.fulfill({headers:versionHeader,json:{source:'qq',tiers,state:tiers.length?'ready':'unknown'}});
  };
  await page.route('**/api/explore?*',r=>r.fulfill({json:{items:[],tracks:[]}}));
  await page.route('**/api/quality/*',capability);
  await page.addInitScript(()=>Object.defineProperty(navigator,'connection',{value:{downlink:10}}));
  await page.goto(base,{waitUntil:'commit',timeout:60000});await page.locator('#browseHome').waitFor();
  assert.equal(seen.length,0,'no checks until the picker is actually opened');
  await page.emulateMedia({reducedMotion:'reduce'});
  await badge.click();await started.promise;
  try{
    await speed.click();await slider.press('ArrowRight');
    assert.equal(await slider.getAttribute('aria-valuetext'),'1.25×','guest speed is not reused after login');
    await slider.press('Enter');
  }finally{finish.resolve()}
  await page.waitForTimeout(120);
  assert.equal(await slider.getAttribute('aria-label'),'播放倍速','a late provider must not replace the active speed picker');
  await speed.click();await panel.locator('.levelStops i').nth(1).waitFor();
  assert.equal(await slider.getAttribute('max'),'100');
  assert.equal(await panel.locator('.levelStops i').count(),2);
  assert.equal(await panel.locator('#qualityTitle').textContent(),'选择音质','an absent default must not be shown as a selected rendition');
  assert.match(await slider.getAttribute('aria-valuetext'),/标准.*确认/);
  await slider.press('End');await slider.press('Enter');
  assert.match(await badge.innerText(),/无损/);
  await automatic.click();assert.match(await badge.innerText(),/自动/);
  assert.equal(await automatic.getAttribute('aria-pressed'),'true');
  assert.equal(await panel.locator('#qualityTitle').textContent(),'自动（无损）');
  assert.equal(await slider.getAttribute('aria-valuetext'),'自动（无损）');
  assert.equal(await slider.inputValue(),'100','fast connections can use the verified lossless target');
  assert.equal(await thumb.evaluate(el=>getComputedStyle(el).opacity),'1');
  await slider.press('ArrowLeft');
  assert.equal(await slider.getAttribute('aria-valuetext'),'标准');
  assert.equal(await automatic.getAttribute('aria-pressed'),'true','a preview has not changed playback');
  assert.equal(await page.locator('audio').getAttribute('src'),null,'neither the inspection nor selecting a tier starts an idle song');
  await page.keyboard.press('Escape');await ageInspection(page,23);await badge.click();await slider.waitFor();
  assert.equal(seen.length,1,'reopening within 24 hours does not repeat the quality query');
  assert.equal(await slider.inputValue(),'100','cached auto target still uses the last stop');
  assert(await panel.evaluate(p=>Math.abs(p.querySelector('.levelFill').getBoundingClientRect().width-
    p.querySelector('.levelTrack').getBoundingClientRect().width)<1),'the highest stop fills the whole rail');
  await page.keyboard.press('Escape');await ageInspection(page,1);await badge.click();await panel.locator('[data-do=onlyTier]').waitFor();
  assert.equal(await slider.count(),0,'a single available tier is an action, not a fake range');
  assert.equal(await panel.locator('[data-do=onlyTier]').getAttribute('aria-pressed'),'false');
  await panel.locator('[data-do=onlyTier]').click();assert.match(await badge.innerText(),/高品质/);
  assert.equal(await panel.locator('[data-do=onlyTier]').getAttribute('aria-pressed'),'true');
  await page.keyboard.press('Escape');await ageInspection(page);await badge.click();await panel.locator('[data-do=retryTiers]').waitFor();
  assert.equal(await slider.count(),0,'unknown capability does not invent manual tiers');
  await panel.locator('[data-do=retryTiers]').click();await slider.waitFor();
  assert.deepEqual(seen,[['owner',false],['owner',false],['owner',false],['owner',true]]);
  assert.equal(await panel.locator('.levelStops i').count(),3);
  assert.equal(await slider.getAttribute('max'),'200');
  assert.equal(await page.locator('audio').evaluate(a=>a.playbackRate),1.25);
  console.log(engine,'per-recording choices, independent speed, automatic reset and unavailable tiers passed');
  // Explicit choices survive a change to the default, including a choice
  // which happened to equal the old default. Neither should start playback.
  await slider.press('End');await slider.press('Enter');await page.keyboard.press('Escape');
  await page.locator('#account [data-do=preferences]').click();
  const pref=page.locator('[data-pref=quality]');
  await pref.click();await slider.press('Home');await slider.press('Enter');await page.keyboard.press('Escape');
  assert.match(await badge.innerText(),/无损/);
  assert.equal(await pref.getAttribute('value'),'standard');
  await page.unroute('**/api/quality/*',capability);
  await page.route('**/api/quality/*',r=>r.fulfill({json:{source:'qq',tiers:['standard','high','lossless'],state:'ready'}}));
  await badge.click();await slider.press('Home');await slider.press('Enter');await page.keyboard.press('Escape');
  await pref.click();await slider.press('End');await slider.press('Enter');await page.keyboard.press('Escape');
  assert.match(await badge.innerText(),/标准/);
  assert.equal(await page.locator('audio').getAttribute('src'),null);
  const active=Promise.withResolvers();
  const preview=Promise.withResolvers();
  await ageInspection(page);
  await page.route('**/api/quality/*',async r=>{await preview.promise;await r.fulfill({json:{source:'qq',tiers:[],state:'preview'}})},{times:1});
  await badge.click();await speed.click();await slider.waitFor();preview.resolve();
  await page.locator('[data-do=autoTier]:disabled').waitFor();
  assert.equal(await badge.innerText(),'试听','inspection can confirm a sample ahead of playback');
  assert.equal(await slider.getAttribute('aria-label'),'播放倍速');
  await page.keyboard.press('Escape');
  await page.route('**/api/active/*',async r=>{
    await active.promise;
    await r.fulfill({json:{source:'qq',format:'WAV',failed:false,preview:true}});
  });
  await page.locator('[data-pref=short]').click();
  await page.locator('#controls .mainPlay').click();
  await page.waitForFunction(()=>document.querySelector('audio').currentTime>0);
  await page.route('**/api/quality/*',r=>r.fulfill({json:{source:'qq',tiers:['standard'],state:'ready'}}),{times:1});
  await badge.click();await panel.locator('[data-do=onlyTier]').waitFor();
  await panel.locator('[data-do=onlyTier]').focus();
  active.resolve();
  await page.waitForFunction(()=>document.querySelector('.qualityBadge').textContent.includes('试听'));
  assert(await speed.evaluate(b=>b===document.activeElement),'late preview hands focus to the remaining speed control');
  await speed.click();
  assert.equal(await slider.getAttribute('aria-label'),'播放倍速');
  assert(await automatic.isDisabled(),'a late preview also disables automatic quality in speed mode');
  await speed.click();
  assert.equal(await panel.locator('#qualityTitle').textContent(),'试听');
  assert.equal(await slider.count(),0);
  await page.keyboard.press('Escape');
  await page.locator('#controls .mainPlay').click();
  // The next login fixture is initially sample-only, then a full rendition
  // is reported while the picker is open. Use that rendition for inspection.
  await page.unroute('**/api/active/*');
  await page.unroute('**/api/quality/*');
  const full=Promise.withResolvers();
  await page.route('**/api/library',async r=>{
    const response=await r.fetch(),data=await response.json();
    const song=Object.values(data.tracks).find(t=>t.id===sample.id);
    song.preview=true;song.source='spotify';
    await r.fulfill({response,json:data});
  });
  await page.route('**/api/active/*',async r=>{await full.promise;await r.fulfill({json:{source:'netease',format:'WAV',failed:false,preview:false}})});
  await page.route('**/api/quality/*',r=>r.fulfill({json:{source:'netease',state:'ready',tiers:['standard','high']}}));
  await page.reload();await page.locator('#account [aria-label=账号菜单]').waitFor();await badge.waitFor();
  await page.locator('#controls .mainPlay').click();
  await page.waitForFunction(()=>document.querySelector('audio').currentTime>0);
  await badge.click();
  assert.equal(await panel.locator('#qualityTitle').textContent(),'试听');
  full.resolve();await slider.waitFor();
  assert.equal(await panel.locator('.levelStops i').count(),2);
  assert(await automatic.isEnabled());
  await page.keyboard.press('Escape');await badge.click();await slider.waitFor();
  console.log(engine,'late preview, full fallback, explicit quality and default separation passed');
  assert.deepEqual(errors,[]);
}finally{
  await browser.close();app.closeAllConnections();app.close();
  await rm(folder,{recursive:true,force:true});
}

function silence(){
  const n=120*8000,b=Buffer.alloc(44+n,128);
  b.write('RIFF');b.writeUInt32LE(n+36,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);
  b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(8000,24);b.writeUInt32LE(8000,28);
  b.writeUInt16LE(1,32);b.writeUInt16LE(8,34);b.write('data',36);b.writeUInt32LE(n,40);
  return b;
}
