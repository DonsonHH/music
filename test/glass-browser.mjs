import './quiet.cjs';
import {inspected} from './quality-fixture.mjs';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {createRequire} from 'node:module';
import {mkdtemp,writeFile,rm,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
import {buildServer} from '../server.mjs';
import {sendFile} from '../src/files.mjs';

const pw=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const engine=process.env.ENGINE||'chromium',password=randomUUID(),output=process.env.UI_SHOTS;
const browser=await pw[engine].launch({headless:true,...(engine==='chromium'&&process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{})});
const folder=await mkdtemp(join(tmpdir(),'music-glass-')),servers=[];
if(output)await mkdir(output,{recursive:true});
async function serve(server){
  servers.push(server);server.listen(0,'127.0.0.1');await once(server,'listening');
  return 'http://127.0.0.1:'+server.address().port;
}
const titles=['日落站台','第二条海岸线','河流的信','漫游指南','万物有时','回声花园','南风来访','无眠航班','下一次晴天','雨后长街','清晨旅行团','灯火与星河'];
const artists=['夏野','江舟','于晓 & 唐南','Nora Lin','北岸乐队','安和'];
const art=['evening','tide','morning','summit','radio','coast'];
const tracks=Array.from({length:78},(_,i)=>({id:'s-'+i,remoteId:String(i),source:i%5===4?'netease':'qq',
  title:titles[i%12]+(i>=12?' · '+(i+1):''),artist:artists[i%6],album:['直到天色变暗','来自海边的诗','风吹过的时间 · 音乐现场','日常随笔'][i%4],
  duration:196,public:false,cover:'/art/'+art[i%6]+'.webp',image:'https://y.gtimg.cn/demo/'+i+'.jpg',extra:{}}));
const lists=[{id:'p-fog',name:'落日漫游',ids:tracks.slice(1,17).map(t=>t.id)}];
await writeFile(join(folder,'library.json'),JSON.stringify({tracks:Object.fromEntries(tracks.map(t=>[t.id,t])),lists,likes:['s-1','s-2']}));
const notes=['黄昏慢慢落在站台','最后一班列车经过','把城市留在身后','从这里望见大海','候车室的窗还亮着','风穿过那条长街','下一站是清晨','天光落在手心','你看远处的灯塔','我们迎着风出发'];
const lyric=['[00:00.00]作词：林南','[00:01.00]作曲：江舟','[00:02.00]贝斯：北岸','[00:03.00]混音：山川',
  ...notes.map((text,i)=>'[00:'+String(4+i*3).padStart(2,'0')+'.00]'+text)].join('\n');
const provider=await serve(createServer((req,res)=>{
  const u=new URL(req.url,'http://local');
  if(u.pathname==='/music/inspect')return res.end(inspected(u.searchParams));
  if(u.pathname==='/music/cookies')return res.end('{}');
  if(u.pathname==='/music/lyric')return res.end(lyric);
  if(u.pathname==='/music/cover_proxy'){
    const i=Number(u.searchParams.get('url')?.match(/\/(\d+)\.jpg/)?.[1]||0);
    return sendFile(req,res,resolve('public/art/'+art[i%6]+'.webp')).catch(()=>res.destroy());
  }
  if(u.pathname==='/music/download')return sendFile(req,res,resolve('starter/audio/morning.mp3'),true).catch(()=>res.destroy());
  res.end('没有找到');
}));
const url=await serve(buildServer({username:'listener',password,folder,ownerSocket:'',ownerUpstream:provider+'/music',upstream:'http://127.0.0.1:1/music'}));
const shotsOnly=process.env.SHOTS_ONLY==='1';
const collections=['我喜欢的歌曲','晴天路上','QZone 背景音乐','旅行时听','初夏傍晚','深夜电台'].map((title,i)=>
  ({id:'p-mine'+i,title,source:'qq',type:'playlist',count:i===0?923:32+i,cover:i===0||i===2?'':'/thumb/'+art[i]+'.webp'}));
function explore(p){
  const op=p.get('op');
  const data={items:[],tracks:[],warnings:[],more:false,filtered:0,connected:true};
  if(op==='mine')data.items=collections;
  if(op==='charts')data.items=[{id:'q-top',title:'热歌榜',source:'qq',type:'chart',cover:'/thumb/morning.webp'}];
  if(op==='recommend'||op==='category')data.items=collections.map((item,i)=>({...item,id:'r-'+i,title:titles[i],cover:'/art/'+art[i]+'.webp'}));
  if(op==='categories')data.items=collections.map((item,i)=>({...item,type:'category',title:['每日推荐','流行','华语','欧美','国风','轻音乐'][i]}));
  if(['chart','detail'].includes(op)){data.tracks=tracks;data.filtered=13}
  if(op==='search'){
    if(p.get('type')!=='song'){data.items=collections;return data}
    data.filtered=14;data.more=true;data.warnings=['部分平台暂时无法加载，请稍后重试。','另一个来源正在维护。'];
    data.tracks=tracks.slice(0,55).map((track,i)=>{
      const t={...track,id:'s-search'+i,title:'夜色信笺'+(i>6?' · '+(i+1):'')};
      return i%3===2?t:{...t,variants:[t,{...t,id:'s-alt'+i,source:'kuwo'}]};
    });
  }
  return data;
}
async function review(width,height,storageState,extra=false){
  const mobile=width<760,light=process.env.LIGHT==='1',reduce=process.env.STILL==='1';
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,storageState,colorScheme:light?'light':'dark',
    deviceScaleFactor:Number(process.env.DPR)||1,reducedMotion:reduce?'reduce':'no-preference'});
  page.setDefaultTimeout(engine==='webkit'?30000:12000);
  const errors=[],requested=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(r.url().includes('/api/audio/'))requested.push('audio')});
  await page.route('**/api/explore?*',r=>r.fulfill({json:explore(new URL(r.request().url()).searchParams)}));
  await page.addInitScript(()=>{
    if(!localStorage.getItem('dm.owner.preferences'))localStorage.setItem('dm.owner.preferences',JSON.stringify({dockLyrics:true,quality:'auto'}));
  });
  const click=async s=>{const el=page.locator(s).first();return mobile?el.tap():el.click()};
  const batch=async action=>{
    await click(`[data-do="browse:batch:${action}"]`);
    await click('#batchConfirm [data-do="browse:confirm"]');
  };
  const shot=async name=>{
    if(!output)return;
    await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(380);
    await page.screenshot({path:join(output,engine+'-'+width+'-'+name+'.png')});
  };
  const settle=async()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const act=(process.env.CASES||'').split(',').filter(Boolean);
  const run=key=>act.length?act.includes(key):extra===['intro','artwork','badges','pages','scope','emptyReturn','retry'].includes(key);
  let misses=0;
  if(run('artwork')&&!shotsOnly){
    await page.route('**/api/explore-cover/missing',route=>{misses++;return route.fulfill({status:404,body:'missing'})});
    await page.route('**/api/explore?*',route=>{
      const p=new URL(route.request().url()).searchParams;
      if(p.get('op')!=='mine')return route.fallback();
      const item={...collections[0],cover:'/api/explore-cover/missing'};
      return route.fulfill({json:{...explore(p),items:[item,...collections.slice(1)]}});
    });
  }
  let step='load';
  try{
    const response=await page.goto(url,{waitUntil:'domcontentloaded'});assert(response.ok());
    // Await the rendered list in its own document. A card may be replaced
    // when late artwork arrives, especially while WebKit adopts a handle.
    await page.waitForFunction(()=>document.querySelectorAll('#browseHome .browseCompact .card').length>=6);
    assert.notEqual(await page.evaluate(()=>document.readyState),'loading');
    const audio=page.locator('audio');
    assert(await audio.evaluate(a=>{a.volume=1;return a.volume===0}));
    if(run('palette')&&!shotsOnly){
      step='palette';await click('#account [data-do=preferences]');await click('.prefTabs [data-do="tab:appearance"]');
      const colors=page.getByRole('switch',{name:'彩色平台图标'});
      assert.equal(await colors.count(),1,'expose the platform colour preference next to its preview');
      assert(!await colors.isChecked(),'use quiet line icons by default');
      const marks=page.locator('.markPreview .platformMark');
      const palette=()=>marks.evaluateAll(nodes=>nodes.map(mark=>{
        const ink=[...mark.querySelectorAll('use')].find(node=>getComputedStyle(node).display!=='none');
        return [getComputedStyle(mark).color,getComputedStyle(ink).stroke,mark.getBoundingClientRect().width,ink.getAttribute('href')];
      }));
      const outline=await palette();
      assert(outline.length>=2&&new Set(outline.map(p=>p[0])).size===1);
      assert(outline.every(p=>p[1]!=='none'&&p[2]>=16),'genuine strokes stay visible in monochrome');
      await shot('outline');await colors.check();assert(await colors.isChecked());
      const tinted=await palette();assert(new Set(tinted.map(p=>p[0])).size>1);
      assert(tinted.every((p,i)=>p[2]===outline[i][2]&&p[3]!==outline[i][3]));
      await shot('colored');await page.reload({waitUntil:'commit'});
      await page.waitForSelector('.markPreview');assert(await colors.isChecked());
      // A response arriving during keyboard navigation must not replace the
      // button being operated or detach its platform artwork.
      let resume;
      const hold=new Promise(resolve=>{resume=resolve});
      await page.route('**/api/platform',async route=>{
        await hold;
        await route.fulfill({json:{platforms:{qq:{bound:true,revision:'first'}},checked:false}});
      },{times:1});
      const connect=page.locator('[data-do="connect:qq"]');
      let mark;
      try{
        await click('.prefTabs [data-do="tab:accounts"]');
        await connect.focus();
        mark=await page.locator('.service-qq svg').elementHandle();
      }finally{resume()}
      await page.locator('[data-do=refreshAccounts]:enabled').waitFor();
      assert.equal(await connect.innerText(),'重新扫码');
      assert(await connect.evaluate(b=>b===document.activeElement),'keep focus when platform status arrives');
      assert(await mark.evaluate(el=>el.isConnected),'updating status should preserve the platform icon');
      assert.equal(await page.locator('.service-qq svg').evaluate(el=>getComputedStyle(el).color),tinted[0][0]);
      assert.equal(await page.getByRole('button',{name:'重新扫码 QQ 音乐'}).count(),1);
      let starts=0;
      await page.route('**/api/platform',async route=>{
        const data=route.request().postDataJSON();
        assert.deepEqual(data,{action:'start',source:'qq'});starts++;
        await route.fulfill({status:429,headers:{'Retry-After':'3','X-Music-Ref':'abcdef123456'},json:{error:'请稍后刷新二维码'}});
      },{times:1});
      await connect.click();await click('[data-do="qr:qq"]');
      await page.getByText('请稍后刷新二维码 · abcdef123456',{exact:true}).waitFor();
      assert(await page.locator('#qrAgain').isHidden(),'respect the resolver retry delay on JSON errors');
      await page.locator('#qrAgain').waitFor({timeout:5000});assert.equal(starts,1);
      const polls=[];
      const simulatePoll=async route=>{
        const {action}=route.request().postDataJSON();
        if(action==='start')return route.fulfill({json:{id:'demo',remaining:25000,
          image:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO9pWoYAAAAASUVORK5CYII='}});
        if(action==='poll'){
          polls.push(Date.now());
          if(polls.length===1)return route.fulfill({status:429,headers:{'Retry-After':'3','X-Music-Ref':'aaaaaaaaaaaa'},json:{error:'请稍后重试'}});
          return route.fulfill({status:502,headers:{'X-Music-Ref':'bbbbbbbbbbbb'},json:{error:'暂时无法确认授权'}});
        }
        return route.fulfill({json:action==='cancel'?{}:{platforms:{qq:{bound:true,revision:'first'}},checked:false}});
      };
      await page.route('**/api/platform',simulatePoll);
      await click('#qrAgain');
      await page.locator('#qrAgain').waitFor({timeout:11000});
      assert.equal(polls.length,2);assert(polls[1]-polls[0]>=2950,'QR polling respects the busy response');
      assert.match(await page.locator('#qrText').innerText(),/bbbbbbbbbbbb/,'show the diagnostic number for failed confirmation');
      await page.locator('[data-do=refreshAccounts]:not([aria-busy])').waitFor();
      await page.unroute('**/api/platform',simulatePoll);
      await page.keyboard.press('Escape');await page.locator('#modal').waitFor({state:'hidden'});
      const unlink=page.getByRole('button',{name:'断开 QQ 音乐'});
      await unlink.click();
      await page.locator('[data-do="disconnect:qq"]').waitFor();
      const change=()=>page.evaluate(()=>dispatchEvent(new StorageEvent('storage',{key:'dm.platformChange'})));
      await page.route('**/api/platform',route=>route.fulfill({json:{platforms:{qq:{bound:true,revision:'next'}},checked:false}}),{times:1});
      await change();
      await page.locator('[data-do=refreshAccounts]:not([aria-busy])').waitFor();
      assert(!await page.locator('#modal[open] [data-do="disconnect:qq"]').count(),'discard confirmation for a replaced binding');
      await unlink.click();
      let confirmed;
      await page.route('**/api/platform',async route=>{
        confirmed=route.request().postDataJSON();
        await route.fulfill({status:409,json:{error:'平台连接已变化'}});
      },{times:1});
      await click('[data-do="disconnect:qq"]');
      await page.locator('#modal').waitFor({state:'hidden'});
      assert.deepEqual(confirmed,{action:'disconnect',source:'qq',revision:'next'});
      await page.locator('[data-do=refreshAccounts]:not([aria-busy])').waitFor();
      assert.equal(await unlink.count(),0,'a stale confirmation refreshes the displayed connection');
      await page.route('**/api/platform',route=>route.fulfill({json:{platforms:{qq:{bound:true,revision:'third'}},checked:false}}),{times:1});
      await change();await unlink.waitFor();
      await unlink.focus();
      // Another window reports a binding update. Do not activate either
      // button. Only the local fixture's binding status is queried.
      await change();
      await page.locator('[data-do=refreshAccounts]:enabled').waitFor();
      assert.equal(await unlink.count(),0);
      assert(await connect.evaluate(b=>b===document.activeElement));
      assert.equal(await page.getByRole('button',{name:'扫码连接 QQ 音乐'}).count(),1);
      const check=page.locator('[data-do=refreshAccounts]');
      for(const moveFocus of [false,true]){
        let attempts=0;
        const gate=Promise.withResolvers();
        const respond=async route=>{
          attempts++;await gate.promise;
          await route.fulfill({json:{platforms:{qq:{bound:true,playback:'unknown',reason:'timeout',revision:'fresh'}},checked:!moveFocus}});
        };
        await page.route('**/api/platform',respond);
        try{
          // A successful GlassActionButton keeps its check until resetAfter.
          // Test the next activation once the same control is actionable.
          await page.locator('[data-do=refreshAccounts]:enabled:not([aria-disabled=true])').waitFor({timeout:4500});
          await check.focus();await page.keyboard.press('Enter');
          await page.locator('[data-do=refreshAccounts][aria-busy=true]').waitFor();
          assert(await check.evaluate(b=>b===document.activeElement),'keep keyboard focus while checking');
          assert(await check.isDisabled());await page.keyboard.press('Enter');
          if(moveFocus)await connect.focus();
        }finally{gate.resolve()}
        await page.locator('[data-do=refreshAccounts]:not([aria-busy])').waitFor();
        await page.unroute('**/api/platform',respond);
        assert.equal(attempts,1,'ignore repeated activation during an active check');
        assert(await (moveFocus?connect:check).evaluate(b=>b===document.activeElement),'do not steal focus after checking');
        const status=await page.locator('.platformLine:has(.service-qq) small').innerText();
        assert.match(status,/超时/);assert.doesNotMatch(status,/扫码|过期|失效/);
      }
      if(width<=970)await click('#arrows [data-do=menu]');
      await click('#nav [data-view=home]');await page.waitForSelector('#browseHome .browseCompact .platformMark');
      await shot('color-home');
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),
        'screen-reader names in horizontally scrolling cards stay inside the carousel');
      await click('#account [data-do=preferences]');await click('.prefTabs [data-do="tab:appearance"]');
      await click('[data-do=resetPrefs]');assert(!await colors.isChecked());assert.deepEqual(await palette(),outline);
      await page.locator('[data-pref=dockLyrics]').check();
      if(width<=970)await click('#arrows [data-do=menu]');
      await click('#nav [data-view=home]');await page.waitForSelector('#browseHome');
      assert.equal(requested.length,0,'a style preference never starts playback');
    }
    if(run('travel')){
      step='travel';await click('#account [data-do=preferences]');
      const first=page.locator('.prefTabs [data-do="tab:playback"]'),next=page.locator('.prefTabs [data-do="tab:appearance"]');
      await page.locator('#content').evaluate(el=>Promise.allSettled(el.getAnimations().map(a=>a.finished)));
      const a=await first.boundingBox(),b=await next.boundingBox();
      await page.mouse.move(a.x+a.width/2,a.y+a.height/2);
      await page.mouse.down();await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:6});
      assert.equal(await first.getAttribute('aria-checked'),'true','no premature action during drag');
      await page.mouse.up();
      await page.waitForSelector('.prefTabs [data-do="tab:appearance"][aria-checked=true]');
      assert.equal(await page.locator('.prefTabs [aria-checked=true]').count(),1);
      await first.press('Enter');await page.waitForSelector('#sleepSelect');
      assert.equal(await page.locator('.prefTabs .movingHighlight').count(),0,'keyboard activation does not drift');
      if(mobile&&engine==='chromium'){
        const session=await page.context().newCDPSession(page);
        const touch=async (type,fraction)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:fraction==null?[]:[
          {x:a.x+a.width/2+(b.x+b.width/2-a.x-a.width/2)*fraction,y:a.y+a.height/2,id:7}
        ]});
        for(const end of ['touchCancel','touchEnd']){
          await touch('touchStart',0);
          for(const fraction of [.15,.36,.58,.8,1])await touch('touchMove',fraction);
          assert.equal(await first.getAttribute('aria-checked'),'true');
          await touch(end);
          await settle();
          assert.equal(await next.getAttribute('aria-checked'),String(end==='touchEnd'),'touch drag commits only when released');
        }
        await session.detach();
      }
      if(width<=970)await click('#arrows [data-do=menu]');
      await click('#nav [data-view=home]');await page.waitForSelector('#browseHome');
    }
    if(run('surfaces')){
      const nav=async selector=>{
        if(width<=970)await click('#arrows [data-do=menu]');
        await click(selector);
      };
      step='still';await click('#account [data-do=preferences]');await click('.prefTabs [data-do="tab:appearance"]');
      await shot('appearance');
      const slider=page.locator('[data-pref=motion]');
      await slider.fill('0');await nav('#nav [data-view=home]');
      await page.waitForSelector('.browseBackdrop img',{state:'attached'});
      if(!shotsOnly)assert.equal(await page.locator('.browseBackdrop img').evaluate(el=>getComputedStyle(el).filter),'none','zero motion should stop the background blur');
      await click('#now .open');await page.waitForSelector('#stage .stageMeta');
      if(!shotsOnly)assert.equal(await page.locator('#artWash').evaluate(el=>getComputedStyle(el).filter),'none','zero motion should stop the wash');
      await click('[data-do=collapse]');await page.locator('#stage').waitFor({state:'hidden'});
      await click('#account [data-do=preferences]');await click('.prefTabs [data-do="tab:appearance"]');await slider.fill('85');
      for(const tab of ['accounts','profile','playback']){
        step=tab;await click('.prefTabs [data-do="tab:'+tab+'"]');
        await page.waitForSelector('#prefPanel');await shot(tab);
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&document.querySelector('#rightPane').scrollWidth<=document.querySelector('#rightPane').clientWidth+2),'settings should fit');
      }
      step='choices';await click('.prefRow .glassChoice');await page.waitForSelector('.glassOptions[role=listbox]');
      if(!shotsOnly){
        assert(await page.locator('.choiceOption[data-value=qq] .platformMark').count());
        assert(await page.locator('.choiceOption[data-value=netease] .platformMark').count());
      }
      await shot('dropdown');await page.keyboard.press('Escape');
      step='library';await nav('#nav [data-view=library]');await shot('library');
      await click('main .track [data-do^="more:"]');await shot('actions');
      await page.keyboard.press('Escape');await page.locator('#playerMenu').waitFor({state:'hidden'});
      await nav('#nav [data-view=likes]');await shot('likes');
      await nav('#nav [data-view=history]');await shot('recent');
      await nav('#playlistNav [data-view=p-fog]');await shot('list');
      for(const view of ['mine','categories','charts']){
        step=view;
        if(view==='categories'){
          await nav('#nav [data-view=home]');await click('#browseHome [data-do="browse:open:categories"]');
        }else await nav('#nav [data-do="browse:open:'+view+'"]');
        await page.waitForSelector('.browseTitle');await shot(view);
      }
      await click('.profile');await page.getByRole('menu',{name:'账号菜单'}).waitFor();await shot('profile-menu');await page.keyboard.press('Escape');
      await click('#tools [data-do=queue]');await shot('queue');await page.keyboard.press('Escape');
      await nav('#nav [data-view=home]');await page.waitForSelector('#browseHome');
      await page.locator('#query').focus();await shot('searchbox');await page.keyboard.press('Escape');
      assert.equal(requested.length,0,'browsing should not fetch any audio');
    }
    if(run('intro')&&!shotsOnly){
      step='instrumental intro and keyboard';
      const timed=Array.from({length:100},(_,i)=>'['+Math.floor((18+i*2)/60)+':'+String((18+i*2)%60).padStart(2,'0')+']片段 '+i);
      const provide=r=>r.fulfill({json:{lrc:timed.join('\n')}});
      await page.route('**/api/lyrics/**',provide);
      await click('#now .open');await page.locator('#verses button').first().waitFor({state:'attached'});
      assert.equal(await page.locator('#verses button').count(),timed.length);
      if(mobile)await click('[data-do=lyricView]');
      const pane=page.locator('#verses');
      assert.equal(await pane.locator('[aria-current=true]').count(),0,'do not sing the first line during an instrumental intro');
      assert(await page.locator('#now .dockLine').evaluate(el=>el.hidden));
      assert.equal(await pane.evaluate(el=>[el,...el.querySelectorAll('button')].filter(b=>b.tabIndex===0).length),1);
      await pane.focus();await page.keyboard.press('ArrowDown');
      assert.equal(await page.evaluate(()=>document.activeElement.dataset.do),'line:0');
      await page.keyboard.press('End');await page.keyboard.press('Escape');
      assert.equal(await page.evaluate(()=>document.activeElement.dataset.do),'line:0');
      await page.keyboard.press('Tab');
      assert(!await pane.evaluate(el=>el.contains(document.activeElement)),'Tab should leave a long timeline in one step');
      assert.equal(requested.length,0);
      await page.unroute('**/api/lyrics/**',provide);
      await click('[data-do=collapse]');await page.locator('#stage').waitFor({state:'hidden'});
    }
    if(run('lyrics')){
      step='credits';await click('#now .open');
      await page.waitForSelector('#verses .active');
      if(mobile)await click('[data-do=lyricView]');
      await shot('credits');
      if(!shotsOnly){
        assert(await page.locator('#now .dockLine').evaluate(el=>el.hidden),'credits must leave the artist in the dock');
        assert(await page.locator('#verses').evaluate(v=>parseFloat(getComputedStyle(v.children[0]).fontSize)<parseFloat(getComputedStyle(v.children[5]).fontSize)*.85),'credits use secondary type');
      }
      step='lyrics';
      await click('#verses button[data-do="line:5"]');
      await page.waitForFunction(()=>document.querySelector('audio').currentTime>=6.8);
      await click('#controls .mainPlay');await page.waitForFunction(()=>document.querySelector('audio').paused);
      await page.waitForFunction(()=>document.querySelector('#verses .active')?.dataset.do==='line:5'||
        document.querySelector('audio').currentTime>=9.9);
      if(await audio.evaluate(a=>a.currentTime>=9.9)){
        // The slower software engines may deliver the pause after this short
        // cue ends. Seek back while paused, then verify the actual line.
        await audio.evaluate(a=>{a.currentTime=7.05});
        await page.waitForFunction(()=>!document.querySelector('audio').seeking&&document.querySelector('#verses .active')?.dataset.do==='line:5');
      }
      await shot('lyrics');
      if(!shotsOnly){
        const pane=page.locator('#verses');
        const active=()=>page.locator('#verses [aria-current=true]');
        assert.equal(await page.locator('.dockLine').first().innerText(),notes[1]);
        await page.waitForFunction(()=>{const a=document.querySelector('audio');return !a.seeking&&document.querySelector('#verses [aria-current=true]')?.dataset.do==='line:5'});
        const frame=await page.evaluate(async()=>{
          const b=document.querySelector('#verses'),a=document.querySelector('audio');
          const prev=b.children[5],curr=b.children[6],next=b.children[7],y=el=>{const r=el.getBoundingClientRect();return r.y+r.height/2};
          const initial=[y(prev),y(curr),y(next)];
          await a.play();
          const hit=await new Promise(resolve=>{
            const observer=new MutationObserver(()=>{if(curr.getAttribute('aria-current')==='true')done(true)});
            const deadline=setTimeout(()=>done(false),12000);
            function done(value){clearTimeout(deadline);observer.disconnect();resolve(value)}
            observer.observe(curr,{attributes:true,attributeFilter:['aria-current']});
            if(curr.getAttribute('aria-current')==='true')done(true);
          });
          const timing=[prev,curr,next].map(el=>el.getAnimations().find(f=>f.effect.getKeyframes().some(k=>k.translate))?.effect.getTiming().delay);
          const samples=[];
          const start=performance.now();
          for(let i=0;i<18&&performance.now()-start<330;i++){
            await new Promise(resolve=>requestAnimationFrame(resolve));
            samples.push([prev,curr,next].map((el,j)=>initial[j]-y(el)));
          }
          const dy=samples.sort((a,b)=>Math.abs(b[0]-b[2])-Math.abs(a[0]-a[2]))[0];
          a.pause();
          // A line sliding underneath a stationary pointer can start a
          // short hover transition after the original motions have begun.
          // Bound the whole wait, including any newly started transitions.
          const deadline=performance.now()+2000;
          do{
            await new Promise(resolve=>requestAnimationFrame(resolve));
          }while(performance.now()<deadline&&b.getAnimations({subtree:true}).some(x=>x.playState==='running'));
          const row=curr.getBoundingClientRect(),box=b.getBoundingClientRect();
          return {hit,dy,timing,anchor:(row.y+row.height/2-box.y)/box.height,active:curr.textContent,
            rest:Math.abs(y(curr)-y(next)),animating:b.getAnimations({subtree:true}).filter(x=>x.playState==='running').length};
        });
        console.log('follow',engine,width,JSON.stringify(frame));
        assert(frame.hit&&frame.active===notes[2]);
        assert(Math.abs(frame.anchor-.5)<.04,'current line stays centred');
        if(!reduce){
          assert(frame.timing[0]<frame.timing[1]&&frame.timing[1]<frame.timing[2],'ordered travel at the line boundary');
          if(engine==='chromium')assert(Math.abs(frame.dy[0]-frame.dy[2])>3,'neighboring lines follow at different rates');
        }else assert(frame.timing.every(t=>t==null)&&Math.abs(frame.dy[0]-frame.dy[2])<2,'reduced motion skips the stagger');
        assert.equal(frame.animating,0,'no continuous lyric animation at rest');
        await pane.evaluate(el=>el.dispatchEvent(new WheelEvent('wheel',{deltaY:218,bubbles:true})));
        const resume=page.getByRole('button',{name:'回到当前歌词'});
        await resume.waitFor();await pane.evaluate(el=>{el.scrollTop+=155});
        await resume.click();await resume.waitFor({state:'hidden'});
        await pane.evaluate(async el=>{
          await Promise.allSettled(el.getAnimations({subtree:true}).map(a=>a.finished));
          await new Promise(resolve=>requestAnimationFrame(resolve));
        });
        assert(await active().evaluate(el=>{
          const v=el.parentElement.getBoundingClientRect(),box=el.getBoundingClientRect();
          return Math.abs(box.y+box.height/2-v.y-v.height/2)<4;
        }),'follow action returns to the current lyric');
        assert(await audio.evaluate(a=>a.paused),'resuming follow does not resume audio');
        const n=requested.length;await active().press('ArrowDown');
        assert.equal(await page.evaluate(()=>document.activeElement.dataset.do),'line:7');
        await page.keyboard.press('End');await page.keyboard.press('Escape');
        assert(await active().evaluate(el=>document.activeElement===el),'restored lyrics need the active keyboard focus');
        await page.keyboard.press('End');await resume.waitFor({state:'hidden',timeout:7000});
        assert(await active().evaluate(el=>document.activeElement===el),'automatic follow leaves focus on the sung line');
        assert.equal(requested.length,n);
      }
      await click('[data-do=collapse]');await page.locator('#stage').waitFor({state:'hidden'});
    }
    if(run('quality')){
      step='quality';await click('#now .open');await page.waitForSelector('#stage .stageMeta strong');
      await page.waitForTimeout(470);await click('.qualityBadge');await page.waitForSelector('#qualityMenu');
      await page.locator('#qualityLevel').waitFor();
      // The label fades in before the popover finishes moving.
      await page.waitForFunction(()=>{
        const panel=document.querySelector('#qualityMenu'),button=document.querySelector('.qualityBadge');
        return Math.abs(button.getBoundingClientRect().top-panel.getBoundingClientRect().bottom-8)<=2&&
          Number(getComputedStyle(panel).opacity)>.99;
      });
      await shot('quality');
      if(!shotsOnly){
        assert.equal(await page.locator('#stage [data-source-mode=lyrics]').count(),0);
        assert(await page.locator('#qualityMenu [data-stream-info] .platformMark').count(),'the quality panel should identify the platform next to the actual stream');
        assert(await page.locator('.qualityBadge .platformMark').count());
        assert.match(await page.locator('#qualityMenu [data-source-mode=lyrics]').getAttribute('aria-label'),/歌词源/);
      }
      if(!shotsOnly){
        const layout=await page.evaluate(()=>{
          const rect=s=>document.querySelector(s).getBoundingClientRect();
          const menu=rect('#qualityMenu'),button=rect('.qualityBadge');
          const covers=box=>box.top<menu.bottom-1&&box.bottom>menu.top+1&&box.left<menu.right-1&&box.right>menu.left+1;
          return {edge:Math.min(menu.left,menu.top,innerWidth-menu.right,innerHeight-menu.bottom),gap:button.top-menu.bottom,button:covers(button)};
        });
        assert(layout.edge>=5&&layout.gap>=2&&layout.gap<16&&!layout.button,'popover should open next to the quality button '+JSON.stringify(layout));
      }
      await click('#qualityMenu [data-source-mode=lyrics]');await page.waitForSelector('#sourcePicker .sourceOption');
      await page.waitForTimeout(460);await shot('lyric-source');
      if(!shotsOnly){
        const covered=await page.evaluate(()=>{
          const b=document.querySelector('#sourcePicker').getBoundingClientRect();
          return ['.stageMeta button','.timeline','#grabber','.qualityBadge'].filter(selector=>{
            const c=document.querySelector(selector).getBoundingClientRect();
            return c.width>0&&c.left<b.right&&c.right>b.left&&c.top<b.bottom&&c.bottom>b.top;
          });
        });
        assert.deepEqual(covered,[],'lyric choices must stay clear of controls and metadata');
        assert(await page.locator('#sourcePicker .sourceList').evaluate(el=>el.clientHeight>=44),'at least one complete source target must fit');
        const inside=await page.locator('#sourcePicker .sourceOption').last().evaluate(el=>{
          el.scrollIntoView({block:'nearest'});
          const r=el.getBoundingClientRect(),p=el.closest('#sourcePicker').getBoundingClientRect();
          return r.top>=p.top-1&&r.bottom<=p.bottom+1;
        });
        assert(inside,'the last source can be reached even in a short window');
      }
      await page.keyboard.press('Escape');await click('[data-do=collapse]');await page.locator('#stage').waitFor({state:'hidden'});
    }
    if(run('artwork')&&!shotsOnly){
      step='missing collection cover';
      const card=page.locator('#browseHome .browseCompact button').first();
      await card.waitFor();
      const until=Date.now()+5000;
      while(!misses&&Date.now()<until)await page.waitForTimeout(40);
      assert(misses>0);
      // Wait for the failed response to arrive, not just for the mock to
      // receive the request. A navigation may cancel it before delivery.
      await card.locator('img[data-cover-url]').waitFor({state:'detached'});
      const failedRequests=misses;
      await card.click();
      await page.waitForSelector('.browseRows .track');
      const validImage=q=>page.waitForFunction(s=>[...document.querySelectorAll(s+' img')].some(i=>i.complete&&i.naturalWidth),q,{timeout:5000});
      await validImage('.browseRows .track:first-child');await validImage('.browseTitle');
      await click('#arrows [data-do=back]');await validImage('#browseHome .browseCompact button:first-child');
      assert.equal(misses,failedRequests,'do not retry a known unavailable collection image on every render');
      assert.equal(requested.length,0);
    }
    if(run('badges')&&!shotsOnly){
      step='private song identification';
      const nav=async selector=>{
        if(width<=970)await click('#arrows [data-do=menu]');
        await click(selector);
      };
      await nav('#playlistNav [data-view=p-fog]');await click('[data-do=fillList]');
      const row=page.locator('#addSongs .listPick:not(:disabled):has(.platformBadge)').first();
      await row.waitFor();
      if(engine==='chromium'&&mobile){
        const badge=row.locator('.platformBadge');
        await badge.scrollIntoViewIfNeeded();
        const b=await badge.boundingBox(),touch=await page.context().newCDPSession(page);
        await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:5,x:b.x+b.width/2,y:b.y+b.height/2}]});
        await page.waitForTimeout(650);
        const label=await page.locator('dialog #actionHint').allTextContents();
        await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        await touch.detach();await page.waitForTimeout(160);
        assert.equal(await row.getAttribute('aria-pressed'),'false','long press must not select the row');
        assert.deepEqual(label,[await badge.getAttribute('title')]);
        await badge.tap();assert.equal(await row.getAttribute('aria-pressed'),'true','the next short tap still works');
      }
      await page.keyboard.press('Escape');await page.locator('dialog').waitFor({state:'hidden'});
      await nav('#nav [data-view=home]');await page.waitForSelector('#browseHome');
    }
    if(run('pages')&&!shotsOnly){
      step='selection and page focus';
      const large=async route=>{
        const params=new URL(route.request().url()).searchParams;
        if(params.get('op')!=='detail')return route.fallback();
        const data=explore(params),offset=params.get('page')==='2'?110:0;
        data.tracks=Array.from({length:offset?15:110},(_,n)=>({...tracks[n%tracks.length],id:'s-more'+(offset+n)}));
        data.more=!offset;await route.fulfill({json:data});
      };
      await page.route('**/api/explore?*',large);
      await click('#browseHome .browseCompact button');await page.locator('.browseRows .track').first().waitFor();
      await click('[data-do="browse:select"]');await click('[data-do="browse:all"]');
      const more=page.locator('[data-do="browse:more"]');
      for(const [n,expected] of [[100,110],[110,125]]){
        await more.press('Enter');await page.waitForFunction(count=>document.querySelectorAll('.browseRows .track').length===count,expected);
        assert.equal(await page.evaluate(()=>document.activeElement.dataset.trackSelect),'s-more'+n,'continue at the first new checkbox');
        assert.equal(await page.locator('[data-track-select]:checked').count(),100);
      }
      await page.keyboard.press('Escape');
      assert.equal(await page.evaluate(()=>document.activeElement.dataset.play),'s-more110');
      await page.keyboard.press('Tab');
      assert(await page.evaluate(()=>document.querySelector('#rightPane').scrollTop>2000),'do not send Tab back to the start of the list');
      await click('[data-do="browse:filter"]');await page.locator('[data-discovery-filter=clean]').waitFor();
      await page.keyboard.press('Escape');await click('[data-do="browse:select"]');await click('[data-do="browse:all"]');
      assert.equal(await page.locator('.browseFilter:visible,[data-discovery-filter=clean]:visible').count(),0,'filters cannot silently replace a batch');
      await click('[data-do="browse:select"]');assert(await page.locator('.browseFilter').isEnabled());
      await page.unroute('**/api/explore?*',large);await click('#arrows [data-do=back]');await page.waitForSelector('#browseHome');
      const loaded=Promise.withResolvers(),finish=Promise.withResolvers();
      const delayed=async route=>{
        const p=new URL(route.request().url()).searchParams;
        if(p.get('op')!=='detail')return route.fallback();
        const data=explore(p),next=p.get('page')==='2';
        if(next){loaded.resolve();await finish.promise}
        data.tracks=tracks.slice(next?11:0,next?22:11);data.more=!next;
        await route.fulfill({json:data});
      };
      await page.route('**/api/explore?*',delayed);
      await click('#browseHome .browseCompact button:nth-child(2)');await page.locator('.browseRows .track').first().waitFor();
      await click('[data-do="browse:select"]');
      const first=page.locator('[data-track-select]').first();
      await more.press('Enter');await loaded.promise;
      try{await first.focus();await first.press('Space')}finally{finish.resolve()}
      await page.locator('[data-track-select]').nth(11).waitFor();
      assert(await first.isChecked());
      assert(await first.evaluate(node=>node===document.activeElement),'do not steal focus after a later selection');
      await page.keyboard.press('Escape');await page.unroute('**/api/explore?*',delayed);
      await click('#arrows [data-do=back]');await page.waitForSelector('#browseHome');
    }
    if(run('retry')&&!shotsOnly){
      step='retry a partial search while selecting';
      let attempts=0;
      const pending=Promise.withResolvers(),release=Promise.withResolvers();
      const expanding=Promise.withResolvers(),showPage=Promise.withResolvers();
      const retry=async route=>{
        const p=new URL(route.request().url()).searchParams;
        if(p.get('op')!=='search')return route.fallback();
        const data=explore(p);
        if(p.get('page')==='2'){
          expanding.resolve();await showPage.promise;
          data.more=false;data.tracks=[{...tracks[7],id:'s-extra'}];
        }
        if(p.get('retry')==='1'&&++attempts===1){
          pending.resolve();await release.promise;
          return route.fulfill({status:502,headers:{'X-Music-Ref':'abcdef340001'},json:{error:'暂时无法连接'}});
        }
        if(attempts>=2){
          data.warnings=[];
          if(p.get('page')==='1'){
            const row=data.tracks[0];
            data.tracks[0]={...row.variants[1],variants:[...row.variants].reverse()};
          }
        }
        await route.fulfill({json:data});
      };
      await page.route('**/api/explore?*',retry);
      await page.fill('#query','夜色信笺');await page.press('#query','Enter');
      const list=page.locator('.browseRows .track');
      await list.nth(54).waitFor();await page.locator('[data-do="browse:more"]').press('Enter');
      await expanding.promise;
      const chip=list.first().locator('.sourceChip');
      try{await chip.focus()}finally{showPage.resolve()}
      await list.nth(55).waitFor();
      assert(await chip.evaluate(node=>node===document.activeElement),'keep the source button focused instead of the play action');
      await click('[data-do="browse:select"]');
      const checks=page.locator('[data-track-select]');
      const selected=()=>page.locator('[data-track-select]:checked').evaluateAll(nodes=>nodes.map(x=>x.dataset.trackSelect));
      await checks.first().check();await checks.nth(55).check();
      const expected=['s-search0','s-extra'];
      await click('[data-do="browse:retry"]');await pending.promise;
      try{assert.equal(await list.count(),56);assert.deepEqual(await selected(),expected)}finally{release.resolve()}
      await page.getByText(/abcdef340001/).first().waitFor();
      assert.equal(await list.count(),56);assert.deepEqual(await selected(),expected);
      await click('[data-do="browse:retry"]');
      await page.locator('.browseWarning').waitFor({state:'hidden'});
      assert.deepEqual(await selected(),expected,'preserve the selected recording even when the primary changes');
      assert.equal(await list.count(),56);
      await page.keyboard.press('Escape');await page.unroute('**/api/explore?*',retry);
      await click('#arrows [data-do=back]');await page.waitForSelector('#browseHome');
      step='retained selection moves to page two';
      let recovered=false,unresolved=false;
      const calls=[];
      const ranked=async route=>{
        const p=new URL(route.request().url()).searchParams;
        if(p.get('op')!=='search')return route.fallback();
        const pageNumber=Number(p.get('page'));calls.push(pageNumber);
        if(p.get('retry')==='1')recovered=true;
        const data=explore(p);
        const rows=tracks.slice(0,60).map((track,i)=>({...track,id:'s-rank'+i}));
        if(recovered){rows.unshift({...tracks[1],id:'s-inserted'});data.warnings=['另一个来源仍在维护。']}
        data.tracks=rows.slice((pageNumber-1)*60,pageNumber*60);data.more=rows.length>pageNumber*60;
        if(unresolved){
          data.tracks=[{...tracks[1],id:'s-other'+pageNumber}];data.more=true;
        }
        await route.fulfill({json:data});
      };
      await page.route('**/api/explore?*',ranked);
      await page.fill('#query','云起时');await page.press('#query','Enter');await list.nth(59).waitFor();
      await click('[data-do="browse:select"]');await checks.nth(59).check();
      await click('[data-do="browse:retry"]');await list.nth(60).waitFor();
      assert.deepEqual(await selected(),['s-rank59'],'a new first result must not displace a selected song');
      assert.deepEqual(calls,[1,1,2]);
      unresolved=true;
      await click('[data-do="browse:retry"]');await page.getByText(/已保留原列表/).first().waitFor();
      assert.deepEqual(calls.slice(3),[1,2,3,4],'only two extra pages for a displaced selection');
      assert.deepEqual(await selected(),['s-rank59']);
      assert.equal(await list.count(),61);
      await page.keyboard.press('Escape');await page.unroute('**/api/explore?*',ranked);
      await click('#arrows [data-do=back]');await page.waitForSelector('#browseHome');
    }
    if(run('emptyReturn')&&!shotsOnly){
      step='leave a selection, change filters, then return to an empty album';
      const changed=async route=>{
        const p=new URL(route.request().url()).searchParams;
        if(p.get('op')!=='detail')return route.fallback();
        const data=explore(p);if(p.get('short')==='0')data.tracks=[];
        return route.fulfill({json:data});
      };
      await page.route('**/api/explore?*',changed);
      await click('#browseHome .browseCompact button');await page.locator('.browseRows .track').first().waitFor();
      await click('[data-do="browse:batch:download"]');
      await page.fill('#query','翻页');await page.press('#query','Enter');
      await page.locator('.browseRows:not(.choosing) .track').first().waitFor();
      await click('[data-do="browse:filter"]');await click('[data-discovery-filter=short]');
      await page.waitForFunction(()=>!document.querySelector('.browseWait')&&!document.querySelector('[data-discovery-filter=short]'));
      await click('#arrows [data-do=back]');await page.locator('[data-do="browse:showFilters"]').waitFor();
      assert.equal(await page.locator('.browseFilter').count(),1,'a filtered empty collection must offer a way back');
      await click('[data-do="browse:showFilters"]');await page.locator('[data-discovery-filter=short]').waitFor();
      await click('[data-discovery-filter=short]');await page.locator('.browseRows .track').first().waitFor();
      assert.equal(await page.locator('.browseBatch.selecting,.browseBatch.downloading').count(),0);
      await page.unroute('**/api/explore?*',changed);await click('#arrows [data-do=back]');await page.waitForSelector('#browseHome');
    }
    if(run('scope')&&!shotsOnly){
      step='cancel playlist loading';
      let release,started;
      const held=new Promise(r=>release=r),pending=new Promise(r=>started=r);
      const delayPage=async route=>{
        const p=new URL(route.request().url()).searchParams;
        if(p.get('op')!=='detail')return route.fallback();
        const data=explore(p),later=p.get('page')==='2';
        if(later){started();await held}
        data.tracks=tracks.slice(later?8:0,later?12:8);data.more=!later;
        await route.fulfill({json:data}).catch(()=>{});
      };
      await page.route('**/api/explore?*',delayPage);
      await click('#browseHome .browseCompact button');await page.waitForSelector('.browseRows .track');
      const before=await audio.getAttribute('src');
      try{
        await click('[data-do="browse:batch:play"]');
        await page.waitForSelector('[data-do="browse:cancel"][aria-busy=true]');await pending;
        await click('[data-do="browse:cancel"]');
      }finally{release()}
      await page.waitForSelector('[data-do="browse:batch:play"]');await settle();
      assert.equal(await audio.getAttribute('src'),before,'a cancelled read must not replace the playing queue');
      assert.equal(await page.locator('.browseRows .track').count(),8);
      await page.unroute('**/api/explore?*',delayPage);
      await click('#arrows [data-do=back]');await page.waitForSelector('#browseHome');
    }
    if(run('scope')&&!shotsOnly){
      step='partial collection';
      const pages=[],batches=[];
      const split=async route=>{
        const params=new URL(route.request().url()).searchParams;
        if(params.get('op')!=='detail')return route.fallback();
        const data=explore(params),n=Number(params.get('page'));
        pages.push(n);data.tracks=tracks.slice((n-1)*11,n*11);data.more=n===1;
        await route.fulfill({json:data});
      };
      await page.route('**/api/explore?*',split);
      await click('#browseHome .browseCompact button');await page.locator('.browseRows .track').first().waitFor();
      const tools=page.locator('.browseActions[role=toolbar]');
      assert.deepEqual(await tools.locator('button').evaluateAll(bs=>bs.map(b=>b.dataset.do)),
        ['browse:batch:play','browse:filter','browse:batch:download','browse:select']);
      await click('[data-do="browse:find"]');
      const field=page.locator('#withinCollection');
      assert(await field.evaluate(el=>el===document.activeElement));
      const untouched=await page.locator('.browseRows .track').count();
      await field.evaluate(el=>{
        el.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,'北岸');
        el.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true,data:'北岸'}));
      });
      assert.equal(await page.locator('.browseRows .track').count(),untouched,'do not filter during IME composition');
      await field.evaluate(el=>el.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true,data:'北岸'})));
      await page.waitForFunction(()=>document.querySelectorAll('.browseRows .track').length===2);
      await field.fill('日落');await field.fill('');
      await click('[data-do="browse:select"]');await click('[data-do="browse:all"]');
      await batch('import');await page.locator('#importList').waitFor();
      assert.deepEqual(pages,[1],'clearing a search must not expand a batch to unseen pages');
      assert.equal(await page.locator('#modal h2').innerText(),'导入 11 首');
      await page.keyboard.press('Escape');await page.locator('dialog').waitFor({state:'hidden'});
      await click('[data-do="browse:select"]');
      await field.fill('   ');
      assert.equal(await page.locator('[data-do="browse:batch:play"]').getAttribute('aria-label'),'播放结果');
      const started=Promise.withResolvers(),finish=Promise.withResolvers();
      await page.route('**/api/download**',async route=>{
        batches.push(route.request().postDataJSON().ids);
        started.resolve();await finish.promise;
        return route.fulfill({status:403,json:{error:'模拟下载已拦截'}});
      },{times:1});
      const denied=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/download');
      await click('[data-do="browse:batch:download"]');
      await page.waitForSelector('.browseBatch.selecting');
      assert.equal(await page.locator('dialog[open],#batchConfirm:visible,[data-track-select]:checked').count(),0);
      assert.equal(await page.locator('.selecting .browseActions button').count(),1,'only download should be offered in download selection');
      await shot('download-selection');
      assert.deepEqual(batches,[]);assert.deepEqual(pages,[1]);
      await page.locator('[data-track-select]').nth(2).check();
      await click('[data-do="browse:batch:download"]');await page.locator('#batchConfirm').waitFor();
      assert.match(await page.locator('#batchConfirm').innerText(),/1 首/);
      const priorSource=await audio.getAttribute('src');
      await page.keyboard.press('ArrowRight');
      assert.equal(await audio.getAttribute('src'),priorSource,'confirmation must not skip the track');
      await shot('download-confirm');
      assert(await page.locator('#batchConfirm').evaluate(el=>{
        const r=el.getBoundingClientRect();
        return r.left>=0&&r.right<=innerWidth+1&&r.bottom<=document.querySelector('#player').getBoundingClientRect().top+1&&el.scrollWidth<=el.clientWidth+1;
      }),'confirmation stays reachable above the player');
      await page.keyboard.press('Escape');assert.deepEqual(batches,[]);
      assert.equal(await page.locator('[data-track-select]:checked').count(),1);
      await page.locator('[data-track-select]').nth(6).check();
      try{
        await batch('download');await started.promise;
        assert.deepEqual(pages,[1]);assert.deepEqual(batches,[[tracks[2].id,tracks[6].id]]);
        await click('[data-do="browse:select"]');
        assert(await page.locator('[data-do="browse:batch:play"]').isEnabled(),'pending download must not lock the player');
      }finally{finish.resolve()}
      await denied;
      await click('[data-do="browse:stopFind"]');await click('[data-do="browse:batch:play"]');
      await page.waitForFunction(()=>document.querySelector('audio').currentTime>.1);
      assert.deepEqual(pages,[1,2]);
      await click('#tools [data-do=queue]');
      assert.equal(await page.locator('#queueTotal').textContent(),'22 首');
      await page.keyboard.press('Escape');await click('.mainPlay');
      await page.waitForFunction(()=>document.querySelector('audio').paused);
      await page.unroute('**/api/explore?*',split);
      await click('#arrows [data-do=back]');await page.waitForSelector('#browseHome');
    }
    if(run('discover')){
      step='home';await shot('personal');await click('#browseHome .browseCompact button');
      await page.waitForSelector('.browseRows .track');await shot('remote');
      if(!shotsOnly){
        assert(await page.locator('.browseTitle img').count()>0,'use available track art when a collection has none');
        const finder=page.locator('#withinCollection');
        await click('[data-do="browse:find"]');await finder.fill('北岸乐队');
        await page.waitForFunction(()=>document.querySelectorAll('.browseRows .track').length===13);
        assert.equal(await page.locator('.browseRows .track').count(),13);
        await shot('filtered');
        await click('[data-do="browse:select"]');await click('[data-do="browse:all"]');
        assert.equal(await page.locator('[data-track-select]:checked').count(),13);
        await click('[data-do="browse:select"]');
        await finder.fill('并不存在的标题');
        assert.equal(await page.locator('.browseRows .track').count(),0);
        assert(await page.locator('.browseActions [data-do="browse:batch:play"]').isDisabled());
        await finder.press('Escape');
        assert.equal(await page.locator('.browseRows .track').count(),78);
      }
      await click('#arrows [data-do=back]');await page.waitForSelector('#browseHome');
      if(!shotsOnly)assert(await page.locator('#browseHome .browseCompact button').first().locator('img').count()>0,'retain learned artwork within this session');
      step='search';await page.fill('#query','夜色信笺');await page.press('#query','Enter');
      await page.waitForSelector('.browseRows .sourceChip');await settle();await shot('results');
      if(!shotsOnly){
        const group=page.getByRole('toolbar',{name:'曲目操作'});
        const controls=group.getByRole('button');
        assert.equal(await controls.count(),4,'one glass group with four named shortcuts');
        const labels=await controls.evaluateAll(els=>els.map(b=>[b.getAttribute('aria-label'),b.getAttribute('title'),b.querySelector('svg')?.getBoundingClientRect().width,b.getBoundingClientRect().height]));
        assert.deepEqual(labels.map(x=>x[0]),['播放列表','筛选','下载','多选']);
        assert(labels.every(([label,title,w,h])=>label===title&&w>=16&&h>=38),'each action has a glyph, hint, accessible name and hit target');
        assert(await page.locator('.browseRows .sourceChip').first().getAttribute('aria-label').then(v=>v.includes('QQ 音乐')));
        assert(await page.locator('.browseRows .sourceChip .platformMark').first().evaluate(el=>el.getBoundingClientRect().width>=16&&el.getBBox().width>0));
        assert(await page.locator('.browseRows .track .src .platformMark').count()>0);
        assert.equal(await page.locator('.browseActions [tabindex="0"]').count(),1);
        if(engine==='chromium'&&mobile){
          const cdp=await page.context().newCDPSession(page),download=controls.nth(2);
          await download.scrollIntoViewIfNeeded();
          const box=await download.boundingBox();
          let writes=0;
          await page.route('**/api/download**',r=>{writes++;return r.fulfill({status:403,json:{error:'test'}})});
          await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2,id:1}]});
          await page.waitForSelector('#actionHint:has-text("下载")',{timeout:2300});await shot('press-hint');
          await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
          await page.waitForTimeout(170);assert.equal(writes,0,'looking up a shortcut must not start a download');
          await cdp.detach();
        }
        await controls.first().focus();await page.keyboard.press('ArrowRight');
        assert.equal(await page.evaluate(()=>document.activeElement.dataset.do),'browse:filter','toolbar arrows should not change track');
        await page.waitForSelector('#actionHint:has-text("筛选"),dm-actions .browseFilter:focus-visible',{timeout:2000});
        await page.keyboard.press('End');await page.keyboard.press('Enter');
        assert(await page.locator('.browseSelected').isVisible());
        const marks=await page.locator('.browseRows .track').evaluateAll(rows=>rows.slice(0,4).map(row=>
          [...row.querySelectorAll('.platformMark')].filter(m=>m.getBoundingClientRect().width>0).length));
        assert.deepEqual(marks,[1,1,1,1],'keep a readable platform on single and grouped rows in selection mode');
        await page.keyboard.press('Escape');
        await page.waitForSelector('[data-do="browse:select"]');
        assert.equal(await page.locator('.browseActions [tabindex="0"]').count(),1);
        assert.equal(await page.locator('.browseActions button[tabindex="0"]').getAttribute('data-do'),'browse:select');
        await click('[data-do="browse:select"]');await click('[data-do="browse:all"]');
        await batch('import');await page.waitForSelector('#importList');
        assert.equal(await page.locator('#actionHint').count(),0);
        await page.keyboard.press('Escape');await page.locator('#modal').waitFor({state:'hidden'});
      }
      if(!shotsOnly&&width>=1080){
        const result=await page.locator('.browseRows .track').evaluateAll(rows=>rows.slice(0,8).map(row=>{
          const x=s=>Math.round(row.querySelector(s).getBoundingClientRect().x);
          return [x('.album'),x('.sourceChip,.src'),x('.rowPlay .meta')];
        }));
        assert(result.every(([a,s,t])=>Math.abs(a-result[0][0])<2&&Math.abs(s-result[0][1])<2&&Math.abs(t-result[0][2])<2),
          'mixed source counts should not shift album and provider columns '+JSON.stringify(result));
      }
    }
    assert.deepEqual(errors,[]);console.log(engine,width,extra?'supplementary checks complete':'glass journeys passed');
  }catch(error){console.error(engine,width,step,errors);await shot(step+'-failed').catch(()=>{});throw error}
  finally{await page.close()}
}
async function manage(){
  const {openDesk}=await import('../desktop/launch.mjs');
  for(const width of [1360,390]){
    const requests=[],flags=[];
    const started=Promise.withResolvers(),release=Promise.withResolvers();
    const desk=await openDesk(async data=>{
      requests.push(data.action);flags.push(!!data.diagnostics);
      if(requests.length===2){started.resolve();await release.promise}
      return {ok:true,policy:{registrationOpen:false,downloadsEnabled:true},
        users:['北岸','云层','晚风'].map((name,i)=>({name,id:'fixture-'+i,role:i?'member':'owner',email:'music'+i+'@example.org',lastLoginAt:0,sessions:i,disabled:i===2})),
        diagnostics:data.diagnostics?[{ref:'000000000003',kind:'unavailable',op:'download',source:'qq',ms:880,stage:'resolver',time:1798000000000},
          {ref:'000000000001',kind:'partial',op:'mine',source:'qq',ms:740,stage:'resolver',time:1798000000000},
          {ref:'000000000002',kind:'recovered',op:'search',source:'netease',ms:330,stage:'site',time:1798000000000}]:undefined};
    });
    const page=await browser.newPage({viewport:{width,height:width<500?844:920},colorScheme:'dark',hasTouch:width<500});
    const shot=async label=>{if(output)await page.screenshot({path:join(output,engine+'-'+width+'-admin-'+label+'.png')})};
    try{
      await page.goto(desk.url,{waitUntil:'commit'});await page.locator('#rows tr').first().waitFor();
      await page.click('#refresh');await started.promise;
      try{
        await page.click('#diagnostics summary');
        await page.waitForFunction(()=>document.querySelector('#diagnostics').open);
        await page.waitForTimeout(100);
      }finally{release.resolve()}
      await page.locator('#events tr').first().waitFor({timeout:6000});
      assert.deepEqual(flags,[false,false,true],'opening diagnostics while refreshing should trigger one follow-up');
      const refresh=page.locator('#refreshEvents');
      await refresh.press('Enter');
      await page.waitForFunction(()=>document.querySelector('#connection').dataset.state==='ready');
      assert(await refresh.evaluate(b=>b===document.activeElement),'keep the refresh button focused');
      await page.fill('#filterEvents','下载');assert.equal(await page.locator('#events tr').count(),1);
      await page.fill('#filterEvents','');
      await page.waitForTimeout(350);await shot('dark');
      if(!shotsOnly)assert(await page.evaluate(()=>getComputedStyle(document.documentElement).colorScheme.includes('dark')),'management should follow system dark mode');
      await page.emulateMedia({colorScheme:'light',reducedMotion:'reduce'});await shot('light');
      await page.fill('#search','晚风');assert.equal(await page.locator('#rows tr').count(),1);
      await page.click('#add');await page.waitForSelector('dialog[open]');await shot('form');
      if(!shotsOnly)assert.equal(await page.locator('dialog').getAttribute('aria-labelledby'),'prompt');
      await page.keyboard.press('Escape');await page.locator('dialog').waitFor({state:'hidden'});
      await page.click('#open');await page.waitForSelector('dialog[open]');await page.click('#cancel');
      assert(!await page.locator('#open').isChecked());assert(requests.every(k=>k==='overview'));
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      console.log(engine,width,'management passed');
    }finally{await page.close();desk.close()}
  }
}
try{
  const login=await pw.request.newContext();
  const response=await login.post(url+'/api/login',{headers:{origin:url,'x-donson':'1'},data:{username:'listener',password}});
  assert(response.ok());const state=await login.storageState();await login.dispose();
  const cases=process.env.CASES;
  if(cases!=='admin')for(const width of (process.env.GLASS_WIDTHS||'1860,390').split(',').map(Number)){
    const height=Number(process.env.GLASS_HEIGHT)||(width>1600?1072:width===844?390:width===568?320:width===480?315:width===320?640:width>900?900:844);
    await review(width,height,state);
    if(!cases&&!shotsOnly)await review(width,height,state,true);
  }
  if(process.env.WEB_ONLY!=='1'&&(!cases||cases.includes('admin')))await manage();
}finally{
  await browser.close();
  for(const s of servers){s.closeAllConnections();s.close()}
  await rm(folder,{recursive:true,force:true});
}
