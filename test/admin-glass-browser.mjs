import './quiet.cjs';
import {strict as assert} from 'node:assert';
import {randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {openDesk} from '../desktop/launch.mjs';

// A new loopback desk and simulated controller for every viewport. No SSH,
// local pairing files, website credentials or external requests are used.
const pw=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const engine=process.env.ENGINE||'chromium';
const browser=await pw[engine].launch({headless:true,...(engine==='chromium'&&process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{})});
const out=process.env.UI_SHOTS;if(out)await mkdir(out,{recursive:true});
async function audit(width){
  const phone=width<=500,height=phone?780:900;
  const calls=[],errors=[],foreign=[];
  const started=Promise.withResolvers(),release=Promise.withResolvers();
  const refreshing=Promise.withResolvers(),resume=Promise.withResolvers();
  const writing=Promise.withResolvers(),deny=Promise.withResolvers();
  const policy={registrationOpen:false,downloadsEnabled:true,emailVerification:false};
  const users=['云岸','青苔','晚风很长，老街尽头的树和树下的人都在等风回来'].map((name,i)=>({
    id:'fixture-'+i,name,email:(i===2?'long-address-used-for-a-synthetic-account':'music'+i)+'@example.org',
    role:i===0?'owner':'member',disabled:i===2,sessions:i,lastLoginAt:i?1736726400000:0}));
  const diagnostics=Array.from({length:18},(_,i)=>({ref:String(i).padStart(12,'0'),kind:i?'unconfirmed':'recovered',op:i?'playback':'download',
    source:'qq',time:1736726400000+i*1000,stage:'resolver',ms:i+155}));
  diagnostics.push({ref:'000000000023',kind:'timeout',op:'quality',source:'qq',stage:'resolver',time:1736726400000,ms:900});
  const desk=await openDesk(async data=>{
    calls.push(data.action);
    if(data.action==='create'){
      writing.resolve();await deny.promise;
      return {error:'模拟账号已存在'};
    }
    if(data.action==='overview'&&calls.length===4){refreshing.resolve();await resume.promise}
    if(data.action==='disable'){
      started.resolve();await release.promise;
      users.find(u=>u.id===data.id).disabled=data.disabled;
    }
    return {ok:true,policy,users,diagnostics:data.diagnostics?diagnostics:undefined};
  });
  const page=await browser.newPage({viewport:{width,height},colorScheme:'dark',hasTouch:phone,reducedMotion:'no-preference'});
  page.setDefaultTimeout(engine==='webkit'?36000:8000);
  page.on('pageerror',e=>errors.push(e.name));
  await page.route('**/*',r=>{
    if(new URL(r.request().url()).origin===desk.origin)return r.continue();
    foreign.push(r.request().resourceType());return r.abort();
  });
  const by=id=>page.locator('#'+id),click=async control=>phone?control.tap():control.click();
  const shot=async name=>{
    if(!out)return;
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    await page.screenshot({path:join(out,engine+'-'+width+'-'+name+'.png')});
  };
  const heightOf=control=>control.evaluate(el=>el.offsetHeight);
  const gap=controls=>controls.evaluateAll(els=>els[1].getBoundingClientRect().left-els[0].getBoundingClientRect().right);
  const fits=async()=>assert.deepEqual(await page.evaluate(()=>[
    ...document.querySelectorAll('html,main,.switches,.right,.actions,.table,dialog[open]')
  ].flatMap(el=>{
    const overflow=el.scrollWidth-(el===document.documentElement?innerWidth:el.clientWidth);
    if(overflow<=(el===document.documentElement?1:2))return [];
    const right=el.getBoundingClientRect().right;
    return [[el.tagName,el.className,overflow,[...el.querySelectorAll('*')].filter(n=>n.getBoundingClientRect().right>right+2).map(n=>n.tagName).slice(0,10)]];
  })),[],'no horizontal page, table or toolbar overflow');
  try{
    const response=await page.goto(desk.url,{waitUntil:'commit'});
    assert(response.ok());assert.equal(response.headers()['cache-control'],'private, no-store');
    assert(response.headers()['content-security-policy'].includes("script-src 'sha256-"));
    assert(!/script-src [^;]*(?:'unsafe-|'self'|https?:)/.test(response.headers()['content-security-policy']));
    assert(response.headers()['content-security-policy'].includes("worker-src 'self'"));
    const worker=new URL('optics.js',page.url()).href;
    assert.equal((await fetch(worker)).status,403,'the rendering worker shares the local session boundary');
    const asset=await page.request.get(worker);
    assert.equal(asset.status(),200);assert.equal(asset.headers()['cache-control'],'private, no-store');
    assert.equal((await page.request.get(worker+'?stale')).status(),403);
    await page.waitForFunction(()=>typeof window.dmGlass?.show==='function');
    await by('rows').locator('tr').nth(2).waitFor();await page.evaluate(()=>document.fonts.ready);
    await shot('dark');
    const measured=await Promise.all(['refresh','close','search','add','open','allow'].map(id=>heightOf(by(id))));
    console.log(engine,width,'row sizes',measured);
    assert.deepEqual(measured,[40,40,48,48,28,28]);
    assert(await gap(page.locator('.usersHead .right').first().locator(':scope > *'))>=7.5);
    await fits();
    const tip=page.getByRole('tooltip');
    if(engine==='chromium'&&phone){
      const cdp=await page.context().newCDPSession(page),rect=await by('close').boundingBox();
      try{
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:rect.x+20,y:rect.y+20,id:1}]});
        await tip.filter({hasText:'退出管理'}).waitFor({timeout:1800});
      }finally{
        await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        await cdp.detach();
      }
      await tip.waitFor({state:'hidden'});assert(await by('desk').isVisible(),'looking up exit must not close the desk');
    }
    if(!phone&&engine==='chromium'){
      await by('refresh').hover();await tip.filter({hasText:'刷新'}).waitFor({timeout:1600});
      await page.mouse.move(0,0);await tip.waitFor({state:'hidden'});
    }
    if(!phone&&engine==='chromium'){
      const add=by('add'),box=await add.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
      const bounds=async()=>add.evaluate(el=>{const r=el.getBoundingClientRect();return [r.width,r.x+r.width/2]});
      const settled=()=>add.evaluate(async el=>{
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        await Promise.allSettled(el.getAnimations().map(a=>a.finished));
      });
      await page.mouse.move(x,y);await settled();
      const [hover]=await bounds();
      await page.mouse.down();await settled();
      const [pressed,center]=await bounds();
      assert(pressed>=hover&&pressed>box.width,'press swells instead of shrinking a glass button');
      assert(Math.abs(center-x)<1,'a wide button stays in place while pressed inside');
      await page.mouse.move(x-145,y,{steps:4});await settled();
      const [,pulled]=await bounds();
      assert(x-pulled>2&&x-pulled<=10.1,'a held button follows across a short elastic boundary');
      await page.mouse.up();await settled();
      assert(Math.abs((await bounds())[1]-x)<1&&!await by('modal').isVisible());
      await page.emulateMedia({reducedMotion:'reduce'});await page.mouse.move(x,y);await settled();
      assert(Math.abs((await bounds())[0]-box.width)<1,'reduced motion keeps the button still');
      await page.emulateMedia({reducedMotion:'no-preference'});await page.mouse.move(0,0);
    }
    const focused=control=>control.evaluate(el=>el===document.activeElement);
    const move=async (key,control)=>{
      await page.keyboard.press(key);
      assert(await focused(control),key+' moves within the glass group without running an action');
    };
    const group=page.getByRole('toolbar',{name:'管理中心'});
    assert.equal(await group.getByRole('button').count(),2);
    await by('refresh').focus();
    await move('ArrowRight',by('close'));await move('ArrowRight',by('refresh'));
    await move('End',by('close'));await move('Home',by('refresh'));await move('Tab',by('open'));
    const actions=by('rows').getByRole('toolbar').nth(1).getByRole('button');
    await actions.first().focus();await move('ArrowLeft',actions.last());
    await page.keyboard.press('Tab');await move('Shift+Tab',actions.last());
    await page.keyboard.press('Enter');await by('modal').waitFor();
    await page.keyboard.press('Escape');await by('modal').waitFor({state:'hidden'});
    assert(await focused(actions.last()),'return focus to the triggering action');
    const search=by('search');
    await search.fill('青苔');
    assert.equal(await by('rows').locator('tr').count(),1);
    const clearSearch=page.getByRole('button',{name:'清空账号搜索'});
    assert.equal(await clearSearch.count(),1,'a filled search field exposes a named clear action');
    await click(clearSearch);
    assert.equal(await search.inputValue(),'');assert(await focused(search));
    assert.equal(await by('rows').locator('tr').count(),3);
    assert.equal(await clearSearch.count(),0,'the empty field does not expose an extra tab stop');
    await click(by('add'));
    const modal=by('modal'),email=modal.getByRole('textbox',{name:'邮箱'});
    await modal.waitFor();
    assert(await focused(email));assert.equal(await heightOf(email),48);
    await email.fill('missing-domain');await click(by('confirm'));
    assert(await focused(email));assert.equal(await email.getAttribute('aria-invalid'),'true');
    const problem=await email.getAttribute('aria-describedby');
    assert(problem&&await by(problem).isVisible(),'a failed field has a readable inline error');
    assert.match(await by(problem).innerText(),/邮箱/,'inline feedback should stay in the same language as the form');
    await click(modal.getByRole('button',{name:'清空邮箱'}));
    assert.equal(await email.inputValue(),'');assert(await focused(email));
    assert.notEqual(await email.getAttribute('aria-invalid'),'true');
    await fits();await shot('form');
    await click(by('cancel'));await modal.waitFor({state:'hidden'});
    assert(await focused(by('add')),'return to Create after dismissal, including a touch trigger');
    await click(by('add'));await modal.waitFor();
    await page.mouse.click(2,2);
    await modal.waitFor({state:'hidden',timeout:2500});
    const access=by('open');
    await access.focus();await page.keyboard.press('Enter');
    await modal.waitFor({timeout:2500});
    assert.equal(await modal.getAttribute('role'),'alertdialog');
    assert(await focused(by('cancel')),'opening a policy confirmation should focus Cancel');
    assert(await page.evaluate(()=>getComputedStyle(document.documentElement).overflowY==='hidden'),'no background scroll while modal');
    await page.mouse.click(2,2);
    assert(await modal.isVisible(),'a press outside does not dismiss policy confirmation');
    await page.keyboard.press('Escape');await modal.waitFor({state:'hidden'});
    assert(await focused(access));assert(!await access.isChecked());
    await access.scrollIntoViewIfNeeded();
    const rect=await access.boundingBox(),x=rect.x+13,y=rect.y+rect.height/2;
    await page.mouse.move(x,y);await page.mouse.down();
    await page.mouse.move(x+18,y,{steps:3});
    assert(!await modal.isVisible(),'no confirmation or change during a drag');
    await page.mouse.move(x+1,y);await page.mouse.up();
    assert(!await modal.isVisible(),'dragging back to the original side does not prompt');
    await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+24,y,{steps:4});await page.mouse.up();
    await modal.waitFor();await click(by('cancel'));await modal.waitFor({state:'hidden'});
    assert(!await access.isChecked(),'cancelled changes stay off');
    assert.deepEqual(calls,['overview']);
    const summary=by('diagnostics').locator('summary');
    await summary.press('Enter');await by('events').locator('tr').first().waitFor();
    const finder=by('filterEvents'),refresh=by('refreshEvents');
    assert.equal(await heightOf(finder),48);assert.equal(await heightOf(refresh),48);
    await finder.fill('本曲音质');
    assert.equal(await by('events').locator('tr').count(),1,'quality failures must be identifiable');
    await click(page.getByRole('button',{name:'清空记录搜索'}));
    assert(await focused(finder));assert.equal(await by('events').locator('tr').count(),19);
    await page.emulateMedia({colorScheme:'light'});await fits();
    assert(await by('refresh').evaluate(button=>getComputedStyle(button).color===getComputedStyle(document.body).color),
      'toolbar labels must switch together with their light background');
    await page.locator('#diagnostics').evaluate(async el=>{await Promise.allSettled(el.getAnimations({subtree:true}).map(a=>a.finished))});
    await shot('events');
    await page.keyboard.press('Escape');
    await finder.waitFor({state:'hidden',timeout:2500});assert(await focused(summary),'Escape returns to the disclosure');
    const reload=page.waitForResponse(response=>new URL(response.url()).pathname.endsWith('/manage'));
    await summary.press('Space');await reload;await finder.waitFor();await by('events').locator('tr').first().waitFor();
    await by('connection').filter({hasText:'已连接'}).waitFor();
    await summary.press('Space');await finder.waitFor({state:'hidden'});
    assert(!await by('diagnostics').evaluate(el=>el.open));
    assert.deepEqual(calls,['overview','overview','overview']);
    const track=await access.boundingBox();
    await page.mouse.move(track.x+12,track.y+14);await page.mouse.down();
    await page.mouse.move(track.x+31,track.y+14,{steps:4});
    await by('refresh').press('Enter');await refreshing.promise;
    try{
      assert(!await access.isChecked()&&!await modal.isVisible(),'a disabled drag may not toggle on release');
      assert(await access.evaluate(async el=>{
        await Promise.allSettled(el.getAnimations({subtree:true}).map(a=>a.finished));
        const style=getComputedStyle(el,'::after');
        return style.transform==='none'||Math.abs(new DOMMatrixReadOnly(style.transform).m41)<.1;
      }),'a disabled switch must visibly return to its saved position');
      await actions.first().focus();await move('ArrowRight',actions.last());
      await page.keyboard.press('Enter');
      assert(!await modal.isVisible(),'busy toolbar controls stay discoverable but inert');
    }finally{await page.mouse.up();resume.resolve()}
    await by('connection').filter({hasText:'已连接'}).waitFor();
    assert(await focused(actions.last()),'a background overview should keep the specific row control focused');
    await access.press('Space');await modal.waitFor();await page.keyboard.press('Escape');await modal.waitFor({state:'hidden'});
    assert(!await access.isChecked(),'the first Space press after refresh remains usable and dismissible');
    await page.emulateMedia({reducedMotion:'reduce'});
    await actions.last().press('Enter');await modal.waitFor();
    await by('confirm').press('Enter');await started.promise;
    try{
      assert(await by('confirm').isDisabled());await page.keyboard.press('Escape');
      assert(await modal.isVisible(),'a pending mutation cannot be dismissed halfway');
    }finally{release.resolve()}
    await modal.waitFor({state:'hidden'});
    assert.equal(await actions.last().innerText(),'启用');
    assert(await focused(actions.last()),'a committed command returns focus to the matching current row');
    await click(by('add'));await email.fill('blue@example.org');
    const name=modal.getByRole('textbox',{name:'昵称'}),secret=modal.locator('[name=password]');
    const nickname=phone?'':'晴空';
    await name.fill(nickname);await secret.fill(randomUUID());
    assert(await name.evaluate(el=>!el.required&&el.checkValidity()),'a blank nickname falls back to the email prefix');
    assert(await email.evaluate(el=>el.required)&&await secret.evaluate(el=>el.required));
    await by('confirm').press('Enter');await writing.promise;
    try{
      for(const input of [email,name,secret])assert(!await input.isEditable(),'cannot change the submitted values during a save');
    }finally{deny.resolve()}
    await by('error').filter({hasText:'模拟账号已存在'}).waitFor();
    assert(await name.isEditable());assert.equal(await name.inputValue(),nickname);
    await click(by('cancel'));await modal.waitFor({state:'hidden'});
    assert.equal(await secret.count(),0,'closing a form discards its sensitive fields');
    if(engine==='chromium'){
      await page.emulateMedia({forcedColors:'active',reducedMotion:'reduce'});
      await page.mouse.move(0,0);
      await by('search').focus();await by('search').fill('云岸');
      assert(await by('search').evaluate(el=>{
        const field=getComputedStyle(el.closest('.entry'));
        return field.borderTopWidth!=='0px'&&field.outlineStyle!=='none';
      }),'forced colors keep the field perimeter and the focus outline');
      assert(await access.evaluate(el=>getComputedStyle(el).appearance!=='none'));
      await by('add').press('Enter');await modal.waitFor();await fits();
      assert(!await modal.evaluate(el=>getComputedStyle(el).backgroundColor.startsWith('rgba(')),
        'forced colors keep private form content opaque');
      await shot('forced');
      await page.keyboard.press('Escape');await modal.waitFor({state:'hidden'});
    }
    assert.deepEqual(calls,['overview','overview','overview','overview','disable','create']);
    assert.deepEqual(errors,[]);assert.deepEqual(foreign,[]);
    console.log(engine,width,'admin glass passed');
  }finally{await page.close();desk.close()}
}
try{
  for(const w of (process.env.ADMIN_WIDTHS||'1360,960,768,390,320').split(',').map(Number))await audit(w);
}finally{await browser.close()}
