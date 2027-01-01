import {createHash} from 'node:crypto';
import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {setTimeout as delay} from 'node:timers/promises';
import {matchQuery,sameCredits} from './variants.mjs';
import {allowedTrack,sourceNames,previewSource,translatedSources,audioLevels,tierBitrate,compatibleQuality as qualityFor} from './music-rules.mjs';
import {mp3FrameDuration} from './files.mjs';

// Keep automatic retries small. Discovery explicitly requests the larger catalog.
const platforms = ['netease','qq','kuwo','kugou'];
export {allowedTrack,sourceNames};
export const decode = s => s.replace(/&(amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);/gi, (_,e) => {
  const n = Number(e.slice(1).replace(/^x/i,'0x'));
  return ({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"})[e] ?? (n>=0 && n<=0x10ffff?String.fromCodePoint(n):'');
});
const same = (a,b) => sameCredits(a,b) &&
  a.source!==b.source && !b.preview && !previewSource(b.source) &&
  (!a.duration||!b.duration||Math.abs(a.duration-b.duration)<=3);
const safeQuery = q => q && q.length<=120 && !/[:/\\]|www\.|[\x00-\x1f]/i.test(q);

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
export function decodeCards(html,signatures) {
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
      image:providerCover(d.cover,d.source,signatures),extra,public:false,...(requiresMembership?{requiresMembership:true}:{})});
  }
  // Regex substrings can keep a multi-megabyte provider response alive.
  // Materialize only the approved fields before entering profile caches.
  return structuredClone([...tracks.values()]);
}

const neteaseArt=/(^|\.)(126\.net|127\.net|music\.163\.com|netease\.com)$/i;
const jamendoArt=/(^|\.)jamendo\.(?:net|com)$/i;
const sodaArt=/(^|\.)(qishui\.com|douyinpic\.com|douyinstatic\.com|byteimg\.com|bytecdn\.cn|bytecdntp\.com|pstatp\.com|snssdk\.com|ibytedtos\.com)$/i;
const otherArt=/(^|\.)(qpic\.cn|gtimg\.cn|y\.qq\.com|tencentmusic\.com|kugou\.com|kgimg\.com|kuwo\.cn|kwcdn\.com|migu\.cn|migumusic\.com|12530\.com|mzstatic\.com|scdn\.co|spotifycdn\.com|hdslb\.com|biliimg\.com|joox(?:cdn)?\.com|dmhmusic\.com|91q\.com|taihe\.com|bdstatic\.com|bdimg\.com|5sing\.com)$/i;

