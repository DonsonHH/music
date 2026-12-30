import test from 'node:test';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {MusicDL} from '../src/upstream.mjs';
import {allowedTrack,createCatalog} from '../src/catalog.mjs';

const signal=new AbortController().signal;
const song=(source,id,title,duration=185,extra={},artist='Cora')=>
  '<li class="song-card" data-id="'+id+'" data-source="'+source+'" data-name="'+title+'" data-artist="'+artist+
  '" data-cover="https://i0.hdslb.com/pub.jpg?token=hidden" data-duration="'+duration+'" data-extra=\''+
  JSON.stringify(extra).replaceAll('"','&#34;')+'\'></li>';
const item=(source,id,type='playlist',title='Lake &amp; Shore')=>
  '<button type="button" data-name="'+title+'" data-external-id="'+id+'" data-creator="Cora" data-source="'+source+
  '" data-track-count="17" data-content-type="'+type+'" data-link="https://example.org/hidden" '+
  'data-cover="https://y.gtimg.cn/cover.jpg?token=hidden" onclick="importCollectionFromButton(this)"></button>';

function fixture(reply,{getBindings,lookup,profileId}={}){
  const calls=[],stored=[];
  const client={
    async request(path,params,abort){
      const p=new URLSearchParams(params);
      calls.push([path,p]);abort.throwIfAborted();
      return new Response(await reply(path,p,abort));
    },
    async cover(t){return new Response(t.image)}
  };
  const catalog=createCatalog({getClient:()=>client,getBindings,lookup,profileId,remember:t=>stored.push(t),
    info:({id,title,source,artist,duration,image})=>({id,title,source,artist,duration,cover:image?'/api/cover/'+id:'/art/radio.webp'})});
  return {calls,stored,catalog,explore:(params,abort=signal)=>catalog.explore(new URLSearchParams(params),abort)};
}
test('version and short preview filters are independent and keep normal titles and unknown durations',()=>{
  for(const title of ['Day (Live)','夜曲 Live','一路向北Live','Song Live','Day – Live at Wembley','夜曲（Remix）','Day - DEMO','夜曲现场版','夜曲 (Acoustic)']){
    assert.equal(allowedTrack({title,duration:120}),false,title);
    assert.equal(allowedTrack({title,duration:120},{clean:false}),true,title);
  }
  for(const title of ['Olive','Delivery','Demon','Alive','Live Forever','Live in the Moment','I Live in Paris','I Live for You','Cover Me','Live and Let Die']){
    assert.equal(allowedTrack({title,duration:60}),true,title);
  }
  assert.equal(allowedTrack({title:'Day',duration:0}),true);
  assert.equal(allowedTrack({title:'Day',duration:59}),false);
  assert.equal(allowedTrack({title:'Day',duration:59},{short:false}),true);
  assert.equal(allowedTrack({title:'Day',duration:210,preview:true}),false);
});
test('the default version filter hides DJ and tempo edits without treating ordinary opening words as suffixes',()=>{
  const edits=['夜曲DJ版','夜曲（ＤＪ舞曲版）','Day DJ','Day DJ Mix','Day – DJ Edit','Day [DJ Club Mix]',
    'Day Sped Up','Day-Sped-Up','Day (Sped Up Version)','Day Speed Up','夜曲Sped Up版',
    'Day Slowed','Day Slowed Down','Day Slowed + Reverb','Day (Slowed & Reverb)','Day - Slowed/Reverb',
    'Day Slowed Reverb','夜曲 (DJ阿明版)','Day (DJ Radio Edit)',
    'Day Nightcore','夜曲加速版','夜曲降速版','夜曲慢速版'];
  assert.deepEqual(edits.filter(title=>allowedTrack({title,duration:180})),[]);
  assert.ok(edits.every(title=>allowedTrack({title,duration:180},{clean:false})));
  for(const title of ['DJ','DJ Got Us Fallin’ In Love','DJ - Play My Song','DJ Snake','Django','DJ舞曲之夜',
    'Sped Up My Heart','Slowed Down the Clock','Nightcore Dreams','A Slowed Heart','The Adjective',
    'Dance (feat. DJ Snake)','Dance (with DJ Shadow)','Dance [ft. DJ Snake]','Dance - DJ Snake']){
    assert.equal(allowedTrack({title,duration:180}),true,title);
  }
});
test('aggregate search skips unreliable providers, explicit searches still reach them',async()=>{
  for(const type of ['song','album','playlist']){
    const f=fixture((_,p)=>type==='song'?song(p.get('sources'),'21','Lake'):item(p.get('sources'),'21',type));
    await f.explore({op:'search',q:'Lake',type,source:'all',short:'0'});
    const searched=f.calls.map(([,p])=>p.get('sources'));
    assert.ok(searched.includes('qq')&&searched.includes('netease')&&searched.includes('apple'));
    for(const source of ['soda','jamendo']){
      assert.ok(!searched.includes(source),source+' should be opt-in for '+type);
      const before=f.calls.length;
      await f.explore({op:'search',q:'Lake',type,source,short:'0'});
      assert.deepEqual(f.calls.slice(before).map(([,p])=>p.get('sources')),[source]);
    }
  }
});
test('a source search ranks the exact title first, filters previews, preserves only resolver identifiers',async()=>{
  const {calls,stored,explore}=fixture(()=>song('migu','3|2|ZQ','Falling Into You')+
    song('migu','4|2|ZQ','Falling',180,{copyright_id:'a12',content_id:4,format_type:'ZQ',resource_type:'2',url:'hidden',access_token:'hidden'})+
    song('migu','5|2|ZQ','Falling - Live')+song('migu','6|2|ZQ','Falling',222,{preview_only:'true'})+
    song('migu','7|2|ZQ','Falling',30));
  const result=await explore({op:'search',source:'migu',q:' Falling '});
  assert.equal(calls[0][0],'search');assert.deepEqual(calls[0][1].getAll('sources'),['migu']);
  assert.equal(calls[0][1].get('q'),'Falling');
  assert.deepEqual(result.tracks.map(t=>t.title),['Falling','Falling Into You']);
  assert.equal(result.filtered,3);assert.equal(stored.length,2);
  assert.deepEqual(stored[0].extra,{copyright_id:'a12',content_id:'4',format_type:'ZQ',resource_type:'2'});
  assert.equal(stored[0].image,'https://i0.hdslb.com/pub.jpg');assert(!JSON.stringify(result).includes('hidden'));
  const all=await explore({op:'search',source:'migu',q:'Falling',clean:'0',short:'0'});
  assert.equal(all.tracks.length,5);assert.equal(all.tracks.filter(t=>t.preview).length,1);
});
test('playlist display preferences survive refreshed handles without exposing a provider id or granting access',async()=>{
  let title='First';
  const make=profileId=>fixture(path=>path==='cookies'?'{"qq":"private"}':
    Array.from({length:63},(_,i)=>item('qq','remote-private-'+i,'playlist',title)).join(''),{profileId});
  const account=make('owner'),mine={op:'mine',source:'qq'};
  const original=await account.explore(mine);
  assert.equal(original.items.length,60);assert.equal(original.playlistCount,63);
  const {id,preferenceId}=original.items[0];
  assert.match(preferenceId,/^[a-f0-9]{32}$/);assert.notEqual(original.items[1].preferenceId,preferenceId);
  await assert.rejects(account.explore({op:'detail',id:preferenceId}),{status:404});
  account.catalog.reset();title='Renamed';
  const fresh=await account.explore({...mine,shelf:'120'});
  assert.equal(fresh.items.length,63);assert.equal(fresh.items[0].title,title);
  assert.equal(fresh.items[0].preferenceId,preferenceId);assert.notEqual(fresh.items[0].id,id);
  assert.notEqual((await make('member').explore(mine)).items[0].preferenceId,preferenceId);
  assert.doesNotMatch(JSON.stringify(fresh),/remote-private-|example\.org/);
  const last=await account.explore({...mine,shelf:61,page:2});
  assert.deepEqual(last.items,fresh.items.slice(61));assert.equal(last.more,false);
});
test('a stale personal playlist is revalidated by provider identity exactly once, never by title or after rebind',async t=>{
  let now=Date.now(),present=true;
  t.mock.method(Date,'now',()=>now);
  const f=fixture((path,p)=>{
    if(path==='cookies')return '{"qq":"private"}';
    if(path==='user_playlists')return item('qq','other')+(present?item('qq','old','playlist','Changed name'):'');
    if(path==='playlist'){
      assert.equal(p.get('id'),'old');
      return song('qq','104','First');
    }
    return assert.fail('unexpected provider request');
  });
  const first=await f.explore({op:'mine',source:'qq'});
  const id=first.items[1].id;
  now+=31*60*1000;
  const detail=()=>f.explore({op:'detail',id,source:'qq'});
  assert.equal((await detail()).tracks[0].title,'First');
  assert.equal((await detail()).tracks[0].title,'First');
  assert.equal(f.calls.filter(([path])=>path==='user_playlists').length,2);
  now+=31*60*1000;present=false;
  await assert.rejects(detail(),{status:404});
  assert.equal(f.calls.filter(([path])=>path==='playlist').length,1);
  present=true;f.catalog.reset();const n=f.calls.length;
  await assert.rejects(detail(),{status:404});assert.equal(f.calls.length,n);
});
test('Spotify outages and official preview-only results are not confused with zero matches',async()=>{
  const down=fixture(()=>'<div class="error-msg"><i></i>搜索失败: Spotify: anonymous Web Player unavailable https://example.org/hidden</div>');
  const a=await down.explore({op:'search',source:'spotify',q:'Lake'});
  assert.match(a.warnings.join(' '),/Spotify.*Web Player/);assert(!JSON.stringify(a).includes('hidden'));
  for(const source of ['spotify','apple']){
    const f=fixture(()=>song(source,'42','Lake',210));
    const result=await f.explore({op:'search',source,q:'Lake'});
    assert.equal(result.filtered,1);assert.equal(result.tracks.length,0);
    assert.match(result.warnings.join(' '),/试听/);
    const visible=await f.explore({op:'search',source,q:'Lake',short:'0'});
    assert.equal(visible.tracks[0].preview,true);
  }
});
test('requested audio quality is mapped only to a supported tier and kept separate from stream observations',async()=>{
  const tiers={apple:'preview',spotify:'preview',qq:'lossless',kuwo:'hires',migu:'hires',fivesing:'high',jamendo:'lossless',qianqian:'lossless',joox:'lossless',bilibili:'hires'};
  for(const [source,quality] of Object.entries(tiers)){
    const client=new MusicDL('http://localhost/music','',{quality:'hires',fallback:false,short:false});
    const track={source,id:'test',remoteId:'id',duration:200,title:'Lake',artist:'Cora'};
    client.request=async(path,p)=>{
      assert.equal(path,'download');assert.equal(p.quality,quality,source);
      return new Response('x',{headers:{'content-type':'audio/mpeg','content-length':'1'}});
    };
    await (await client.stream(track,undefined,signal)).text();
    const data=client.details(track);assert.equal(data.requestedQuality,'hires');
    assert.equal(data.selectedQuality,quality);assert.equal(data.format,'MP3');
    assert.equal(data.preview,quality==='preview');
  }
});

