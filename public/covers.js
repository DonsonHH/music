// Native lazy loading can still request dozens of full-sized provider images
// on a long playlist. Keep connections available for audio, seek and navigation.
const coverQueue=(()=>{
  const waiting=new Map(),running=new Map(),cache=new Map();
  const maximum=16*1024*1024;
  let cacheBytes=0,suspended=false,resumeTimer,frame=0;
  function discard(key){
    const item=cache.get(key);
    for(const img of item.images)img.removeAttribute('src');
    URL.revokeObjectURL(item.src);cacheBytes-=item.size;cache.delete(key);
  }
  function makeRoom(bytes){
    for(const [key,item] of cache){
      if(cache.size<64&&cacheBytes+bytes<=maximum)return true;
      if(!item.images.size)discard(key);
    }
    return cache.size<64&&cacheBytes+bytes<=maximum;
  }
  function reset(){
    for(const key of cache.keys())discard(key);
    waiting.clear();
    for(const ctl of running.values())ctl.abort();
    visibility.disconnect();
    for(const img of document.querySelectorAll('img[data-cover-url]'))visibility.observe(img);
    resume();
  }
  function settle(key,item){
    for(const img of waiting.get(key)||[]){
      if(!img.isConnected)continue;
      if(item){
        item.images.add(img);img.src=item.src;
        continue;
      }
      visibility.unobserve(img);
      if(img.closest('.browseArt,.browseFeature'))img.remove();
      else img.src=artworkURL('/compact/radio.webp');
      delete img.dataset.coverUrl;
    }
    waiting.delete(key);
  }
  async function fetchCover(key,ctl){
    const expiry=setTimeout(()=>ctl.abort('timeout'),18000);
    try{
      const r=await fetch(key,{signal:ctl.signal,priority:'low',credentials:'same-origin',
        headers:{'X-Music-User':viewer?.id||'guest'}});
      if(!r.ok||!/^image\/(jpeg|png|webp|gif|avif)\b/i.test(r.headers.get('content-type')||'')||
         Number(r.headers.get('content-length'))>maximum){await r.body?.cancel();throw Error()}
      const blob=await r.blob();
      if(ctl.signal.aborted||!waiting.has(key))return;
      if(!blob.size||blob.size>maximum||!makeRoom(blob.size))throw Error();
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
    for(const [key,images] of waiting){
      for(const img of images)if(!img.isConnected)images.delete(img);
      if(!images.size){waiting.delete(key);continue}
      const item=cache.get(key);
      if(item&&(item.images.size||item.expires>Date.now())){settle(key,item);continue}
      if(item)discard(key);
      if(suspended||running.has(key)||running.size>=3)continue;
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
  const visibility=new IntersectionObserver(entries=>{
    for(const entry of entries){
      const img=entry.target,key=img.dataset.coverUrl;
      if(!key||!img.isConnected){visibility.unobserve(img);continue}
      if(!entry.isIntersecting){
        release(img);
        waiting.get(key)?.delete(img);
        if(waiting.get(key)?.size===0){waiting.delete(key);running.get(key)?.abort()}
        continue;
      }
      if(!waiting.has(key))waiting.set(key,new Set());
      waiting.get(key).add(img);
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
      for(const [key,images] of waiting){
        for(const img of images)if(!img.isConnected)images.delete(img);
        if(!images.size){
          waiting.delete(key);
          if(!document.querySelector('img[data-cover-url="'+CSS.escape(key)+'"]'))running.get(key)?.abort();
        }
      }
      schedule();
    }
  });
  watch.observe(document.body,{subtree:true,childList:true});
  for(const event of ['loadeddata','playing','error'])audio.addEventListener(event,resume);
  document.addEventListener('visibilitychange',schedule);
  return {pause,reset};
})();
