import './quiet.cjs';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import {mkdtemp,writeFile,mkdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildServer} from '../server.mjs';

// A complete private queue and deliberately long credits. The fixture
// refuses media and writes, even when exercising keyboard shortcuts.
const engine=process.env.ENGINE||'chromium',shots=process.env.UI_SHOTS;
const pw=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const folder=await mkdtemp(join(tmpdir(),'dm-menu-')),password=randomUUID();
const tracks=Array.from({length:281},(_,n)=>({
  id:'s-'+n,source:'qq',remoteId:'example'+n,duration:120,extra:{},public:false,
  title:n?'海风练习曲 '+n:'潮汐来信 · 去往北岸的列车经过那座久违的灯塔和山谷（特别编曲版）',
  artist:n?'北岸':'北岸、云中漫步、青苔石阶、潮汐小队、南方海湾、远方来信、又一场夏雨、拾光工作室'
}));
await writeFile(join(folder,'library.json'),JSON.stringify({tracks:Object.fromEntries(tracks.map(t=>[t.id,t])),likes:['s-0'],lists:[{id:'p-only',name:'本地清单',ids:[]}]}));
const app=buildServer({folder,password,username:'demo',ownerSocket:'',
  upstream:'http://127.0.0.1:1/music',ownerUpstream:'http://127.0.0.1:2/music'});
