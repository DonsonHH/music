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
  async longQueue({page,click,audio,width,height}){
    // Keep the huge fixture in this one browser context. Never touch the user's queue.
    await page.route('**/api/library',async route=>{
      const response=await route.fetch(),data=await response.json();
      data.tracks=Array.from({length:3000},(_,i)=>({...data.tracks[0],id:'s-'+i,title:'歌 · '+(i+1)}));
      data.recent=[];data.lists=[];
      assert(data.owner);await route.fulfill({status:200,json:data});
    });
    await page.reload();await page.waitForSelector('#browseHome');
    await click('#tools [data-do=queue]');
    const rows=page.locator('#queue .queueRows'),active=()=>page.evaluate(()=>document.activeElement.closest('[data-track]')?.dataset.track);
    assert.match(await page.locator('#queueTotal').innerText(),/3000/);
    assert(await rows.locator('.track').count()<=200,'opening a long queue must not construct thousands of rows');
    await page.keyboard.press('End');assert.equal(await active(),'s-2999');
    if(height>500){
      const away=await rows.evaluate(el=>{el.scrollTop-=2400;return el.scrollTop});
      await page.setViewportSize({width:844,height:390});
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      assert(Math.abs(await rows.evaluate(el=>el.scrollTop)-away)<65,'rotation must not follow a focus target the listener scrolled away from');
      await page.setViewportSize({width,height});
      await page.keyboard.press('Home');await page.keyboard.press('End');
    }
    await page.setViewportSize({width:844,height:390});
    await page.waitForFunction(()=>{
      const b=document.activeElement.getBoundingClientRect(),c=document.querySelector('.queueRows').getBoundingClientRect();
      return b.top>=c.top-1&&b.bottom<=c.bottom+1;
    },null,{timeout:1600});
    await page.setViewportSize({width,height});
    await page.keyboard.press('ArrowUp');assert.equal(await active(),'s-2998');
    await page.keyboard.press('Home');assert.equal(await active(),'s-0');
    await rows.evaluate(el=>{el.scrollTop=el.scrollHeight/2});
    await rows.locator('[data-track=s-1500]').waitFor({state:'attached'});
    const offset=await rows.evaluate(el=>el.querySelector('[data-track=s-1500]').getBoundingClientRect().top-el.getBoundingClientRect().top);
    assert(Math.abs(offset)<65,'virtual rows line up with the scrollbar');
    await page.keyboard.press('ArrowDown');assert.equal(await active(),'s-1500','keyboard continues at the scrolled viewport');
    await click('#queue [data-do="dequeue:s-1501"]');
    await page.keyboard.press('Escape');await click('#tools [data-do=queue]');
    await click('#queue [data-do=undoQueue]');assert.equal(await active(),'s-1501');
    await click('#queue [data-do=findQueue]');await page.locator('#queueFind').fill('3000');
    assert.equal(await rows.locator('.track:visible').count(),1);
    await click('#queue [data-do="prioritize:s-2999"]');
    assert.equal(await rows.locator('.isNext').getAttribute('data-track'),'s-2999');
    await click('#queue [data-do=locateCurrent]');assert.equal(await active(),'s-0');
    await page.keyboard.press('Escape');assert.equal(await audio.getAttribute('src'),null);
    await click('#tools [data-do=queue]');
    await page.keyboard.press('End');
    await rows.locator('[data-do="dequeue:s-2998"]').focus();
    const stayed=await page.evaluate(()=>{
      const old=document.activeElement;
      document.querySelector('audio').dispatchEvent(new Event('ended'));
      return old===document.activeElement&&old.dataset.do==='dequeue:s-2998';
    });
    assert(stayed,'auto-advance must keep a distant action focused');
  },
  async retrySave({page,go,click}){
    await go('p-4');await click('main [data-do=fillList]');
    await click('dialog [data-pick=s-81]');
    const submit=page.locator('#addSongs [type=submit]');
    let attempts=0;
    await page.route('**/api/batch',async route=>{
      attempts++;
      if(attempts===1)return route.fulfill({status:503,json:{error:'稍后再试'}});
      return route.fulfill({status:200,json:{ok:true}});
    });
    await submit.click();await page.locator('dialog [role=alert]').waitFor();
    assert.equal(await page.locator('[data-pick=s-81]').getAttribute('aria-pressed'),'true');
    await page.route('**/api/library',route=>route.fulfill({status:502,json:{error:'暂不可用'}}));
    await submit.click();await page.locator('dialog').waitFor({state:'hidden'});
    assert.match(await page.locator('#notice').textContent(),/已.*刷新/);
    assert.equal(attempts,2,'never repeat a successful import when its refresh failed');
  },
  async sheetGesture({page,go,click,width,audio,shot}){
    await go('p-0');const opener=page.locator('main [data-do="more:s-1"]');
    await opener.press('Enter');
    const menu=page.locator('#playerMenu');await menu.waitFor();
    assert(!await page.locator('dialog').isVisible());
    await menu.locator('[data-do="addTo:s-1"]').press('Enter');
    const sheet=page.locator('dialog[open]');
    await sheet.waitFor();
    assert(await sheet.evaluate(el=>!el.getAnimations().length&&(!el.style.scale||el.style.scale==='1')),'keyboard activation does not wait for a sheet animation');
    await page.keyboard.press('Escape');await sheet.waitFor({state:'hidden'});
    await opener.click();await menu.locator('[data-do="addTo:s-1"]').click();await sheet.waitFor();
    if(width>560){await click('dialog [data-do=close]');return}
    const grip=sheet.locator('[data-dismiss-sheet]');
    await grip.waitFor();
    await page.waitForFunction(()=>{const d=document.querySelector('dialog');return !d.getAnimations().length&&!d.style.scale});
    const drag=async n=>{
      const box=await grip.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
      await page.mouse.move(x,y);await page.mouse.down();
      await page.mouse.move(x,y+n,{steps:6});
      return {x,y};
    };
    const {x,y}=await drag(25);await page.mouse.move(x,y+4);await page.mouse.up();
    assert(await sheet.isVisible());
    await page.waitForFunction(()=>{const d=document.querySelector('dialog');return !d.style.translate||d.style.translate==='none'});
    await drag(124);
    assert(await sheet.evaluate(d=>parseFloat(d.style.translate.split(' ')[1])>100),'handle is tracking the second drag');
    assert.equal(await page.evaluate(()=>String(getSelection())),'');
    await shot('sheet-drag');await page.mouse.up();
    await sheet.waitFor({state:'hidden'});
    assert.equal(await audio.getAttribute('src'),null);
    if(engine==='chromium'){
      const cdp=await page.context().newCDPSession(page);
      const swipe=async (steps,end)=>{
        const b=await grip.boundingBox();
        const touch=(type,dy)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:dy==null?[]:[
          {x:b.x+b.width/2,y:b.y+b.height/2+dy,radiusX:3,radiusY:3,force:.65,id:1}
        ]});
        await touch('touchStart',0);
        for(const y of steps)await touch('touchMove',y);
        await touch(end);
      };
      await opener.tap();await menu.locator('[data-do="addTo:s-1"]').tap();await grip.waitFor();
      await page.waitForFunction(()=>{const d=document.querySelector('dialog');return !d.getAnimations().length&&!d.style.scale});
      await swipe([10,45,88,106],'touchCancel');
      await page.waitForFunction(()=>{const d=document.querySelector('dialog');return !d.getAnimations().length&&!d.style.translate});
      assert(await sheet.isVisible());
      await swipe([12,38,62,95,144],'touchEnd');
      await sheet.waitFor({state:'hidden'});
      // A native fling must not swallow the next real tap after a drag.
      await opener.tap();await menu.locator('[data-do="addTo:s-1"]').tap();await sheet.waitFor();await cdp.detach();
      await click('dialog [data-do=close]');await sheet.waitFor({state:'hidden'});
    }
    await opener.click();await click('#playerMenu [data-do="addTo:s-1"]');
    await page.locator('#findList').fill('夜晚');assert(await sheet.isVisible());
    await click('dialog [data-do=close]');await sheet.waitFor({state:'hidden'});
  },
  async removeListAndBack({page,go,click}){
    const r=await page.request.post(url+'/api/lists',{headers:{origin:url,'x-donson':'1'},data:{name:'准备删除的歌单'}});
    assert(r.ok());await page.reload();await page.waitForSelector('#browseHome');
    const lib=await (await page.request.get(url+'/api/library')).json();
    const list=lib.lists.at(-1);
    await go('likes');await go(list.id);
    await click('main [data-do=deleteList]');await click('dialog [data-do^="confirmList:"]');
    await page.getByRole('heading',{name:'音乐库',exact:true}).waitFor();
    await click('[data-do=back]');
    assert.equal(await page.locator('main h1').innerText(),'我喜欢的');
    assert(!await page.locator('[data-view="'+list.id+'"]').count());
    assert.equal(await page.locator('main .track').count(),2);
  },
  async queueBoundary({page,go,click,audio}){
    await go('p-0');
    await click('main [data-do="more:s-1"]');await click('#playerMenu [data-do="enqueue:s-1"]');
    await page.route('**/api/explore?*',async route=>{
      const p=new URL(route.request().url()).searchParams;
      if(p.get('op')==='match')return route.fulfill({json:{tracks:[{id:'s-1',source:'kuwo',title:'海风经过的街道',artist:'夏野乐队',duration:81,cover:'/art/tide.webp'}]}});
      await route.continue();
    });
    await click('.qualityBadge');await click('#qualityMenu [data-source-mode=audio]');
    await click('#sourcePicker [data-choice=s-1]');
    await click('#tools [data-do=queue]');
    assert.equal(await page.locator('#queue .current.isNext').count(),0,'replacing the active track must not queue it as next');
    await click('#queue .current [data-do^="dequeue:"]');
    assert.equal(await page.locator('#queue .current').count(),1);
    assert.equal(await page.locator('#queue [data-track=s-1]').count(),0);
    assert.equal(await audio.getAttribute('src'),null);
  },
  async queueFocus({page,go,click,shot}){
    await go('p-0');await click('main [data-play=s-0]');
    await page.waitForFunction(()=>document.querySelector('audio').currentTime>.1);await click('.mainPlay');
    await click('#tools [data-do=queue]');
    const rows=page.locator('#queue .queueRows');
    await page.waitForFunction(()=>{const q=document.querySelector('#queue');return !q.style.scale&&!q.getAnimations().length});
    await rows.evaluate(el=>{el.scrollTop=2400});
    await page.locator('audio').evaluate(a=>a.dispatchEvent(new Event('ended')));
    assert(Math.abs(await rows.evaluate(el=>el.scrollTop)-2400)<65,'auto-advance preserves a scrolled queue while old focus is offscreen');
    const remove=await rows.locator('[data-do="dequeue:s-41"]').boundingBox();
    await page.mouse.click(remove.x+remove.width/2,remove.y+remove.height/2);
    await page.locator('#queue .queueUndo:not([hidden])').waitFor();
    assert(Math.abs(await rows.evaluate(el=>el.scrollTop)-2400)<65,'removal must not snap back to the playing row');
    await click('#queue [data-do=undoQueue]');
    await click('#queue [data-do="dequeue:s-75"]');
    await page.keyboard.press('Escape');await click('#tools [data-do=queue]');await click('#queue [data-do=undoQueue]');
    const visibleFocus=()=>page.evaluate(()=>{
      const el=document.activeElement,b=el.getBoundingClientRect(),p=document.querySelector('#queue .queueRows').getBoundingClientRect();
      return !!el.closest('#queue')&&b.top>=p.top-1&&b.bottom<=p.bottom+1;
    });
    assert(await visibleFocus(),'undo brings a removed song back into view');
    await shot('undo');
    await click('#queue [data-do=locateCurrent]');
    await page.locator('#queue [data-do="dequeue:s-2"]').focus();
    const count=await page.evaluate(async()=>{
      let n=0;const watch=new MutationObserver(records=>{for(const r of records)n+=r.removedNodes.length});
      watch.observe(document.querySelector('#queue .queueRows'),{childList:true});
      document.querySelector('#queue [data-jump=s-4]').click();
      await Promise.resolve();watch.disconnect();return n;
    });
    assert(count<=3,'advancing should not move all the unmodified queue rows');
    assert(await page.locator('#queue [data-do="dequeue:s-2"]').evaluate(b=>b===document.activeElement),'a focused action must not turn into play');
    await click('#queue [data-do="dequeue:s-3"]');
    assert(await page.evaluate(()=>{
      document.querySelector('audio').dispatchEvent(new Event('ended'));
      return document.activeElement.dataset.do==='undoQueue';
    }),'auto-advance keeps undo keyboard-accessible');
    await page.keyboard.press('Enter');assert(await visibleFocus());
    assert.equal(await page.evaluate(()=>document.activeElement.closest('.track')?.dataset.track),'s-3');
  },
  async selectionScope({page,click}){
    const list=Array.from({length:155},(_,i)=>({id:'s-group'+i,title:'山海 '+i,artist:'听风',source:'qq',duration:150,cover:'/art/tide.webp'}));
    await page.route('**/api/explore?*',r=>r.fulfill({json:{tracks:list,items:[],warnings:[],more:false}}));
    await page.fill('#query','山海专场');await page.press('#query','Enter');
    await click('[data-do="browse:select"]');
    assert.equal(await page.locator('[data-track-select]').count(),100);
    await click('[data-do="browse:all"]');
    assert.match(await page.locator('.browseSelected').innerText(),/已选 100 首/);
    await click('[data-do="browse:more"]');
    assert.equal(await page.locator('[data-track-select]').count(),155);
    assert.equal(await page.locator('[data-track-select]:checked').count(),100);
    await click('[data-do="browse:all"]');
    assert.equal(await page.locator('[data-track-select]:checked').count(),155);
  },
  async visitorStorage({page,click,go,audio}){
    await go('library');
    // Measure the visible notice on the page clock. On Windows WebKit a
    // protocol round trip can outlast the entire lifetime of the notice.
    const watchNotice=async (event,text)=>page.evaluate(({event,text})=>{
      const notice=document.querySelector('#notice');
      window.noticeTime=Promise.resolve(Infinity);
      document.addEventListener(event,()=>{
        window.noticeTime=new Promise(resolve=>{
          const start=performance.now();
          const observer=new MutationObserver(()=>{
            if(notice.hidden||!notice.textContent.includes(text)||!notice.getClientRects().length)return;
            observer.disconnect();clearTimeout(timer);resolve(performance.now()-start);
          });
          const timer=setTimeout(()=>{observer.disconnect();resolve(Infinity)},1800);
          observer.observe(notice,{attributes:true,subtree:true,childList:true});
        });
      },{once:true,capture:true});
    },{event,text});
    await page.evaluate(()=>{
      const set=Storage.prototype.setItem;
      window.blockGuestSave=true;
      Storage.prototype.setItem=function(key,value){
        if(window.blockGuestSave&&['dm.lists','dm.likes','dm.history'].includes(key))throw new DOMException('No space','QuotaExceededError');
        return set.call(this,key,value);
      };
    });
    await watchNotice('click','浏览器无法保存');
    await click('main [data-do="like:coast"]');
    assert(await page.evaluate(()=>window.noticeTime)<1800,'show a visible warning when saving a like fails');
    assert.equal(await page.locator('main [data-do="like:coast"]').getAttribute('aria-label'),'喜欢');
    await click('main [data-do="more:coast"]');await click('#playerMenu [data-do="addTo:coast"]');
    await click('dialog [data-do="create:coast"]');
    await page.fill('#newList input','沿岸');await click('#newList button[type=submit]');
    await page.locator('#newList [role=alert]').waitFor();
    assert.equal(await page.locator('#newList input').inputValue(),'沿岸');
    assert.equal(await page.locator('#rail [data-view^="p-"]').count(),0);
    await page.evaluate(()=>{window.blockGuestSave=false});
    await click('#newList button[type=submit]');await page.locator('dialog').waitFor({state:'hidden'});
    const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('dm.lists')));
    const before=await stored();
    assert.equal(before.length,1);assert.deepEqual(before[0].ids,['coast']);
    await go(before[0].id);await click('main [data-do=fillList]');await click('dialog [data-pick=morning]');
    await page.evaluate(()=>{window.blockGuestSave=true});
    await click('#addSongs [type=submit]');await page.locator('#addSongs [role=alert]').waitFor();
    assert.deepEqual(await stored(),before);
    assert.equal(await page.locator('[data-pick=morning]').getAttribute('aria-pressed'),'true');
    await page.evaluate(()=>{window.blockGuestSave=false});
    await click('#addSongs [type=submit]');await page.locator('dialog').waitFor({state:'hidden'});
    assert.deepEqual((await stored())[0].ids,['coast','morning']);
    await page.evaluate(()=>{localStorage.setItem('dm.history','["coast"]');window.blockGuestSave=true});
    await watchNotice('playing','仅在本页');
    await audio.evaluate(a=>a.dispatchEvent(new Event('playing')));
    assert(await page.evaluate(()=>window.noticeTime)<1800,'show a visible warning when saving history fails');
    await go('history');await click('[data-do=clearHistory]');await click('dialog [data-do=confirmClear]');
    await page.locator('dialog [role=alert]').waitFor();
    assert.equal(await page.evaluate(()=>localStorage.getItem('dm.history')),'["coast"]');
    await click('dialog [data-do=close]');await page.locator('dialog').waitFor({state:'hidden'});
    assert.equal(await page.locator('main .track').count(),1);
    await page.reload();await page.waitForSelector('.hero');await go(before[0].id);
    assert.equal(await page.locator('main .track').count(),2);
    assert.equal(await audio.getAttribute('src'),null);
  },
  async visitorUnlist({page,click,go}){
    await page.evaluate(()=>localStorage.setItem('dm.lists',JSON.stringify([{id:'p-walk',name:'出发',ids:['coast','morning','radio','tide']}])));
    await page.reload();await page.waitForSelector('.hero');await go('p-walk');
    await click('main [data-do=findSongs]');
    await page.locator('main [data-do="more:morning"]').press('Enter');
    await page.locator('#playerMenu [data-do="unlist:morning"]').press('Enter');
    await page.locator('#playerMenu').waitFor({state:'hidden'});
    assert.equal(await page.evaluate(()=>document.activeElement.dataset.do),'more:radio');
    await page.keyboard.press('Enter');await page.locator('#playerMenu [data-do="unlist:radio"]').press('Enter');
    await page.locator('#playerMenu').waitFor({state:'hidden'});
    assert.equal(await page.evaluate(()=>document.activeElement.dataset.do),'more:tide');
  },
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
    await page.locator('#playerMenu').waitFor({state:'visible'});
    await page.locator('#playerMenu [data-do="addTo:s-6"]').press('Enter');
    await page.keyboard.press('Escape');
    await page.locator('dialog').waitFor({state:'hidden'});
    assert(await opener.evaluate(el=>el===document.activeElement),'return keyboard focus to the song');
    await page.keyboard.press('Enter');
    await click('#playerMenu [data-do="addTo:s-6"]');
    await click('dialog [data-do="create:s-6"]');
    await page.locator('#newList input').fill('临时输入');
    await click('dialog [aria-label="返回上一步"]');await page.locator('#findList').waitFor();
    await click('dialog [aria-label="返回上一步"]');await page.locator('#playerMenu [data-do="enqueue:s-6"]').waitFor();
    await page.keyboard.press('Escape');await page.locator('#playerMenu').waitFor({state:'hidden'});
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
    await click('#playerMenu [data-do^="addTo:"]');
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
    await click('#playerMenu [data-do^="addTo:"]');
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
    await click('.mainPlay');await page.waitForFunction(()=>document.querySelector('audio').paused);
    await click('#tools [data-do=queue]');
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
    await click('#playerMenu [data-do="addTo:s-2"]');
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
    await click('main [data-do="more:s-2"]');await click('#playerMenu [data-do="addTo:s-2"]');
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
    await click('#playerMenu [data-do="enqueue:s-5"]');
    await click('#controls [data-do=next]');
    const id=await audio.evaluate(a=>new URL(a.src).pathname.split('/').at(-1));
    assert.equal(id,'s-5','the requested next song takes precedence over shuffle');
  },
  async queueTools({page,click,go,audio,shot}){
    await go('p-0');await click('main [data-play=s-45]');
    await page.waitForFunction(()=>document.querySelector('audio').currentTime>.05);
    await click('.mainPlay');await page.waitForFunction(()=>document.querySelector('audio').paused);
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
        const response=await page.goto(url,{waitUntil:'commit'});
        assert(response?.ok());
        // Verify the actual document and ready UI. WebKit occasionally loses
        // the navigation event even after painting a fully interactive home.
        await page.waitForFunction(()=>document.readyState!=='loading');
        await page.waitForSelector(guest?'.hero':'#browseHome');
        const audio=page.locator('audio');
        assert.equal(await audio.evaluate(a=>{a.volume=1;return a.volume}),0);
        await test({page,width,height,click,go,audio,shot});
        assert.deepEqual(errors,[]);console.log(engine,width,name,'passed');
      }catch(e){
        failures.push([name,width]);console.error(engine,width,name,e.stack?.slice(0,600)||e.message,errors);await shot(name+'-failed').catch(()=>{});
      }finally{await page.close()}
    }
  }
  assert.deepEqual(failures,[]);
}finally{
  await browser.close();
  for(const s of servers){s.closeAllConnections();s.close()}
  await rm(root,{recursive:true,force:true});
}
