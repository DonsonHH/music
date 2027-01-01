import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer,ServerResponse} from 'node:http';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {Writable} from 'node:stream';
import {openLibrary} from '../src/library.mjs';
import {createCatalog} from '../src/catalog.mjs';
import {MusicDL,safeCover,providerCover,relay} from '../src/upstream.mjs';
import {sources} from '../src/sources.mjs';
import {serveMedia} from '../src/media.mjs';
import {downloads} from '../src/downloads.mjs';

const signal=new AbortController().signal;

test('automatic playback budgets for network, speed and a recording’s verified tiers',async()=>{
  const {automaticQuality}=await import('../src/music-rules.mjs');
  const choose=(network,speed=1,tiers,source='qq')=>automaticQuality(source,tiers,network,speed);
  assert.equal(choose(undefined),'high');
  assert.equal(choose({downlink:10,saveData:true}),'standard');
  assert.equal(choose({effectiveType:'slow-2g',downlink:5}),'standard');
  assert.equal(choose({effectiveType:'3g',downlink:10}),'high');
  assert.equal(choose({downlink:.25}),'standard');
  assert.equal(choose({downlink:.7}),'high');
  assert.equal(choose({downlink:.7},2),'standard');
  assert.equal(choose({downlink:10}),'lossless');
  assert.equal(automaticQuality('qq',undefined,{downlink:10},1,153,320),'standard');
  assert.equal(choose({downlink:10},1,['standard','high']),'high');
  assert.equal(choose({downlink:10},1,['standard','high','lossless','hires'],'netease'),'hires');
  assert.equal(choose({downlink:.2},1,['standard','lossless']),'standard');
  assert.equal(choose({downlink:NaN}),'high');
  assert.equal(choose({downlink:10},1,undefined,'bilibili'),'high');
});

test('continuous buffer growth wins over a stale link hint and ignores seeks and short bursts',async()=>{
  const {automaticQuality,playbackBandwidth}=await import('../src/music-rules.mjs');
  const supply=playbackBandwidth();
  const tier=now=>automaticQuality('qq',undefined,{downlink:10},1,supply.estimate(now));
  supply.sample(0,2,320);supply.sample(100,5,320);
  assert.equal(supply.estimate(100),0);
  supply.resetWindow();
  supply.sample(200,61,320);supply.sample(2200,62.5,320);
  assert.equal(supply.estimate(2200),240);
  assert.equal(tier(2200),'standard');
  supply.sample(4200,92.5,320);
  assert.equal(tier(4200),'high','one burst cannot jump back to lossless');
  for(let i=1;i<=5;i++)supply.sample(4200+i*2000,92.5+30*i,320);
  assert.equal(tier(14200),'lossless');
  supply.sample(16200,243.5,320);
  assert.notEqual(tier(16200),'lossless','respond quickly when supply falls');
  const last=supply.estimate(16200);
  supply.sample(16400,20,320);supply.sample(30000,52,320);
  assert.equal(supply.estimate(30000),last,'eviction and long gaps start a fresh sample');
  assert.equal(supply.estimate(400000),0,'do not use old evidence indefinitely');
  supply.resetWindow();
  for(let i=0;i<=3;i++)supply.sample(400100+i*1000,1+i*.5,128);
  assert.equal(supply.estimate(403100),64,'accumulate small samples on very slow connections');
});
test('fast completed songs loosen a stale slow estimate without trusting an isolated burst',async()=>{
  const {automaticQuality,playbackBandwidth}=await import('../src/music-rules.mjs');
  const supply=playbackBandwidth();
  const next=now=>automaticQuality('qq',undefined,{downlink:10},1,supply.estimate(now));
  supply.sample(0,1,320);supply.sample(2000,2.5,320);
  assert.equal(next(2500),'standard');
  const song=(id,at,ms,kbits=10240)=>supply.complete(at+ms,at,id,kbits);
  song('a',5000,40);song('b',7000,600,80);song('c',9000,60);
  assert.equal(supply.estimate(10000),240,'ignore tiny elapsed intervals and files');
  song('a',12000,700);song('a',13000,200);
  assert.equal(next(14000),'standard','a single quick response may be cached');
  song('b',105000,210);
  assert.equal(next(106000),'standard','expire isolated completions');
  song('c',108000,210);
  assert.equal(next(109000),'high','use at least a second as the transfer cost');
  song('d',115000,700);
  assert.equal(next(117000),'lossless','complete responses should not leave the old estimate in force for five minutes');
  assert.equal(automaticQuality('qq',undefined,{saveData:true},1,supply.estimate(117000)),'standard');
  supply.resetWindow();supply.sample(118000,1,128);supply.sample(119100,2,128);
  const updated=supply.estimate(119100);
  song('e',117900,1510);song('f',118000,1650);
  assert.equal(supply.estimate(119700),updated,'do not count an already measured transfer twice');
});
async function resolver(t,reply,options={}){
  const server=createServer((req,res)=>{
    const url=new URL(req.url,'http://localhost');
    reply(url.searchParams,res,url.pathname.split('/').pop(),req);
  });
  server.listen(0,'127.0.0.1');await once(server,'listening');
  t.after(()=>{server.closeAllConnections();server.close()});
  return new MusicDL('http://127.0.0.1:'+server.address().port+'/music','',options);
}
const song=(source,cover='')=>'<li class="song-card" data-source="'+source+'" data-id="9" data-artist="Ada" data-name="River" data-cover="'+cover+'" data-duration="152"></li>';
const catalogFor=client=>createCatalog({getClient:()=>client,remember:()=>{},info:({title,source})=>({title,source})});

test('online lyrics retain translations and remove word clocks without introducing extra seek targets',async t=>{
  const calls=[];
  const client=await resolver(t,(p,res,path)=>{
    calls.push([path,p.get('source'),p.get('format')]);
    if(p.get('id')==='empty')return res.end('[00:00.00]纯音乐 / 无歌词');
    if(p.get('id')==='plain')return res.end('Untimed text\nTwo lines');
    if(p.get('format')==='line')return res.end('[00:02.00]One example');
    res.end('[offset:500]\n[00:02.00][00:02.15]One [00:02.40]example[00:02.90]\n[00:02.00]一个[00:02.40]例子[00:02.80]\n[00:03.125]Next');
  });
  for(const source of ['qq','netease','kugou','kuwo']){
    const text=await client.lyrics({source,remoteId:'demo',id:source},signal);
    assert.equal(text,'[offset:500]\n[00:02.00]One example\n[00:02.00]一个例子\n[00:03.125]Next');
  }
  assert.equal(await client.lyrics({source:'migu',id:'other',remoteId:'demo'},signal),'[00:02.00]One example');
  assert.deepEqual(calls.map(c=>c[2]),['auto','auto','auto','auto','line']);
  assert(calls.every(([path])=>path==='lyric'));
  assert.equal(await client.lyrics({source:'qq',id:'missing',remoteId:'empty'},signal),'');
  assert.equal(await client.lyrics({source:'qq',id:'plain',remoteId:'plain'},signal),'Untimed text\nTwo lines');
});

