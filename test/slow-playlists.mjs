// Real wall-clock deadline check, separate from the quick unit suite.
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {MusicDL} from '../src/upstream.mjs';
import {createCatalog} from '../src/catalog.mjs';
const delay=Number(process.env.DELAY_MS||16600);
const item=s=>'<button data-name="Collection" data-external-id="123" data-content-type="playlist" data-source="'+s+'"></button>';
const server=createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  if(url.pathname==='/music/cookies')return res.end('{"qq":"fixture"}');
  if(url.pathname!=='/music/user_playlists'||url.searchParams.get('sources')!=='qq')return res.writeHead(400).end();
  const timeout=setTimeout(()=>res.end(item('qq')),delay);
  res.on('close',()=>clearTimeout(timeout));
});
server.listen(0,'127.0.0.1');await once(server,'listening');
try{
  const client=new MusicDL('http://127.0.0.1:'+server.address().port+'/music','');
  const catalog=createCatalog({getClient:()=>client,remember(){},info:t=>t});
  const started=performance.now();
  const result=await catalog.explore(new URLSearchParams({op:'mine',source:'all'}));
  const ms=Math.round(performance.now()-started);
  assert.deepEqual(result.items.map(t=>t.source),['qq']);
  assert(ms>=delay-50&&ms<delay+3500);
  console.log('successful slow personal playlist',ms,'ms');
}finally{server.closeAllConnections();server.close()}
