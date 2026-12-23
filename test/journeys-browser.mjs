import './quiet.cjs';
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
const engine=process.env.ENGINE||'chromium',password=randomUUID();
const browser=await pw[engine].launch({headless:true,...(engine==='chromium'&&process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{})});
const root=await mkdtemp(join(tmpdir(),'music-journeys-')),servers=[];
const output=process.env.UI_SHOTS;
if(output)await mkdir(output,{recursive:true});
async function serve(server){
  servers.push(server);server.listen(0,'127.0.0.1');await once(server,'listening');
  return 'http://127.0.0.1:'+server.address().port;
}
const names=['海风经过的街道','长途列车','落日借给海面的一束光','山间信号','夜里的航标','云层之上','空房间','星尘','早班车','夏夜的第一场雨','浮光慢慢下沉','旧照片'];
const artists=['夏野乐队','唐舟','南栀 / 林安','林晓','黎明之前','赵海','阿屿'];
const tracks=Array.from({length:85},(_,i)=>({id:'s-'+i,remoteId:String(i),source:'qq',title:names[i%names.length]+(i<names.length?'':' · '+(i+1)),artist:artists[i%artists.length],
  album:i%2?'一路向北':'山海之间',duration:81,public:false,image:'https://y.gtimg.cn/demo/'+i+'.jpg',extra:{}}));
