import './quiet.cjs';
// Exercise the lazy optical renderer at its public boundary. No account or network.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {createHash} from 'node:crypto';
const pw=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const engine=process.env.ENGINE||'chromium';
const output=process.env.UI_SHOTS;
if(output)await mkdir(output,{recursive:true});
const source=await readFile('public/lens.js','utf8');
const browser=await pw[engine].launch({headless:true,...(engine==='chromium'&&process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{})});

const scene=`<!doctype html><meta charset="utf-8">
<style>
*{box-sizing:border-box}
body{margin:0;background:#171526;color:#faf7ff;font:16px system-ui}
main{margin:24px auto;padding:18px;width:min(340px,95vw);background:#38334e;border-radius:22px}
.levelRail{position:relative;height:44px;margin:10px 0 20px}
.levelRail:before,.levelFill{content:"";position:absolute;inset:10px 0;background:#90909942;border-radius:22px}
.levelFill{width:50%;border-radius:22px 0 0 22px;background:linear-gradient(100deg,#8261d7,#b391ff)}
.levelStops{position:absolute;inset:0 19.5px;display:flex;justify-content:space-between;align-items:center}
.levelStops i{width:5px;height:5px;border-radius:50%;background:#ffffff70}
.levelThumb{position:absolute;left:50%;top:50%;translate:-50% -50%;width:52px;height:34px;border-radius:40px;
 background:#e9e3ff2a;box-shadow:inset 0 0 0 1px #ffffff60,0 3px 15px #06041230}
.row{display:flex;gap:14px;align-items:center;justify-content:space-around;margin-top:18px}
button{border:1px solid #ffffff28;color:inherit;background:#ffffff13;padding:0 12px;border-radius:20px;height:40px;font:inherit}
.travel{border-radius:12px;width:130px}
.switchGlass,.liquidRange{width:48px;border-radius:25px;height:28px;background:#a38afa;position:relative}
.switchGlass:has(input:not(:checked)){background:#89899d}
.liquidRange{width:126px;height:4px;background:linear-gradient(90deg,#ab99ff 50%,#ffffff40 50%)}
input{opacity:0;position:absolute;inset:0}
.rangeOrb,.switchDrop{position:absolute;width:17px;height:17px;top:50%;left:50%;translate:-50% -50%;
 border-radius:22px;background:#e9e3ff42;box-shadow:inset 0 0 0 1px #ffffff77}
.switchDrop{width:24px;height:24px;left:34px}
</style>
<main><div class="levelRail"><i class="levelFill"></i><div class="levelStops"><i></i><i></i><i></i><i></i><i></i></div><i class="levelThumb"></i></div>
<div class="row"><button class="press">播放全部</button><button class="travel">发现音乐</button></div>
<div class="row"><span class="switchGlass"><input type="checkbox" checked role="switch"><i class="switchDrop"></i></span><span class="liquidRange"><input type="range"><i class="rangeOrb"></i></span></div>
</main>`;
// Read the real WebGL output before the compositor discards its back buffer.
// Do not request preserveDrawingBuffer or replace the WebGL implementation.
function observeDraws(){
 const next=window.requestAnimationFrame.bind(window);
 const counts=window.counts={draws:0,frames:0,read:true,time:[]};
 window.requestAnimationFrame=fn=>{
   counts.frames++;
   return next(t=>{const start=performance.now();fn(t);counts.time.push(performance.now()-start)});
 };
 const gl2=window.WebGL2RenderingContext?.prototype;
 if(!gl2)return;
 const draw=gl2.drawArrays;
 gl2.drawArrays=function(...args){
   draw.apply(this,args);
   counts.draws++;
   if(!counts.read)return;
   const [x,y,w,h]=this.getParameter(this.VIEWPORT),pixels=new Uint8Array(w*h*4);
   this.readPixels(x,y,w,h,this.RGBA,this.UNSIGNED_BYTE,pixels);
   const pixel=(u,v)=>{const i=(Math.floor(v*h)*w+Math.floor(u*w))*4;return Array.from(pixels.subarray(i,i+4))};
   counts.samples={corner:pixel(0,0),center:pixel(.5,.5),on:pixel(.26,.5),off:pixel(.74,.5),
     rim:pixel(.5,.965),left:pixel(.045,.5),right:pixel(.955,.5),h,w,error:this.getError()};
   counts.line=Array.from({length:w},(_,i)=>pixel(i/w,.5)[0]);
   (counts.traces??=[]).push(counts.samples);
 };
}
async function run(){
 const page=await browser.newPage({viewport:{width:390,height:560},deviceScaleFactor:2,reducedMotion:'no-preference'});
 page.setDefaultTimeout(engine==='webkit'?50000:12000);
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 try{
   await page.setContent(scene);
   const supported=await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2',{failIfMajorPerformanceCaveat:true}));
   await page.evaluate(observeDraws);
   await page.addScriptTag({content:source});
   assert.equal(await page.locator('canvas').count(),0,'loading the script does no rendering work');
   const init=await page.evaluate(()=>{
     const start=performance.now();
     window.dmLens.track(document.querySelector('.levelThumb'),'quality',true);
     return {elapsed:performance.now()-start,layer:!!document.querySelector('canvas')};
   });
   assert(!init.layer,'the first interaction does not wait for synchronous GPU creation');
   if(!supported){
     assert.equal(await page.locator('canvas').count(),0);
     console.log(engine,'no hardware WebGL2, CSS fallback');
     return;
   }
   await page.waitForSelector('canvas:visible');
   const result=await page.evaluate(()=>{
     const canvas=document.querySelector('canvas'),rect=canvas.getBoundingClientRect();
     const lens=document.querySelector('.levelThumb').getBoundingClientRect();
     return {layers:document.querySelectorAll('canvas').length,webgl:!!canvas.getContext('webgl2'),
       transparent:getComputedStyle(canvas).pointerEvents==='none'&&canvas.getAttribute('aria-hidden')==='true',
       aligned:lens.top>=rect.top&&lens.bottom<=rect.bottom&&lens.left>=rect.left&&lens.right<=rect.right};
   });
   assert.deepEqual(result,{layers:1,webgl:true,transparent:true,aligned:true});
   const samples=await page.evaluate(()=>window.counts.samples);
   assert(samples,'a WebGL draw reaches the foreground');
   assert.equal(samples.error,0);
   assert.equal(samples.corner[3],0,'the pill corners stay transparent');
   assert(samples.rim[3]>0&&samples.center[3]>0,'the glass edge and magnified stop are visible');
   assert(samples.on[2]>samples.off[2]+10,'the glass preserves the filled and empty parts of the rail');
   assert(samples.center[0]>samples.on[0]+20,'a refracted stop remains visible at the midpoint');
   console.log(engine,'lens samples',JSON.stringify(samples));
   // A stop moves towards the curved edge as the user crosses each detent.
   // The bright spot must shift farther out than an undistorted 14 px.
   await page.evaluate(()=>{
     const thumb=document.querySelector('.levelThumb');
     thumb.style.left='calc(50% - 14px)';
     document.querySelector('.levelFill').style.width=thumb.style.left;
     window.dmLens.track(thumb,'quality',true);
   });
   await page.waitForFunction(()=>counts.samples.center[0]<140);
   const offset=await page.evaluate(()=>{
     const w=counts.line.length,half=w/2;
     const peaks=counts.line.map((value,i)=>({value,i})).filter(({i,value})=>i>half+6&&i<w-8&&value>110);
     return (peaks.reduce((sum,p)=>sum+p.i,0)/peaks.length+.5-half)*52/w;
   });
   assert(offset>15&&offset<20,'the center of a magnified tick must move with the lens');
   console.log(engine,'14 px stop magnified to',offset.toFixed(2),'px');
   const glint=async x=>{
     const before=await page.evaluate(()=>counts.draws);
     const b=await page.locator('.levelThumb').boundingBox();
     await page.mouse.move(b.x+x*b.width,b.y+b.height/2);
     await page.waitForFunction(n=>counts.draws>n,before);
     return page.evaluate(()=>counts.samples.left[0]-counts.samples.right[0]);
   };
   assert(await glint(.1)>await glint(.9)+12,'glints should follow pointer travel');
   // Moving a bound control after track() follows the spring until it rests.
   const stopped=()=>page.evaluate(()=>({frames:counts.frames,draws:counts.draws}));
   const waitStill=async()=>{
     // Drain the layout change and its one follow-up frame before timing
     // the quiet window. Clocks can advance while a compositor is stalled.
     await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
     await page.waitForTimeout(160);
     const before=await stopped();
     await page.waitForTimeout(210);
     assert.deepEqual(await stopped(),before,'no callbacks or GPU commands while at rest');
   };
   await waitStill();
   const followed=await page.evaluate(async()=>{
     const thumb=document.querySelector('.levelThumb'),canvas=document.querySelector('canvas');
     const shift=thumb.animate([{transform:'translateX(0)'},{transform:'translateX(90px)'}],{duration:195,fill:'forwards'});
     window.dmLens.track(thumb,'quality',true);
     await shift.finished;
     await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
     return Math.abs(thumb.getBoundingClientRect().left-canvas.getBoundingClientRect().left);
   });
   assert(followed<2,'the overlay must follow the real thumb throughout its trip');
   await waitStill();
   console.log(engine,'motion followed and sleeping');
   const layers=await page.evaluate(async()=>{
     const thumb=document.querySelector('.levelThumb');
     thumb.getAnimations().forEach(animation=>animation.cancel());
     counts.traces.length=0;
     for(const [key,kind] of [['.press','press'],['.travel','travel'],['.switchDrop','switch'],['.rangeOrb','range']])
       dmLens.track(document.querySelector(key),kind,true);
     await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
     return {layers:document.querySelectorAll('canvas').length,samples:counts.traces.slice(-5)};
   });
   assert.equal(layers.layers,1);
   const [quality,button,tab,toggle,range]=layers.samples;
   assert.equal(quality.h,68);
   for(const item of [button,tab]){
     assert(item.center[3]<5,'button labels must remain clear');
     assert(item.rim[3]>40,'button rim highlights');
   }
   assert(toggle.center[2]>toggle.center[0]+15&&toggle.center[3]>48,'the switch refracts its active tint');
   assert(range.on[2]>range.off[2]+10,'the narrow range follows its own track');
   await waitStill();
   console.log(engine,'five controls share a single canvas and preserve label contrast');
   if(output)await page.screenshot({path:join(output,engine+'-optics.png')});
   const perf=await page.evaluate(async()=>{
     counts.read=false;counts.time.length=0;
     const start=counts.draws,times=[];
     const thumb=document.querySelector('.levelThumb');
     for(let i=0;i<40;i++){
       const x=Math.sin(i/8)*106;
       thumb.style.transform='translateX('+x+'px)';
       dmLens.track(thumb,'quality',true);
       times.push(await new Promise(ok=>requestAnimationFrame(ok)));
     }
     return {draws:counts.draws-start,intervals:times.slice(1).map((t,i)=>t-times[i]),cpu:counts.time};
   });
   // The per-frame sample includes our timestamp wrapper. Repeated rAFs
   // and the active lens frames are timed without GPU readback.
   const median=values=>values.sort((a,b)=>a-b)[Math.floor(values.length/2)].toFixed(2);
   console.log(engine,'five lenses, 40 animation frames',JSON.stringify({firstTrackMs:init.elapsed,draws:perf.draws,
     medianIntervalMs:median(perf.intervals),callbackP95Ms:perf.cpu.sort((a,b)=>a-b)[Math.floor(perf.cpu.length*.95)].toFixed(2)}));
   assert(perf.draws>=40*5&&perf.draws<43*5,'a single shared paint per frame');
   await waitStill();
   const cap=await page.evaluate(async()=>{
     // Offer seven controls in the same frame. A single drawing surface has
     // a hard upper limit, even when the UI generates many spring events.
     const main=document.querySelector('main');
     for(let i=0;i<2;i++){
       const extra=main.querySelector('.press').cloneNode(true);
       main.append(extra);dmLens.track(extra,'press',true);
     }
     const start=counts.draws;
     await new Promise(ok=>requestAnimationFrame(ok));
     return {layers:document.querySelectorAll('canvas').length,active:counts.draws-start};
   });
   assert.deepEqual(cap,{layers:1,active:6});
   await waitStill();
   await page.locator('main').evaluate(el=>el.replaceChildren());
   await page.waitForSelector('canvas',{state:'hidden'});
   await waitStill();
   console.log(engine,'six-target limit, detached controls cleared, no idle frames');
   await page.evaluate(()=>dmLens.destroy());
   assert.equal(await page.locator('canvas').count(),0);
   await page.locator('main').evaluate(el=>{
     const button=document.createElement('button');button.textContent='播放';el.append(button);
     dmLens.warm();dmLens.track(button,'press',true);
   });
   await page.waitForSelector('canvas:visible');
   await page.emulateMedia({reducedMotion:'reduce'});
   await page.waitForSelector('canvas',{state:'detached'});
   await page.emulateMedia({reducedMotion:'no-preference'});
   await page.evaluate(()=>dmLens.track(document.querySelector('button'),'press',true));
   await page.waitForSelector('canvas:visible');
   const lost=await page.evaluate(()=>{
     const canvas=document.querySelector('canvas');
     const ext=canvas.getContext('webgl2').getExtension('WEBGL_lose_context');
     if(ext)ext.loseContext();
     else canvas.dispatchEvent(new Event('webglcontextlost'));
     return !!ext;
   });
   await page.waitForSelector('canvas',{state:'detached'});
   console.log(engine,'live reduced motion and context loss cleared',lost?'driver':'event');
   await waitStill();
   assert.deepEqual(errors,[]);
   console.log(engine,'single lazy layer aligned and inert');
 }finally{await page.close()}
}
async function fallback(mode){
 const page=await browser.newPage({viewport:{width:320,height:600},reducedMotion:mode==='motion'?'reduce':'no-preference',
   forcedColors:mode==='contrast'?'active':'none'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.name));
 try{
   await page.setContent(scene);
   if(mode==='transparency'){
     const session=await page.context().newCDPSession(page);
     await session.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-transparency',value:'reduce'}]});
     assert(await page.evaluate(()=>matchMedia('(prefers-reduced-transparency: reduce)').matches));
   }
   await page.evaluate(mode=>{
     if(mode==='still')document.body.classList.add('still');
     const get=HTMLCanvasElement.prototype.getContext;
     window.attempts=0;window.presses=0;
     document.querySelector('.press').onclick=()=>presses++;
     HTMLCanvasElement.prototype.getContext=function(type,options){
       if(type==='webgl2'){
         attempts++;
         if(mode==='unavailable')return null;
         if(mode==='disabled')throw new DOMException('No context','SecurityError');
       }
       return get.call(this,type,options);
     };
   },mode);
   await page.addScriptTag({content:source});
   const tries=await page.evaluate(async()=>{
     for(let i=0;i<10;i++)dmLens.track(document.querySelector('.press'),'press',true);
     await new Promise(ok=>setTimeout(ok,150));
     dmLens.track(document.querySelector('.press'),'press',true);
     await new Promise(ok=>setTimeout(ok,150));
     return attempts;
   });
   assert.equal(tries,['disabled','unavailable'].includes(mode)?1:0,'do not probe disabled optics or loop on failure');
   await page.locator('.press').click();
   assert.equal(await page.evaluate(()=>presses),1);
   assert.equal(await page.locator('canvas').count(),0);
   assert.deepEqual(errors,[]);
   console.log(engine,'fallback',mode);
 }finally{await page.close()}
}
// Exercise the production loading path, with the same-origin hash URL and SRI.
async function external(){
 const digest=createHash('sha256').update(source).digest();
 const path='/v/'+digest.toString('hex')+'/lens.js';
 const script='<script src="'+path+'" integrity="sha256-'+digest.toString('base64')+'"></script>';
 const server=createServer((req,res)=>{
   if(req.url==='/')return res.writeHead(200,{'Content-Type':'text/html; charset=utf-8',
     'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'"}).end(scene+script);
   if(req.url===path)return res.writeHead(200,{'Content-Type':'text/javascript','Cache-Control':'public, max-age=604800, immutable'}).end(source);
   res.writeHead(404).end();
 });
 server.listen(0,'127.0.0.1');await once(server,'listening');
 const page=await browser.newPage({viewport:{width:320,height:560},deviceScaleFactor:1,reducedMotion:'no-preference'});
 const workers=[],errors=[];
 page.on('worker',worker=>workers.push(worker.url()));
 page.on('pageerror',error=>errors.push(error.name));
 try{
   const url='http://127.0.0.1:'+server.address().port;
   await page.goto(url);
   const possible=await page.evaluate(()=>{
     window.paintJobs=0;
     if(!window.Worker)return false;
     const post=Worker.prototype.postMessage;
     Worker.prototype.postMessage=function(...args){paintJobs++;return post.apply(this,args)};
     return !!(window.OffscreenCanvas&&HTMLCanvasElement.prototype.transferControlToOffscreen);
   });
   const start=await page.evaluate(()=>{
     const t=performance.now();
     dmLens.warm();
     dmLens.track(document.querySelector('.levelThumb'),'quality',true);
     return performance.now()-t;
   });
   await page.waitForSelector('canvas:visible',{timeout:engine==='webkit'?50000:15000});
   if(possible)assert.deepEqual(workers,[url+path],'the same immutable script initializes WebGL away from the input thread');
   assert.equal(await page.locator('canvas').count(),1);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),320);
   if(output)await page.screenshot({path:join(output,engine+'-worker.png')});
   if(possible){
     const travel=await page.evaluate(async()=>{
       const thumb=document.querySelector('.levelThumb');
       const start=paintJobs,times=[];
       for(let i=0;i<42;i++){
         thumb.style.transform='translate3d('+i*2+'px,0,0)';
         dmLens.track(thumb,'quality',true);
         times.push(await new Promise(resolve=>requestAnimationFrame(resolve)));
       }
       return {start,paintJobs,elapsed:times.at(-1)-times[0]};
     });
     await page.waitForFunction(()=>Math.abs(document.querySelector('canvas').getBoundingClientRect().x-
       document.querySelector('.levelThumb').getBoundingClientRect().x)<2);
     await page.waitForTimeout(180);
     const atRest=await page.evaluate(()=>paintJobs);
     await page.waitForTimeout(250);
     assert.equal(await page.evaluate(()=>paintJobs),atRest,'the drawing thread receives nothing at rest');
     assert(atRest-travel.start<=45&&atRest-travel.start>0);
     console.log(engine,'42 moving frames, elapsed',Math.round(travel.elapsed),'ms, worker paints',atRest-travel.start);
   }
   await page.evaluate(()=>{
     const knob=document.querySelector('.levelThumb');
     dmLens.track(knob,'quality',false);
     document.querySelector('main').inert=true;
     dmLens.track(knob,'quality',true);
   });
   await page.waitForSelector('canvas',{state:'hidden'});
   await page.evaluate(()=>dmLens.destroy());
   assert.equal(await page.locator('canvas').count(),0);
   assert.deepEqual(errors,[]);
   console.log(engine,'external script, worker count',workers.length,'first interaction',start.toFixed(2),'ms');
 }finally{await page.close();server.closeAllConnections();server.close()}
}
try{
 await external();
 for(const mode of ['motion','still','disabled','unavailable',...(engine==='chromium'?['contrast','transparency']:[])])await fallback(mode);
 await run();
}finally{await browser.close()}