test('lyric refusals keep safe retry windows without exposing platform login errors',async t=>{
  const client=await resolver(t,(p,res)=>{
    const [code,after]=p.get('id').split('|');
    res.writeHead(Number(code),after?{'Retry-After':after}:{}).end('private detail');
  });
  const read=(source,remoteId)=>client.lyrics({source,id:source,remoteId},signal);
  await assert.rejects(read('qq','401'),e=>!e.status&&!e.message.includes('private'));
  for(const [source,id,status,ms] of [
    ['qq','429',429,30000],['netease','503|invalid',503,30000],['kugou','429|0',429,2000],
    ['kuwo','403|86400',503,3600000],['migu','503|'+new Date(Date.now()+50000).toUTCString(),503,50000]
  ])await assert.rejects(read(source,id),e=>e.status===status&&!e.message.includes('private')&&
    (source==='migu'?e.retryAfter>45000&&e.retryAfter<=ms:e.retryAfter===ms));
});

test('supplemental lyrics release their slot even when the browser cannot cancel',async t=>{
  let calls=0;
  const client=await resolver(t,(_,res)=>{
    calls++;
    if(calls===1)res.write('partial');
    const timer=setTimeout(()=>res.end('done'),650);
    res.once('close',()=>clearTimeout(timer));
  });
  const pool={lyrics:0,get:()=>client};
  const read=query=>serveMedia({},null,'lyrics',{id:'s-a',source:'qq',remoteId:'demo'},
    {personal:true,pool,signal,params:new URLSearchParams(query),json:(_,result)=>result});
  for(const invalid of ['','-1','0','1.5','3801','1e3']){
    await assert.rejects(read('supplementMs='+invalid),{status:400});
  }
  assert.equal(calls,0);
  await assert.rejects(read('supplementMs=250'),err=>['TimeoutError','AbortError'].includes(err.name));
  assert.equal(pool.lyrics,0);
  assert.deepEqual(await read(''),{source:'qq',lrc:'done'});
  assert.equal(calls,2);
});

test('a socket reset is a lyric timeout only when its deadline has elapsed',async t=>{
  const reset=Object.assign(Error('aborted'),{code:'ECONNRESET'});
  const client=new MusicDL('http://localhost/music','',{socket:'fixture',transport:async(_,url,{signal})=>
    new Response(new ReadableStream({start(controller){
      controller.enqueue(Buffer.from('partial'));
      if(url.searchParams.get('id')==='reset')controller.error(reset);
      else signal.addEventListener('abort',()=>controller.error(reset),{once:true});
    }}))
  });
  const keepAlive=setTimeout(()=>{},2000);
  t.after(()=>clearTimeout(keepAlive));
  const read=remoteId=>client.lyrics({id:remoteId,source:'qq',remoteId},signal,50);
  await assert.rejects(read('reset'),e=>e===reset);
  await assert.rejects(read('stalled'),{name:'TimeoutError'});
});

function resetResponse(status,headers){
  return new Response(new ReadableStream({start(c){c.error(Object.assign(Error('aborted'),{code:'ECONNRESET'}))}}),
    {status,headers});
}
for(const kind of ['lyrics','audio'])test(`${kind} keeps a rate limit when the refused body has already reset`,async()=>{
  const client=new MusicDL('http://localhost/music','',{socket:'fixture',fallback:false,retryTransient:true,
    transport:async()=>resetResponse(429,{'retry-after':'60'})});
  if(kind==='lyrics')await assert.rejects(client.lyrics(track,signal),{status:429,retryAfter:60000});
  else{
    const trace={info:{},ref:'abc123abc123'};
    await assert.rejects(client.stream(track,null,signal,false,null,trace));
    assert.equal(client.details(track).reason,'limited');
    assert.equal(trace.info.retryAfter,60000);
    assert.equal(trace.info.noRetry,true);
  }
});

test('a reset gateway error body still permits exactly one private QQ retry',async()=>{
  let calls=0;
  const client=new MusicDL('http://localhost/music','',{socket:'fixture',fallback:false,retryTransient:true,
    transport:async()=>++calls===1?resetResponse(502):new Response('ready',{headers:{'content-type':'audio/mpeg'}})});
  assert.equal(await (await client.stream(track,null,signal)).text(),'ready');
  assert.equal(calls,2);
});
for(const [status,reason] of [[200,'invalid'],[404,'missing']])test(`a reset ${status} text body cannot override the QQ response headers`,async()=>{
  let calls=0;
  const trace={info:{},ref:'abc123abc123'};
  const client=new MusicDL('http://localhost/music','',{socket:'fixture',fallback:false,retryTransient:true,
    transport:async()=>{calls++;return resetResponse(status,{'content-type':'text/plain','content-length':'17'})}});
  await assert.rejects(client.stream(track,null,signal,false,null,trace));
  assert.equal(calls,1);
  assert.equal(trace.info.reason,reason);
});

test('a reset body cannot turn an out-of-range response or HEAD into a gateway error',async()=>{
  for(const [method,status] of [['GET',416],['HEAD',206]]){
    const res=new ServerResponse({method});
    const range=status===416?'bytes */80':'bytes 0-3/80';
    await relay(resetResponse(status,{'content-range':range,'content-length':'4'}),res,method==='HEAD');
    assert.equal(res.statusCode,status);
    assert.equal(res.getHeader('content-range'),range);
    assert.equal(res.getHeader('content-length'),status===416?undefined:'4');
    assert.equal(res.writableEnded,true);
  }
});

test('lyric backoff follows the actual provider across quality settings and stays local to one profile',async t=>{
  let calls=0;
  const client=await resolver(t,(_,res)=>{
    if(++calls===1)return res.writeHead(429,{'Retry-After':'60'}).end();
    res.end('ok');
  });
  const pools=sources({upstream:'http://localhost:1/music',ownerUpstream:client.base});
  const read=(pool,source,query='')=>pool.get(new URLSearchParams(query)).lyrics({source,id:source,remoteId:'demo'},signal);
  await assert.rejects(read(pools.owner,'qq'),{status:429});
  await assert.rejects(read(pools.owner,'qq','quality=standard'),e=>e.status===429&&e.retryAfter>55000);
  assert.equal(calls,1);
  assert.equal(await read(pools.owner,'kuwo'),'ok');
  assert.equal(await client.lyrics({source:'qq',id:'qq',remoteId:'demo'},signal),'ok');
  pools.owner.reset();
  assert.equal(await read(pools.owner,'qq'),'ok');
});

