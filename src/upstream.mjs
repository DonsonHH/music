import {createHash} from 'node:crypto';
import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {allowedTrack,sourceNames,previewSource} from './music-rules.mjs';

// Keep automatic retries small. Discovery explicitly requests the larger catalog.
const platforms = ['netease','qq','kuwo','kugou'];
export {allowedTrack,sourceNames};
function qualityFor(source,requested){
  if(previewSource(source))return 'preview';
  if(requested==='hires'&&['qq','qianqian','jamendo','joox'].includes(source))return 'lossless';
  if(requested==='lossless'&&source==='bilibili'||source==='fivesing'&&['lossless','hires'].includes(requested))return 'high';
  return requested;
}
const decode = s => s.replace(/&(amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);/gi, (_,e) => {
  const n = Number(e.slice(1).replace(/^x/i,'0x'));
  return ({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"})[e] ?? (n>=0 && n<=0x10ffff?String.fromCodePoint(n):'');
});
const normalized = s => s.normalize('NFKC').replace(/\s+/g,' ').trim().toLowerCase();
const same = (a,b) => a.artist && !['','未知歌手','unknown'].includes(normalized(a.artist)) &&
  normalized(a.title)===normalized(b.title) && normalized(a.artist)===normalized(b.artist) &&
  a.source!==b.source && !b.preview && !previewSource(b.source) &&
  (!a.duration||!b.duration||Math.abs(a.duration-b.duration)<=3);
const safeQuery = q => q && q.length<=100 && !/[:/\\]|www\.|[\x00-\x1f]/i.test(q);

export function attributes(tag){
  return Object.fromEntries(Array.from(tag.matchAll(/\s([\w-]+)=(["'])(.*?)\2/gs),m=>[m[1],decode(m[3])]));
}
// IDs may include a Bilibili CID, Migu format, 5sing kind or JOOX base64.
export function validResourceId(source,value){
  if(!Object.hasOwn(sourceNames,source)||!value||value.length>200)return false;
  if(source==='joox')return /^[A-Za-z0-9+/_-]+={0,2}$/.test(value)&&!value.startsWith('/');
  if(source==='fivesing'&&/^(?:yc|fc|bz)\/\d+$/i.test(value))return true;
  return /^[\w.-]+(?:[:|][\w.+-]+)*$/.test(value)&&!/^\.{1,2}$/.test(value);
}
export function decodeCards(html) {
  const tracks = new Map();
  for(const [tag] of html.matchAll(/<li\b[^>]*\bclass="song-card(?:\s[^"]*)?"[^>]*>/gi)){
    const d=Object.fromEntries(Array.from(tag.matchAll(/\bdata-([\w-]+)=(["'])(.*?)\2/gs), m=>[m[1],decode(m[3])]));
    if(!validResourceId(d.source,d.id)||!d.name)continue;
    const id='s-'+createHash('sha256').update(d.source+'\n'+d.id).digest('hex').slice(0,26);
    const extra={};
    let preview=previewSource(d.source),requiresMembership=false;
    try {
      const meta=JSON.parse(d.extra||'{}');
      const flagged=value=>/^(?:true|1|t)$/i.test(String(value).trim());
      preview ||= flagged(meta?.preview_only);
      if(flagged(meta?.only_vip_playable)){
        if(d.source==='soda')requiresMembership=true;
        else preview=true;
      }
      // Never keep signed URLs, headers, bearer tokens or arbitrary metadata.
      for(const [key,value] of Object.entries(meta)){
        if(/^(?:song_?id|album_?id|mid|song_?mid|media_?mid|album_?mid|file_?id|(?:file_?|sq_|hq_|res_|ogg_(?:128|320)_)?hash|album_audio_id|audio_id|musicrid|rid|content_id|copyright_id|resource_type|format_type|bvid|cid|track_id|tsid|songtype|netease_level|level|privilege)$/i.test(key)
          && ['string','number'].includes(typeof value)&&/^[\w.+-]{1,160}$/.test(String(value)))extra[key]=String(value);
        if(d.source==='joox'&&key==='songid'&&typeof value==='string'&&validResourceId('joox',value))extra[key]=value;
      }
    }catch{}
    tracks.set(id,{id,remoteId:d.id,title:d.name.slice(0,200),artist:(d.artist||'未知歌手').slice(0,200),
      album:(d.album||'').slice(0,200),duration:/^\d{1,7}$/.test(d.duration)?Number(d.duration):0,source:d.source,preview,
      image:safeCover(d.cover),extra,public:false,...(requiresMembership?{requiresMembership:true}:{})});
  }
  // Regex substrings can keep a multi-megabyte provider response alive.
  // Materialize only the approved fields before entering profile caches.
  return structuredClone([...tracks.values()]);
}

export function safeCover(value){
  try{
    if(!value||value.length>2048)return '';
    const url=new URL(value.startsWith('//')?'https:'+value:value);
    if(!['https:','http:'].includes(url.protocol)||url.username||url.password||url.port||
      !/(^|\.)(126\.net|music\.163\.com|qpic\.cn|gtimg\.cn|y\.qq\.com|kugou\.com|kgimg\.com|kuwo\.cn|kwcdn\.com|migu\.cn|migumusic\.com|12530\.com|mzstatic\.com|scdn\.co|spotifycdn\.com|hdslb\.com|biliimg\.com|jamendo\.(?:net|com)|joox(?:cdn)?\.com|dmhmusic\.com|91q\.com|taihe\.com|qishui\.com|douyinpic\.com|byteimg\.com|pstatp\.com|snssdk\.com|ibytedtos\.com|5sing\.com)$/i.test(url.hostname))return '';
    url.search='';url.hash='';
    return url.href;
  }catch{return ''}
}
export async function smallText(response,limit){
  if(!response.ok){await response.body?.cancel();throw Error('upstream');}
  let size=0;const parts=[];
  for await (const chunk of response.body){
    if((size+=chunk.length)>limit)throw Error('size');
    parts.push(chunk);
  }
  return Buffer.concat(parts).toString('utf8');
}
function metadata(t){
  return {source:t.source,id:t.remoteId,name:t.title,artist:t.artist,album:t.album,duration:String(t.duration),extra:JSON.stringify(t.extra)};
}

// A catalog's duration may describe the full recording even when the selected
// stream is a sample. Only read positive evidence in the initial media block.
// A byte count alone says nothing about duration for a variable bitrate stream.
const mediaFacts=new WeakMap();
function measuredDuration(headers,bytes){
  const seconds=Number(headers.get('content-duration')||headers.get('x-content-duration'));
  if(Number.isFinite(seconds)&&seconds>0)return seconds;
  if(headers.has('content-range')&&!/^bytes 0-/i.test(headers.get('content-range')))return;
  const b=Buffer.from(bytes.buffer,bytes.byteOffset,Math.min(bytes.length,65536));
  if(b.length>=26&&b.toString('ascii',0,4)==='fLaC'&&(b[4]&0x7f)===0){
    const rate=b.readUInt32BE(18)>>>12,samples=Number(b.readBigUInt64BE(18)&0xfffffffffn);
    if(rate&&samples)return samples/rate;
  }
  if(b.toString('ascii',4,8)==='ftyp'){
    const i=b.indexOf('mvhd',8);
    if(i<12||i+32>b.length)return;
    const v=b[i+4];
    if(v>1||v===1&&i+40>b.length)return;
    const rate=b.readUInt32BE(i+(v?24:16)),duration=v?Number(b.readBigUInt64BE(i+28)):b.readUInt32BE(i+20);
    if(rate&&duration&&duration!==0xffffffff)return duration/rate;
  }
  // MPEG Layer III with a Xing or Info frame count. Ignore ordinary CBR
  // headers, embedded tags and unrecognised containers instead of guessing.
  let i=0;
  if(b.length>=10&&b.toString('ascii',0,3)==='ID3'){
    i=10+((b[6]&127)<<21)+((b[7]&127)<<14)+((b[8]&127)<<7)+(b[9]&127);
  }
  if(i+4>b.length||b[i]!==255||(b[i+1]&0xe6)!==0xe2)return;
  const version=(b[i+1]>>3)&3,mono=(b[i+3]>>6)===3;
  const rate=[44100,48000,32000][(b[i+2]>>2)&3]/[4,0,2,1][version];
  const x=i+4+(version===3?(mono?17:32):(mono?9:17));
  if(!Number.isFinite(rate)||x+12>b.length||!['Xing','Info'].includes(b.toString('ascii',x,x+4))||!(b[x+7]&1))return;
  return b.readUInt32BE(x+8)*(version===3?1152:576)/rate;
}

// Commit to a source only once it actually produces audio. Keep one read
// ahead, and propagate cancellation to the original response body.
async function startedAudio(response,t,attachment=false){
  const reader=response.body.getReader();
  const first=await reader.read();
  if(first.done||!first.value?.length){
    await reader.cancel();return;
  }
  let prefix=first.value;
  let duration=measuredDuration(response.headers,prefix);
  // Attachment headers may be split even when the file is small. Inspect
  // at most 64 KiB before releasing a download, without delaying playback.
  if(attachment&&!duration){
    const total=Number(response.headers.get('content-length'))||Infinity;
    const limit=Math.min(total,65536);
    if(prefix.byteLength<limit){
      const buf=Buffer.allocUnsafe(limit);
      buf.set(prefix);let n=prefix.byteLength;
      let tail;
      while(n<limit){
        const next=await reader.read();
        if(next.done)break;
        const take=Math.min(next.value.length,limit-n);
        buf.set(next.value.subarray(0,take),n);n+=take;
        if(take<next.value.length)tail=next.value.subarray(take);
      }
      if(n<limit&&Number.isFinite(total)){await reader.cancel();return}
      prefix=buf.subarray(0,n);
      duration=measuredDuration(response.headers,prefix);
      if(tail)prefix=Buffer.concat([prefix,tail]);
    }
  }
  const body=new ReadableStream({
    start(controller){controller.enqueue(prefix)},
    async pull(controller){
      const next=await reader.read();
      if(next.done)controller.close();
      else controller.enqueue(next.value);
    },
    cancel(reason){return reader.cancel(reason)}
  });
  const started=new Response(body,{status:response.status,headers:response.headers});
  const facts={};
  if(duration>0&&duration<86400)facts.observedDuration=duration;
  if(t.preview||previewSource(t.source)||duration>0&&duration<60&&(!t.duration||t.duration>=60))facts.preview=true;
  mediaFacts.set(started,facts);
  return started;
}

export class MusicDL {
  constructor(base,cookie='',options={}){
    const u=new URL(base);
    if(!['localhost','127.0.0.1','[::1]'].includes(u.hostname)||u.protocol!=='http:'||u.username||u.password||u.search||u.hash) throw Error('音乐源必须是本机 HTTP 服务');
    this.base=u.href.replace(/\/$/,'');
    this.options=options;
    this.observed=new Map();
    this.headers=cookie?{cookie:'music_dl_session='+cookie}:{};
    this.resolved=new Map();this.failures=new Map();this.pending=new Map();
  }
  async request(path,params,signal,headers={},timeout=12500,body){
    const ctl=new AbortController();
    const timer=setTimeout(()=>ctl.abort(),timeout);
    try{
      const url=new URL(this.base+'/'+path);
      url.search=new URLSearchParams(params).toString();
      const init={method:body?'POST':'GET',redirect:'error',signal:AbortSignal.any([signal,ctl.signal]),
        headers:{...this.headers,...headers,'accept-encoding':'identity'}};
      if(body){
        Object.assign(init.headers,{'content-type':'application/json','x-requested-with':'XMLHttpRequest',origin:url.origin});
        init.body=JSON.stringify(body);
        init.headers['content-length']=String(Buffer.byteLength(init.body));
      }
      return this.options.socket?await this.options.transport(this.options.socket,url,init):await fetch(url,init);
    }finally{clearTimeout(timer)}
  }
  async search(q,signal,sources=platforms){
    if(!safeQuery(q))return [];
    if(this.options.socket&&sources.length>1){
      // A blocked provider must not hold the other platforms' results hostage.
      // Keep the first result from each working source in the initial page.
      const timeout=AbortSignal.timeout(5500);
      const batch=AbortSignal.any([signal,timeout]);
      const settled=await Promise.allSettled(sources.map(src=>this.search(q,batch,[src])));
      signal.throwIfAborted();
      const groups=settled.filter(r=>r.status==='fulfilled').map(r=>r.value);
      if(!groups.length)throw Error('music sources unavailable');
      const items=[];
      for(let i=0;i<Math.max(...groups.map(group=>group.length));i++){
        for(const group of groups)if(group[i])items.push(group[i]);
      }
      return [...new Map(items.map(t=>[t.id,t])).values()].sort((a,b)=>this.rank(a)-this.rank(b)).slice(0,60);
    }
    const args=new URLSearchParams({q,type:'song',page:'1',page_size:'30'});
    for(const source of sources)args.append('sources',source);
    const response=await this.request('search',args,AbortSignal.any([signal,AbortSignal.timeout(15000)]),{'HX-Request':'true'});
    const html=await smallText(response,5_000_000);
    if(!/song-card|暂无|没有找到|未找到|无结果|没有搜索到|没有搜到|无搜索结果|搜索结果为空/.test(html))throw Error('unexpected search response');
    const found=decodeCards(html);
    if(this.options.priority!=='auto')found.sort((a,b)=>this.rank(a)-this.rank(b));
    return found.slice(0,60);
  }
  rank(t){return t.source===this.options.priority?0:1}
  details(t){
    const obs=this.observed.get(t.id);
    const current=this.active(t),requestedQuality=this.options.quality||'high';
    return {source:current.source,failed:this.failed(t),requestedQuality,selectedQuality:qualityFor(current.source,requestedQuality),
      preview:!!current.preview||previewSource(current.source),...(obs?.expires>Date.now()?obs.data:{})};
  }
  observe(t,response){
    if(!response.ok)return;
    const h=response.headers,range=h.get('content-range');
    const bytes=Number(range?.match(/\/(\d+)$/)?.[1]||(response.status===200?h.get('content-length'):0))||0;
    const type=(h.get('content-type')||'').split(';')[0].toLowerCase();
    const format=({'audio/mpeg':'MP3','audio/mp3':'MP3','audio/flac':'FLAC','audio/x-flac':'FLAC','audio/ogg':'Ogg','audio/mp4':'M4A','audio/aac':'AAC','video/mp4':'MP4','audio/wav':'WAV'})[type]||'';
    if(this.observed.size>=128)this.observed.delete(this.observed.keys().next().value);
    const previous=this.observed.get(t.id),source=this.active(t).source;
    const prior=previous?.source===source&&previous.expires>Date.now()?previous.data:{};
    this.observed.set(t.id,{source,data:{...prior,bytes,format,...mediaFacts.get(response)},expires:Date.now()+3600000});
  }
  active(t){
    const hit=this.resolved.get(t.id);
    return hit?.expires>Date.now()?hit.track:t;
  }
  failed(t){return (this.failures.get(t.id)||0)>Date.now()}
  async lyrics(t,signal){
    const active=this.active(t);
    const r=await this.request('lyric',{...metadata(active),format:'line'},AbortSignal.any([signal,AbortSignal.timeout(10000)]));
    return smallText(r,512000);
  }
  async cover(t,signal){
    const url=safeCover(t.image);
    if(!url)throw Error('missing cover');
    return this.request('cover_proxy',{url,source:t.source},AbortSignal.any([signal,AbortSignal.timeout(12000)]));
  }
  // This is a media suitability check. The caller owns registration, private
  // provider binding and per-account download entitlement checks.
  async canDownload(t,signal){
    signal.throwIfAborted();
    if(!validResourceId(t.source,t.remoteId)||t.preview||previewSource(t.source))return false;
    const observed=this.observed.get(t.id);
    if(observed?.source===t.source&&observed.expires>Date.now()&&observed.data.preview)return false;
    if(t.source!=='soda')return true;
    try{
      // Only Soda exposes a per-resolution sample status via /inspect.
      // Discard the URL and all other provider data immediately.
      const limited=AbortSignal.any([signal,AbortSignal.timeout(8000)]);
      const r=await this.request('inspect',{...metadata(t),quality:qualityFor(t.source,this.options.quality||'high')},limited);
      const check=JSON.parse(await smallText(r,64000));
      return check.valid===true&&check.preview_only===false;
    }catch{signal.throwIfAborted();return false}
  }
  async download(t,signal){
    const denied=()=>Object.assign(Error('该平台暂未提供可下载的完整音频。'),{status:403});
    if(!await this.canDownload(t,signal))throw denied();
    const quality=qualityFor(t.source,this.options.quality||'high');
    const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),18000);
    try{
      const r=await this.request('download',{...metadata(t),quality},AbortSignal.any([signal,ctl.signal]),{},18000);
      const headers=r.headers;
      if(r.status!==200||!r.body||headers.has('content-range')||
        !/^attachment(?:;|$)/i.test(headers.get('content-disposition')||'')||
        !/^(?:audio\/[\w.+-]+|video\/mp4|application\/octet-stream)(?:;|$)/i.test(headers.get('content-type')||'')||
        headers.has('content-length')&&!(Number(headers.get('content-length'))>0)){
        await r.body?.cancel();throw denied();
      }
      const started=await startedAudio(r,t,true);
      if(!started||mediaFacts.get(started).preview){await started?.body.cancel();throw denied()}
      return started;
    }finally{clearTimeout(timer)}
  }
  async stream(t,range,signal,retry=false){
    if(this.failed(t))throw Error('unavailable');
    const pending=this.pending.get(t.id);
    if(pending){await pending;signal.throwIfAborted();if(this.failed(t))throw Error('unavailable')}
    const ctl=new AbortController();
    const timeout=setTimeout(()=>ctl.abort(),22000);
    const limited=AbortSignal.any([signal,ctl.signal]);
    const job=this.resolveStream(t,range,limited,retry);
    const done=job.then(()=>{},()=>{});
    this.pending.set(t.id,done);
    try{const response=await job;this.observe(t,response);return response}
    catch(e){
      if(!signal.aborted){
        if(this.failures.size>=500)this.failures.delete(this.failures.keys().next().value);
        this.failures.set(t.id,Date.now()+12000);
      }
      throw e;
    }finally{
      clearTimeout(timeout);
      if(this.pending.get(t.id)===done)this.pending.delete(t.id);
    }
  }
  async resolveStream(t,range,signal,retry){
    const current=this.active(t);
    const attempt=async candidate=>{
      const firstByte=new AbortController();
      const limit=this.options.firstByteMs??(this.options.fallback===false?12500:7500);
      const timer=setTimeout(()=>firstByte.abort(),limit);
      try{
        const quality=this.options.quality||'high';
        const selected=qualityFor(candidate.source,quality);
        // A VIP tag is an access condition, not proof of either full audio
        // or a sample. Probe only the track being played, using this profile.
        if(candidate.requiresMembership&&this.options.short!==false&&
          !await this.canDownload(candidate,AbortSignal.any([signal,firstByte.signal])))return;
        const response=await this.request('download',{...metadata(candidate),quality:selected,stream:'1'},
          AbortSignal.any([signal,firstByte.signal]),range?{range}:{},limit);
        if(response.status===416)return response;
        if([200,206].includes(response.status)&&/^(audio\/|application\/octet-stream|video\/mp4)/i.test(response.headers.get('content-type')||'')
          &&response.headers.get('content-length')!=='0'){
          const started=await startedAudio(response,candidate);
          if(started&&this.options.short!==false&&mediaFacts.get(started).preview){
            await started.body.cancel();return;
          }
          return started;
        }
        await response.body?.cancel();
      }catch(e){signal.throwIfAborted()}finally{clearTimeout(timer)}
    };
    if(!retry){
      const primary=await attempt(current);
      if(primary)return primary;
    }
    if(this.options.fallback===false)throw Error('source unavailable');
    const previous=this.resolved.get(t.id);
    const tried=new Set(retry&&previous?.expires>Date.now()?previous.tried:[]);
    if(current.id!==t.id)tried.add(current.id);
    const priority=this.options.priority;
    const pool=Object.hasOwn(sourceNames,priority)?[priority,...platforms]:platforms;
    const otherSources=[...new Set(pool)].filter(s=>s!==current.source&&s!==t.source&&
      (!previewSource(s)||this.options.short===false)).slice(0,4);
    for(const query of [t.title+' '+t.artist,t.title]){
      const alternatives=await this.search(query,signal,otherSources).catch(()=>{signal.throwIfAborted();return []});
      const matches=alternatives.filter(other=>same(current,other)&&same(t,other)&&!tried.has(other.id)&&allowedTrack(other,this.options))
        .sort((a,b)=>this.rank(a)-this.rank(b)||Math.abs(a.duration-t.duration)-Math.abs(b.duration-t.duration));
      for(const alt of matches){
        if(tried.size>=3)break;
        tried.add(alt.id);
        const res=await attempt(alt);
        if(!res)continue;
        if(this.resolved.size>=500)this.resolved.delete(this.resolved.keys().next().value);
        this.resolved.set(t.id,{track:alt,expires:Date.now()+3600_000,tried:[...tried]});
        return res;
      }
      if(tried.size>=3)break;
    }
    throw Error('unavailable');
  }
}
export async function relay(up,res,head,isCover=false,signal){
  if(isCover&&(!up.ok||!/^image\/(jpe?g|png|webp|avif|gif)(;|$)/i.test(up.headers.get('content-type')||''))){
    await up.body?.cancel();throw Error('cover');
  }
  for(const k of ['content-type','content-range','accept-ranges','content-length']){
    if(up.headers.has(k))res.setHeader(k,up.headers.get(k));
  }
  res.statusCode=up.status;
  if(head||!up.body||up.status===416){
    if(up.status===416)res.removeHeader('content-length');
    await up.body?.cancel();return res.end();
  }
  const source=Readable.fromWeb(up.body);
  const idle=setTimeout(()=>source.destroy(Error('stream timeout')),45000);
  source.on('data',()=>idle.refresh());
  try{await pipeline(source,res,{signal})}finally{clearTimeout(idle)}
}
