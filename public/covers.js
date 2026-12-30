// Native lazy loading can still request dozens of full-sized provider images
// on a long playlist. Keep connections available for audio, seek and navigation.
const coverQueue=(()=>{
  const waiting=new Map(),running=new Map(),cache=new Map(),primary=new WeakMap();
  const maximum=16*1024*1024,limit=64;
  let cacheBytes=0,suspended=false,resumeTimer,frame=0,upcoming='';
  function discard(key){
    const item=cache.get(key);
    for(const img of item.images)img.removeAttribute('src');
    URL.revokeObjectURL(item.src);cacheBytes-=item.size;cache.delete(key);
  }
  function makeRoom(bytes){
    for(const [key,item] of cache){
      if(cache.size<limit&&cacheBytes+bytes<=maximum)return true;
      if(!item.images.size)discard(key);
    }
    return cache.size<limit&&cacheBytes+bytes<=maximum;
  }
  function reset(){
    upcoming='';
    for(const key of cache.keys())discard(key);
    for(const item of waiting.values())clearTimeout(item.retry);
    waiting.clear();
    for(const ctl of running.values())ctl.abort();
    visibility.disconnect();
    for(const img of document.querySelectorAll('img[data-cover-url],img[data-cover-alternates]')){
      if(primary.has(img)){img.dataset.coverUrl=primary.get(img);primary.delete(img)}
      delete img.dataset.coverAlternates;
      if(img.dataset.coverUrl)visibility.observe(img);
    }
    resume();
  }
  function unavailable(img,key){
    visibility.unobserve(img);
    // Borrow artwork only from this signed-in result's opaque song handles.
    // Put even a full-size fallback through the same budget and profile check.
    const paths=owner&&!leaving&&img.dataset.coverAlternates?
      [...new Set(img.dataset.coverAlternates.split(/\s+/))].filter(p=>p!==key&&/^\/api\/cover\/s-[\w-]{1,98}$/.test(p)).slice(0,3):[];
    if(paths.length){
      if(!primary.has(img))primary.set(img,key);
      img.removeAttribute('src');
      img.dataset.coverUrl=paths.shift();
      img.dataset.coverAlternates=paths.join(' ');
      visibility.observe(img);
      return true;
    }
    primary.delete(img);
    delete img.dataset.coverAlternates;
    delete img.dataset.coverUrl;
    if(img.closest('.browseArt,.browseFeature,.browseSleeve')){
      discovery.lostCover(img,key);img.remove();
    }
    else img.src=artworkURL('/compact/radio.webp');
    return false;
  }
  function settle(key,item){
    if(!item)discovery.lostCover(null,key);
    for(const img of waiting.get(key)?.images||[]){
      if(!img.isConnected)continue;
      if(item){
        item.images.add(img);img.src=item.src;
        continue;
      }
      unavailable(img,key);
    }
    waiting.delete(key);
  }
  async function fetchCover(key,ctl){
    const expiry=setTimeout(()=>ctl.abort('timeout'),18000);
    try{
      const r=await fetch(key,{signal:ctl.signal,priority:'low',credentials:'same-origin',
        headers:{'X-Music-User':viewer?.id||'guest'}});
      // A brief gateway error must not pin a visible playlist to the
      // placeholder for the entire missing-art cooldown. One retry joins
      // the normal low-priority queue, never a parallel load or a hot loop.
      const pending=waiting.get(key);
      if(!ctl.signal.aborted&&pending&&!pending.retried&&key.startsWith('/api/explore-cover/')&&
         [502,503,504].includes(r.status)&&!r.headers.has('retry-after')){
        pending.retried=true;
        pending.retry=setTimeout(()=>{pending.retry=0;if(waiting.get(key)===pending)schedule()},850);
        await r.body?.cancel();return;
      }
      if(!r.ok||!/^image\/(jpeg|png|webp|gif|avif)\b/i.test(r.headers.get('content-type')||'')||
         Number(r.headers.get('content-length'))>maximum){await r.body?.cancel();throw Error()}
      const blob=await r.blob();
      if(ctl.signal.aborted||!waiting.has(key))return;
      if(!blob.size||blob.size>maximum)throw Error();
      if(!makeRoom(blob.size)){
        // Keep only the required byte count. The visible images are still
        // waiting, and releasing other rows will wake the queue.
        waiting.get(key).bytes=blob.size;
        return;
      }
      const item={src:URL.createObjectURL(blob),images:new Set(),size:blob.size,expires:Date.now()+300000};
      cache.set(key,item);cacheBytes+=item.size;
      settle(key,item);
    }catch{
      if(!ctl.signal.aborted||!suspended&&running.get(key)===ctl&&waiting.has(key)&&ctl.signal.reason==='timeout')settle(key);
    }finally{
      clearTimeout(expiry);
      if(running.get(key)===ctl)running.delete(key);
      schedule();
    }
  }
  function pump(){
    frame=0;
    if(leaving||document.hidden)return;
    for(const [key,{images}] of waiting){
      for(const img of images)if(!img.isConnected)images.delete(img);
      if(!images.size&&key!==upcoming){waiting.delete(key);continue}
      const item=cache.get(key);
      if(reusable(key)){settle(key,item);continue}
      if(discovery.recentlyMissing(key)){settle(key);continue}
      if(item)discard(key);
    }
    if(suspended||!waiting.size)return;
    // Reserve space for live references and outstanding requests. A saturated
    // cache must stop the pump, not spin on a failed admission each frame.
    let slots=limit-running.size,free=maximum;
    for(const item of cache.values())if(item.images.size){slots--;free-=item.size}
    for(const key of running.keys())free-=waiting.get(key)?.bytes||0;
    for(const [key,{bytes,retry}] of waiting){
      if(slots<=0||running.size>=3)break;
      if(retry||running.has(key)||bytes>free)continue;
      slots--;free-=bytes;
      const ctl=new AbortController();
      running.set(key,ctl);fetchCover(key,ctl);
    }
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(pump)}
  function resume(){clearTimeout(resumeTimer);suspended=false;schedule()}
  function pause(){
    suspended=true;clearTimeout(resumeTimer);resumeTimer=setTimeout(resume,5000);
    for(const ctl of running.values())ctl.abort();
  }
  // Let old rows release their URLs before eviction. Scrolling them back into
  // view can re-use the cache, while the player keeps its own live reference.
  function release(img){
    const key=img.dataset.coverUrl;
    if(cache.get(key)?.images.delete(img))img.removeAttribute('src');
    if(!img.isConnected)visibility.unobserve(img);
  }
  document.addEventListener('error',event=>{
    const img=event.target;
    if(img.tagName!=='IMG'||!img.isConnected)return;
    const src=img.getAttribute('src'),key=img.dataset.coverUrl;
    if(key){
      const item=cache.get(key);
      if(!item||item.src!==src)return;
      // A provider can return a successful HTTP response with corrupt pixels.
      release(img);
      if(!item.images.size)discard(key);
      schedule();
    }else if(!src?.startsWith('/api/cover/'))return;
    // Keep the discovery view's placeholder handler from removing a retry.
    if(unavailable(img,key||src))event.stopPropagation();
  },true);
  const visibility=new IntersectionObserver(entries=>{
    for(const entry of entries){
      const img=entry.target,key=img.dataset.coverUrl;
      if(!key||!img.isConnected){visibility.unobserve(img);continue}
      if(!entry.isIntersecting){
        // The dock is hidden while the full player uses its image. Keep this
        // one live reference until the dock changes or the profile is reset.
        if(img.closest('#now')&&cache.get(key)?.images.has(img))continue;
        release(img);
        waiting.get(key)?.images.delete(img);
        if(key!==upcoming&&waiting.get(key)?.images.size===0){clearTimeout(waiting.get(key).retry);waiting.delete(key);running.get(key)?.abort()}
        continue;
      }
      if(!waiting.has(key))waiting.set(key,{images:new Set(),bytes:1});
      waiting.get(key).images.add(img);
    }
    schedule();
  },{rootMargin:'100px 0px'});
  const watch=new MutationObserver(changes=>{
    let changed=false;
    for(const change of changes){
      for(const node of change.addedNodes){
        if(node.nodeType!==1)continue;
        if(node.matches('img[data-cover-url]'))visibility.observe(node);
        for(const img of node.querySelectorAll('img[data-cover-url]'))visibility.observe(img);
      }
      for(const node of change.removedNodes){
        if(node.nodeType!==1||node.isConnected)continue;
        if(node.matches('img[data-cover-url]')){release(node);changed=true}
        for(const img of node.querySelectorAll('img[data-cover-url]')){release(img);changed=true}
      }
    }
    if(changed){
      for(const [key,{images}] of waiting){
        for(const img of images)if(!img.isConnected)images.delete(img);
        if(!images.size&&key!==upcoming){
          // Home sections resolve independently, replacing the same visible
          // card before IntersectionObserver has delivered its new entry.
          // Keep the outstanding request and retry budget across that gap.
          const same=document.querySelector('img[data-cover-url="'+CSS.escape(key)+'"]');
          if(same){
            const r=same.getBoundingClientRect();
            if(r.width&&r.height&&r.top<innerHeight+100&&r.bottom>-100&&r.left<innerWidth&&r.right>0){
              images.add(same);continue;
            }
          }
          clearTimeout(waiting.get(key)?.retry);
          waiting.delete(key);
          if(!same)running.get(key)?.abort();
        }
      }
      schedule();
    }
  });
  watch.observe(document.body,{subtree:true,childList:true});
  for(const event of ['loadeddata','playing','error'])document.addEventListener(event,e=>{if(e.target===audio)resume()},true);
  document.addEventListener('visibilitychange',schedule);
  function reusable(key){
    const item=cache.get(key);
    return item&&(item.images.size||item.expires>Date.now());
  }
  function preload(key=''){
    if(upcoming===key)return;
    if(upcoming&&waiting.get(upcoming)?.images.size===0){
      waiting.delete(upcoming);running.get(upcoming)?.abort();
    }
    upcoming=key;
    if(key&&!reusable(key)&&!waiting.has(key)){waiting.set(key,{images:new Set(),bytes:1});schedule()}
  }
  return {pause,reset,resume,reusable,preload};
})();