app.listen(0,'127.0.0.1');await once(app,'listening');
const origin='http://127.0.0.1:'+app.address().port;
const browser=await pw[engine].launch({headless:true,...engine==='chromium'&&process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{}});
const page=await browser.newPage({viewport:{width:2278,height:1237},colorScheme:'dark',reducedMotion:'no-preference'});
const errors=[];
let probes=0;
page.on('pageerror',e=>errors.push(e.message));
page.setDefaultTimeout(engine==='webkit'?45000:25000);
const one=selector=>page.locator(selector).first();
const shot=async name=>{if(shots)await page.screenshot({path:join(shots,engine+'-menus-'+name+'.png')})};
const close=async selector=>{await page.keyboard.press('Escape');await one(selector).waitFor({state:'hidden'})};
const queue='#queue',button='#tools [data-do=queue]',menu='#playerMenu',badge='.qualityBadge';
const settle=selector=>page.waitForFunction(s=>{
  const p=document.querySelector(s);
  return p&&!p.hidden&&getComputedStyle(p).scale==='none'&&Number(getComputedStyle(p).opacity)>.99&&
    !p.getAnimations().some(a=>a.playState==='running')&&!p.closest('[data-glass-arriving]');
},selector);
async function queueGeometry(width,stage){
  // A connected Menu finishes travelling after its labels have faded in.
  await page.waitForFunction(()=>{
    const q=document.querySelector('#queue'),t=document.querySelector('#tools [data-do=queue]');
    return Math.abs(t.getBoundingClientRect().top-q.getBoundingClientRect().bottom-8)<=2;
  },null,{timeout:3500});
  const g=await page.evaluate(()=>{
    const box=s=>document.querySelector(s).getBoundingClientRect();
    const q=box('#queue'),t=box('#tools [data-do=queue]'),rows=box('.queueRows');
    return {gap:Math.round(t.top-q.bottom),width:q.width,height:q.height,rows:rows.height,
      contains:t.left+t.width/2>q.left&&t.left+t.width/2<q.right,
      inside:q.left>=0&&q.top>=0&&q.right<=innerWidth+1&&q.bottom<=innerHeight,
      glass:document.querySelector('#queue').parentElement.dataset.opening||'native',
      horizontal:document.querySelector('#queue').scrollWidth-document.querySelector('#queue').clientWidth};
  });
  console.log(engine,'queue',width,stage,g);
  assert(g.gap>=5&&g.gap<=12&&g.contains&&g.inside&&g.horizontal<=1&&g.rows>=54&&g.height<=535);
}
async function hover(selector,quiet=false){
  const el=one(selector);
  await page.mouse.move(4,4);await page.waitForTimeout(260);
  const style=()=>el.evaluate(b=>{
    const s=getComputedStyle(b);
    return {color:s.color,edge:s.boxShadow,fill:s.backgroundColor,pattern:s.backgroundImage,
      border:parseFloat(s.borderWidth)===0||s.borderColor==='rgba(0, 0, 0, 0)'};
  });
  const original=await style();
  if(quiet)assert(original.edge==='none'&&original.pattern==='none'&&original.fill==='rgba(0, 0, 0, 0)'&&original.border,
    selector+' idle '+JSON.stringify(original));
  await el.hover();await page.waitForTimeout(320);
  const pointed=await style();
  if(quiet&&await page.evaluate(()=>matchMedia('(hover:hover) and (pointer:fine)').matches))
    assert.notEqual(pointed.edge,'none',selector+' hover ring');
  if(!quiet)assert.equal(pointed.color,original.color,selector+' keeps the glyph colour');
}
try{
  if(shots)await mkdir(shots,{recursive:true});
  const login=await page.request.post(origin+'/api/login',{headers:{origin,'x-donson':'1'},data:{username:'demo',password}});
  assert(login.ok());
  const session=await (await page.request.get(origin+'/api/session')).json();
  let omitVersion=false,revision=1,detail='',holdMine;
  await page.addInitScript(()=>{
    localStorage.setItem('dm.owner.preferences',JSON.stringify({quality:'auto'}));
    Object.defineProperty(navigator,'connection',{value:{downlink:10}});
  });
  await page.route('**/*',async r=>{
    const u=new URL(r.request().url()),p=u.pathname;
    if(![origin,'null'].includes(u.origin)||p.startsWith('/api/audio/')||r.request().method()!=='GET'){
      errors.push('unexpected media, external request or write');return r.abort();
    }
    if(p==='/api/explore'){
      const op=u.searchParams.get('op');
      if(op==='mine'){
        if(holdMine)await holdMine.promise;
        const items=Array.from({length:63},(_,i)=>({id:revision+'-handle-'+i,preferenceId:i.toString(16).padStart(32,'0'),
          title:i===62?'远方的山谷':i===4?'A'.repeat(200):i<2?'同名歌单':'海边清单 '+i,source:i?'qq':'netease',type:'playlist'}));
        return r.fulfill({json:{connected:true,items:items.slice(0,Number(u.searchParams.get('shelf'))||60),playlistCount:items.length,tracks:[]}});
      }
      if(op==='detail')detail=u.searchParams.get('id');
      const rows=tracks.slice(0,13).map(t=>{
        const original={...t,cover:'/art/radio.webp',saved:true};
        return {...original,variants:[original,{...original,id:t.id+'-b',source:'kugou',saved:false}]};
      });
      return r.fulfill({json:{items:[],tracks:['search','detail'].includes(op)?rows:[],warnings:[],filtered:18}});
    }
    if(p.startsWith('/api/lyrics/'))return r.fulfill({json:{source:'qq',lrc:'[00:00]海风经过\n[00:04]拂过灯塔'}});
    if(p.startsWith('/api/quality/')){
      if(u.searchParams.get('cached')==='1')return r.fulfill({json:{source:'qq',state:'uncached',tiers:[]}});
      const headers=omitVersion?{}:{'X-Music-Levels-Version':session.inspectionVersion};
      probes++;return r.fulfill({headers,json:{source:'qq',tiers:['standard','high','lossless'],state:'ready'}});
    }
    return r.continue();
  });
  await page.goto(origin,{waitUntil:'domcontentloaded',timeout:60000});await one('#browseHome').waitFor();
  await one('#now strong.movingTitle').waitFor({timeout:3000});
  assert(await one('#now .open').evaluate(b=>b.offsetWidth<=300&&b.querySelector('strong span').offsetWidth>b.querySelector('strong').clientWidth));
  const manage=one('[data-do="browse:manage"]'),shelf='#modal .shelfRow';
  await page.setViewportSize({width:1119,height:717});
  // Measure from the actual click, excluding the driver's wait for resize frames.
  await manage.evaluate(b=>b.addEventListener('click',()=>{
    const start=performance.now();
    const watch=new MutationObserver(()=>{
      if(!document.querySelector('#modal[open] .shelfRow'))return;
      watch.disconnect();
      requestAnimationFrame(()=>window.shelfReadyMs=performance.now()-start);
    });
    watch.observe(document.querySelector('#modal'),{subtree:true,childList:true});
  },{once:true}));
  await manage.click();
  await one(shelf).waitFor();
  const ready=await page.waitForFunction(()=>window.shelfReadyMs);
  const elapsed=await ready.jsonValue();console.log(engine,'playlist first frame',elapsed,'ms');
  assert(elapsed<4000);
  await settle('#modal');
  const row=i=>page.locator(shelf).nth(i);
  await hover('.shelfRow [data-shelf=down]');
  assert(await one('.shelfList').evaluate(el=>el.scrollWidth===el.clientWidth&&el.scrollHeight>el.clientHeight),
    'hovering the rightmost button must leave just the vertical scroll range');
  await hover('#modal [data-do=close]');
  await hover('.shelfFoot [data-shelf=reset]');
  await hover('.shelfFoot .primary');
  await hover('.shelfRow [data-shelf=hide]');
  await page.setViewportSize({width:2278,height:1237});
  await row(2).locator('[data-shelf=up]').press('Enter');
  await row(1).locator('[data-shelf=up]').press('Enter');
  assert.match(await row(0).textContent(),/海边清单 2/);
  assert(await row(0).evaluate(r=>r.contains(document.activeElement)));
  await row(1).locator('[data-shelf=hide]').click();
  await row(2).locator('[data-shelf=pin]').click();
  await hover('.shelfRow [data-shelf=pin][aria-pressed=true]');
  assert(await row(0).locator('[data-shelf=up]').isDisabled());
  await shot('shelf');
  await one('[data-shelf=more]').click();
  await row(62).locator('[data-shelf=pin]').click();
  await close('dialog');await manage.waitFor();
  const pinned='#playlistNav [data-do^="browse:pinned:"]';
  await one(pinned).waitFor();
  assert.equal(await page.locator(pinned).count(),2);
  assert.equal(await one('#playlistNav [data-view="p-only"]').textContent(),'本地清单');
  assert.equal(await one('#browseHome .card').getAttribute('title'),'海边清单 2');
  assert.equal(await page.locator('#browseHome .card[title="同名歌单"]').count(),1);
  assert.doesNotMatch(await page.evaluate(()=>JSON.stringify(localStorage)),/handle-|远方的山谷|同名歌单/);
  revision++;holdMine=Promise.withResolvers();
  await page.reload({waitUntil:'domcontentloaded'});
  await one('#nav [data-view=library]').click();await one('#content .track').waitFor();
  await one('#content .track .rowPlay').focus();
  holdMine.resolve();holdMine=null;
  await one(pinned).waitFor({timeout:5000});
  assert(await one('#content .track .rowPlay').evaluate(b=>document.activeElement===b),'a late shelf response leaves the current view alone');
  await hover('[data-do=findSongs]');
  await page.locator(pinned).last().click();
  await page.waitForSelector('.browseTitle h1');await page.waitForFunction(()=>!document.querySelector('.browseWait'));
  assert.equal(detail,'2-handle-62');assert.equal(await one(pinned+'.selected').textContent(),'远方的山谷');
  await hover('[data-do="browse:find"]');
  await one('#nav [data-view=home]').click();
  for(const width of [390,320]){
    await page.setViewportSize({width,height:720});await manage.click();await one(shelf).waitFor();await settle('#modal');
    assert(await one(shelf).evaluate(r=>r.scrollWidth<=r.clientWidth+1&&r.closest('dialog').scrollWidth<=r.closest('dialog').clientWidth+1));
    assert(await one('.shelfFoot .link').evaluate(b=>b.offsetHeight<=44));
    await shot('shelf-'+width);
    if(width===320)await one('[data-shelf=reset]').click();
    await close('dialog');
  }
  await page.setViewportSize({width:2278,height:1237});
  await one(pinned).waitFor({state:'detached'});
  assert.equal(await page.locator('#browseHome .card[title="同名歌单"]').count(),2);
  await page.evaluate(()=>localStorage.setItem('dm.owner.preferences.shelf',JSON.stringify({
    hidden:Array.from({length:60},(_,i)=>i.toString(16).padStart(32,'0'))
  })));
  await page.reload({waitUntil:'domcontentloaded'});
  await one('#browseHome .card[title="远方的山谷"]').waitFor();
  await one('#browseHome [data-do="browse:open:mine"]').click();
  await one('.browseGrid .card').waitFor();
  await one('#nav [data-view=home]').click();
  await one('#browseHome .card[title="远方的山谷"]').waitFor({timeout:4000});
  assert.equal(await page.locator('#browseHome .card').count(),3,'a visit to all playlists must not truncate hidden-only preferences');
  for(const s of ['#playlistNav .sectionLabel button','#sideFoot [data-do=foldRail]','.quickTheme'])await hover(s,true);
  await hover('.qualityBadge');
  await hover('.mainPlay');
  const profile=one('#account .profile');
  await profile.click();await settle(menu);
  assert.equal(await one('dialog').isVisible(),false);assert.equal(await page.locator('#playerMenu [role=menuitem]').count(),4);
  await hover('#playerMenu [data-do=logout]');
  await page.keyboard.press('End');assert(await one('#playerMenu [data-do=logout]').evaluate(b=>document.activeElement===b));
  await shot('account');await close(menu);assert(await profile.evaluate(b=>document.activeElement===b));
  const query=one('#query');await query.fill('潮汐');await query.press('Enter');
  await one('.sourceChip').waitFor();
  for(const theme of ['dark','light']){
    await page.emulateMedia({colorScheme:theme});
    await page.waitForFunction(light=>document.body.classList.contains('light')===light,theme==='light');
    await one('.browseRows .track [data-do^="more:"]').evaluate(async b=>{
      getComputedStyle(b).color;
      await Promise.allSettled(b.getAnimations().filter(a=>a.transitionProperty==='color').map(a=>a.finished));
    });
    await hover('.browseRows .track [data-do^="more:"]');
    await hover('.browseRows .track [data-do^="like:"]');
    await hover('.browseRows .track:not(.current) [data-do^="like:"]');
    const actions=one('.browseActions');
    assert.equal(await actions.locator('button').count(),4);
    if(await page.evaluate(()=>window.dmGlass?.status==='ready'&&!document.body.classList.contains('still')))
      assert(await actions.evaluate(bar=>bar.parentElement.localName==='dm-actions'&&bar.hasAttribute('data-glass-host')),'use the installed shared toolbar');
    const bounds=await actions.boundingBox(),filter=await one('.browseFilter').boundingBox();
    assert(filter.x>bounds.x&&filter.x+filter.width<bounds.x+bounds.width&&
      Math.abs(bounds.y+bounds.height/2-filter.y-filter.height/2)<2,'filter is the second group item');
    assert(await one('.searchHeading .resultCount').isVisible());
    const first=actions.locator('button').first();await first.focus();await page.keyboard.press('ArrowRight');
    assert(await actions.locator('button').nth(1).evaluate(b=>document.activeElement===b),'one keyboard step');
    await shot(theme+'-search');
    const more=one('.browseRows [data-do^="more:"]');
    await more.click();await settle(menu);assert(!await one('dialog').isVisible());
    assert(await one(menu).evaluate(p=>p.scrollWidth<=p.clientWidth+1));
    await shot(theme+'-more');await close(menu);assert(await more.evaluate(b=>b===document.activeElement));
    await more.press('ArrowUp');await one('#playerMenu button:focus').waitFor();
    assert(await one(menu).evaluate(m=>document.activeElement===m.querySelector('button:last-of-type')));
    await close(menu);
  }
  await one('#now .open').click();await settle('#stage');
  await page.waitForFunction(()=>document.querySelectorAll('.stageMeta .movingTitle').length===2);
  for(const s of ['#tools [data-do=lyricView]','#stage [data-do=collapse]','#stage [data-do=expand]',
    '.stageMeta [data-do^="more:"]','.stageMeta [data-do^="like:"]'])await hover(s,true);
  await page.mouse.move(2,2);await shot('stage');
  for(const action of ['prev','next','shuffle','loop']){
    const target=one('#controls [data-do='+action+']');
    await target.hover();
    assert(await target.evaluate(b=>getComputedStyle(b).boxShadow==='none'&&getComputedStyle(b).backgroundColor==='rgba(0, 0, 0, 0)'));
    // Keep the fixture read-only. The transport animation runs on the bar
    // before the document receives a playback or mode command.
    assert(await target.evaluate(b=>{
      const bar=b.parentElement;
      bar.addEventListener('click',e=>e.stopPropagation(),{once:true});
      b.click();
      return b.querySelector('svg').getAnimations().some(m=>m.id==='transport-press');
    }),action+' should animate its glyph');
  }
  await one('#controls [data-do=shuffle]').press('Enter');
  assert.equal(await one('#controls [data-do=shuffle]').getAttribute('aria-pressed'),'true');
  await one(badge).click();await one('#qualityLevel').waitFor();await settle('#qualityMenu');
  await page.waitForFunction(()=>document.querySelector('#qualityLevel')?.value==='200');
  const colors=await page.locator('.sourceActions button').evaluateAll(list=>list.map(b=>
    [getComputedStyle(b).color,getComputedStyle(b.querySelector('svg')).color]));
  assert.deepEqual(colors[0],colors[1]);await shot('quality');
  await close('#qualityMenu');await one(badge).click();await one('#qualityLevel').waitFor();assert.equal(probes,1);
  // A different device can replace or lose the grant without a storage event.
  const regainFocus=async()=>{
    const received=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/session');
    await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
    await received;
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  };
  await page.route('**/api/session',r=>r.fulfill({json:session}));
  await regainFocus();assert.equal(probes,1);
  session.inspectionVersion='a'.repeat(24);
  await regainFocus();await one('#qualityLevel').waitFor();assert.equal(probes,2);
  await close('#qualityMenu');await one(badge).click();await one('#qualityLevel').waitFor();assert.equal(probes,2);
  await close('#qualityMenu');session.inspectionVersion='b'.repeat(24);
  await regainFocus();await one(badge).click();await one('#qualityLevel').waitFor();assert.equal(probes,3);
  await close('#qualityMenu');
  const validation=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/session');
  await page.evaluate(()=>{const now=Date.now;Date.now=()=>now()+61000});
  await one(badge).click();await validation;await one('#qualityLevel').waitFor();
  assert.equal(probes,3,'a current session reuses the ladder without another resolver query');
  await close('#qualityMenu');
  session.inspectionVersion='c'.repeat(24);omitVersion=true;
  await regainFocus();
  for(const count of [4,5]){
    await one(badge).click();await one('#qualityLevel').waitFor();
    assert.equal(probes,count,'an unversioned result cannot prime the next open');await close('#qualityMenu');
  }
  session.inspectionVersion='invalid';omitVersion=false;
  for(const count of [6,7]){
    await one(badge).click();await one('#qualityLevel').waitFor();
    assert.equal(probes,count,'malformed versions are not cache keys');await close('#qualityMenu');
  }
  // Simulate a one-minute check without advancing playback or waiting on
  // the real clock. The initial response represents an expired grant.
  session.inspectionVersion='d'.repeat(24);await regainFocus();
  await page.evaluate(()=>{
    const schedule=window.setTimeout;
    window.setTimeout=(fn,ms,...args)=>{
      if(ms>50000&&ms<=60000){
        window.checkGrant=fn;
        window.setTimeout=schedule;
      }
      return schedule(fn,ms,...args);
    };
  });
  await page.route('**/api/quality/*',r=>r.fulfill({json:{source:'qq',state:'unknown',tiers:[]}}),{times:1});
  await one(badge).click();await one('[data-do=retryTiers]').waitFor();
  session.inspectionVersion='e'.repeat(24);
  await page.evaluate(()=>{const now=Date.now;Date.now=()=>now()+61000;return window.checkGrant()});
  await one('#qualityLevel').waitFor();assert.equal(probes,8);
  await close('#qualityMenu');
  await one(button).click();await settle(queue);
  assert(await one(queue).evaluate(p=>['h2','.track:not(.current) strong','.track time'].every(s=>{
    const rgb=getComputedStyle(p.querySelector(s)).color.match(/\d+/g);
    return rgb.slice(0,3).every(c=>Number(c)>=185);
  })),'the queue remains readable in the dark player when the library theme is light');
  assert.equal(await one('#queueTotal').innerText(),'281 首');
  assert(await page.locator('#queue .track').count()<=96);
  await queueGeometry(2278,true);await shot('queue');
  for(const s of ['#queue [data-do=close]','#queue [data-do=findQueue]','#queue [data-do=queueLoop]','#queue [data-do=locateCurrent]'])await hover(s);
  await hover('#queue [data-do^="dequeue:"]');
  await page.keyboard.press('End');await one('#queue [data-jump="s-280"]:focus').waitFor();
  await one('#queue [data-do=findQueue]').click();await one('#queueFind').fill('练习曲 217');
  assert.equal(await one('#queueTotal').innerText(),'1 / 281');
  await page.keyboard.press('Escape');await one('#queue .current .rowPlay:focus').waitFor();
  await close(queue);
  assert(await one(button).evaluate(b=>document.activeElement===b));
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForFunction(()=>!document.querySelector('.movingTitle'));
  assert.equal(await page.locator('.movingTitle').count(),0);
  for(const [width,height] of [[2278,1237],[1440,900],[390,844],[320,568],[844,390],[568,320]]){
    await page.setViewportSize({width,height});await page.waitForTimeout(160);
    for(const stage of [true,false]){
      await one(button).click();await settle(queue);await queueGeometry(width,stage);
      if(stage)await shot('queue-'+width);
      await close(queue);
      await one(stage?'[data-do=collapse]':'#now .open').click();
      await one('#stage').waitFor({state:stage?'hidden':'visible'});
    }
  }
  assert.deepEqual(errors,[]);console.log(engine,'signed-in menus, dock, 281-track queue and hover checks passed');
}finally{
  await browser.close();app.closeAllConnections();app.close();await rm(folder,{recursive:true,force:true});
}