test('a stalled Kugou search leaves the other providers available within the same deadline',async t=>{
  const calls=[];
  let open=0,peak=0;
  const client=await resolver(t,(p,res)=>{
    const names=p.getAll('sources');calls.push(names);
    peak=Math.max(peak,++open);res.once('close',()=>open--);
    if(names.includes('kugou'))return;
    setTimeout(()=>res.end(names.map(name=>song(name)).join('')),10);
  });
  const result=await catalogFor(client).explore(new URLSearchParams({q:'River',op:'search'}));
  assert.equal(result.tracks.length,1);
  assert.deepEqual(result.tracks[0].variants.map(t=>t.source),result.sources.filter(s=>s!=='kugou'));
  assert.deepEqual(result.warnings,['酷狗音乐 暂时无法连接。']);
  assert.equal(calls.length,result.sources.length);
  assert.ok(calls.every(names=>names.length===1));
  assert.ok(peak>1&&peak<=6);
});

test('album and playlist search isolate provider errors and cancellation stops queued work',async t=>{
  let count=0;
  const started=Promise.withResolvers();
  const client=await resolver(t,(p,res)=>{
    if(p.get('q')==='cancel'){
      if(++count===6)started.resolve();
      return;
    }
    const source=p.get('sources');
    if(source==='kugou')return res.writeHead(502).end();
    res.end('<button data-source="'+source+'" data-content-type="'+p.get('type')+'" data-name="River" data-external-id="9"></button>');
  });
  const catalog=catalogFor(client);
  for(const type of ['album','playlist']){
    const r=await catalog.explore(new URLSearchParams({q:'River',type}));
    assert.deepEqual(r.items.map(i=>i.source),r.sources.filter(s=>s!=='kugou'));
    assert.deepEqual(r.warnings,['酷狗音乐 暂时无法连接。']);
  }
  const ctl=new AbortController();
  const pending=catalog.explore(new URLSearchParams({q:'cancel'}),ctl.signal);
  await Promise.race([started.promise,new Promise(resolve=>setTimeout(resolve,1500).unref())]);ctl.abort();
  await assert.rejects(pending,{name:'AbortError'});assert.equal(count,6);
});

