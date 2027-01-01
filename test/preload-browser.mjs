import './quiet.cjs';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import {once} from 'node:events';
import {mkdtemp,mkdir,copyFile,writeFile,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildServer} from '../server.mjs';

// Only packaged studio recordings. No provider, permission handover or account data.
const folder=await mkdtemp(join(tmpdir(),'dm-warm-')),password=randomUUID();
await mkdir(join(folder,'files'));
await copyFile('starter/audio/evening.mp3',join(folder,'files','evening.mp3'));
const tracks=['one','two','three'].map(id=>({id:'l-'+id,title:id,artist:'Studio',source:'local',duration:81,file:'evening.mp3',public:false}));
tracks.push({id:'s-last',source:'qq',title:'last',artist:'Studio',duration:81,remoteId:'fixture',extra:{},public:false,image:'https://y.gtimg.cn/fixture.jpg'});
await writeFile(join(folder,'library.json'),JSON.stringify({tracks:Object.fromEntries(tracks.map(t=>[t.id,t])),likes:[],lists:[]}));
const requests=[],errors=[];
const server=buildServer({folder,password,username:'test',ownerSocket:'',upstream:'http://127.0.0.1:1/music',ownerUpstream:'http://127.0.0.1:2/music'});
server.prependListener('request',(req,res)=>{
  const {pathname,searchParams}=new URL(req.url,'http://localhost');
  if(!/^\/api\/(active|history|audio|quality|cover)\b/.test(pathname))return;
  const row={path:pathname.slice(5),warm:searchParams.has('preload'),cache:searchParams.has('cached'),range:req.headers.range,bytes:0};
  requests.push(row);
  const write=res.write;
  res.write=function(bytes,...args){row.bytes+=bytes.length;return write.call(this,bytes,...args)};
  res.on('finish',()=>{row.status=res.statusCode});
});
server.listen(0,'127.0.0.1');await once(server,'listening');
const origin='http://127.0.0.1:'+server.address().port;
const pw=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE||'playwright'),engine=process.env.ENGINE||'chromium';
const browser=await pw[engine].launch({headless:true,...engine==='chromium'&&process.env.CHROME_CHANNEL&&{channel:process.env.CHROME_CHANNEL}});
const page=await browser.newPage({viewport:{width:1280,height:840},reducedMotion:'reduce'});
page.on('pageerror',e=>errors.push(e.message));
page.setDefaultTimeout(engine==='webkit'?50000:12000);
const click=s=>page.locator(s).first().click(),audio=page.locator('#audio');
const warm=id=>requests.filter(r=>r.warm&&r.path==='audio/'+id);
const seek=seconds=>audio.evaluate((a,v)=>a.currentTime=v,seconds);
const waitSong=title=>page.waitForFunction(t=>{
  const a=document.querySelector('#audio');
  return document.querySelector('#now strong')?.textContent===t&&!a.paused&&a.currentTime>.02&&a.readyState>=2;
},title);
try{
  assert((await page.request.post(origin+'/api/login',{headers:{origin,'x-donson':'1'},data:{username:'test',password}})).ok());
  const watch=()=>{
    window.warmAudio=[];
    const Native=Audio;
    window.Audio=function(...args){const a=new Native(...args);window.warmAudio.push(a);return a};
  };
  await page.addInitScript(watch);
  await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForSelector('#now strong');
  await click('#account [data-do=preferences]');
  const toggle=page.getByRole('switch',{name:'智能预加载',exact:true});
  assert.equal(await toggle.count(),1);assert(await toggle.isChecked());
  assert(await toggle.evaluate(b=>document.getElementById(b.getAttribute('aria-describedby'))?.textContent.includes('下一首')));
  assert(!requests.some(r=>r.path.startsWith('audio/')&&!r.warm));
  const delegated=engine==='webkit'&&await page.evaluate(()=>navigator.platform==='Win32');
  if(delegated){
    await page.waitForTimeout(450);
    assert(!warm('l-one').length,'do not request a private file through a cookie-less decoder');
  }else{
    await page.waitForFunction(()=>warmAudio[0]?.readyState>=1||warmAudio[0]?.error);
    await page.waitForTimeout(600);
    const first=warm('l-one');
    assert(first.length>0&&first.length<=3);
    const total=first.reduce((sum,r)=>sum+r.bytes,0);
    assert(total>0&&total<=262144);
    assert(await audio.evaluate(a=>!a.hasAttribute('src')&&a.paused&&window.warmAudio[0].paused));
    assert(!requests.some(r=>r.path==='history'));
    console.log(engine,'opening preload',first);
    await toggle.uncheck();await page.waitForFunction(()=>!warmAudio[0].getAttribute('src'));
    await page.reload({waitUntil:'domcontentloaded'});await toggle.waitFor();
    assert(!await toggle.isChecked());assert.equal(await page.evaluate(()=>warmAudio.length),0);
    await click('[data-do=resetPrefs]');assert(await toggle.isChecked());
  }
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForSelector('#now strong');
  if(!delegated){
    await page.waitForFunction(()=>warmAudio[0]?.readyState>=1);
    await page.evaluate(()=>{
      // A decoder can need a continuation before it can emit "playing".
      const a=warmAudio[0],play=a.play.bind(a);
      a.play=()=>new Promise((resolve,reject)=>{window.allowPlay=()=>play().then(resolve,reject)});
    });
  }
  await click('.mainPlay');
  if(!delegated){
    await page.waitForTimeout(350);
    assert.equal(requests.filter(r=>r.path==='active/l-one'&&r.warm).length,1,'release ranges before playing');
    await page.evaluate(()=>allowPlay());
  }
  await waitSong('one');
  if(!delegated)assert.equal(requests.filter(r=>r.path==='active/l-one').length,1);
  if(!delegated)assert(await audio.evaluate(a=>a===warmAudio[0]),'reuse the prepared decoder');
  await seek(50);await page.waitForTimeout(450);assert.equal(warm('l-two').length,0);
  await seek(74);
  if(!delegated){
    await page.waitForFunction(()=>warmAudio[1]?.readyState>=1);
    assert(warm('l-two').length);assert(!warm('l-three').length);
    assert(await page.evaluate(()=>warmAudio[1].paused&&warmAudio[1].currentTime===0));
  }
  await seek(80.55);await waitSong('two');
  if(!delegated)assert(await audio.evaluate(a=>a===warmAudio[1]),'automatic advance reuses the warmed element');
  await seek(75);
  if(!delegated)await page.waitForFunction(()=>warmAudio[2]?.readyState>=1);
  await click('.mainPlay');await page.waitForFunction(()=>document.querySelector('#audio').paused);
  if(!delegated)await page.waitForFunction(()=>!warmAudio[2].getAttribute('src'));
  await click('#controls [data-do=next]');await waitSong('three');
  await seek(74);await page.waitForTimeout(1000);
  assert.equal(requests.filter(r=>r.path==='quality/s-last'&&r.cache).length,1);
  assert(requests.some(r=>r.path==='cover/s-last'));
  assert(!requests.some(r=>r.path==='audio/s-last'));
  await click('.mainPlay');await page.waitForFunction(()=>document.querySelector('#audio').paused);
  const recent=JSON.parse(await readFile(join(folder,'recent.json'),'utf8'));
  assert.deepEqual(recent.map(t=>t.id),['l-three','l-two','l-one']);
  if(delegated)assert.equal(await page.evaluate(()=>warmAudio.length),0);
  const guest=await browser.newPage({reducedMotion:'reduce'});
  guest.setDefaultTimeout(engine==='webkit'?50000:12000);
  guest.on('pageerror',e=>errors.push(e.message));
  await guest.addInitScript(watch);
  await guest.addInitScript(()=>{
    const connection=Object.assign(new EventTarget(),{saveData:true});
    Object.defineProperty(navigator,'connection',{value:connection});
  });
  await guest.goto(origin,{waitUntil:'domcontentloaded'});
  await guest.waitForSelector('#now strong');
  await guest.waitForTimeout(350);
  assert.equal(await guest.evaluate(()=>warmAudio.length),0,'respect data saver');
  await guest.evaluate(()=>{navigator.connection.saveData=false;navigator.connection.dispatchEvent(new Event('change'))});
  await guest.waitForFunction(()=>warmAudio[0]?.readyState>=1);
  const id=await guest.evaluate(()=>new URL(warmAudio[0].src).pathname.split('/').pop());
  assert(warm(id).some(r=>r.status===206));
  assert(warm(id).reduce((sum,r)=>sum+r.bytes,0)<=262144+16384);
  assert(await guest.evaluate(()=>warmAudio[0].paused&&!document.querySelector('#audio').getAttribute('src')));
  await guest.locator('.mainPlay').click();
  await guest.waitForFunction(()=>document.querySelector('#audio')===warmAudio[0]&&warmAudio[0].currentTime>0);
  await guest.locator('#controls [data-do=loop]').click();
  await guest.locator('#controls [data-do=loop]').click();
  await guest.locator('#audio').evaluate(a=>a.currentTime=a.duration-8);
  await guest.waitForTimeout(700);
  assert.equal(await guest.evaluate(()=>warmAudio.length),1,'single repeat should not prepare an unrelated recording');
  await guest.locator('#controls [data-do=loop]').click();
  await guest.waitForFunction(()=>warmAudio[1]?.readyState>=1);
  await guest.locator('#audio').evaluate(a=>a.currentTime=1);
  await guest.waitForFunction(()=>!warmAudio[1].getAttribute('src'));
  await guest.reload({waitUntil:'domcontentloaded'});
  await guest.waitForSelector('#now strong');
  await guest.evaluate(()=>{navigator.connection.saveData=false;navigator.connection.dispatchEvent(new Event('change'))});
  await guest.waitForFunction(()=>warmAudio[0]?.readyState>=1);
  await guest.waitForTimeout(16000); // Outlive the speculative continuation on Firefox.
  assert(await guest.evaluate(()=>document.querySelector('#audio').paused));
  await guest.locator('.mainPlay').click();
  await guest.waitForFunction(()=>document.querySelector('#audio').currentTime>.1,null,{timeout:engine==='webkit'?14000:4000});
  await guest.locator('#audio').evaluate(a=>a.currentTime=14);
  await guest.waitForFunction(()=>{const a=document.querySelector('#audio');return !a.seeking&&!a.paused&&a.currentTime>14.1});
  console.log(engine,'play and seek after idle preload passed');
  await guest.reload({waitUntil:'domcontentloaded'});await guest.waitForSelector('#now strong');
  await guest.evaluate(()=>{navigator.connection.saveData=false;navigator.connection.dispatchEvent(new Event('change'))});
  await guest.waitForFunction(()=>warmAudio[0]?.readyState>=1);
  const cold=()=>requests.filter(r=>r.path.startsWith('audio/')&&!r.warm).length;
  const before=cold();
  await guest.route('**/api/active/**',r=>r.fulfill({status:429,json:{}}));
  const refused=guest.waitForResponse(r=>r.url().includes('/api/active/')&&r.status()===429);
  await guest.locator('.mainPlay').click();await refused;
  await guest.waitForFunction(()=>{const a=document.querySelector('#audio');return a.paused&&!a.getAttribute('src')});
  assert.equal(cold(),before,'a rate-limited preload must not reopen the file');
  assert.deepEqual(errors,[]);
  console.log(engine,'preload, reset, natural advance, pause, online metadata and history passed');
}catch(e){console.error(requests,errors);throw e}
finally{await browser.close();server.closeAllConnections();server.close();await rm(folder,{recursive:true,force:true})}
