import {createHash} from 'node:crypto';
import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';

const platforms = ['netease','qq','kuwo','kugou'];
const decode = s => s.replace(/&(amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);/gi, (_,e) => {
  const n = Number(e.slice(1).replace(/^x/i,'0x'));
  return ({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"})[e] ?? (n>=0 && n<=0x10ffff?String.fromCodePoint(n):'');
});
const normalized = s => s.normalize('NFKC').replace(/\s+/g,' ').trim().toLowerCase();
const same = (a,b) => a.artist && a.artist!=='未知歌手' && normalized(a.title)===normalized(b.title) &&
  normalized(a.artist)===normalized(b.artist) && a.source!==b.source;
const safeQuery = q => q && q.length<=100 && !/[:/\\]|www\.|[\x00-\x1f]/i.test(q);

function decodeCards(html) {
  const tracks = new Map();
  for(const [tag] of html.matchAll(/<li\b[^>]*\bclass="song-card(?:\s[^"]*)?"[^>]*>/gi)){
    const d=Object.fromEntries(Array.from(tag.matchAll(/\bdata-([\w-]+)=(["'])(.*?)\2/gs), m=>[m[1],decode(m[3])]));
    if(!platforms.includes(d.source)||!d.id||!d.name||d.id.length>200||!safeQuery(d.id))continue;
    const id='s-'+createHash('sha256').update(d.source+'\n'+d.id).digest('hex').slice(0,26);
    let extra={};
    try {
      const meta=JSON.parse(d.extra||'{}');
      // Store only identifier fields needed by the resolver. Never keep signed URLs.
      for(const [key,value] of Object.entries(meta)){
        if(/^(?:song_?id|album_?id|mid|song_?mid|media_?mid|album_?mid|file_?id|hash|album_audio_id|audio_id|musicrid|filehash)$/i.test(key)
          && /^[\w.-]{1,160}$/.test(String(value)))extra[key]=String(value);
      }
    }catch{}
    tracks.set(id,{id,remoteId:d.id,title:d.name.slice(0,200),artist:(d.artist||'未知歌手').slice(0,200),
      album:(d.album||'').slice(0,200),duration:Math.max(0,Number(d.duration)||0),source:d.source,
      image:safeCover(d.cover),extra,public:false});
  }
  return [...tracks.values()];
}

function safeCover(value){
  try{
    const url=new URL(value);
    if(!['https:','http:'].includes(url.protocol)||url.username||url.password||url.port||
      !/(^|\.)(126\.net|music\.163\.com|qpic\.cn|gtimg\.cn|y\.qq\.com|kugou\.com|kuwo\.cn|kwcdn\.kuwo\.cn)$/i.test(url.hostname))return '';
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

// Commit to a source only once it actually produces audio. Keep one read
// ahead, and propagate cancellation to the original response body.
async function startedAudio(response){
  const reader=response.body.getReader();
  const first=await reader.read();
  if(first.done||!first.value?.length){
    await reader.cancel();return;
  }
  const body=new ReadableStream({
    start(controller){controller.enqueue(first.value)},
    async pull(controller){
      const next=await reader.read();
      if(next.done)controller.close();
      else controller.enqueue(next.value);
    },
    cancel(reason){return reader.cancel(reason)}
  });
  return new Response(body,{status:response.status,headers:response.headers});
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
    return {source:this.active(t).source,failed:this.failed(t),...(obs?.expires>Date.now()?obs.data:{})};
  }
  observe(t,response){
    if(!response.ok)return;
    const h=response.headers,range=h.get('content-range');
    const bytes=Number(range?.match(/\/(\d+)$/)?.[1]||(response.status===200?h.get('content-length'):0))||0;
    const type=(h.get('content-type')||'').split(';')[0].toLowerCase();
    const format=({'audio/mpeg':'MP3','audio/mp3':'MP3','audio/flac':'FLAC','audio/x-flac':'FLAC','audio/ogg':'Ogg','audio/mp4':'M4A','audio/aac':'AAC','video/mp4':'MP4','audio/wav':'WAV'})[type]||'';
    if(this.observed.size>=128)this.observed.delete(this.observed.keys().next().value);
    this.observed.set(t.id,{data:{bytes,format},expires:Date.now()+3600000});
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
        const selected=quality==='hires'&&candidate.source==='qq'?'lossless':quality;
        const response=await this.request('download',{...metadata(candidate),quality:selected,stream:'1'},
          AbortSignal.any([signal,firstByte.signal]),range?{range}:{},limit);
        if(response.status===416)return response;
        if([200,206].includes(response.status)&&/^(audio\/|application\/octet-stream|video\/mp4)/i.test(response.headers.get('content-type')||'')
          &&response.headers.get('content-length')!=='0')return await startedAudio(response);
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
    const otherSources=platforms.filter(s=>s!==current.source&&s!==t.source);
    for(const query of [t.title+' '+t.artist,t.title]){
      const alternatives=await this.search(query,signal,otherSources).catch(()=>{signal.throwIfAborted();return []});
      const matches=alternatives.filter(other=>same(current,other)&&same(t,other)&&!tried.has(other.id))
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
