import {createHash,randomBytes} from 'node:crypto';
import {allowedTrack,attributes,decode,decodeCards,providerCover,smallText,sourceNames,validResourceId} from './upstream.mjs';

import {musicSupport as support,previewSource} from './music-rules.mjs';
import {groupRecordings,matchingRecordings,matchQuery} from './variants.mjs';
export {allowedTrack};

// go-music-dl's web actions have different provider sets. An unsupported source
// can cause an upstream page to silently select *all* sources, so validate first.
const paths={categories:'playlist_categories',charts:'toplists',mine:'user_playlists',recommend:'recommend'};
const titles={charts:'排行榜',categories:'歌单分类',mine:'我的歌单',recommend:'每日推荐'};
const bad=(message,status=400)=>Object.assign(Error(message),{status});
const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/[\s\p{P}]+/gu,'');
const plain=s=>String(s||'').replace(/https?:\/\/\S+/gi,'').replace(/\s+/g,' ').trim().slice(0,200);
const itemId=()=>randomBytes(18).toString('hex');
const shareHosts={
  netease:['music.163.com'],qq:['y.qq.com','i.qq.com'],fivesing:['5sing.kugou.com'],
  kugou:['kugou.com'],kuwo:['kuwo.cn'],migu:['music.migu.cn','m.music.migu.cn'],
  soda:['qishui.com','qishui.douyin.com','v.douyin.com','music.douyin.com'],
  apple:['music.apple.com','itunes.apple.com'],spotify:['open.spotify.com'],
  bilibili:['bilibili.com','b23.tv'],jamendo:['jamendo.com'],joox:['joox.com'],qianqian:['91q.com']
};
function shareURL(q){
  const invalid=()=>bad('请粘贴支持的音乐平台公开链接。');
  const raw=q.match(/(?:https?:\/\/|(?<![\w:/])spotify:)[^\s，。】）《》<>"“”！？；]+/i)?.[0]?.replace(/[)\]},.;'!?]+$/,'');
  if(!raw||q.length>2048||raw.includes('\\')||/[\x00-\x1f]/.test(raw))throw invalid();
  // DetectSource knows the URI form, but the v1.1.11 Web route only
  // invokes its link parser when the keyword starts with "http".
  const spotify=raw.match(/^spotify:(track|album|playlist):([a-z0-9]{1,128})$/i);
  if(spotify)return {source:'spotify',q:'https://open.spotify.com/'+spotify[1].toLowerCase()+'/'+spotify[2]};
  let url,decoded;
  try{
    url=new URL(raw);
    decoded=decodeURIComponent(url.pathname+url.search+url.hash);
  }catch{throw invalid()}
  if(url.username||url.password||url.port||/[\x00-\x1f\\]|\/\/|%2f%2f|(?:^|[?&#])(?:[^&=]*token|key|auth|cookie|secret|session)=/i.test(decoded))throw invalid();
  const source=Object.keys(shareHosts).find(p=>shareHosts[p].some(host=>url.hostname===host||url.hostname.endsWith('.'+host)));
  if(!source)throw invalid();
  if(source==='bilibili'){
    for(const key of ['fid','media_id','mediaId']){
      if(url.searchParams.has(key)&&!/^[1-9]\d{0,20}$/.test(url.searchParams.get(key)))throw invalid();
    }
  }
  url.protocol='https:';
  return {source,q:url.href};
}

function spotifyUser(raw){
  let values;
  try{
    values=raw.trim().startsWith('{')?JSON.parse(raw):Object.fromEntries(raw.split(/[;&\r\n]+/).map(pair=>{
      const i=pair.indexOf('=');return i>0?[pair.slice(0,i),pair.slice(i+1)]:['',''];
    }));
    return Object.entries(values).some(([k,v])=>/^(?:(?:spotify)?refresh|access|bearer)?token$/.test(k.replace(/[-_\s]/g,'').toLowerCase())&&
      typeof v==='string'&&v.trim().length>0);
  }catch{return false}
}

async function connectedSources(client,sources,signal){
  const limited=AbortSignal.any([signal,AbortSignal.timeout(10000)]);
  try{
    const credentials=JSON.parse(await smallText(await client.request('cookies',{},limited),256000));
    if(!credentials||typeof credentials!=='object'||Array.isArray(credentials))throw Error();
    return sources.filter(source=>{
      const raw=credentials[source];
      return typeof raw==='string'&&raw.trim()&&(source!=='spotify'||spotifyUser(raw));
    });
  }catch{signal.throwIfAborted();throw bad('暂时无法读取平台登录状态。',502)}
}

function parseItems(html,expectedSource,op,signatures){
  const result=[];
  if(op==='categories'||op==='charts'){
    const chart=op==='charts',type=chart?'chart':'category';
    const expected=chart?'/toplist_songs':'/category_playlists';
    for(const [tag] of html.matchAll(/<a\b[^>]*\bclass="(?:category-chip(?: is-hot)?|toplist-card)"[^>]*>/gi)){
      const href=attributes(tag).href;
      if(!href||!href.startsWith('/')||href.startsWith('//')||href.length>16000)continue;
      let url;
      try{url=new URL(href,'http://localhost')}catch{continue}
      if(url.origin!=='http://localhost'||!url.pathname.endsWith(expected))continue;
      const p=url.searchParams,source=p.get('source'),remoteId=p.get(chart?'toplist_id':'category_id')||'';
      // These labels may be HTML-escaped before the URL is encoded. Decode
      // only the display text, leaving provider IDs and cover URLs untouched.
      const title=plain(decode(p.get(chart?'toplist_name':'category_name')||''));
      if(!title||source!==expectedSource||chart&&!remoteId||remoteId.length>240||/[\x00-\x1f\\]|:\/\//.test(remoteId))continue;
      result.push({type,title,source,remoteId,image:providerCover(p.get('cover'),source,signatures),count:Number(p.get('track_count'))||0,
        description:plain(p.get('description'))});
    }
  }else{
    for(const [tag] of html.matchAll(/<button\b[^>]*\bdata-external-id=[^>]*>/gi)){
      const d=attributes(tag),source=d['data-source'],remoteId=d['data-external-id'],title=plain(d['data-name']);
      if(source!==expectedSource||!title||!validResourceId(source,remoteId))continue;
      const kind=d['data-content-type'];
      if(!['album','playlist'].includes(kind))continue;
      const type=source==='bilibili'&&remoteId.startsWith('fav:')?'folder':kind;
      result.push({type,title,source,remoteId,artist:plain(d['data-creator']),image:providerCover(d['data-cover'],source,signatures),
        count:Number(d['data-track-count'])||0,description:plain(d['data-description'])});
    }
  }
  // Detach the selected strings from the upstream HTML before caching.
  return structuredClone(result);
}

function score(item,q){
  const title=normalize(item.title),artist=normalize(item.artist||'');
  if(q===title||q===title+artist||q===artist+title)return 0;
  if(q===artist)return 1;
  if(title.startsWith(q))return 2;
  if(title.includes(q)||artist.includes(q))return 3;
  return 4;
}

function warnings(html,source,op){
  const errors=Array.from(html.matchAll(/<div class="(?:error-msg|category-source-empty error)">([\s\S]*?)<\/div>/g),m=>m[1]);
  if(!errors.length)return [];
  const text=errors.join(' '),name=sourceNames[source];
  if(source==='spotify'&&/web\s*player|anonymous|匿名/i.test(text))return ['Spotify 匿名 Web Player 暂不可用，请稍后再试。'];
  if(op==='mine')return [name+' 的个人歌单暂不可用，请检查平台登录状态。'];
  if(source==='bilibili'&&text.includes('没有可见'))return ['该用户没有可见的 B 站收藏夹。'];
  return [name+' 暂时无法加载，请稍后重试。'];
}

function parse(html,source,op,signatures){
  const notices=warnings(html,source,op);
  const tracks=decodeCards(html,signatures).filter(t=>t.source===source);
  const items=parseItems(html,source,op,signatures);
  const paging=html.match(/data-total-pages="(\d+)"/)?.[1];
  if(!tracks.length&&!items.length&&!notices.length&&!/class="(?:no-results|playlist-card|source-selector|category-panel|category-chip|toplist-card)|data-external-id=|暂无|没有找到|未找到|无结果|没有搜到/.test(html)){
    throw bad('平台未返回可识别的曲库内容，请稍后重试。',502);
  }
  return {tracks,items:(tracks.length&&op!=='mine')||op==='detail'||op==='chart'?[]:items,title:op==='link'&&tracks.length?items[0]?.title:undefined,
    warnings:notices,pages:Number(paging)||1};
}

function plan(params,items,lookup){
  let op=params.get('op')||'search',q=(params.get('q')||'').trim();
  const page=Number(params.get('page')||1),source=params.get('source')||'all',type=params.get('type')||'song';
  if(!Number.isInteger(page)||page<1||page>1000)throw bad('页码无效。');
  if(op==='match'){
    const seed=lookup?.(params.get('id'));
    if(!seed||seed.source==='studio')throw bad('请重新打开这首歌。',404);
    const sources=support.song.filter(s=>s!==seed.source&&(params.get('short')==='0'||!previewSource(s)));
    return {op,page:1,seed,sources,path:'search',args:{q:matchQuery(seed),type:'song'}};
  }
  if(op==='search'&&/https?:\/\/|(?<![\w:/])spotify:/i.test(q))op='link';
  if(op==='link'){
    const link=shareURL(q);
    return {op,page,path:'search',sources:[link.source],args:{q:link.q,type:'song'},title:sourceNames[link.source],remotePage:true};
  }
  if(['category','chart','detail'].includes(op)){
    const item=items.get(params.get('id'));
    const expected=item&&({category:'category',chart:'chart',folder:'detail',album:'detail',playlist:'detail'})[item.type];
    if(!item||expected!==op||item.expires<Date.now())throw bad('此项目已失效，请重新打开。',404);
    const {source,remoteId,title}=item;
    const [path,args]=op==='category'?['category_playlists',{source,category_id:remoteId,category_name:title}]:
      op==='chart'?['toplist_songs',{source,toplist_id:remoteId,toplist_name:title}]:
      [item.type==='album'?'album':'playlist',{source,id:remoteId}];
    return {op,page,path,args,title,sources:[source],remotePage:true};
  }
  if(op==='search'){
    if(!q||q.length>120||/^http|:\/\/|[\x00-\x1f]/i.test(q))throw bad('请输入有效的搜索内容。');
    if(!['song','album','playlist'].includes(type))throw bad('搜索类型无效。');
  }else if(!Object.hasOwn(paths,op))throw bad('不支持此操作。');
  const allowed=support[op==='search'?type:op];
  if(source!=='all'&&!allowed.includes(source))throw bad('该平台不支持此操作。');
  // Skip services known to return *only* previews when a multi-source song
  // search would discard every one of those results. Selecting one explicitly
  // still checks the service and explains what was filtered.
  const skipSamples=op==='search'&&type==='song'&&source==='all'&&params.get('short')!=='0';
  // Keep single-provider search, saved playlists and explicit links available.
  const sources=source==='all'?allowed.filter(s=>
    !(op==='search'&&['soda','jamendo'].includes(s))&&
    !(skipSamples&&['apple','spotify'].includes(s))):[source];
  return {op,page,path:paths[op]||'search',args:op==='search'?{q,type}:{},title:titles[op]||q,sources};
}

function interleave(rows,sources){
  if(sources.length===1)return rows;
  const buckets=sources.map(source=>rows.filter(row=>row.source===source));
  const mixed=[];
  for(let i=0,max=Math.max(...buckets.map(b=>b.length));i<max;i++){
    for(const bucket of buckets)if(bucket[i])mixed.push(bucket[i]);
  }
  return mixed;
}

async function load(client,request,signal,readBindings,previous){
  const {op,args,path,sources,page,remotePage}=request;
  // Upstream waits for all providers within a request. Isolate each one,
  // keeping a single deadline for the whole page, including queued work.
  // QQ can return the user's collections after a slow subrequest times out.
  // Never extend another provider's wait for its response.
  const soloQQ=op==='mine'&&sources.length===1&&sources[0]==='qq';
  const timeout=soloQQ?40000:sources.length>1&&op!=='mine'?(path==='search'?4200:6500):15000;
  const limited=AbortSignal.any([signal,AbortSignal.timeout(timeout)]);
  async function fetchSource(source){
    // Keep successful providers on explicit retry of a partial aggregate.
    // Preserve the old deadline and always re-evaluate the user's bindings.
    if(previous&&!previous.diagnostics.failedSources.includes(source)){
      return {tracks:previous.tracks.filter(t=>t.source===source),
        items:previous.items.filter(t=>t.source===source),warnings:[]};
    }
    limited.throwIfAborted();
    const params=new URLSearchParams(args);
    params.set('page',String(remotePage?page:1));
    params.set('page_size',remotePage?(op==='category'?'60':'200'):op==='match'?'30':'500');
    if(!remotePage||op==='link')params.set('sources',source);
    const response=await client.request(path,params,limited,{'HX-Request':'true'},timeout);
    if(!response.ok&&request.trace){
      if(sources.length===1)request.trace.upstream=response.status;
      else failedStatus.set(source,response.status);
    }
    return parse(await smallText(response,8_000_000),source,op,source==='soda'?client.coverSignatures:undefined);
  }
  const results=new Array(sources.length),failedStatus=new Map();
  let next=0;
  async function worker(index){
    // The binding read uses a provider connection too. It must not extend
    // the deadline, occupy a seventh slot, or delay unrelated public data.
    if(index===0&&readBindings)await readBindings(limited);
    while(next<sources.length){
      const i=next++;
      try{results[i]=await fetchSource(sources[i])}
      catch(e){
        if(sources.length===1&&request.trace){
          request.trace.kind=limited.aborted||e.name==='TimeoutError'?'timeout':request.trace.upstream?'response':'unavailable';
        }
        results[i]=null;
      }
    }
  }
  await Promise.all(Array.from({length:Math.min(6,sources.length)},(_,i)=>worker(i)));
  signal.throwIfAborted();
  const data=results.filter(Boolean);
  const failures=sources.filter((_,i)=>!results[i]||results[i].warnings.length);
  let diagnostics;
  if(failures.length){
    diagnostics={kind:request.trace?.kind||(data.length?'partial':'unavailable'),failedSources:failures};
    if(failures.length===1){
      diagnostics.source=failures[0];
      const status=failedStatus.get(failures[0])||request.trace?.upstream;
      if(status)diagnostics.upstream=status;
    }
    if(request.trace)Object.assign(request.trace,diagnostics);
  }
  if(!data.length)throw bad(sources.length===1?sourceNames[sources[0]]+' 暂时无法连接，请稍后重试。':'音乐平台暂时无法连接，请稍后重试。',502);
  const notes=data.flatMap(d=>d.warnings);
  // These are single-provider paged results. An HTTP 200 error fragment
  // must not turn a partially read collection into a successful final page.
  if(remotePage&&notes.length&&!(op==='link'&&sources[0]==='bilibili'&&notes.every(n=>n.includes('没有可见'))))
    throw bad(notes[0],502);
  if(remotePage&&page>1&&(!data[0].pages||page>data[0].pages))
    throw bad('歌单分页已变化，请刷新后重试。',502);
  results.forEach((r,i)=>{
    if(!r)notes.push(sourceNames[sources[i]]+' 暂时无法连接。');
  });
  const tracks=[...new Map(data.flatMap(d=>d.tracks).map(t=>[t.id,t])).values()];
  const items=[...new Map(data.flatMap(d=>d.items).map(t=>[[t.source,t.type,t.remoteId||t.title].join('\n'),t])).values()];
  if(op==='charts')items.sort((a,b)=>Number(/热歌榜|热门单曲/.test(b.title))-Number(/热歌榜|热门单曲/.test(a.title)));
  return {tracks:interleave(tracks,sources),items:interleave(items,sources),warnings:[...new Set(notes)],title:data[0].title||request.title,pages:data[0].pages,
    expires:previous?.expires??Date.now()+(op==='mine'?30000:90000),diagnostics};
}

export function createCatalog({getClient,remember,info,lookup,profileId,getBindings=async()=>new Map()}){
  // Only transient profile handles can open a collection or its cover.
  const items=new Map(),cache=new Map(),personalReads=new Map();
  let generation=0,weight=0;
  function reset(){
    generation++;items.clear();cache.clear();weight=0;
    for(const read of personalReads.values())read.controller.abort(bad('平台登录状态已更新，请刷新。',409));
    personalReads.clear();
  }
  async function personalPage(key,client,request,signal){
    signal.throwIfAborted();
    let read=personalReads.get(key);
    if(!read){
      const controller=new AbortController();
      const shared={};
      read={controller,users:0,shared,result:load(client,{...request,trace:shared},controller.signal)};
      personalReads.set(key,read);
    }
    read.users++;
    let cancel;
    try{
      const aborted=new Promise((_,reject)=>{
        cancel=()=>reject(signal.reason);
        signal.addEventListener('abort',cancel,{once:true});
      });
      return await Promise.race([read.result,aborted]);
    }finally{
      if(request.trace&&!signal.aborted)Object.assign(request.trace,read.shared);
      signal.removeEventListener('abort',cancel);
      if(--read.users===0){
        if(personalReads.get(key)===read)personalReads.delete(key);
        if(signal.aborted)read.controller.abort();
      }
    }
  }
  function browserItem(item,personal){
    if(!item.id)item.id=itemId();
    const {id,type,title,source,artist,image,description,count}=item;
    if(!items.has(id)&&items.size>=2400)items.delete(items.keys().next().value);
    item.expires=Date.now()+1800000;
    item.personal=personal;
    items.set(id,item);
    const preferenceId=personal?createHash('sha256').update(JSON.stringify([profileId,source,type,item.remoteId])).digest('hex').slice(0,32):undefined;
    return {id,type,title,source,artist,description,preferenceId,count:count>0?count:undefined,cover:image?'/api/explore-cover/'+id:''};
  }
  function save(key,found){
    const size=found.tracks.length+found.items.length;
    if(cache.has(key)){weight-=cache.get(key).weight;cache.delete(key)}
    // A fresh page can be empty or too large for this cache. In either case
    // its predecessor must not reappear on the next navigation.
    if(!size||size>1800)return;
    while(cache.size>=12||weight+size>1800){
      const oldest=cache.keys().next().value;
      weight-=cache.get(oldest).weight;cache.delete(oldest);
    }
    weight+=size;found.weight=size;cache.set(key,found);
  }
  async function explore(params,signal=new AbortController().signal,trace){
    const epoch=generation;
    const check=()=>{
      signal.throwIfAborted();
      if(epoch!==generation)throw bad('平台登录状态已更新，请刷新。',409);
    };
    check();
    // A personal list can stay open longer than a card's thirty-minute
    // lifetime. Refresh only an existing profile handle, never a supplied
    // provider ID, and require the exact collection in the current account.
    const handle=params.get('op')==='detail'&&items.get(params.get('id'));
    if(handle?.personal&&handle.expires<Date.now()){
      const source=handle.source;
      const client=await getClient(params);
      check();
      const sources=await connectedSources(client,[source],signal);
      check();
      if(sources.length){
        const parent={op:'mine',path:paths.mine,sources,args:{},page:1};
        const fresh=await personalPage('renew:'+source,client,parent,signal);
        check();
        const same=fresh.items.find(x=>x.remoteId===handle.remoteId&&x.source===source&&x.type===handle.type);
        if(same&&items.get(handle.id)===handle){
          Object.assign(handle,same,{id:handle.id,expires:Date.now()+1800000});
          if(trace)trace.recovered=true;
        }else if(fresh.warnings.length)throw bad(fresh.warnings[0],502);
      }
      if(handle.expires<Date.now()&&items.get(handle.id)===handle)items.delete(handle.id);
    }
    const request=plan(params,items,lookup),{op,page,remotePage}=request;
    if(trace){trace.stage='resolver';request.trace=trace}
    if(op==='match'&&!request.args.q)return {tracks:[],warnings:['请先补全有效的歌名和歌手。']};
    const client=await getClient(params);
    check();
    if(op==='mine'){
      request.sources=await connectedSources(client,request.sources,signal);
      check();
      if(!request.sources.length)return {title:request.title,sources:[],items:[],tracks:[],warnings:[],connected:false,more:false,filtered:0};
    }
    const {sources}=request;
    if(trace&&sources.length===1)trace.source=sources[0];
    const merge=op==='match'||(op==='search'&&request.args.type==='song'&&sources.length>1&&params.get('merge')!=='0');
    let bound,bindingFailed=false;
    async function readBindings(limited){
      try{bound=await getBindings(limited)}
      catch{bindingFailed=true}
    }
    const key=JSON.stringify([op,request.path,sources,request.args,remotePage?page:1]);
    let found=cache.get(key);
    if(params.get('retry')==='1'||!found||found.expires<Date.now()){
      const original=found;
      const retry=found?.expires>Date.now()&&sources.length>1&&found.diagnostics?.failedSources?.length&&
        ['search','match','categories','charts','recommend'].includes(op);
      found=op==='mine'?await personalPage(key,client,request,signal):
        await load(client,request,signal,merge?readBindings:null,retry?found:undefined);
      check();
      // Another window may already have recovered this exact query. A
      // slower failure cannot put the earlier warning back in the cache.
      const latest=cache.get(key);
      if(latest===original||latest?.diagnostics?.failedSources?.length>(found.diagnostics?.failedSources?.length||0))
        save(key,found);
    }else{
      if(trace)Object.assign(trace,found.diagnostics,{cached:true});
      if(merge){
        await readBindings(AbortSignal.any([signal,AbortSignal.timeout(4200)]));
        check();
      }
    }
    const clean=params.get('clean')!=='0',short=params.get('short')!=='0',priority=params.get('priority');
    const warnings=[...found.warnings];
    if(!merge&&found.tracks.some(t=>t.requiresMembership)){
      await readBindings(signal);
      check();
    }
    if(bindingFailed)warnings.push('暂时无法确认音乐平台授权，已保留公开结果。');
    const preview=t=>t.preview||!!(t.requiresMembership&&!bound?.has(t.source));
    const tracks=found.tracks.filter(t=>allowedTrack(t,{clean,short})&&!(short&&preview(t)));
    const filtered=found.tracks.length-tracks.length;
    const entries=[...found.items];
    if(op==='search'){
      const q=normalize(request.args.q);
      const compare=(a,b)=>score(a,q)-score(b,q)||Number(b.source===priority)-Number(a.source===priority);
      tracks.sort(compare);entries.sort(compare);
    }
    if(filtered&&!tracks.length&&short&&found.tracks.every(preview))warnings.push('该平台仅返回试听片段，可在筛选中显示试听。');
    const limit=op==='categories'?200:60;
    const slice=rows=>remotePage?rows:rows.slice((page-1)*limit,page*limit);
    const publish=track=>{
      remember(track);
      return {...info(track),preview:preview(track)};
    };
    const candidate=t=>{
      const {title,artist,album,duration,cover,saved,public:published,preview}=publish(t);
      return {id:t.id,source:t.source,title,artist,album,duration,cover,saved,public:published,
        bound:!!bound?.has(t.source),preview};
    };
    if(op==='match'){
      const matches=matchingRecordings(request.seed,tracks,{priority,preview,bound});
      client.rememberAlternates?.([request.seed,...matches],found.expires);
      return {tracks:matches.map(candidate),warnings};
    }
    const groups=merge?groupRecordings(tracks,{priority,preview,bound}):null;
    const mapped=groups?slice(groups).map(group=>{
      client.rememberAlternates?.(group,found.expires);
      const variants=group.map(candidate);
      const cover=variants.find(t=>t.cover&&t.cover!=='/art/radio.webp')?.cover||variants[0].cover;
      return {...variants[0],cover,variants};
    }):slice(tracks).map(publish);
    const shelf=op==='mine'?Math.min(1800,Math.max(limit,Math.trunc(Number(params.get('shelf')))||0)):limit;
    const cards=remotePage?entries:entries.slice((page-1)*shelf,page*shelf);
    return {title:found.title,sources,tracks:mapped,items:cards.map(item=>browserItem(item,op==='mine')),warnings,filtered,
      more:remotePage?page<found.pages:page*limit<(groups?.length??tracks.length)||page*shelf<entries.length,
      ...(op==='mine'?{connected:true,playlistCount:entries.length}:{})};
  }
  async function cover(id,signal){
    const item=items.get(id),epoch=generation;
    if(!item?.image||item.expires<Date.now())throw bad('封面不可用。',404);
    const client=await getClient(new URLSearchParams());
    if(epoch!==generation)throw bad('封面不可用。',404);
    const response=await client.cover(item,signal);
    if(epoch!==generation){await response.body?.cancel();throw bad('封面不可用。',404)}
    return response;
  }
  return {explore,cover,reset};
}