const track={id:'s-one',source:'qq',remoteId:'1',artist:'Ada',title:'River',duration:152};
test('a QQ miss can use the current profile’s exact search result without another lookup',async t=>{
  const requests=[],hits=[];
  let browsing=true;
  const client=await resolver(t,(p,res,path)=>{
    const source=p.get('sources')||p.get('source');
    if(browsing)return res.end(['qq','kuwo','netease'].includes(source)?
      song(source).replace('152',source==='netease'?'156':'152'):'没有找到');
    requests.push(path==='search'?'search':source);
    if(path==='search')return res.end('没有找到');
    if(source==='qq')return res.writeHead(404,{'content-type':'text/plain','content-length':17}).end('Failed to get URL');
    res.writeHead(200,{'content-type':'audio/mpeg'}).end(source);
  },{retryTransient:true,priority:'auto'});
  const catalog=createCatalog({getClient:()=>client,remember:t=>hits.push(t),info:t=>t});
  await catalog.explore(new URLSearchParams({q:'River'}));browsing=false;
  const qq=hits.find(t=>t.source==='qq');
  const take=n=>({...qq,id:qq.id+'@'+n,originalId:qq.id});
  assert.equal(await (await client.stream(take('fresh'),null,signal)).text(),'kuwo');
  assert.deepEqual(requests,['qq','kuwo']);
  requests.length=0;
  await assert.rejects(client.stream({...take('edit'),title:'River (Live)'},null,signal));
  assert.deepEqual(requests,['qq','search','search']);
  const other=new MusicDL(client.base,'',{retryTransient:true,priority:'auto'});
  requests.length=0;await assert.rejects(other.stream(take('other'),null,signal));
  assert.deepEqual(requests,['qq','search','search']);
});
test('a failed QQ fallback search does not repeat a busy provider for the title-only pass',async()=>{
  const seen=[];
  const client=new MusicDL('http://localhost/music','',{retryTransient:true,socket:'fixture',priority:'auto',transport:async(_,u)=>{
    const p=u.searchParams,source=p.get('sources');
    if(!source)return p.get('source')==='qq'?new Response(null,{status:404}):new Response('ready',{headers:{'content-type':'audio/mpeg'}});
    seen.push([source,p.get('q')]);
    if(source==='netease')return new Response(null,{status:429,headers:{'retry-after':'60'}});
    if(source==='kugou')throw Error('disconnected');
    return new Response(p.get('q')==='River'?song('kuwo'):'没有找到');
  }});
  assert.equal(await (await client.stream(track,null,signal)).text(),'ready');
  assert.deepEqual(seen.filter(([,q])=>q==='River'),[['kuwo','River']]);
});
test('a busy alternate is skipped for the rest of the current playback resolution',async()=>{
  for(const status of [429,503]){
    const seen=[];
    const client=new MusicDL('http://localhost/music','',{retryTransient:true,socket:'fixture',priority:'auto',transport:async(_,u)=>{
      const p=u.searchParams,source=p.get('sources');
      if(source){
        seen.push([source,p.get('q')]);
        return new Response(source==='netease'?song(source)+song(source).replace('id="9"','id="10"'):'没有找到');
      }
      seen.push([p.get('source'),'stream']);
      if(p.get('source')==='qq')return new Response(null,{status:404});
      return new Response(null,{status,headers:status===503?{'retry-after':'6'}:{}});
    }});
    await assert.rejects(client.stream(track,null,signal));
    assert.deepEqual(seen.filter(([s])=>s==='netease'),[['netease','River Ada'],['netease','stream']]);
  }
});
test('an unrelated stalled provider cannot block a healthy title-only QQ match',async()=>{
  const seen=[];
  let cancelled=false;
  const client=new MusicDL('http://localhost/music','',{retryTransient:true,socket:'fixture',priority:'auto',transport:async(_,u,init)=>{
    const p=u.searchParams,source=p.get('sources');
    if(!source)return p.get('source')==='qq'?new Response(null,{status:404}):new Response('ready',{headers:{'content-type':'audio/mpeg'}});
    seen.push([source,p.get('q')]);
    if(source==='kugou')return new Promise((_,reject)=>init.signal.addEventListener('abort',()=>{
      cancelled=true;reject(init.signal.reason);
    },{once:true}));
    return new Response(source==='kuwo'&&p.get('q')==='River'?song(source):'没有找到');
  }});
  const timer=setTimeout(()=>{},2000);
  try{
    assert.equal(await (await client.stream(track,null,AbortSignal.timeout(1700))).text(),'ready');
    assert.equal(cancelled,true);
    assert.deepEqual(seen.filter(([s])=>s==='kugou'),[['kugou','River Ada']]);
  }finally{clearTimeout(timer)}
});
test('slow private QQ can yield to a verified full alternative before its deadline, never on a locked source',async t=>{
  const log=[],dropped=Promise.withResolvers();
  let phase='slow';
  const client=await resolver(t,(p,res,path,req)=>{
    const source=p.get('source');log.push([phase,path,source]);
    if(path==='search')return res.end(song('kuwo'));
    if(source==='qq'&&phase==='slow'){
      res.on('close',()=>dropped.resolve());return;
    }
    res.writeHead(200,{'content-type':'audio/mpeg'}).end(source);
  },{retryTransient:true,firstByteMs:1150,alternateDelayMs:90});
  const first=await client.stream(track,null,AbortSignal.timeout(770));
  assert.equal(await first.text(),'kuwo');
  await Promise.race([dropped.promise,new Promise((_,reject)=>setTimeout(()=>reject(Error('orphaned QQ request')),400).unref())]);
  assert.equal(client.active(track).source,'kuwo');
  phase='fast';
  const again={...track,id:'another'};
  assert.equal(await (await client.stream(again,null,signal)).text(),'qq');
  await new Promise(done=>setTimeout(done,135));
  assert.equal(log.filter(r=>r[0]==='fast').length,1,'healthy original needs no match request');
  const locked=await resolver(t,(p,res,path)=>{log.push(['locked',path]);if(path==='search')res.end(song('kuwo'))},
    {fallback:false,retryTransient:true,firstByteMs:220,alternateDelayMs:48});
  await assert.rejects(locked.stream(track,null,signal));
  assert.deepEqual(log.filter(r=>r[0]==='locked'),[['locked','download']]);
});
test('a mismatched first range or an erroneous 416 cannot win against playable audio',async t=>{
 for(const range of ['bytes 11-14/2000','bytes 0-1/2000','bytes 0-4/2000',null,'qq416','bytes 0-3/2000']){
   const ready=Promise.withResolvers();
   const client=await resolver(t,async(p,res,path)=>{
     if(path==='search')return res.end(song('kuwo'));
     const main=p.get('source')==='qq';
     if(main)await ready.promise;else ready.resolve();
     if(range==='qq416'&&main)return res.writeHead(416,{'content-range':'bytes */2000'}).end();
     if(main||range==='qq416')await new Promise(done=>setTimeout(done,45));
     if(res.destroyed)return;
     const span=main||range==='qq416'?'bytes 0-3/2000':range;
     res.writeHead(206,{'content-type':'audio/mpeg','content-length':'4',...(span?{'content-range':span}:{})}).end(main?'main':'alt1');
   },{retryTransient:true,firstByteMs:1200,alternateDelayMs:30});
   const result=await client.stream(track,'bytes=0-3',AbortSignal.timeout(2000));
   const main=range!=='qq416'&&range!=='bytes 0-3/2000';
   assert.equal(result.status,206);assert.equal(await result.text(),main?'main':'alt1',range);
   assert.equal(client.active(track).source,main?'qq':'kuwo');
 }
});
test('a delayed QQ winner keeps its own stream, and pending alternate lookups stop on user cancellation',async t=>{
  for(const mode of ['no match','slow spare','user cancel','preferred']){
    const seen=[],spare=Promise.withResolvers(),release=Promise.withResolvers(),cancelled=Promise.withResolvers();
    const ctl=new AbortController();
    const client=await resolver(t,async(p,res,path,req)=>{
      if(path==='search'){
        seen.push('search');spare.resolve();
        if(mode==='user cancel'){res.once('close',()=>cancelled.resolve());return}
        return res.end(mode==='no match'?'没有找到':song('kuwo'));
      }
      seen.push(p.get('source'));
      if(p.get('source')==='qq'){
        await release.promise;
        if(!res.destroyed)res.writeHead(200,{'content-type':'audio/mpeg'}).end('original');
        return;
      }
      res.once('close',()=>cancelled.resolve());
      res.writeHead(200,{'content-type':'audio/mpeg'});res.flushHeaders();
    },{retryTransient:true,firstByteMs:1400,alternateDelayMs:55,priority:mode==='preferred'?'qq':'auto'});
    const promise=client.stream(track,null,ctl.signal);
    if(mode==='preferred')await new Promise(done=>setTimeout(done,140));
    else{
      await Promise.race([spare.promise,new Promise((_,reject)=>setTimeout(()=>reject(Error('backup never started')),650).unref())]);
      await new Promise(done=>setTimeout(done,40));
    }
    if(mode==='user cancel')ctl.abort();
    release.resolve();
    if(ctl.signal.aborted)await assert.rejects(promise,{name:'AbortError'});
    else assert.equal(await (await promise).text(),'original');
    if(['user cancel','slow spare'].includes(mode))
      await Promise.race([cancelled.promise,new Promise((_,reject)=>setTimeout(()=>reject(Error('spare leaked')),480).unref())]);
    if(mode==='preferred')assert.deepEqual(seen,['qq']);
    if(mode==='slow spare')assert(seen.includes('kuwo'));
    assert.equal(client.active(track).source,'qq');
  }
});
test('temporary QQ failures retry once with the same profile, tier and range',async t=>{
  const seen=[];
  const client=await resolver(t,(p,res,path,req)=>{
    seen.push([path,p.get('source'),p.get('quality'),req.headers.range]);
    if(seen.length===1)return res.writeHead(502).end();
    res.writeHead(206,{'content-type':'audio/mpeg','content-range':'bytes 0-3/8000'}).end('song');
  },{quality:'lossless',fallback:false,retryTransient:true});
  assert.equal(await (await client.stream(track,'bytes=0-3',signal)).text(),'song');
  assert.deepEqual(seen,Array(2).fill(['download','qq','lossless','bytes=0-3']));
  for(const code of [401,403,404,416,429,503]){
    let requests=0;
    const d=await resolver(t,(_,res)=>{requests++;res.writeHead(code,{'retry-after':'60'}).end()},{fallback:false,retryTransient:true});
    if(code===416)assert.equal((await d.stream(track,'bytes=0-3',signal)).status,416);
    else await assert.rejects(d.stream(track,'bytes=0-3',signal));
    assert.equal(requests,1);
  }
});
test('a private QQ play recovers from a stuck first request before headers or before audio, within the original deadline',async t=>{
  for(const headers of [false,true]){
    const seen=[],closed=Promise.withResolvers(),trace={info:{}};
    const client=await resolver(t,(p,res,path,req)=>{
      seen.push([path,p.get('source'),p.get('quality'),req.headers.range]);
      if(seen.length===1){
        res.on('close',closed.resolve);
        if(headers){res.writeHead(206,{'content-type':'audio/mpeg','content-range':'bytes 0-3/8000'});res.flushHeaders()}
        return;
      }
      res.writeHead(206,{'content-type':'audio/mpeg','content-range':'bytes 0-3/8000'}).end('song');
    },{firstByteMs:1250,retryTransient:true,fallback:false,quality:'lossless'});
    const response=await client.stream(track,'bytes=0-3',AbortSignal.timeout(1900),false,null,trace);
    assert.equal(await response.text(),'song');
    await Promise.race([closed.promise,new Promise((_,reject)=>setTimeout(()=>reject(Error('stuck request leaked')),400).unref())]);
    assert.deepEqual(seen,Array(2).fill(['download','qq','lossless','bytes=0-3']));
    assert.equal(trace.info.reason,'timeout');assert.equal(trace.info.retried,true);
    assert.equal(trace.info.phase,headers?'body':'headers');
  }
});
test('a slow but working QQ resolver keeps its first request until its normal header deadline',async t=>{
  let calls=0;
  const client=await resolver(t,(_,res)=>{
    calls++;
    setTimeout(()=>{if(!res.destroyed)res.writeHead(200,{'content-type':'audio/mpeg'}).end('song')},820).unref();
  },{retryTransient:true,firstByteMs:1200,fallback:false});
  assert.equal(await (await client.stream(track,null,signal)).text(),'song');
  assert.equal(calls,1);
});
test('private QQ reports address resolution, a missing track, denial and rate limits separately without replay',async t=>{
  for(const [status,body,reason] of [[404,'Failed to get URL','resolve'],[404,'Other failure msg','missing'],[401,'','denied'],[403,'','denied'],[429,'','limited'],[503,'','upstream']]){
    let requests=0;
    const client=await resolver(t,(_,res)=>{
      requests++;
      res.writeHead(status,{'content-type':'text/plain; charset=utf-8','content-length':Buffer.byteLength(body),'retry-after':'31'}).end(body);
    },{retryTransient:true,fallback:false});
    const trace={info:{},ref:'abc123abc123'};
    await assert.rejects(client.stream(track,null,signal,false,null,trace));
    assert.equal(requests,1);assert.equal(trace.info.upstream,status);assert.equal(client.details(track).reason,reason);
    assert.doesNotMatch(JSON.stringify([trace,client.details(track)]),/Failed to get URL|Other failure/);
  }
});
test('QQ can lose the connection after headers but before the first continuation byte',async t=>{
  const seen=[];
  const client=await resolver(t,(p,res,path,req)=>{
    const range=req.headers.range;
    seen.push([path,p.get('source'),p.get('quality'),range]);
    res.writeHead(206,{'content-type':'audio/mpeg','content-range':`bytes ${range.slice(6)}/8000`,'content-length':4});
    if(seen.length===2){res.flushHeaders();setTimeout(()=>res.destroy(),30);return}
    res.end(seen.length===1?'song':'next');
  },{quality:'lossless',fallback:false,retryTransient:true});
  const take={...track,originalId:track.id,id:track.id+'@read'};
  assert.equal(await (await client.stream(take,'bytes=0-3',signal)).text(),'song');
  assert.equal(await (await client.stream(take,'bytes=4-7',signal)).text(),'next');
  assert.deepEqual(seen.slice(1),Array(2).fill(['download','qq','lossless','bytes=4-7']));
  assert.equal(client.details(take).restart,undefined);
});
test('a stalled QQ continuation retries inside one deadline without timing out the winning body',async t=>{
  const seen=[],closed=Promise.withResolvers();
  const client=await resolver(t,(p,res,path,req)=>{
    const range=req.headers.range;
    seen.push([path,p.get('source'),range]);
    res.writeHead(206,{'content-type':'audio/mpeg','content-range':`bytes ${range.slice(6)}/8000`,'content-length':4});
    if(seen.length===1)return res.end('song');
    if(seen.length===2){res.once('close',closed.resolve);res.flushHeaders();return}
    res.write('ne');setTimeout(()=>res.end('xt'),550);
  },{firstByteMs:950,retryTransient:true,fallback:false});
  const take={...track,originalId:track.id,id:track.id+'@stalled'};
  assert.equal(await (await client.stream(take,'bytes=0-3',signal)).text(),'song');
  const response=await client.stream(take,'bytes=4-7',signal);
  await Promise.race([closed.promise,new Promise((_,reject)=>setTimeout(()=>reject(Error('stalled read still open')),400).unref())]);
  assert.equal(await response.text(),'next');
  assert.deepEqual(seen.slice(1),Array(2).fill(['download','qq','bytes=4-7']));
});
test('an established range must never splice in another recording or a changed file',async t=>{
  let mode='start',searches=0;
  const d=await resolver(t,(p,res,path,req)=>{
    if(path==='search'){searches++;return res.end(song('kuwo'))}
    if(p.get('source')==='qq'&&mode==='offline')return res.writeHead(404).end();
    const prefix=req.headers.range==='bytes=0-3';
    const range=mode==='shift'||prefix?'0-3':'30-33';
    const total=mode==='resize'?9000:8000;
    res.writeHead(206,{'content-type':mode==='format'?'audio/flac':'audio/mpeg','content-range':'bytes '+range+'/'+total}).end('song');
  });
  for(const value of ['offline','shift','resize','format']){
    mode='start';
    await (await d.stream(track,'bytes=0-3',signal,'manual',value)).text();
    mode=value;
    await assert.rejects(d.stream(track,'bytes=30-33',signal));
    assert.equal(!!d.details(track).restart,value!=='offline');
    assert.equal(d.active(track).source,'qq');
    assert.equal(searches,0);
  }
});
test('a second read at byte zero, a stale 416 and a truncated partial reply cannot change an established file',async t=>{
  const item={...track,id:track.id+'@one',originalId:track.id};
  let mode='start',lookups=0;
  const client=await resolver(t,(p,res,path,req)=>{
    if(path==='search'){lookups++;return res.end(song('kuwo'))}
    if(mode==='offline'&&p.get('source')==='qq')return res.writeHead(404).end();
    if(mode==='stale'||mode==='beyond')return res.writeHead(416,{'content-range':mode==='stale'?'bytes */20':'bytes */80'}).end();
    const where=req.headers.range.startsWith('bytes=0-')?'0-3':'30-33';
    res.writeHead(206,{'content-type':'audio/mpeg','content-range':'bytes '+where+'/80','content-length':mode==='truncated'?'1':'4'}).end(mode==='truncated'?'x':'song');
  });
  for(const kind of ['offline','truncated','stale','beyond']){
    mode='start';
    await (await client.stream(item,'bytes=0-3',signal,'manual',kind)).text();
    mode=kind;
    if(kind==='beyond'){
      assert.equal((await client.stream(item,'bytes=90-99',signal)).status,416);
      assert(!client.details(item).restart);
    }else{
      await assert.rejects(client.stream(item,kind==='offline'?'bytes=0-':'bytes=30-33',signal));
      assert.equal(!!client.details(item).restart,kind!=='offline');
    }
    assert.equal(lookups,0);
  }
});
test('QQ fallback matches exact multi-artist credits but never another edit, short cut or artist',async t=>{
  let requests=0;
  const client=await resolver(t,(p,res,path)=>{
    if(path==='search'){
      if(p.get('q')!=='River Ada Tim')return res.end('没有找到');
      const card=(name,artist,id,duration)=>'<li class="song-card" data-source="kuwo" data-name="'+name+'" data-id="'+id+'" data-artist="'+artist+'" data-duration="'+duration+'"></li>';
      return res.end(card('River (Live)','Tim、Ada','live',152)+card('River','Tim','solo',152)+card('River','Tim、Ada','edit',157)+card('River','Tim、Ada','full',153));
    }
    if(p.get('source')==='qq')return res.writeHead(404).end();
    requests++;res.writeHead(200,{'content-type':'audio/mpeg'}).end(p.get('id'));
  });
  assert.equal(await (await client.stream({...track,artist:'Ada / Tim'},null,signal)).text(),'full');
  assert.equal(requests,1);
});
test('a working exact substitute starts without waiting for an unrelated slow platform',async t=>{
  const blocked=Promise.withResolvers(),seen=[];
  const client=new MusicDL('http://localhost/music','',{socket:'fixture',priority:'auto',transport:async(_,u,init)=>{
    const p=u.searchParams,source=p.get('sources')||p.get('source');
    if(u.pathname.endsWith('/search')){
      seen.push(source);
      if(source==='kugou')return new Promise((_,reject)=>{
        init.signal.addEventListener('abort',()=>{blocked.resolve();reject(init.signal.reason)},{once:true});
      });
      return new Response(source==='kuwo'?song('kuwo'):'没有找到');
    }
    return source==='qq'?new Response(null,{status:404}):new Response('alternative',{headers:{'content-type':'audio/mpeg'}});
  }});
  const response=await client.stream(track,undefined,AbortSignal.timeout(1700));
  assert.equal(await response.text(),'alternative');assert.equal(client.active(track).source,'kuwo');
  await Promise.race([blocked.promise,new Promise((_,reject)=>setTimeout(()=>reject(Error('search not cancelled')),350).unref())]);
  assert.deepEqual(seen.sort(),['kugou','kuwo','netease']);
});
test('same-song playback on two devices keeps separate renditions and their own subsequent ranges',async t=>{
  let available=false;
  const client=await resolver(t,(p,res,path,req)=>{
    if(path==='search')return res.end(song('kuwo'));
    const qq=p.get('source')==='qq';
    if(qq&&!available)return res.writeHead(404).end();
    const from=req.headers.range==='bytes=0-1'?0:10;
    res.writeHead(206,{'content-type':'audio/mpeg','content-range':'bytes '+from+'-'+(from+1)+'/'+(qq?9000:8000)}).end(qq?'QQ':'KW');
  });
  const pool={get:()=>client,audio:0};
  const site=createServer(async(req,res)=>{
    const params=new URL(req.url,'http://localhost').searchParams;
    try{await serveMedia(req,res,'audio',track,{personal:true,pool,params,signal})}
    catch{res.writeHead(502).end()}
  });
  site.listen(0,'127.0.0.1');await once(site,'listening');
  t.after(()=>{site.closeAllConnections();site.close()});
  const get=async(take,range='0-1')=>(await fetch('http://127.0.0.1:'+site.address().port+'/?take='+take,{headers:{range:'bytes='+range}})).text();
  assert.equal(await get('desktop'),'KW');available=true;
  assert.equal(await get('phone'),'QQ');
  assert.deepEqual(await Promise.all([get('desktop','10-11'),get('phone','10-11')]),['KW','QQ']);
});
test('an explicit source switch can recover while automatic repeats stay in cooldown',async t=>{
  const calls=[];
  let healthy=false;
  const client=await resolver(t,(p,res,path)=>{
    calls.push(path);
    if(path==='search')return res.end(healthy?song('kuwo'):'没有找到');
    if(healthy&&p.get('source')==='kuwo')return res.writeHead(200,{'content-type':'audio/mpeg'}).end('alternate');
    res.writeHead(404).end();
  });
  await assert.rejects(client.stream(track,undefined,signal));
  const failed=calls.length;
  assert.equal(client.details(track).failed,true);
  healthy=true;
  await assert.rejects(client.stream(track,'bytes=0-1',signal));
  assert.equal(calls.length,failed);
  const response=await client.stream(track,undefined,signal,true);
  assert.equal(await response.text(),'alternate');
  assert.equal(client.details(track).failed,false);
  assert.equal(client.details(track).source,'kuwo');
});

