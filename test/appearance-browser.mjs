import './quiet.cjs';
// Fresh browser profiles and synthetic collections only. No live provider or member data.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import {tmpdir} from 'node:os';
import {mkdir,mkdtemp,rm,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {buildServer} from '../server.mjs';

const pw=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const engine=process.env.ENGINE||'chromium',pwd=randomUUID();
const browser=await pw[engine].launch({headless:true,...(engine==='chromium'&&process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{})});
const dir=await mkdtemp(join(tmpdir(),'music-appearance-'));
const samples=['evening','morning','tide','radio','summit','coast'];
const titles=['晚风来信','清晨的第一杯咖啡','海面以下','开车时听','山野散步','晴天收藏'];
const song={id:'s-fixture',source:'qq',remoteId:'123',title:'月光列车',artist:'山海乐团',album:'远行',duration:81,extra:{},public:false};
await writeFile(join(dir,'library.json'),JSON.stringify({tracks:{[song.id]:song},likes:[],lists:[]}));
const app=buildServer({folder:dir,password:pwd,username:'sample',ownerSocket:'',ownerUpstream:'http://127.0.0.1:2/music',upstream:'http://127.0.0.1:1/music'});
app.listen(0,'127.0.0.1');await once(app,'listening');
const url='http://127.0.0.1:'+app.address().port;
const output=process.env.UI_SHOTS;
if(output)await mkdir(output,{recursive:true});
async function scenario(width){
  const height=width>1000?920:width===320?675:844;
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<=500,colorScheme:'dark',reducedMotion:'reduce'});
  const errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{
    const u=new URL(r.url());
    if(u.pathname.startsWith('/api/audio/')&&!(u.pathname==='/api/audio/coast'&&u.searchParams.has('preload')))requests.push(r.method());
  });
  page.setDefaultTimeout(engine==='webkit'?50000:12000);
  const click=selector=>page.locator(selector).first().click();
  const color=()=>page.locator('meta[name=theme-color]').getAttribute('content');
  const shot=async name=>{
    if(!output)return;
    await page.evaluate(()=>document.fonts.ready);
    await page.waitForTimeout(160);
    await page.screenshot({path:join(output,engine+'-'+width+'-'+name+'.png')});
  };
  try{
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.waitForSelector('.hero');
    await page.waitForFunction(()=>[...document.querySelectorAll('main .art img')].every(i=>i.naturalWidth>0));
    await shot('home');
    const dark=await color();
    if(width>970)assert.equal(await page.locator('#shade').evaluate(el=>getComputedStyle(el).display),'none');
    await click('#account [data-do=preferences]');await click('[data-do="tab:appearance"]');
    const ring=page.getByRole('switch',{name:'封面边缘进度'});
    assert.equal(await ring.count(),1,'the cover progress control is configurable');
    const dock=page.getByRole('switch',{name:'底栏同步歌词'});
    assert(!await ring.isChecked());assert(await dock.isChecked());
    await ring.check();await dock.uncheck();
    const colors=page.getByRole('switch',{name:'彩色平台图标'});
    assert(!await colors.isChecked());
    await colors.check();
    await click('[data-pref=theme]');await page.getByRole('option',{name:'浅色'}).click();
    const light=await color();assert.notEqual(dark,light);
    await page.reload({waitUntil:'domcontentloaded'});
    await page.waitForSelector('[data-pref=theme]');
    assert.equal(await color(),light);
    assert(await ring.isChecked());assert(!await dock.isChecked());
    assert(await colors.isChecked(),'retain guest colour on reload');
    await shot('settings');
    await click('#now .open');
    await page.waitForSelector('.bigCover');
    assert(await page.locator('.edgeSeek').isVisible());
    assert(await page.locator('#seek').isVisible());
    assert.notEqual(await color(),light);
    const blur=el=>getComputedStyle(el).backdropFilter||getComputedStyle(el).webkitBackdropFilter||'none';
    assert.equal(await page.locator('#player').evaluate(blur),'none');
    await click('[data-do=collapse]');assert.equal(await color(),light);
    await click('[data-do=resetPrefs]');
    assert(!await ring.isChecked());assert(await dock.isChecked());
    assert(!await colors.isChecked(),'restore the outline set');
    await colors.check();
    await click('#now .open');await page.waitForSelector('.bigCover');
    assert(await page.locator('.edgeSeek').isHidden());
    await click('[data-do=collapse]');
    await page.locator('[data-pref=motion]').fill('0');
    assert.equal(await page.locator('#player').evaluate(blur),'none');
    await page.locator('[data-pref=motion]').fill('80');
    const radii=await page.evaluate(()=>['#player','#now img'].map(s=>parseInt(getComputedStyle(document.querySelector(s)).borderRadius)));
    assert.deepEqual(radii,width<=759?[22,12]:[26,14]);
    if(width===320)assert.equal(await page.locator('#query').getAttribute('placeholder'),'搜索音乐');
    await click('.qualityBadge');await shot('quality');await page.keyboard.press('Escape');
    const login=await page.request.post(url+'/api/login',{headers:{origin:url,'x-donson':'1'},data:{username:'sample',password:pwd}});
    assert(login.ok());
    const items=samples.map((art,i)=>({id:'p-'+i,type:'playlist',title:titles[i],source:'qq',count:28+i,artist:'123456789012345',cover:'/art/'+art+'.webp'}));
    await page.route('**/api/explore?*',r=>{
      const op=new URL(r.request().url()).searchParams.get('op');
      const collection=op==='charts'?[{...items[1],id:'hot',title:'热歌榜',type:'chart',source:'netease'}]:op==='chart'?[]:op==='mine'?items:items.slice().reverse().map((t,i)=>({...t,title:['城市星光','公路旅行','复古电台','海洋之心','温柔晴空','深夜散步'][i],source:'netease',artist:''}));
      return r.fulfill({json:{items:collection,tracks:op==='chart'?[{...song,cover:'/art/evening.webp'}]:[],warnings:[],connected:true}});
    });
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>document.querySelector('#browseHome .browseCompact .card')&&!document.querySelector('.browseWait'));
    assert(!(await page.locator('main').innerText()).includes('123456789012345'));
    assert(await page.locator('.browseCompact .platformMark').first().evaluate(el=>
      getComputedStyle(el.querySelector('.markLine')).display!=='none'&&getComputedStyle(el.querySelector('.markFill')).display==='none'),
      'a newly signed-in account does not inherit guest colours');
    assert.match(await page.locator('.browseCompact small').first().textContent(),/28 首/);
    assert(await page.locator('main .hero').count()===0);
    assert.equal(await page.locator('.track').first().evaluate(blur),'none');
    await shot('personal');
    await click('.browseCompact .card');await page.waitForSelector('.browseTitle h1');
    assert(!(await page.locator('.browseTitle').innerText()).includes('123456789012345'));
    assert(await page.locator('#rightPane').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
    assert.deepEqual(requests,[]);assert.deepEqual(errors,[]);
    console.log(engine,width,'appearance, progress preference, theme color, playlist captions and idle loading passed');
  }finally{await page.close()}
}
try{
  for(const width of (process.env.WIDTHS||'1440,390,320').split(',').map(Number))await scenario(width);
}finally{
  await browser.close();app.closeAllConnections();app.close();
  await rm(dir,{recursive:true,force:true});
}
