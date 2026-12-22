// Functional smoke for real shell, native inputs, hover, idle and fallback.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import {mkdtemp,rm,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {buildServer} from '../server.mjs';
const pw=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const engine=process.env.ENGINE||'chromium',out=process.env.UI_SHOTS;
const browser=await pw[engine].launch({headless:true,...(engine==='chromium'&&process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{})});
const folder=await mkdtemp(join(tmpdir(),'dm-interaction-'));
const app=buildServer({folder,password:randomUUID(),username:'demo',ownerSocket:'',upstream:'http://127.0.0.1:1/music',ownerUpstream:'http://127.0.0.1:2/music'});
app.listen(0,'127.0.0.1');await once(app,'listening');
const base='http://127.0.0.1:'+app.address().port;
if(out)await mkdir(out,{recursive:true});
async function check(width,mode){
  const page=await browser.newPage({viewport:{width,height:width===390?844:900},colorScheme:'dark',reducedMotion:mode==='reduce'?'reduce':'no-preference'});
  const errors=[],lens=[];
  const click=q=>page.locator(q).first().click();
  const wait=fn=>page.waitForFunction(fn);
  const shot=async name=>{if(out)await page.screenshot({path:join(out,engine+'-'+width+'-'+mode+'-'+name+'.png')})};
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(r.url().endsWith('/lens.js'))lens.push(r.resourceType())});
  page.setDefaultTimeout(engine==='webkit'?43000:12000);
  await page.addInitScript(()=>{
    const request=window.requestAnimationFrame.bind(window);
    window.framesRequested=0;
    window.requestAnimationFrame=cb=>{window.framesRequested++;return request(cb)};
  });
  if(mode==='noGPU')await page.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl2'?null:get.call(this,type,...args)};
    Object.defineProperty(HTMLCanvasElement.prototype,'transferControlToOffscreen',{value:undefined});
  });
  try{
    await page.goto(base,{waitUntil:'domcontentloaded',timeout:65000});await page.waitForSelector('main .hero');
    if(mode==='full'&&width>=1100){
      const first=page.locator('#nav [data-view=library]');
      await first.hover();
      assert.equal(await page.locator('#rail .rail-tracker').count(),1,'one hover lens');
      await wait(()=>document.querySelector('#rail .rail-tracker').getBoundingClientRect().height>=36);
      await first.click();
      await wait(()=>document.querySelector('main .sub'));
      assert.equal(await page.locator('[aria-current=page][data-view=library]').count(),1);
      await page.mouse.move(1,1);await page.waitForSelector('.rail-tracker',{state:'hidden'});
    }
    await click('#account [data-do=preferences]');await click('[data-do="tab:appearance"]');
    assert.equal(await page.locator('.switchGlass .switchDrop').count(),2);
    assert.equal(await page.locator('.adjust .rangeOrb').count(),3);
    const marker=page.locator('.switchGlass .switchDrop').first();
    const before=await marker.boundingBox();
    await page.locator('[data-pref=coverProgress]').uncheck();
    await page.waitForFunction(x=>document.querySelector('.switchDrop').getBoundingClientRect().x<x-12,before.x);
    await page.locator('[data-pref=font]').fill('120');
    await wait(()=>document.querySelector('[data-value=font]').textContent==='120%');
    await page.locator('[data-pref=offset]').fill('-3.5');
    await wait(()=>document.querySelector('[data-value=offset]').textContent.includes('-3.5'));
    await shot('preferences');
    await click('.qualityBadge');
    const slider=page.locator('#qualityLevel');await slider.waitFor();
    await page.locator('#qualityMenu').evaluate(el=>Promise.allSettled(el.getAnimations().map(a=>a.finished)));
    const b=await slider.boundingBox(),mx=b.x+b.width/2,my=b.y+b.height/2;
    await page.mouse.move(mx,my);await page.mouse.down();await page.mouse.move(mx+42,my,{steps:6});
    if(mode==='full'){
      await wait(()=>document.querySelector('.levelThumb').getBoundingClientRect().width>45);
      await page.waitForSelector('#lensLayer:not([hidden])');
      assert.equal(await page.locator('#lensLayer').count(),1);
      assert.equal(await page.locator('#lensLayer').evaluate(c=>getComputedStyle(c).pointerEvents),'none');
      assert(await page.evaluate(()=>{
        const script=document.querySelector('script[src$="/lens.js"]');
        const entry=document.querySelector('[data-lens-src]');
        return !!script?.integrity&&script.integrity===entry?.dataset.lensIntegrity&&script.getAttribute('src')===entry.dataset.lensSrc;
      }));
      await shot('held');
    }else if(mode==='reduce')assert.equal(lens.length,0);
    await page.mouse.up();await page.mouse.move(1,1);await page.keyboard.press('Escape');
    await page.waitForSelector('#qualityMenu',{state:'hidden'});
    if(mode==='full'){
      await page.waitForSelector('#lensLayer',{state:'hidden'});
      await page.waitForTimeout(1000);
      const a=await page.evaluate(()=>window.framesRequested);
      await page.waitForTimeout(450);
      const diff=await page.evaluate(()=>window.framesRequested)-a;
      assert.equal(diff,0,'no JS render loop at rest');
      await page.locator('[data-pref=motion]').fill('0');
      await wait(()=>!document.querySelector('#lensLayer'));
      await page.locator('[data-pref=motion]').fill('80');
      await page.emulateMedia({reducedMotion:'reduce'});
      await wait(()=>!document.querySelector('#lensLayer'));
    }else assert.equal(await page.locator('#lensLayer:visible').count(),0);
    await click('.qualityBadge');await click('[data-do="tier:standard"]');
    assert(await page.locator('#qualityMenu').isVisible());
    assert.equal(await slider.getAttribute('aria-valuetext'),'标准');
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await click('.profile');await page.waitForSelector('#login');
    await page.locator('#login [name=username]').fill('demo');
    await page.locator('#login [name=password]').fill('deliberately-invalid');
    const response=Promise.withResolvers();
    await page.route('**/api/login?*',async r=>{
      await response.promise;
      await r.fulfill({status:401,json:{error:'测试登录未通过'}});
    });
    try{
      await click('#login button');
      await page.waitForSelector('#login button[aria-busy=true]',{timeout:3000});
      assert(await page.locator('#login button').isDisabled());
    }finally{response.resolve()}
    await page.waitForSelector('#modal [role=alert]');
    assert.equal(await page.locator('#modal [role=alert]').innerText(),'测试登录未通过');
    assert(await page.locator('#login button').isEnabled());
    assert(await page.locator('#login [aria-invalid=true]').count()>0);
    await page.locator('#login input[name=password]').fill('updated');
    assert.equal(await page.locator('#login [aria-invalid=true]').count(),0);
    await page.keyboard.press('Escape');
    await page.waitForSelector('dialog',{state:'hidden'});
    assert.deepEqual(errors,[]);
    console.log(engine,width,mode,'controls, quality and accessibility passed',lens);
  }catch(error){console.log('errors',errors);await shot('failure');throw error}
  finally{await page.close()}
}
try{
  for(const mode of (process.env.MODES||'full,reduce,noGPU').split(','))await check(1440,mode);
  if(!process.env.MODES)await check(390,'full');
}finally{
  await browser.close();app.closeAllConnections();app.close();await rm(folder,{force:true,recursive:true});
}