test('only native complete attachments can be downloaded and partial/error bodies are cancelled',async()=>{
  const t={id:'s-1',source:'netease',title:'Lake',artist:'Cora',duration:215,remoteId:'99',extra:{}};
  const client=new MusicDL('http://localhost/music','',{quality:'high'});
  const headers={'content-disposition':'attachment; filename="track.mp3"','content-type':'audio/mpeg','content-length':'1'};
  let calls=0,cancelled=0,reply;
  client.request=async(path,p,abort,requestHeaders)=>{
    calls++;assert.equal(path,'download');assert.equal(p.id,'99');assert.equal(p.source,'netease');
    assert(!p.stream&&!p.save_local&&!p.save&&!requestHeaders?.range);
    return reply();
  };
  assert.equal(await client.canDownload({...t,source:'apple'},signal),false);
  assert.equal(await client.canDownload({...t,source:'spotify'},signal),false);
  await assert.rejects(client.download({...t,preview:true},signal),{status:403});
  await assert.rejects(client.download({...t,source:'local'},signal),{status:403});
  assert.equal(calls,0);
  const invalid=[
    {headers:{...headers,'content-type':'text/html'}},
    {headers:{...headers,'content-range':'bytes 0-0/2'}},
    {headers:{...headers,'content-disposition':'inline'}},
    {headers:{...headers,'content-length':'0'}},
    {headers:{...headers,'x-content-duration':'30'}},
    {headers,status:206}
  ];
  for(const init of invalid){
    reply=()=>new Response(new ReadableStream({start(c){c.enqueue(Uint8Array.of(1))},cancel(){cancelled++}}),init);
    await assert.rejects(client.download(t,signal),{status:403});
  }
  assert.equal(cancelled,invalid.length);
  reply=()=>new Response('x',{headers});
  assert.equal(await (await client.download(t,signal)).text(),'x');
  assert.equal(calls,invalid.length+1);
});
test('VIP eligibility is separate from a confirmed preview and only applies to the current binding',async()=>{
  let granted=false,preview=false;
  const calls=[];
  const client=new MusicDL('http://localhost/music','',{fallback:false,short:true});
  client.request=async path=>{
    calls.push(path);
    if(path==='search')return new Response(song('soda','41','Member',213,{only_vip_playable:'true'})+
      song('soda','42','Sample',213,{only_vip_playable:'true',preview_only:'true'}));
    if(path==='inspect')return Response.json({valid:true,preview_only:preview});
    if(path==='download')return new Response('audio',{headers:{'content-type':'audio/mpeg','content-disposition':'attachment; filename="audio.mp3"'}});
    throw Error('unplanned request');
  };
  const stored=[];
  const catalog=createCatalog({getClient:()=>client,remember:t=>stored.push(t),info:t=>t,
    getBindings:async()=>new Map(granted?[['soda','grant']]:[])});
  const browse=short=>catalog.explore(new URLSearchParams({op:'search',source:'soda',q:'test',short}),signal);
  assert.deepEqual((await browse(1)).tracks,[]);
  assert.equal((await browse(0)).tracks[0].preview,true);
  granted=true;catalog.reset();
  const result=await browse(1);assert.equal(result.tracks.length,1);
  const t=stored.at(-1);assert.equal(t.title,'Member');assert.equal(t.preview,false);
  assert.equal(await (await client.download(t,signal)).text(),'audio');
  assert(calls.includes('inspect'));
  preview=true;
  await assert.rejects(client.download(t,signal),{status:403});
  await assert.rejects(client.stream(t,undefined,signal));
  assert.equal(calls.filter(p=>p==='download').length,1);
});
test('soda download requires an explicit successful non-preview inspection and never returns a signed link',async()=>{
  const client=new MusicDL('http://localhost/music','');
  const t={id:'s-1',source:'soda',remoteId:'123',title:'Lake',duration:200};
  const paths=[];
  client.request=async path=>{
    paths.push(path);return Response.json({valid:true,preview_only:true,url:'https://example.org/hidden'});
  };
  await assert.rejects(client.download(t,signal),{status:403});assert.deepEqual(paths,['inspect']);
});
test('mixed personal results keep both the remote playlist and liked recordings',async()=>{
  const f=fixture(path=>path==='cookies'?JSON.stringify({netease:'mock'}):item('netease','4')+song('netease','93','Day'));
  const result=await f.explore({op:'mine',source:'all'});
  assert.equal(result.items.length,1);assert.equal(result.tracks.length,1);
});
test('a slow personal fetch can be shared without cancelling another tab or mixing accounts',async()=>{
  const start=Promise.withResolvers(),done=Promise.withResolvers();
  let calls=0;
  const make=()=>createCatalog({getClient:()=>({async request(path,p,signal){
    if(path==='cookies')return Response.json({qq:'fixture'});
    ++calls;start.resolve();
    return Promise.race([done.promise.then(()=>new Response(item('qq','77'))),
      new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason),{once:true}))]);
  }}),remember(){},info:t=>t});
  const current=make(),other=make();
  const args=new URLSearchParams({op:'mine',source:'all'}),abort=new AbortController();
  const first=current.explore(args,abort.signal);
  await start.promise;
  const second=current.explore(args),peer=other.explore(args);
  await new Promise(resolve=>setImmediate(resolve));
  abort.abort();await assert.rejects(first,{name:'AbortError'});
  done.resolve();
  const [a,b]=await Promise.all([second,peer]);
  assert.equal(calls,2,'one upstream call per account');
  assert.equal(a.items.length,1);assert.equal(b.items.length,1);
  assert.notEqual(a.items[0].id,b.items[0].id);
});
test('a shared QQ outage reports the same upstream code to both callers and names the affected source',async()=>{
  let calls=0,multi=false;
  const catalog=createCatalog({getClient:()=>({async request(path,params){
    if(path==='cookies')return Response.json(multi?{qq:'one',netease:'two'}:{qq:'one'});
    if(params.get('sources')==='netease')return new Response(item('netease','4'));
    calls++;
    await delay(30);
    return new Response('sensitive upstream text',{status:503});
  }}),remember(){},info:t=>t});
  const params=new URLSearchParams({op:'mine',source:'all'}),first={},second={};
  const results=await Promise.allSettled([catalog.explore(params,signal,first),catalog.explore(params,signal,second)]);
  assert(results.every(r=>r.reason?.status===502));assert.equal(calls,1);
  for(const event of [first,second]){assert.equal(event.source,'qq');assert.equal(event.upstream,503);assert.equal(event.kind,'response')}
  multi=true;
  const info={};const value=await catalog.explore(params,signal,info);
  assert.equal(value.items.length,1);assert.equal(info.source,'qq');
  assert.deepEqual(info.failedSources,['qq']);assert.equal(info.kind,'partial');
  assert(!JSON.stringify(info).includes('sensitive'));
  const repeated={};
  const cached=await catalog.explore(params,signal,repeated);
  assert.equal(calls,2);assert.equal(cached.warnings.length,1);
  assert.equal(repeated.kind,'partial');assert.deepEqual(repeated.failedSources,['qq']);
  assert.equal(repeated.source,'qq');assert.equal(repeated.upstream,503);
  assert.equal(repeated.cached,true);assert.equal(cached.diagnostics,undefined);
});
test('the last consumer of a pending personal fetch releases the connection and reset invalidates it',async()=>{
  let calls=0,closed=0;
  const catalog=createCatalog({getClient:()=>({async request(path,params,signal){
    if(path==='cookies')return Response.json({qq:'fixture'});
    calls++;
    return new Promise((_,reject)=>signal.addEventListener('abort',()=>{closed++;reject(signal.reason)},{once:true}));
  }}),remember(){},info:t=>t});
  const args=new URLSearchParams({op:'mine'}),abort=new AbortController();
  const first=catalog.explore(args,abort.signal);
  await new Promise(resolve=>setImmediate(resolve));
  abort.abort();await assert.rejects(first,{name:'AbortError'});
  assert.equal(closed,1);
  const next=catalog.explore(args);await new Promise(resolve=>setImmediate(resolve));
  catalog.reset();await assert.rejects(next,{status:409});
  assert.equal(calls,2);assert.equal(closed,2);
});
test('a failed personal source does not mask other linked platforms and retry recovers it',async()=>{
  let unavailable=true;
  const f=fixture((path,p)=>{
    if(path==='cookies')return JSON.stringify({qq:'private',netease:'private'});
    if(p.getAll('sources').includes('qq')&&unavailable)throw Error('provider busy');
    return p.getAll('sources').map(source=>item(source,'4')).join('');
  });
  const partial=await f.explore({op:'mine',source:'all'});
  assert.deepEqual(partial.items.map(x=>x.source),['netease']);
  assert.equal(partial.warnings.length,1);assert.match(partial.warnings[0],/QQ/);
  unavailable=false;
  const full=await f.explore({op:'mine',source:'all',retry:1});
  assert.deepEqual(full.items.map(x=>x.source),['netease','qq']);
  assert.deepEqual(full.warnings,[]);
});
test('unknown catalog duration does not excuse a measured 30 second preview during playback or download',async()=>{
  const client=new MusicDL('http://localhost/music','',{short:true,fallback:false});
  const t={id:'s-example',source:'qq',remoteId:'64',title:'One',artist:'Test',duration:0};
  client.request=async()=>new Response('sample',{headers:{'content-type':'audio/mpeg',
    'content-disposition':'attachment; filename="track.mp3"','content-duration':'30'}});
  await assert.rejects(client.stream(t,undefined,signal));
  await assert.rejects(client.download(t,signal),{status:403});
});
test('same-title fallback includes the selected eligible provider while staying bounded',async()=>{
  const client=new MusicDL('http://localhost/music','',{priority:'migu'});
  const t={id:'s-example',source:'qq',remoteId:'64',title:'One',artist:'Test',duration:121};
  client.search=async(q,s,sources)=>{
    assert(sources.includes('migu'));assert(sources.length<=4);
    return [{...t,id:'s-other',source:'migu',remoteId:'65'}];
  };
  client.request=async(_,p)=>p.source==='qq'?new Response('',{status:404}):new Response('ok',{headers:{'content-type':'audio/mpeg'}});
  assert.equal(await (await client.stream(t,undefined,signal)).text(),'ok');
  assert.equal(client.active(t).source,'migu');
});
test('a chunk boundary cannot turn a 30-second sample into a full attachment',async()=>{
  const t={id:'s-short',source:'qq',remoteId:'42',title:'Rain',duration:213};
  const bytes=Buffer.alloc(72);bytes.write('ftyp',4);bytes.writeUInt32BE(48,24);
  bytes.write('mvhd',28);bytes.writeUInt32BE(1000,44);bytes.writeUInt32BE(30000,48);
  const client=new MusicDL('http://localhost/music','');
  client.request=async()=>new Response(new ReadableStream({start(c){
    c.enqueue(bytes.subarray(0,16));c.enqueue(bytes.subarray(16,49));c.enqueue(bytes.subarray(49));c.close();
  }}),{headers:{'content-type':'audio/mp4','content-disposition':'attachment; filename="rain.m4a"'}});
  await assert.rejects(client.download(t,signal),{status:403});
  bytes.writeUInt32BE(213000,48);
  assert.deepEqual(Buffer.from(await (await client.download(t,signal)).arrayBuffer()),bytes);
});
test('a measured short MP4 sample is rejected by default or marked as a preview when explicitly shown',async()=>{
  const t={id:'s-1',source:'qq',remoteId:'123',title:'Lake',duration:190};
  const body=Buffer.alloc(72);body.write('ftyp',4);body.writeUInt32BE(48,24);
  body.write('mvhd',28);body.writeUInt32BE(1000,44);body.writeUInt32BE(30000,48);
  for(const short of [false,true]){
    const client=new MusicDL('http://localhost/music','',{short,fallback:false});
    client.request=async()=>new Response(body,{headers:{'content-type':'audio/mp4'}});
    if(short)await assert.rejects(client.stream(t,undefined,signal));
    else{
      const stream=await client.stream(t,undefined,signal);
      assert.deepEqual(Buffer.from(await stream.arrayBuffer()),body);
      assert.equal(client.details(t).preview,true);assert.equal(client.details(t).observedDuration,30);
      assert.equal(await client.canDownload(t,signal),false);
    }
  }
});

