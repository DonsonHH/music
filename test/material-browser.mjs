import './quiet.cjs';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,rm,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {createRequire} from 'node:module';
import {buildServer} from '../server.mjs';

// No real credentials, music provider or user profile is used.
const engine=process.env.ENGINE||'chromium',pw=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const browser=await pw[engine].launch({headless:true,...(engine==='chromium'&&process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{})});
const folder=await mkdtemp(join(tmpdir(),'music-material-')),password=randomUUID();
const site=buildServer({folder,username:'listener',password,upstream:'http://127.0.0.1:1/music',ownerUpstream:'http://127.0.0.1:2/music',ownerSocket:''});
site.listen(0,'127.0.0.1');await once(site,'listening');
const origin='http://127.0.0.1:'+site.address().port;
const output=process.env.UI_SHOTS;
if(output)await mkdir(output,{recursive:true});
const findings=[];
const run=key=>!process.env.CASES||process.env.CASES.split(',').includes(key);
async function check(width,mode){
  const height=width===844?390:width>900?900:844;
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:width<=760,reducedMotion:mode==='layout'?'reduce':'no-preference',colorScheme:'dark'});
  const page=await ctx.newPage(),issues=[],audio=[],outsiders=[],optics=[];
  page.on('request',r=>{if(r.url().endsWith('/optics.js'))optics.push(r.url())});
  const shot=async name=>{if(output)await page.screenshot({path:join(output,engine+'-'+width+'-'+name+'.png')})};
  page.setDefaultTimeout(engine==='webkit'?40000:12000);
  page.on('pageerror',e=>issues.push(e.message));
  page.on('request',r=>{if(r.url().includes('/api/audio/'))audio.push('media')});
  await page.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.origin===origin||u.protocol==='blob:'||u.protocol==='data:')return r.continue();
    outsiders.push(u.hostname);return r.abort();
  });
  const click=async selector=>page.locator(selector).first().click();
  const expect=(v,msg)=>{if(!v)findings.push({engine,width,mode,msg})};
  const heights=async(selectors,goal)=>{
    const boxes=await page.evaluate(s=>[...document.querySelectorAll(s)].filter(el=>el.offsetWidth&&el.offsetHeight).map(el=>[el.id||el.className,el.offsetHeight]),selectors);
    expect(boxes.length&&boxes.every(([,h])=>h===goal),selectors+' should be '+goal+'px '+JSON.stringify(boxes));
  };
  const fits=async label=>{
    const extra=await page.evaluate(()=>[document.documentElement,document.querySelector('#rightPane'),document.querySelector('header'),document.querySelector('main'),document.querySelector('#player'),...document.querySelectorAll('dialog[open],.prefTabs,.browseTabs')].map(el=>[el.id||el.tagName,el.scrollWidth-el.clientWidth]).filter(x=>x[1]>2));
    expect(!extra.length,label+' overflow '+JSON.stringify(extra));
  };
  try{
    await page.goto(origin,{waitUntil:'commit'});
    await page.locator('main .hero').waitFor();
    await page.evaluate(()=>document.fonts.ready);
    if(mode==='layout'){
      await shot('home');
      await heights('header #search,header .ic,header .profile',48);
      await heights('main .heroActs button',48);
      await heights('#controls button',40);
      await fits('home');
      await click('#account [data-do=preferences]');
      await page.locator('.prefTabs').waitFor();
      await shot('settings');
      await heights('.prefTabs',48);
      await heights('main .glassChoice,main .prefLevel',48);
      await fits('settings');
      await click('#account .profile');
      await page.locator('dialog[open]').waitFor();
      await shot('login');
      await heights('#login input,#login button[type=submit]',48);
      await fits('login');
      await page.keyboard.press('Escape');
      assert.equal(optics.length,0,'reduced motion does not start the glass runtime');
    }
    if(mode==='controls'){
      const act=async selector=>page.locator(selector).first().press('Enter');
      await act('#account [data-do=preferences]');
      await page.locator('.prefTabs').waitFor();
      const active=page.locator('.prefTabs [aria-pressed=true]');
      expect(await page.locator('.prefTabs button').evaluateAll(rows=>rows.filter(b=>b.tabIndex===0).length)===1,'one tab stop in settings');
      await active.focus();await page.keyboard.press('ArrowRight');
      expect((await active.getAttribute('data-do'))==='tab:appearance','arrow keys commit the focused segment');
      if(!await page.locator('.switchGlass input[data-pref=colorMarks]').count())await act('[data-do="tab:appearance"]');
      const input=page.locator('.switchGlass input[data-pref=colorMarks]');
      await input.scrollIntoViewIfNeeded();
      const b=await input.boundingBox(),x=b.x+10,y=b.y+b.height/2;
      const drag=async (tx,ty)=>{
        await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(tx,ty,{steps:8});await page.mouse.up();
      };
      await drag(x+6,y);expect(!await input.isChecked(),'dragging the switch back does not toggle it');
      await drag(b.x+b.width+19,y);expect(await input.isChecked(),'release beyond the switch commits the crossed midpoint');
      await input.focus();await page.keyboard.press('Space');
      expect(!await input.isChecked(),'keyboard activation changes the switch once');
      await click('#account .profile');const field=page.locator('#login [name=username]');
      await field.fill('demo');
      const clear=page.locator('#login [aria-label="清空邮箱或用户名"]');
      expect(await clear.isVisible(),'form inputs get an accessible clear control');
      if(await clear.isVisible()){
        await clear.click();expect(await field.evaluate(el=>!el.value&&el===document.activeElement),'clear restores focus');
      }
      await page.keyboard.press('Escape');
      await page.locator('dialog').waitFor({state:'hidden'});
      await act('#account [data-do=preferences]');await act('[data-do="tab:playback"]');
      const selector=page.locator('[data-pref=priority]');
      await selector.scrollIntoViewIfNeeded();await selector.click();
      expect(await page.getByRole('option',{name:'QQ 音乐',exact:true}).isVisible(),'select opens');
      await page.keyboard.press('Escape');
      expect(await selector.evaluate(el=>el===document.activeElement),'dismiss restores focus');
      expect(!!await page.locator('#controls').evaluate(el=>el.getAttribute('role')==='toolbar'&&[...el.querySelectorAll('button')].filter(b=>b.tabIndex===0&&b.offsetWidth).length===1),'transport is one keyboard unit');
      expect(!await page.locator('#controls .mainPlay').evaluate(el=>el.disabled),'fallback stays usable');
    }
    if(mode==='engine'){
      await page.locator('#account [data-do=preferences]').hover();
      await page.locator('#account[data-glass-mounted] canvas').waitFor({state:'attached',timeout:45000});
      const state=await page.evaluate(()=>{
        const script=document.querySelector('script[src$="/optics.js"]');
        const canvas=document.querySelector('#account [data-glass-host] canvas');
        return {integrity:script?.integrity,host:canvas?.closest('[data-glass-host]')?.hasAttribute('data-glass-ready'),
          inert:canvas&&getComputedStyle(canvas).pointerEvents==='none',
          count:document.querySelectorAll('[data-glass-mounted]').length};
      });
      assert(state.host&&state.inert&&state.count>0&&state.count<=12);
      assert.match(state.integrity,/^sha256-[A-Za-z0-9+/]{43}=$/);assert.equal(new Set(optics).size,1);
      assert.equal(await page.locator('script[src$="/optics.js"]').count(),1);
      console.log('original surface',state);await shot('engine-home');
      await click('#account [data-do=preferences]');await page.locator('.prefTabs').waitFor();
      await page.locator('[data-pref=priority]').hover();
      await page.locator('[data-pref=priority][data-glass-mounted] canvas').waitFor({state:'attached'});
      await shot('engine-settings');
      await page.emulateMedia({reducedMotion:'reduce'});
      await page.locator('[data-glass-mounted]').first().waitFor({state:'detached'});
      await click('[data-pref=priority]');await page.getByRole('option',{name:'QQ 音乐',exact:true}).click();
      assert.equal(await page.locator('[data-pref=priority]').getAttribute('value'),'qq');
    }
    expect(!issues.length,'page errors '+issues.join(','));
    expect(!audio.length&&!outsiders.length,'unexpected request');
    console.log(engine,mode,width,'checked',findings.length);
  }catch(e){console.error('failed state',mode,width,issues);await shot(mode+'-failed').catch(()=>{});throw e}
  finally{await ctx.close()}
}
try{
  for(const mode of ['layout','controls','engine'])if(run(mode)){
    for(const width of (process.env.CHECK_WIDTHS||'1440,679,390,320').split(',').map(Number))await check(width,mode);
  }
  if(output)await writeFile(join(output,engine+'-issues.json'),JSON.stringify(findings,null,2));
  assert.deepEqual(findings,[]);
}finally{await browser.close();site.closeAllConnections();await new Promise(ok=>site.close(ok));await rm(folder,{recursive:true,force:true})}
