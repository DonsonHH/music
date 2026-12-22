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
  const slider=panel.getByRole('slider');
  const wait=fn=>page.waitForFunction(fn);
  await page.goto('http://127.0.0.1:'+app.address().port,{waitUntil:'domcontentloaded',timeout:60000});
  await badge.click();await slider.waitFor();
  await panel.evaluate(el=>Promise.allSettled(el.getAnimations().map(a=>a.finished)));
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
    do{await new Promise(requestAnimationFrame);read()}while(performance.now()-start<760);
    return frames;
  });
  const moving=step.filter(f=>f.x>points[2]+1&&f.x<points[4]-1);
  console.log(engine,'tier change',{initial:step[0].x,immediate:step[1].x,settled:step.at(-1).x,frames:step.length,intermediate:moving.length,open:step.at(-1).open});
  assert(step.every(f=>f.open),'selecting a tier keeps the picker open');
  assert(Math.abs(step[1].x-points[2])<1&&moving.length>=2,'travel to the chosen tier without jumping');
  assert(Math.abs(step.at(-1).x-points[4])<1,'settle on the selected stop');
  assert(step.every(f=>Math.abs(f.x-f.end)<1),'highlight tracks the lens continuously');
  assert.equal(await panel.locator('[aria-pressed=true]').textContent(),'Hi-Res');
  assert.equal(await slider.getAttribute('aria-valuetext'),'Hi-Res');
  assert.equal(await page.locator('audio').getAttribute('src'),null);
  assert.deepEqual(errors,[]);
}finally{
  await browser.close();app.closeAllConnections();app.close();
  await rm(folder,{recursive:true,force:true});
}
