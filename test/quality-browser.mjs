import './quiet.cjs';
// Real input, rendering and media. Only the private network is replaced by a local QA server.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildServer} from '../server.mjs';

const pw=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const engine=process.env.ENGINE||'chromium';
const browser=await pw[engine].launch({headless:true,...(engine==='chromium'&&process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{})});
const folder=await mkdtemp(join(tmpdir(),'music-quality-'));
const app=buildServer({folder,username:'demo',password:randomUUID(),ownerSocket:'',upstream:'http://127.0.0.1:1/music',ownerUpstream:'http://127.0.0.1:2/music'});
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
    await wait(()=>getComputedStyle(document.querySelector('#qualityMenu')).scale==='none');
  };
  await page.goto('http://127.0.0.1:'+app.address().port,{waitUntil:'domcontentloaded',timeout:60000});
  await badge.click();await slider.waitFor();
  await settlePanel();
  const points=await panel.locator('.levelStops i').evaluateAll(stops=>stops.map(el=>{
    const r=el.getBoundingClientRect();return r.x+r.width/2;
  }));
  assert.equal(points.length,5);
  const step=await panel.evaluate(async el=>{
    const thumb=el.querySelector('.levelThumb'),fill=el.querySelector('.levelFill');
    const frames=[];
    function read(){
      const r=thumb.getBoundingClientRect();
      frames.push({x:r.x+r.width/2,end:fill.getBoundingClientRect().right,width:r.width,at:performance.now(),open:!el.hidden&&!el.inert});
    }
    read();el.querySelector('[data-do="tier:hires"]').click();read();
    const start=performance.now();
    do{await new Promise(requestAnimationFrame);read()}
    while(performance.now()-start<15000&&(performance.now()-start<760||frames.length<14));
    return frames;
  });
  const moving=step.filter(f=>f.x>points[2]+1&&f.x<points[4]-1);
  if(moving.length<2)console.log('transit sample',points,step.slice(0,15));
  console.log(engine,'tier change',{initial:step[0].x,immediate:step[1].x,settled:step.at(-1).x,frames:step.length,intermediate:moving.length,open:step.at(-1).open});
  assert(step.every(f=>f.open),'selecting a tier keeps the picker open');
  assert(Math.abs(step[1].x-points[2])<1&&moving.length>=2,'travel to the chosen tier without jumping');
  assert(Math.abs(step.at(-1).x-points[4])<1,'settle on the selected stop');
  assert(step.every(f=>Math.abs(f.x-f.end)<1),'highlight tracks the lens continuously');
  assert.equal(await panel.locator('[aria-pressed=true]').textContent(),'Hi-Res');
  assert.equal(await slider.getAttribute('aria-valuetext'),'Hi-Res');
  await shot('rest');
  const thumb=panel.locator('.levelThumb'),rail=panel.locator('.levelTrack');
  const rest=await thumb.boundingBox(),track=await rail.boundingBox();
  const middle=rest.y+rest.height/2,span=points[4]-points[0];
  const center=async()=>{const box=await thumb.boundingBox();return box.x+box.width/2};
  await page.mouse.move(points[4],middle);await page.mouse.down();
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
  assert.equal(await panel.locator('[aria-pressed=true]').textContent(),'Hi-Res');
  assert.equal(await slider.getAttribute('aria-valuetext'),'标准');
  // Reversing quickly must not inject fresh velocity into the width spring
  // every frame. An extended grip must stay within 8 px of its held width.
  await thumb.evaluate(el=>{
    window.dragWidths=[];
    const measure=()=>{if(!el.isConnected||window.endWidthStudy)return;
      window.dragWidths.push(el.getBoundingClientRect().width);requestAnimationFrame(measure)};
    measure();
  });
  for(const index of [4,0,3,1,4])await page.mouse.move(points[index],middle,{steps:24});
  await wait(()=>Math.abs(document.querySelector('.levelThumb').getBoundingClientRect().width-52)<.5);
  const peak=await page.evaluate(()=>{window.endWidthStudy=true;return Math.max(...window.dragWidths)});
  console.log(engine,'120 rapid pointer moves, widest lens',peak);
  assert(peak<=60,'a fast drag should stretch the lens only slightly');
  // Keep both edge gestures inside the viewport. Firefox drops mousemove
  // when automation jumps beyond the window, even under pointer capture.
  await page.mouse.move(points[0]-32,middle);
  const left=(await rail.boundingBox()).x-track.x;
  assert(left<-2&&left>=-6.1,'left edge resists overtravel');
  await page.mouse.move(points[4]+32,middle);
  const right=(await rail.boundingBox()).x-track.x;
  assert(right>2&&right<=6.1,'right edge resists overtravel');
  await page.mouse.move(points[0]+.32*span,middle);
  await shot('hold');
  await page.mouse.up();
  await page.waitForFunction(x=>{
    const t=document.querySelector('.levelThumb').getBoundingClientRect();
    return Math.abs(t.width-28)<.5&&Math.abs(t.x+t.width/2-x)<.5;
  },points[1]);
  assert(await panel.isVisible());
  assert.equal(await slider.inputValue(),'100');
  await shot('settled');
  assert.equal(await panel.locator('[aria-pressed=true]').textContent(),'标准');
  console.log(engine,'continuous drag, lens and release',{samples:drag.length,rest:rest.width,held:held.width,left,right});
  await slider.press('End');
  assert.equal(await slider.getAttribute('aria-valuetext'),'Hi-Res');
  assert.equal(await panel.locator('[aria-pressed=true]').textContent(),'标准');
  await slider.press('Home');await slider.press('ArrowRight');await slider.press('ArrowUp');
  assert.equal(await slider.getAttribute('aria-valuetext'),'高品质');
  await slider.press('Enter');
  assert.equal(await panel.locator('[aria-pressed=true]').textContent(),'高品质');
  const adjust=direction=>slider.evaluate((el,direction)=>{
    if(direction>0)el.stepUp();else el.stepDown();
    el.dispatchEvent(new Event('input',{bubbles:true}));
    el.dispatchEvent(new Event('change',{bubbles:true}));
  },direction);
  await adjust(1);
  assert.equal(await panel.locator('[aria-pressed=true]').textContent(),'无损','native increment adjusts one tier');
  await adjust(-1);
  assert.equal(await panel.locator('[aria-pressed=true]').textContent(),'高品质','native decrement adjusts one tier');
  await slider.press('ArrowLeft');await slider.press('Escape');
  await panel.waitFor({state:'hidden'});
  assert(await badge.evaluate(el=>el===document.activeElement));
  await badge.click();await slider.waitFor();
  assert.equal(await slider.inputValue(),'200','Escape discards the unconfirmed choice');
  await settlePanel();
  await page.mouse.move(points[2],middle);await page.mouse.down();await page.mouse.move(points[0],middle);
  await page.keyboard.press('Enter');
  assert.equal(await panel.locator('[aria-pressed=true]').textContent(),'高品质','a second input method must not commit a pointer preview');
  await page.keyboard.press('Escape');await page.mouse.up();await panel.waitFor({state:'hidden'});
  await badge.click();await slider.waitFor();
  assert.equal(await slider.inputValue(),'200','aborted pointer work must not commit after dismissal');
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
  assert.equal(await panel.locator('[aria-pressed=true]').textContent(),'自动');
  await panel.locator('[data-do="tier:lossless"]').focus();
  await page.keyboard.press('ArrowRight');
  assert(await slider.evaluate(el=>el===document.activeElement),'arrows on tier buttons move focus to the slider');
  assert.equal(await slider.getAttribute('aria-valuetext'),'Hi-Res');
  await page.keyboard.press('Enter');
  assert.equal(await panel.locator('[aria-pressed=true]').textContent(),'Hi-Res');
  await badge.click();await panel.waitFor({state:'hidden'});
  await page.emulateMedia({reducedMotion:'reduce'});
  await badge.click();await slider.waitFor();
  await slider.press('Home');assert(Math.abs(await center()-points[0])<1);
  await slider.press('Space');
  assert.equal(await panel.locator('[aria-pressed=true]').textContent(),'自动');
  await page.locator('#query').click();assert(await panel.isHidden());
  console.log(engine,'keyboard, competing input, cancellation and reduced motion passed');
  // Simulate a slow compositor for this menu only. A struggling browser
  // should spend its budget on the thumb while the track stays interactive.
  if(engine==='chromium'){
    await page.emulateMedia({reducedMotion:'no-preference'});
    await badge.click();await settlePanel();
    await page.evaluate(()=>{
      const native=requestAnimationFrame;
      window.requestAnimationFrame=fn=>native(t=>setTimeout(()=>fn(performance.now()),31));
    });
    const p=await thumb.boundingBox();
    await page.mouse.move(p.x+p.width/2,p.y+p.height/2);await page.mouse.down();
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('#qualityMenu')).backdropFilter==='none',
      null,{timeout:2700});
    await page.mouse.move(points[2],middle,{steps:15});await page.mouse.up();
    assert.equal(await slider.getAttribute('aria-valuetext'),'高品质');
    assert(await panel.isVisible());
    await page.keyboard.press('Escape');await panel.waitFor({state:'hidden'});
    assert.notEqual(await page.locator('#player').evaluate(el=>getComputedStyle(el).backdropFilter),'none');
    console.log(engine,'slow-frame fallback keeps drag active and restores the dock');
  }
  assert.equal(await page.locator('audio').getAttribute('src'),null);
  assert.deepEqual(errors,[]);
}finally{
  await browser.close();app.closeAllConnections();app.close();
  await rm(folder,{recursive:true,force:true});
}
