import './quiet.cjs';
// Exercise real image loading and scrolling. All accounts and provider responses are local fixtures.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildServer} from '../server.mjs';

const pw=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const engine=process.env.ENGINE||'chromium';
const browser=await pw[engine].launch({headless:true,...(engine==='chromium'&&process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{})});
const folder=await mkdtemp(join(tmpdir(),'dm-artwork-')),password=randomUUID();
const tracks=Array.from({length:70},(_,i)=>({source:'qq',id:'s-'+i,title:'Track '+i,artist:'Studio',
  image:'https://y.gtimg.cn/test/'+i+'.jpg',remoteId:String(i),duration:81,extra:{},public:false}));
await writeFile(join(folder,'library.json'),JSON.stringify({tracks:Object.fromEntries(tracks.map(t=>[t.id,t])),likes:[],lists:[]}));
const app=buildServer({folder,password,username:'fixture',upstream:'http://127.0.0.1:1/music',ownerSocket:'',ownerUpstream:'http://127.0.0.1:2/music'});
app.listen(0,'127.0.0.1');await once(app,'listening');
const base='http://127.0.0.1:'+app.address().port,art=await readFile('public/compact/coast.webp');
const large={width:1280,height:5400};
const rows='main .rowPlay img';
async function library(onCover,viewport=large){
  const page=await browser.newPage({viewport,reducedMotion:'reduce'});
  page.setDefaultTimeout(engine==='webkit'?50000:15000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/api/explore?*',route=>route.fulfill({json:{items:[],tracks:[]}}));
  await page.route('**/api/cover/*',onCover);
  const login=await page.request.post(base+'/api/login',{headers:{origin:base,'x-donson':'1'},data:{username:'fixture',password}});
  assert(login.ok());
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('#now .mini img')?.naturalWidth>0);
  await page.click('#nav [data-view=library]');
  await page.waitForSelector(rows);
  assert.equal(await page.locator(rows).count(),tracks.length);
  return {page,errors};
}
async function sharedSleeve(){
  const requests=new Map();
  const {page,errors}=await library(route=>{
    const path=new URL(route.request().url()).pathname;
    requests.set(path,(requests.get(path)||0)+1);
    if(requests.get(path)>1)return route.fulfill({status:502});
    return route.fulfill({contentType:'image/webp',body:art});
  },{width:1280,height:760});
  try{
    const dock=page.locator('#now .mini img'),key=await dock.getAttribute('data-cover-url');
    assert(key);
    const initial=await dock.getAttribute('src');
    assert.match(initial,/^blob:/);
    // Keep only the dock's live reference and let the five-minute TTL elapse.
    await page.locator('#account [data-do=preferences]').click();
    await page.waitForFunction(()=>!document.querySelector('main .rowPlay img'));
    const advance=()=>page.evaluate(()=>{const now=Date.now;Date.now=()=>now()+301000});
    await advance();
    for(let i=0;i<2;i++){
      await page.locator('#now .open').click();
      await page.waitForFunction(()=>document.querySelector('#sleeve img')?.naturalWidth>0);
      assert.equal(await page.locator('#sleeve img').getAttribute('src'),initial,'reuse live artwork even if a second provider fetch would fail');
      await advance();
      await page.locator('[data-do=collapse]').click();
      await page.waitForSelector('#stage',{state:'hidden'});
      await page.waitForFunction(()=>document.querySelector('#now .mini img')?.naturalWidth>0);
      assert.equal(await dock.getAttribute('src'),initial);
    }
    assert.equal(requests.get(key),1);
    await dock.evaluate(img=>img.cloneNode().decode());
    assert.deepEqual(errors,[]);
    console.log(engine,'two full player opens share the active account cover without repeat fetches');
  }finally{await page.close()}
}
async function pressure(body){
  let requests=0;
  const paths=new Set();
  const {page,errors}=await library(route=>{
    requests++;
    paths.add(new URL(route.request().url()).pathname);
    return route.fulfill({contentType:'image/webp',body});
  });
  try{
    const capacity=Math.min(64,Math.floor(16*1024*1024/body.length));
    await page.waitForFunction(({rows,capacity})=>
      [...document.querySelectorAll(rows)].filter(i=>i.src.startsWith('blob:')&&i.naturalWidth).length===capacity,{rows,capacity});
    // At the byte ceiling the remaining distinct URLs must each return once
    // before their size is known. A slower engine may still be measuring them.
    const expected=capacity===64?capacity:tracks.length;
    const deadline=Date.now()+15000;
    while(paths.size<expected&&Date.now()<deadline)await page.waitForTimeout(50);
    assert.equal(paths.size,expected);
    assert.equal(requests,paths.size,'each initial request must target a distinct cover');
    const count=requests;
    await page.waitForTimeout(300);
    assert.equal(requests,count,'visible overflow must not repeatedly request the same artwork');
    assert(requests<=tracks.length,'each cover should be requested at most once before capacity is released');
    const blocked=await page.locator(rows).evaluateAll(images=>images.flatMap((img,i)=>img.src.startsWith('blob:')?[]:[i]));
    assert.equal(blocked.length,tracks.length-capacity);
    const retained=await page.locator(rows+'[data-cover-url]').count();
    console.log(engine,{capacity,requests,blocked:blocked.length,retained});
    assert.equal(retained,tracks.length,'cache pressure must preserve all cover handles');
    const pinned=await page.locator('#now .mini img').getAttribute('src');
    assert.match(pinned,/^blob:/);
    await page.setViewportSize({...large,height:740});
    for(const i of blocked){
      const row=page.locator(rows).nth(i);
      await row.evaluate(img=>img.scrollIntoView({block:'center'}));
      await page.waitForFunction(({rows,i})=>{
        const img=document.querySelectorAll(rows)[i];
        return img.src.startsWith('blob:')&&img.naturalWidth>0;
      },{rows,i});
    }
    assert.equal(await page.locator('#now .mini img').getAttribute('src'),pinned);
    await page.locator('#now .mini img').evaluate(img=>img.cloneNode().decode());
    assert.deepEqual(errors,[]);
    console.log(engine,'recovered',blocked.length,'deferred images without replacing live player art');
  }finally{await page.close()}
}
async function alternatives(){
  const requests=[];
  const {page,errors}=await library(route=>{
    const r=route.request(),path=new URL(r.url()).pathname;
    if(!/\/s-\d+$/.test(path))requests.push({path,profile:r.headers()['x-music-user']});
    if(path.endsWith('-oversize'))return route.fulfill({body:art,contentType:'image/webp',headers:{'Content-Length':String(16*1024*1024+1)}});
    if(path.endsWith('-invalid'))return route.fulfill({body:'bad',contentType:'image/webp'});
    if(path.endsWith('-missing'))return route.fulfill({status:502});
    return route.fulfill({contentType:'image/webp',body:art});
  },{width:1280,height:760});
  try{
    // Reproduce the two forms of artwork emitted by the list and the full player.
    await page.evaluate(()=>{
      for(const id of ['list','sleeve']){
        const img=new Image(45,45);
        img.id='probe-'+id;
        img.dataset.coverAlternates='/api/cover/s-missing /api/cover/s-query?bad=1 /api/cover/s-invalid /api/cover/s-available';
        if(id==='list')img.dataset.coverUrl='/api/cover/s-missing';
        else img.src='/api/cover/s-missing';
        document.querySelector('main').prepend(img);
      }
    });
    await page.waitForFunction(()=>[...document.querySelectorAll('img[id^=probe-]')].every(i=>i.naturalWidth>0));
    const artState=await page.locator('img[id^=probe-]').evaluateAll(images=>images.map(i=>[i.dataset.coverUrl,i.src.startsWith('blob:')]));
    assert.deepEqual(artState,[['/api/cover/s-available',true],['/api/cover/s-available',true]]);
    assert.deepEqual(requests.filter(r=>r.path.endsWith('-available')),[{path:'/api/cover/s-available',profile:'owner'}]);
    assert(!requests.some(r=>r.path.endsWith('-query')));
    console.log(engine,'list and player art recover from HTTP and decode failures via a single account-scoped request');
    await page.evaluate(()=>window.dispatchEvent(new StorageEvent('storage',{key:'dm.platformChange'})));
    await page.waitForFunction(()=>[...document.querySelectorAll('img[id^=probe-]')].every(i=>
      i.src.endsWith('/compact/radio.webp')&&i.naturalWidth&&!i.hasAttribute('data-cover-url')));
    assert.equal(requests.filter(r=>r.path.endsWith('-available')).length,1,'old alternatives must not survive a platform change');
    await page.evaluate(()=>{
      const img=new Image(45,45);
      img.id='oversize';
      img.dataset.coverUrl='/api/cover/s-oversize';
      document.querySelector('main').prepend(img);
    });
    await page.waitForFunction(()=>document.getElementById('oversize').src.endsWith('/compact/radio.webp'));
    assert.equal(requests.filter(r=>r.path.endsWith('-oversize')).length,1);
    assert.deepEqual(errors,[]);
    console.log(engine,'reset dropped alternatives and an oversized image was rejected permanently');
  }finally{await page.close()}
}
async function transientCollections(){
  const {page,errors}=await library(route=>route.fulfill({body:art,contentType:'image/webp'}));
  try{
    const tries={};
    await page.route('**/api/explore-cover/*',route=>{
      const key=new URL(route.request().url()).pathname.split('/').at(-1);
      tries[key]=(tries[key]||0)+1;
      if(key==='missing')return route.fulfill({status:404});
      if(key==='busy'||tries[key]===1)return route.fulfill({status:503});
      assert.equal(route.request().headers()['x-music-user'],'owner');
      return route.fulfill({body:art,contentType:'image/webp'});
    });
    await page.route('**/api/explore?*',route=>{
      const op=new URL(route.request().url()).searchParams.get('op');
      const items=op==='mine'?['transient','busy','missing'].map(id=>({id,source:'qq',type:'playlist',
        title:'演示歌单 '+id,cover:'/api/explore-cover/'+id,count:2})):[];
      return route.fulfill({json:{items,tracks:[]}});
    });
    await page.reload();await page.click('#nav [data-view=home]');
    await page.locator('.browseCompact .card').first().waitFor();
    await page.waitForFunction(()=>document.querySelector('.browseCompact img[data-cover-url$="/transient"]')?.naturalWidth>0,null,{timeout:5200});
    await page.waitForTimeout(1100);
    assert.deepEqual(tries,{transient:2,busy:2,missing:1});
    assert.deepEqual(errors,[]);
    console.log(engine,'one retry for visible busy collection art, none on missing images');
  }finally{await page.close()}
}
try{
  await transientCollections();
  await sharedSleeve();
  await alternatives();
  await pressure(art);
  await pressure(Buffer.concat([art,Buffer.alloc(320*1024)]));
}finally{
  await browser.close();app.closeAllConnections();app.close();
  await rm(folder,{recursive:true,force:true});
}
