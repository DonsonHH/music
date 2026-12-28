import './quiet.cjs';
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
const password=randomUUID();
const app=buildServer({folder,password,username:'demo',ownerSocket:'',upstream:'http://127.0.0.1:1/music',ownerUpstream:'http://127.0.0.1:2/music'});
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
  if(mode==='blocked')await page.route('**/lens.js',r=>r.abort());
  try{
    await page.goto(base,{waitUntil:'domcontentloaded',timeout:65000});await page.waitForSelector('main .hero');
    if(mode==='full'&&width>=1100){
      // The small optical script can preload. A visitor who only reads or
      // retries the library must not create a GPU worker on each navigation.
      await wait(()=>!!window.dmLens);
      await page.evaluate(()=>new Promise(resolve=>{
        const idle=cb=>window.requestIdleCallback?requestIdleCallback(cb,{timeout:1300}):setTimeout(cb,100);
        idle(()=>idle(resolve));
      }));
      assert.equal(await page.locator('#lensLayer').count(),0,'defer the optical worker until a control needs it');
      const play=page.locator('.mainPlay'),rect=await play.boundingBox();
      await play.hover();
      await page.waitForFunction(before=>{
        const r=document.querySelector('.mainPlay').getBoundingClientRect();
        return r.width>before.width+.4&&r.height>before.height+.4;
      },rect);
      const hover=await play.boundingBox();
      assert(hover.width>rect.width+.4&&hover.height>rect.height+.4,'hover gently enlarges the main play button');
      await page.mouse.down();
      await page.waitForFunction(h=>document.querySelector('.mainPlay').getBoundingClientRect().height>h+.5,hover.height);
      await page.waitForTimeout(180);
      const pressed=await play.boundingBox();
      assert(pressed.height>hover.height&&pressed.height<rect.height*1.18&&pressed.width<rect.width*1.12,'one responsive glass body grows within its surrounding gap');
      await page.mouse.move(1,1);await page.mouse.up();
      const first=page.locator('#nav [data-view=library]');
      await first.hover();
      assert.equal(await page.locator('#rail .rail-tracker').count(),1,'one hover lens');
      await wait(()=>document.querySelector('#rail .rail-tracker').getBoundingClientRect().height>=36);
      await first.click();
      await wait(()=>document.querySelector('main .sub'));
      assert.equal(await page.locator('[aria-current=page][data-view=library]').count(),1);
      await page.mouse.move(1,1);await page.waitForSelector('.rail-tracker',{state:'hidden'});
    }
    if(['noGPU','blocked','lost'].includes(mode)){
      const first=page.locator('#nav [data-view=library]');
      await first.hover();
      if(mode==='lost'){
        await page.waitForSelector('#lensLayer:not([hidden])');
        await page.locator('#lensLayer').evaluate(el=>el.dispatchEvent(new Event('webglcontextlost')));
        await page.waitForSelector('#lensLayer',{state:'detached'});
      }
      await page.waitForSelector('.rail-tracker',{state:'hidden'});
      assert(lens.length,'the renderer was requested before falling back');
      await page.mouse.move(1,1);await first.hover();await page.mouse.down();
      await page.evaluate(()=>new Promise(requestAnimationFrame));
      assert.equal(await page.locator('.rail-tracker:visible,.control-light,.control-pulse').count(),0,'failed GL must turn off pointer effects');
      await page.mouse.up();
      if(mode!=='noGPU'){
        assert.deepEqual(errors,[]);console.log(engine,width,mode,'static controls survived renderer failure');return;
      }
    }
    await click('#account [data-do=preferences]');await click('[data-do="tab:appearance"]');
    assert.equal(await page.getByRole('switch').count(),3);
    assert.equal(await page.getByRole('switch',{name:'彩色平台图标'}).count(),1);
    assert.equal(await page.locator('.adjust').getByRole('slider').count(),3);
    const marker=page.locator('[data-pref=coverProgress]+.switchDrop');
    const before=await marker.count()?await marker.boundingBox():null;
    await page.locator('[data-pref=coverProgress]').uncheck();
    await page.waitForFunction(x=>{
      const glyph=document.querySelector('[data-pref=coverProgress]+.switchDrop');
      if(glyph&&x!==null)return glyph.getBoundingClientRect().x<x-12;
      return document.querySelector('[data-pref=coverProgress]')?.getAttribute('aria-checked')==='false';
    },before?.x??null);
    await page.locator('[data-pref=font]').fill('120');
    await wait(()=>document.querySelector('[data-value=font]').textContent==='120%');
    await page.locator('[data-pref=offset]').fill('-3.5');
    await wait(()=>document.querySelector('[data-value=offset]').textContent.includes('-3.5'));
    await shot('preferences');
    await click('.qualityBadge');await click('[data-do=speed]');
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
      await click('.qualityBadge');
      await page.locator('[data-do=speed]').hover();
      await page.waitForSelector('.control-light');
      await page.keyboard.press('Escape');
      await page.waitForSelector('#qualityMenu',{state:'hidden'});
      await page.waitForTimeout(480);
      assert.equal(await page.locator('.control-light').count(),0,'closing an overlay removes the stationary pointer highlight');
      await page.waitForSelector('#lensLayer',{state:'hidden'});
      // A cold GPU can finish preflight while we are sampling. Let the
      // newly mounted slider paint before measuring its idle frame budget.
      await page.waitForFunction(()=>!window.Worker||!window.OffscreenCanvas||!window.WebGL2RenderingContext||
        window.dmGlass&&window.dmGlass.status!=='waiting',null,{timeout:21000});
      await page.waitForTimeout(1400);
      const a=await page.evaluate(()=>window.framesRequested);
      await page.waitForTimeout(1150);
      const diff=await page.evaluate(()=>window.framesRequested)-a;
      assert.equal(diff,0,'no JS render loop at rest');
      await page.locator('[data-pref=motion]').fill('0');
      await wait(()=>!document.querySelector('#lensLayer'));
      await page.locator('[data-pref=motion]').fill('80');
      await page.waitForSelector('#lensLayer',{state:'attached'});
      await page.emulateMedia({reducedMotion:'reduce'});
      await wait(()=>!document.querySelector('#lensLayer'));
    }else assert.equal(await page.locator('#lensLayer:visible').count(),0);
    await click('.qualityBadge');await click('[data-do=speed]');
    await slider.press('Home');await slider.press('Enter');
    assert(await page.locator('#qualityMenu').isVisible());
    assert.equal(await slider.getAttribute('aria-valuetext'),'0.5×');
    assert.equal(await page.locator('audio').evaluate(a=>a.playbackRate),.5);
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
      await click('#login button:not([type=button])');
      await page.waitForSelector('#login button[aria-busy=true]',{timeout:3000});
      assert(await page.locator('#login button:not([type=button])').isDisabled());
    }finally{response.resolve()}
    await page.waitForSelector('#modal [role=alert]');
    assert.equal(await page.locator('#modal [role=alert]').innerText(),'测试登录未通过');
    assert(await page.locator('#login button:not([type=button])').isEnabled());
    assert(await page.locator('#login [aria-invalid=true]').count()>0);
    await page.locator('#login input[name=password]').fill('updated');
    assert.equal(await page.locator('#login [aria-invalid=true]').count(),0);
    if(mode==='reduce'){
      await page.unroute('**/api/login?*');
      await page.locator('#login [name=password]').fill(password);
      await click('#login button:not([type=button])');await page.waitForSelector('#browseHome');
      assert(await page.locator('#notice:visible svg').count(),'sign-in confirms success after the account library has loaded');
      await click('.profile');await click('#playerMenu [data-do=upload]');
      await page.setInputFiles('#upload [name=file]',join('starter','audio','evening.mp3'));
      await click('#upload button:not([type=button])');await page.waitForSelector('main [data-track^="l-"]');
      await page.waitForSelector('#notice:has-text("已加入私人曲库") svg');
      let checked=true;
      await page.route('**/api/platform',r=>r.fulfill({json:{checked,platforms:{}}}));
      await click('.profile');await click('#playerMenu [data-do="tab:accounts"]');
      const refresh=page.locator('[data-do=refreshAccounts]:enabled');
      await refresh.click();await page.waitForSelector('[data-do=refreshAccounts] :is(.taskDone,[data-glass-draw])');
      checked=false;await refresh.click();await page.waitForSelector('.prefError');
      assert.equal(await refresh.locator('.taskDone,[data-glass-draw]').count(),0,'partial result must not show a success mark');
    }else await page.keyboard.press('Escape');
    await page.waitForSelector('dialog',{state:'hidden'});
    assert.deepEqual(errors,[]);
    console.log(engine,width,mode,'controls, quality and accessibility passed',lens);
  }catch(error){console.log('errors',errors);await shot('failure');throw error}
  finally{await page.close()}
}
try{
  for(const mode of (process.env.MODES||'full,reduce,noGPU,lost,blocked').split(','))await check(1440,mode);
  if(!process.env.MODES||process.env.MODES==='reduce'){
    const page=await browser.newPage({viewport:{width:390,height:675},reducedMotion:'reduce'});
    await page.clock.install();
    await page.goto(base,{waitUntil:'domcontentloaded',timeout:65000});
    await page.locator('#account [data-do=preferences]').click();
    await page.locator('#sleepSelect').click();await page.getByRole('option',{name:'15 分钟'}).click();
    await page.clock.fastForward(901000);
    const timer=page.locator('#sleepSelect');
    assert.equal(await timer.getAttribute('value'),'off');
    await timer.press('Enter');await page.keyboard.press('End');await page.keyboard.press('Enter');
    assert((await page.locator('#sleepLabel').innerText()).startsWith('剩余 60:'),'an expired timer offers real choices only');
    await page.close();console.log(engine,'expired timer can be restarted');
  }
  if(!process.env.MODES)await check(390,'full');
}finally{
  await browser.close();app.closeAllConnections();app.close();await rm(folder,{force:true,recursive:true});
}
