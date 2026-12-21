// Node 22 can lose fetch cancellation after response headers and GC. Exercise
// the real loopback transport, including the socket, not a mocked fetch().
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {setTimeout as delay} from 'node:timers/promises';
import {MusicDL,smallText} from '../src/upstream.mjs';
if(!global.gc)throw Error('Run with node --expose-gc test/upstream-abort.mjs');
const closed=new Set();
const server=createServer((req,res)=>{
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
}finally{server.closeAllConnections();server.close()}
