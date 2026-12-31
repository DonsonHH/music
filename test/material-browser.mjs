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
  await page.addInitScript(()=>{
    localStorage.setItem('dm.visitor.preferences','{"preload":false}');
    window.turns=0;window.policyViolations=[];
    document.addEventListener('securitypolicyviolation',event=>window.policyViolations.push(event.violatedDirective));
    new MutationObserver(records=>{
      if(records.some(m=>m.attributeName==='data-sweep'&&m.target.hasAttribute('data-sweep')))window.turns++;
    }).observe(document,{subtree:true,attributes:true,attributeFilter:['data-sweep']});
  });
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
      const fitsQuery=async()=>expect(await page.locator('#query').evaluate(field=>{
        const ctx=document.createElement('canvas').getContext('2d'),style=getComputedStyle(field);
        ctx.font=style.fontSize+' '+style.fontFamily;
        return ctx.measureText(field.placeholder).width<=field.clientWidth+1;
      }),'the search hint must fit in the editable area');
      await fitsQuery();
      await heights('main .heroActs button',48);
      await heights('#controls button',40);
      const seekRoom=await page.evaluate(()=>{
        const area=document.querySelector('#seek').getBoundingClientRect();
        const overlap=[...document.querySelectorAll('#now button,#controls button,#tools button')].filter(b=>{
          const r=b.getBoundingClientRect();
          return r.width&&r.right>area.left&&r.left<area.right&&Math.min(r.bottom,area.bottom)-Math.max(r.top,area.top)>.5;
        }).map(b=>b.dataset.do);
        return {height:area.height,visible:area.bottom<=innerHeight,overlap};
      });
      expect(seekRoom.height>=24&&seekRoom.visible&&!seekRoom.overlap.length,'seek target stays clear of transport '+JSON.stringify(seekRoom));
      expect(await page.locator('.dots button').evaluateAll(items=>items.every(el=>el.offsetWidth>=24&&el.offsetHeight>=24)),
        'carousel positions have individual hit areas');
      if(width<=759){
        const size=await page.evaluate(()=>{
          const rect=s=>document.querySelector(s).getBoundingClientRect();
          const q=rect('#tools .qualityBadge'),queue=rect('#tools [data-do=queue]');
          return {gap:queue.left-q.right,title:rect('#now .open strong').width};
        });
        expect(size.gap>=7.9&&size.title>=42,'the mobile dock keeps the title and separates buttons '+JSON.stringify(size));
      }
      await fits('home');
      await click('#account [data-do=preferences]');
      await page.locator('.prefTabs').waitFor();
      await shot('settings');
      await fitsQuery();
      await heights('.prefTabs',48);
      await heights('main .glassChoice,main .prefLevel',48);
      expect(await page.locator('[data-do=resetPrefs]').evaluate(el=>el.offsetHeight>=32),'reset is a compact control');
      await fits('settings');
      await click('#account .profile');
      await page.locator('dialog[open]').waitFor();
      await shot('login');
      await heights('#login input,#login .primary',48);
      await fits('login');
      await page.keyboard.press('Escape');
      assert.equal(optics.length,0,'reduced motion does not start the glass runtime');
    }
    if(mode==='controls'){
      const act=async selector=>page.locator(selector).first().press('Enter');
      await act('#account [data-do=preferences]');
      await page.locator('.prefTabs').waitFor();
      const active=page.getByRole('radiogroup',{name:'设置分类'}).getByRole('radio',{checked:true});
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
      await act('#tools [data-do=queue]');await act('#queue [data-do=findQueue]');
      await page.locator('#queueFind').waitFor();
      await page.setViewportSize({width:height,height:width});
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
      await page.keyboard.press('Escape');
      const modes=page.locator('#queue .queueModes');
      await modes.waitFor();
      expect(await modes.evaluate(el=>[...el.querySelectorAll('button:enabled')].filter(b=>b.offsetWidth&&b.tabIndex===0).length===1),
        'leaving queue search after a rotation restores exactly one reachable mode');
      await page.keyboard.press('Shift+Tab');
      expect(await modes.evaluate(el=>el.contains(document.activeElement)),'backwards Tab reaches queue modes after dismissing search');
    }
    if(mode==='motion'){
      const settle=()=>page.waitForFunction(()=>!document.querySelector('main').getAnimations().some(a=>a.playState==='running'));
      // Simulate a blocked optical download. Every interaction must also
      // work, with the same spring direction, before the engine is ready.
      await page.route('**/optics.js',r=>r.abort());
      const target=page.locator('#account [data-do=preferences]');
      const group=page.locator('#account'),base=await group.boundingBox();
      const fine=await page.evaluate(()=>matchMedia('(hover:hover) and (pointer:fine)').matches);
      await target.hover();
      if(fine)await page.waitForFunction(w=>document.querySelector('#account').getBoundingClientRect().width>w+.2,base.width);
      await page.waitForTimeout(220);
      const hovered=await group.boundingBox();
      expect(fine?hovered.width>base.width+.2:Math.abs(hovered.width-base.width)<.1,'hover only on a fine pointer');
      await page.mouse.down();
      await page.waitForFunction(w=>document.querySelector('#account').getBoundingClientRect().width>w+.2,hovered.width);
      await page.waitForTimeout(190);
      const held=await group.boundingBox();
      expect(held.width>hovered.width&&held.height>hovered.height,'press swells the toolbar '+JSON.stringify({base,hovered,held}));
      await page.mouse.move(Math.min(width-3,base.x+base.width-4),base.y+base.height/2,{steps:6});
      const pulled=await group.boundingBox();
      expect(pulled.x>held.x+1&&pulled.x<held.x+15,'pull follows with a capped displacement '+JSON.stringify({held,pulled}));
      await page.mouse.up();await page.mouse.move(0,0);
      await target.click();await page.locator('.prefTabs').waitFor();await settle();
      const choices=page.locator('.prefTabs button'),right=await choices.last().boundingBox();
      const other=await choices.first().boundingBox();
      await page.mouse.move(right.x+right.width/2,right.y+right.height/2);await page.mouse.down();
      await page.mouse.move(other.x+other.width/2,other.y+other.height/2,{steps:8});
      expect(await page.locator('.prefTabs .tabLens').count()===1,'preview starts on an unselected segment');
      await page.mouse.up();
      expect(await choices.first().getAttribute('aria-checked')==='true','release on the current tab keeps it');
      const box=page.locator('[data-pref=priority]');
      await box.click();const panel=page.locator('.glassOptions:not([inert])');
      await panel.waitFor();
      expect(['above','below'].includes(await panel.getAttribute('data-side')),'picker attaches towards the available space');
      await shot('open-choices');await page.keyboard.press('Escape');
      await panel.waitFor({state:'hidden'});
      await click('#account .profile');await page.locator('dialog').waitFor();
      const login=page.locator('#login [name=username]');
      await login.fill('listener');await page.locator('#login [type=password]').fill(password);
      await click('#login .primary');await page.locator('dialog').waitFor({state:'hidden'});
      await page.locator('#account [aria-label=账号菜单]').waitFor();
      expect(!await page.locator('#login [type=password]').evaluateAll(es=>es.some(el=>el.value)),'no value kept on the signed in page');
      const searches=[];
      await page.route('**/api/explore?*',r=>{
        const params=new URL(r.request().url()).searchParams;
        if(params.get('op')==='search')searches.push(params.get('type'));
        return r.fulfill({json:{items:[],tracks:[],warnings:[]}});
      });
      const query=page.locator('#query'),picker=page.locator('#browsePicker');
      await query.focus();await query.press('Tab');
      const selected=()=>picker.evaluate(el=>el.querySelector('[aria-checked=true]')===document.activeElement?
        document.activeElement.dataset.browseKind:'outside');
      assert.equal(await selected(),'song');
      await page.keyboard.press('ArrowRight');
      assert.equal(await selected(),'playlist','choosing a kind keeps focus in the search group');
      await page.keyboard.press('ArrowRight');assert.equal(await selected(),'album');
      await page.keyboard.press('Enter');assert(await query.evaluate(el=>el===document.activeElement));
      await query.fill('album sample');await query.press('Tab');
      if(await page.locator('#clearSearch').evaluate(el=>el===document.activeElement))await page.keyboard.press('Tab');
      assert.equal(await selected(),'album');
      await page.keyboard.press('ArrowLeft');assert.equal(await selected(),'playlist');
      assert.deepEqual(searches,[],'an arrow-key preview cannot submit a query');
      await page.keyboard.press('Space');
      await page.locator('.browseTabs [aria-checked=true]').waitFor();
      assert.deepEqual(searches,['playlist']);
    }
    if(mode==='engine'){
      await page.locator('#account [data-do=preferences]').hover();
      await page.waitForFunction(()=>window.dmGlass&&window.dmGlass.status!=='waiting'||
        !window.OffscreenCanvas||!window.WebGL2RenderingContext,null,{timeout:19000});
      const ready=await page.evaluate(()=>window.dmGlass?.status==='ready');
      if(!ready){
        assert.equal(await page.locator('[data-glass-mounted]').count(),0);
        await click('#account [data-do=preferences]');await click('[data-pref=priority]');
        await page.getByRole('option',{name:'QQ 音乐',exact:true}).click();
        assert.equal(await page.locator('[data-pref=priority]').getAttribute('value'),'qq');
        console.log(engine,width,'native control fallback checked');
      }else{
      await page.locator('#account[data-glass-mounted] canvas').waitFor({state:'attached'});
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
      await click('#account .profile');await page.locator('dialog').waitFor();
      await page.locator('#login [name=username]').fill('listener');
      await page.locator('#login [name=password]').fill(password);
      await click('#login .primary');
      await page.locator('#account [aria-label=账号菜单]').waitFor();
      await page.waitForFunction(()=>!document.documentElement.hasAttribute('data-sweep'));
      assert(!await page.locator('dialog[open],#login input:valid').count(),'credential form is closed and empty');
      console.log(engine,width,'sign-in turn observed',await page.evaluate(()=>turns>0));
      await page.emulateMedia({reducedMotion:'reduce'});
      await page.locator('[data-glass-mounted]').first().waitFor({state:'detached'});
      await click('#account [data-do=preferences]');
      await click('[data-pref=priority]');await page.getByRole('option',{name:'QQ 音乐',exact:true}).click();
      assert.equal(await page.locator('[data-pref=priority]').getAttribute('value'),'qq');
      }
    }
    assert.deepEqual(await page.evaluate(()=>window.policyViolations),[]);
    expect(!issues.length,'page errors '+issues.join(','));
    expect(!audio.length&&!outsiders.length,'unexpected request');
    console.log(engine,mode,width,'checked',findings.length);
  }catch(e){console.error('failed state',mode,width,issues);await shot(mode+'-failed').catch(()=>{});throw e}
  finally{await ctx.close()}
}
try{
  for(const mode of ['layout','controls','motion','engine'])if(run(mode)){
    const widths=process.env.CHECK_WIDTHS||(['layout','controls'].includes(mode)?'1440,679,390,320':'1440,390');
    for(const width of widths.split(',').map(Number))await check(width,mode);
  }
  if(output)await writeFile(join(output,engine+'-issues.json'),JSON.stringify(findings,null,2));
  assert.deepEqual(findings,[]);
}finally{await browser.close();site.closeAllConnections();await new Promise(ok=>site.close(ok));await rm(folder,{recursive:true,force:true})}
