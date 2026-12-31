import './quiet.cjs';
// Run with node test/discover-browser.mjs. No production server or credentials.
import {strict as assert} from 'node:assert';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
const pw=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE||'playwright'),engine=process.env.ENGINE||'chromium';
const asset=name=>readFileSync(new URL('../public/'+name,import.meta.url),'utf8');

// Exercise the module through the same DOM events, shared player hooks and
// HTTP contract as the page. A minimal host records outgoing batch commands.
function host(){
  const $=id=>document.getElementById(id);
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  const btn=(act,label,ico,size,cls='')=>`<button class="ic ${cls}" data-do="${act}" aria-label="${label}">${icon(ico,size)}</button>`;
  const pill=(act,label,ico,cls='')=>`<button class="pill ${cls}" data-do="${act}">${icon(ico)}${label}</button>`;
  const picture=t=>`<img src="${esc(t.cover)}" alt="">`;
  const rows=tracks=>tracks.map(t=>`<div class="track" data-track="${t.id}"><button class="rowPlay">${esc(t.title)}</button></div>`).join('');
  const db=new Map(),get=id=>db.get(id),library=[];
  const prefs={clean:true,short:true},prefName=()=>'mock';
  const read=(_key,def)=>def,save=()=>{},toast=message=>$('notice').textContent=message;
  const setSurface=(el,open,finish)=>{if(!el)return;el.hidden=!open;if(!open)finish?.()};
  // This isolated catalog host has no renderer or animated page transition.
  const connectSurface=()=>{},placeListeningMenu=()=>{},effectsAllowed=()=>false;
  const syncSearch=()=>{},moveIndicator=()=>{},canAnimate=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches;
  // choices module
  const canDownload=()=>$('download').checked;
  const musicBatch=(action,ids,title)=>{$('commands').textContent=JSON.stringify({action,ids,title})};
  let visible=[],view='home',owner=false,leaving=false;
  async function request(path,_data,_raw,signal){
    const res=await fetch('/api/'+path,{signal});
    const data=await res.json();if(!res.ok)throw Error(data.error);return data;
  }
  function go(next){
    view=next;$('query').value='';$('nav').innerHTML=discoveryNav();
    if(!discoveryRender())$('content').textContent='公开精选';
  }
  document.addEventListener('click',event=>{
    const button=event.target.closest('button');if(!button)return;
    if(button.id==='switch'){
      discoveryStop();owner=!owner;discoveryReset();db.clear();go('home');
    }else if(button.dataset.do?.startsWith('browse:'))discoveryAction(button.dataset.do);
  });
  $('search').onsubmit=event=>{event.preventDefault();discoverySearch($('query').value.trim())};
  // discover module
  go('home');
}
const rules=readFileSync(new URL('../src/music-rules.mjs',import.meta.url),'utf8').replace(/^export /gm,'');
const script=rules+'\n'+asset('icons.js').replace('export function icon','function icon')+'\n('+
  host.toString().replace('// choices module',()=>asset('choices.js')).replace('// discover module',()=>asset('discover.js'))+')();';
