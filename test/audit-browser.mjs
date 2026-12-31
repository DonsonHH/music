import './quiet.cjs';
// Exercise the real page and local library. Only remote media and failure cases are simulated.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {mkdtemp,rm,writeFile,readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {buildServer} from '../server.mjs';

const pw=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const engine=process.env.ENGINE||'chromium';
const browser=await pw[engine].launch({headless:true,...(engine==='chromium'&&process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{})});
const folder=await mkdtemp(join(tmpdir(),'music-ui-')),password=randomUUID();
const tracks=Array.from({length:75},(_,i)=>({source:'qq',id:'s-'+i,title:'Track '+i,artist:'Studio',
  image:'https://y.gtimg.cn/test/'+i+'.jpg',remoteId:String(i),duration:81,extra:{},public:false}));
await writeFile(join(folder,'library.json'),JSON.stringify({tracks:Object.fromEntries(tracks.map(t=>[t.id,t])),likes:[],lists:[]}));
const local='http://127.0.0.1:1/music';
const app=buildServer({folder,password,username:'fixture',upstream:local,ownerSocket:'',ownerUpstream:'http://127.0.0.1:2/music'});
app.listen(0,'127.0.0.1');await once(app,'listening');
const base='http://127.0.0.1:'+app.address().port;
const width=Number(process.env.UI_WIDTH||1280);
const page=await browser.newPage({viewport:{width,height:800},hasTouch:width<500,reducedMotion:'reduce'});
page.setDefaultTimeout(engine==='webkit'?48000:8000);
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
const click=q=>page.locator(q).first().click();
const action=key=>click('[data-do="'+key+'"]');
const openRail=async()=>{if(width<=970)await action('menu')};
const navigate=async link=>{await openRail();await click('#nav [data-view="'+link+'"]')};
const dialog=page.locator('dialog[open]');
async function renameList(track,expected){
  await navigate('library');
  await action('more:'+track);await action('addTo:'+track);await action('create:'+track);
  await page.fill('#newList input','Before');await click('#newList button:not([type=button])');
  const nav=page.locator('#playlistNav .mix').filter({hasText:'Before'});
  await openRail();await nav.click();
  const original=await nav.getAttribute('data-view');
  assert.equal(await page.locator('[data-do=renameList]').count(),1);
  await action('renameList');
  assert.equal(await dialog.locator('[name=name]').inputValue(),'Before');
  await dialog.locator('[name=name]').fill('  '+expected+'  ');
  await dialog.locator('form button:not([type=button])').click();
  await page.getByRole('heading',{name:expected,exact:true}).waitFor();
  await page.reload({waitUntil:'domcontentloaded'});
  const same=page.locator('#playlistNav [data-view="'+original+'"]');
  await openRail();await same.waitFor({state:'visible'});assert.equal(await same.innerText(),expected);
  await same.click();await page.getByRole('heading',{name:expected,exact:true}).waitFor();
  assert(await page.locator('#rightPane').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  assert.equal(await page.locator('main [data-play="'+track+'"]').count(),1);
}
const requests=[];
await page.addInitScript(()=>{
  const create=URL.createObjectURL.bind(URL),revoke=URL.revokeObjectURL.bind(URL);
  const live=new Map();
  window.artworkStats={created:0,peakBytes:0,peakCount:0,revokedInUse:0};
  const stats=window.artworkStats;
  URL.createObjectURL=blob=>{
    const src=create(blob);
    if(blob.type.startsWith('image/')){
      stats.created++;live.set(src,blob.size);
      stats.peakCount=Math.max(stats.peakCount,live.size);
      stats.peakBytes=Math.max(stats.peakBytes,[...live.values()].reduce((a,b)=>a+b,0));
    }
    return src;
  };
  URL.revokeObjectURL=src=>{
    if(live.delete(src)&&[...document.images].some(img=>img.src===src))stats.revokedInUse++;
    revoke(src);
  };
});
await page.route('**/api/explore?*',route=>{
  const params=Object.fromEntries(new URL(route.request().url()).searchParams);
  requests.push(params);
  return route.fulfill({json:{items:[],tracks:[]}});
});
await page.route('**/api/cover/*',route=>route.fulfill({path:resolve('public/compact/coast.webp')}));
try{
  await page.goto(base,{waitUntil:'domcontentloaded'});
  for(const [x,y] of [[2,400],[width-2,400],[width/2,798],[width/2,2]]){
    await click('.profile');
    const box=await dialog.boundingBox();
    await page.mouse.click(box.x+6,box.y+box.height/2);
    assert.equal(await dialog.count(),1,'dialog padding is inside');
    await page.mouse.click(x,y);
    assert.equal(await dialog.count(),0,'backdrop at '+x+','+y);
  }
  console.log(engine,'all four backdrop edges passed');
  await renameList('morning','Guest <1>');
  await page.context().addCookies([{name:'dm',value:'expired',url:base}]);
  await page.route('**/api/library',route=>route.fulfill({status:503,json:{error:'Public library unavailable'}}),{times:1});
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForSelector('dialog [data-do=retryLibrary]');
  assert.equal(await page.locator('.hero').count(),0);
  await page.locator('dialog [data-do=account]').click();
  await page.fill('#login [name=username]','fixture');await page.fill('#login [name=password]',password);
  await click('#login button:not([type=button])');await page.waitForSelector('#browseHome');
  assert.equal(await page.locator('#shell[inert],#player[inert],.hero').count(),0);
  console.log(engine,'a public library outage still permits private login');
  await renameList('s-0','Private <2>');
  console.log(engine,'guest and signed-in rename retain playlist and track after reload');
  let uploads=0,lyrics=0;
  page.on('request',r=>{if(new URL(r.url()).pathname==='/api/upload')uploads++});
  await page.route('**/api/track',route=>{
    if(route.request().postDataJSON().action==='lyrics'&&++lyrics===1)
      return route.fulfill({status:503,json:{error:'保存失败'}});
    return route.continue();
  });
  await click('.profile');await click('#playerMenu [data-do=upload]');
  await page.setInputFiles('#upload [name=file]',resolve('starter/audio/evening.mp3'));
  await page.setInputFiles('#upload [name=lyrics]',{name:'test.lrc',mimeType:'text/plain',buffer:Buffer.from('[00:00]New lyrics')});
  await click('#upload button:not([type=button])');await page.locator('dialog .error').waitFor();
  assert.match(await dialog.innerText(),/已加入私人曲库/);
  assert.equal(await page.locator('main .rowPlay:has-text("evening")').count(),1);
  await dialog.getByRole('button',{name:/重试歌词/}).click();
  await dialog.waitFor({state:'detached'});
  assert.equal(uploads,1);assert.equal(lyrics,2);
  const library=await (await page.request.get(base+'/api/library')).json();
  const localTracks=library.tracks.filter(t=>t.source==='local');
  assert.equal(localTracks.length,1);
  assert.equal((await (await page.request.get(base+'/api/lyrics/'+localTracks[0].id)).json()).lrc,'[00:00]New lyrics');
  console.log(engine,'lyrics retry after partial failure preserved the single upload');
  await click('#account [data-do=preferences]');
  await page.locator('[data-pref=priority]').click();await page.getByRole('option',{name:'QQ 音乐',exact:true}).click();
  assert.equal(await page.locator('#rail [data-do="browse:open:categories"],#sideFoot [data-do=upload],#sideFoot [data-do=preferences]').count(),0);
  await navigate('home');await click('#browseHome [data-do="browse:open:categories"]');
  await page.locator('.browseEmpty').waitFor();
  assert.equal(requests.at(-1).source,'qq');
  await navigate('home');
  await page.getByText('换个平台',{exact:true}).click();
  await page.locator('.browseEmpty').waitFor();
  assert.equal(requests.at(-1).op,'recommend');
  assert.notEqual(requests.at(-1).source,'qq');
  await navigate('home');
  await page.getByText('换个平台',{exact:true}).waitFor();
  assert.equal(requests.findLast(r=>r.op==='recommend'&&r.source==='qq').priority,'qq');
  console.log(engine,'category preference and alternative recommendation source passed');
  const uri='分享 (spotify:album:3n3Ppam7vgaVa1iaRUc9Lp).';
  const query=page.locator('#query');
  await query.fill(uri);await query.press('Enter');await page.locator('.browseEmpty').waitFor();
  assert.equal(requests.at(-1).op,'link');assert.equal(requests.at(-1).q,uri);
  const pasted='spotify:playlist:1234';
  const sent=page.waitForRequest(r=>new URL(r.url()).searchParams.get('q')===pasted);
  await query.evaluate((input,text)=>{
    const event=new Event('paste',{bubbles:true,cancelable:true});
    Object.defineProperty(event,'clipboardData',{value:{getData:()=>text}});
    input.dispatchEvent(event);
  },pasted);
  assert.equal(new URL((await sent).url()).searchParams.get('op'),'link');
  console.log(engine,'Spotify share text and paste passed');
  await navigate('library');
  await action('downloadVisible');
  await page.route('**/api/download?*',route=>route.fulfill({status:403,json:{error:'没有可下载的整曲，请先连接对应的个人音乐平台账号'}}));
  await action('downloadPart:1');
  await page.waitForFunction(()=>document.body.innerText.includes('平台账号'));
  const note=dialog.getByRole('status');
  assert.equal(await note.count(),1,'download error is inside the active dialog');
  assert.match(await note.innerText(),/音乐平台/);
  await page.route('**/api/download?*',route=>route.fulfill({status:403,json:{error:'所选平台仅提供试听，无法下载整曲'}}));
  await action('downloadPart:1');
  await note.filter({hasText:'仅提供试听'}).waitFor();
  assert.doesNotMatch(await note.innerText(),/连接/);
  await page.route('**/api/download?*',route=>route.fulfill({json:{key:'mock',count:40}}));
  await page.route('**/api/download/mock',route=>route.fulfill({status:204}));
  await page.route('**/api/download-status/mock',route=>route.fulfill({json:{phase:'sent',completed:40}}));
  await action('downloadPart:0');
  await note.filter({hasText:'正在准备下载'}).waitFor();
  await action('downloadPart:1');await note.filter({hasText:'等待当前下载'}).waitFor();
  await note.filter({hasText:'已发送 40 首'}).waitFor();
  await click('dialog [data-do=close]');
  console.log(engine,'batch download status, denial and completion stay in the active dialog');
  await page.route('**/api/audio/s-1?*',route=>route.fulfill({status:404}));
  await page.route('**/api/active/s-1?*',route=>route.fulfill({json:{source:'qq',failed:true}}));
  await click('#account [data-do=preferences]');
  await page.locator('[data-pref=fallback]').uncheck();
  await navigate('library');
  await click('[data-play=s-1]');
  const failure=()=>page.waitForFunction(()=>{
    const message=document.querySelector('#notice').textContent;
    return !!document.querySelector('audio').error&&message.includes('QQ 音乐')&&
      message.includes('重试')&&!/授权|同名版本/.test(message);
  });
  await failure();
  let previousRetry='';
  for(const button of ['.mainPlay','[data-play=s-1]']){
    await click(button);
    const url=new URL(await page.locator('audio').getAttribute('src'),base);
    assert.deepEqual(url.searchParams.getAll('retry'),['manual']);
    const retryId=url.searchParams.get('retryId');
    assert.ok(retryId&&retryId!==previousRetry);
    previousRetry=retryId;
    assert.equal(url.searchParams.get('fallback'),'0');
    await failure();
  }
  console.log(engine,'same-track manual retry preserves disabled fallback');
  const padded=Buffer.concat([await readFile('public/compact/coast.webp'),Buffer.alloc(300*1024)]);
  await page.route('**/api/cover/*',route=>route.fulfill({contentType:'image/webp',body:padded}));
  const now=page.locator('#now .mini img');
  await page.waitForFunction(()=>document.querySelector('#now .mini img')?.naturalWidth>0);
  const original=await now.getAttribute('src');assert.match(original,/^blob:/);
  for(let i=4;i<=74;i+=7){
    const row=page.locator('[data-play="s-'+i+'"] img');
    await row.evaluate(img=>img.scrollIntoView({block:'center'}));
    await page.waitForFunction(id=>{
      const img=document.querySelector('[data-play="s-'+id+'"] img');
      return img?.src.startsWith('blob:')&&img.naturalWidth>0;
    },i);
  }
  const stats=await page.evaluate(()=>window.artworkStats);
  assert(stats.created>64,JSON.stringify(stats));
  assert(stats.peakCount<=64&&stats.peakBytes<=16*1024*1024,JSON.stringify(stats));
  assert.equal(stats.revokedInUse,0,JSON.stringify(stats));
  assert.equal(await now.getAttribute('src'),original);
  await now.evaluate(img=>img.cloneNode().decode());
  console.log(engine,'live artwork retained',stats);
  const hold=Promise.withResolvers();
  await page.route('**/api/cover/s-10',async route=>{
    await hold.promise;await route.fulfill({path:resolve('public/compact/coast.webp')}).catch(()=>{});
  });
  await page.route('**/api/audio/s-10?*',route=>route.fulfill({status:404}));
  await page.route('**/api/active/s-10?*',route=>route.fulfill({json:{source:'qq',failed:true}}));
  try{
    await click('[data-play=s-10]');
    assert(await now.evaluate(img=>!img.hasAttribute('src')&&getComputedStyle(img).backgroundImage!=='none'));
  }finally{hold.resolve()}
  await page.waitForFunction(()=>document.querySelector('#now .mini img')?.naturalWidth>0);
  console.log(engine,width,'placeholder during playback start and cover recovery passed');
  assert.deepEqual(errors,[]);
}finally{
  await browser.close();
  app.closeAllConnections();app.close();
  await rm(folder,{recursive:true,force:true});
}