test('a new manual replay revisits the original, while ranges keep the chosen rendition',async t=>{
  let available='kuwo';
  const client=await resolver(t,(p,res,path)=>{
    if(path==='search')return res.end(song('kuwo'));
    if(p.get('source')!==available)return res.writeHead(404).end();
    res.writeHead(200,{'content-type':'audio/mpeg'}).end(available);
  });
  const pool={audio:0,get:()=>client};
  const site=createServer(async(req,res)=>{
    const params=new URL(req.url,'http://localhost').searchParams;
    try{await serveMedia(req,res,'audio',track,{personal:true,pool,params,signal})}
    catch{res.writeHead(502).end()}
  });
  site.listen(0,'127.0.0.1');await once(site,'listening');
  t.after(()=>{site.closeAllConnections();site.close()});
  const base='http://127.0.0.1:'+site.address().port+'/audio?retry=manual&retryId=';
  const get=async id=>(await fetch(base+id,{headers:{range:'bytes=12-'}})).text();
  assert.equal(await get('first'),'kuwo');
  available='qq';
  assert.equal(await get('first'),'');
  assert.equal(await get('second'),'qq');
  assert.equal(client.details(track).source,'qq');
});

test('preview-only downloads do not ask for a binding, and mixed batches keep authorized full tracks',async t=>{
  const service=downloads(()=>true);
  t.after(()=>service.close());
  const tracks=new Map([
    ['s-preview',{source:'qq',preview:true}],['s-spotify',{source:'spotify'}],
    ['s-apple',{source:'apple'}],['s-unbound',{source:'kuwo'}],['s-full',track]
  ]);
  const context={sid:'test',library:{lookup:id=>tracks.get(id)},
    accounts:{boundSources:async()=>new Map([['spotify','test'],['qq','available']])}};
  const prepare=(...ids)=>service.prepare({ids},context,signal);
  for(const id of ['s-preview','s-spotify','s-apple']){
    await assert.rejects(prepare(id),error=>error.status===403&&/试听/.test(error.message)&&!/连接/.test(error.message));
  }
  await assert.rejects(prepare('s-preview','s-unbound'),{status:403,message:/连接.*平台账号/});
  const job=await prepare(...tracks.keys());
  assert.equal(job.count,1);
  assert.equal(job.skipped,4);
});

