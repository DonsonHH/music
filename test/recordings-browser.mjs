import './quiet.cjs';
import {chooseLevel,inspected} from './quality-fixture.mjs';
// Private-profile integration using the real server, an isolated resolver and bundled original audio.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import {mkdtemp,writeFile,rm,mkdir,copyFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {buildServer} from '../server.mjs';
import {sendFile} from '../src/files.mjs';

const engine=process.env.ENGINE||'chromium',pwd=randomUUID();
const pw=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const browser=await pw[engine].launch({headless:true,...(engine==='chromium'&&process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{})});
const original=resolve('starter/audio/evening.mp3');
const folder=await mkdtemp(join(tmpdir(),'recordings-'));
const output=process.env.UI_SHOTS;
if(output)await mkdir(output,{recursive:true});
const servers=[];
async function serve(server){
  servers.push(server);server.listen(0,'127.0.0.1');await once(server,'listening');
  return 'http://127.0.0.1:'+server.address().port;
}
const local={id:'l-private',source:'local',duration:81,artist:'南栀 / 林远',title:'暮色列车',album:'收藏',file:'original.mp3',lrc:'[00:00]本地歌词',public:false};
await mkdir(join(folder,'files'));await copyFile(original,join(folder,'files',local.file));
await writeFile(join(folder,'library.json'),JSON.stringify({tracks:{[local.id]:local},likes:[],lists:[]}));
const display={qq:'QQ 音乐',netease:'网易云音乐',kugou:'酷狗音乐',kuwo:'酷我音乐'};
const albums=['晚风车站','穿过云层','沿海列车','橘色汽水','山间回声','晴日追光'];
function card(src,n,title,artist,duration){
  const art=['qq','netease','kugou','kuwo'].includes(src)?'https://y.gtimg.cn/'+src+'/'+n+'.jpg':'';
  return '<li class="song-card" data-source="'+src+'" data-id="'+src+'-private-'+n+'" data-name="'+title+'" data-artist="'+artist+
    '" data-album="'+albums[n%6]+'" data-duration="'+duration+'" data-cover="'+art+'"></li>';
}
const issued=[],media=[],lyrics=[];
let hold,started,waitingAudio;
const upstream=await serve(createServer(async(req,res)=>{
  const u=new URL(req.url,'http://localhost'),p=u.searchParams,src=p.get('source');
  if(u.pathname==='/music/inspect')return res.end(inspected(p));
  if(u.pathname==='/music/cookies')return res.end(JSON.stringify({qq:'fixture'}));
  if(u.pathname==='/music/search'){
    const s=p.get('sources');issued.push(s);
    if(!display[s])return res.end('没有找到');
    const list=[card(s,0,'暮色列车',s==='qq'?'南栀 / 林远':'林远、南栀',s==='qq'?81:82)];
    list.push(card(s,1,'暮色列车 (Live)','南栀 / 林远',81));
    if(s==='netease')list.push(card(s,2,'暮色列车','另一位歌手',81));
    if(s==='qq'||s==='netease')list.push(card(s,3,'暮色列车 · 序曲','南栀',81));
    if(s==='kuwo')list.push(card(s,4,'暮色列车 (Demo)','南栀 / 林远',81));
    if(s==='kugou')list.push(card(s,5,'暮色列车','南栀 / 林远',104));
    return res.end(list.join(''));
  }
  if(u.pathname==='/music/lyric'){
    lyrics.push(src);
    if(hold&&src==='kuwo'){started?.();await hold}
    if(src==='qq')return res.end('这份歌词没有时间轴');
    const tag=src==='netease'?'晚风穿过站台':src==='kugou'?'星光落入车窗':'月光映在海面';
    return res.end('[00:00]沿着轨道出发\n[00:11]灯火渐远\n[00:24]'+tag+'\n[00:34]总会遇到下一站\n[01:00]暮色慢慢降临');
  }
  if(u.pathname==='/music/cover_proxy'){
    if(src==='qq'&&p.get('url')?.endsWith('/0.jpg'))return res.writeHead(502).end();
    const index=Number(p.get('url')?.match(/(\d+)\.jpg/)?.[1]||0);
    return sendFile(req,res,resolve('public/art/'+['evening','morning','coast','radio','summit','tide'][index%6]+'.webp')).catch(()=>res.destroy());
  }
  if(u.pathname==='/music/download'){
    media.push(src);
    if(src==='qq'&&waitingAudio){waitingAudio.started.resolve();await waitingAudio.gate.promise}
    if(src==='kuwo')return res.writeHead(502).end();
    return sendFile(req,res,original,true).catch(()=>res.destroy());
  }
  if(u.pathname==='/music/user_playlists')return res.end('没有找到');
  res.writeHead(503).end();
}));
const site=await serve(buildServer({folder,password:pwd,username:'demo',ownerSocket:'',ownerUpstream:upstream+'/music',upstream:'http://127.0.0.1:1/music'}));
const widths=(process.env.WIDTHS||'1440,390,320').split(',').map(Number);
async function scenario(width){
  const page=await browser.newPage({viewport:{width,height:width>=1000?900:width===320?660:844},hasTouch:width<=500,reducedMotion:'reduce',colorScheme:width===320?'light':'dark'});
  const errors=[],explores=[],downloadIds=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{
    const u=new URL(r.url());
    if(u.pathname==='/api/explore')explores.push(u.searchParams.get('op'));
  });
  page.setDefaultTimeout(engine==='webkit'?52000:13000);
  const click=sel=>page.locator(sel).first().click(),wait=f=>page.waitForFunction(f);
  const picker=page.locator('#sourcePicker');
  const shot=async name=>{
    if(!output)return;
    await page.waitForTimeout(180);
    await page.screenshot({path:join(output,engine+'-'+width+'-'+name+'.png')});
  };
  const nav=async s=>{if(width<=970)await click('#arrows [data-do=menu]');await click('#nav [data-view='+s+']')};
  let step='login';
  try{
    const login=await page.request.post(site+'/api/login',{headers:{origin:site,'x-donson':'1'},data:{username:'demo',password:pwd}});
    assert(login.ok());
    await page.goto(site,{waitUntil:'domcontentloaded',timeout:60000});await page.waitForSelector('#browseHome');
    step='search';
    await page.fill('#query','暮色列车');await page.press('#query','Enter');
    await wait(()=>document.querySelector('main .track')&&!document.querySelector('main .browseWait'));
    assert.equal(await page.locator('main .sourceChip').count(),2,'two different recordings each have a provider selector');
    const main=page.locator('main .sourceChip').filter({hasText:'+3'}).first();
    await main.waitFor({state:'visible'});
    await wait(()=>[...document.querySelectorAll('main .sourceChip')].some(el=>el.innerText.includes('QQ')));
    assert.match(await main.innerText(),/QQ/);
    const row=page.locator('main .track').filter({has:page.locator('.sourceChip',{hasText:'+3'})});
    assert.equal(await row.count(),1);
    await row.locator('img').evaluate(img=>img.decode().catch(()=>{}));
    await wait(()=>[...document.querySelectorAll('main .track')].some(r=>r.querySelector('.sourceChip')?.innerText.includes('+3')&&r.querySelector('img').naturalWidth>0));
    assert(!/private-0|fixture/.test(await page.locator('body').innerText()));
    assert.equal(await page.locator('audio').getAttribute('src'),null);
    assert.equal(explores.filter(op=>op==='match').length,0);
    const positions=await page.locator('main .track .rowPlay img').evaluateAll(images=>images.map(el=>el.getBoundingClientRect().x));
    assert(Math.max(...positions)-Math.min(...positions)<1,'keep covers aligned with and without a source switcher');
    await shot('results');
    step='filter';
    await click('.browseFilter');
    const merge=page.locator('[data-discovery-filter=merge]');
    assert(await merge.isChecked());
    await merge.click();
    await wait(()=>document.querySelectorAll('main .track').length>=8&&!document.querySelector('.browseWait'));
    assert.equal(await page.locator('.sourceChip').count(),0);
    await click('.browseFilter');assert(!await merge.isChecked());await merge.click();
    await main.waitFor();await wait(()=>!document.querySelector('.browseWait'));
    console.log(engine,width,'merged/flat search and cross-provider artwork passed');
    step='select';
    if(width===390){
      await page.setViewportSize({width,height:465});
      const offset=await main.evaluate(button=>{
        const pane=document.querySelector('#rightPane');
        pane.scrollTop=11;button.click();
        return pane.scrollTop;
      });
      assert(offset>0,'scrollable source fixture');
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      assert(await picker.isVisible(),'a scroll queued before opening must not close the source sheet');
      await page.locator('#rightPane').evaluate(el=>el.scrollTop=0);
      await picker.waitFor({state:'hidden'});
      await page.setViewportSize({width,height:844});
    }
    await main.click();await picker.waitFor();
    assert.equal(await picker.locator('[data-audio-source]').count(),4);
    assert.match(await picker.innerText(),/已连接/);
    assert(await picker.evaluate(el=>{const b=el.getBoundingClientRect();return b.left>=0&&b.right<=innerWidth&&b.top>=0&&b.bottom<=innerHeight}));
    await shot('sources');
    await click('#sourcePicker [data-audio-source=qq]');
    await wait(()=>document.querySelector('audio').currentTime>.15);
    await click('.mainPlay');
    await page.locator('audio').evaluate(a=>a.currentTime=27);
    await wait(()=>{const a=document.querySelector('audio');return a.paused&&!a.seeking&&Math.abs(a.currentTime-27)<.5});
    step='lyrics';
    await wait(()=>document.querySelector('#now .mini img')?.src.startsWith('blob:'));
    const dockImage=await page.locator('#now .mini img').getAttribute('src');
    const attempted=[],primaryPath='/api/cover/'+await row.getAttribute('data-track');
    const noteImage=r=>{if(new URL(r.url()).pathname===primaryPath)attempted.push(1)};
    page.on('request',noteImage);
    await click('#now .open');
    await wait(()=>document.querySelector('#sleeve img')?.naturalWidth>0);
    page.off('request',noteImage);
    assert.equal(await page.locator('#sleeve img').getAttribute('src'),dockImage);
    assert.equal(attempted.length,0,'do not probe a failed primary while another provider already supplies the cover');
    await page.waitForFunction(()=>document.querySelector('#verses .active')?.textContent==='晚风穿过站台');
    assert.match(await page.locator('#verses').getAttribute('aria-label'),/网易云/);
    const audio=page.locator('audio');
    const src=await audio.getAttribute('src'),played=media.length;
    await click('.qualityBadge');await click('#qualityMenu [data-source-mode=lyrics]');await shot('lyrics');
    await click('#sourcePicker [data-lyric-source=kugou]');
    await wait(()=>document.querySelector('#verses .active')?.textContent==='星光落入车窗');
    assert.equal(await audio.getAttribute('src'),src);
    assert.equal(media.length,played);
    assert(await audio.evaluate(a=>a.paused&&Math.abs(a.currentTime-27)<.5));
    await shot('stage');
    console.log(engine,width,'timed lyric fallback and independent selection passed');
    step='source';
    await click('.qualityBadge');await shot('quality');
    await click('#qualityMenu [data-do=speed]');await chooseLevel(page,'1.25×');
    assert(await audio.evaluate(a=>a.paused&&a.playbackRate===1.25&&Math.abs(a.currentTime-27)<.5));
    assert.equal(await audio.getAttribute('src'),src,'changing speed leaves the media source alone');
    await click('#qualityMenu [data-do=speed]');
    assert(await page.locator('#qualityMenu').evaluate(el=>{
      const gap=document.querySelector('.qualityBadge').getBoundingClientRect().top-el.getBoundingClientRect().bottom;
      return gap>0&&gap<14;
    }),'the popover stays next to the badge when changing modes');
    await click('#qualityMenu [data-source-mode=audio]');
    await click('#sourcePicker [data-audio-source=netease]');
    await wait(()=>{const a=document.querySelector('audio');return a.paused&&a.readyState>=2&&!a.seeking&&Math.abs(a.currentTime-27)<.5&&document.querySelector('.qualityBadge').title.includes('网易云')});
    assert.equal(media.at(-1),'netease');
    const switched=await audio.getAttribute('src');assert.notEqual(src,switched);
    assert.equal(await page.locator('#verses .active').textContent(),'星光落入车窗');
    await click('.qualityBadge');await chooseLevel(page,'标准');
    await wait(()=>{const a=document.querySelector('audio');return a.paused&&!a.seeking&&Math.abs(a.currentTime-27)<.5&&a.src.includes('quality=standard')&&a.readyState>=2});
    await wait(()=>document.querySelector('#verses .active')?.textContent==='星光落入车窗');
    assert(await page.locator('#qualityMenu').isVisible());
    assert.equal(await audio.evaluate(a=>a.playbackRate),1.25,'retuning a paused file preserves the speed');
    await click('#qualityMenu [data-source-mode=audio]');
    await click('#sourcePicker [data-audio-source=kuwo]');
    await wait(()=>{const a=document.querySelector('audio');return a.paused&&!a.error&&!a.seeking&&a.readyState>=2&&a.src.includes('quality=standard')&&Math.abs(a.currentTime-27)<.5&&document.querySelector('.qualityBadge').title.includes('网易云')});
    assert(media.includes('kuwo'));assert.match(await page.locator('#verses').getAttribute('aria-label'),/酷狗/);
    await click('[data-do=collapse]');
    assert.match(await main.innerText(),/网易云/);
    const selectedId=await row.getAttribute('data-track');
    await click('#tools [data-do=queue]');
    assert.equal(await page.locator('#queue .current').getAttribute('data-track'),selectedId);
    assert.equal(await page.locator('#queue .current').count(),1);
    await page.keyboard.press('Escape');
    if(width===widths[0]){
      await row.locator('[data-do^="more:"]').click();
      await click('#playerMenu [data-do^="save:"]');
      await wait(()=>document.querySelector('#notice')?.textContent.includes('已加入私人曲库'));
      // The refreshed row gets its focus back before the next pointer press.
      assert(await row.evaluate(el=>el.matches(':focus-within')&&getComputedStyle(el).contentVisibility==='visible'),
        'a focused result must stay rendered as its button loses focus on pointer down');
    }
    const data=await (await page.request.get(site+'/api/library')).json();
    assert(data.tracks.some(t=>t.id===selectedId&&t.source==='netease'));
    assert(!data.tracks.some(t=>t.source==='kuwo'||t.source==='qq'));
    assert.equal(await row.count(),1,'a saved candidate does not duplicate its search group');
    await page.route('**/api/download?*',route=>{downloadIds.push(route.request().postDataJSON().ids);return route.fulfill({status:403,json:{error:'仅测试权限'}})});
    await row.locator('[data-do^="more:"]').click();
    assert(await page.locator('#playerMenu [data-do^="download:"]').isVisible(),'the first click after saving reopens the track menu');
    await click('#playerMenu [data-do^="download:"]');
    await wait(()=>document.querySelector('#notice').textContent.includes('仅测试权限'));
    assert.deepEqual(downloadIds,[[selectedId]]);
    console.log(engine,width,'paused audio switch, recovery, queue, selected-source save and download identity passed');
    step='playing';
    await click('.mainPlay');await wait(()=>!document.querySelector('audio').paused);
    await click('#now .open');await click('.qualityBadge');await click('#qualityMenu [data-source-mode=lyrics]');
    const before=await audio.evaluate(a=>({src:a.src,time:a.currentTime,volume:a.volume}));
    await click('[data-lyric-source=netease]');
    await wait(()=>document.querySelector('#verses').getAttribute('aria-label').includes('网易云'));
    assert(await audio.evaluate((a,prev)=>a.src===prev.src&&!a.paused&&a.currentTime>=prev.time-.1,before));
    await click('.qualityBadge');await click('#qualityMenu [data-source-mode=audio]');
    waitingAudio={started:Promise.withResolvers(),gate:Promise.withResolvers()};
    const old=await audio.evaluate(a=>({src:a.src,at:a.currentTime}));
    try{
      await click('[data-audio-source=qq]');
      await Promise.race([waitingAudio.started.promise,new Promise((_,reject)=>setTimeout(()=>reject(Error('missing source switch')),12000).unref())]);
      await page.waitForTimeout(380);
      assert(await audio.evaluate((a,prev)=>a.src===prev.src&&!a.paused&&a.currentTime>prev.at+.15,old),'an in-flight handover keeps the previous stream playing');
    }finally{waitingAudio.gate.resolve();waitingAudio=null}
    await wait(()=>{const a=document.querySelector('audio');return a.currentTime>=26.5&&!a.paused&&!a.seeking&&document.querySelector('.qualityBadge').title.includes('QQ')});
    assert.equal(await page.locator('audio').count(),1);
    assert.equal(await audio.evaluate(a=>a.playbackRate),1.25,'the prewarmed decoder inherits playback speed');
    assert(await audio.evaluate((a,v)=>!a.muted&&a.volume===v,before.volume),'preserve the prior player volume, including zero');
    assert.match(await page.locator('#verses').getAttribute('aria-label'),/网易云/);
    await click('.mainPlay');
    step='late lyric reply';
    let release;
    hold=new Promise(resolve=>{release=resolve});
    const loading=new Promise(resolve=>{started=resolve});
    await click('.qualityBadge');await click('#qualityMenu [data-source-mode=lyrics]');await click('[data-lyric-source=kuwo]');
    await Promise.race([loading,new Promise((_,reject)=>setTimeout(()=>reject(Error('no lyric request')),10000).unref())]);
    await click('[data-do=next]');release();hold=null;
    await wait(()=>document.querySelector('audio').currentTime>.1);
    await wait(()=>!!document.querySelector('#verses .active'));
    assert(!/月光映在海面/.test(await page.locator('#verses').innerText()));
    await click('.mainPlay');await click('[data-do=collapse]');
    console.log(engine,width,'playing handover and cancellation of stale lyrics passed');
    step='library match';
    await page.reload({waitUntil:'domcontentloaded'});await page.waitForSelector('#browseHome');
    await nav('library');await page.waitForSelector('main .sub');
    const saved=page.locator('main .track').filter({hasText:'网易云'}).first();
    await page.route('**/api/explore?op=match*',r=>r.fulfill({status:502,json:{error:'未能连接音源'}}),{times:1});
    await saved.locator('[data-do^="more:"]').click();
    await click('#playerMenu [data-source-mode=audio]');
    await page.waitForSelector('#sourcePicker [data-do=rematch]');
    assert.equal(await picker.locator('.matchNote').evaluate(el=>getComputedStyle(el,'::before').content),'none','a failed match stops spinning');
    await click('#sourcePicker [data-do=rematch]');
    await page.waitForSelector('#sourcePicker [data-audio-source=qq]');
    assert.equal(explores.filter(op=>op==='match').length,2);
    assert.equal(await picker.locator('.pickerHead svg').count(),2,'a successful retry confirms the match');
    await page.keyboard.press('Escape');
    const upload=page.locator('main [data-track="l-private"]');
    await upload.locator('[data-do^="more:"]').click();await click('#playerMenu [data-source-mode=lyrics]');
    await page.waitForSelector('#sourcePicker [data-lyric-source=netease]');
    assert.equal(explores.filter(op=>op==='match').length,3);
    assert.equal(await audio.getAttribute('src'),null);
    await click('#sourcePicker [data-lyric-source=netease]');
    assert.equal(await audio.getAttribute('src'),null);
    await upload.locator('.rowPlay').click();await wait(()=>document.querySelector('audio').currentTime>.1);
    await click('#now .open');await wait(()=>document.querySelector('#verses').getAttribute('aria-label').includes('网易云'));
    assert.equal(await audio.evaluate(a=>new URL(a.src).pathname),'/api/audio/l-private');
    await wait(()=>document.querySelector('#sleeve img')?.naturalWidth>0);
    assert(await page.locator('#sleeve img').evaluate(img=>img.src.includes('/api/cover/')||img.src.startsWith('blob:')));
    await page.evaluate(()=>window.dispatchEvent(new StorageEvent('storage',{key:'dm.platformChange'})));
    assert(await audio.evaluate(a=>!a.paused&&a.src.includes('/l-private')));
    assert(await page.locator('#sleeve img').evaluate(img=>img.src.endsWith('/art/radio.webp')),'do not retain a borrowed online cover over local audio');
    assert(await page.locator('#now img').evaluate(img=>img.src.includes('/compact/radio.webp')));
    await wait(()=>document.querySelector('#verses .active')?.textContent==='本地歌词');
    console.log(engine,width,'on-demand matching for saved and local recordings without audio prefetch passed');
    assert.deepEqual(errors,[]);
  }catch(err){console.error({engine,width,step,errors,requests:explores.slice(-8)});await shot('failed');throw err}
  finally{hold=null;await page.close()}
}
try{for(const width of widths)await scenario(width)}
finally{await browser.close();for(const s of servers){s.closeAllConnections();s.close()}await rm(folder,{force:true,recursive:true})}