test('playlist and album search expose opaque per-account handles, safe covers and complete detail pagination',async()=>{
  for(const type of ['playlist','album']){
    const f=fixture((path,p)=>{
      if(path==='search')return item('qq','secret-id',type);
      assert.equal(path,type);assert.equal(p.get('source'),'qq');assert.equal(p.get('id'),'secret-id');
      assert.equal(p.get('page_size'),'200');
      return song('qq','x'+p.get('page'),'Lake')+'<div class="pagination-bar" data-current-page="'+p.get('page')+'" data-total-pages="2">';
    });
    const result=await f.explore({op:'search',q:'Lake',type,source:'qq'});
    assert.equal(result.items.length,1);
    const entry=result.items[0];assert.equal(entry.type,type);assert.equal(entry.count,17);
    assert.equal(entry.title,'Lake & Shore');assert.equal(entry.cover,'/api/explore-cover/'+entry.id);
    assert.doesNotMatch(JSON.stringify(result),/secret-id|hidden|https?:\/\//);
    const other=fixture(()=>assert.fail('no cross-account requests allowed'));
    await assert.rejects(other.explore({op:'detail',id:entry.id}),{status:404});
    await assert.rejects(other.catalog.cover(entry.id,signal),{status:404});
    assert.equal(await (await f.catalog.cover(entry.id,signal)).text(),'https://y.gtimg.cn/cover.jpg');
    const a=await f.explore({op:'detail',id:entry.id});
    assert.equal(a.tracks.length,1);assert.equal(a.more,true);assert.equal(a.title,'Lake & Shore');
    const b=await f.explore({op:'detail',id:entry.id,page:2});
    assert.notEqual(b.tracks[0].id,a.tracks[0].id);assert.equal(b.more,false);
    f.catalog.reset();
    await assert.rejects(f.explore({op:'detail',id:entry.id}),{status:404});
    await assert.rejects(f.catalog.cover(entry.id,signal),{status:404});
  }
});
test('fallback ignores a short cut sharing the same title and artist',async()=>{
  const client=new MusicDL('http://localhost/music','',{});
  const original={id:'s-long',source:'qq',remoteId:'1',title:'North',artist:'Aria',duration:216};
  client.search=async()=>[{...original,source:'kuwo',remoteId:'2',id:'s-cut',duration:83}];
  client.request=async(_,p)=>p.source==='qq'?new Response('',{status:404}):new Response('cut',{headers:{'content-type':'audio/mpeg'}});
  await assert.rejects(client.stream(original,undefined,signal));
});
test('same numeric album and playlist IDs cannot share a detail cache entry',async()=>{
  const f=fixture((path,p)=>path==='search'?item('qq','42',p.get('type'),p.get('type')):song('qq',path,path));
  for(const type of ['playlist','album']){
    const found=await f.explore({op:'search',source:'qq',type,q:'42'});
    const result=await f.explore({op:'detail',id:found.items[0].id});
    assert.equal(result.title,type);assert.equal(result.tracks[0].title,type);
  }
});
test('an upstream error page cannot finish an incomplete multi-page collection',async()=>{
  const f=fixture((path,p)=>path==='search'?item('qq','123'):p.get('page')==='1'?
    song('qq','1','First')+'<div data-current-page="1" data-total-pages="2">':
    '<div class="error-msg">获取歌单失败</div>');
  const [playlist]=(await f.explore({op:'search',source:'qq',type:'playlist',q:'songs'})).items;
  const page=await f.explore({op:'detail',id:playlist.id});
  assert.equal(page.more,true);
  await assert.rejects(f.explore({op:'detail',id:playlist.id,page:2}),{status:502});
});
test('a partial page retry preserves working providers and asks only the failed ones until expiry',async t=>{
  t.mock.timers.enable({apis:['Date'],now:1700000000000});
  for(const op of ['search','categories','recommend','charts']){
    const calls=[];let recovered=false;
    const f=fixture((_path,p)=>{
      const source=p.get('sources');calls.push(source);
      if(!recovered&&source==='qq')throw Error('busy');
      if(recovered&&source!=='qq')throw Error('do not discard a successful source');
      if(op==='search')return song(source,'94',source);
      if(op==='categories')return '<a class="category-chip" href="/music/category_playlists?source='+source+'&amp;category_name=Pop&amp;category_id=13"></a>';
      if(op==='charts')return '<a class="toplist-card" href="/music/toplist_songs?source='+source+'&amp;toplist_name=Top&amp;toplist_id=94"></a>';
      return item(source,'94');
    });
    const params={op,source:'all',q:'Ocean',merge:0};
    const previous=await f.explore(params);
    assert.equal(previous.warnings.length,1,op);
    const rows=r=>op==='search'?r.tracks:r.items;
    assert(rows(previous).length>0,op);
    const total=calls.length;
    recovered=true;
    const retry=await f.explore({...params,retry:1});
    assert.deepEqual(calls.slice(total),['qq'],op);
    assert.deepEqual(retry.warnings,[]);
    assert.deepEqual(new Set(rows(retry).map(x=>x.source)),new Set([...rows(previous).map(x=>x.source),'qq']),op);
    t.mock.timers.tick(91000);
    const expired=await f.explore({...params,retry:1});
    assert.equal(calls.length,2*total+1);assert(expired.warnings.length);
  }
});
test('recovered pages that are empty or too large cannot expose the preceding partial cache',async()=>{
  for(const size of [0,1881]){
    let recovered=false;
    const f=fixture((_,p)=>{
      const source=p.get('sources');
      if(source==='qq'&&!recovered)return song('qq','999','Ocean')+'<div class="error-msg">busy</div>';
      if(!size)return '没有找到';
      const count=source==='qq'?401:['netease','kugou','migu','kuwo'].includes(source)?370:0;
      return Array.from({length:count},(_,i)=>song(source,String(4000+i),'Ocean')).join('')||'没有找到';
    });
    const params={op:'search',source:'all',q:'Ocean',merge:0};
    assert.equal((await f.explore(params)).warnings.length,1);
    recovered=true;assert.deepEqual((await f.explore({...params,retry:1})).warnings,[]);
    const next=await f.explore({...params,page:size?2:1});
    assert.deepEqual(next.warnings,[]);
    assert(size?next.tracks.some(t=>t.source==='qq'):!next.tracks.length);
  }
});
test('a late partial retry cannot replace a result another window just recovered',async()=>{
  let attempts=0;
  const started=Promise.withResolvers(),release=Promise.withResolvers();
  const f=fixture(async(_,p)=>{
    const source=p.get('sources');
    if(source==='qq'){
      attempts++;
      if(attempts===2){started.resolve();await release.promise}
      if(attempts<=1)return '<div class="error-msg">busy</div>';
      return song('qq','82','Sky');
    }
    return source==='kuwo'?song(source,'46','Ocean'):'没有找到';
  });
  const params={op:'search',q:'Ocean',merge:0};
  assert((await f.explore(params)).warnings.length);
  const slow=f.explore({...params,retry:1});await started.promise;
  try{assert.deepEqual((await f.explore({...params,retry:1})).warnings,[])}
  finally{release.reject(Error('old provider error'))}
  await slow;
  const latest=await f.explore(params);
  assert.deepEqual(latest.warnings,[]);assert.equal(latest.tracks.length,2);
});
test('a retry of a partial search really asks affected providers again',async()=>{
  let attempts=0;
  const f=fixture(()=>song('qq','64','Sea')+(++attempts===1?'<div class="error-msg">QQ音乐 超时</div>':''));
  const params={op:'search',source:'qq',q:'Sea'};
  assert.equal((await f.explore(params)).warnings.length,1);
  await f.explore(params);
  assert.equal(attempts,1);
  assert.deepEqual((await f.explore({...params,retry:1})).warnings,[]);
  assert.equal(attempts,2);
});
test('a provider category may contain an encoded HTML label inside its query, but its ID is opaque',async()=>{
  const f=fixture((path,p)=>{
    if(path==='playlist_categories')return '<a class="category-chip" href="/music/category_playlists?source=netease&amp;category_id=pop%26%2338%3B4&amp;category_name=R%26%2338%3BB"></a>';
    assert.equal(path,'category_playlists');
    assert.equal(p.get('category_id'),'pop&#38;4');
    return item('netease','998');
  });
  const {items:[entry]}=await f.explore({op:'categories',source:'netease'});
  assert.equal(entry.title,'R&B');
  await f.explore({op:'category',id:entry.id});
});

test('categories, all category, official chart and account playlists follow only the expected upstream routes',async()=>{
  const f=fixture((path,p)=>{
    switch(path){
      case 'cookies':return JSON.stringify({bilibili:'private-session'});
      case 'playlist_categories':return '<a class="category-chip is-hot" href="/music/category_playlists?category_name=Pop&amp;source=netease&amp;category_id=13"></a>'+
        '<a class="category-chip" href="/music/category_playlists?category_name=All&amp;source=netease"></a>';
      case 'category_playlists':assert.equal(p.get('source'),'netease');return item('netease','998');
      case 'toplists':return '<a class="toplist-card" href="/music/toplist_songs?source=apple&amp;toplist_id=most-played%3Asongs%3Acn&amp;toplist_name=Top+50&amp;track_count=50&amp;cover=https%3A%2F%2Fi.mzstatic.com%2Ffoo.jpg&amp;link=https%3A%2F%2Fhidden.test"></a>';
      case 'toplist_songs':assert.equal(p.get('toplist_id'),'most-played:songs:cn');assert.equal(p.has('link'),false);return song('apple','99','Lake');
      case 'recommend':return item('netease','77');
      case 'user_playlists':return p.getAll('sources').includes('bilibili')?item('bilibili','fav:53'):'<div class="category-panel"></div>';
      case 'playlist':assert.equal(p.get('id'),'fav:53');return song('bilibili','BV1a2C|45','Part one',92,{cid:'45',bvid:'BV1a2C'});
      default:assert.fail(path);
    }
  });
  const categories=await f.explore({op:'categories',source:'netease'});
  assert.equal(categories.items.length,2);
  for(const [i,item] of categories.items.entries()){
    assert.equal(item.type,'category');assert.equal((await f.explore({op:'category',id:item.id})).items[0].type,'playlist');
    assert.equal(f.calls.at(-1)[1].get('category_id'),i===0?'13':'');
  }
  const charts=await f.explore({op:'charts',source:'apple'}),chart=charts.items[0];
  assert.equal(chart.title,'Top 50');assert.equal(chart.type,'chart');assert.equal(chart.count,50);
  assert(!JSON.stringify(charts).includes('hidden'));
  const top=await f.explore({op:'chart',id:chart.id,short:0});assert.equal(top.tracks[0].title,'Lake');
  assert.equal((await f.explore({op:'recommend',source:'netease'})).items[0].source,'netease');
  const mine=await f.explore({op:'mine',source:'all'});
  assert.equal(mine.items[0].type,'folder');assert.equal(mine.items[0].source,'bilibili');
  const detail=await f.explore({op:'detail',id:mine.items[0].id});assert.equal(detail.tracks[0].title,'Part one');
  assert.deepEqual(f.stored.at(-1).extra,{cid:'45',bvid:'BV1a2C'});
  await assert.rejects(f.explore({op:'chart',id:mine.items[0].id}),{status:404});
});
test('pasted shares open public folders or tracks, reject arbitrary and nested URLs before upstream',async()=>{
  const f=fixture((path,p)=>{
    assert.equal(path,'search');assert.equal(p.get('type'),'song');
    const url=new URL(p.get('q'));
    if(url.hostname==='space.bilibili.com'&&!url.search)return item('bilibili','fav:1');
    if(url.hostname==='music.163.com')return song('netease','8','Lake');
    return song('bilibili','BV1a2C|45','Part one',92,{cid:45,bvid:'BV1a2C'});
  });
  const folders=await f.explore({op:'link',q:'分享 https://space.bilibili.com/123。'});
  assert.equal(folders.items[0].type,'folder');
  const tracks=await f.explore({op:'link',q:'https://space.bilibili.com/123/favlist?fid=456'});
  assert.equal(tracks.tracks[0].source,'bilibili');
  assert.equal((await f.explore({op:'search',q:'https://music.163.com/#/album?id=123'})).tracks[0].source,'netease');
  for(const q of ['http://127.0.0.1/admin','https://music.163.com.evil.test/123','https://not-a-host.test/?q=qq.com',
    'https://user@y.qq.com/album/1','https://y.qq.com:8443/playlist/73','https://music.163.com/?r=https%3A%2F%2Fexample.org',
    'https://open.spotify.com/track/x?access_token=hidden','https://evil.test/xxxhttps://y.qq.com/song/7','file:///etc/passwd','https://space.bilibili.com/12/favlist?fid=abc']){
    await assert.rejects(f.explore({op:'link',q}),{status:400},q);
  }
  assert.equal(f.calls.length,3);
});
test('a reset during an upstream call invalidates all results and prevents late profile writes',async()=>{
  const gate=Promise.withResolvers(),started=Promise.withResolvers(),f=fixture(async()=>{started.resolve();await gate.promise;return song('qq','id','Lake')});
  const pending=f.explore({op:'search',q:'Lake',source:'qq'});
  await started.promise;f.catalog.reset();gate.resolve();
  await assert.rejects(pending,{status:409});assert.deepEqual(f.stored,[]);
});
test('unsupported providers and invalid pages are rejected without contacting the service',async()=>{
  const f=fixture(()=>assert.fail('must not be called'));
  for(const params of [{op:'mine',source:'kuwo'},{op:'charts',source:'jamendo'},{op:'search',source:'local',q:'test'},
    {op:'search',source:'bilibili',type:'album',q:'test'},{op:'search',q:'x',page:-1},{op:'search',q:'x',page:1.5},{op:'__proto__'}]){
    await assert.rejects(f.explore(params),{status:400});
  }
  assert.equal(f.calls.length,0);
});
test('mine consults only this account and Spotify catalog credentials alone never authorize personal playlists',async()=>{
  const config={spotify:JSON.stringify({client_id:'abc',client_secret:'hidden'})};
  const f=fixture((path,p)=>{
    if(path==='cookies')return JSON.stringify(config);
    assert.equal(path,'user_playlists');assert.deepEqual(p.getAll('sources'),['spotify']);
    return item('spotify','888');
  });
  const empty=await f.explore({op:'mine',source:'all'});
  assert.equal(empty.connected,false);assert.deepEqual(empty.items,[]);assert.equal(f.calls.length,1);
  config.spotify=JSON.stringify({access_token:'hidden'});f.catalog.reset();
  const active=await f.explore({op:'mine',source:'all'});
  assert.equal(active.connected,true);assert.equal(active.items.length,1);assert(!JSON.stringify(active).includes('hidden'));
});

test('all-source song search groups performer sets, ranks variants and preserves individual saved identities',async()=>{
  const tracks={
    netease:song('netease','NE-original','Ｌａｋｅ！',180,{},'周杰伦/温岚').replace(/ data-cover="[^"]*"/,''),
    qq:song('qq','QQ-sample','Lake',184,{preview_only:true},'温岚、周杰伦')+
      song('qq','QQ-full','Lake',184,{},'温岚 feat. 周杰伦'),
    kugou:song('kugou','KG-short','Lake',183,{preview_only:true},'周杰伦 × 温岚')
  };
  const f=fixture((path,p)=>tracks[p.get('sources')]||'没有找到',{getBindings:async()=>new Map([['netease','private-rev']])});
  const params={q:'lake',type:'song',source:'all',short:0};
  const result=await f.explore(params);
  assert.equal(result.tracks.length,1);
  const [row]=result.tracks;
  assert.equal(row.source,'netease');
  assert.deepEqual(row.variants.map(v=>[v.source,v.bound,v.preview]),[['netease',true,false],['qq',false,false],['kugou',false,true]]);
  assert.equal(row.id,row.variants[0].id);
  assert.equal(row.variants[0].cover,'/art/radio.webp');
  assert.equal(row.cover,'/api/cover/'+row.variants[1].id);
  assert.deepEqual(f.stored.map(t=>t.remoteId),['NE-original','QQ-full','KG-short']);
  assert.ok(f.stored.every(t=>!('variants' in t)&&!('bound' in t)));
  assert.ok(row.variants.every(t=>!('variants' in t)));
  assert.doesNotMatch(JSON.stringify(result),/remoteId|NE-original|QQ-full|private-rev|hdslb|hidden/);
  const calls=f.calls.length;
  assert.equal((await f.explore({...params,priority:'qq'})).tracks[0].source,'qq');
  assert.equal((await f.explore({...params,priority:'kugou'})).tracks[0].source,'netease');
  const flat=await f.explore({...params,merge:0});
  assert.equal(flat.tracks.length,4);assert.ok(flat.tracks.every(t=>!t.variants));
  assert.equal(f.calls.length,calls);
  const one=await f.explore({...params,source:'qq'});
  assert.equal(one.tracks.length,2);assert.ok(one.tracks.every(t=>!t.variants));
});
test('recording search understands credits separated by commas without breaking comma-bearing stage names',async()=>{
  const names={netease:'周杰伦/温岚',qq:'温岚、周杰伦',kuwo:'周杰伦，温岚',kugou:'周杰伦, 温岚',migu:'周杰伦,温岚'};
  const other={netease:'Tyler, The Creator',qq:'Tyler the Creator',kuwo:'The Creator / Tyler',kugou:'Tyler, The Creator &amp; Frank Ocean',migu:'Frank Ocean、Tyler The Creator'};
  const f=fixture((_,p)=>{
    const s=p.get('sources');
    return names[s]?song(s,'1','屋顶',320,{},names[s])+song(s,'2','Test',230,{},other[s]):'没有找到';
  });
  const {tracks}=await f.explore({q:'屋顶'});
  assert.deepEqual(tracks.filter(t=>t.title==='屋顶').map(t=>t.variants.length),[5]);
  assert.deepEqual(tracks.filter(t=>t.title==='Test').map(t=>t.variants.length).sort(),[1,2,2]);
});
test('recording groups separate alternate edits, unknown performers and durations that only match a middle entry',async()=>{
  const versions=['天晴','天晴 (Live)','天晴（现场版）','天晴 DJ','天晴 - Remix','天晴 伴奏','天晴 纯音乐','天晴 Acoustic',
    '天晴 (翻唱)','天晴 Sped Up','天晴 Demo','天晴 (Live at Tokyo)','天晴 (Live at Wembley)'];
  const rows={
    netease:versions.map((name,i)=>song('netease','v'+i,name)).join('')+
      song('netease','1','Alive',180)+song('netease','2','One',180)+song('netease','3','Two',180,{},'未知歌手')+
      song('netease','4','Three',180,{},'Unknown Artist')+song('netease','5','Four',0,{},'Alan ft. Bess'),
    qq:song('qq','a','A (Live)',180)+song('qq','b','One',184)+song('qq','c','Two',180,{},'未知歌手')+
      song('qq','d','Three',180,{},'Unknown Artist')+song('qq','e','Four',185,{},'Bess &amp; Alan &amp; Alan'),
    kuwo:song('kuwo','a','One',188)+song('kuwo','b','Four',185,{},'Other'),
    kugou:song('kugou','a','A - Live',180)
  };
  const f=fixture((_,p)=>rows[p.get('sources')]||'没有找到');
  const {tracks}=await f.explore({q:'test',clean:0});
  const one=tracks.filter(t=>t.title==='One');
  const lengths=one.map(t=>t.variants.map(v=>v.duration).sort((a,b)=>a-b)).sort((a,b)=>a[0]-b[0]);
  assert.deepEqual(lengths,[[180,184],[188]]);
  for(const title of ['Two','Three'])assert.equal(tracks.filter(t=>t.title===title).length,2);
  assert.deepEqual(tracks.filter(t=>t.title==='Four').map(t=>t.variants.length).sort(),[1,2]);
  assert.equal(tracks.find(t=>t.title==='Alive').variants.length,1);
  assert.equal(tracks.find(t=>t.title==='A (Live)').variants.length,2);
  assert.ok(versions.every(title=>tracks.find(t=>t.title===title)?.variants.length===1));
});
test('a stalled binding lookup shares the match budget and never promotes a membership-only source',async()=>{
  let active=0,peak=0;
  const f=fixture(async(_,p)=>{
    peak=Math.max(peak,++active);
    await delay(5);active--;
    const source=p.get('sources');
    if(source==='qq')return song('qq','4','Lake');
    if(source==='soda')return song('soda','5','Lake',185,{only_vip_playable:true});
    return '没有找到';
  },{lookup:()=>({id:'s-seed',title:'Lake',artist:'Cora',duration:185,source:'kuwo'}),getBindings:async signal=>{
    peak=Math.max(peak,++active);
    try{await delay(10000,undefined,{signal})}finally{active--}
    return new Map([['soda','never']]);
  }});
  const result=await f.explore({op:'match',id:'s-seed'},AbortSignal.timeout(5500));
  assert.ok(peak<=6);assert.equal(active,0);
  assert.ok(f.calls.some(([,p])=>p.get('sources')==='soda'));
  assert.deepEqual(result.tracks.map(v=>[v.source,v.bound]),[['qq',false]]);
  assert.match(result.warnings.join(' '),/授权/);
});
test('merged pagination counts songs before slicing, remembers only the displayed candidates and rechecks permissions',async()=>{
  let bound='qq';
  const f=fixture((_,p)=>{
    const source=p.get('sources');
    if(!['qq','netease'].includes(source))return '没有找到';
    return Array.from({length:61},(_,i)=>song(source,String(i),'Lake '+i)).join('')+song(source,'filtered','Lake Live');
  },{getBindings:async()=>new Map([[bound,'revision']])});
  const first=await f.explore({q:'Lake'});
  assert.equal(first.filtered,2);assert.equal(first.more,true);
  assert.equal(first.tracks.length,60);assert.equal(f.stored.length,120);
  assert.ok(first.tracks.every(t=>t.source==='qq'&&t.variants.length===2));
  const count=f.calls.length;
  const last=await f.explore({q:'Lake',page:2});
  assert.equal(last.more,false);assert.equal(last.tracks.length,1);
  assert.equal(new Set([...first.tracks,...last.tracks].map(t=>t.title)).size,61);
  assert.equal(new Set(f.stored.map(t=>t.id)).size,122);
  bound='netease';
  const reordered=await f.explore({q:'Lake'});
  assert.equal(f.calls.length,count);assert.ok(reordered.tracks.every(t=>t.source==='netease'));
  assert.deepEqual(reordered.tracks.map(t=>t.title),first.tracks.map(t=>t.title));
});
test('a profile reset during ranking cannot publish a stale source or its binding',async()=>{
  const started=Promise.withResolvers(),release=Promise.withResolvers();
  const f=fixture((_,p)=>song(p.get('sources'),'123','Lake'),{getBindings:async()=>{
    started.resolve();await release.promise;return new Map([['qq','old']]);
  }});
  const pending=f.explore({q:'Lake'});
  await started.promise;
  f.catalog.reset();release.resolve();
  await assert.rejects(pending,{status:409});
  assert.equal(f.stored.length,0);
});
test('on-demand matching derives a safe query from this profile and only returns flat matching recordings',async()=>{
  const seed={id:'l-private',source:'local',title:'Lake',artist:'Ada / Cora',duration:180,file:'hidden-name.mp3',lrc:'secret lyrics'};
  const incoming={
    netease:song('netease',1,'Ｌａｋｅ！',184,{},'Cora、Ada'),
    qq:song('qq',2,'Lake',179,{},'Ada × Cora')+song('qq',3,'Lake',180,{},'Ada feat. Cora'),
    kugou:song('kugou',4,'Lake (Live)',180,{},'Ada &amp; Cora'),
    kuwo:song('kuwo',5,'Lake',185,{},'Ada / Cora'),
    migu:song('migu',6,'Lake',180,{},'Cora'),
    soda:song('soda',7,'Lake',182,{only_vip_playable:true},'Cora &amp; Ada')
  };
  const f=fixture((_,params)=>incoming[params.get('sources')]||'没有找到',{
    lookup:id=>id===seed.id?seed:null,getBindings:async()=>new Map([['qq','hidden']])
  });
  const select={op:'match',id:seed.id,q:'https://bad.invalid/secret',type:'album',clean:0,priority:'netease'};
  const result=await f.explore(select);
  assert.deepEqual(result.tracks.map(t=>[t.source,t.bound,t.preview]),[['netease',false,false],['qq',true,false]]);
  assert.equal(result.tracks[1].duration,180);
  assert.deepEqual(result.warnings,[]);
  assert.doesNotMatch(JSON.stringify(result),/variants|extra|remoteId|hidden|secret/);
  assert.equal(new Set(f.stored.map(t=>t.id)).size,2);
  assert.ok(f.calls.length>1);
  for(const [path,p] of f.calls){
    assert.equal(path,'search');assert.equal(p.get('q'),'Lake Ada Cora');
    assert.equal(p.get('type'),'song');assert.ok(Number(p.get('page_size'))<=30);
    assert.doesNotMatch(p.toString(),/hidden|private|secret|invalid/);
  }
  const n=f.calls.length;
  const again=await f.explore(select);
  assert.equal(f.calls.length,n);assert.deepEqual(again,result);
  await assert.rejects(f.explore({...select,id:'l-other'}),{status:404});
  assert.equal(f.calls.length,n);
  seed.artist='未知歌手';
  assert.deepEqual((await f.explore(select)).tracks,[]);assert.equal(f.calls.length,n);
});
test('search and explicit matching keep unknown lengths separate when the same song has incompatible edits',async()=>{
  const seed={id:'l-a',title:'Lake',artist:'Cora',source:'local',duration:0};
  const durations={netease:150,qq:230,kugou:0};
  const f=fixture((_,p)=>{
    const source=p.get('sources');
    return Object.hasOwn(durations,source)?song(source,'1','Lake',durations[source]):'没有找到';
  },{lookup:()=>seed});
  const groups=await f.explore({q:'Lake'});
  assert.deepEqual(groups.tracks.map(t=>t.variants.map(v=>v.duration)),[[150],[230],[0]]);
  const match=async duration=>{
    seed.duration=duration;
    const result=await f.explore({op:'match',id:seed.id,priority:'qq'});
    return result.tracks.map(t=>t.duration);
  };
  assert.deepEqual(await match(0),[0]);
  assert.deepEqual(await match(150),[150]);
  assert.deepEqual(await match(230),[230]);
  assert.deepEqual(await match(180),[]);
  delete durations.kugou;f.catalog.reset();
  assert.deepEqual(await match(0),[]);
  durations.qq=154;durations.kugou=0;f.catalog.reset();
  assert.deepEqual(await match(0),[154,150,0]);
  assert.deepEqual(await match(152),[154,150,0]);
  assert.deepEqual(await match(230),[]);
});
test('a preferred duration can anchor a known recording without attaching ambiguous unknowns or extending its span',async()=>{
  const seed={id:'s-a',title:'Lake',artist:'Cora',source:'migu',duration:180};
  const durations={netease:176,qq:184,kugou:180,kuwo:0};
  const f=fixture((_,p)=>{
    const source=p.get('sources');
    return Object.hasOwn(durations,source)?song(source,'1','Lake',durations[source]):'没有找到';
  },{lookup:()=>seed});
  for(const [priority,expected] of [['qq',[184,180]],['netease',[176,180]]]){
    const result=await f.explore({op:'match',id:seed.id,priority});
    assert.deepEqual(result.tracks.map(t=>t.duration),expected);
  }
});
test('match honors filtering and prefers a full take without chaining incompatible durations across the seed',async()=>{
  const seed={id:'s-saved',title:'Moon',artist:'A',source:'qq',duration:180};
  const rows={
    netease:song('netease','1','Moon',176,{},'A'),
    kuwo:song('kuwo','2','Moon',184,{},'A'),
    migu:song('migu','3','Moon',178,{preview_only:true},'A'),
    soda:song('soda','4','Moon',178,{only_vip_playable:true},'A'),
    kugou:song('kugou','5','Moon (Live)',180,{},'A')
  };
  const f=fixture((_,p)=>rows[p.get('sources')]||'没有找到',{
    lookup:id=>id===seed.id?seed:null,getBindings:async()=>{throw Error('private binding error')}
  });
  const params={op:'match',id:seed.id,priority:'netease'};
  const result=await f.explore(params);
  assert.deepEqual(result.tracks.map(t=>[t.source,t.bound]),[['netease',false]]);
  assert.match(result.warnings.join(' '),/授权/);assert.doesNotMatch(JSON.stringify(result),/private/);
  assert.ok(f.calls.every(([,p])=>!['qq','apple','spotify'].includes(p.get('sources'))));
  const all=await f.explore({...params,priority:'migu',short:0,clean:0});
  assert.deepEqual(all.tracks.map(t=>[t.source,t.preview]),[['netease',false],['migu',true],['soda',true]]);
  seed.title='Moon (Live)';
  assert.deepEqual((await f.explore(params)).tracks,[]);
  assert.deepEqual((await f.explore({...params,clean:0})).tracks.map(t=>t.source),['kugou']);
  seed.title='Moon (Demo)';
  assert.deepEqual((await f.explore({...params,clean:0})).tracks,[]);
});
test('a merged or matched candidate exposes only browser fields even when provider records carry extra data',async()=>{
  const raw={source:'local',id:'l-local',title:'Lake',artist:'Cora',duration:185};
  const client={request:async(_,p)=>new Response(p.get('sources')==='qq'?
    song('qq','external-id','Lake',185,{songmid:'special'}) : '没有找到')};
  const catalog=createCatalog({getClient:()=>client,remember:()=>{},lookup:()=>raw,
    getBindings:async()=>new Map([['qq','private-binding']]),info:t=>({...t,cover:'/api/cover/'+t.id})});
  for(const params of [{q:'Lake'},{op:'match',id:raw.id}]){
    const result=await catalog.explore(new URLSearchParams(params));
    assert.equal(result.tracks.length,1);
    assert.match(result.tracks[0].id,/^s-/);
    assert.equal(result.tracks[0].bound,true);
    assert.doesNotMatch(JSON.stringify(result),/extra|remoteId|image|external-id|special|private-binding|https:/);
  }
});
test('a match requires usable song metadata and ignores stale, missing and link-like records before contacting providers',async()=>{
  let current;
  const f=fixture(()=>assert.fail('unexpected music request'),{lookup:id=>id===current?.id?current:null});
  for(const [title,artist] of [['https://example.invalid/demo','Cora'],['Lake','未知歌手'],['Lake','Unknown'],
    ['Lake','Ada / Unknown Artist'],['Lake',null],[123,'Cora'],['Lake','spotify:track:abc']]){
    current={id:'l-fake',title,artist,source:'local'};
    const result=await f.explore({op:'match',id:current.id});
    assert.deepEqual(result.tracks,[]);assert.ok(result.warnings.length);
  }
  assert.equal(f.calls.length,0);
});
test('unmerged search distributes equal matches across sources and avoids preview-only calls while the filter is on',async()=>{
  const f=fixture((path,p)=>p.getAll('sources').map(source=>
    Array.from({length:15},(_,i)=>song(source,String(i),'Lake')).join('')).join(''));
  const query={op:'search',q:'Lake',source:'all',merge:0};
  const first=await f.explore(query);
  assert.equal(first.more,true);assert.equal(first.tracks.length,60);
  const sources=f.calls.flatMap(([,p])=>p.getAll('sources'));
  assert(!sources.includes('apple')&&!sources.includes('spotify'));
  assert.equal(new Set(first.tracks.slice(0,sources.length).map(t=>t.source)).size,sources.length);
  const count=f.calls.length;
  const next=await f.explore({...query,page:2});assert.equal(f.calls.length,count);
  assert.equal(new Set([...first.tracks,...next.tracks].map(t=>t.id)).size,120);
  const preferred=await f.explore({...query,priority:'bilibili'});assert.equal(preferred.tracks[0].source,'bilibili');
  const previews=await f.explore({...query,short:0});
  assert(previews.tracks.some(t=>t.source==='apple'));assert(previews.tracks.some(t=>t.source==='spotify'));
});
test('all charts include different services on page one, regardless of each platform’s list length',async()=>{
  const f=fixture((path,p)=>p.getAll('sources').map(source=>
    Array.from({length:70},(_,i)=>'<a class="toplist-card" href="/music/toplist_songs?source='+source+
      '&amp;toplist_name=List'+i+'&amp;toplist_id='+i+'"></a>').join('')).join(''));
  const result=await f.explore({op:'charts',source:'all'});
  assert.equal(new Set(result.items.slice(0,8).map(t=>t.source)).size,8);assert(result.more);
});
for(const [op,total] of [['charts',8],['categories',10],['recommend',5]]){
  test(op+' keeps each working provider in order when Kuwo is unavailable and recovers on retry',async()=>{
    let busy=0,peak=0,offline=true;
    const f=fixture(async(path,p)=>{
      const sources=p.getAll('sources');
      peak=Math.max(peak,++busy);
      await new Promise(resolve=>setImmediate(resolve));busy--;
      if(offline&&sources.includes('kuwo'))throw Error('upstream error');
      return sources.map(source=>{
        if(path==='toplists')return '<a class="toplist-card" href="/music/toplist_songs?source='+source+'&amp;toplist_id=1&amp;toplist_name=Top"></a>';
        if(path==='playlist_categories')return '<a class="category-chip" href="/music/category_playlists?source='+source+'&amp;category_id=1&amp;category_name=Rock"></a>';
        if(path==='recommend')return item(source,'4');
      }).join('');
    });
    const partial=await f.explore({op});
    assert.equal(partial.sources.length,total);
    assert.deepEqual(partial.items.map(x=>x.source),partial.sources.filter(s=>s!=='kuwo'));
    assert.deepEqual(partial.warnings,['酷我音乐 暂时无法连接。']);
    assert.equal(f.calls.length,total);
    assert.ok(f.calls.every(([,p])=>p.getAll('sources').length===1));
    assert.ok(peak>1&&peak<=6);
    offline=false;
    const complete=await f.explore({op,retry:1});
    assert.deepEqual(complete.items.map(x=>x.source),partial.sources);
    assert.deepEqual(complete.warnings,[]);
  });
}
test('a slow Spotify connection never discards Apple albums or reports an empty search',async()=>{
  const f=fixture((path,p)=>{
    const names=p.getAll('sources');
    if(names.includes('spotify'))throw Error('hidden connection info');
    return names.map(source=>item(source,'8','album')).join('');
  });
  const r=await f.explore({op:'search',q:'Lake',type:'album'});
  assert(r.items.some(t=>t.source==='apple'));assert.match(r.warnings.join(' '),/Spotify/);
  assert(!JSON.stringify(r).includes('hidden'));
});
test('a detail page with no playable tracks never links back to itself',async()=>{
  const f=fixture(()=>item('qq','abc'));
  const {items}=await f.explore({op:'search',type:'playlist',source:'qq',q:'Lake'});
  const detail=await f.explore({op:'detail',id:items[0].id});
  assert.deepEqual(detail.tracks,[]);assert.deepEqual(detail.items,[]);
});