test('a late disconnect from the previous stream keeps a newer Range refusal intact',async t=>{
  let first,calls=0;
  const client=await resolver(t,(_,res)=>{
    if(++calls>1)return res.writeHead(429,{'retry-after':'60'}).end();
    first=res;res.writeHead(206,{'content-type':'audio/mpeg','content-length':100,'content-range':'bytes 0-99/100'});
    res.write('first');
  },{fallback:false,retryTransient:true});
  const pool={audio:0,get:()=>client},started=Promise.withResolvers();
  const read=range=>{
    const res=new Writable({write(chunk,encoding,next){started.resolve();next()}});
    res.setHeader=()=>{};
    return serveMedia({method:'GET',headers:{range}},res,'audio',track,{personal:true,pool,signal,
      params:new URLSearchParams('take=one'),trace:{info:{},ref:'aabbccddeeff',started(){},finish(){}}});
  };
  const pending=assert.rejects(read('bytes=0-'));
  await started.promise;await assert.rejects(read('bytes=5-'));
  first.destroy();await pending;
  const active=client.details({...track,id:track.id+'@one',originalId:track.id});
  assert.equal(active.noRetry,true);assert.equal(active.reason,'limited');assert(!active.restart);
  await assert.rejects(read('bytes=5-'));assert.equal(calls,2);
});

