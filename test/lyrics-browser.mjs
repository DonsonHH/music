import './quiet.cjs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {mkdtemp,rm,mkdir,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildServer} from '../server.mjs';

// Portrait, landscape and wide columns use the same recording and cue times.
// All text is a local fixture. No provider, personal account or real playlist.
const engine=process.env.ENGINE||'chromium',out=process.env.UI_SHOTS;
const pw=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const browser=await pw[engine].launch({headless:true,...(engine==='chromium'&&process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{})});
const folder=await mkdtemp(join(tmpdir(),'music-typography-'));
const password=randomUUID(),whiteTrack={id:'s-bright',source:'qq',remoteId:'42',title:'日光',
  image:'https://y.gtimg.cn/fixture/square.png',artist:'示例',duration:75,public:false,extra:{}};
await writeFile(join(folder,'library.json'),JSON.stringify({likes:[],lists:[],tracks:{[whiteTrack.id]:whiteTrack}}));
const app=buildServer({folder,password,username:'test',ownerSocket:'',
  upstream:'http://127.0.0.1:1/music',ownerUpstream:'http://127.0.0.1:2/music'});
app.listen(0,'127.0.0.1');await once(app,'listening');
const base='http://127.0.0.1:'+app.address().port;
const words=['穿过长长的蓝色隧道','天台的钟走慢了几分钟','远处风车转了半圈','A violet ribbon in the sky','波の上の淡いオレンジ','乐手在给吉他调音','收好地图和今天的票根','如果云朵懂得换乘','所有灯光慢慢熄灭'];
const timed=lines=>lines.map((text,i)=>'['+Math.floor(i/20)+':'+String(i*3%60).padStart(2,'0')+']'+text).join('\n');
const errors=[],media=[];
async function open(width,height,{font=100,motion=85,reduce=false,dpr=1,lrc=timed(words),bright=false}={}){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr,colorScheme:'dark',
    reducedMotion:reduce?'reduce':'no-preference',hasTouch:width<=900});
  page.setDefaultTimeout(engine==='webkit'?36000:13000);
  page.on('pageerror',e=>errors.push(e.message));
  if(bright){
    const res=await page.request.post(base+'/api/login',{headers:{origin:base,'x-donson':'1'},data:{username:'test',password}});
    assert(res.ok());await res.dispose();
  }
  const white=bright&&await page.evaluate(()=>{
    const square=document.createElement('canvas');square.width=square.height=60;
    const ctx=square.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,60,60);
    return square.toDataURL().split(',')[1];
  });
  await page.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.origin!==base)return r.abort();
    if(u.pathname==='/api/cover/s-bright')return r.fulfill({contentType:'image/png',body:Buffer.from(white,'base64')});
    if(u.pathname==='/api/explore')return r.fulfill({json:{items:[],tracks:[],warnings:[]}});
    if(u.pathname.startsWith('/api/lyrics/'))return r.fulfill({json:{lrc}});
    if(u.pathname.startsWith('/api/audio/'))media.push('audio');
    return r.continue();
  });
  await page.addInitScript(({key,font,motion})=>localStorage.setItem(key,JSON.stringify({font,motion,preload:false})),
    {font,motion,key:bright?'dm.owner.preferences':'dm.visitor.preferences'});
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.locator('#now .open').click();
  await page.locator('#verses .active,#verses p').first().waitFor({state:'attached'});
  assert(await page.locator('audio').evaluate(a=>{a.volume=1;return a.volume===0}));
  return page;
}
async function contrast(page){
  const clip=await page.locator('#verses').evaluate(el=>{
    const b=el.getBoundingClientRect();
    return {x:Math.floor(b.right-14),y:Math.floor(b.top+b.height/2),width:3,height:3};
  });
  const tile=await page.screenshot({clip,scale:'css'});
  // Read a rendered pixel alongside the actual line; CSS declarations alone
  // cannot predict the result of the layered cover blur and translucent wash.
  return page.evaluate(async bytes=>{
    const blob=new Blob([Uint8Array.from(atob(bytes),x=>x.charCodeAt(0))],{type:'image/png'});
    const src=URL.createObjectURL(blob),image=new Image();image.src=src;
    await image.decode();URL.revokeObjectURL(src);
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    ctx.drawImage(image,0,0);
    const rgb=[...ctx.getImageData(1,1,1,1).data].slice(0,3);
    const [r,g,b]=rgb.map(n=>n/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
    return {rgb,ratio:1.05/(.2126*r+.7152*g+.0722*b+.05)};
  },tile.toString('base64'));
}
async function sample(page,name){
  const m=await page.locator('#verses').evaluate(async pane=>{
    await document.fonts.ready;
    // Wait for resize observers and orientation media queries to run, even
    // when reduced motion means there is no animation promise to await.
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    await Promise.allSettled(pane.closest('#stage').getAnimations({subtree:true})
      .filter(a=>Number.isFinite(a.effect.getComputedTiming().endTime)).map(a=>a.finished));
    const b=pane.getBoundingClientRect(),line=pane.querySelector('.active'),r=line.getBoundingClientRect();
    const stat=el=>Math.round(parseFloat(getComputedStyle(el).fontSize)*100)/100;
    return {width:pane.clientWidth,height:pane.clientHeight,font:stat(line),anchor:(r.y+r.height/2-b.y)/b.height,
      visible:getComputedStyle(pane).visibility==='visible'&&getComputedStyle(pane).opacity!=='0',
      lineHeight:r.height,overflow:pane.scrollWidth>pane.clientWidth+1,extraAudio:!!document.querySelector('audio').getAttribute('src')};
  });
  console.log(engine,name,JSON.stringify(m));
  if(out)await page.screenshot({path:join(out,engine+'-'+name+'.png')});
  return m;
}
try{
  if(out)await mkdir(out,{recursive:true});
  const page=await open(1780,1040);
  const tall=await sample(page,'desktop');
  await page.setViewportSize({width:1780,height:580});
  const short=await sample(page,'wide');
  assert.equal(tall.width,short.width,'compare the same column before any opening transforms');
  assert(short.font<=34&&short.font<tall.font-4,'height must constrain the type in a short, wide window');
  assert(tall.width/tall.font>=15,'a lyric column fits at least 15 full-width characters at default size');
  assert(!short.overflow&&!tall.overflow);
  await page.setViewportSize({width:1440,height:900});
  const blur=async()=>page.locator('#verses').evaluate(pane=>[...pane.children].slice(0,5).map(b=>{
    const filter=getComputedStyle(b).filter;
    return parseFloat(filter.match(/blur\(([\d.]+)px\)/)?.[1]||0);
  }));
  await sample(page,'depth');
  const layers=await blur();
  console.log(engine,'depth',layers);
  assert(layers[0]===0&&layers[1]>0&&layers[1]<layers[2]&&layers[2]<layers[3]&&layers[3]>=2,
    'the current line is sharp, more distant lines grow progressively softer');
  await page.locator('#verses').evaluate(el=>el.dispatchEvent(new WheelEvent('wheel',{deltaY:120})));
  await page.locator('#lyricFollow').waitFor();
  await sample(page,'browsing');
  assert((await blur()).every(v=>v===0),'manual browsing reveals clear lines');
  await page.locator('#lyricFollow').click();
  await page.locator('#lyricFollow').waitFor({state:'hidden'});
  await page.locator('#stage [data-do=collapse]').focus();
  await page.locator('#verses').evaluate(el=>el.dispatchEvent(new WheelEvent('wheel',{deltaY:150})));
  await page.locator('#lyricFollow').waitFor();
  await page.keyboard.press('Escape');
  assert(await page.locator('#lyricFollow').isHidden()&&await page.locator('#stage:not([inert])').isVisible(),
    'Escape after a wheel gesture follows the lyrics even when focus is on the collapse button');
  await page.emulateMedia({reducedMotion:'reduce'});
  assert((await blur()).every(v=>v===0),'motion opt-out also removes animated blur');
  await page.setViewportSize({width:390,height:844});
  await page.locator('#controls .mainPlay').focus();
  await page.keyboard.press('Home');
  assert(await page.locator('#controls > button:first-of-type').evaluate(b=>b===document.activeElement));
  await page.keyboard.press('Escape');
  await page.locator('#stage').waitFor({state:'hidden'});
  assert.equal(await page.locator('#controls > button:visible[tabindex="0"]').count(),1,
    'a hidden shuffle key must not take the entire compact transport out of the tab order');
  assert(await page.locator('#controls .mainPlay').evaluate(b=>b===document.activeElement&&b.tabIndex===0));
  await page.close();
  const bright=await open(1440,900,{bright:true,reduce:true});
  await bright.waitForFunction(()=>document.querySelector('#sleeve img')?.naturalWidth===60);
  await sample(bright,'bright');
  const ink=await contrast(bright);
  console.log(engine,'white artwork',ink);
  assert(ink.ratio>=4.5,'lyrics need contrast even if the cover is completely white');
  await bright.close();
  const mixed=timed(['请检查第二十四号站台旁临时调度中心发布的雨天行车计划和换乘指引',
    '作曲：合成示例','A test for wrapped text at large accessibility sizes',
    'InternationalAirportExpressService'.repeat(3),'そのまま歩いてください','رحلة قصيرة في المدينة']);
  const compact=await open(320,568,{font:140,dpr:2,reduce:true,lrc:mixed});
  const small=await sample(compact,'narrow-wrap');
  assert(!small.overflow&&small.lineHeight<=small.height,
    'a multi-line cue should fit in a short portrait pane at the largest preference');
  await compact.locator('[data-do=lyricView]').click();
  const expanded=await sample(compact,'portrait-expanded');
  assert(expanded.font>small.font&&expanded.lineHeight<expanded.height&&!expanded.overflow);
  await compact.setViewportSize({width:844,height:390});
  const landscape=await sample(compact,'landscape');
  assert(landscape.visible&&!landscape.overflow&&landscape.font>=19&&landscape.font<=32);
  assert(Math.abs(landscape.anchor-.5)<.04,'rotation must centre the new line geometry');
  await compact.close();
  const bilingual=await open(390,844,{dpr:2,reduce:true,
    lrc:'[offset:500]\n[00:00.00]双语示例主行\n[00:00.25]Second language\n[00:00.000]Second language\n[00:10]في البداية\n[00:20]作曲：示例'});
  await bilingual.locator('[data-do=lyricView]').click();
  const dual=await sample(bilingual,'bilingual');
  const lines=bilingual.locator('#verses button');
  assert.equal(await lines.count(),3,'one time point is one target, even with a repeated translation');
  assert.deepEqual(await lines.first().evaluate(b=>[b.firstChild.textContent,
    ...[...b.querySelectorAll('small')].filter(el=>el.getBoundingClientRect().height>0).map(el=>el.textContent)]),
    ['双语示例主行','Second language']);
  assert(await lines.first().evaluate(b=>parseFloat(getComputedStyle(b.querySelector('small')).fontSize)<parseFloat(getComputedStyle(b).fontSize)),
    'subtitles stay visually secondary and share focus with the original line');
  assert.equal(await lines.nth(1).evaluate(b=>getComputedStyle(b).direction),'rtl');
  await lines.first().press('ArrowDown');assert(await lines.nth(1).evaluate(b=>document.activeElement===b));
  assert(Math.abs(dual.anchor-.5)<.04&&!dual.overflow);
  await bilingual.close();
  const translated=await open(1119,717,{reduce:true,lrc:[
    '[00:00.00]A paper boat','[00:00.000]一艘纸船','[00:03]No second line',
    '[00:05]春の駅','[00:05]Haru no eki','[00:05]春日车站',
    '[00:08]바다','[00:08]Bada','[00:11]左声道','[00:11]右声道',
    '[00:16][00:21]Another example','[00:16]另一条示例','[00:21]再次出现',
    '[00:23]Keep this line','[00:23]作词：示例','[00:26]A <small> test','[00:26]文本 <b> 不是标签',
    '[00:30]春の空','[00:30]An independent voice','[00:30]春天的天空'
  ].join('\n')});
  const cueRows=translated.locator('#verses button'),dock=translated.locator('#now .dockLine');
  const contents=i=>cueRows.nth(i).evaluate(b=>[...b.childNodes].map(n=>n.textContent));
  const select=async label=>{
    await translated.locator('[data-do=collapse]').click();
    await translated.locator('#account [data-do=preferences]').click();
    await translated.locator('[data-do="tab:appearance"]').click();
    const menu=translated.getByRole('combobox',{name:'歌词显示'});
    if(label==='恢复默认')await translated.locator('[data-do=resetPrefs]').click();
    else{
      await menu.click();await translated.getByRole('option',{name:label,exact:true}).click();
      assert(await menu.evaluate(b=>document.activeElement===b));
    }
    assert.equal(await menu.textContent(),label==='恢复默认'?'原文和译文':label);
    await translated.locator('#now .open').click();
    await translated.locator('#verses .active').waitFor();
  };
  assert.equal(await cueRows.count(),10);
  assert.deepEqual(await contents(0),['A paper boat','一艘纸船']);
  assert.deepEqual(await contents(2),['春の駅','春日车站','Haru no eki']);
  assert.deepEqual(await contents(3),['바다','Bada'],'unlabelled second voices stay secondary');
  assert.deepEqual(await contents(9),['春の空','春天的天空','An independent voice'],'unlabelled local voices must survive');
  assert.deepEqual(await contents(4),['左声道','右声道'],'keep simultaneous original voices');
  assert.equal(await dock.textContent(),'A paper boat');
  const fetches=[];
  translated.on('request',r=>{if(/\/api\/(lyrics|audio)\//.test(r.url()))fetches.push(r.resourceType())});
  await select('仅译文');
  assert.deepEqual(await contents(0),['一艘纸船']);assert.equal(await dock.textContent(),'一艘纸船');
  assert.deepEqual(await contents(1),['No second line']);
  assert.deepEqual(await contents(2),['春日车站']);
  assert.deepEqual(await contents(3),['바다','Bada'],'a phonetic reading must never replace the original');
  assert.deepEqual(await contents(5),['另一条示例']);assert.deepEqual(await contents(6),['再次出现']);
  assert.deepEqual(await contents(7),['Keep this line','作词：示例']);
  assert.deepEqual(await contents(8),['文本 <b> 不是标签']);assert(!await translated.locator('#verses b').count());
  await select('仅原文');assert.deepEqual(await contents(0),['A paper boat']);
  assert.deepEqual(await contents(2),['春の駅','Haru no eki']);assert.equal(await dock.textContent(),'A paper boat');
  await select('恢复默认');assert.deepEqual(await contents(0),['A paper boat','一艘纸船']);
  assert.deepEqual(fetches,[],'display changes do not fetch lyrics or audio');
  await translated.close();
  const ordered=await open(1119,717,{bright:true,reduce:true,lrc:'[00:00]春の駅\n[00:00]Haru no eki\n[00:00]春日车站'});
  assert.deepEqual(await ordered.locator('#verses button').evaluate(b=>[...b.childNodes].map(n=>n.textContent)),['春の駅','春日车站']);
  await ordered.close();
  console.log(engine,'translation modes, fallback, romanization and dock passed');
  const plain=await open(390,844,{reduce:true,font:125,lrc:Array.from({length:470},(_,i)=>'无时间轴的示例文本 '+i).join('\n')});
  assert.match(await plain.locator('#verses p').textContent(),/示例文本 469$/,'long text keeps its last line');
  const staticText=await plain.locator('#verses').evaluate(pane=>{
    const p=pane.querySelector('p'),style=getComputedStyle(pane),top=p.getBoundingClientRect().top-pane.getBoundingClientRect().top;
    pane.scrollTop=pane.scrollHeight;
    return {top,bottom:pane.getBoundingClientRect().bottom-p.getBoundingClientRect().bottom,
      mask:style.maskImage||style.webkitMaskImage,size:parseFloat(getComputedStyle(p).fontSize),
      focusable:pane.tabIndex===0,scrollable:pane.scrollHeight>pane.clientHeight};
  });
  console.log(engine,'static',staticText);
  assert(staticText.top>=0&&staticText.bottom>=0&&staticText.scrollable&&staticText.focusable);
  assert.equal(staticText.mask,'none','the first and last lines of untimed text must be fully readable');
  assert(staticText.size>=20);
  await plain.close();
  const long=await open(1024,768,{lrc:timed(Array.from({length:1200},(_,i)=>'示例第 '+i+' 行'))});
  const workload=await long.locator('#verses').evaluate(async pane=>{
    await Promise.allSettled(pane.getAnimations({subtree:true}).map(a=>a.finished));
    pane.dispatchEvent(new WheelEvent('wheel',{deltaY:190,bubbles:true}));
    const animations=pane.getAnimations({subtree:true});
    return {lines:pane.children.length,animated:new Set(animations.map(a=>a.effect.target)).size};
  });
  console.log(engine,'browse workload',workload);
  assert.equal(workload.lines,1200);
  assert(workload.animated<24,'browsing a long timeline must not start animations on distant rows');
  await long.close();
  const still=await open(1780,1040,{font:80,motion:0});
  const scaled=await sample(still,'small-type');
  assert(Math.abs(scaled.font/tall.font-.8)<.02,'the user setting scales the layout font once');
  assert(await still.locator('#verses').evaluate(pane=>
    [...pane.children].every(b=>getComputedStyle(b).filter==='none')&&getComputedStyle(document.querySelector('#artWash')).filter==='none'));
  await still.setViewportSize({width:320,height:350});
  const tiny=await sample(still,'smallest');
  assert(tiny.visible&&tiny.font>=15&&tiny.lineHeight<tiny.height&&!tiny.overflow&&Math.abs(tiny.anchor-.5)<.04);
  const collisions=[];
  for(const [width,height] of [[320,350],[320,568],[360,480],[390,844],[430,932],[520,350],[568,320],[640,360],[679,865],[844,390],[1024,768],[1440,900]]){
    await still.setViewportSize({width,height});
    const issues=await still.evaluate(async()=>{
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
      const items=[...document.querySelectorAll('#player button,#player input[type=range],#stage .stageTop button,#stage .stageMeta button')]
        .map(el=>({el,box:el.getBoundingClientRect(),name:el.dataset.do||el.id||el.className}))
        .filter(({el,box})=>box.width&&box.height&&getComputedStyle(el).visibility!=='hidden');
      const bad=[];
      for(const [i,{box:a,name}] of items.entries()){
        if(a.top<-.5||a.left<-.5||a.right>innerWidth+.5||a.bottom>innerHeight+.5)bad.push([name,'clipped']);
        for(const {box:b,name:other} of items.slice(i+1)){
          const dx=Math.min(a.right,b.right)-Math.max(a.left,b.left),dy=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);
          if(dx>.5&&dy>.5)bad.push([name,other,Math.round(dx),Math.round(dy)]);
        }
      }
      return bad;
    });
    if(issues.length)collisions.push({width,height,issues});
  }
  console.log(engine,'stage geometry',JSON.stringify(collisions));
  assert.deepEqual(collisions,[],'visible controls stay inside and never obscure each other');
  await still.close();
  assert.deepEqual(media,[]);assert.deepEqual(errors,[]);
  if(engine==='chromium'){
    const speed=await open(1440,900,{reduce:true});
    // Simulate an engine that emits sparse timeupdate events. Keep a live,
    // muted local playback clock and change its speed halfway to the cue.
    await speed.locator('#controls .mainPlay').click();
    const at=await speed.evaluate(async()=>{
      const audio=document.querySelector('audio'),line=document.querySelector('#verses button:nth-child(2)');
      if(audio.paused||audio.readyState<2)await new Promise(done=>audio.addEventListener('playing',done,{once:true}));
      await new Promise(done=>setTimeout(done,280));
      const skip=e=>e.stopImmediatePropagation();
      document.addEventListener('timeupdate',skip,true);
      return new Promise(resolve=>{
        const timer=setTimeout(()=>finish(false),4800);
        function finish(changed){
          clearTimeout(timer);observer.disconnect();document.removeEventListener('timeupdate',skip,true);
          const position=audio.currentTime;
          audio.pause();resolve({changed,position,muted:audio.volume===0});
        }
        const observer=new MutationObserver(()=>{if(line.getAttribute('aria-current')==='true')finish(true)});
        observer.observe(line,{attributes:true,attributeFilter:['aria-current']});
        audio.playbackRate=2;
      });
    });
    console.log(engine,'rate update',at);
    assert(at.muted&&at.changed&&Math.abs(at.position-3)<.25,'speed changes must retarget the next cue');
    await speed.close();
  }
  assert.deepEqual(errors,[]);
  console.log(engine,'immersive lyric geometry passed');
}finally{
  await browser.close();app.closeAllConnections();app.close();await rm(folder,{recursive:true,force:true});
}
