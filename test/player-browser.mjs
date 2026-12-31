import './quiet.cjs';
import {chooseLevel} from './quality-fixture.mjs';
// Real browser, local player and synthetic provider. No real account or external network.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {mkdir,mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
import {buildServer} from '../server.mjs';
import {sendFile} from '../src/files.mjs';

const pw=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const engine=process.env.ENGINE||'chromium';
const browser=await pw[engine].launch({headless:true,...(engine==='chromium'&&process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{})});
const output=resolve('.cache/player/screens'),folder=await mkdtemp(join(tmpdir(),'music-player-'));
await mkdir(output,{recursive:true});
const song={id:'s-dusk',title:'暮色列车',artist:'Donson Studio',album:'Evening Breeze',duration:81,
  source:'netease',remoteId:'123',public:true,extra:{},image:'https://p1.music.126.net/cover.jpg'};
await writeFile(join(folder,'library.json'),JSON.stringify({tracks:{[song.id]:song},likes:[],lists:[]}));
const servers=[];
async function serve(s){
  servers.push(s);s.listen(0,'127.0.0.1');await once(s,'listening');
  return 'http://127.0.0.1:'+s.address().port;
}
const origin=await serve(createServer((req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  if(path==='/music/cookies')return res.end('{}');
  if(path==='/music/lyric')return res.end('[00:00]潮声在车窗外\n[00:08]下一站是蔚蓝\n[00:16]月光慢慢落下\n[00:24]最后一班列车\n[00:32]正开往夜的彼端\n[00:40]我们靠着窗\n[00:48]听世界变得安静');
  if(path==='/music/cover_proxy')return sendFile(req,res,resolve('public/art/evening.webp')).catch(()=>res.destroy());
  if(path==='/music/download')return sendFile(req,res,resolve('starter/audio/evening.mp3'),true).catch(()=>res.destroy());
  res.writeHead(404).end();
}));
const base=await serve(buildServer({folder,username:'sample',password:randomUUID(),upstream:origin+'/music',ownerSocket:'',ownerUpstream:'http://127.0.0.1:2/music'}));
const widths=process.env.WIDTHS?.split(',').map(Number)||[1440,390,320,844];
async function scenario(width){
  const height=({1440:900,390:844,320:640,844:390,1024:768,768:1024,375:667,667:375,1366:768,568:320,600:580,580:575,540:360,960:540,800:600})[width]||820;
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<1000,reducedMotion:'reduce',colorScheme:width===320?'light':'dark'});
  const page=await context.newPage(),errors=[],requests=[];
  await page.addInitScript(()=>localStorage.setItem('dm.visitor.preferences','{"coverProgress":true,"preload":false}'));
  page.setDefaultTimeout(engine==='webkit'?50000:10000);
  const click=s=>page.locator(s).first().click();
  const shot=async name=>{await page.screenshot({path:join(output,engine+'-'+width+'-'+name+'.png')})};
  page.on('pageerror',err=>errors.push(err.message));
  page.on('request',r=>{const u=new URL(r.url());if(u.pathname.startsWith('/api/audio/'))requests.push(u.searchParams.get('quality'))});
  const wait=fn=>page.waitForFunction(fn);
  try{
    await page.goto(base,{waitUntil:'domcontentloaded'});
    await page.waitForSelector('#now .open');await page.waitForSelector('main .track');
    assert.equal(requests.length,0);
    await click('.qualityBadge');
    assert.equal(await page.locator('#qualityMenu input[type=range]').count(),0,'The bundled local sample has only one original encoding');
    assert.match(await page.locator('#qualityMenu').innerText(),/原文件/);
    await click('[data-do=speed]');await chooseLevel(page,'1.25×');
    assert.equal(await page.locator('audio').evaluate(a=>a.playbackRate),1.25);
    await page.keyboard.press('Escape');
    await click('#account [data-do=preferences]');await click('[data-pref=quality]');await chooseLevel(page,'标准');
    assert(await page.locator('#qualityMenu').isVisible());
    await page.keyboard.press('Escape');
    assert.equal(requests.length,0);
    await click('#arrows [data-do=back]');
    await click('.track[data-track="s-dusk"] .rowPlay');
    await wait(()=>document.querySelector('audio').currentTime>.1);
    await click('.mainPlay');
    await wait(()=>document.querySelector('audio').paused);
    await page.locator('#seek').evaluate(input=>{
      input.value=String(27000/document.querySelector('audio').duration);
      input.dispatchEvent(new Event('input'));
    });
    await wait(()=>{const a=document.querySelector('audio');return a.paused&&!a.seeking&&Math.abs(a.currentTime-27)<.5});
    await wait(()=>document.querySelector('#now .currentSource'));
    assert.equal(await page.locator('audio').evaluate(a=>a.playbackRate),1.25);
    assert.equal(await page.locator('audio').evaluate(a=>new URL(a.src).searchParams.get('quality')),'standard');
    await click('.qualityBadge');assert.equal(await page.locator('#qualityLevel').count(),0);
    await page.keyboard.press('Escape');
    await click('#account [data-do=preferences]');await click('[data-pref=quality]');
    await shot('quality');
    const input=page.locator('#qualityMenu input[type=range]'),box=await input.boundingBox();
    const pausedAt=await page.locator('audio').evaluate(a=>a.currentTime);
    assert(await page.locator('audio').evaluate(a=>a.paused&&!a.seeking));
    const start=requests.length;
    await page.locator('audio').evaluate(a=>{
      window.switches=0;
      new MutationObserver(rows=>{window.switches+=rows.length}).observe(a,{attributes:true,attributeFilter:['src']});
    });
    await page.mouse.move(box.x+box.width*.25,box.y+box.height/2);
    await page.mouse.down();await page.mouse.move(box.x+box.width*.66,box.y+box.height/2,{steps:8});
    assert.equal(await input.getAttribute('aria-valuetext'),'无损');
    assert.equal(requests.length,start);
    assert.equal(await page.evaluate(()=>window.switches),0);
    await page.mouse.up();
    await page.waitForFunction(pos=>{const a=document.querySelector('audio');return a.src.includes('quality=lossless')&&a.paused&&!a.seeking&&Math.abs(a.currentTime-pos)<.5},pausedAt);
    await wait(()=>document.querySelector('#qualityReadout').textContent.includes('MP3'));
    assert.equal(await page.locator('audio').evaluate(a=>a.playbackRate),1.25);
    assert(requests.slice(start).every(q=>q==='lossless'));
    assert.equal(await page.evaluate(()=>window.switches),1,'one rendition for one release, regardless of range requests');
    assert(await page.locator('#qualityMenu').isVisible(),'drag release keeps the live quality readout in view');
    assert.equal(await input.inputValue(),'200');
    assert.match(await page.locator('#qualityMenu [data-stream-info]').textContent(),/MP3.*kbps/);
    assert.equal(await input.getAttribute('aria-valuetext'),'无损');
    await shot('actual');
    await page.keyboard.press('ArrowRight');
    assert.equal(await input.getAttribute('aria-valuetext'),'Hi-Res');
    const quality=()=>page.locator('audio').evaluate(a=>new URL(a.src).searchParams.get('quality'));
    assert.equal(await quality(),'lossless');
    await page.keyboard.press('Escape');
    assert(await page.locator('#qualityMenu').isHidden());
    assert.equal(await quality(),'lossless');
    await click('[data-pref=quality]');
    await input.focus();
    await page.keyboard.press('Tab');
    assert(await page.locator('#qualityMenu').isHidden(),'tab leaves the quality menu');
    assert((await page.locator('#player').boundingBox()).x>=6,'mini player floats within safe viewport');
    await page.evaluate(()=>document.querySelector('#rightPane').scrollTo(0,0));
    await shot('dock');
    await click('#now .open');
    await page.waitForSelector('#verses .active');
    await page.waitForFunction(()=>document.querySelector('#sleeve img')?.naturalWidth>0);
    await wait(()=>document.querySelector('.edgeSeek')?.getAttribute('aria-valuenow')>20);
    await shot('stage');
    const fits=async()=>{
      const issues=await page.evaluate(()=>{
        const buttons=[...document.querySelectorAll('#controls button,#tools button,#stage .stageTop button,#stage .stageMeta button,#seek,#volume')];
        const sizes=buttons.map(x=>[x.dataset.do||x.id,x.getBoundingClientRect()]).filter(([,r])=>r.width);
        const bad=sizes.filter(([,r])=>r.x<-.1||r.right>innerWidth+.1||r.top<-.1||r.bottom>innerHeight+.1).map(([k])=>k);
        for(const [name,r] of sizes)if(['seek','volume'].includes(name)&&r.height<24)bad.push(name+' drag area');
        for(const [name,a] of sizes)for(const [other,b] of sizes){
          if(name!==other&&Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)bad.push(name+' / '+other);
        }
        return bad;
      });
      assert.deepEqual(issues,[]);
    };
    await fits();
    const art=await page.locator('.bigCover').boundingBox();
    if(height>width&&width<=600)assert(art.width>Math.min(200,width*.55),'portrait cover visible');
    await page.mouse.click(art.x+art.width-1,art.y+art.height*.5);
    await wait(()=>{const a=document.querySelector('audio');return a.paused&&!a.seeking&&Math.abs(a.currentTime/a.duration-.375)<.025});
    await page.locator('.edgeSeek').focus();
    await page.keyboard.press('ArrowRight');
    await wait(()=>{const a=document.querySelector('audio');return a.paused&&!a.seeking&&a.currentTime>33});
    await click('[data-do="lyricView"]');
    await fits();
    await shot('alternate');
    if(width>=760||width>height)await click('[data-do="lyricView"]');
    // WebKit/WMF can first emit a seeked at 0, then repair that seek.
    // Check the actual decoder position, not just the first event.
    await page.locator('audio').evaluate(a=>{
      const record=()=>{
        if(a.seeking||Math.abs(a.currentTime-16)>=.5)return;
        window.cueTime=a.currentTime;
        for(const e of events)a.removeEventListener(e,record);
      };
      const events=['seeked','playing','timeupdate'];
      for(const e of events)a.addEventListener(e,record);
    });
    await click('#verses button:nth-child(3)');
    await page.waitForFunction(()=>!document.querySelector('audio').paused&&Math.abs(window.cueTime-16)<.5,null,{timeout:10000});
    await click('.mainPlay');
    await click('[data-do="queue"]');await page.waitForSelector('#queue .track');
    await page.keyboard.press('Escape');
    await click('.qualityBadge');await shot('stage-level');
    await click('[data-do=speed]');await chooseLevel(page,'1×');
    assert.equal(await page.locator('audio').evaluate(a=>a.playbackRate),1);
    await wait(()=>{const a=document.querySelector('audio');return a.src.includes('quality=lossless')&&a.paused&&a.currentTime>=15.9&&!a.seeking});
    await click('[data-do="collapse"]');await click('#arrows [data-do=back]');
    await click('.card[data-play="morning"]');
    await wait(()=>document.querySelector('audio').currentTime>.05);
    await click('.open');await page.waitForSelector('#verses .active');
    await page.locator('audio').evaluate(a=>{a.currentTime=31});
    await wait(()=>document.querySelector('audio').currentTime>30&&!document.querySelector('audio').seeking);
    await page.waitForFunction(()=>document.querySelector('#sleeve img')?.naturalWidth>0);
    await shot('studio');
    const handle=await page.locator('#grabber').boundingBox();
    await page.mouse.move(handle.x+15,handle.y+2);await page.mouse.down();
    await page.mouse.move(handle.x+15,handle.y+96,{steps:6});await page.mouse.up();
    assert(await page.locator('#stage').isHidden());
    assert(!(await page.locator('audio').evaluate(a=>a.paused)));
    await click('.mainPlay');await click('#tools [data-do=queue]');
    await shot('queue');await page.keyboard.press('Escape');
    assert(await page.locator('#queue').isHidden());
    if(width===1440){
      await click('#account [data-do=preferences]');await click('[data-do="tab:appearance"]');
      assert.equal(await page.locator('[data-pref=dockLyrics]').count(),1);
      await page.check('[data-pref=dockLyrics]');
      await click('.mainPlay');
      await wait(()=>!!document.querySelector('#now .dockLine')?.textContent);
      await click('.open');await page.waitForSelector('#verses .active');
      // Two automation calls may straddle a cue. Compare in the same frame,
      // and require both views to advance together at the following cue.
      const snapshot=()=>page.evaluate(()=>({
        dock:document.querySelector('#now .dockLine').textContent,
        active:document.querySelector('#verses .active').textContent,
        playing:!document.querySelector('audio').paused
      }));
      const first=await snapshot();
      assert(first.playing&&first.active);assert.equal(first.active,first.dock);
      await page.waitForFunction(line=>document.querySelector('#verses .active')?.textContent!==line,first.active);
      const next=await snapshot();
      assert(next.playing&&next.active!==first.active);assert.equal(next.active,next.dock);
      await click('[data-do=collapse]');await click('.mainPlay');
      await page.uncheck('[data-pref=dockLyrics]');
      assert(await page.locator('#now .dockLine').isHidden());
    }
    if(width===390&&engine==='chromium'){
      const client=await context.newCDPSession(page);
      async function drag(sel,dx,cancel=false){
        const r=await page.locator(sel).boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;
        const send=(type,offset)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'||type==='touchCancel'?[]:[{x:x+offset,y}]});
        await send('touchStart',0);
        for(let i=1;i<=6;i++)await send('touchMove',i*dx/6);
        await send(cancel?'touchCancel':'touchEnd',dx);
      }
      await drag('#now .open',-64);
      await wait(()=>document.querySelector('audio').src.endsWith('/evening')&&document.querySelector('audio').currentTime>.4);
      assert(await page.locator('#stage').isHidden());
      await page.tap('#now .mini img');await page.waitForSelector('.bigCover');
      await drag('.bigCover',78);
      await wait(()=>document.querySelector('audio').src.endsWith('/morning')&&!document.querySelector('audio').paused);
      await page.tap('.qualityBadge');await page.tap('[data-do=speed]');await page.waitForSelector('#qualityLevel');
      const original=await page.locator('#qualityLevel').inputValue();
      await drag('#qualityLevel',112,true);
      assert.equal(await page.locator('#qualityLevel').inputValue(),original,'cancelled touch restores the prior tier');
      await drag('#qualityLevel',112);
      assert(await page.locator('#qualityMenu').isVisible(),'touch release keeps the selected tier in view');
      assert.equal(await page.locator('#qualityLevel').inputValue(),'600');
      await page.tap('.qualityBadge');await wait(()=>document.querySelector('#qualityMenu').hidden);
      assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('dm.visitor.preferences')).speed),2);
      assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('dm.visitor.preferences')).quality),'lossless');
      assert((await page.locator('audio').evaluate(a=>a.src)).endsWith('/morning'));
    }
    assert.deepEqual(errors,[]);
    console.log(engine,width,height,'passed');
  }catch(e){await shot('failure');console.error({width,errors,media:await page.locator('audio').evaluate(a=>[a.currentTime,a.paused,a.seeking,a.readyState,a.error?.code,new URL(a.src||location.href).searchParams.get('quality')])});throw e}
  finally{await context.close()}
}
try{for(const width of widths)await scenario(width)}
finally{
  await browser.close();
  for(const server of servers){server.closeAllConnections();server.close()}
  await rm(folder,{recursive:true,force:true});
}