test('a QQ Range rejection honors Retry-After on automatic reads, including nonzero switch requests',async t=>{
 let now=Date.now();t.mock.method(Date,'now',()=>now);
 for(const useDate of [false,true]){
   const header=useDate?new Date(now+60000).toUTCString():'60';
   let requests=0;
   const d=await resolver(t,(_,res,path,req)=>{
     requests++;if(requests===2)return res.writeHead(429,{'retry-after':header}).end();
     res.writeHead(206,{'content-type':'audio/mpeg','content-range':`bytes ${req.headers.range.slice(6)}/80`}).end('test');
   },{retryTransient:true});
   const item={...track,id:'s-take@one',originalId:'s-take'};
   await (await d.stream(item,'bytes=0-3',signal)).text();
   await assert.rejects(d.stream(item,'bytes=4-7',signal));
   await assert.rejects(d.stream(item,'bytes=4-7',signal,true));
   now+=55000;await assert.rejects(d.stream(item,'bytes=4-7',signal));
   assert.equal(requests,2);
   now+=6000;
   assert.equal(await (await d.stream(item,'bytes=4-7',signal)).text(),'test');
   assert.equal(requests,3);
 }
});
test('automatic retries of a refused take wait for its reported cooldown, but manual play remains available',async t=>{
  let now=Date.now(),calls=0;
  t.mock.method(Date,'now',()=>now);
  const client=await resolver(t,(_,res)=>{calls++;res.writeHead(404,{'content-type':'text/plain','content-length':17}).end('Failed to get URL')},
    {fallback:false,retryTransient:true});
  const item={...track,id:track.id+'@1',originalId:track.id};
  const attempt=retry=>client.stream(item,'bytes=0-',signal,retry,'clicked',{info:{},ref:'abcdefabcdef'});
  await assert.rejects(attempt(false));now+=2200;
  assert(client.details(item).noRetry);
  await assert.rejects(attempt(false));assert.equal(calls,1);
  await assert.rejects(attempt('manual'));assert.equal(calls,2);
  now+=31000;await assert.rejects(attempt(false));assert.equal(calls,3);
});
test('automatic media retries resume after the brief duplicate-request cooldown',async t=>{
  let now=Date.now(),attempts=0;
  t.mock.method(Date,'now',()=>now);
  const client=await resolver(t,(p,res)=>{
    if(!attempts++)return res.writeHead(404).end();
    res.writeHead(200,{'content-type':'audio/mpeg'}).end('recovered');
  },{fallback:false});
  await assert.rejects(client.stream(track,undefined,signal));
  now+=1000;
  await assert.rejects(client.stream(track,'bytes=0-',signal));
  now+=1001;
  assert.equal(await (await client.stream(track,undefined,signal)).text(),'recovered');
  assert.equal(attempts,2);
});

test('manual replay probes the selected source immediately with fallback disabled, only for a member',async t=>{
  let healthy=false;
  const client=await resolver(t,(p,res,path)=>{
    if(!healthy||path!=='download'||p.get('source')!=='qq')return res.writeHead(404).end();
    res.writeHead(200,{'content-type':'audio/mpeg'}).end('restored');
  },{fallback:false});
  const pool={audio:0,get:()=>client,requireAnonymous:async()=>{}};
  const site=createServer(async(req,res)=>{
    const params=new URL(req.url,'http://localhost').searchParams;
    try{await serveMedia(req,res,'audio',track,{personal:params.get('scope')==='owner',pool,params,signal})}
    catch{res.writeHead(502).end()}
  });
  site.listen(0,'127.0.0.1');await once(site,'listening');
  t.after(()=>{site.closeAllConnections();site.close()});
  const base='http://127.0.0.1:'+site.address().port+'/api/audio/s-one?fallback=0&';
  assert.equal((await fetch(base+'scope=owner')).status,502);
  healthy=true;
  assert.equal((await fetch(base+'scope=guest&retry=manual')).status,502);
  assert.equal((await fetch(base+'scope=owner&retry=unknown')).status,502);
  assert.equal(await (await fetch(base+'scope=owner&retry=manual')).text(),'restored');
  assert.equal(client.details(track).failed,false);
});

test('share text trims trailing punctuation and routes Spotify URIs through upstream HTTP link detection',async t=>{
  const received=[];
  const client=await resolver(t,(p,res)=>{
    received.push(p.get('q'));
    res.end(song(p.get('sources')));
  });
  const catalog=catalogFor(client);
  for(const [op,q,canonical] of [
    ['link','分享 (https://music.163.com/#/playlist?id=12345).','https://music.163.com/#/playlist?id=12345'],
    ['search',"Song [https://music.163.com/#/song?id=67]',;!",'https://music.163.com/#/song?id=67'],
    ['link','专辑（spotify:album:aB123）。','https://open.spotify.com/album/aB123'],
    ['search','spotify:playlist:Pl412','https://open.spotify.com/playlist/Pl412'],
    ['link','Track (SPOTIFY:track:920kB)!','https://open.spotify.com/track/920kB']
  ]){
    const result=await catalog.explore(new URLSearchParams({op,q,short:'0'}));
    assert.equal(received.at(-1),canonical);
    assert.equal(result.tracks[0].title,'River');
  }
  for(const q of ['spotify:artist:abc','spotify:track:aa/bb','spotify:track:track123?token=private','spotify:album:']){
    await assert.rejects(catalog.explore(new URLSearchParams({op:'link',q})),{status:400});
  }
  assert.equal(received.length,5);
});

test('CRC-protected MP3 frames and 64-bit movie durations retain short-preview protection',async t=>{
  let bytes=Buffer.alloc(80),mime='audio/mpeg';
  const client=await resolver(t,(p,res)=>{
    res.writeHead(200,{'content-type':mime,'content-disposition':'attachment; filename="fixture"'});
    res.end(bytes);
  },{fallback:false,short:false});
  for(const [tag,protection,mono] of [['Xing',0,false],['Info',0,true],['Xing',1,false]]){
    bytes.fill(0);bytes.set([0xff,0xfa|protection,0x90,mono?0xc0:0]);
    const pos=(mono?21:36)+(protection?0:2);
    bytes.write(tag,pos);bytes.writeUInt32BE(1,pos+4);bytes.writeUInt32BE(1148,pos+8);
    await assert.rejects(client.download(track,signal),{status:403});
  }
  mime='audio/mp4';
  bytes.fill(0);bytes.write('ftyp',4);bytes.write('mvhd',28);
  bytes[32]=1;bytes.writeUInt32BE(100_000_000,52);
  bytes.writeBigUInt64BE(0xffffffffn,56);
  await assert.rejects(client.download(track,signal),{status:403});
  bytes.writeBigUInt64BE(0xffffffffffffffffn,56);
  await (await client.stream(track,undefined,signal)).arrayBuffer();
  assert.equal(client.details(track).observedDuration,undefined);
  assert.equal(client.details(track).preview,false);
});

