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
      image:d.cover||'',extra,public:false});
  }
  return [...tracks.values()];
}

async function smallText(response,limit){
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

export class MusicDL {
  constructor(base,cookie=''){
    const u=new URL(base);
    if(!['localhost','127.0.0.1','[::1]'].includes(u.hostname)||u.protocol!=='http:'||u.username||u.password||u.search||u.hash) throw Error('音乐源必须是本机 HTTP 服务');
    this.base=u.href.replace(/\/$/,'');
    this.headers=cookie?{cookie:'music_dl_session='+cookie}:{};
    this.resolved=new Map();this.failures=new Map();this.pending=new Map();
  }
  async request(path,params,signal,headers={},timeout=12500){
    const ctl=new AbortController();
    const timer=setTimeout(()=>ctl.abort(),timeout);
    try{
      return await fetch(this.base+'/'+path+'?'+new URLSearchParams(params),{
        redirect:'error',signal:AbortSignal.any([signal,ctl.signal]),headers:{...this.headers,...headers,'accept-encoding':'identity'}});
    }finally{clearTimeout(timer)}
  }
  async search(q,signal,sources=platforms){
    if(!safeQuery(q))return [];
    const args=new URLSearchParams({q,type:'song',page:'1',page_size:'30'});
    for(const source of sources)args.append('sources',source);
    const response=await this.request('search',args,AbortSignal.any([signal,AbortSignal.timeout(15000)]),{'HX-Request':'true'});
    const html=await smallText(response,5_000_000);
    if(!/song-card|暂无|没有找到|未找到|无结果|没有搜索到|没有搜到|无搜索结果|搜索结果为空/.test(html))throw Error('unexpected search response');
    return decodeCards(html).slice(0,60);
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
    if(!t.image)throw Error('missing cover');
    const url=new URL(t.image);
    if(!['https:','http:'].includes(url.protocol)||url.username||url.password||url.port||
      !/(^|\.)(126\.net|music\.163\.com|qpic\.cn|gtimg\.cn|y\.qq\.com|kugou\.com|kuwo\.cn|kwcdn\.kuwo\.cn)$/i.test(url.hostname))throw Error('cover host');
    return this.request('cover_proxy',{url:url.href,source:t.source},AbortSignal.any([signal,AbortSignal.timeout(12000)]));
  }
  async stream(t,range,signal,retry=false){
    if(this.failed(t))throw Error('unavailable');
    const pending=this.pending.get(t.id);
    if(pending){await pending;signal.throwIfAborted();if(this.failed(t))throw Error('unavailable')}
    const ctl=new AbortController();
    const timeout=setTimeout(()=>ctl.abort(),30000);
    const limited=AbortSignal.any([signal,ctl.signal]);
    const job=this.resolveStream(t,range,limited,retry);
    const done=job.then(()=>{},()=>{});
    this.pending.set(t.id,done);
    try{return await job}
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
      try{
        const response=await this.request('download',{...metadata(candidate),stream:'1'},signal,range?{range}:{});
        if(response.status===416)return response;
        if([200,206].includes(response.status)&&/^(audio\/|application\/octet-stream|video\/mp4)/i.test(response.headers.get('content-type')||'')
          &&response.headers.get('content-length')!=='0')return response;
        await response.body?.cancel();
      }catch(e){signal.throwIfAborted()}
    };
    if(!retry){
      const primary=await attempt(current);
      if(primary)return primary;
    }
    const previous=this.resolved.get(t.id);
    const tried=new Set(retry&&previous?.expires>Date.now()?previous.tried:[]);
    if(current.id!==t.id)tried.add(current.id);
    const otherSources=platforms.filter(s=>s!==current.source&&s!==t.source);
    for(const query of [t.title+' '+t.artist,t.title]){
      const alternatives=await this.search(query,signal,otherSources).catch(()=>{signal.throwIfAborted();return []});
      const matches=alternatives.filter(other=>same(current,other)&&same(t,other)&&!tried.has(other.id))
        .sort((a,b)=>Math.abs(a.duration-t.duration)-Math.abs(b.duration-t.duration));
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
export async function relay(up,res,head,isCover=false){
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
  try{await pipeline(source,res)}finally{clearTimeout(idle)}
}