// This is the only form that may enter library.json or recent.json.
export function safeCover(value){
  try{
    if(!value||value.length>2048||/[\x00-\x1f\\]/.test(value))return '';
    const url=new URL(value.startsWith('//')?'https:'+value:value);
    if(!['https:','http:'].includes(url.protocol)||url.username||url.password||url.port)return '';
    const query=new URLSearchParams(url.search);
    url.search='';url.hash='';
    if(neteaseArt.test(url.hostname)){
      const size=query.get('param')?.match(/^([1-9]\d{0,2})y([1-9]\d{0,2})$/);
      url.searchParams.set('param',size&&Number(size[1])<=300&&Number(size[2])<=300?size[0]:'300y300');
    }else if(jamendoArt.test(url.hostname)){
      const type=query.get('type'),id=query.get('id'),width=query.get('width');
      if(/^(?:album|track|artist|playlist|user)$/.test(type)&&/^[1-9]\d{0,19}$/.test(id)){
        url.searchParams.set('type',type);url.searchParams.set('id',id);
        url.searchParams.set('width',/^[1-9]\d{0,2}$/.test(width)&&Number(width)<=300?width:'300');
      }
    }else if(!sodaArt.test(url.hostname)&&!otherArt.test(url.hostname))return '';
    return url.href;
  }catch{return ''}
}
// One idle timer per profile, including when no further cover is requested.
export class CoverSignatures extends Map {
  #timer;
  #next=Infinity;
  #retired=false;
  set(key,value){
    if(this.#retired)return this;
    super.set(key,value);
    if(value.expires<this.#next)this.#schedule(value.expires);
    return this;
  }
  #schedule(at){
    clearTimeout(this.#timer);
    this.#next=at;
    if(at===Infinity)return;
    this.#timer=setTimeout(()=>{
      const now=Date.now();
      let next=Infinity;
      for(const [key,{expires}] of this){
        if(expires<=now)this.delete(key);
        else next=Math.min(next,expires);
      }
      this.#schedule(next);
    },Math.max(1,at-Date.now()));
    this.#timer.unref?.();
  }
  retire(){
    this.#retired=true;
    clearTimeout(this.#timer);
    this.clear();
  }
}
// Keep short-lived CDN parameters in this profile's memory, never on a track.
// Preserve their original escaping and ordering instead of re-encoding them.
export function providerCover(value,source,signatures){
  const image=safeCover(value);
  if(!image||!signatures||source!=='soda'||!value.includes('?')||!image.startsWith('https:')||
    !sodaArt.test(new URL(image).hostname))return image;
  const query=value.split('#',1)[0].split('?')[1]||'';
  const fields=query.split('&').filter(field=>/^(?:x-expires|expires|x-signature|signature|sign|rk3s)=[\w.+/%=-]{1,512}$/i.test(field));
  if(!fields.some(s=>/^(?:x-signature|signature|sign)=/i.test(s)))return image;
  let expires=Date.now()+900_000;
  for(const field of fields){
    if(!/^(?:x-)?expires=/i.test(field))continue;
    const seconds=field.split('=')[1];
    if(!/^\d{1,12}$/.test(seconds))return image;
    expires=Math.min(expires,Number(seconds)*1000);
  }
  if(expires>Date.now()){
    signatures.delete(image);
    if(signatures.size>=512)signatures.delete(signatures.keys().next().value);
    // A single field may still reference the entire HTML page. Node 24 can
    // return that same string from structuredClone, so copy the approved bytes.
    const queryString=Buffer.from('?'+fields.join('&'),'utf8').toString('utf8');
    signatures.set(image,{query:queryString,expires});
  }
  return image;
}
function retryDelay(after){
  const ms=/^\d+$/.test(after)?Number(after)*1000:Date.parse(after)-Date.now();
  return Math.min(3600000,Math.max(2000,Number.isFinite(ms)?ms:30000));
}
// A broken or stalled error body must not change a decision made from headers.
function discardBody(response){
  response?.body?.cancel().catch(()=>{});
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

// v1.1.12 inspect can return a lower rendition with valid=true. Only retain
// positive, recording-specific evidence, never a provider URL or credentials.
const qqMedia={M500:'standard',M800:'high',O801:'ultra',F000:'lossless',Q000:'atmos',Q001:'atmos_51',AI00:'master'};
function inspectedFile(data,source,tier){
  if(data?.valid!==true||data.preview_only!==false)return;
  if(typeof data.url!=='string'||!/^https?:\/\//i.test(data.url))return;
  let url;
  try{url=new URL(data.url)}catch{return}
  if(url.username||url.password||!url.hostname)return;
  const filename=url.pathname.split('/').pop();
  if(!/\.(?:flac|ape|alac|wav|mp3|ogg|opus|aac|m4a|m4s|mp4|webm)$/i.test(filename))return;
  const rate=Number(String(data.bitrate).match(/^(\d{2,5})(?:\s*(?:kbps|kb\/s))?$/i)?.[1])||0;
  if(source==='bilibili'&&tier==='hires'){
    if(/(?:^|[-_.])30251\.(?:m4s|flac)$/i.test(filename))return {id:'hires'};
    return;
  }
  const prefix=source==='qq'&&filename.match(/^(M500|M800|O801|F000|Q000|Q001|AI00)[\w-]+\.(mp3|ogg|flac)$/i);
  if(prefix){
    const id=qqMedia[prefix[1].toUpperCase()];
    const type=prefix[2].toLowerCase(),expected=tierBitrate(source,id);
    if(type!==(id==='ultra'?'ogg':expected?'mp3':'flac'))return;
    if(rate&&expected&&Math.abs(rate-expected)>expected*.22)return;
    return {id};
  }
  if(/\.(?:flac|ape|alac|wav)$/i.test(filename)){
    // inspect estimates kbps from bytes and the advertised duration. It
    // does not inspect FLAC sample depth. Require an explicit marker.
    if(/(?:^|[._-])hi[-_]?res(?:[._-]|$)/i.test(filename))return tier==='hires'?{id:tier}:undefined;
    if(tier==='lossless')return {id:tier};
    return;
  }
  const expected=tierBitrate(source,tier);
  if(!expected||!rate||Math.abs(rate-expected)>expected*.15)return;
  // Jamendo's 96k MP3 and 112k Ogg overlap at the edges of their
  // estimated bitrates. Never infer a second choice from the same file.
  if(source==='jamendo'){
    const ogg=tier==='standard';
    if(/\.(ogg|mp3)$/i.test(filename)){
      if(ogg!==/\.ogg$/i.test(filename))return;
    }else if(['low','standard'].includes(tier)&&Math.abs(rate-expected)>=Math.abs(rate-(ogg?96:112)))return;
  }
  // Keep a temporary digest only. Signing fields and CDN host may vary
  // between checks, but cannot establish distinct lossy recordings.
  return {id:tier,path:createHash('sha256').update(url.pathname).digest('hex')};
}

// A catalog's duration may describe the full recording even when the selected
// stream is a sample. Only read positive evidence in the initial media block.
// A byte count alone says nothing about duration for a variable bitrate stream.
const mediaFacts=new WeakMap();
function matchesRange(range,response,prior){
  const type=(response.headers.get('content-type')||'').split(';')[0].toLowerCase();
  const bytes=response.headers.get('content-length');
  if(prior?.type&&prior.type!==type)return false;
  if(response.status===200)return (!range||/^bytes=0+-/.test(range))&&
    (!prior?.data.bytes||Number(bytes)===prior.data.bytes);
  const span=response.headers.get('content-range')?.match(/^bytes (\d+)-(\d+)\/(\d+)$/i);
  if(response.status!==206||!span)return false;
  const [first,last]=(range||'bytes=0-').slice(6).split('-'),total=Number(span[3]);
  const start=first?Number(first):Math.max(0,total-Number(last));
  return Number.isSafeInteger(total)&&Number(span[1])===start&&Number(span[2])>=start&&Number(span[2])<total&&
    (!first||!last||Number(span[2])<=Number(last))&&
    (bytes===null||Number(bytes)===Number(span[2])-start+1)&&
    (!prior?.data.bytes||prior.data.bytes===total);
}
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
    if(v>1||v===1&&i+36>b.length)return;
    const rate=b.readUInt32BE(i+(v?24:16)),duration=v?b.readBigUInt64BE(i+28):b.readUInt32BE(i+20);
    if(rate&&duration&&duration!==(v?0xffffffffffffffffn:0xffffffff))return Number(duration)/rate;
    return;
  }
  // MPEG Layer III with a Xing or Info frame count. Ignore ordinary CBR
  // headers, embedded tags and unrecognised containers instead of guessing.
  let i=0;
  if(b.length>=10&&b.toString('ascii',0,3)==='ID3'){
    i=10+((b[6]&127)<<21)+((b[7]&127)<<14)+((b[8]&127)<<7)+(b[9]&127);
  }
  return mp3FrameDuration(b.subarray(i));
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
  // Reuse the first playback bytes. FLAC STREAMINFO carries the sample
  // rate and bit depth even when the provider supplies no tier name.
  if(prefix.length>=26&&/^bytes 0-/.test(response.headers.get('content-range')||'bytes 0-')){
    const b=Buffer.from(prefix.buffer,prefix.byteOffset,26);
    if(b.readUInt32BE(0)===0x664c6143&&(b[4]&127)===0&&b.readUIntBE(5,3)===34){
      const rate=b.readUInt32BE(18)>>>12,bits=((b.readUInt16BE(20)>>>4)&31)+1;
      if(rate>0&&bits>=4)facts.observedQuality=rate>48000&&bits>16?'hires':'lossless';
    }
  }
  if(duration>0&&duration<86400)facts.observedDuration=duration;
  if(t.preview||previewSource(t.source)||duration>0&&duration<60&&(!t.duration||t.duration>=60))facts.preview=true;
  mediaFacts.set(started,facts);
  return started;
}

// Node 22 fetch can stop observing aborts after headers and GC. Cancel its
// reader directly, even when a slow client has stopped pulling chunks.
function cancellableBody(body,signal){
  const reader=body.getReader();
  let finished=false,abort;
  function finish(){
    if(finished)return false;
    finished=true;
    signal.removeEventListener('abort',abort);
    return true;
  }
  return new ReadableStream({
    start(controller){
      abort=()=>{
        if(!finish())return;
        controller.error(signal.reason);
        reader.cancel(signal.reason).catch(()=>{});
      };
      if(signal.aborted)abort();
      else signal.addEventListener('abort',abort,{once:true});
    },
    async pull(controller){
      try{
        const chunk=await reader.read();
        if(finished)return;
        if(chunk.done){finish();controller.close()}
        else controller.enqueue(chunk.value);
      }catch(error){if(finish())controller.error(error)}
    },
    cancel(reason){if(finish())return reader.cancel(reason)}
  });
}

export class MusicDL {
  constructor(base,cookie='',options={}){
    const u=new URL(base);
    if(!['localhost','127.0.0.1','[::1]'].includes(u.hostname)||u.protocol!=='http:'||u.username||u.password||u.search||u.hash) throw Error('音乐源必须是本机 HTTP 服务');
    this.base=u.href.replace(/\/$/,'');
    this.options=options;
    this.coverSignatures=options.coverSignatures||new CoverSignatures();
    this.lyricHolds=options.lyricHolds||new Map();
    this.knownQQ=options.knownQQ||new Map();
    this.observed=new Map();
    this.headers=cookie?{cookie:'music_dl_session='+cookie}:{};
    this.resolved=new Map();this.failures=new Map();this.pending=new Map();this.replayed=new Set();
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
      if(this.options.socket)return await this.options.transport(this.options.socket,url,init);
      const response=await fetch(url,init);
      if(!response.body)return response;
      const stream=cancellableBody(response.body,init.signal);
      return new Response(stream,{status:response.status,headers:response.headers});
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
    const found=decodeCards(html,sources.includes('soda')?this.coverSignatures:undefined);
    if(this.options.priority!=='auto')found.sort((a,b)=>this.rank(a)-this.rank(b));
    return found.slice(0,60);
  }
  rank(t){return t.source===this.options.priority?0:1}
  rememberAlternates(group,expires){
    const qq=group.find(t=>t.source==='qq');
    if(!qq||!this.options.retryTransient)return;
    const tracks=group.filter(t=>t.duration&&qq.duration&&platforms.includes(t.source)&&same(qq,t));
    this.knownQQ.delete(qq.id);
    if(!tracks.length)return;
    if(this.knownQQ.size>=128)this.knownQQ.delete(this.knownQQ.keys().next().value);
    this.knownQQ.set(qq.id,{tracks,expires});
  }
  async *replacements(t,sources,signal,busy){
    // Reuse only this profile's recent matches. Playback still validates
    // the current metadata, filters, access and first audio byte.
    const automatic=t.source==='qq'&&this.options.retryTransient&&this.options.priority==='auto';
    const known=automatic&&this.knownQQ.get(t.originalId||t.id);
    if(known?.expires>Date.now()&&t.duration)yield known.tracks.filter(x=>sources.includes(x.source));
    const [first,title]=[...new Set([matchQuery(t),t.title])].filter(safeQuery);
    if(!first||!sources.length)return;
    const stop=new AbortController(),pending=new Map(),misses=[];
    const batch=AbortSignal.any([signal,stop.signal]);
    const start=(group,query)=>{
      group=group.filter(source=>!busy.has(source));
      if(!group.length)return;
      const searchSignal=AbortSignal.any([batch,AbortSignal.timeout(5500)]);
      pending.set(group[0],this.search(query,searchSignal,group)
        .then(tracks=>({group,query,tracks}),()=>({group})));
    };
    const groups=this.options.socket?sources.map(source=>[source]):[sources];
    for(const group of groups)start(group,first);
    // Give fast exact hits first choice. A stalled provider must not hold
    // back a healthy provider's title-only pass for its whole timeout.
    const titleDelay=automatic&&title&&groups.length>1&&delay(350,null,{signal:batch}).catch(()=>null);
    let titleReady=false;
    try{
      while(pending.size||misses.length){
        if(!pending.size||titleReady)for(const group of misses.splice(0))start(group,title);
        if(!pending.size)break;
        const next=await (pending.get(this.options.priority)||
          Promise.race(titleDelay&&misses.length?[...pending.values(),titleDelay]:pending.values()));
        signal.throwIfAborted();
        if(!next){titleReady=true;continue}
        const {group,query,tracks}=next;
        pending.delete(group[0]);
        if(!tracks)continue;
        if(tracks.length)yield tracks;
        if(title&&query===first)misses.push(group);
      }
    }finally{stop.abort()}
  }
  details(t){
    const obs=this.observed.get(t.id),failure=this.failures.get(t.id);
    const current=this.active(t),requestedQuality=this.options.quality||'high';
    return {source:current.source,failed:this.failed(t),requestedQuality,selectedQuality:qualityFor(current.source,requestedQuality),
      ...(failure?.restartUntil>Date.now()?{restart:true}:{}),
      preview:!!current.preview||previewSource(current.source),...(obs?.source===current.source&&obs.expires>Date.now()?obs.data:{}),
      ...(failure?.reportUntil>Date.now()?{ref:failure.ref,reason:failure.reason,noRetry:failure.noRetry}:{})};
  }
  observe(t,response,reason){
    if(!response.ok)return;
    const h=response.headers,range=h.get('content-range');
    const bytes=Number(range?.match(/\/(\d+)$/)?.[1]||(response.status===200?h.get('content-length'):0))||0;
    const type=(h.get('content-type')||'').split(';')[0].toLowerCase();
    const format=({'audio/mpeg':'MP3','audio/mp3':'MP3','audio/flac':'FLAC','audio/x-flac':'FLAC','audio/ogg':'Ogg','audio/mp4':'M4A','audio/aac':'AAC','video/mp4':'MP4','audio/wav':'WAV'})[type]||'';
    if(this.observed.size>=128)this.observed.delete(this.observed.keys().next().value);
    const previous=this.observed.get(t.id),source=this.active(t).source;
    const prior=previous?.source===source&&previous.expires>Date.now()?previous.data:{};
    const observation={source,type,data:{...prior,bytes,format,...mediaFacts.get(response)},expires:Date.now()+3600000,
      resumedUntil:previous?.source===source?previous.resumedUntil:0};
    if(t.source==='qq'&&source!==t.source&&reason)observation.data.reason=reason;
    this.observed.set(t.id,observation);
    // The download policy checks the original id, never a playback attempt.
    if(t.originalId&&source===t.source){
      if(this.observed.size>=128)this.observed.delete(this.observed.keys().next().value);
      this.observed.set(t.originalId,observation);
    }
  }
  // Only the same profile's take may carry a replacement to another tier.
  // Offset, file identity and failures remain separate for each encoding.
  resolutions(t){
    return t.originalId&&this.options.fallback!==false&&this.options.renditions||this.resolved;
  }
  active(t){
    const hit=this.resolutions(t).get(t.id);
    return hit?.expires>Date.now()?hit.track:t;
  }
  // Carry only the recording within this profile. Byte offsets, observations
  // and failures belong to the previous decoder, even at the same quality.
  resumeRecording(t,prior){
    const id=t.originalId+'@'+prior,resolved=this.resolutions(t);
    if(resolved.has(t.id)||this.observed.has(t.id)||this.pending.has(t.id))return;
    const failure=this.failures.get(id);
    if(failure?.noRetry&&failure.until>Date.now())throw Object.assign(Error('请稍后重试'),{status:409});
    const hit=resolved.get(id);
    if(!hit||hit.expires<=Date.now()||this.options.fallback===false)return;
    this.rememberRecording(t,hit);
  }
  failed(t){return (this.failures.get(t.id)?.until||0)>Date.now()}
  markFailure(t,ref,{continuation,interrupted,reason,noRetry,retryAfter}){
    if(this.failures.size>=500)this.failures.delete(this.failures.keys().next().value);
    const now=Date.now();
    const restart=(continuation||interrupted)&&!noRetry;
    const hold=retryAfter??(noRetry&&(t.originalId||continuation||reason==='limited'||reason==='denied')?30000:2000);
    this.failures.set(t.id,{until:now+hold,restartUntil:restart?now+30000:0,reportUntil:ref?now+Math.max(30000,hold):0,ref,interrupted,reason,noRetry});
  }
  async lyrics(t,signal,timeout=10000){
    const active=this.active(t);
    const hold=this.lyricHolds.get(active.source);
    const busy=(status,retryAfter)=>Object.assign(Error('歌词服务繁忙，请稍后重试'),{status,retryAfter});
    const now=Date.now();
    if(hold?.until>now)throw busy(hold.status,hold.until-now);
    const format=translatedSources.includes(active.source)?'auto':'line';
    const limited=AbortSignal.any([signal,AbortSignal.timeout(timeout)]);
    const r=await this.request('lyric',{...metadata(active),format},limited);
    if(!r.ok&&(r.status===429||r.headers.has('retry-after'))){
      const status=r.status===429?429:503,retryAfter=retryDelay(r.headers.get('retry-after'));
      const until=Date.now()+retryAfter;
      if(until>(this.lyricHolds.get(active.source)?.until||0))this.lyricHolds.set(active.source,{status,until});
      // A reset while discarding the body must not replace the retry headers.
      discardBody(r);
      throw busy(status,retryAfter);
    }
    // A Unix socket closed mid-body can report ECONNRESET after our deadline.
    const lrc=await smallText(r,512000).catch(e=>{limited.throwIfAborted();throw e});
    // The resolver's line format discards translations. Keep the first
    // clock on each raw row so older players never seek to individual words.
    return lrc.split(/\r?\n/).map(row=>{
      if(format==='line')return row;
      let first=true;
      return row.replace(/\[\d+:\d+(?:[.:]\d+)?\]/g,stamp=>{
        if(!first)return '';
        first=false;return stamp;
      });
    }).filter(row=>!/^\s*(?:\[\d+:\d+(?:[.:]\d+)?\])?\s*纯音乐\s*\/\s*无歌词\s*$/.test(row)).join('\n');
  }
  async inspectLevels(t,signal,trace={}){
    const {source}=t,verified=new Map();
    if(t.preview||previewSource(source))return {source,state:'preview',tiers:[]};
    if(!validResourceId(source,t.remoteId))return {source,state:'unknown',tiers:[]};
    const candidates=['standard','high','lossless','hires','higher','low'].filter(id=>qualityFor(source,id)===id);
    if(source==='qq')candidates.push('master');
    const limited=AbortSignal.any([signal,AbortSignal.timeout(7500)]);
    let next=0,preview=false,stop=false;
    const worker=async()=>{
      while(next<candidates.length&&!limited.aborted&&!stop){
        const tier=candidates[next++];
        if(verified.has(tier))continue;
        try{
          const response=await this.request('inspect',{...metadata(t),quality:tier},limited,{},6000);
          if(response.status===429)stop=true;
          else if(response.status>=500)trace.reason='upstream';
          const data=JSON.parse(await smallText(response,65536));
          if(data?.reason==='rate_limited')stop=true;
          else if(['upstream_timeout','upstream_unavailable'].includes(data?.reason))trace.reason='upstream';
          if(data?.valid===true&&data.preview_only===true)preview=true;
          const match=inspectedFile(data,source,tier);
          if(!match)continue;
          verified.set(match.id,match);
          // The QQ resolver falls down its own ordered ladder. Only probe
          // additional premium encodings after a premium file was confirmed.
          if(source==='qq'&&(tier==='master'||tier==='lossless')){
            const premium=['ultra','lossless','atmos','atmos_51','master'];
            const top=premium.indexOf(match.id);
            if(top>0)candidates.push(...premium.slice(0,top).filter(id=>!candidates.includes(id)));
          }
        }catch{signal.throwIfAborted();trace.reason='upstream'}
      }
    };
    await Promise.all([worker(),worker()]);
    signal.throwIfAborted();
    if(stop)trace.reason='limited';
    else if(limited.aborted)trace.reason='timeout';
    const paths=new Map();
    for(const {path} of verified.values())if(path)paths.set(path,(paths.get(path)||0)+1);
    const tiers=Object.keys(audioLevels).filter(id=>{
      const match=verified.get(id);
      return match&&(!match.path||paths.get(match.path)===1);
    });
    return {source,tiers,state:tiers.length?'ready':preview?'preview':'unknown'};
  }
  async cover(t,signal){
    let url=safeCover(t.image);
    if(!url)throw Error('missing cover');
    const signature=t.source==='soda'&&this.coverSignatures.get(url);
    if(signature?.expires>Date.now())url+=signature.query;
    else if(signature)this.coverSignatures.delete(url);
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
  async stream(t,range,signal,retry=false,retryId,trace){
    signal.throwIfAborted();
    const pending=this.pending.get(t.id);
    // A concurrent Range request may have already performed the switch. Do
    // not replay its retry flag or fan out again after a failed resolution.
    if(pending){
      await pending;signal.throwIfAborted();
      if(retry!=='manual')retry=false;
    }
    if(retry==='manual'){
      // A click starts one new rendition. Its subsequent byte ranges and
      // WebKit delegate must stick with the source chosen by the first read.
      const key=retryId&&/^[a-zA-Z0-9_-]{1,64}$/.test(retryId)?t.id+'|'+retryId:null;
      if(key&&this.replayed.has(key))retry=false;
      else{
        if(key){
          if(this.replayed.size>=500)this.replayed.delete(this.replayed.values().next().value);
          this.replayed.add(key);
        }
        this.resolutions(t).delete(t.id);this.observed.delete(t.id);
      }
    }
    const offset=!!range&&!/^bytes=0+-/.test(range);
    const prior=this.observed.get(t.id),failure=this.failures.get(t.id);
    const switchSource=retry===true&&this.options.fallback!==false;
    if(failure?.noRetry&&failure.until>Date.now()&&retry!=='manual'&&(offset||!switchSource)){
      if(trace)Object.assign(trace.info,{kind:'cooldown',reason:failure.reason,noRetry:true,continuation:offset});
      throw Error('unavailable');
    }
    // A dropped stream is different from an unsuccessful resolution. Allow
    // one immediate continuation, still subject to all original range checks.
    const resume=!retry&&offset&&failure?.interrupted&&failure.restartUntil>Date.now()&&
      prior?.data.bytes>0&&prior.expires>Date.now()&&!(prior.resumedUntil>Date.now());
    if(retry)this.failures.delete(t.id);
    else if(resume)prior.resumedUntil=Date.now()+30000;
    else if(this.failed(t)){
      if(trace)trace.info.kind='cooldown';
      throw Error('unavailable');
    }
    const ctl=new AbortController();
    const timeout=setTimeout(()=>ctl.abort(),22000);
    const limited=AbortSignal.any([signal,ctl.signal]);
    const continuation=t.originalId?offset||(!switchSource&&this.observed.has(t.id)):offset&&this.observed.has(t.id);
    const info=trace?.info||{};
    info.continuation=continuation;
    if(switchSource&&failure?.noRetry&&failure.reportUntil>Date.now()){
      info.reason=failure.reason;info.noRetry=true;
      if(failure.until>Date.now())info.retryAfter=failure.until-Date.now();
    }
    const job=this.resolveStream(t,range,limited,switchSource,continuation,info);
    const done=job.then(()=>{},()=>{});
    this.pending.set(t.id,done);
    try{
      const response=await job;
      if(resume&&response.status===206&&trace)trace.info.kind='recovered';
      this.failures.delete(t.id);this.observe(t,response,info.reason);return response;
    }
    catch(e){
      if(!signal.aborted){
        this.markFailure(t,trace?.ref,info);
        info.kind=continuation?'range':limited.aborted?'timeout':info.kind||'unavailable';
      }
      throw e;
    }finally{
      clearTimeout(timeout);
      if(this.pending.get(t.id)===done)this.pending.delete(t.id);
    }
  }
  async resolveStream(t,range,signal,retry,continuation,trace){
    const current=this.active(t);
    if(trace&&current.source!==t.source)trace.actual=current.source;
    const prior=this.observed.get(t.id);
    if(continuation&&(!prior||prior.expires<=Date.now()||prior.source!==current.source))throw Error('restart required');
    const canRace=this.options.retryTransient&&current.source==='qq'&&current===t&&!retry&&!continuation&&
      this.options.fallback!==false&&this.options.priority!=='qq'&&!this.observed.has(t.id)&&
      (!range||/^bytes=0+-/.test(range))&&!!matchQuery(t);
    const attempt=async(candidate,attemptSignal=signal,busy)=>{
      const primaryTrace=candidate===current&&trace;
      let phase='headers';
      const firstByte=new AbortController();
      const limit=this.options.firstByteMs??(this.options.fallback===false?12500:
        candidate.source==='qq'&&this.options.retryTransient?10500:7500);
      const retryQQ=this.options.retryTransient&&candidate===current&&current.source==='qq';
      // Keep the full first-read window. A retry must fit before the
      // browser's 14.5 s handover timeout and the shared 22 s deadline.
      const grace=retryQQ&&!continuation?Math.max(0,Math.min(3000,limit*.4,14000-limit)):0;
      const timer=setTimeout(()=>firstByte.abort(),limit+grace);
      try{
        const quality=this.options.quality||'high';
        const selected=qualityFor(candidate.source,quality);
        // A VIP tag is an access condition, not proof of either full audio
        // or a sample. Probe only the track being played, using this profile.
        if(candidate.requiresMembership&&this.options.short!==false&&
          !await this.canDownload(candidate,AbortSignal.any([attemptSignal,firstByte.signal])))return;
        const budget=AbortSignal.any([attemptSignal,firstByte.signal]);
        // A connection reset can arrive between the 206 headers and the
        // first byte. Only retry while nothing has reached the listener.
        const open=async(readSignal=budget)=>{
          phase='headers';
          const start=performance.now();
          const response=await this.request('download',{...metadata(candidate),quality:selected,stream:'1'},
            readSignal,range?{range}:{},limit);
          if(primaryTrace)primaryTrace.headersMs=performance.now()-start;
          if(readSignal.aborted){discardBody(response);readSignal.throwIfAborted()}
          if(![200,206].includes(response.status))return response;
          phase='body';
          if((continuation||canRace)&&!matchesRange(range,response,continuation?prior:null)||
            !/^(audio\/|application\/octet-stream|video\/mp4)/i.test(response.headers.get('content-type')||'')||
            response.headers.get('content-length')==='0'){
            if(primaryTrace){primaryTrace.phase=phase;primaryTrace.reason='invalid'}
            discardBody(response);return;
          }
          return startedAudio(response,candidate);
        };
        let response;
        if(retryQQ){
          // Leave time for one sequential retry, including the very first
          // read. Stop this timer as soon as the first audio byte arrives.
          const read=new AbortController(),start=performance.now();
          const slice=continuation?Math.min(3800,limit*.4):limit;
          const alarm=setTimeout(()=>read.abort(),slice);
          try{response=await open(AbortSignal.any([budget,read.signal]))}catch(e){
            budget.throwIfAborted();
            if(!read.signal.aborted&&!['ECONNRESET','EPIPE','ETIMEDOUT','UND_ERR_SOCKET','ERR_STREAM_PREMATURE_CLOSE'].includes(e.code||e.cause?.code))throw e;
            response=null;
          }finally{clearTimeout(alarm)}
          if(response===null||[502,503,504].includes(response?.status)&&!response.headers.has('retry-after')){
            if(primaryTrace){
              primaryTrace.upstream=response?.status||0;
              primaryTrace.reason=read.signal.aborted?'timeout':response?'upstream':'network';
              primaryTrace.phase=phase;primaryTrace.firstMs=performance.now()-start;
            }
            discardBody(response);
            await delay(240,undefined,{signal:budget});
            if(primaryTrace)primaryTrace.retried=true;
            response=await open();
          }
        }else response=await open();
        if(!response)return;
        if(budget.aborted){discardBody(response);budget.throwIfAborted()}
        if(!response.ok&&(response.status===429||response.headers.has('retry-after')))busy?.add(candidate.source);
        if(primaryTrace&&!response.ok){
          primaryTrace.upstream=response.status;primaryTrace.phase='headers';
          const after=response.headers.get('retry-after');
          if([401,403,404,410,429].includes(response.status)||after!==null)primaryTrace.noRetry=true;
          if(after!==null)primaryTrace.retryAfter=retryDelay(after);
          primaryTrace.reason=response.status===429?'limited':[401,403].includes(response.status)?'denied':
            response.status===404?'missing':response.status===416?'range':'upstream';
          // The pinned resolver maps every failed URL lookup to this one
          // fixed 404. Do not record its body or infer credential expiry.
          if(candidate.source==='qq'&&response.status===404&&response.headers.get('content-length')==='17'&&
            /^text\/plain\b/i.test(response.headers.get('content-type')||'')){
            if(await response.text().catch(()=>budget.throwIfAborted())==='Failed to get URL'){
              // The resolver collapses its 10 s lookup deadline and immediate
              // misses into one 404. Don't add another probe after a slow miss.
              primaryTrace.reason=primaryTrace.headersMs>=9500?'slow':'resolve';
            }
            return;
          }
        }
        if(response.status===416){
          const total=response.headers.get('content-range')?.match(/^bytes \*\/(\d+)$/i);
          // A byte-zero request in a race cannot be satisfied by a 416.
          // A real out-of-bounds seek or a locked source still returns it.
          if(canRace){discardBody(response);return}
          if(continuation&&total&&prior.data.bytes&&Number(total[1])!==prior.data.bytes){
            discardBody(response);return;
          }
          return response;
        }
        if(mediaFacts.has(response)&&(this.options.short===false||!mediaFacts.get(response).preview))return response;
        if(primaryTrace&&mediaFacts.get(response)?.preview)primaryTrace.reason='preview';
        discardBody(response);
      }catch(e){
        attemptSignal.throwIfAborted();
        if(primaryTrace){
          primaryTrace.phase=phase;primaryTrace.reason=firstByte.signal.aborted?'timeout':'network';
          if(firstByte.signal.aborted)primaryTrace.kind='timeout';
        }
      }finally{clearTimeout(timer)}
    };
    if(canRace){
      // Only a slow first play may overlap one backup. A failed backup
      // cannot cancel a working original. Never race a seek or a manual lock.
      const main=new AbortController(),spare=new AbortController();
      const primary=attempt(current,AbortSignal.any([signal,main.signal]));
      const backupSignal=AbortSignal.any([signal,spare.signal]);
      const gate=new AbortController();
      const wait=delay(this.options.alternateDelayMs??3200,null,{signal:AbortSignal.any([backupSignal,gate.signal])});
      const first=await Promise.race([primary.then(response=>({response})),wait]).finally(()=>gate.abort());
      if(first?.response)return first.response;
      const backup=this.findReplacement(t,current,attempt,backupSignal,retry);
      if(!first){
        const winner=await Promise.race([primary.then(response=>({response})),backup.then(choice=>({choice}))]);
        if(winner.response){
          spare.abort();backup.then(hit=>hit?.response.body?.cancel(),()=>{}).catch(()=>{});
          return winner.response;
        }
        if(winner.choice){
          main.abort();primary.then(r=>r?.body?.cancel(),()=>{}).catch(()=>{});
          if(trace)trace.reason='slow';
          return this.chooseReplacement(t,winner.choice);
        }
        const [original,choice]=await Promise.all([primary,backup]);
        if(original)return original;
        if(choice)return this.chooseReplacement(t,choice);
      }else{
        const choice=await backup;
        if(choice)return this.chooseReplacement(t,choice);
      }
      throw Error('unavailable');
    }
    if(!retry||continuation){
      const primary=await attempt(current);
      if(primary)return primary;
    }
    // A byte offset belongs to one encoded file. To change providers the
    // browser must open a fresh stream at byte zero and seek in seconds.
    if(continuation||this.options.fallback===false)throw Error('source unavailable');
    const choice=await this.findReplacement(t,current,attempt,signal,retry);
    if(!choice)throw Error('unavailable');
    return this.chooseReplacement(t,choice);
  }
  rememberRecording(t,hit){
    const resolved=this.resolutions(t);
    if(resolved.size>=500)resolved.delete(resolved.keys().next().value);
    resolved.set(t.id,hit);
  }
  chooseReplacement(t,{track,response,tried}){
    this.rememberRecording(t,{track,expires:Date.now()+3600_000,tried});
    return response;
  }
  async findReplacement(t,current,attempt,signal,retry){
    const previous=this.resolutions(t).get(t.id);
    const tried=new Set(retry&&previous?.expires>Date.now()?previous.tried:[]);
    if(current.id!==t.id)tried.add(current.id);
    if(tried.size>=3)return null;
    const priority=this.options.priority;
    const pool=Object.hasOwn(sourceNames,priority)?[priority,...platforms]:platforms;
    const otherSources=[...new Set(pool)].filter(s=>s!==current.source&&s!==t.source&&
      (!previewSource(s)||this.options.short===false)).slice(0,4);
    const busy=new Set();
    for await(const alternatives of this.replacements(t,otherSources,signal,busy)){
      const matches=alternatives.filter(other=>same(current,other)&&same(t,other)&&!tried.has(other.id)&&allowedTrack(other,this.options))
        .sort((a,b)=>this.rank(a)-this.rank(b)||Math.abs(a.duration-t.duration)-Math.abs(b.duration-t.duration));
      for(const alt of matches){
        if(tried.size>=3)break;
        if(busy.has(alt.source))continue;
        tried.add(alt.id);
        const response=await attempt(alt,signal,busy);
        if(!response)continue;
        if(response.status===416){discardBody(response);continue}
        return {track:alt,response,tried:[...tried]};
      }
      if(tried.size>=3)break;
    }
    return null;
  }
}
export async function relay(up,res,head,isCover=false,signal,onReadError){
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
  // Observe origin failures before pipeline destroys the response. A reader
  // closed by a client seek, song change or logout is not an origin failure.
  if(onReadError)source.once('error',()=>{
    if(!signal?.aborted&&!res.destroyed)onReadError();
  });
  const idle=setTimeout(()=>source.destroy(Error('stream timeout')),45000);
  source.on('data',()=>idle.refresh());
  try{await pipeline(source,res,{signal})}finally{clearTimeout(idle)}
}