test('covers retain only public Jamendo identity and bounded NetEase sizing on approved image hosts',async t=>{
  const urls=[];
  const client=await resolver(t,(p,res)=>{urls.push(p.get('url'));res.end()});
  const original='https://usercontent.jamendo.com/?type=album&id=12345&width=300';
  const image='https://p1.music.126.net/xx.jpg';
  for(const [raw,want] of [
    [original+'&token=fixture#hidden',original],
    [image+'?param=300y300&auth=fixture',image+'?param=300y300'],
    [image,image+'?param=300y300'],
    [image+'?param=1920y1920',image+'?param=300y300'],
    [image+'?param=90y90#fragment',image+'?param=90y90']
  ]){
    await (await client.cover({source:'netease',image:raw},signal)).text();
    assert.equal(urls.at(-1),want);
  }
  for(const host of ['127.net','netease.com','tencentmusic.com','bdstatic.com','bdimg.com','douyinstatic.com','bytecdn.cn','bytecdntp.com']){
    const value='https://p1.'+host+'/a.jpg';
    assert.ok(safeCover(value).startsWith(value));
    assert.equal(safeCover('https://'+host+'.example.invalid/a.jpg'),'');
    assert.equal(safeCover('https://'+host+'@example.invalid/a.jpg'),'');
    assert.equal(safeCover('https://p1.'+host+':8443/a.jpg'),'');
  }
});

test('unvisited signed images are dropped at their own deadlines and a reset retires late writes',t=>{
  const now=1700000000000;
  t.mock.timers.enable({apis:['Date','setTimeout'],now});
  const pool=sources({upstream:'http://127.0.0.1:1/',ownerUpstream:'http://127.0.0.1:2/'}).owner;
  const cache=pool.get(new URLSearchParams()).coverSignatures;
  const signed=(id,extra='')=>providerCover('https://p3.byteimg.com/'+id+'.jpg?x-signature=sample'+extra,'soda',cache);
  const long=signed(1),short=signed(2,'&x-expires=1700000005');
  assert.equal(cache.size,2);
  t.mock.timers.tick(5001);
  assert.equal(cache.has(short),false);assert(cache.has(long));
  t.mock.timers.tick(895000);
  assert.equal(cache.size,0);
  signed(3);
  pool.reset();signed(4);
  assert.equal(cache.size,0);
});

test('signed Soda images stay transient, isolated between profiles and valid across playback preferences',async t=>{
  const covers=[];
  let now=Date.now();
  t.mock.method(Date,'now',()=>now);
  const base='https://p3.byteimg.com/item.jpg';
  const signed=base+'?x-expires='+Math.floor((now+30000)/1000)+'&x-signature=fixture%2Bunique%3D';
  const resolverImage=signed+'&token=hidden&user_id=private#fragment';
  const guest=await resolver(t,(p,res)=>res.end());
  const owner=await resolver(t,(p,res,path)=>{
    if(path==='cover_proxy'){
      covers.push(p.get('url'));return res.writeHead(200,{'content-type':'image/jpeg'}).end('image');
    }
    if(p.get('type')==='album'){
      return res.end('<button data-source="soda" data-content-type="album" data-name="River" data-external-id="9" data-cover="'+resolverImage+'"></button>');
    }
    res.end(song('soda',resolverImage));
  });
  const pool=()=>sources({upstream:guest.base,ownerUpstream:owner.base}).owner;
  const first=pool(),second=pool(),normal=new URLSearchParams(),records=[];
  const catalog=createCatalog({getClient:p=>first.get(p),remember:x=>records.push(x),info:({title})=>({title})});
  const query=new URLSearchParams({q:'River',source:'soda',quality:'standard'});
  const results=await catalog.explore(query);
  assert.equal(records[0].image,base);
  assert.doesNotMatch(JSON.stringify([records,results]),/x-signature|unique|hidden|private|fragment/);
  const folder=await mkdtemp(join(tmpdir(),'dm-cover-'));
  t.after(()=>rm(folder,{recursive:true,force:true}));
  const library=openLibrary(folder,false),id=records[0].id;
  library.remember(records[0]);library.listen(id);library.editTrack({id,action:'save'});
  for(const file of ['library.json','recent.json']){
    const json=await readFile(join(folder,file),'utf8');
    assert.ok(json.includes(base));
    assert.doesNotMatch(json,/x-signature|unique|hidden|private|fragment/);
  }
  assert.doesNotMatch(JSON.stringify(library.snapshot(true)),/byteimg|unique|signature/);
  const load=async p=>{
    await (await p.get(normal).cover(records[0],signal)).text();
    return covers.at(-1);
  };
  assert.equal(await load(first),signed);
  assert.equal(await load(second),base);
  now+=31000;
  assert.equal(await load(first),base);
  now-=31000;
  query.set('type','album');
  const albums=await catalog.explore(query);
  assert.doesNotMatch(JSON.stringify(albums),/byteimg|unique|signature/);
  await (await catalog.cover(albums.items[0].id,signal)).text();
  assert.equal(covers.at(-1),signed);
  first.reset();assert.equal(await load(first),base);
});

test('active FLAC quality uses its stream header, never the nominal bitrate or the requested tier',async t=>{
  const prefix=Buffer.alloc(42);prefix.write('fLaC');prefix[4]=128;prefix[7]=34;
  const client=await resolver(t,(p,res)=>{
    res.writeHead(200,{'content-type':'audio/flac'});res.end(prefix);
  },{quality:'auto',fallback:false,short:false});
  for(const [sampleRate,bits,expected] of [[44100,16,'lossless'],[96000,24,'hires'],[44100,24,'lossless']]){
    prefix.writeBigUInt64BE((BigInt(sampleRate)<<44n)|(1n<<41n)|(BigInt(bits-1)<<36n)|BigInt(sampleRate*120),18);
    const item={...track,id:'s-flac-'+bits+'-'+sampleRate,source:'netease'};
    await (await client.stream(item,undefined,signal)).arrayBuffer();
    assert.equal(client.details(item).observedQuality,expected);
  }
});

test('reported quality uses only compatible provider tiers and rejects ambiguous rates',async()=>{
  const {qualityFromRate}=await import('../src/music-rules.mjs');
  assert.equal(qualityFromRate('bilibili',192),'high');
  assert.equal(qualityFromRate('soda',64),'standard');
  assert.equal(qualityFromRate('soda',128),'higher');
  assert.equal(qualityFromRate('qq',192),undefined);
  assert.equal(qualityFromRate('qq',256),undefined);
  assert.equal(qualityFromRate('netease',192),'higher');
  assert.equal(qualityFromRate('qq',320),'high');
  assert.equal(qualityFromRate('spotify',128),undefined);
});
