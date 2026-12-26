import './quiet.cjs';
// Real input + visible geometry, with temporary accounts and no remote provider.
import {createRequire} from 'node:module';
import {randomUUID} from 'node:crypto';
import {mkdtemp,rm,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {once} from 'node:events';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {buildServer} from '../server.mjs';
const engine=process.env.ENGINE||'chromium',sprites=process.env.UI_SHOTS;
const browser=await createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE||'playwright')[engine].launch({
  headless:true,...(engine==='chromium'&&process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{})
});
const folder=await mkdtemp(join(tmpdir(),'dm-float-')),password=randomUUID();
const app=buildServer({folder,password,username:'demo',upstream:'http://127.0.0.1:1/music',ownerSocket:'',ownerUpstream:'http://127.0.0.1:2/music'});
app.listen(0,'127.0.0.1');await once(app,'listening');
const base='http://127.0.0.1:'+app.address().port;
if(sprites)await mkdir(sprites,{recursive:true});
async function check(width){
  const height=width===320?645:width===679?865:width<=760?844:900;
  const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'no-preference',colorScheme:'dark',hasTouch:width<=760});
  const page=await ctx.newPage(),errors=[];
  page.setDefaultTimeout(engine==='webkit'?45000:13000);
  page.on('pageerror',e=>errors.push(e.message));
  const click=s=>page.locator(s).first().click(),wait=fn=>page.waitForFunction(fn);
  const shot=async name=>{if(sprites)await page.screenshot({path:join(sprites,engine+'-'+width+'-'+name+'.png')})};
  try{
    await page.goto(base,{waitUntil:'domcontentloaded',timeout:60000});
    await page.waitForSelector('main .hero');
    const geometry=()=>page.evaluate(()=>{
      const bounds=selector=>{
        const el=document.querySelector(selector),r=el.getBoundingClientRect();
        return {x:r.x,y:r.y,w:r.width,h:r.height,end:r.right,radius:parseInt(getComputedStyle(el).borderRadius)};
      };
      return {rail:bounds('#rail'),top:bounds('header'),player:bounds('#player'),body:document.body.scrollWidth};
    });
    const initial=await geometry();
    assert(initial.top.y>0&&initial.top.x>0&&initial.top.end<width&&initial.top.radius>=16,'floating header');
    assert(initial.body<=width&&initial.player.end<=width,'no horizontal overflow');
    if(width>970){
      assert.equal(initial.rail.x,12);assert.equal(initial.top.y,12);assert.equal(initial.rail.radius,24);
      assert.equal(initial.top.radius,initial.top.h/2,'the header and the 48px controls have concentric ends');
      assert.equal(initial.rail.h,height-24);
      assert.equal(initial.rail.w,width<1080?72:256);assert(initial.player.x>initial.rail.end);
      assert(Math.abs(initial.top.x-initial.player.x)<2);
      await click('#rail [data-do=foldRail]');
      await page.waitForFunction(w=>Math.abs(document.querySelector('#rail').getBoundingClientRect().width-w)<.5,width>=1080?72:256);
      const changed=await geometry();
      assert(changed.player.x>changed.rail.end);
      assert(Math.abs(changed.player.x-changed.top.x)<2);
      await shot('rail');
      await page.reload({waitUntil:'domcontentloaded'});
      await page.waitForFunction(w=>Math.abs(document.querySelector('#rail').getBoundingClientRect().width-w)<.5,width>=1080?72:256);
      await click('#rail [data-do=foldRail]');
      await page.waitForFunction(w=>Math.abs(document.querySelector('#rail').getBoundingClientRect().width-w)<.5,width>=1080?256:72);
    }else{
      await click('#arrows [data-do=menu]');await page.waitForSelector('#shade');
      await wait(()=>Math.abs(document.querySelector('#rail').getBoundingClientRect().left-12)<.5);
      await shot('drawer');
      const rect=await page.locator('#rail').boundingBox();
      await page.mouse.move(rect.x+rect.width-24,rect.y+53);
      await page.mouse.down();await page.mouse.move(rect.x+35,rect.y+55,{steps:6});await page.mouse.up();
      await page.waitForSelector('#shade',{state:'hidden'});
      assert(!await page.locator('#rightPane').evaluate(el=>el.inert));
    }
    console.log(engine,width,'islands, dock alignment and rail navigation passed');
    await page.locator('#query').fill('曲目');
    await click('#clearSearch');assert.equal(await page.locator('#query').inputValue(),'');
    assert(await page.locator('#query').evaluate(el=>el===document.activeElement));
    await page.keyboard.press('Escape');
    if(width<=970)await click('#arrows [data-do=menu]');
    const theme=page.locator('.quickTheme');
    await theme.click();
    assert(await theme.evaluate(el=>{
      const panel=document.getElementById(el.getAttribute('aria-controls'));
      return el.getAttribute('aria-expanded')==='true'&&panel?.getAttribute('role')==='listbox'&&!!panel.getClientRects().length;
    }),'theme click opens its own visible listbox');
    await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');
    assert(await page.locator('body').evaluate(el=>el.classList.contains('light')));
    if(width<=970)await page.keyboard.press('Escape');
    await click('#account [data-do=preferences]');
    const source=page.locator('[data-pref=priority]');
    assert.equal(await source.getAttribute('role'),'combobox');
    await source.click();
    await page.keyboard.press('End');await page.keyboard.press('Escape');
    assert.equal(await source.getAttribute('value'),'auto');
    assert(await source.evaluate(el=>el===document.activeElement),'Esc returns to choice, without committing');
    await source.click();
    await page.getByRole('option',{name:'QQ 音乐',exact:true}).click();
    assert.equal(await source.getAttribute('value'),'qq');
    await page.locator('#sleepSelect').evaluate(b=>{
      const pane=document.querySelector('#rightPane');
      pane.scrollTop+=9;b.click();
    });
    await page.getByRole('option',{name:'本曲结束',exact:true}).click();
    const timer=page.locator('#sleepSelect');
    assert.equal(await timer.getAttribute('value'),'end');
    await timer.focus();
    await page.keyboard.press('Enter');await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');
    assert.equal(await timer.getAttribute('value'),'running');
    assert(await timer.evaluate(el=>el===document.activeElement),'timer keeps focus after keyboard selection');
    await page.keyboard.press('ArrowRight');
    assert(await page.locator('audio').evaluate(el=>el.paused),'changing the timer must not start playback');
    await page.keyboard.press('Enter');await page.keyboard.press('Home');await page.keyboard.press('Enter');
    assert.equal(await timer.getAttribute('value'),'off');
    assert.equal(await page.locator('#sleepLabel').innerText(),'睡眠定时');
    if(width===390){
      await page.setViewportSize({width,height:675});
      const jump=page.locator('[data-pref=quality]');
      const shifted=await jump.evaluate(button=>{
        const pane=document.querySelector('#rightPane');
        pane.scrollTop=11;button.click();return pane.scrollTop;
      });
      assert(shifted>0,'scrollable settings fixture');
      await page.waitForTimeout(420);
      assert(await page.locator('#qualityMenu').isVisible(),'a queued scroll must not immediately dismiss the new menu');
      await page.locator('#rightPane').evaluate(el=>el.scrollTop=0);
      await page.waitForSelector('#qualityMenu',{state:'hidden'});
      await page.setViewportSize({width,height});
    }
    await click('[data-do="tab:appearance"]');
    assert.equal(await page.locator('[data-pref=theme]').getAttribute('value'),'light');
    assert.equal(await page.locator('select:visible').count(),0);
    await click('[data-pref=theme]');await shot('choices');
    await page.getByRole('option',{name:'深色',exact:true}).click();
    assert(!await page.locator('body').evaluate(el=>el.classList.contains('light')));
    await page.waitForSelector('[role=listbox]',{state:'hidden'});
    console.log(engine,width,'clear, quick theme and custom dropdowns passed');
    if(width===1440){
      await click('#nav [data-view=home]');
      await page.waitForSelector('main .hero');
      await page.keyboard.press('/');await page.keyboard.type('abc');await page.keyboard.press('Escape');
      await page.locator('.profile').focus();
      const enter=await page.evaluate(()=>new Promise(resolve=>{
        const button=document.querySelector('.profile');
        button.addEventListener('click',()=>requestAnimationFrame(()=>resolve(document.querySelector('dialog').getAnimations().length)),{once:true});
        button.click();
      }));
      assert(enter>0,'typing must not permanently disable the next panel animation');
      await page.keyboard.press('Escape');await page.waitForSelector('dialog',{state:'hidden'});
      await page.locator('#query').fill('');
      await page.locator('main [data-do^="like:"]').first().click();
      await page.waitForSelector('button.liked');
      await wait(()=>document.querySelector('main .liked svg')?.getAnimations().length===0);
      assert(await page.locator('.liked svg').first().evaluate(el=>{
        const m=new DOMMatrix(getComputedStyle(el).transform==='none'?undefined:getComputedStyle(el).transform);
        return Math.abs(m.a-1)<.005;
      }),'a liked heart settles at normal size');
    }
    const auth=await page.request.post(base+'/api/login',{headers:{origin:base,'x-donson':'1'},data:{username:'demo',password}});
    assert(auth.ok());
    const items=['\uf442','守候 \ue000','🎼 夜航'].map((title,i)=>({source:'qq',id:'c'+i,type:'playlist',title,count:8+i,cover:'/art/evening.webp'}));
    await page.route('**/api/explore?*',route=>route.fulfill({json:{
      connected:true,items:new URL(route.request().url()).searchParams.get('op')==='mine'?items:[],tracks:[],warnings:[]
    }}));
    await page.goto(base,{waitUntil:'domcontentloaded',timeout:60000});
    await page.waitForSelector('#browseHome .browseCompact .card');
    const captions=page.locator('.browseCompact .card strong');
    assert.deepEqual(await captions.allTextContents(),['未命名歌单','守候','🎼 夜航']);
    await click('.browseCompact .card');
    await page.waitForSelector('.browseTitle h1');
    assert.equal(await page.locator('.browseTitle h1').textContent(),'未命名歌单');
    await page.locator('#query').fill('查找这首歌');
    await page.waitForSelector('#browsePicker');
    await page.locator('#browsePicker').evaluate(el=>Promise.allSettled(el.getAnimations().map(a=>a.finished)));
    await shot('query');
    assert(await page.locator('header').evaluate(el=>el.scrollWidth<=el.clientWidth),'signed-in header contains its search picker');
    await page.keyboard.press('Escape');
    await click('#account [data-do=preferences]');
    await page.waitForSelector('.prefTabs [data-do="tab:profile"]');
    await page.waitForSelector('#browsePicker',{state:'detached'});
    await shot('account-tabs');
    assert(await page.locator('.prefTabs').evaluate(tabs=>{
      const box=tabs.getBoundingClientRect(),buttons=[...tabs.querySelectorAll('button')];
      return buttons.length===4&&buttons.every(button=>{
        const r=button.getBoundingClientRect();return r.left>=box.left&&r.right<=box.right&&r.width>=40;
      });
    }),'all signed-in settings tabs fit their glass track');
    const profile=page.locator('.prefTabs [data-do="tab:profile"]');
    await profile.press('Enter');
    assert(await profile.evaluate(el=>el===document.activeElement&&el.getAttribute('aria-checked')==='true'),
      'keyboard activation keeps focus on the new tab');
    await page.keyboard.press('ArrowLeft');
    assert(await page.locator('.prefTabs [data-do="tab:accounts"]').evaluate(el=>el===document.activeElement),
      'arrow keys move between settings instead of changing tracks');
    assert.deepEqual(errors,[]);
    console.log(engine,width,'keyboard and heart passed');
  }catch(err){await shot('failure');throw err}
  finally{await ctx.close()}
}
try{
  for(const width of (process.env.WIDTHS||'1440,1024,760,679,390,320').split(',').map(Number))await check(width);
}finally{
  await browser.close();app.closeAllConnections();app.close();
  await rm(folder,{recursive:true,force:true});
}
