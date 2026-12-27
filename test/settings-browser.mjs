import './quiet.cjs';
import {chooseLevel} from './quality-fixture.mjs';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {mkdtemp,rm,mkdir,readFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {tmpdir} from 'node:os';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
import {buildServer} from '../server.mjs';
const require=createRequire(import.meta.url);
const pw=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const engine=process.env.ENGINE||'chromium';
const output=resolve('.cache/settings');
await mkdir(output,{recursive:true});
const folder=await mkdtemp(join(tmpdir(),'dm-prefs-'));
const remote=process.env.TEST_ORIGIN,username=remote?process.env.TEST_USER:'test-owner';
const password=remote?(await readFile(process.env.TEST_PASSWORD_FILE,'utf8')).trim():randomUUID();
const resolver=remote?null:createServer((req,res)=>{
  if(req.url==='/music/cookies')return res.end('{}');
  res.writeHead(503).end();
});
if(resolver){resolver.listen(0,'127.0.0.1');await once(resolver,'listening')}
const server=remote?null:buildServer({folder,username,password,ownerSocket:'',ownerUpstream:'http://127.0.0.1:'+resolver.address().port+'/music'});
if(server){server.listen(0,'127.0.0.1');await once(server,'listening')}
const url=remote||'http://127.0.0.1:'+server.address().port;
if(remote&&(!remote.startsWith('https://')||new URL(remote).origin!==remote))throw Error('Use the exact HTTPS site origin');
const browser=await pw[engine].launch({headless:true,...(engine==='chromium'&&process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{})});
async function run(width,height){
 const ctx=await browser.newContext({viewport:{width,height},hasTouch:width<=500,colorScheme:'dark',reducedMotion:'reduce'});
 const p=await ctx.newPage(),errors=[],platformResponses=[];
 const shot=key=>p.screenshot({path:join(output,engine+'-'+width+'-'+key+'.png')});
 const click=sel=>p.locator(sel).first().click();
 const button=key=>click('[data-do="'+key+'"]');
 const prefs=key=>p.locator('[data-pref="'+key+'"]');
 const settings=()=>click('#account [data-do=preferences]');
 const checkWidth=async()=>assert(await p.evaluate(()=>document.querySelector('#rightPane').scrollWidth<=document.querySelector('#rightPane').clientWidth+1));
 p.setDefaultTimeout(30000);
 p.on('pageerror',e=>errors.push(e.name));
 p.on('response',async r=>{
   if(!r.url().endsWith('/api/platform'))return;
   try{
    const data=await r.json();
    platformResponses.push({keys:Object.keys(data),status:r.status()});
    if(/"(?:cookie|cookies|extra|key|url|image_url|token)"\s*:/i.test(JSON.stringify(data)))errors.push('unfiltered');
   }catch{}
 });
 let step='open';
 try{
  await p.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
  await p.waitForSelector('.card');await click('.card[data-play=coast]');await p.waitForFunction(()=>document.querySelector('audio').currentTime>.15);
  step='playback';await settings();await p.waitForSelector('.preferences');await checkWidth();
  assert.equal(new URL(p.url()).hash,'#settings');
  assert.equal(await p.locator('[data-do="tab:accounts"]').count(),0);
  assert.equal((await ctx.request.post(url+'/api/platform',{headers:{Origin:url,'X-Donson':'1'},data:{action:'bindings'}})).status(),401);
  // Check the visible control directly. Adopting an element handle can stall
  // in WebKit even after the browser has reported the slider as visible.
  step='default quality';await prefs('quality').click();
  await p.waitForFunction(()=>document.querySelector('#qualityLevel')?.getBoundingClientRect().width>0);
  await chooseLevel(p,'无损');
  assert(await p.locator('#qualityMenu').isVisible());await p.keyboard.press('Escape');
  step='priority';await prefs('priority').click();await p.getByRole('option',{name:'QQ 音乐',exact:true}).click();
  step='sleep';await prefs('fallback').uncheck();await prefs('sleep').click();await p.getByRole('option',{name:'本曲结束',exact:true}).click();
  step='stream info';await p.waitForFunction(()=>document.querySelector('.prefHead [data-stream-info]').innerText.includes('kbps'));
  await shot('playback');
  await button('next');
  await p.waitForFunction(()=>document.querySelector('.prefHead strong').textContent==='晨光'&&document.querySelector('audio').currentTime>0);
  await p.locator('audio').evaluate(a=>{a.currentTime=a.duration-.32});
  await p.waitForFunction(()=>document.querySelector('audio').ended&&document.querySelector('#sleepSelect').value==='off');
  step='appearance';await button('tab:appearance');await prefs('theme').click();await p.getByRole('option',{name:'浅色',exact:true}).click();
  await prefs('font').fill('125');await prefs('offset').fill('1.2');await prefs('motion').fill('0');
  await checkWidth();await shot('appearance');
  assert(await p.locator('body').evaluate(el=>el.classList.contains('light')&&el.classList.contains('still')));
  await p.reload({waitUntil:'domcontentloaded',timeout:60000});await p.waitForSelector('.lyricSample');await settings();
  assert.equal(await prefs('quality').getAttribute('value'),'lossless');assert(!await prefs('fallback').isChecked());
  assert.equal(await prefs('priority').getAttribute('value'),'qq');
  await button('tab:appearance');assert.equal(await prefs('offset').inputValue(),'1.2');
  await button('resetPrefs');await button('tab:playback');await button('resetPrefs');
  step='login';await click('.profile');await p.fill('[name=username]',username);await p.fill('[name=password]',password);await click('#login button:not([type=button])');
  await p.waitForSelector('#browseHome');await settings();await p.waitForSelector('[data-do="tab:accounts"]');await button('tab:accounts');
  await p.waitForFunction(()=>!document.querySelector('[data-do=refreshAccounts]').disabled);
  assert.equal(await p.locator('.platformLine').count(),12);assert.equal(await p.locator('.prefError').count(),0);
  await checkWidth();await shot('accounts');
  if(process.env.TEST_QR==='1'&&width>900){
   step='refresh';await button('refreshAccounts');await p.waitForFunction(()=>!document.querySelector('[data-do=refreshAccounts]').disabled,null,{timeout:42000});
   assert.equal(await p.locator('.prefError').count(),0);
   for(const method of ['qq','netease','kugou','bilibili','qq_wx']){
    step='QR '+method;
    await button('connect:'+(method==='qq_wx'?'qq':method));
    if(method.startsWith('qq'))await button('qr:'+method);
    await p.waitForFunction(()=>document.querySelector('#qrFrame img')?.naturalWidth>50||document.querySelector('#qrAgain')?.hidden===false,null,{timeout:35000});
    const ok=await p.locator('#qrFrame img').count();
    if(!ok){console.log('unavailable',method,await p.locator('#qrText').textContent());errors.push('QR '+method)}
    if(method==='qq'&&ok){
      const poll=await p.waitForResponse(r=>r.url().endsWith('/api/platform')&&r.request().postDataJSON()?.action==='poll',{timeout:46000});
      assert.equal((await poll.json()).status,'waiting');
    }
    await click('#modal [data-do=close]');
    await p.waitForTimeout(1350);
   }
  }
  step='logout';await click('.profile');await button('logout');await p.waitForSelector('.profile:has-text("登录")');
  assert.deepEqual(errors,[]);console.log({width,engine,platformResponses:platformResponses.length,status:'ok'});
 }catch(e){
  console.error({width,step,errors,platformResponses,reason:e.name});
  if(!step.startsWith('QR')&&step!=='login')await shot('error');
  process.exitCode=1;
 }finally{
  try{await ctx.request.post(url+'/api/logout',{headers:{Origin:url,'X-Donson':'1'},data:{},timeout:6000})}catch{}
  await ctx.close();
 }
}
try{
 for(const [width,height] of [[1440,900],[390,844],[320,660]])await run(width,height);
}finally{
 await browser.close();if(resolver){resolver.closeAllConnections();resolver.close()}if(server){server.closeAllConnections();server.close()}
 await rm(folder,{recursive:true,force:true});
}
