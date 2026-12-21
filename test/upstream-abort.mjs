// Node 22 can lose fetch cancellation after response headers and GC. Exercise
// the real loopback transport, including the socket, not a mocked fetch().
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {Writable} from 'node:stream';
import {setTimeout as delay} from 'node:timers/promises';
import {MusicDL,smallText,relay} from '../src/upstream.mjs';
if(!global.gc)throw Error('Run with node --expose-gc test/upstream-abort.mjs');
const closed=new Set();
const server=createServer((req,res)=>{
  if(req.url.includes('id=blocked')){
    const block=Buffer.alloc(65536,65);
    res.writeHead(206,{'content-type':'audio/mpeg'});
    res.once('close',()=>closed.add('blocked'));
    let chunks=0;
    function send(){
      while(!res.destroyed&&chunks++<384){
        if(!res.write(block)){res.once('drain',send);return}
      }
    }
    return send();
  }
  const name=new URL(req.url,'http://localhost').pathname.split('/').pop();
  const healthy=name==='download'&&req.url.includes('id=good');
  res.writeHead(200,{'content-type':name==='download'?'audio/mpeg':'text/plain'});
  if(healthy)res.write('first');
  else res.flushHeaders();
  // Bound the failure case, even if the runtime ignores every abort.
  const timer=setTimeout(()=>res.end(healthy?'last':'too late'),healthy?550:1800);
  for(const ms of [35,70,105])setTimeout(()=>global.gc(),ms);
  res.once('close',()=>{clearTimeout(timer);if(!res.writableEnded)closed.add(name)});
});
server.listen(0,'127.0.0.1');await once(server,'listening');
try{
  const dl=new MusicDL('http://127.0.0.1:'+server.address().port+'/music','',{firstByteMs:300,fallback:false});
  const track={id:'s-one',remoteId:'stall',source:'qq',title:'Cloud',artist:'Test',duration:180,extra:{}};
  const start=performance.now();
  await assert.rejects(dl.stream(track,undefined,AbortSignal.timeout(1200)),/source unavailable/);
  const first=Math.round(performance.now()-start);
  const ctl=new AbortController();
  const info=await dl.request('metadata',{},ctl.signal);
  setTimeout(()=>ctl.abort(),300);
  await assert.rejects(smallText(info,512000),{name:'AbortError'});
  const audio=await dl.stream({...track,id:'s-two',remoteId:'good'},undefined,AbortSignal.timeout(2400));
  assert.equal(await audio.text(),'firstlast');
  for(let i=0;i<20&&closed.size<2;i++)await delay(20);
  assert.deepEqual(closed,new Set(['metadata','download']));
  console.log('post-header GC: two cancelled sockets, healthy stream intact, first byte timeout',first,'ms');
  // A stalled consumer can keep a transform write pending during abort.
  // Check the upstream socket rather than only observing the pipeline error.
  const stop=new AbortController(),ready=Promise.withResolvers();
  const response=await dl.stream({...track,id:'s-three',remoteId:'blocked'},'bytes=0-',stop.signal);
  const sink=new Writable({highWaterMark:8192,write(){ready.resolve()}});
  sink.setHeader=()=>{};
  const result=assert.rejects(relay(response,sink,false,false,stop.signal),{name:'AbortError'});
  await Promise.race([ready.promise,delay(2000,null,{ref:false}).then(()=>assert.fail('no first write'))]);
  for(let i=0;i<3;i++){await delay(35);global.gc()}
  stop.abort();await result;
  for(let i=0;i<60&&!closed.has('blocked');i++)await delay(20);
  assert(closed.has('blocked'),'backpressure must not keep the upstream socket alive');
  console.log('cancelled a stalled consumer and closed its upstream socket');
}finally{server.closeAllConnections();server.close()}