const playlists=['日落公路','写作时听的歌','凌晨两点的放空时间','和朋友们一起走过的那些城市，沿途有风、日落与远方的海','周末出门','夜晚散步','晨间咖啡','安静地读完一本书','通勤','山径上的光','海边慢跑','睡前一小时','下雨天也想听的远方来信'];
const lists=playlists.map((name,i)=>({name,id:'p-'+i,ids:i===0?tracks.map(t=>t.id):tracks.slice(i,i+i%4).map(t=>t.id)}));
await writeFile(join(root,'library.json'),JSON.stringify({tracks:Object.fromEntries(tracks.map(t=>[t.id,t])),lists,likes:['s-0','s-1']}));
const provider=await serve(createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost'),p=url.searchParams;
  if(url.pathname==='/music/cookies')return res.end('{}');
  if(url.pathname==='/music/lyric')return res.end('[00:00]城市还没有醒来\n[00:15]海风吹过窗台\n[00:32]天快亮了');
  if(url.pathname==='/music/cover_proxy'){
    const i=Number(p.get('url')?.match(/\/(\d+)\.jpg/)?.[1]||0);
    const art=['evening','coast','summit','tide','radio','morning'][i%6];
    return sendFile(req,res,resolve('public/compact/'+art+'.webp')).catch(()=>res.destroy());
  }
  if(url.pathname==='/music/download')return sendFile(req,res,resolve('starter/audio/evening.mp3'),true).catch(()=>res.destroy());
  if(url.pathname==='/music/search'&&p.get('sources')==='qq')return res.end(tracks.slice(0,35).map((t,i)=>
    '<li class="song-card" data-source="qq" data-id="'+i+'" data-name="'+t.title+'" data-artist="'+t.artist+'" data-duration="81" data-cover="'+t.image+'"></li>').join(''));
  res.end('没有找到');
}));
const url=await serve(buildServer({username:'listener',password,folder:root,ownerSocket:'',ownerUpstream:provider+'/music',upstream:'http://127.0.0.1:1/music'}));
const scenarios={
  async visitorBack({page,click,audio}){
    for(const query of ['海岸','晨光']){
      await page.fill('#query',query);await page.press('#query','Enter');
      await page.getByRole('heading',{name:'“'+query+'”'}).waitFor();
      assert(await page.locator('main .track').count());
    }
    await click('[data-do=back]');
    assert.equal(await page.locator('#query').inputValue(),'海岸');
    assert.equal(await page.locator('main [data-track=coast]').count(),1);
    assert.equal(await page.locator('main [data-track^="s-"]').count(),0);
    assert.equal(await audio.getAttribute('src'),null);
    assert(!await page.locator('[data-do=upload]').count());
  },
  async focusAndScope({page,click,go,audio}){
    await go('p-0');
    const opener=page.locator('main [data-do="more:s-6"]');
    await opener.focus();await page.keyboard.press('Enter');
    await page.locator('dialog').waitFor({state:'visible'});
    await page.locator('dialog [data-do="addTo:s-6"]').press('Enter');
    await page.keyboard.press('Escape');
    await page.locator('dialog').waitFor({state:'hidden'});
    assert(await opener.evaluate(el=>el===document.activeElement),'return keyboard focus to the song');
    await page.keyboard.press('Enter');
    await click('dialog [data-do="addTo:s-6"]');
    await click('dialog [data-do="create:s-6"]');
    await page.locator('#newList input').fill('临时输入');
    await click('dialog [aria-label="返回上一步"]');await page.locator('#findList').waitFor();
    await click('dialog [aria-label="返回上一步"]');await page.locator('dialog [data-do="enqueue:s-6"]').waitFor();
    await click('dialog [data-do=close]');await page.locator('dialog').waitFor({state:'hidden'});
    await click('main [data-do=deleteList]');
    const confirm=page.locator('dialog');
    assert.match(await confirm.innerText(),/日落公路/);
    await confirm.getByRole('button',{name:'取消',exact:true}).click();
    await confirm.waitFor({state:'hidden'});
    assert.equal(await page.locator('main .track').count(),85);
    assert.equal(await audio.getAttribute('src'),null);
  },
  async returnToFilter({page,go,click,audio}){
    await go('p-0');
    await click('[data-do=findSongs]');
    await page.fill('#localFind','早班车');
    const shown=page.locator('main .track:visible');
    const count=await shown.count();
    assert.equal(count,7);
    await click('main .track:visible [data-do^="more:"]');
    await click('dialog [data-do^="addTo:"]');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#localFind').inputValue(),'早班车');
    await click('#account [data-do=preferences]');
    await click('#arrows [data-do=back]');
    assert.equal(await page.locator('#localFind').inputValue(),'早班车','back restores the same on-page filter');
    assert.equal(await shown.count(),count);
    assert.equal(await audio.getAttribute('src'),null);
    await go('library');
    assert(!await page.locator('#localFind').isVisible());
    await click('[data-do=findSongs]');await page.fill('#localFind','夏夜');
    await click('main .track:visible [data-do^="more:"]');
    await click('dialog [data-do^="addTo:"]');
    await click('dialog [data-do^="put:p-5:"]');
    await page.locator('dialog').waitFor({state:'hidden'});
    assert.equal(await page.locator('#localFind').inputValue(),'夏夜');
    assert.equal(await shown.count(),7);
    const track=await shown.first().getAttribute('data-track');
    const reset=await page.request.post(url+'/api/lists',{headers:{origin:url,'x-donson':'1'},data:{id:'p-5',track,remove:true}});
    assert(reset.ok());
  },
  async chooseSeveral({page,click,shot,audio}){
    await page.fill('#query','听风');await page.press('#query','Enter');
    await page.waitForSelector('.browseBatch');
    await page.locator('[data-do="browse:select"]').focus();
    await page.keyboard.press('Enter');
    await page.waitForSelector('.browseBatch.selecting');
    const items=page.locator('[data-track-select]');
    assert(await page.locator('.browseBatch').evaluate(el=>el.contains(document.activeElement)),'keyboard focus stays with multiselect controls');
    await items.first().check();await page.locator('.browseRows .rowPlay').nth(1).click();
    assert.equal(await page.locator('[data-track-select]:checked').count(),2);
    assert.equal(await audio.getAttribute('src'),null);
    await page.locator('.browseRows .track').nth(21).scrollIntoViewIfNeeded();
    await page.locator('.browseRows .rowPlay').nth(21).click();
    assert.equal(await page.locator('[data-track-select]:checked').count(),3);
    const bar=page.locator('.browseBatch.selecting');
    assert(await bar.evaluate(b=>{
      const r=b.getBoundingClientRect(),buttons=[...b.querySelectorAll('button')];
      const header=document.querySelector('header').getBoundingClientRect(),dock=document.querySelector('#player').getBoundingClientRect();
      return r.top>=header.bottom-1&&r.bottom+58<dock.top&&buttons.every(button=>{
        const rect=button.getBoundingClientRect();
        return rect.height>=38&&rect.width>=38&&rect.left>=r.left-1&&rect.right<=r.right+1;
      });
    }),'selection and action controls fit between the header and player');
    await shot('selection');
    const top=await page.locator('#rightPane').evaluate(el=>el.scrollTop);
    await page.keyboard.press('Escape');
    assert.equal(await bar.count(),0,'Escape exits multiselect');
    assert.equal(await items.count(),0);assert.equal(await audio.getAttribute('src'),null);
    assert(Math.abs(await page.locator('#rightPane').evaluate(el=>el.scrollTop)-top)<120);
  },
  async withinList({page,go,click,audio,shot}){
    await go('p-3');
    const title=page.locator('main .listTitle h1');
    assert(await title.evaluate(h=>h.scrollWidth<=h.clientWidth+1&&h.scrollHeight<=h.clientHeight+1),'show the entire playlist name');
    await shot('long-title');
    await go('p-0');
    const card=page.locator('.sub.collection');
    await card.waitFor();assert.match(await card.locator('.subhead small').innerText(),/85 首.*1 小时 55 分/);
    assert(await card.locator('.subactions').evaluate(el=>[...el.children].every(button=>{
      const r=button.getBoundingClientRect();
      return button.scrollWidth<=button.clientWidth+2&&button.scrollHeight<=button.clientHeight+2&&r.bottom<=document.querySelector('#player').getBoundingClientRect().top;
    })),'the dock must leave the collection controls usable');
    let queries=0;page.on('request',r=>{if(new URL(r.url()).pathname==='/api/explore')queries++});
    await click('main [data-do=findSongs]');
    const field=page.getByRole('searchbox',{name:'在当前列表中查找'});
    await field.fill('海风经过');
    assert.equal(await card.locator('.track:visible').count(),8);
    await shot('local-filter');
    await click('main [data-do=all]');await page.waitForFunction(()=>document.querySelector('audio').currentTime>.1);
    await click('.mainPlay');await click('#tools [data-do=queue]');
    assert.equal(await page.locator('#queue .track').count(),8);
    await page.keyboard.press('Escape');
    await field.fill('肯定不存在的歌曲');assert.equal(await card.locator('.track:visible').count(),0);
    assert.equal(await card.locator('[data-do=all]:enabled').count(),0);
    await field.press('Escape');
    assert.equal(await card.locator('.track:visible').count(),85);
    assert.equal(queries,0,'filtering a playlist is local');
    assert(await audio.evaluate(a=>a.paused));
  },
  async buildList({page,click,go,audio,shot}){
    await go('p-4');
    assert.equal(await page.getByRole('button',{name:'添加歌曲',exact:true}).count(),1);
    await shot('empty-start');
    await click('[data-do=fillList]');
    const picker=page.locator('dialog[open]');
    const search=picker.getByRole('searchbox');
    await search.fill('海风经过的街道');
    await click('#addSongs [data-pick=s-0]');
    await search.fill('长途列车');
    await click('#addSongs [data-pick=s-1]');
    assert.match(await picker.locator('[type=submit]').innerText(),/2/);
    await picker.locator('img').last().evaluate(img=>img.decode()).catch(()=>{});
    await shot('add-songs');await click('#addSongs button[type=submit]');
    await picker.waitFor({state:'hidden'});
    assert.deepEqual(await page.locator('main [data-track]').evaluateAll(rows=>rows.map(r=>r.dataset.track)),['s-0','s-1']);
    await click('[data-do=fillList]');
    await search.fill('长途列车');
    assert(await picker.locator('[data-pick=s-1]').isDisabled());
    await page.keyboard.press('Escape');
    assert.equal(await audio.getAttribute('src'),null,'editing a playlist must not start media');
    for(const track of ['s-0','s-1']){
      const r=await page.request.post(url+'/api/lists',{headers:{origin:url,'x-donson':'1'},data:{id:'p-4',track,remove:true}});
      assert(r.ok());
    }
  },
  async fileSong({page,click,go,shot}){
    await go('p-0');await click('main [data-do="more:s-2"]');
    const modal=page.locator('#modal');
    await click('dialog [data-do="addTo:s-2"]');
    const target=modal.locator('[data-do="put:p-0:s-2"]');
    assert(await target.isDisabled(),'a duplicate must be clearly marked and leave the original order alone');
    assert.match(await target.innerText(),/已添加/);
    const filter=modal.getByRole('searchbox');
    await filter.fill('睡前');
    assert.equal(await modal.locator('[data-do^="put:"]:visible').count(),1);
    await shot('pick-list');
    await click('dialog [data-do="put:p-11:s-2"]');
    await modal.waitFor({state:'hidden'});
    await go('p-11');
    assert.equal(await page.locator('main [data-track=s-2]').count(),1);
    await go('p-0');
    assert.equal(await page.locator('main .track').nth(2).getAttribute('data-track'),'s-2');
    await click('main [data-do="more:s-2"]');await click('dialog [data-do="addTo:s-2"]');
    await click('dialog [data-do="create:s-2"]');
    await page.fill('#newList input','城市夜航');
    await click('#newList button[type=submit],#newList button:not([type])');
    await modal.waitFor({state:'hidden'});
    const state=await (await page.request.get(url+'/api/library')).json();
    const list=state.lists.find(l=>l.name==='城市夜航');
    assert.deepEqual(list?.ids,['s-2']);
    for(const data of [{id:'p-11',track:'s-2',remove:true},{id:list.id,remove:true}]){
      const r=await page.request.post(url+'/api/lists',{headers:{origin:url,'x-donson':'1'},data});
      assert(r.ok());
    }
  },
  async upNext({page,click,go,audio}){
    await go('p-0');
    await click('main [data-play=s-0]');
    await page.waitForFunction(()=>document.querySelector('audio').currentTime>.05);
    await click('#tools [data-do=queue]');
    const shuffle=page.locator('#controls [data-do=shuffle]');
    if(await shuffle.isVisible())await shuffle.click();
    else await click('#queue [data-do=queueShuffle]');
    if(await page.locator('#queue').isVisible())await page.keyboard.press('Escape');
    await click('main [data-do="more:s-5"]');
    await click('dialog [data-do="enqueue:s-5"]');
    await click('#controls [data-do=next]');
    const id=await audio.evaluate(a=>new URL(a.src).pathname.split('/').at(-1));
    assert.equal(id,'s-5','the requested next song takes precedence over shuffle');
  },
  async queueTools({page,click,go,audio,shot}){
    await go('p-0');await click('main [data-play=s-45]');
    await page.waitForFunction(()=>document.querySelector('audio').currentTime>.05);
    await click('.mainPlay');
    const trigger=page.locator('#tools [data-do=queue]');
    await trigger.focus();await trigger.press('Enter');
    const panel=page.locator('#queue');
    assert.equal(await trigger.getAttribute('aria-expanded'),'true');
    assert(await panel.evaluate(p=>p.contains(document.activeElement)));
    const current=panel.locator('.current .rowPlay');
    assert.equal(await current.getAttribute('aria-current'),'true');
    await click('#queue [data-do=queueLoop]');assert.equal(await page.locator('#controls [data-do=loop]').getAttribute('aria-label'),'列表循环');
    await click('#queue [data-do=queueShuffle]');assert.equal(await page.locator('#controls [data-do=shuffle]').getAttribute('aria-pressed'),'true');
    await click('#queue [data-do=findQueue]');
    const search=panel.getByRole('searchbox');
    assert(await search.evaluate(e=>e===document.activeElement));
    await search.fill('夏夜的第一场雨 · 70');
    assert.equal(await panel.locator('.track:visible').count(),1);
    const target=panel.locator('[data-track=s-69]');
    await target.getByRole('button',{name:'下一首播放'}).click();
    assert.equal(await audio.evaluate(a=>a.paused),true);
    await click('#queue [data-do=locateCurrent]');
    assert(await current.evaluate(e=>{
      const b=e.getBoundingClientRect(),q=e.closest('#queue');
      return b.top>=q.querySelector('.heading').getBoundingClientRect().bottom-1&&b.bottom<=q.getBoundingClientRect().bottom+1;
    }));
    assert.equal(await panel.locator('.current + .track').getAttribute('data-track'),'s-69');
    await shot('queue-pin');
    await click('#queue [data-do="dequeue:s-69"]');
    assert.equal(await panel.locator('[data-track=s-69]').count(),0);
    await click('#queue [data-do=undoQueue]');
    assert.equal(await panel.locator('.current + .track').getAttribute('data-track'),'s-69');
    assert(await audio.evaluate(a=>a.paused));
    await page.keyboard.press('Escape');
    assert.equal(await trigger.getAttribute('aria-expanded'),'false');
    assert(await trigger.evaluate(b=>b===document.activeElement));
    await click('#controls [data-do=next]');
    assert((await audio.getAttribute('src')).includes('s-69?'));
  }
};
const failures=[];
try{
  const login=await pw.request.newContext();
  const response=await login.post(url+'/api/login',{headers:{origin:url,'x-donson':'1'},data:{username:'listener',password}});
  assert(response.ok());const storageState=await login.storageState();await login.dispose();
  for(const [name,test] of Object.entries(scenarios)){
    if(process.env.CASES&&!process.env.CASES.split(',').includes(name))continue;
    for(const width of (process.env.JOURNEY_WIDTHS||'1440,390').split(',').map(Number)){
      const height=width>=1100?900:width===844?390:width===320?640:844;
      const guest=name.startsWith('visitor');
      const page=await browser.newPage({storageState:guest?undefined:storageState,viewport:{width,height},hasTouch:width<980,colorScheme:process.env.LIGHT?'light':'dark',reducedMotion:process.env.MOVE?'no-preference':'reduce'});
      const errors=[];page.on('pageerror',err=>errors.push(err.message));
      page.setDefaultTimeout(engine==='webkit'?40000:8500);
      const click=async selector=>page.locator(selector).first().click();
      const go=async view=>{
        if(width<=970)await click('#arrows [data-do=menu]');
        await click('#rail [data-view="'+view+'"]');
      };
      const shot=async id=>{
        if(!output)return;
        await page.evaluate(()=>document.fonts.ready);
        await page.screenshot({path:join(output,engine+'-'+width+'-'+id+'.png'),animations:'disabled'});
      };
      try{
        await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForSelector(guest?'.hero':'#browseHome');
        const audio=page.locator('audio');
        assert.equal(await audio.evaluate(a=>{a.volume=1;return a.volume}),0);
        await test({page,width,height,click,go,audio,shot});
        assert.deepEqual(errors,[]);console.log(engine,width,name,'passed');
      }catch(e){
        failures.push([name,width]);console.error(engine,width,name,e.message.slice(0,480),errors);await shot(name+'-failed').catch(()=>{});
      }finally{await page.close()}
    }
  }
  assert.deepEqual(failures,[]);
}finally{
  await browser.close();
  for(const s of servers){s.closeAllConnections();s.close()}
  await rm(root,{recursive:true,force:true});
}
