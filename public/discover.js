// The main page supplies session state, transport, player and batch actions.
// Keep search text, remote collection IDs and selections in memory per profile.
const discovery=(()=>{
  const labels={all:'全部平台',local:'我的曲库',...sourceNames};
  const platforms={...musicSupport,song:[...musicSupport.song,'local']};
  const sections={mine:'平台歌单',charts:'排行榜',categories:'歌单广场',recommend:'推荐歌单'};
  const types={song:'单曲',playlist:'歌单',album:'专辑'};
  const navIcons={mine:'queue',charts:'wave',categories:'disc'};
  const name=src=>Object.hasOwn(labels,src)?labels[src]:'在线音乐';
  const flags=()=>({clean:prefs.clean===false?'0':'1',short:prefs.short===false?'0':'1',priority:prefs.priority||'auto',merge:prefs.merge===false?'0':'1'});
  const routes=new Map();
  // Only learn from collections already opened in this profile. Do not
  // request every private playlist just to decorate its home-page tile.
  const knownCovers=new Map(),unavailableCovers=new Map();
  const artKey=item=>item.source+'|'+item.type+'|'+item.id;
  let next=0,active,home,signature='',cards=[],filterOpen=false,pickedType='';
  let shelf=[],layout,shelfRequest;
  function entry(params,item,section){
    return {params,item,section:section||params.op,selecting:false,downloadOnly:false,selected:new Set(),choices:new Map(),page:0,limit:100};
  }
  function clear(e){
    if(!e)return;
    e.pending?.abort();e.pending=null;e.batch=false;
    clearTimeout(e.feedbackTimer);e.feedback='';e.playingId='';
  }
  function stop(){
    hidePicker();closeConfirmation();closeFilter();clear(active);
    for(const e of Object.values(home||{}))clear(e);
    active=null;home=null;routes.clear();knownCovers.clear();unavailableCovers.clear();cards=[];filterOpen=false;
    shelfRequest?.abort();shelf=[];layout=null;
    if($('playlistShelf'))hideDialog(true);
    if($('playlistNav')?.querySelector('[data-do^="browse:pinned:"]')){playlistRail();updateRail()}
  }
  function open(params,item,section,cached){
    const key='browse:'+ ++next;
    const route=entry(params,item,section);route.parent=view;
    if(cached?.result){route.result=cached.result;route.page=cached.page}
    routes.set(key,route);
    if(routes.size>30)routes.delete(routes.keys().next().value);
    go(key);
  }
  function preferred(section){
    const choices=platforms[section];
    return choices.includes(prefs.priority)?prefs.priority:choices[0];
  }
  function browse(section,source){
    if(!Object.hasOwn(sections,section))return;
    open({op:section,source:source||(section==='mine'||section==='charts'?'all':preferred(section))});
  }
  function nav(){
    if(!owner)return '';
    const route=routes.get(view);
    const currentSection=layout?.pins.includes(route?.item?.preferenceId)?'':route?.section;
    return Object.entries(navIcons).map(([key,ico])=>`<button class="navrow ${currentSection===key?'selected':''}" data-do="browse:open:${key}">${icon(ico,21)}<span>${sections[key]}</span></button>`).join('');
  }
  function hidePicker(){
    const picker=$('browsePicker');
    if(picker)setSurface(picker,false,()=>picker.remove(),!owner||leaving);
    pickedType='';
  }
  function pickType(type){
    const from=$('browsePicker').querySelector('[aria-checked=true]')?.getBoundingClientRect();
    pickedType=type;
    for(const b of $('browsePicker').querySelectorAll('button'))b.setAttribute('aria-checked',String(b.dataset.browseKind===type));
    moveIndicator($('browsePicker').querySelector('[aria-checked=true]'),from);
  }
  $('query').addEventListener('focus',()=>{
    if(!owner||leaving)return;
    if($('browsePicker')){
      setSurface($('browsePicker'),true);pickType(pickedType||active?.params.type||'song');return;
    }
    const picker=document.createElement('div');
    picker.id='browsePicker';picker.setAttribute('role','radiogroup');picker.setAttribute('aria-label','搜索类型');
    picker.innerHTML=Object.entries(types).map(([key,label])=>`<button type="button" role="radio" data-browse-kind="${key}">${label}</button>`).join('');
    $('search').append(picker);setSurface(picker,true);pickType(active?.params.type||'song');
    // The radio value follows keyboard focus. Only an activation (Enter,
    // Space, click or released drag) may submit the pending search.
    picker.addEventListener('focusin',event=>{
      const type=event.target.dataset.browseKind;
      if(type&&type!==pickedType)pickType(type);
    });
    picker.addEventListener('keydown',event=>{
      if(event.key!=='Escape'||event.isComposing)return;
      event.preventDefault();event.stopPropagation();
      $('query').focus({preventScroll:true});hidePicker();
    });
    picker.addEventListener('mousedown',event=>event.preventDefault());
    picker.addEventListener('click',event=>{
      const type=event.target.closest('button')?.dataset.browseKind;
      if(!type)return;
      pickType(type);
      if($('query').value.trim())search($('query').value.trim());
      else $('query').focus();
    });
  });
  $('search').addEventListener('focusout',event=>{if(!$('search').contains(event.relatedTarget))hidePicker()});
  $('search').addEventListener('keydown',event=>{if(event.key==='Escape')hidePicker()});
  const sharedLink=/https?:\/\/|\bspotify:(?:track|album|playlist):[a-z0-9]+/i;
  function search(text,kind=pickedType){
    if(!owner||!text)return;
    $('query').blur();hidePicker();
    if(sharedLink.test(text))return open({op:'link',q:text.slice(0,2000)});
    const p=routes.get(view)?.params;
    const type=kind||p?.type||'song';
    open({op:'search',type,source:p?.op==='search'&&platforms[type].includes(p.source)?p.source:'all',q:text.slice(0,100)});
  }
  function findAgain(track){
    if(!owner||leaving)return;
    const q=[track.title,track.artist].filter(Boolean).join(' ').trim();
    if(!q||sharedLink.test(q)||/[:\\]|www\.|[\x00-\x1f]/i.test(q)){
      $('query').focus();return;
    }
    open({op:'search',type:'song',source:'all',q:q.slice(0,100)});
  }
  $('query').addEventListener('paste',event=>{
    if(!owner||leaving)return;
    const text=event.clipboardData?.getData('text/plain')?.trim();
    if(!text||!sharedLink.test(text))return;
    event.preventDefault();search(text);
  });

  // Only request data for the visible view. A response superseded by another
  // search, a filter change or a different profile must never repopulate db.
  function merge(previous,data,remotePage){
    const unique=(a,b)=>[...new Map([...(a||[]),...(b||[])].map(x=>[x.id,x])).values()];
    return {...previous,...data,items:unique(previous?.items,data.items),tracks:unique(previous?.tracks,data.tracks),
      warnings:[...new Set([...(previous?.warnings||[]),...(data.warnings||[])])],
      filtered:(remotePage?previous?.filtered||0:0)+(data.filtered||0),more:!!data.more};
  }
  function remember(data){
    for(const t of data.tracks||[]){
      if(t.variants?.length){registerGroup(t.variants);continue}
      const old=get(t.id);
      if(!old?.saved)db.set(t.id,t);
    }
  }
  function reportIssue(e,error,start,recovered){
    if(!error.kind||!owner||leaving)return;
    // Send only the operation and a small set of observations. Never forward
    // request URLs, error messages, song ids, search terms or provider data.
    const data={op:e.params.op,source:Object.hasOwn(sourceNames,e.params.source)?e.params.source:'all',kind:error.kind,status:error.status||0,
      ms:Math.round(performance.now()-start),recovered};
    const message=e.error,attempt=e.attempt;
    request('diagnostics',data,false,AbortSignal.timeout?.(3500)).then(receipt=>{
      if(recovered||!owner||leaving||e.attempt!==attempt||e.error!==message||e.pending||!message||!/^[a-f0-9]{12}$/.test(receipt?.ref))return;
      e.error=message+' · '+receipt.ref;
      if(e===active||view==='home'&&Object.values(home||{}).includes(e))render();
    }).catch(()=>{});
  }
  function missingChoices(e,tracks){
    if(!aggregate(e)||(!e.choices.size&&!e.selected.size))return false;
    const wanted=new Set([...e.choices.values(),...e.selected]);
    for(const row of tracks){
      wanted.delete(row.id);
      for(const v of row.variants||[])wanted.delete(v.id);
    }
    // Local-library matches do not necessarily have an online equivalent.
    return e.result.tracks.some(t=>wanted.has(t.id)||t.variants?.some(v=>wanted.has(v.id)));
  }
  function reconcileChoices(e){
    const chosen=new Set(e.choices.values());
    e.choices.clear();
    for(const row of e.result.tracks){
      const variants=row.variants||[];
      const keep=variants.find(v=>e.selected.has(v.id))||variants.find(v=>chosen.has(v.id));
      if(keep)e.choices.set(row.id,keep.id);
    }
    if(!e.selecting)return;
    const available=listed(e);
    const selected=new Set();
    available.forEach((track,index)=>{
      if(!e.selected.has(track.id))return;
      selected.add(track.id);e.limit=Math.max(e.limit,index+1);
    });
    if(selected.size<e.selected.size)toast('部分已选歌曲已不在结果中，请核对选择');
    e.selected=selected;
    if(!available.length)e.selecting=e.downloadOnly=false;
  }
  async function load(e,retry=false){
    if(e.pending||!owner||leaving)return false;
    const controller=e.pending=new AbortController(),start=performance.now();
    e.attempt=(e.attempt||0)+1;
    let processing=false;
    // Retrying a partial aggregate replaces its loaded pages together.
    // Retrying a failed next page only appends that page.
    const refresh=retry&&e.result&&(!e.error||e.refreshFailed);
    e.error='';e.expired=false;e.refreshFailed=false;
    try{
      let page=refresh?1:e.page+1;
      const params=new URLSearchParams({...e.params,...flags(),page});
      if(e.params.op==='mine'&&(shelfLayout().order.length||layout.pins.length||e===home?.mine&&layout.hidden.length))params.set('shelf','1800');
      if(retry)params.set('retry','1');
      const read=()=>request('explore?'+params,undefined,false,controller.signal);
      let data,first;
      try{data=await read()}
      catch(error){
        const transient=['network','interrupted','gateway','invalid'].includes(error.kind)&&
          (!error.status||error.status===200||[500,502,503,504,520,521,522,523,524].includes(error.status));
        if(!transient||error.backoff||retry||controller.signal.aborted||performance.now()-start>10000)throw error;
        first=error;
        await new Promise(resolve=>setTimeout(resolve,420));
        if(controller.signal.aborted||!owner||leaving)return false;
        data=await read();
      }
      if(controller.signal.aborted||!owner||leaving)return false;
      const remotePage=['detail','chart','category','link'].includes(e.params.op);
      if(refresh){
        params.delete('retry');
        // A recovered provider may push a checked recording onto the next
        // page. Follow at most two extra pages, never an unbounded search.
        while(data.more&&(page<e.page||page<e.page+2&&missingChoices(e,data.tracks))){
          params.set('page',++page);
          const next=await read();
          if(controller.signal.aborted||!owner||leaving)return false;
          data=merge(data,next,remotePage);
        }
        if(data.more&&missingChoices(e,data.tracks))throw Error('部分已选版本已移到更后面，已保留原列表');
      }
      processing=true;
      remember(data);e.result=merge(refresh?null:e.result,data,remotePage);e.page=page;
      if(e.params.op==='mine'&&e.params.source==='all'){
        if(home&&e!==home.mine){
          clear(home.mine);home.mine.result=e.result;home.mine.page=e.page;home.mine.error='';
        }
        syncShelf(e.result);
      }
      if(refresh)reconcileChoices(e);
      if(e.item&&e.params.op!=='category'){
        const covers=e.result.tracks.filter(t=>t.cover&&t.cover!=='/art/radio.webp').slice(0,3);
        if(covers.length)knownCovers.set(artKey(e.item),covers);
        if(knownCovers.size>36)knownCovers.delete(knownCovers.keys().next().value);
      }
      if(first)reportIssue(e,first,start,true);
      return true;
    }catch(error){
      if(!controller.signal.aborted){
        e.refreshFailed=!!refresh;
        e.expired=error.status===404&&!!e.item;
        const issue=processing?{kind:'render',message:'歌单数据无法显示，请重试'}:error;
        e.error=(issue.message||'暂时无法加载，请稍后重试')+(issue.ref?' · '+issue.ref:'');
        reportIssue(e,issue,start,false);
      }
      return false;
    }finally{
      if(e.pending===controller){
        e.pending=null;
        if(!e.batch&&owner&&!leaving&&(e!==home?.mine||view==='home'))render();
      }
    }
  }
  function ready(e){
    if(!e.result&&!e.error&&!e.pending&&e.params.source!=='local')load(e);
    return e.result;
  }
  function detail(item){
    return {op:item.type==='category'?'category':item.type==='chart'?'chart':'detail',id:item.id,source:item.source};
  }
  function sourceSelect(e){
    const {op,type,source}=e.params;
    const choices=platforms[type||op];
    if(!choices)return '';
    return glassChoice('音乐平台',['all',...choices].map(value=>[value,name(value)]),source,'data-browse-source','browseSource');
  }
  function filterOptions(){
    const options=[['clean','隐藏 Live、Remix、Demo 等版本'],['short','隐藏不足 60 秒的试听']];
    if(aggregate(active))options.unshift(['merge','合并同曲多源']);
    return options.map(([key,title])=>[key,title,prefs[key]!==false]);
  }
  function filters(){
    return `<div hidden class="filterTray" role="group" aria-label="筛选"><div class="browseChecks">${filterOptions().map(([key,title,checked])=>`<label><input type="checkbox" data-discovery-filter="${key}" ${checked?'checked':''}>${title}</label>`).join('')}</div></div>`;
  }
  function itemAction(item){
    if(item.type==='saved-tracks')return 'browse:open:mine';
    cards.push(item);
    return 'browse:item:'+(cards.length-1);
  }
  function art(item,cls=''){
    const src=item?.cover;
    return src&&/^\/(?:api\/(?:explore-cover|cover)\/|(?:thumb|art)\/)[\w./-]+(?:\?[^"<>]*)?$/.test(src)?picture(item,cls):'';
  }
  $('content').addEventListener('error',event=>{
    const img=event.target;
    if(img.tagName==='IMG'&&img.closest('.browseArt,.browseFeature,.browseSleeve'))img.remove();
  },true);
  function collectionTitle(item){
    // Private-use glyphs in mobile app names have no portable font mapping.
    // Preserve the catalog item and its opaque handle, only clean the caption.
    const caption=item.title?.replace(/[\p{Co}\uFFFD]/gu,'').trim();
    return caption&&/[^\s\p{Cf}\uFE0F]/u.test(caption)?caption:item.type==='album'?'未命名专辑':'未命名歌单';
  }
  function collectionFallback(learned,head){
    return (head?learned:learned.slice(0,1)).map(t=>art(t)).join('');
  }
  const recentlyMissing=url=>unavailableCovers.get(url)>Date.now();
  function lostCover(img,url){
    if(!owner||leaving||!url?.startsWith('/api/explore-cover/'))return;
    // A URL from the provider is not a guarantee the image exists. Suppress
    // repeated failures only in this profile and only for a short period.
    if(!recentlyMissing(url)){
      unavailableCovers.delete(url);
      if(unavailableCovers.size>=96)unavailableCovers.delete(unavailableCovers.keys().next().value);
      unavailableCovers.set(url,Date.now()+45000);
    }
    if(!img)return;
    const head=img.closest('.browseHeadArt');
    const key=head?active?.item:cards.find(item=>item.cover===url);
    if(key?.cover===url){
      const learned=knownCovers.get(artKey(key));
      if(learned)img.insertAdjacentHTML('beforebegin',collectionFallback(learned,head));
    }
  }
  function collectionArt(item,head=false){
    const learned=knownCovers.get(artKey(item))||[];
    const images=(!recentlyMissing(item.cover)&&art(item))||collectionFallback(learned,head);
    const favorite=/^(我喜欢|喜欢的|我收藏|收藏的|liked songs)/i.test(item.title);
    const glyph=favorite?'heart':item.type==='album'?'disc':item.type==='folder'?'queue':'music';
    return '<span aria-hidden="true" class="fallbackRecord">'+icon(glyph,head?34:26,favorite)+'</span>'+images;
  }
  function grid(items,small=false){
    return `<div class="cards browseGrid${small?' browseCompact':''}">${items.map((item,i)=>{
      const caption=esc(collectionTitle(item));
      const info=creator(item)||(+item.count>0?item.count+' 首':'');
      return `<button class="card" data-do="${itemAction(item)}" title="${caption}"><span class="art browseArt tone${i%5}">${collectionArt(item)}<i>${icon('right',20)}</i></span><span class="browseCaption"><strong>${caption}</strong><small>${platformBadge(item.source,name(item.source))}${esc(info)}</small></span></button>`;
    }).join('')}</div>`;
  }
  function creator(item){
    const label=item.artist?.trim();
    return /^\d{8,}$/.test(label)?'':label;
  }
  const link=(act,label)=>`<button class="link" data-do="browse:${act}">${label}${icon('right',15)}</button>`;
  const heading=(title,act,label='查看全部')=>`<div class="heading"><h2>${esc(title)}</h2>${act==='open:mine'&&shelf.length?btn('browse:manage','管理我的歌单','settings',17):''}${link(act,label)}</div>`;
  // The display key cannot open a playlist. Use only handles from the current profile.
  const shelfKey=()=>prefName()+'.shelf';
  function shelfLayout(){
    if(layout)return layout;
    const stored=read(shelfKey(),{});
    const keys=list=>Array.isArray(list)?list.filter(k=>typeof k==='string'&&/^(?:[a-f0-9]{32}|saved)$/.test(k)).slice(0,1801):[];
    return layout={order:keys(stored.order),hidden:keys(stored.hidden),pins:keys(stored.pins)};
  }
  function ordered(items){
    const order=shelfLayout().order;
    if(!order.length)return items;
    const rank=new Map(order.map((id,i)=>[id,i]));
    return [...items].sort((a,b)=>(rank.get(a.preferenceId)??Infinity)-(rank.get(b.preferenceId)??Infinity));
  }
  function syncShelf(data){
    const old=pinned();
    shelf=(data.items||[]).filter(x=>/^[a-f0-9]{32}$/.test(x.preferenceId));
    if(data.tracks?.length)shelf.unshift({type:'saved-tracks',preferenceId:'saved',title:'平台收藏',count:data.tracks.length,source:'all',cover:data.tracks[0].cover});
    if(old!==pinned()&&$('playlistNav')){playlistRail();updateRail()}
  }
  function pinned(){
    if(!layout?.pins.length)return '';
    const selected=routes.get(view)?.item?.preferenceId;
    return ordered(shelf.filter(x=>layout.pins.includes(x.preferenceId))).map(item=>
      `<button class="navrow mix ${item.preferenceId===selected?'selected':''}" data-do="browse:pinned:${item.preferenceId}">${providerMark(item.source)||icon('queue')}<span>${esc(collectionTitle(item))}</span></button>`).join('');
  }
  async function manageShelf(){
    if(!shelf.length||!home?.mine.result||view!=='home')return;
    const mine=home.mine,ctl=shelfRequest=new AbortController();
    popup('管理我的歌单',`<div id="playlistShelf">${wait('正在加载歌单')}</div>`);
    const panel=$('playlistShelf');
    modal.addEventListener('close',()=>{
      ctl.abort();
      if(shelfRequest!==ctl)return;
      shelfRequest=null;
      if(!owner||leaving||mine!==home?.mine||view!=='home')return;
      render();playlistRail();updateRail();
      $('content').querySelector('[data-do="browse:manage"]')?.focus({preventScroll:true});
    },{once:true});
    if(mine.result.playlistCount>mine.result.items.length){
      try{
        const data=await request('explore?'+new URLSearchParams({...mine.params,...flags(),shelf:1800}),undefined,false,ctl.signal);
        if(ctl.signal.aborted||mine!==home?.mine||!panel.isConnected)return;
        mine.result=data;remember(data);syncShelf(data);
      }catch{
        if(!ctl.signal.aborted)panel.innerHTML='<p role="alert">歌单暂时无法加载，请重新打开。</p>';
        return;
      }
    }
    let limit=60,items=ordered(shelf);
    function paint(focus,action){
      const top=panel.firstElementChild?.scrollTop||0;
      const button=(key,label,glyph,on,disabled=false)=>`<button class="ic" data-shelf="${key}" title="${label}" aria-label="${label}"${on==null?'':` aria-pressed="${on}"`}${disabled?' disabled':''}>${icon(glyph,17)}</button>`;
      panel.innerHTML=`<div class="shelfList">${items.slice(0,limit).map(({title,source,preferenceId:id},i)=>{
        const hidden=layout.hidden.includes(id),pin=layout.pins.includes(id);
        return `<div class="shelfRow" role="group" aria-label="${esc(title)}" data-id="${id}">${providerMark(source)||icon('queue')}
          <span title="${esc(title)}">${esc(title)}</span>
          ${button('hide',hidden?'在首页显示':'从首页隐藏',hidden?'hidden':'eye',hidden)}
          ${button('pin',pin?'取消侧栏固定':'固定到侧栏','pin',pin)}
          ${button('up','上移','up',null,i===0)}${button('down','下移','down',null,i===items.length-1)}</div>`;
      }).join('')}${limit<items.length?'<button class="link" data-shelf="more">显示更多</button>':''}</div>
        <div class="shelfFoot"><button class="link" data-shelf="reset">${icon('restore',16)}恢复默认</button><button class="pill primary" data-do="close">完成</button></div>`;
      if(focus){
        panel.firstElementChild.scrollTop=focus==='reset'?0:top;
        const row=panel.querySelector(`[data-id="${focus}"]`);
        (row?.querySelector(`[data-shelf="${action}"]:enabled`)||row?.querySelector('button')||panel.querySelector('[data-shelf=reset]')).focus({preventScroll:true});
        panel.querySelector(':focus')?.scrollIntoView({block:'nearest'});
      }
    }
    paint();
    panel.onclick=event=>{
      const control=event.target.closest('button[data-shelf]');
      if(!control||ctl.signal.aborted||mine!==home?.mine)return;
      const key=control.dataset.shelf,id=control.closest('.shelfRow')?.dataset.id;
      const i=items.findIndex(x=>x.preferenceId===id);
      if(key==='more'){const next=items[limit];limit+=60;return paint(next.preferenceId,'hide')}
      const next={...layout};
      if(key==='reset')Object.assign(next,{order:[],hidden:[],pins:[]});
      else if(i<0)return;
      else if(key==='up'||key==='down'){
        const j=i+(key==='up'?-1:1);
        if(!items[j])return;
        const list=items.map(x=>x.preferenceId);
        [list[i],list[j]]=[list[j],list[i]];
        next.order=[...new Set([...list,...layout.order])].slice(0,1801);
        limit=Math.max(limit,j+1);
      }else{
        const field=key==='pin'?'pins':'hidden',list=layout[field];
        next[field]=list.includes(id)?list.filter(x=>x!==id):[...list,id];
      }
      if(!save(shelfKey(),next)){
        if(!panel.querySelector('[role=alert]'))panel.insertAdjacentHTML('beforeend','<p role="alert">浏览器无法保存歌单设置</p>');
        return;
      }
      layout=next;items=ordered(shelf);paint(id||'reset',key);
    };
  }
  function wait(text){
    if(text)return `<div class="browseWait" role="status"><span class="spin"></span>${text}</div>`;
    return '<div class="browseWait loadingCards" role="status" aria-label="正在加载">'+
      '<i aria-hidden="true"></i>'.repeat(6)+'</div>';
  }
  function issues(e,slot=''){
    const warnings=[...new Set([e.error,...(e.result?.warnings||[])].filter(Boolean))];
    if(!warnings.length)return '';
    const first=esc(warnings[0]);
    const samples=!slot&&e.result?.filtered&&warnings.every(text=>text.includes('试听'));
    const control=samples?'showFilters':e.expired?'reopen':'retry'+(slot?':'+slot:'');
    const extra=warnings.length>1?
      `<details><summary>${icon('down',15)}<span>${first}</span><b aria-label="另有 ${warnings.length-1} 条提示">+${warnings.length-1}</b></summary>${warnings.slice(1).map(w=>`<p>${esc(w)}</p>`).join('')}</details>`:
      `<span>${first}</span>`;
    return `<div class="browseWarning" role="status">${extra}<button class="link" data-do="browse:${control}">${samples?'调整筛选':e.expired?'刷新列表':'重试'}</button>${slot==='recommend'?link('alternate','换个平台'):''}</div>`;
  }
  function homeSection(e,slot,content){
    if(e.pending)return wait();
    return content||issues(e,slot)||`<div class="browseConnect"><span>暂时没有推荐歌单</span>${link('alternate','换个平台')}</div>`;
  }
  function emptyMine(e){
    const connected=e.result?.connected;
    return `<div class="browseConnect">${icon('radio',25)}<span>${connected?'已连接的平台暂无可用歌单':'连接音乐平台，同步你的歌单与收藏'}</span><button class="connect" data-do="tab:accounts">${connected?'管理平台':'连接平台'}</button></div>`;
  }
  function feature(){
    const list=home.charts,charts=list.result?.items||[];
    const chosen=charts.find(x=>/热门单曲|热歌榜|热歌|Top 50/i.test(x.title))||charts[0];
    if(chosen&&home.chart?.item?.id!==chosen.id){
      clear(home.chart);
      home.chart=entry(detail(chosen),chosen,'charts');
    }
    const chart=home.chart;
    if(chart)ready(chart);
    const tracks=chart?.result?.tracks||[],cover=tracks.find(t=>t.cover)||chosen;
    const title=chosen?.title||'今日热榜';
    const brief=tracks.slice(0,3).map(t=>t.artist).filter(Boolean);
    const meta=brief.length?[...new Set(brief)].join('、')+' 等':chosen?creator(chosen):'';
    const issue=chart?.error||list.error||(!chosen&&!list.pending&&list.result?.warnings?.[0]);
    const cta=chart?.batch?pill('browse:cancelFeatured','停止加载','close','primary'):
      tracks.length?pill('browse:featured','播放全部','play','primary'):
      issue?pill('browse:retry:'+(chart?'chart':'charts'),'重新加载','repeat','primary'):
      chosen?pill(itemAction(chosen),'查看曲目','queue','primary'):pill('browse:open:charts','查看榜单','wave','primary');
    const see=chosen&&tracks.length?itemAction(chosen):'browse:open:charts';
    return `<section class="browseFeature">
      <div class="browseBackdrop">${art(cover,'large')}</div>
      <div class="browseCopy"><div class="eyebrow">${chosen?platformBadge(chosen.source,name(chosen.source)):icon('wave',17)}排行榜</div>
        <h1>${esc(title)}</h1>
        ${meta||issue?`<p>${esc(issue||meta)}</p>`:''}
        <div class="heroActs">${cta}${chosen||issue?btn(see,'查看榜单','queue',19,'round'):''}</div>
      </div><button class="browseDisc" data-do="${see}" aria-label="打开${esc(title)}"><span></span><span class="browseSleeve">${art(cover)}</span></button>
    </section>`;
  }
  function homePage(){
    if(!home)home={
      mine:entry({op:'mine',source:'all'}),charts:entry({op:'charts',source:preferred('charts')}),
      recommend:entry({op:'recommend',source:preferred('recommend')})
    };
    for(const e of Object.values(home))ready(e);
    const mine=ordered(shelf.length?shelf:home.mine.result?.items||[]).filter(item=>!layout.hidden.includes(item.preferenceId)),recs=home.recommend.result?.items||[];
    const hero=feature();
    const charts=home.charts.result?.items||[];
    visible=(home.chart?.result?.tracks||[]).map(t=>get(t.id)).filter(Boolean);
    const mineNotice=issues(home.mine,'mine');
    const own=mine.length?grid(mine.slice(0,6),true)+mineNotice:mineNotice||(shelf.length?'<div class="browseConnect">首页歌单已隐藏</div>':emptyMine(home.mine));
    const recommendations=recs.length?grid(recs.slice(0,6)):'';
    const tops=charts.length?grid(charts.slice(0,6),true):'';
    return hero+
      heading('我的歌单','open:mine')+homeSection(home.mine,'mine',own)+
      heading('推荐歌单','open:categories','逛歌单广场')+homeSection(home.recommend,'recommend',recommendations)+
      (tops?heading('排行榜','open:charts')+tops:'')+
      (visible.length?heading(home.chart.item.title,'chart')+rows(visible.slice(0,8)):'');
  }
  function matches(t,q){
    const norm=value=>String(value||'').normalize('NFKC').toLowerCase().replace(/[\s()·]+/g,'');
    if(!allowedTrack(t,prefs))return false;
    return t.source!=='studio'&&norm([t.title,t.artist,t.album].join(' ')).includes(norm(q));
  }
  const aggregate=e=>e?.params.op==='search'&&e.params.type==='song'&&e.params.source==='all';
  function tracksOf(e){
    const p=e.params;
    const local=p.type==='song'&&['all','local'].includes(p.source)?library.filter(t=>matches(t,p.q)):[];
    const found=e.result?.tracks||[];
    const represented=new Set(found.flatMap(t=>t.variants?.map(v=>v.id)||[]));
    const online=found.map(t=>{
      if(t.variants?.length)registerGroup(t.variants);
      const chosen=e.choices.get(t.id);
      return get(chosen&&t.variants?.some(v=>v.id===chosen)?chosen:t.id);
    }).filter(Boolean);
    return [...new Map([...local.filter(t=>!represented.has(t.id)&&allowedTrack(t,prefs)),...online].map(t=>[t.id,t])).values()];
  }
  function titleOf(e){return e.item?.title||e.result?.title||sections[e.params.op]||'分享歌单'}
  const collection=e=>['chart','detail','link'].includes(e.params.op);
  const finding=e=>e.find!==undefined;
  function listed(e){
    const q=lookupText(e.find),all=tracksOf(e);
    return q?all.filter(t=>matchesSong(t,q)):all;
  }
  function finder(e){
    if(!collection(e)||!e.result?.tracks?.length)return '';
    if(!finding(e))return btn('browse:find','歌单内查找','search',18);
    return '<div class="collectionFind"><label class="insetSearch">'+icon('search',17)+
      '<input type="search" id="withinCollection" placeholder="查找已加载的歌曲" aria-label="在已加载歌曲中查找" autocomplete="off" value="'+esc(e.find)+'">'+
      '<small aria-live="polite">'+matchCount(e)+'</small></label>'+btn('browse:stopFind','结束查找','close',18)+'</div>';
  }
  const matchCount=e=>`${visible.length} / ${e.result.tracks.length} 首${e.result.more?' · 仅已加载':''}`;
  function top(e){
    const {op,type,q}=e.params;
    const item=e.item,isSearch=op==='search';
    const title=isSearch?'“'+q+'”':op==='link'?(e.result?.title||'分享链接'):item?collectionTitle(item):titleOf(e);
    const byline=item?platformBadge(item.source,name(item.source))+esc([creator(item),item.count>0?item.count+' 首':''].filter(Boolean).join(' · ')):'';
    const showCover=item&&item.type!=='category';
    const selector=sourceSelect(e);
    const includeFilter=['chart','detail','link','mine'].includes(op)||type==='song';
    const tabs=isSearch?`<div class="browseTabs" role="radiogroup" aria-label="搜索类型">${Object.entries(types).map(([key,label])=>`<button role="radio" data-do="browse:type:${key}" aria-checked="${type===key}">${label}</button>`).join('')}</div>`:'';
    const extra=op==='categories'?link('open:recommend','推荐歌单'):op==='recommend'?link('open:categories','按分类浏览'):op==='mine'?`<button class="link" data-do="tab:accounts">${icon('settings',15)}管理平台</button>`:'';
    const group=includeFilter&&!e.selecting?batchBar(e):'';
    const find=finder(e);
    return `<div class="browseTitle${showCover?' remoteAlbum':isSearch?' searchHeading':''}">
      ${showCover?`<span class="browseArt browseHeadArt">${collectionArt(item,true)}</span>`:''}
      <div><h1 title="${esc(title)}">${esc(title)}</h1>${byline?`<small>${byline}</small>`:''}</div>
      ${isSearch&&visible.length?`<span class="resultCount">已加载 ${visible.length} 首</span>`:e.result?.filtered?`<span class="resultCount">已筛掉 ${e.result.filtered} 首</span>`:''}
      ${extra}</div>
      ${tabs||selector||group||find?`<div class="browseTools">${tabs}${selector}${group}${find}</div>`:''}`;
  }
  function categoryList(items,group){
    const groups=group?[...new Set(items.map(i=>i.source))]:[null];
    return groups.map(src=>`<section class="browseTags">${src?`<h2>${name(src)}</h2>`:''}${items.filter(i=>!src||i.source===src).map(i=>`<button data-do="${itemAction(i)}">${esc(i.title)}</button>`).join('')}</section>`).join('');
  }
  function batchBar(e){
    const count=e.selected.size,none=e.selecting?!count:!visible.length;
    const shown=Math.min(visible.length,e.limit),all=shown===count&&!!shown;
    const can=typeof canDownload==='function'&&canDownload();
    const control=(act,label,ico,cls='')=>actionGlyph('browse:batch:'+act,label,ico,cls,none||e.batch||e.sending);
    const scope=!e.selecting&&e.result?.more&&e.params.op==='search';
    const playLabel=e.selecting?'播放':finding(e)?'播放结果':scope?'播放列表':'播放全部';
    const play=e.batch||(!e.selecting&&e.playingId)?actionGlyph('browse:cancel','取消加载','close','primary loading'):
      control('play',e.feedback||playLabel,e.feedback==='已播放'?'check':'play','primary');
    const filter=actionGlyph('browse:filter','筛选','filter','browseFilter',!!e.batch);
    const download=can?control('download','下载','download','downloadTracks'):'';
    const select=actionGlyph('browse:select','多选','multi','',!!e.batch||none);
    const actions=e.selecting?
      (e.downloadOnly&&can?download:play+control('import','导入歌单','addList')+control('queue','加入队列','queue')+control('like','喜欢','heart')+download):
      (!e.result?.tracks?.length&&!visible.length?filter:play+filter+download+select);
    return `<div class="browseBatch${e.selecting?' selecting':''}${e.downloadOnly?' downloading':''}">
      ${e.selecting?`<div class="browseSelected" role="toolbar" aria-label="选择曲目">
        <button type="button" data-do="browse:all" aria-label="${all?'清空':`全选 ${shown} 首`}">${all?'清空':'全选'}</button>
        <span aria-live="polite">已选 ${count} 首</span>${actionGlyph('browse:select','取消','close')}</div>`:''}
      <div class="browseActions" role="toolbar" aria-label="曲目操作">${actions}</div></div>`;
  }
  function selectRows(e){
    if(!e.selecting)return;
    for(const row of $('content').querySelectorAll('.track[data-track]')){
      const input=document.createElement('input');
      input.type='checkbox';input.dataset.trackSelect=row.dataset.track;
      input.setAttribute('aria-label','选择'+(get(row.dataset.track)?.title||'曲目'));
      input.checked=e.selected.has(row.dataset.track);row.prepend(input);
    }
  }
  const playControl='[data-do="browse:batch:play"],[data-do="browse:cancel"]';
  function restorePlayFocus(held){
    if(held&&document.activeElement===document.body)$('content').querySelector(playControl)?.focus({preventScroll:true});
  }
  function selectionChanged(e){
    closeConfirmation();
    const bar=$('content').querySelector('.browseBatch');
    if(!bar)return;
    const heldPlay=document.activeElement?.matches(playControl);
    const template=document.createElement('template');
    template.innerHTML=batchBar(e);
    for(const current of bar.querySelectorAll('[role=toolbar]')){
      const fresh=template.content.querySelector(current.matches('.browseSelected')?'.browseSelected':'.browseActions');
      if(current.closest('dm-actions'))enhanceGroup(current,fresh);
      else{
        const held=current.contains(document.activeElement)&&document.activeElement.dataset.do;
        current.replaceWith(fresh);
        if(held)fresh.querySelector(`[data-do="${CSS.escape(held)}"]`)?.focus({preventScroll:true});
      }
    }
    setToolStop();restorePlayFocus(heldPlay);
  }
  function selectionMode(e,enabled,download=false){
    const list=$('content').querySelector('.browseRows'),bar=$('content').querySelector('.browseBatch');
    if(!bar||!list)return;
    const focused=document.activeElement?.closest('.track')?.dataset.track;
    closeFilter();closeConfirmation();
    clearTimeout(e.feedbackTimer);e.feedback='';
    const returnTo=e.downloadOnly?'browse:batch:download':'browse:select';
    e.selecting=enabled;e.downloadOnly=enabled&&download;e.selected.clear();
    lockFinder(e);
    list.classList.toggle('choosing',enabled);
    if(enabled)selectRows(e);
    else for(const control of list.querySelectorAll('[data-track-select]'))control.remove();
    if(enabled)list.before(bar);
    else{
      const tools=$('content').querySelector('.browseTools');
      tools.insertBefore(bar,tools.querySelector('.collectionFind,[data-do="browse:find"]'));
    }
    bar.outerHTML=batchBar(e);
    setToolStop();
    const fallback=$('content').querySelector(enabled?'[data-do="browse:all"]':`[data-do="${returnTo}"]`);
    const previous=!enabled&&focused&&list.querySelector('[data-track="'+CSS.escape(focused)+'"] .rowPlay');
    (previous||fallback)?.focus({preventScroll:true});
  }
  function extendRecording(id,items){
    if(!aggregate(active)||prefs.merge===false)return;
    const row=active.result?.tracks.find(t=>t.id===id||t.variants?.some(v=>v.id===id));
    if(row)row.variants=items;
  }
  function selectRecording(from,to){
    const e=active;
    if(!aggregate(e)||prefs.merge===false||!e.result)return;
    const group=e.result.tracks.find(t=>t.variants?.some(v=>v.id===from)&&t.variants.some(v=>v.id===to));
    if(!group)return;
    const old=e.choices.get(group.id)||group.id;
    if(old===to)return;
    const item=$('content').querySelector('[data-track="'+CSS.escape(old)+'"]');
    e.choices.set(group.id,to);
    if(e.selected.delete(old))e.selected.add(to);
    visible=tracksOf(e);
    if(!item)return;
    const tmp=document.createElement('template');
    tmp.innerHTML=rows([get(to)],false,true,visible.findIndex(t=>t.id===to));
    const fresh=tmp.content.firstElementChild,check=item.querySelector('input[data-track-select]');
    if(check){check.dataset.trackSelect=to;fresh.prepend(check)}
    const focused=item.contains(document.activeElement);
    item.replaceWith(fresh);
    if(focused)fresh.querySelector('.sourceChip')?.focus({preventScroll:true});
  }
  function empty(e){
    const {op,type,source}=e.params;
    if(op==='mine')return emptyMine(e);
    const hidden=e.result?.filtered;
    const message=hidden?'已按筛选条件隐藏 '+hidden+' 首曲目':op==='search'?'没有找到匹配的'+types[type]:
      op==='categories'?'这个平台暂无分类':'暂无内容';
    const help=hidden?`<button class="link" data-do="browse:showFilters">调整筛选</button>`:
      source&&source!=='all'&&platforms[type||op]?link('source:all','查看全部平台'):'';
    return `<div class="browseEmpty">${icon('disc',35)}<span>${message}</span>${help}</div>`;
  }
  function songResults(e){
    if(!visible.length)return lookupText(e.find)?'<div class="browseEmpty" role="status">已加载的歌曲中没有匹配项</div>':'';
    return (e.selecting?batchBar(e):'')+'<div class="browseRows'+(e.selecting?' choosing':'')+'">'+
      rows(visible.slice(0,e.limit),false,aggregate(e)&&prefs.merge!==false)+'</div>';
  }
  function moreButton(e){
    const more=e.result?.more||Math.max(e.result?.items?.length||0,visible.length)>e.limit;
    return more&&!e.pending&&!e.error?'<div class="browseMore">'+pill('browse:more','加载更多','down')+'</div>':'';
  }
  function page(e){
    const r=ready(e),items=e.params.op==='mine'?ordered(r?.items||[]):r?.items||[];
    visible=listed(e);
    let result='';
    if(items.length)result=e.params.op==='categories'?categoryList(items.slice(0,e.limit),e.params.source==='all'):grid(items.slice(0,e.limit));
    result+=songResults(e);
    const warnings=issues(e);
    if(!result&&!e.pending&&!warnings)result=empty(e);
    return top(e)+warnings+result+(e.pending&&!e.batch?wait():moreButton(e));
  }
  function render(){
    if(!owner||leaving)return false;
    closeConfirmation();closeFilter();
    const onHome=view==='home',e=routes.get(view);
    if(active!==e||onHome!==!!$('browseHome')){
      if(active!==e){clear(active);active=e}
      // A pinned playlist also belongs to the rail on every other page.
      if(!onHome)for(const slot of Object.values(home||{})){
        if(slot!==home.mine||!layout?.pins.length)clear(slot);
      }
      filterOpen=false;
    }
    if(!onHome&&!view.startsWith('browse:')){hidePicker();delete $('content').dataset.browseView;return false}
    const nextSignature=JSON.stringify(flags());
    if(signature!==nextSignature){
      signature=nextSignature;
      for(const slot of Object.values(home||{}))clear(slot);
      home=null;
      for(const r of routes.values()){
        clear(r);Object.assign(r,entry(r.params,r.item,r.section),{result:null,error:''});
      }
    }
    if(!onHome&&!e){
      visible=[];$('content').innerHTML=`<div class="browseEmpty"><span>内容已更新</span><button class="pill" data-view="home">返回首页</button></div>`;return true;
    }
    const sameView=$('content').dataset.browseView===view;
    if(!sameView&&document.activeElement!==$('query'))$('query').value=e?.params.op==='search'?e.params.q:'';
    $('content').dataset.browseView=view;
    syncSearch();
    cards=[];
    const focused=document.activeElement;
    const filterTrigger=sameView&&focused?.matches('.browseFilter,[data-discovery-filter]');
    const heldPlay=sameView&&focused?.matches(playControl);
    const finderNode=sameView&&$('content').querySelector('.collectionFind');
    const track=sameView&&focused?.closest('.browseRows .track')?.dataset.track;
    const platform=focused?.matches('[data-browse-source]')?focused:null;
    const tabs=$('content').querySelector('.browseTabs');
    $('content').innerHTML=`<div class="discovery" ${onHome?'id="browseHome"':''}>${onHome?homePage():page(e)}</div>`;
    if(tabs&&e?.params.op==='search')retainSegments(tabs,$('content').querySelector('.browseTabs'));
    if(tabs?.contains(focused))$('content').querySelector('.browseTabs [aria-checked=true]')?.focus({preventScroll:true});
    if(platform){
      // A response may arrive while the listbox is open. Keep its live anchor
      // only if the same choices and value still belong to this page.
      const fresh=$('content').querySelector('[data-browse-source]');
      if(fresh&&fresh.value===platform.value&&fresh.dataset.choices===platform.dataset.choices){
        fresh.replaceWith(platform);platform.focus({preventScroll:true});
        if(openChoice?.anchor===platform)placeChoice();
      }
    }
    if(finderNode&&e&&finding(e))$('content').querySelector('.collectionFind')?.replaceWith(finderNode);
    if(e){selectRows(e);lockFinder(e)}
    setToolStop();
    if(track&&document.activeElement===document.body){
      // A slow page may arrive after the user has moved back to a song.
      const row=$('content').querySelector('.browseRows [data-track="'+CSS.escape(track)+'"]');
      const action=focused.dataset.do;
      const selector=focused.hasAttribute('data-source-mode')?'.sourceChip':
        action?'[data-do="'+CSS.escape(action)+'"]':e?.selecting?'[data-track-select]':'.rowPlay';
      row?.querySelector(selector)?.focus({preventScroll:true});
    }
    restorePlayFocus(heldPlay);
    if(filterTrigger&&document.activeElement===document.body)$('content').querySelector('.browseFilter')?.focus({preventScroll:true});
    if(e&&focused?.id==='withinCollection'&&$('withinCollection')){
      const field=$('withinCollection');
      field.focus({preventScroll:true});field.setSelectionRange(focused.selectionStart,focused.selectionEnd);
    }
    return true;
  }
  function openDetail(item){
    if(!item)return;
    const section=view==='home'?(item.type==='chart'?'charts':item.type==='category'?'categories':undefined):active?.section;
    const cached=item===home?.chart?.item?home.chart:null;
    open(detail(item),item,section,cached);
  }
  function changeSource(source){
    if(!active)return;
    const p=active.params,choices=platforms[p.type||p.op];
    if(!choices||source!=='all'&&!choices.includes(source))return;
    open({...p,source},active.item,active.section);
  }
  let confirmation;
  function closeConfirmation(focus=false){
    if(!confirmation)return;
    const {panel,button}=confirmation;confirmation=null;
    button.removeAttribute('data-open-action');button.setAttribute('aria-expanded','false');
    setSurface(panel,false,()=>panel.remove(),true);
    if(focus)button.focus({preventScroll:true});
  }
  function confirmSelection(e,action){
    if(e.pending)return toast('列表正在加载，请稍后重试');
    if(!e.selected.size||e.sending)return;
    const button=$('content').querySelector(`[data-do="browse:batch:${action}"]`);
    if(!button||button.disabled||button.ariaDisabled==='true')return;
    const same=confirmation?.button===button;
    closeConfirmation();if(same)return;
    const panel=document.createElement('section');
    const command=button.title;
    panel.id='batchConfirm';panel.hidden=true;panel.setAttribute('role','dialog');
    panel.setAttribute('aria-label',command);
    panel.innerHTML=`<button class="pill primary" data-do="browse:confirm">确认${esc(command)} ${e.selected.size} 首</button>${btn('browse:dismiss','取消','close',18)}`;
    document.body.append(panel);
    confirmation={panel,button,e,action};
    button.dataset.openAction='';button.setAttribute('aria-expanded','true');
    setSurface(panel,true);placeListeningMenu(panel,button);connectSurface(button,panel,'morph');
    panel.querySelector('button').focus({preventScroll:true});
    button.addEventListener('transitionend',positionTools,{once:true});
  }
  function closeFilter(focus=false){
    if(!filterOpen)return;
    filterOpen=false;
    const button=$('content').querySelector('.browseFilter');
    button?.setAttribute('aria-expanded','false');
    const tray=$('content').querySelector('.filterTray');
    if(tray)setSurface(tray,false,()=>tray.remove(),true);
    if(focus)button?.focus({preventScroll:true});
  }
  function toggleFilter(){
    const button=$('content').querySelector('.browseFilter');
    if(!button||active.selecting||active.batch)return;
    if(button.hasAttribute('data-menu-trigger'))return button.click();
    if(filterOpen)return closeFilter(true);
    filterOpen=true;button.setAttribute('aria-expanded','true');
    $('content').querySelector('.discovery').insertAdjacentHTML('beforeend',filters());
    const tray=$('content').querySelector('.filterTray');
    setSurface(tray,true);placeListeningMenu(tray,button);
    tray.querySelector('input').focus({preventScroll:true});
  }
  function positionTools(){
    if(confirmation)placeListeningMenu(confirmation.panel,confirmation.button);
    if(filterOpen){
      const button=$('content').querySelector('.browseFilter');
      if(!button||button.getBoundingClientRect().bottom<0||button.getBoundingClientRect().top>innerHeight)return closeFilter();
      placeListeningMenu($('content').querySelector('.filterTray'),button);
    }
  }
  window.addEventListener('resize',positionTools);
  $('rightPane').addEventListener('scroll',()=>{
    if(filterOpen||confirmation)positionTools();
  },{passive:true});
  function outside(event){
    if(confirmation&&!confirmation.panel.contains(event.target)&&!confirmation.button.contains(event.target))closeConfirmation();
    if(filterOpen&&!event.target.closest('.filterTray,.browseFilter'))closeFilter();
  }
  document.addEventListener('pointerdown',outside,true);
  document.addEventListener('focusin',outside);
  document.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||event.isComposing)return;
    if(confirmation)closeConfirmation(true);
    else if(filterOpen)closeFilter(true);
    else if(event.target.id==='withinCollection')action('browse:stopFind');
    else return;
    event.preventDefault();event.stopPropagation();
  },true);
  function feedback(e,label){
    clearTimeout(e.feedbackTimer);
    if(e!==active||e.selecting)return;
    e.feedback=label;
    selectionChanged(e);
    if(!label||e.playingId)return;
    e.feedbackTimer=setTimeout(()=>{
      e.feedback='';
      if(e===active&&!e.selecting)selectionChanged(e);
    },1400);
  }
  for(const type of ['playing','pause'])document.addEventListener(type,event=>{
    const e=active;
    if(!e?.playingId||event.target!==audio)return;
    const same=current?.id===e.playingId;
    if(type==='pause'&&same&&wantPlayback)return;
    e.playingId='';
    feedback(e,same&&type==='playing'?'已播放':'');
  },true);
  function endPlay(label='重试'){
    if(!active?.playingId)return;
    active.playingId='';feedback(active,label);
  }
  async function batch(e,action){
    if(!e||e.batch||e.sending||(!e.selecting&&e.playingId&&action==='play'))return;
    if(!['play','queue','like','download','import'].includes(action))return;
    if(e.pending)return toast('列表正在加载，请稍后重试');
    if(action==='download'&&(typeof canDownload!=='function'||!canDownload()))return;
    // An open finder scopes the action even after the user clears the text.
    const whole=!e.selecting&&collection(e)&&!finding(e);
    if(whole&&e.result?.more){
      const job=e.batch={};
      try{
        while(e.result.more&&e.batch===job){
          if(e.page>=50||e.result.tracks.length>=3000)return toast('歌单较长，请用多选分批处理');
          if(e===active){lockFinder(e);selectionChanged(e)}else render();
          if(!await load(e)||e.batch!==job)return;
        }
      }finally{
        if(e.batch===job){
          e.batch=false;
          if(owner&&!leaving)render();
        }
      }
    }
    if(!owner||leaving||e!==active&&!(view==='home'&&e===home?.chart))return;
    const ids=listed(e).filter(t=>!e.selecting||e.selected.has(t.id)).map(t=>t.id);
    if(!ids.length)return;
    if(ids.length>3000)return toast('单次最多处理 3000 首，请用多选分批处理');
    if(e===active&&action==='play'){
      e.playingId=e.selecting?'':ids[0];
      if(e.playingId)feedback(e,'加载中');
    }
    const title=e.params.op==='search'?e.params.q:titleOf(e);
    if(action!=='like')return musicBatch(action,ids,title);
    e.sending=true;
    try{await musicBatch(action,ids,title)}
    finally{e.sending=false;if(e===active)selectionChanged(e)}
  }
  async function action(code){
    if(!owner||leaving)return;
    const [,act,arg]=code.split(':'),e=active;
    if(act==='open')return browse(arg);
    if(act==='manage')return manageShelf();
    if(act==='pinned'){
      const item=shelf.find(x=>x.preferenceId===arg);
      if(item&&layout.pins.includes(arg))return item.type==='saved-tracks'?browse('mine'):open(detail(item),item,'mine');
      return;
    }
    if(act==='alternate'&&home){
      const choices=platforms.recommend;
      return browse('recommend',choices[(choices.indexOf(home.recommend.params.source)+1)%choices.length]);
    }
    if(act==='item')return openDetail(cards[Number(arg)]);
    if(act==='chart')return openDetail(home?.chart?.item);
    if(act==='featured'&&view==='home')return batch(home?.chart,'play');
    if(act==='cancelFeatured'&&view==='home'){clear(home?.chart);render();return}
    if(act==='source')return changeSource(arg);
    if(act==='reopen'&&e?.expired){
      const parent=routes.get(e.parent);
      if(parent){
        clear(parent);Object.assign(parent,entry(parent.params,parent.item,parent.section),{result:null,error:''});
        return go(e.parent);
      }
      for(const slot of Object.values(home||{}))clear(slot);
      home=null;return go('home');
    }
    if(act==='retry'){
      const slot=arg?home?.[arg]:e;
      if(!slot||slot.pending)return;
      load(slot,true);render();return;
    }
    if(!e)return;
    switch(act){
      case 'find':case 'stopFind':{
        if(e.batch||!collection(e))return;
        if(e.selecting)selectionMode(e,false);
        const open=act==='find'&&e.find===undefined;
        e.find=open?'':undefined;render();
        const field=open?$('withinCollection'):$('content').querySelector('[data-do="browse:find"]');
        field?.focus({preventScroll:true});
        if(open)field?.closest('.collectionFind').scrollIntoView({block:'nearest',behavior:'instant'});
        return;
      }
      case 'type':{
        if(!Object.hasOwn(types,arg))return;
        const source=platforms[arg].includes(e.params.source)?e.params.source:'all';
        open({...e.params,type:arg,source});return;
      }
      case 'showFilters':case 'filter':return toggleFilter();
      case 'select':
        if(e.batch)return;
        return selectionMode(e,!e.selecting);
      case 'all':{
        const shown=visible.slice(0,e.limit);
        e.selected=e.selected.size===shown.length?new Set():new Set(shown.map(t=>t.id));
        for(const box of $('content').querySelectorAll('[data-track-select]'))box.checked=e.selected.has(box.dataset.trackSelect);
        selectionChanged(e);return;
      }
      case 'batch':
        if(e.batch||e.sending)return;
        if(e.selecting)return confirmSelection(e,arg);
        if(arg==='download'&&canDownload())return selectionMode(e,true,true);
        if(arg==='play')return batch(e,arg);
        return;
      case 'dismiss':return closeConfirmation(true);
      case 'confirm':{
        if(!confirmation||confirmation.e!==e||!e.selecting)return;
        const op=confirmation.action;closeConfirmation(true);return batch(e,op);
      }
      case 'cancel':
        if(e.playingId&&e.playingId===current?.id&&!streamStarted){stopMedia();controlButtons();syncTrackStates()}
        clear(e);break;
      case 'more':{
        if(e.pending)return;
        const list=$('content'),offset=list.querySelectorAll('.browseRows .track').length;
        const trigger=list.querySelector('[data-do="browse:more"]');
        const transfer=trigger===document.activeElement;
        const remote=e.result?.more&&Math.max(visible.length,e.result.items.length)<=e.limit;
        e.limit+=100;
        if(remote){
          if(trigger)trigger.setAttribute('aria-busy','true');
          await load(e);
        }else render();
        if(!transfer||active!==e||!owner||leaving||document.activeElement!==document.body)return;
        const row=list.querySelectorAll('.browseRows .track')[offset];
        const destination=row?.querySelector(e.selecting?'[data-track-select]':'.rowPlay')||
          list.querySelector('[data-do="browse:retry"],[data-do="browse:more"],[data-do="browse:find"]');
        destination?.focus({preventScroll:true});
        (row||destination)?.scrollIntoView({block:'nearest'});
        return;
      }
      default:return;
    }
    render();
  }
  function lockFinder(e){
    const lock=!!(e.selecting||e.batch);
    for(const b of $('content').querySelectorAll('[data-do="browse:find"],[data-do="browse:stopFind"],#withinCollection'))b.disabled=lock;
    const search=$('content').querySelector('.collectionFind');
    if(search){
      search.inert=lock;
      const count=search.querySelector('small,output');
      if(count)count.textContent=matchCount(e);
    }
  }
  function enhanceGroup(current,bar){
    const e=active;
    const filter=bar.querySelector('.browseFilter');
    if(filter){filter.setAttribute('aria-haspopup','menu');filter.setAttribute('aria-expanded',String(filterOpen))}
    for(const button of bar.querySelectorAll('[data-do^="browse:batch:"]')){
      if(e.selecting)button.setAttribute('aria-haspopup','dialog');
      if(button.dataset.do==='browse:batch:play'&&e.feedback)button.dataset.reveal=e.feedback;
    }
    const cancel=bar.querySelector('[data-do="browse:cancel"]');
    if(cancel){cancel.dataset.reveal='加载中';cancel.setAttribute('aria-busy','true')}
    if(!filterOpen&&effectsAllowed())window.dmGlass?.actionGroup?.(current,bar,filter?filterOptions():null,changeFilter);
  }
  function setToolStop(current){
    if(!active)return;
    for(const toolbar of $('content').querySelectorAll('.browseBatch [role=toolbar]')){
      if(toolbar.closest('dm-actions')||current&&!toolbar.contains(current))continue;
      const next=current||toolbar.querySelector('button:enabled[tabindex="0"]')||toolbar.querySelector('button:enabled');
      for(const b of toolbar.querySelectorAll('button'))b.tabIndex=b===next?0:-1;
      if(!current)enhanceGroup(toolbar,toolbar);
    }
    const field=$('content').querySelector('.collectionFind .insetSearch');
    if(!current&&field&&effectsAllowed())window.dmGlass?.collectionSearch?.(field,filterSongs);
  }
  window.addEventListener('dm:glass-ready',()=>setToolStop());
  $('content').addEventListener('focusin',event=>{
    if(event.target.closest('.browseBatch [role=toolbar]'))setToolStop(event.target);
  });
  $('content').addEventListener('keydown',event=>{
    const bar=event.target.closest('.browseBatch [role=toolbar]');
    if(!bar||bar.closest('dm-actions')||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)||event.ctrlKey||event.metaKey||event.altKey)return;
    const items=[...bar.querySelectorAll('button:enabled')],n=items.length;
    if(!n)return;
    event.stopPropagation();event.preventDefault();
    const i=items.indexOf(event.target),delta=event.key==='ArrowLeft'?-1:1;
    items[event.key==='Home'?0:event.key==='End'?n-1:(i+delta+n)%n].focus({preventScroll:true});
  });
  function filterSongs(query){
    const e=active;
    if(!e||e.selecting||e.batch||!finding(e))return '';
    if(query===e.find)return matchCount(e);
    e.find=query;visible=listed(e);
    const root=$('content').querySelector('.discovery');
    // Leave the native field and IME selection mounted while the list changes.
    root.querySelectorAll('.browseRows,.browseEmpty,.browseMore').forEach(el=>el.remove());
    root.insertAdjacentHTML('beforeend',songResults(e)+moreButton(e));
    selectionChanged(e);
    return matchCount(e);
  }
  $('content').addEventListener('input',event=>{
    const field=event.target;
    if(field.id!=='withinCollection'||event.isComposing||field.closest('dm-find'))return;
    field.parentElement.querySelector('small').textContent=filterSongs(field.value);
  });
  $('content').addEventListener('compositionend',event=>{
    if(event.target.id==='withinCollection'&&!event.target.closest('dm-find'))event.target.dispatchEvent(new Event('input',{bubbles:true}));
  });
  function changeFilter(key,enabled){
    if(!owner||leaving||!active||active.selecting||active.batch||!['clean','short','merge'].includes(key))return;
    prefs[key]=enabled;save(prefName(),prefs);render();
    $('content').querySelector('.browseFilter')?.focus({preventScroll:true});
  }
  $('content').addEventListener('change',event=>{
    if(!owner||leaving||!active)return;
    const target=event.target,key=target.dataset.discoveryFilter,id=target.dataset.trackSelect;
    if(target.hasAttribute('data-browse-source'))return changeSource(target.value);
    if(key==='clean'||key==='short'||key==='merge'){
      if(!target.closest('dm-widget'))changeFilter(key,target.checked);
      return;
    }
    if(id&&active.selecting){
      if(target.checked)active.selected.add(id);else active.selected.delete(id);
      selectionChanged(active);
    }
  });
  $('content').addEventListener('click',event=>{
    if(!active?.selecting)return;
    const row=event.target.closest('.rowPlay')?.closest('.track');
    if(!row)return;
    event.stopPropagation();row.querySelector('input[data-track-select]')?.click();
  });
  function escapeSelection(){
    if(!active?.selecting||active?.batch)return false;
    selectionMode(active,false);return true;
  }
  return {nav,pinned,search,action,render,stop,selectRecording,extendRecording,escapeSelection,lostCover,recentlyMissing,findAgain,changeFilter,endPlay};
})();
function discoveryNav(){return discovery.nav()}
function discoveryRender(){return discovery.render()}
function discoverySearch(term){return discovery.search(term)}
function discoveryAction(code){return discovery.action(code)}
function discoveryStop(){discovery.stop()}
function discoveryReset(){discovery.stop()}
