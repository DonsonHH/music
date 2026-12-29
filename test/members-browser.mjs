import './quiet.cjs';
import {chooseLevel,inspected} from './quality-fixture.mjs';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
import {buildServer} from '../server.mjs';
import {sendFile} from '../src/files.mjs';

const pw=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE||'playwright'),engine=process.env.ENGINE||'chromium';
const output=resolve('.cache/members'),folder=await mkdtemp(join(tmpdir(),'music-members-'));
await mkdir(output,{recursive:true});
const servers=[];
async function serve(app){
  servers.push(app);
  app.listen(0,'127.0.0.1');await once(app,'listening');
  return 'http://127.0.0.1:'+app.address().port;
}
const covers=['coast','tide','morning','evening','summit','radio'];
const names=['隧道以北','听雨的房间','山谷夜航','舒展的海岸线','一首歌的时间','周末清单'];
const tunes=['如果海有颜色','云上巴士','北岸','只有风在走','一路向西','再见 晚安'];
function collection(i,source='netease',type='playlist'){
  return `<button data-source="${source}" data-name="${names[i]}" data-external-id="${i+20}" data-content-type="${type}" data-creator="晚风电台" data-cover="https://y.gtimg.cn/${covers[i]}.jpg" data-track-count="18"></button>`;
}
function card(i,name=tunes[i],seconds=81){
  return `<li class="song-card" data-source="netease" data-id="${i+1}" data-name="${name}" data-artist="北方来信" data-duration="${seconds}" data-cover="https://y.gtimg.cn/${covers[i%6]}.jpg"></li>`;
}
function provider(){
  const bindings={netease:'mock-user-grant'};
  return createServer(async(req,res)=>{
    const url=new URL(req.url,'http://localhost'),p=url.searchParams;
    const action=url.pathname.slice(7),songs=tunes.map((n,i)=>card(i,n)).join('')+card(6,'北岸 (Live)')+card(7,'短试听',30);
    if(action==='cookies'){
      if(req.method==='POST'){
        const pieces=[];for await(const piece of req)pieces.push(piece);
        Object.assign(bindings,JSON.parse(Buffer.concat(pieces)));return res.end('{}');
      }
      return res.end(JSON.stringify(bindings));
    }
    if(action==='inspect')return res.end(inspected(p));
    if(action==='settings')return res.end('{}');
    if(action==='qr_login/soda')return res.end(JSON.stringify(req.method==='POST'?
      {key:'mock-soda',url:'https://bff-pc.qishui.com/light/invoke/scan_login?token=mock'}:
      {status:'scanned',extra:{need_sms:'true'}}));
    if(action==='search'){
      if(!p.getAll('sources').includes('netease'))return res.end('没有找到');
      if(p.get('type')==='album')return res.end(collection(3,'netease','album'));
      if(p.get('type')==='playlist')return res.end(collection(2));
      return res.end(songs);
    }
    if(action==='user_playlists')return res.end([1,4,0].map(i=>collection(i)).join(''));
    if(action==='recommend')return res.end([2,5,1,3,0,4].map(i=>collection(i)).join(''));
    if(action==='toplists')return res.end(['热歌榜','流行新歌榜','热门原创','中文说唱','民谣榜','摇滚榜'].map((title,i)=>{
      const href='/music/toplist_songs?'+new URLSearchParams({source:'netease',toplist_id:String(i+10),toplist_name:title,cover:'https://y.gtimg.cn/'+covers[i]+'.jpg'});
      return `<a class="toplist-card" href="${href}"></a>`;
    }).join(''));
    if(['toplist_songs','album','playlist'].includes(action))return res.end(songs);
    if(action==='cover_proxy'){
      const name=new URL(p.get('url')).pathname.slice(1,-4);
      if(covers.includes(name))return sendFile(req,res,resolve('public/thumb/'+name+'.webp')).catch(()=>res.destroy());
    }
    if(action==='lyric')return res.end('[00:00]风从海边吹过\n[00:30]我在岸上等雨停');
    if(action==='download'){
      if(!p.has('stream'))res.setHeader('content-disposition','attachment; filename="test.mp3"');
      return sendFile(req,res,resolve('starter/audio/evening.mp3'),true).catch(()=>res.destroy());
    }
    res.writeHead(404).end();
  });
}
const one=await serve(provider()),personal=await serve(provider());
const app=buildServer({folder,password:randomUUID(),username:'listener',ownerSocket:'',ownerUpstream:one+'/music',memberSource:()=>personal+'/music'});
const origin=await serve(app);
const browser=await pw[engine].launch({headless:true,...(engine==='chromium'&&process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{})});
const webOnly=process.env.WEB_ONLY==='1';
const desk=webOnly?null:await (await import('../desktop/launch.mjs')).openDesk(app.manage);
const admin=webOnly?null:await browser.newPage({viewport:{width:1260,height:850}});
const errors=[];admin?.on('pageerror',e=>errors.push(e.message));
const management=async(id)=>{await admin.locator(id).click();await admin.locator('#confirm').click();await admin.locator('dialog').waitFor({state:'hidden'})};
const pass=randomUUID();
async function exercise(width,height){
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:width<500,acceptDownloads:true,colorScheme:'dark',reducedMotion:'reduce'});
  const p=await ctx.newPage();
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(engine==='webkit'?48000:15000);
  const click=sel=>p.locator(sel).first().click(),action=k=>click('[data-do="'+k+'"]');
  const importAlbum=async()=>{
    if(!await p.locator('.browseBatch.selecting').count()){
      await action('browse:select');await action('browse:all');
    }
    await action('browse:batch:import');await action('browse:confirm');
  };
  const nav=async key=>{if(width<=970)await action('menu');await click('#nav [data-view="'+key+'"]')};
  const shot=key=>p.screenshot({path:join(output,engine+'-'+width+'-'+key+'.png')});
  const fits=async()=>assert.deepEqual(await p.evaluate(()=>['rightPane','player'].filter(id=>{
    const e=document.getElementById(id);return e.scrollWidth>e.clientWidth+2;
  })),[]);
  let step='create';
  try{
    await p.goto(origin,{waitUntil:'domcontentloaded'});
    await click('.profile');await action('register');
    await p.fill('#register [name=email]','play'+width+'@example.org');
    await p.fill('#register [name=name]','阿屿');
    await p.fill('#register [name=password]',pass);
    await click('#register button:not([type=button])');
    step='home';
    await p.waitForSelector('#browseHome .track');
    await p.waitForSelector('#browseHome .card');
    await p.waitForFunction(()=>!document.querySelector('.browseWait'));
    await p.waitForFunction(()=>[...document.querySelectorAll('main img')].filter(img=>img.complete&&img.naturalWidth).length>=3);
    assert.equal(await p.locator('.hero,.mix,[data-play=coast]').count(),0);
    assert(!/原创单曲|落日飞行/.test(await p.locator('body').innerText()));
    await fits();await shot('home');
    if(width===1360){
      step='cover concurrency';
      const seen=new Set(),pending=new Set();
      let peak=0;
      await p.route('**/api/cover/*',async route=>{
        const r=route.request();seen.add(r.url());pending.add(r);peak=Math.max(peak,pending.size);
        await new Promise(resolve=>setTimeout(resolve,400));
        try{await route.continue()}catch{}finally{pending.delete(r)}
      });
      await p.reload({waitUntil:'domcontentloaded'});
      await p.waitForSelector('#browseHome .track');
      await p.waitForTimeout(1100);
      assert(seen.size>=1,'expected real cover requests');
      assert(peak<=3,'concurrent covers '+peak);
      await p.unroute('**/api/cover/*');
    }
    step='first enqueue';
    assert.equal(await p.locator('#now .open').count(),0);
    const initial=await p.locator('#browseHome .track').first().getAttribute('data-track');
    await action('more:'+initial);await action('enqueue:'+initial);
    assert.equal(await p.locator('dialog[open]').count(),0);
    assert.equal(await p.locator('#now .open strong').textContent(),tunes[0]);
    await action('queue');assert.equal(await p.locator('#queue .track').count(),1);await click('#queue [data-do=close]');
    step='album';
    await p.focus('#query');await click('[data-browse-kind=album]');await p.fill('#query','海岸线');await p.press('#query','Enter');
    await click('main .card');await p.waitForSelector('main .browseRows .track');
    assert.equal(await p.locator('main .track').count(),6);
    await importAlbum();await p.fill('#importName input','在路上');
    await click('#importList button.primary');await p.waitForSelector('.sub h1:has-text("在路上")');
    if(width===1360){
      // Existing-playlist selector lives in the modal top layer, including
      // keyboard focus, validation, and the selected form value.
      await action('back');await p.waitForSelector('main .browseBatch');
      await importAlbum();
      await click('#destination');await p.getByRole('option',{name:'在路上'}).click();
      assert(await p.locator('#importName').isHidden());
      assert(await p.locator('#importList').evaluate(el=>!!new FormData(el).get('list')));
      await click('#destination');await p.keyboard.press('Home');await p.keyboard.press('Enter');
      assert(await p.locator('#importName').isVisible());
      assert.equal(await p.locator('#importList').evaluate(el=>new FormData(el).get('list')),'');
      await click('#modal [data-do=close]');
    }
    step='play';
    await p.fill('#query','北岸');await p.press('#query','Enter');await p.waitForSelector('main .browseRows');
    await action('browse:filter');const clean=p.locator('[data-discovery-filter=clean]');
    assert(await clean.isChecked());await clean.click();
    await p.waitForSelector('main .track:has-text("Live")');await action('browse:filter');
    assert(!await clean.isChecked());await clean.click();
    await p.waitForSelector('main .track:has-text("Live")',{state:'hidden'});
    await click('.rowPlay');
    await p.waitForFunction(()=>document.querySelector('audio').currentTime>.1);
    await p.locator('audio').evaluate(a=>{a.currentTime=27});
    await p.waitForFunction(()=>document.querySelector('audio').currentTime>=27&&!document.querySelector('audio').seeking);
    await click('.mainPlay');
    await click('.qualityBadge');await fits();await shot('quality');
    assert.equal(await p.locator('dialog[open]').count(),0);
    await chooseLevel(p,'无损');
    await p.waitForFunction(()=>{const a=document.querySelector('audio');return a.src.includes('quality=lossless')&&a.paused&&!a.seeking&&a.currentTime>=26});
    await p.waitForFunction(()=>document.querySelector('#qualityReadout').textContent.includes('MP3'));
    assert.equal(await p.locator('#qualityTitle').textContent(),'无损');
    assert.doesNotMatch(await p.locator('.qualityBadge').textContent(),/MP3|kbps|无损/);
    assert(await p.locator('#qualityMenu').isVisible());
    assert.match(await p.locator('#qualityMenu [data-stream-info]').textContent(),/MP3.*kbps/);
    await p.keyboard.press('Escape');
    await fits();await shot('player');
    step='history';
    await p.reload({waitUntil:'domcontentloaded'});await p.waitForSelector('#browseHome');await nav('history');
    await p.waitForSelector('.sub .track');assert.equal(await p.locator('.sub .track').count(),1);
    assert.equal(await p.locator('.sub .track strong').first().innerText(),'北岸');
    await click('.sub .rowPlay');await p.waitForFunction(()=>document.querySelector('audio').currentTime>.1);await click('.mainPlay');
    step='download';
    if(engine==='chromium'&&width===1360){
      const download=p.waitForEvent('download');
      await action('downloadVisible');
      const file=await download;
      assert.match(file.suggestedFilename(),/北岸\.mp3$/);
      assert.deepEqual(await readFile(await file.path()),await readFile('starter/audio/evening.mp3'));
      if(admin){
        await admin.locator('#refresh').click();await admin.waitForSelector('td:has-text("阿屿")');
        await admin.screenshot({path:join(output,'desk.png')});
        const sent=await p.request.post(origin+'/api/diagnostics',{headers:{origin,'x-donson':'1'},
          data:{kind:'gateway',source:'qq',op:'mine',status:502,ms:750,recovered:true,body:'private-data-never-show'}});
        assert(sent.ok());const event=await sent.json();
        await admin.locator('#diagnostics summary').click({timeout:4000});
        await admin.getByText(event.ref,{exact:true}).waitFor();
        const panel=admin.locator('#diagnostics');
        assert.doesNotMatch(await panel.innerText(),/private-data-never-show|@example/);
        await admin.fill('#filterEvents',event.ref);
        assert.equal(await admin.locator('#events tr').count(),1);
        assert.match(await panel.innerText(),/网关异常/);assert.match(await panel.innerText(),/重试成功/);
        await admin.fill('#filterEvents','');
        await panel.screenshot({path:join(output,'desk-events.png')});
        await admin.locator('#diagnostics summary').click();
        await management('#allow');
        assert.equal(await admin.locator('#allow').isChecked(),false);
      }else await app.manage({action:'policy',downloadsEnabled:false});
      await p.evaluate(()=>window.dispatchEvent(new Event('focus')));
      await p.waitForSelector('[data-do=downloadVisible]',{state:'detached',timeout:3000});
      if(admin)await management('#allow');
      else await app.manage({action:'policy',downloadsEnabled:true});
      await p.evaluate(()=>window.dispatchEvent(new Event('focus')));
      await p.waitForSelector('[data-do=downloadVisible]',{timeout:3000});
    }
    step='account';
    await click('.profile');await action('tab:profile');await action('change:profile');
    await p.fill('#editAccount [name=name]','夏日来信');await click('#editAccount button:not([type=button])');
    await p.waitForSelector('.identityRows:has-text("夏日来信")');await fits();await shot('profile');
    await action('change:bindEmail');await p.fill('#editAccount [name=email]','changed'+width+'@example.org');
    await p.fill('#editAccount [name=currentPassword]','wrong');await click('#editAccount button:not([type=button])');
    await p.waitForSelector('#modal .error');assert.match(await p.locator('#modal .error').innerText(),/密码/);
    await p.fill('#editAccount [name=currentPassword]',pass);await click('#editAccount button:not([type=button])');
    await p.waitForSelector('.hero');
    await click('.profile');await p.fill('#login [name=username]','changed'+width+'@example.org');await p.fill('#login [name=password]',pass);await click('#login button:not([type=button])');
    await p.waitForSelector('#browseHome');await click('.profile');await action('tab:accounts');await p.waitForSelector('.platformLine');
    await fits();await action('connect:spotify');await p.fill('[name=clientId]','sample-app');await p.fill('[name=clientSecret]','sample-secret');
    await click('#grantSource button:not([type=button])');await p.waitForSelector('[data-do="unlink:spotify"]');
    assert(!(await p.locator('body').innerText()).includes('sample-secret'));
    await action('unlink:spotify');await action('disconnect:spotify');
    await p.waitForSelector('[data-do="unlink:spotify"]',{state:'detached'});
    await action('connect:spotify');await p.fill('[name=accessToken]','mock-access');
    await click('#grantSource button:not([type=button])');await p.waitForSelector('[data-do="unlink:spotify"]');
    await action('connect:soda');await action('qr:soda');await p.waitForSelector('#qrFrame img');
    await p.waitForSelector('#modal h2:has-text("需要短信验证")');
    await action('manual:soda');await p.fill('[name=authorization]','sample=fixture');
    await click('#grantSource button:not([type=button])');await p.waitForSelector('[data-do="unlink:soda"]');
    await click('.profile');await action('logout');await p.waitForSelector('.hero');
    assert(!(await p.locator('body').innerText()).includes('夏日来信'));
    assert.deepEqual(errors,[]);console.log(engine,width,'passed');
  }catch(e){
    console.error({step,width,errors});await shot('error');throw e;
  }finally{await ctx.close()}
}
try{
  if(admin){
    await admin.goto(desk.url);await admin.waitForSelector('td:has-text("listener")');
    assert.equal((await fetch(desk.url)).status,403);
    assert.equal((await fetch(desk.origin+'/manage',{method:'POST'})).status,403);
    assert.equal(await admin.evaluate(async()=> (await fetch('manage',{method:'POST',headers:{'Content-Type':'application/json','X-Donson':'1'},body:'{"action":"overview"}'})).status),403);
    const [restricted]=await admin.context().cookies(admin.url());
    assert.equal(restricted.path,new URL(admin.url()).pathname);
    assert.notEqual(restricted.path,'/');
    assert.equal(await admin.locator('#open').isChecked(),false);
    await admin.locator('#add').click();
    await admin.fill('#fields [name=email]','manual@example.org');
    await admin.fill('#fields [name=name]','手动成员');
    await admin.fill('#fields [name=password]',randomUUID());
    await admin.locator('#confirm').click();await admin.waitForSelector('td:has-text("手动成员")');
    assert.equal(await admin.locator('#open').isChecked(),false);
    await management('#open');
  }else await app.manage({action:'policy',registrationOpen:true});
  for(const [w,h] of [[1360,880],[390,844],[320,680]])await exercise(w,h);
  if(admin){
    await admin.locator('#refresh').click();await admin.waitForSelector('td:has-text("changed320")');
    await management('#open');await management('[data-action=disable] >> nth=0');
    assert.equal(await admin.locator('.tag.off').count(),1);
    await management('[data-action=disable] >> nth=0');assert.equal(await admin.locator('.tag.off').count(),0);
    await admin.locator('#close').click();await admin.getByText('管理中心已退出').waitFor();
  }
  assert.deepEqual(errors,[]);
}finally{
  desk?.close();await browser.close();
  for(const s of servers){s.closeAllConnections();s.close()}
  await rm(folder,{recursive:true,force:true});
}