const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>${asset('style.css')}${asset('discover.css')}${asset('controls.css')}</style>
<body><div id="rightPane" style="height:100dvh"><header><button id="switch">切换账号</button>
<form id="search"><input id="query"></form><input id="download" type="checkbox" checked></header>
<nav id="nav"></nav><main id="content"></main><output id="commands"></output><output id="notice"></output></div>
<script type="module">${script}</script></body></html>`;
const item=(type,title,id=type)=>({type,title,id,source:'netease',cover:'/api/explore-cover/'+id});
const track=id=>({id,title:'单曲 '+id,source:'netease',artist:'乐队',duration:216,cover:'/api/cover/'+id});
const twoPages=page=>({tracks:(page==='1'?['a','b']:['b','c']).map(track),more:page==='1'});
const browser=await pw[engine].launch({headless:true,...(engine==='chromium'&&process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{})});
async function check(width){
  const page=await browser.newPage({viewport:{width,height:860},reducedMotion:'reduce',colorScheme:'dark'});
  const calls=[],errors=[];
  let fail=true,pageFailure=true;
  page.setDefaultTimeout(engine==='webkit'?35000:12000);page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url()),path=url.pathname;
    if(path==='/')return route.fulfill({contentType:'text/html',body:html});
    if(/^\/(api\/(explore-)?cover|art|thumb)\//.test(path))return route.fulfill({path:join('public','thumb','summit.webp')});
    if(path!=='/api/explore')return route.fulfill({status:404});
    const params=Object.fromEntries(url.searchParams),{op,q,type,source}=params;calls.push(params);
    const respond=(json,status=200)=>route.fulfill({status,json});
    if(op==='mine')return respond({connected:true,items:[item('playlist','通勤清单')]});
    if(op==='charts')return respond({items:[item('chart','热歌榜')]});
    if(op==='chart')return respond({tracks:[track('hot')]});
    if(op==='recommend')return respond({items:[item('playlist','本周推荐','rec')]});
    if(op==='link')return respond({items:[item('folder','B 站收藏夹')]});
    if(op==='categories')return respond({items:[item('category','流行')]});
    if(op==='category')return respond({items:[item('playlist','流行精选')]});
    if(op==='detail'&&params.page==='2'&&pageFailure){
      pageFailure=false;return respond({error:'第二页暂时不可用'},502);
    }
    if(op==='detail')return respond(twoPages(params.page));
    if(op==='search'){
      if(q==='慢查询')await new Promise(resolve=>setTimeout(resolve,300));
      if(q==='重试'&&fail){fail=false;return respond({error:'暂时无法获取'},502)}
      if(source==='spotify')return respond({warnings:['Spotify 匿名服务暂不可用']});
      if(type!=='song')return respond({items:[item(type,'一张<歌单>')]});
      return respond({...twoPages(params.page),filtered:params.short==='1'?3:0});
    }
    return respond({error:'意外的请求'},400);
  });
  const main=page.locator('main'),query=page.locator('#query');
  const act=key=>page.locator(`[data-do="browse:${key}"]`).first().click();
  const search=async term=>{await query.fill(term);await query.press('Enter')};
  const tracks=async n=>page.waitForFunction(count=>document.querySelectorAll('main .track').length===count,n);
  const fits=async()=>assert(await page.locator('#rightPane').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  try{
    await page.goto('http://127.0.0.1:58123/');
    await main.getByText('公开精选').waitFor();assert.deepEqual(calls,[]);
    await page.locator('#switch').click();await main.getByText('通勤清单').waitFor();
    assert.equal(await page.locator('#nav [data-do="browse:open:categories"]').count(),0);
    await main.getByText('热歌榜',{exact:true}).first().waitFor();await tracks(1);await fits();
    assert.equal(calls.length,4);
    await query.focus();await page.locator('[data-browse-kind="album"]').click();
    assert.equal(calls.length,4);await search('第一张专辑');
    await main.getByText('一张<歌单>',{exact:true}).waitFor();assert.equal(calls.at(-1).type,'album');
    await act('type:song');await tracks(2);
    await search('测试');await tracks(2);
    assert.equal(calls.at(-1).short,'1');assert.equal(calls.at(-1).clean,'1');
    await act('more');await tracks(3);await act('select');
    await main.locator('[data-track-select]').nth(1).check();await act('batch:queue');
    assert.equal(await page.locator('#commands').textContent(),'');await act('confirm');
    assert.deepEqual(JSON.parse(await page.locator('#commands').textContent()).ids,['b']);
    await act('type:album');await main.getByText('一张<歌单>',{exact:true}).click();await tracks(2);
    await act('batch:play');await main.getByText('第二页暂时不可用').waitFor();
    assert.equal(JSON.parse(await page.locator('#commands').textContent()).action,'queue');
    await act('retry');await tracks(3);
    assert.equal(calls.at(-1).page,'2');assert.equal(calls.at(-1).retry,'1');
    await act('select');await act('all');await act('batch:import');await act('confirm');await page.waitForFunction(()=>document.querySelector('#commands').textContent.includes('"import"'));
    assert.deepEqual(JSON.parse(await page.locator('#commands').textContent()).ids,['a','b','c']);
    await query.evaluate(el=>{
      const event=new Event('paste',{bubbles:true,cancelable:true});
      Object.defineProperty(event,'clipboardData',{value:{getData:type=>type==='text/plain'?'收藏夹 https://space.bilibili.com/123/favlist?fid=456':''}});
      el.dispatchEvent(event);
    });
    await main.getByText('B 站收藏夹').click();await tracks(2);
    assert.equal(calls.at(-2).op,'link');
    await search('慢查询');await search('快速搜索');await tracks(2);await page.waitForTimeout(350);
    assert.equal(await query.inputValue(),'快速搜索');
    await act('filter');await main.locator('[data-discovery-filter="short"]').click();await tracks(2);
    assert.equal(calls.at(-1).short,'0');await fits();
    await search('重试');await main.getByText('暂时无法获取').waitFor();await act('retry');await tracks(2);
    await main.locator('[data-browse-source]').click();await page.getByRole('option',{name:'Spotify',exact:true}).click();
    assert.deepEqual(errors,[],'the source choice should close cleanly before dispatching its change');
    await main.getByText('Spotify 匿名服务暂不可用').waitFor();assert(!/没有找到/.test(await main.innerText()));
    const provider=main.locator('[data-browse-source]');
    assert(await provider.evaluate(el=>el===document.activeElement),'platform retains focus through a network response');
    await page.keyboard.press('Enter');await page.keyboard.press('Home');await page.keyboard.press('Enter');
    await tracks(2);
    assert(await provider.evaluate(el=>el===document.activeElement&&el.value==='all'),'keyboard selection stays on the refreshed platform');
    await search('慢查询');await provider.press('Enter');await tracks(2);
    assert(await provider.evaluate(el=>el===document.activeElement&&el.getAttribute('aria-expanded')==='true'),
      'an in-flight response keeps the active platform listbox usable');
    await page.keyboard.press('Escape');
    await page.locator('#download').uncheck();
    await page.locator('#switch').click();await page.locator('#switch').click();
    await act('open:categories');
    await main.getByText('流行',{exact:true}).click();await main.getByText('流行精选').click();await tracks(2);
    assert.equal(await main.locator('[data-do="browse:batch:download"]').count(),0);
    await fits();await search('慢查询');await page.locator('#switch').click();await page.waitForTimeout(350);
    assert.equal(await main.innerText(),'公开精选');assert.equal(await page.locator('#nav button').count(),0);
    assert.deepEqual(errors,[]);console.log('Discovery browser checks passed',width);
  }finally{await page.close()}
}
try{for(const width of [1360,390,320])await check(width)}finally{await browser.close()}
