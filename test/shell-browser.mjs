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
    if(width===1440){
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
