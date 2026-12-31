import './quiet.cjs';
import {chooseLevel,inspected} from './quality-fixture.mjs';
// End-to-end account checks with an isolated library, no personal credentials.
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
import {buildServer} from '../server.mjs';
import {sendFile} from '../src/files.mjs';

const pw=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const engine=process.env.ENGINE||'chromium',width=Number(process.env.UI_WIDTH||1280);
const browser=await pw[engine].launch({headless:true,...(engine==='chromium'&&process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{})});
const folder=await mkdtemp(join(tmpdir(),'dm-signed-')),password=randomUUID();
const tracks=Array.from({length:168},(_,i)=>({id:'s-'+i,title:'Track '+i,artist:'Studio',duration:81,public:false,
  source:'netease',remoteId:String(i+1),extra:{},image:'https://p1.music.126.net/test-cover.jpg'}));
const library={tracks:Object.fromEntries(tracks.map(t=>[t.id,t])),likes:[],
  lists:[{id:'p-test',name:'Empty',ids:[]},{id:'p-all',name:'Full',ids:tracks.map(t=>t.id)}]};
await writeFile(join(folder,'library.json'),JSON.stringify(library));
const servers=[];
async function listen(app){
  servers.push(app);app.listen(0,'127.0.0.1');await once(app,'listening');
  return 'http://127.0.0.1:'+app.address().port;
}
let link=true,failAll=false,holdLossless;
const denied=new Set(['lossless','hires']);
const source=await listen(createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  if(path==='/music/inspect')return res.end(inspected(new URL(req.url,'http://localhost').searchParams));
  if(path==='/music/cookies'){
    if(req.method==='POST'){link=false;return res.end('{}')}
    return res.end(JSON.stringify(link?{netease:'unit-test'}:{}));
  }
  if(path==='/music/lyric')return res.end('[00:00]Opening\n[00:10]First\n[00:24]Second\n[00:32]Third\n[01:00]Bridge across the northern bay in the light of the last summer afternoon');
  if(path==='/music/cover_proxy')return sendFile(req,res,resolve(link?'public/art/evening.webp':'public/art/morning.webp')).catch(()=>res.destroy());
  if(path==='/music/download'){
    const tier=new URL(req.url,'http://localhost').searchParams.get('quality');
    if(tier==='lossless'&&holdLossless)await holdLossless;
    if(failAll||denied.has(tier))return res.writeHead(503).end();
    return sendFile(req,res,resolve('starter/audio/evening.mp3'),true).catch(()=>res.destroy());
  }
  if(path==='/music/user_playlists')return res.end('没有找到');
  res.writeHead(503).end();
}));
const base=await listen(buildServer({folder,password,username:'fixture',upstream:'http://127.0.0.1:1/music',ownerSocket:'',ownerUpstream:source+'/music'}));
const ctx=await browser.newContext({viewport:{width,height:820},hasTouch:width<600,reducedMotion:'reduce'});
const page=await ctx.newPage(),errors=[];
page.on('pageerror',e=>errors.push(e.name));
page.setDefaultTimeout(engine==='webkit'?50000:10000);
const click=q=>page.locator(q).first().click(),wait=f=>page.waitForFunction(f);
async function nav(q){
  if(width<=970)await click('#arrows [data-do=menu]');
  await click(q);
}
const line=()=>page.locator('#now .dockLine').textContent();
const paused=()=>page.locator('audio').evaluate(a=>a.paused);
try{
  await page.goto(base,{waitUntil:'domcontentloaded',timeout:60000});
  await click('.profile');await page.fill('#login [name=username]','fixture');
  await page.fill('#login [name=password]',password);await click('#login button:not([type=button])');
  await page.waitForSelector('#browseHome');
  await click('#account [data-do=preferences]');await click('[data-do="tab:appearance"]');
  await page.check('[data-pref=dockLyrics]');
  await click('.mainPlay');await wait(()=>document.querySelector('audio').currentTime>.1);
  await click('.mainPlay');await wait(()=>document.querySelector('audio').paused);
  await page.locator('audio').evaluate(a=>a.currentTime=27.3);
  await wait(()=>document.querySelector('#now .dockLine').textContent==='Second');
  await click('.qualityBadge');await chooseLevel(page,'标准');
  await wait(()=>{const a=document.querySelector('audio');return a.paused&&a.currentTime>26&&!a.seeking&&document.querySelector('#qualityReadout').textContent.includes('kbps')});
  await page.waitForFunction(()=>document.querySelector('#now .dockLine').textContent==='Second',null,{timeout:3000});
  assert(await paused());assert(await page.locator('#now .dockLine').isVisible());
  assert(await page.locator('#qualityMenu').isVisible());
  assert.equal(await page.locator('#qualityLevel').inputValue(),'0');
  await page.keyboard.press('Escape');
  await page.locator('[data-pref=offset]').fill('5');assert.equal(await line(),'Third');
  await page.locator('[data-pref=offset]').fill('0');assert.equal(await line(),'Second');
  const dockHeart=page.locator('#now [data-do^="like:"]'),heartBox=await dockHeart.boundingBox();
  await page.locator('audio').evaluate(a=>a.currentTime=63);
  await wait(()=>document.querySelector('#now .dockLine').textContent.startsWith('Bridge across'));
  if(heartBox){
    const long=await dockHeart.boundingBox(),bounds=await page.locator('#now').boundingBox();
    assert(long.x>heartBox.x+28&&long.x+long.width<=bounds.x+bounds.width+1,'heart follows the text within its column');
    assert.equal(await dockHeart.evaluate(b=>b.getAnimations().filter(a=>a.effect.getKeyframes().some(k=>k.translate)).length),0);
    await page.emulateMedia({reducedMotion:'no-preference'});
    await wait(()=>!matchMedia('(prefers-reduced-motion: reduce)').matches);
    await wait(()=>document.querySelector('#now .dockLine.movingTitle'));
    const travel=await page.locator('#now .dockLine').evaluate(line=>{
      const text=line.firstElementChild;
      const move=text.getAnimations().find(a=>a.animationName==='readTitle');
      if(!move)return null;
      move.pause();move.currentTime=move.effect.getTiming().duration*.94;
      return [text.getBoundingClientRect().right-line.getBoundingClientRect().right,
        line.closest('.open').getBoundingClientRect().width];
    });
    assert(travel&&Math.abs(travel[0])<2&&travel[1]<=301,'last character reaches the existing dock edge');
    await dockHeart.evaluate(b=>{
      const animate=b.animate;
      b.animate=function(frames,timing){
        if(frames[0]?.translate)window.heartTravel=timing.duration;
        return animate.call(this,frames,timing);
      };
    });
  }
  await page.locator('audio').evaluate(a=>a.currentTime=27.3);
  await wait(()=>document.querySelector('#now .dockLine').textContent==='Second'&&!document.querySelector('audio').seeking);
  await wait(()=>!document.querySelector('#now .dockLine.movingTitle'));
  if(heartBox){
    const moving=await page.evaluate(()=>window.heartTravel);
    assert(moving>=200&&moving<600,'return to a short line should animate '+JSON.stringify(await dockHeart.evaluate(b=>({
      visible:document.visibilityState,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
      position:b.getBoundingClientRect().left,animations:b.getAnimations().length,still:document.body.classList.contains('still')
    }))));
    await dockHeart.evaluate(b=>Promise.allSettled(b.getAnimations().map(a=>a.finished)));
    assert(Math.abs((await dockHeart.boundingBox()).x-heartBox.x)<2,'short line restores the compact position');
    await page.emulateMedia({reducedMotion:'reduce'});
  }
  assert(await paused());
  console.log(engine,width,'paused lyrics and offset passed');
  // Count changes to the selected rendition, not the browser's Range requests.
  await page.locator('audio').evaluate(a=>{
    window.tierChanges=[];
    new MutationObserver(()=>{
      const tier=new URL(a.src).searchParams.get('quality');
      if(tier!==window.tierChanges.at(-1))window.tierChanges.push(tier);
    }).observe(a,{attributes:true,attributeFilter:['src']});
  });
  const switchTier=async tier=>{await click('.qualityBadge');await chooseLevel(page,{lossless:'无损',hires:'Hi-Res'}[tier])};
  const restored=()=>wait(()=>{
    const a=document.querySelector('audio');
    return window.tierChanges.at(-1)==='standard'&&a.readyState>=2&&!a.seeking&&!a.error&&
      document.querySelector('#qualityReadout').textContent.includes('kbps')&&document.querySelector('#now .dockLine').textContent;
  });
  let release;
  holdLossless=new Promise(resolve=>{release=resolve});
  await switchTier('lossless');
  assert(await page.locator('#qualityMenu').isVisible());
  await click('.qualityBadge');assert(await page.locator('#qualityMenu').isHidden());
  await click('.qualityBadge');await page.waitForSelector('#qualityLevel');
  assert.equal(await page.locator('#qualityTitle').textContent(),'无损');
  // While a request is pending, the listener may start previewing a second
  // tier. Recovery must update the committed choice without moving their hand.
  const dial=page.locator('#qualityLevel'),box=await dial.boundingBox();
  await page.mouse.move(box.x+box.width*.75,box.y+box.height/2);
  await page.mouse.down();await page.mouse.move(box.x+box.width*.98,box.y+box.height/2);
  assert.equal(await dial.getAttribute('aria-valuetext'),'Hi-Res');
  release();holdLossless=null;
  await restored();
  assert(await page.locator('#qualityMenu').isVisible(),'the reopened picker follows the recovery in place');
  assert.equal(await page.locator('.qualityBadge b').innerText(),'较高品质','the fixture always serves the same 206 kbps MP3');
  assert.equal(await dial.getAttribute('aria-valuetext'),'Hi-Res','recovery does not override the live pointer');
  await page.mouse.move(box.x+box.width*.05,box.y+box.height/2);await page.mouse.up();
  assert.equal(await page.locator('#qualityTitle').textContent(),'标准');
  assert.equal(await page.locator('#qualityLevel').inputValue(),'0');
  await page.keyboard.press('Escape');await click('.qualityBadge');
  assert.equal(await page.locator('#qualityLevel').getAttribute('aria-valuetext'),'标准');
  await page.keyboard.press('Escape');
  assert(await paused());assert.equal(await line(),'Second');
  assert(Math.abs(await page.locator('audio').evaluate(a=>a.currentTime)-27.3)<.6);
  assert.deepEqual(await page.evaluate(()=>window.tierChanges),['lossless','standard']);
  await click('.mainPlay');await wait(()=>!document.querySelector('audio').paused);
  await switchTier('hires');
  await wait(()=>window.tierChanges.length>=4);await restored();
  assert.equal(await page.locator('#qualityTitle').textContent(),'标准');
  assert.equal(await page.locator('#qualityLevel').inputValue(),'0');
  assert(!await paused());assert(await page.locator('audio').evaluate(a=>a.currentTime>=26.7));
  assert.deepEqual(await page.evaluate(()=>window.tierChanges),['lossless','standard','hires','standard']);
  await click('.mainPlay');await wait(()=>document.querySelector('audio').paused);
  await page.evaluate(()=>Object.defineProperty(navigator,'connection',{value:{downlink:.2}}));
  await click('.qualityBadge');await click('[data-do=autoTier]');await restored();
  await wait(()=>document.querySelector('audio').readyState>=2&&!document.querySelector('audio').seeking);
  await page.evaluate(()=>{navigator.connection.downlink=10});
  await chooseLevel(page,'无损');
  await wait(()=>window.tierChanges.length>=6);await restored();
  assert.equal(await page.locator('[data-do=autoTier]').getAttribute('aria-pressed'),'true','failed manual selection retains auto intent');
  assert.equal(await page.locator('audio').evaluate(a=>new URL(a.src).searchParams.get('quality')),'standard','resume the previously playable target');
  await chooseLevel(page,'标准');await restored();await page.keyboard.press('Escape');
  await page.evaluate(()=>{window.tierChanges=[]});
  // Force a fresh media URL. Chromium can replay an identical rendition
  // from its media buffer without hitting the simulated offline source.
  await click('[data-do="tab:playback"]');
  await page.locator('[data-pref=priority]').click();await page.getByRole('option',{name:'网易云音乐',exact:true}).click();
  failAll=true;
  await switchTier('lossless');
  await wait(()=>window.tierChanges.length>=2&&document.querySelector('audio').error&&document.querySelector('#notice').textContent.includes('同名版本'));
  assert.deepEqual(await page.evaluate(()=>window.tierChanges),['lossless','standard']);
  assert.equal(await page.locator('#qualityTitle').textContent(),'标准');
  failAll=false;
  assert.equal(await page.locator('[data-pref=quality]').getAttribute('value'),'high');
  await page.reload({waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForSelector('.preferences');
  assert.equal(await page.locator('[data-pref=quality]').getAttribute('value'),'high');
  console.log(engine,width,'unavailable quality restores the previous tier once, preserving intent and defaults');
  await nav('#playlistNav [data-view=p-all]');
  await page.focus('#query');await page.waitForSelector('#browsePicker');
  const picker=await page.locator('#browsePicker').boundingBox();
  assert(picker.x>=0&&picker.x+picker.width<=width,'the search kind picker fits the visible viewport');
  await page.keyboard.press('Escape');
  await click('main .rowPlay[data-play=s-74]');
  assert.equal(await page.locator('#now strong').textContent(),'Track 74');
  await wait(()=>document.querySelector('audio').currentTime>.1);
  await click('.mainPlay');await wait(()=>document.querySelector('audio').paused);
  const scroll=()=>page.locator('#rightPane').evaluate(el=>el.scrollTop);
  const place=await scroll();assert(place>1000);
  if(width<=970){
    // Open and return with real pointer coordinates. Helpers may automatically
    // scroll a sticky button's original layout box into the viewport first.
    const menu=await page.locator('#arrows [data-do=menu]').boundingBox();
    await page.mouse.click(menu.x+12,menu.y+12);
    await click('#nav [data-view=library]');await page.waitForSelector('.sub h1');
    const arrow=await page.locator('#arrows [data-do=back]').boundingBox();
    await page.mouse.click(arrow.x+12,arrow.y+12);
    await page.waitForSelector('.sub .rowPlay[data-play=s-74]');
    assert(Math.abs(await scroll()-place)<4,'mobile menu preserves the same list position');
  }
  const back=await page.locator('#arrows [data-do=back]').boundingBox();
  assert(back.y>=0&&back.y<100);
  // Use the visible sticky control without auto-scrolling it into view.
  await page.mouse.click(back.x+back.width/2,back.y+back.height/2);await page.waitForSelector('.preferences');
  if(width>970){
    await click('#arrows [data-do=forward]');await page.waitForSelector('.sub .track');
    assert(Math.abs(await scroll()-place)<4,'return to the same row after navigation');
  }else{
    await nav('#playlistNav [data-view=p-all]');
    await click('main .rowPlay[data-play=s-74]');
    await wait(()=>document.querySelector('audio').currentTime>.1);
    await click('.mainPlay');
  }
  const beforeQueue=await scroll();
  await click('[data-do=queue]');
  const aligned=()=>page.locator('#queue').evaluate(el=>{
    const box=el.getBoundingClientRect(),current=el.querySelector('.current').getBoundingClientRect();
    return current.top>=el.querySelector('.heading').getBoundingClientRect().bottom&&current.bottom<=box.bottom;
  });
  assert(await aligned(),'highlighted track is inside queue viewport');
  assert(Math.abs(await scroll()-beforeQueue)<4);
  await click('#queue .current [data-do^="dequeue:"]');
  await wait(()=>document.querySelector('#queueTotal').textContent==='167 首');
  assert(await page.locator('#queue .track').count()<=96,'only the nearby queue window is mounted');
  assert(await paused(),'removing a paused track must not start playback');
  assert.equal(await page.locator('audio').getAttribute('src'),null);
  assert(await aligned());
  assert.equal(await page.locator('#queue .current').getAttribute('data-track'),'s-75');
  await page.keyboard.press('Escape');
  await click('.mainPlay');await wait(()=>document.querySelector('audio').currentTime>.15);
  await click('#tools [data-do=queue]');await click('#queue .current [data-do^="dequeue:"]');
  await wait(()=>document.querySelector('#queue .current')?.dataset.track==='s-76'&&document.querySelector('audio').currentTime>.12);
  assert(!await paused());assert(await aligned());
  const queueAnchor=await page.locator('#tools [data-do=queue]').elementHandle();
  const finishSong=()=>page.locator('audio').evaluate(a=>a.dispatchEvent(new Event('ended')));
  await finishSong();
  await wait(()=>document.querySelector('#queue .current')?.dataset.track==='s-77'&&document.querySelector('audio').currentTime>.1);
  assert(await queueAnchor.evaluate(b=>b.isConnected&&b.getAttribute('aria-expanded')==='true'));
  await page.keyboard.press('Escape');await click('.mainPlay');
  await wait(()=>document.querySelector('audio').paused);
  if(width>970){
    for(const [selector,id] of [['#account .profile','s-78'],['main [data-do="more:s-74"]','s-79']]){
      await click('.mainPlay');await wait(()=>!document.querySelector('audio').paused);
      await click(selector);await page.waitForSelector('#playerMenu button:focus');
      const focused=await page.locator('#playerMenu button:focus').elementHandle();
      await finishSong();
      await page.waitForSelector('#now [data-do="like:'+id+'"]');
      await wait(()=>!document.querySelector('audio').paused);
      assert(await focused.evaluate(b=>b.isConnected&&b===document.activeElement),'automatic advance keeps unrelated menus usable');
      await page.keyboard.press('Escape');await page.locator('#playerMenu').waitFor({state:'hidden'});
      await click('.mainPlay');await wait(()=>document.querySelector('audio').paused);
    }
  }
  console.log(engine,width,'navigation, long queue and paused removal passed');
  await nav('#playlistNav [data-view=p-test]');await page.waitForSelector('main .empty');
  await click('#now .open');await click('.stageMeta [data-do^="more:"]');
  assert.equal(await page.locator('#playerMenu [data-do^="unlist:"]').count(),0);
  assert.equal(await page.locator('#playerMenu [data-do^="enqueue:"]').count(),0);
  assert.equal(await page.locator('#playerMenu [data-do^="addTo:"]').count(),1);
  await page.keyboard.press('Escape');await page.locator('#playerMenu').waitFor({state:'hidden'});
  const emptyList=await page.locator('main .empty').elementHandle();
  const savedButton=await page.locator('.stageMeta [data-do^="like:"]').elementHandle();
  await page.locator('.stageMeta [data-do^="like:"]').focus();
  await page.keyboard.press('Enter');
  await page.waitForSelector('.stageMeta .liked');
  assert(await page.locator('.stageMeta .liked').evaluate(el=>el===document.activeElement));
  assert(await emptyList.evaluate(el=>el.isConnected),'liking a song must not destroy an unrelated playlist');
  assert.equal(await page.locator('#now .liked').count(),1);
  assert(await savedButton.evaluate(el=>el.isConnected),'a signed-in like preserves the focused button');
  await click('[data-do=collapse]');
  await nav('#playlistNav [data-view=p-all]');await click('#now .open');
  await click('.stageMeta [data-do^="more:"]');
  assert.equal(await page.locator('#playerMenu [data-do^="unlist:"]').count(),1);
  const moreButton=page.locator('.stageMeta [data-do^="more:"]');
  const unlist=page.locator('#playerMenu [data-do^="unlist:"]');
  await page.route('**/api/lists',route=>route.fulfill({status:409,json:{error:'歌单修改冲突'}}),{times:1});
  await unlist.click();await wait(()=>document.querySelector('#notice').textContent.includes('歌单修改冲突'));
  assert(await moreButton.evaluate(b=>b===document.activeElement));
  await moreButton.click();await unlist.click();
  await wait(()=>document.querySelector('#notice').textContent.includes('已从歌单移除'));
  assert(await moreButton.evaluate(b=>b===document.activeElement),'the current stage keeps focus after the library refresh');
  await moreButton.click();assert.equal(await unlist.count(),0);
  await page.keyboard.press('Escape');await page.locator('#playerMenu').waitFor({state:'hidden'});
  await page.waitForSelector('#verses .active');
  console.log(engine,width,'contextual song actions and focus passed');
  await page.waitForFunction(()=>document.querySelector('#sleeve img')?.naturalWidth>0);
  const pixel=()=>page.locator('#artWash').evaluate(c=>Array.from(c.getContext('2d').getImageData(3,7,1,1).data));
  const oldArt=await pixel();assert.equal(oldArt[3],255);
  const originalUrl=await page.locator('#sleeve img').getAttribute('src');
  const peer=await ctx.newPage();
  await peer.goto(base+'/#settings/accounts',{waitUntil:'domcontentloaded',timeout:60000});
  await peer.click('[data-do="unlink:netease"]');await peer.click('[data-do="disconnect:netease"]');
  await peer.waitForSelector('[data-do="unlink:netease"]',{state:'detached'});
  await page.bringToFront();
  await wait(()=>!document.querySelector('#verses button'));
  assert.equal(await page.locator('#sleeve img').count(),0);
  assert.deepEqual(await pixel(),[0,0,0,0]);
  assert(await page.locator('#stage').isHidden());
  await click('#now .open');
  await wait(()=>document.querySelector('#sleeve img')?.naturalWidth>0);
  assert.notEqual(await page.locator('#sleeve img').getAttribute('src'),originalUrl);
  assert.notDeepEqual(await pixel(),oldArt);
  await peer.close();
  console.log(engine,width,'old cover and lyrics discarded on a binding change in another tab');
  assert.deepEqual(errors,[]);
}finally{
  await browser.close();
  for(const s of servers){s.closeAllConnections();s.close()}
  await rm(folder,{recursive:true,force:true});
}
