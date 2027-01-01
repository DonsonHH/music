const qualityLabels={auto:'自动',...audioLevels};
const defaultLevels=['standard','high','lossless','hires'];
const playbackSpeeds=[.5,.75,1,1.25,1.5,1.75,2];
const platformNames=Object.fromEntries(Object.entries(sources).filter(([k])=>!['studio','local'].includes(k)));
const qrNames=['qq','netease','kugou','bilibili','soda'];
const lyricModes={both:'原文和译文',original:'仅原文',translation:'仅译文'};
const prefsDefault={quality:'high',speed:1,fallback:true,preload:true,clean:true,short:true,merge:true,priority:'auto',theme:'system',font:100,offset:0,motion:85,dockLyrics:true,lyricMode:'both',coverProgress:false,colorMarks:false};
let prefs={...prefsDefault},settingsTab='playback',temporaryQuality='',timerEnd=0,timerJob,timerLabel,playingDetails=null;
let qrState,platformData={},platformError='',checking=false,settingsSeq=0,accountCheck;
let qqCheck,qqHint;
const standardRate=rate=>rate>0&&rate<180;
const highTier=tier=>!['auto','low','standard'].includes(tier);
function clearQQCheck(){
  qqCheck?.controller.abort();qqCheck=null;clearQQHelp();
}
function clearQQHelp(){
  qqHint=null;
  $('qualityMenu').querySelector('.qqHelp')?.remove();
}
function qqHelp(id){
  if(!owner||!qqHint||qqHint.id!==id||current?.id!==id)return '';
  return '<button class="link qqHelp" data-do="checkQQ">'+esc(qqHint.label)+'</button>';
}
function showQQHelp(id,label){
  qqHint=label?{id,label}:null;
  const panel=$('qualityMenu');
  if(isShown(panel)&&trackQuality()){
    panel.querySelector('.qqHelp')?.remove();
    panel.insertAdjacentHTML('beforeend',qqHelp(id));positionQuality();
  }
  if(sourceSheet?.id===id&&sourceSheet.mode==='audio')drawSourceSheet(sourceSheet.message,sourceSheet.busy);
}
// No extra traffic on a healthy play. This follows a failure or an observed
// drop to standard quality, after any replacement has already started.
async function checkQQPlayback(id,reason,suffix=''){
  if(!owner||leaving||current?.id!==id)return;
  if(['limited','denied','timeout','network','upstream','slow'].includes(reason))
    return showQQHelp(id,reason==='limited'?'QQ 音乐正在限流，请稍后重试':'查看 QQ 音乐连接');
  const key=playKey,take=new URLSearchParams(playParams).get('take');
  // Share the in-flight check only. The server owns the binding revision
  // and the single freshness deadline, including across tabs and devices.
  if(!qqCheck||qqCheck.take!==take){
    qqCheck?.controller.abort();
    const controller=new AbortController();
    const result=request('platform',{action:'playback',source:'qq',take},false,controller.signal).catch(()=>null);
    qqCheck={controller,result,take};
  }
  const job=qqCheck,info=await job.result;
  if(qqCheck===job)qqCheck=null;
  if(job.controller.signal.aborted||leaving||!owner||key!==playKey||id!==current?.id)return;
  if(!info)return showQQHelp(id,'检查 QQ 音乐连接');
  updateGrant('qq',info,true);
  const weak=info.playback==='available'&&standardRate(info.probeKbps);
  const label=!info.bound?'连接 QQ 音乐':info.expired?'QQ 授权已失效，重新扫码':
    weak?'QQ 测试曲仅返回标准音质，查看连接':
    info.playback!=='available'?'QQ '+connectionStatus(info):'';
  showQQHelp(id,label);
  if(info.expired&&isShown($('notice'))&&audio.error)toast(label+suffix);
}
const systemTheme=matchMedia('(prefers-color-scheme: light)');
const prefName=()=>owner?viewer.id+'.preferences':'visitor.preferences';
const qualityFor=()=>temporaryQuality||prefs.quality;
function mediaQuery(track,exact=lockedRecording===track?.id){
  if(!track||track.source==='studio')return '';
  const p=new URLSearchParams({scope:owner?'owner':'guest',quality:qualityFor(),fallback:prefs.fallback&&!exact?'1':'0',priority:prefs.priority});
  if(owner){p.set('profile',viewer.id);p.set('clean',prefs.clean?'1':'0');p.set('short',prefs.short?'1':'0')}
  return '?'+p;
}
function hydratePreferences(){
  bandwidth=playbackBandwidth();backoffUntil=0;
  const stored=read(prefName(),{});
  prefs={...prefsDefault};
  for(const [k,choices] of Object.entries({quality:['auto',...defaultLevels],speed:playbackSpeeds,priority:['auto',...Object.keys(platformNames)],theme:['dark','light','system'],lyricMode:Object.keys(lyricModes)})){
    if(choices.includes(stored?.[k]))prefs[k]=stored[k];
  }
  if(!stored?.theme&&read('light',null)!==null)prefs.theme=read('light',false)?'light':'dark';
  for(const k of ['fallback','preload','clean','short','merge','dockLyrics','coverProgress','colorMarks'])if(typeof stored?.[k]==='boolean')prefs[k]=stored[k];
  for(const [k,min,max] of [['font',80,140],['offset',-5,5],['motion',0,100]]){
    if(Number.isFinite(stored?.[k]))prefs[k]=Math.max(min,Math.min(max,stored[k]));
  }
  temporaryQuality='';applySpeed(audio);applyAppearance();
}
function applyAppearance(){
  document.body.classList.toggle('light',prefs.theme==='light'||prefs.theme==='system'&&systemTheme.matches);
  document.body.style.setProperty('--lyricScale',prefs.font/100);
  document.body.style.setProperty('--glow',prefs.motion/100);
  document.body.classList.toggle('still',prefs.motion===0);
  if(!prefs.motion)completeExits();
  syncEffects();
  document.body.classList.toggle('noEdge',!prefs.coverProgress);
  document.body.classList.toggle('colorMarks',prefs.colorMarks);
  syncThemeColor();
  updateTitleMotion();
  if(!$('stage').hidden||prefs.dockLyrics)syncLyrics(true);
}
function syncThemeColor(){
  const color=document.body.classList.contains('immersive')?'#171823':
    document.body.classList.contains('light')?'#f5f5fb':'#0d0d15';
  const meta=document.querySelector('meta[name="theme-color"]');
  if(meta.content!==color)meta.content=color;
  const theme=color==='#f5f5fb'?'light':'dark';
  if(document.body.dataset.theme!==theme)document.body.dataset.theme=theme;
}
systemTheme.addEventListener('change',()=>{applyAppearance();shell()});
function choice(label,key,choices,selected=prefs[key]){
  return '<div class="prefRow"><span>'+esc(label)+'</span>'+glassChoice(label,choices,selected,'data-pref="'+key+'"')+'</div>';
}
function displayValue(k){
  return k==='offset'?(prefs[k]>0?'+':'')+prefs[k].toFixed(1)+' 秒':prefs[k]+'%';
}
function slider(label,key,min,max,step){
  return `<label class="prefRow"><span>${label}</span><span class="adjust"><span class="liquidRange"><input aria-label="${label}" data-pref="${key}" type="range" min="${min}" max="${max}" step="${step}" value="${prefs[key]}"><i class="rangeOrb" aria-hidden="true"></i></span><output data-value="${key}">${displayValue(key)}</output></span></label>`;
}
function sleepText(){
  if(timerEnd===-1)return '本曲结束后暂停';
  const seconds=Math.ceil((timerEnd-Date.now())/1000);
  return seconds>0?'剩余 '+fmt(seconds):'睡眠定时';
}
function setSleep(value){
  cancelPreload();
  clearTimeout(timerJob);clearInterval(timerLabel);
  timerEnd=value==='end'?-1:value==='off'?0:Date.now()+Number(value)*60000;
  if(timerEnd>0){
    timerJob=setTimeout(checkSleep,Math.max(0,timerEnd-Date.now()));
    timerLabel=setInterval(()=>{if($('sleepLabel'))$('sleepLabel').textContent=sleepText()},1000);
  }
}
function checkSleep(){
  if(timerEnd>0&&Date.now()>=timerEnd){
    setSleep('off');pauseAudio();toast('定时已结束');updateSleep();
  }
}
const sleepChoices=()=>({off:'关闭',end:'本曲结束',m15:'15 分钟',m30:'30 分钟',m60:'60 分钟',...(timerEnd>0?{running:'计时中'}:{})});
const sleepValue=()=>timerEnd===-1?'end':timerEnd?'running':'off';
function updateSleep(){
  if($('sleepLabel'))$('sleepLabel').textContent=sleepText();
  const button=$('sleepSelect');
  if(!button)return;
  if(openChoice?.anchor===button)closeChoice(true);
  button.dataset.choices=JSON.stringify(Object.entries(sleepChoices()));
  reflectChoice(button,sleepValue());
}
document.addEventListener('visibilitychange',checkSleep);
function bitrate(){
  const d=playingDetails?.observedDuration||audio.duration;
  if(!playingDetails?.bytes||!Number.isFinite(d)||d<=0)return 0;
  return Math.round(playingDetails.bytes*8/d/1000);
}
function streamInfo(){
  if(!current)return '尚未播放';
  const label=sources[playingDetails?.source||current.source]||'在线音源';
  if(audio.error)return label+' · 暂时无法播放';
  if(!playingDetails)return label+' · '+(current.id.startsWith('s-')?(audio.getAttribute('src')?'正在获取音质':'等待播放'):'原文件');
  const rate=bitrate(),format=playingDetails.format;
  return [label,playingDetails.preview?'试听':'',format||'格式未知',rate?'约 '+rate+' kbps':'码率未知'].filter(Boolean).join(' · ');
}
// Active playback outranks the requested quality. A successful probe is
// only a target while waiting, and never upgrades a delivered file to Hi-Res.
function deliveredTier(){
  if(!playingDetails||playingDetails.preview||audio.error)return;
  const {observedQuality,format,source}=playingDetails;
  if(Object.hasOwn(audioLevels,observedQuality))return observedQuality;
  if(['FLAC','ALAC','APE'].includes(format))return 'lossless';
  if(!['MP3','AAC','Ogg','M4A','MP4'].includes(format))return;
  return qualityFromRate(source,bitrate());
}
let bandwidth=playbackBandwidth(),backoffUntil=0,backoffRate;
function automaticTarget(track,source=track.source){
  let tiers;
  // Only complete inspections enter the cache. A partial menu can omit lower tiers.
  if(owner&&staleLevels!==track.id&&Date.now()-inspectionChecked<inspectionInterval){
    const entry=inspectedTiers.get(inspectionKey({id:track.id,source},track));
    if(entry?.until>Date.now())tiers=entry.tiers;
  }
  const now=performance.now();
  return automaticQuality(source,tiers,navigator.connection,prefs.speed,bandwidth.estimate(now),
    now<backoffUntil?backoffRate:Infinity);
}
function autoTier(sheet){
  const actual=deliveredTier();
  if(actual||playingDetails||audio.getAttribute('src'))return actual;
  if(!sheet||sheet.kind!=='track'||sheet.id!==current?.id||sheet.state!=='ready'||audio.error)return;
  const target=automaticTarget(current,sheet.source);
  if(sheet.tiers.includes(target))return target;
}
function automaticLabel(tier){return tier?'自动（'+qualityLabels[tier]+'）':'自动'}
function shortQuality(){
  if(current&&!current.id.startsWith('s-'))return '原文件';
  if(!current)return qualityLabels[prefs.quality];
  if(playingDetails?.preview??(current.preview||qualitySheet?.id===current.id&&qualitySheet.state==='preview'))return '试听';
  if(qualityFor()==='auto')return automaticLabel(autoTier(qualitySheet));
  if(!playingDetails&&!audio.error&&!audio.getAttribute('src'))return qualityLabels[qualityFor()];
  return qualityLabels[deliveredTier()]||'待确认';
}
function updateStream(){
  const title=document.querySelector('.prefHead strong');
  if(title)title.textContent=current?.title||'未选择曲目';
  const info=streamInfo(),sourceKey=playingDetails?.source||current?.source;
  const label=sources[sourceKey],quality=shortQuality();
  for(const el of document.querySelectorAll('[data-stream-info]')){
    if(el.closest('#qualityMenu')&&qualitySheet?.kind==='original'&&!playingDetails){
      el.textContent=label;
    }else if(el.closest('#qualityMenu')&&platformNames[sourceKey]&&info.startsWith(label+' · ')){
      el.innerHTML=platformBadge(sourceKey,label)+esc(info.slice(label.length+3));
    }else el.textContent=info;
  }
  for(const el of document.querySelectorAll('[data-do="quality"]')){
    const badge=el.classList.contains('qualityBadge');
    const selected=el.dataset.pref==='quality'?'在线默认音质 '+qualityLabels[prefs.quality]:
      current&&!current.id.startsWith('s-')?'原文件':(current?'本曲选择':'默认音质')+' '+qualityLabels[qualityFor()];
    el.title=badge?[quality,label].filter(Boolean).join(' · '):selected+'，实际 '+info;
    el.setAttribute('aria-label','播放音质，'+el.title);
    el.setAttribute('aria-expanded',String(isShown($('qualityMenu'))&&el===qualityAnchor));
    el.setAttribute('aria-controls','qualityMenu');
    if(badge){
      const mark=providerMark(sourceKey);
      const text=quality.startsWith('自动（')?'<span>自动</span><span class="autoLevel"><span>（</span>'+esc(quality.slice(3,-1))+'<span>）</span></span>':esc(quality);
      updateGlassLabel(el,mark+'<b>'+text+'</b>');
    }
  }
  syncRendition(qualitySheet);
  if(qualitySheet&&!qualitySheet.speed&&!qualityControl?.previewing){
    if(qualitySheet.marker!==autoMarker(qualitySheet))showDial(qualitySheet);
    else if(selectedTier()==='auto'||qualitySheet.state==='unknown')syncOpenQuality();
  }
  paintLyricSource();
  const artist=$('now').querySelector('.meta small>span');
  if(artist&&current){
    artist.textContent=current.artist;
    if(playingDetails?.source&&current.id.startsWith('s-')){
      const source=document.createElement('span');
      source.className='currentSource';source.innerHTML=platformBadge(playingDetails.source,sources[playingDetails.source]||'在线音源');
      artist.append(source);
    }
    updateDockMotion();
  }
}
let qualityAnchor=null,qualityControl,qualityTop,qualitySheet;
// Only the verified choices live here. Never persist a track list, stream
// URL, grant, playback observation or an unsuccessful probe in web storage.
const inspectedTiers=new Map();
let staleLevels='',inspectionVersion='',inspectionChecked=0;
const inspectionInterval=60000;
const validVersion=value=>typeof value==='string'&&/^[a-f0-9]{24}$/.test(value);
function syncInspectionVersion(version='',reload=true){
  if(!validVersion(version))version='';
  inspectionChecked=Date.now();
  if(version===inspectionVersion)return;
  cancelPreload();
  inspectionVersion=version;
  inspectedTiers.clear();
  if(reload&&qualitySheet?.kind==='track')inspectQuality(qualitySheet);
}
function inspectionKey(sheet,track=current){
  const source=sheet.source,grant=platformData[source];
  // An automatic fallback can resolve to a different recording on each play.
  const take=source!==track.source?new URLSearchParams(playParams).get('take'):'';
  if(!inspectionVersion||grant?.expired||source!==track.source&&!take)return;
  return JSON.stringify([viewer.id,inspectionVersion,coverRevision,sheet.id,source,take,grant?.revision,track.duration,track.bound]);
}
function cacheTiers(key,sheet,result){
  if(inspectedTiers.size>=96)inspectedTiers.delete(inspectedTiers.keys().next().value);
  const ttl=Math.min(86400000,result.remainingMs??86400000);
  if(ttl>0)inspectedTiers.set(key,{id:sheet.id,source:sheet.source,tiers:sheet.tiers,until:Date.now()+ttl});
}
async function preloadTiers(track,signal){
  const key=inspectionKey(track,track);
  if(!key||staleLevels===track.id||qualitySheet?.id===track.id||
     inspectedTiers.get(key)?.until>Date.now()&&Date.now()-inspectionChecked<inspectionInterval)return;
  try{
    const result=await request('quality/'+track.id+mediaQuery(track,false)+'&cached=1',undefined,false,signal);
    if(signal.aborted||leaving||!owner||result.inspectionVersion!==inspectionVersion||result.source!==track.source||
       result.state!=='ready'||result.partial||key!==inspectionKey(track,track)||!Array.isArray(result.tiers))return;
    const tiers=Object.keys(audioLevels).filter(id=>result.tiers.includes(id));
    if(tiers.length){
      syncInspectionVersion(result.inspectionVersion);
      cacheTiers(key,{...track,tiers},result);
    }
  }catch{} // A cache miss or a cancelled warm-up never changes playback.
}
function forgetInspection(id){
  if(!id)staleLevels='';
  for(const [key,entry] of inspectedTiers)if(!id||entry.id===id)inspectedTiers.delete(key);
}
function updateGrant(source,info,checked){
  const prior=platformData[source];
  const changed=prior&&(info.revision!==prior.revision||info.bound!==prior.bound||info.expired!==prior.expired);
  platformData[source]={...info,checked};
  if(!changed&&!info.expired)return;
  for(const [key,entry] of inspectedTiers)if(entry.source===source)inspectedTiers.delete(key);
  if(qualitySheet?.source===source&&qualitySheet.kind==='track')inspectQuality(qualitySheet);
}
const trackQuality=()=>!!current?.id.startsWith('s-')&&qualityAnchor?.dataset.pref!=='quality';
const selectedTier=()=>trackQuality()?qualityFor():prefs.quality;
function applySpeed(media){
  if(!media)return;
  if(media.defaultPlaybackRate!==prefs.speed)media.defaultPlaybackRate=prefs.speed;
  if(media.playbackRate!==prefs.speed)media.playbackRate=prefs.speed;
}
function setSpeed(value){
  if(!playbackSpeeds.includes(value))return;
  prefs.speed=value;applySpeed(audio);applySpeed(handover?.candidate);
  save(prefName(),prefs);
}
function currentLevel(){
  return qualitySheet?.speed?prefs.speed:selectedTier();
}
// A currently playing automatic rendition may be absent from /quality.
// Let the listener see and keep it, but never request it as a manual tier.
function autoMarker(sheet){
  if(sheet.kind!=='track'||sheet.state!=='ready'||selectedTier()!=='auto')return;
  const tier=deliveredTier();
  if(tier&&!sheet.tiers.includes(tier))return tier;
}
function syncOpenQuality(velocity){
  const panel=$('qualityMenu');
  if(!qualitySheet||!isShown(panel))return;
  const auto=panel.querySelector('[data-do=autoTier]');
  auto.setAttribute('aria-pressed',String(!auto.disabled&&selectedTier()==='auto'));
  if(!qualitySheet.speed){
    if(qualitySheet.kind==='guest')$('qualityTitle').textContent=selectedTier()==='auto'?shortQuality():'当前音源';
    if(qualitySheet.kind==='track'&&qualitySheet.state==='unknown'){
      const actual=deliveredTier();
      $('qualityTitle').textContent=actual?shortQuality():'音质待确认';
    }
  }
  const single=panel.querySelector('[data-do=onlyTier]');
  if(single){
    const tier=qualitySheet.tiers[0];
    const automatic=selectedTier()==='auto'&&autoTier(qualitySheet)===tier;
    single.textContent=automatic?automaticLabel(tier):qualityLabels[tier];
    single.setAttribute('aria-label',automatic?single.textContent+'，手动使用'+qualityLabels[tier]:'使用'+qualityLabels[tier]);
    single.setAttribute('aria-pressed',String(selectedTier()===qualitySheet.tiers[0]));
  }
  qualityControl?.commit(currentLevel(),velocity);
}
function hideQuality(focus=false,immediate=false){
  const panel=$('qualityMenu');
  clearTimeout(qualitySheet?.versionTimer);
  qualitySheet?.request?.abort();qualitySheet?.layout.disconnect();qualitySheet=null;
  if(panel.hidden)return;
  qualityControl?.dispose();qualityControl=null;
  setSurface(panel,false,null,immediate);
  document.querySelectorAll('[data-do="quality"]').forEach(el=>el.setAttribute('aria-expanded','false'));
  if(focus&&qualityAnchor?.isConnected)qualityAnchor.focus({preventScroll:true});
}
function selectQuality(id,velocity){
  const sheet=qualitySheet;
  if(!sheet||qualityControl?.dragging||!isShown($('qualityMenu')))return;
  if(sheet.speed){
    setSpeed(id);syncOpenQuality(velocity);return;
  }
  if(!['track','default','guest'].includes(sheet.kind)||sheet.state==='preview'||id!=='auto'&&!sheet.tiers.includes(id))return;
  const before=qualityFor();
  if(sheet.kind==='default'){
    // Public listeners only have Auto in the player. Their settings remain
    // the sole way to return to a preferred manual target.
    if(!owner)temporaryQuality='';
    prefs.quality=id;save(prefName(),prefs);
    const pref=document.querySelector('[data-pref=quality]');
    if(pref){pref.value=id;pref.querySelector('span').textContent=qualityLabels[id]}
  }else temporaryQuality=id;
  syncOpenQuality(velocity);
  if(before!==qualityFor())changeStream(before);
  updateStream();
}
function autoQuality(){
  if(!qualitySheet||qualityControl?.dragging)return;
  if(qualitySheet.speed)toggleSpeed();
  selectQuality('auto');
}
function toggleSpeed(){
  if(!qualitySheet||qualityControl?.dragging)return;
  qualitySheet.speed=!qualitySheet.speed;
  showDial(qualitySheet,true);
}
function qualityKey(e){
  if(e.key==='Escape'){e.preventDefault();hideQuality(true);return true}
  if(qualityControl?.dragging){e.preventDefault();return true}
  const panel=$('qualityMenu');
  if(e.key==='Tab'){
    const controls=panel.querySelectorAll('button:enabled,input:enabled');
    if(e.target===(e.shiftKey?controls[0]:controls[controls.length-1]))hideQuality(true);
    return true;
  }
  if(e.target.id==='qualityLevel'){
    const input=e.target;
    if(['ArrowLeft','ArrowDown','ArrowRight','ArrowUp','Home','End','PageUp','PageDown'].includes(e.key)){
      e.preventDefault();
      input.value=e.key==='Home'?input.min:e.key==='End'?input.max:
        Number(input.value)+(['ArrowLeft','ArrowDown','PageDown'].includes(e.key)?-100:100);
      input.dispatchEvent(new Event('input'));return true;
    }
    if(e.key==='Enter'||e.key===' '){
      e.preventDefault();qualityControl?.confirm();return true;
    }
  }
  return panel.contains(e.target);
}
function positionQuality(){
  const panel=$('qualityMenu');
  if(panel.hidden||!qualityAnchor?.isConnected)return hideQuality();
  qualityTop=placeListeningMenu(panel,qualityAnchor);
}
function qualityDial(panel,tiers,selection){
  const slider=$('qualityLevel'),thumb=panel.querySelector('.levelThumb'),fill=panel.querySelector('.levelFill');
  const lane=panel.querySelector('.levelLane'),last=tiers.length-1,speed=qualitySheet.speed;
  const marker=qualitySheet.marker;
  const automatic=id=>id==='auto'&&qualitySheet.kind==='track'?autoTier(qualitySheet):undefined;
  const choice=index=>marker&&tiers[index]===marker?'auto':tiers[index];
  const indexOf=id=>Math.max(0,tiers.indexOf(automatic(id)||id));
  const state={position:indexOf(selection)/last,width:0,height:0},springs={},moving=new Set();
  let width=slider.clientWidth,pointer,tracking=false,highlight='',lightweight=false,previewing=false;
  const unit=x=>Math.max(0,Math.min(1,x));
  function paint(){
    const span=width-44,x=unit(state.position),center=22+span*x;
    const stretch=Math.max(-6,Math.min(6,(state.position-x)*span));
    lane.style.transform='translate3d('+stretch+'px,0,0)';
    thumb.style.transform='translate3d('+(center-14)+'px,0,0) scale('+(1+24/28*state.width)+','+(1+6/28*state.height)+')';
    // Keep a full touch target inset from the ends. The colour reaches
    // the cap continuously as the thumb arrives at the last stop.
    fill.style.transform='scaleX('+((center+22*x**6)/width)+')';
  }
  function syncLens(){
    const active=!!(pointer||moving.size)&&canAnimate();
    if(active===tracking)return;
    tracking=active;
    if(typeof trackLens==='function')trackLens(thumb,'quality',active);
    else window.dmLens?.track(thumb,'quality',active);
  }
  function animate(axis,to,velocity){
    if(state[axis]===to&&!moving.has(axis)&&!velocity){paint();return}
    moving.add(axis);syncLens();
    if(springs[axis])return springs[axis].to(to,velocity);
    const render=v=>{
      if(pointer&&axis==='width'&&!lightweight&&canAnimate()){
        // Sample the spring's existing frames. Two missed frame budgets
        // warrant a cheaper backdrop for the rest of this interaction.
        const now=performance.now(),gap=now-pointer.frameAt;
        pointer.frameAt=now;
        if(gap>20&&gap<250&&++pointer.slow===2){
          lightweight=true;
          document.body.classList.add('lightQuality');
        }
      }
      state[axis]=v;paint();
    };
    springs[axis]=springMotion(state[axis],to,render,{
      omega:axis==='height'?18:22,zeta:axis==='width'?.58:.68,velocity,
      done:()=>{moving.delete(axis);syncLens()}
    });
  }
  function preview(index,selected){
    previewing=selected===undefined;
    const id=tiers[index],auto=automatic(selected),marked=speed||previewing||selected===id||auto===id;
    const label=speed?id+'×':id===marker?automaticLabel(marker):selected==='auto'?automaticLabel(auto):marked?qualityLabels[id]:'选择音质';
    if(highlight===label)return;
    highlight=label;
    $('qualityTitle').textContent=(!speed&&qualitySheet.kind==='default'?'在线默认 · ':'')+label;
    slider.setAttribute('aria-valuetext',marked?label:label+'，'+qualityLabels[id]+'，按回车确认');
    lane.classList.toggle('unselected',!marked);
  }
  function commit(id,velocity){
    const index=indexOf(id);
    if(pointer)return; // A late recovery must not move a live pointer.
    slider.value=index*100;
    preview(index,id);animate('position',index/last,velocity);
  }
  function confirm(){selectQuality(choice(Math.round(slider.value/100)))}
  function move(e){
    if(pointer?.id!==e.pointerId)return;
    const {start,span,offset}=pointer;
    const raw=(e.clientX-start-offset)/span;
    slider.value=Math.round(unit(raw)*last*100);
    preview(Math.round(slider.value/100));
    if(pointer.tap!==undefined){
      if(Math.abs(e.clientX-pointer.tap)<3){
        if(e.type==='pointerdown')animate('position',unit(raw));
        return;
      }
      pointer.tap=undefined;
    }
    const delta=raw-unit(raw);
    const pos=unit(raw)+6*Math.tanh(delta*span/25)/span;
    const dt=Math.max(4,e.timeStamp-pointer.time)/1000;
    if(pos!==state.position){
      const speed=(pos-state.position)/dt;
      pointer.velocity=Math.max(-3,Math.min(3,speed));
      pointer.time=e.timeStamp;
      // Speed sets a small extension, not an impulse on every pointer event.
      // Preserve velocity as the target changes, then relax while still held.
      animate('width',1+Math.min(.16,Math.abs(speed)*.034));
      clearTimeout(pointer.rest);
      pointer.rest=setTimeout(()=>animate('width',1),65);
    }
    if(springs.position){
      springs.position.stop();delete springs.position;moving.delete('position');
    }
    state.position=pos;paint();
  }
  function release(e,cancel=false){
    if(pointer?.id!==e.pointerId)return;
    if(!cancel)move(e);
    const velocity=pointer.tap!==undefined?undefined:e.timeStamp-pointer.time>80?0:pointer.velocity;
    const tier=choice(Math.round(slider.value/100));
    clearTimeout(pointer.rest);
    pointer=null;slider.step=100;
    animate('width',0);animate('height',0);
    // A new automatic-only stop can arrive while pointer capture holds
    // the old scale steady. Rebuild it before restoring the selection.
    if(cancel&&!speed&&marker!==autoMarker(qualitySheet))showDial(qualitySheet);
    else if(cancel)commit(currentLevel(),0);
    else selectQuality(tier,velocity);
  }
  slider.onpointerdown=e=>{
    if(pointer||!e.isPrimary||e.button!==0)return;
    e.preventDefault();slider.focus({preventScroll:true});
    slider.setPointerCapture(e.pointerId);
    // Native increments move one full tier. Captured drags temporarily use
    // finer preview values, without committing until the pointer releases.
    slider.step=1;
    const r=slider.getBoundingClientRect(),scale=r.width/width;
    const span=(width-44)*scale,start=r.left+22*scale;
    const dx=e.clientX-start-state.position*span;
    const onBead=Math.abs(dx)<14*scale;
    pointer={id:e.pointerId,time:e.timeStamp,frameAt:performance.now(),slow:0,start,span,offset:onBead?dx:0,tap:onBead?undefined:e.clientX,velocity:0};
    animate('width',1);animate('height',1);
    move(e);
  };
  slider.onpointermove=move;
  slider.onpointerup=e=>release(e);
  slider.onpointercancel=slider.onlostpointercapture=e=>release(e,true);
  // Preserve native input/change for assistive technology. Pointer motion
  // only previews, and a release commits exactly one discrete rendition.
  slider.oninput=()=>{
    if(pointer)return;
    preview(Math.round(slider.value/100));animate('position',slider.value/slider.max);
  };
  slider.onchange=()=>{if(!pointer)confirm()};
  const resize=new ResizeObserver(()=>{
    if(!isShown(panel)||!slider.isConnected)return;
    width=slider.clientWidth;paint();
  });
  resize.observe(slider);
  commit(selection);
  return {commit,confirm,get previewing(){return previewing||!!pointer},get dragging(){return !!pointer},dispose(){
    resize.disconnect();
    const active=pointer;pointer=null;
    clearTimeout(active?.rest);
    if(lightweight)document.body.classList.remove('lightQuality');
    if(active&&slider.hasPointerCapture(active.id))slider.releasePointerCapture(active.id);
    for(const spring of Object.values(springs))spring.stop();
    moving.clear();syncLens();
  }};
}
function updateAutoButton(sheet){
  const button=$('qualityMenu').querySelector('[data-do=autoTier]');
  const disabled=!['track','default','guest'].includes(sheet.kind)||sheet.state==='preview';
  const focused=disabled&&button===document.activeElement;
  button.disabled=disabled;
  button.setAttribute('aria-pressed',String(!disabled&&selectedTier()==='auto'));
  if(focused)($('qualityLevel')||$('qualityMenu').querySelector('[data-do=speed]')).focus({preventScroll:true});
}
function showDial(sheet,focus=false){
  if(qualitySheet!==sheet)return;
  const panel=$('qualityMenu'),slot=$('levelSlot'),speed=sheet.speed;
  const left=panel.querySelector('[data-do=speed]');
  const title=$('qualityTitle'),actual=$('qualityReadout');
  const previouslyFocused=slot.contains(document.activeElement)||title.contains(document.activeElement);
  qualityControl?.dispose();qualityControl=null;
  left.textContent=speed?'':prefs.speed+'×';
  if(speed)left.innerHTML=icon('wave',18);
  left.title=speed?'返回音质':'播放倍速 · '+prefs.speed+'×';
  left.setAttribute('aria-label',left.title);left.setAttribute('aria-pressed',String(speed));
  updateAutoButton(sheet);
  sheet.marker=speed?undefined:autoMarker(sheet);
  const tiers=speed?playbackSpeeds:sheet.marker?
    Object.keys(audioLevels).filter(id=>id===sheet.marker||sheet.tiers.includes(id)):sheet.tiers;
  const name=speed?'播放倍速':sheet.kind==='default'?'在线默认音质':'本曲音质';
  actual.hidden=!speed&&!current;
  panel.setAttribute('aria-label',speed?'播放倍速':'音质与倍速');
  slot.setAttribute('aria-busy',String(!speed&&sheet.state==='checking'));
  if(tiers.length>1){
    slot.innerHTML='<div class="levelRail"><div class="levelLane" aria-hidden="true"><div class="levelTrack"><div class="levelFill"></div></div><div class="levelStops">'+
      tiers.map(()=>'<i></i>').join('')+'</div><i class="levelThumb"></i></div>'+
      '<input id="qualityLevel" type="range" min="0" max="'+(tiers.length-1)*100+'" step="100" aria-label="'+name+'"></div>';
    qualityControl=qualityDial(panel,tiers,currentLevel());
  }else{
    slot.replaceChildren();
    const single=tiers[0];
    if(single){
      title.innerHTML='<button type="button" class="onlyLevel" data-do="onlyTier" aria-label="使用'+qualityLabels[single]+'">'+qualityLabels[single]+'</button>';
    }else{
      title.textContent=({idle:'尚未播放',original:'原文件',preview:'试听',checking:'检查音质…',guest:'当前音源',unknown:'音质待确认'})[sheet.state];
      if(sheet.state==='unknown')slot.innerHTML='<button class="link retryLevels" data-do="retryTiers">'+icon('restore',16)+' 重新检查'+(sheet.ref?' · '+esc(sheet.ref):'')+'</button>';
    }
  }
  syncOpenQuality();
  positionQuality();
  if(focus||previouslyFocused)($('qualityLevel')||panel.querySelector('[data-do=onlyTier]')||left).focus({preventScroll:true});
}
// The active rendition can differ from the catalog in either direction.
// A late source or preview report supersedes the inspection already on screen.
function renditionKind(){
  return (playingDetails?.preview??current.preview)?'preview':owner?'track':'guest';
}
function syncRendition(sheet){
  if(!sheet||!current||sheet.id!==current.id||!playingDetails?.source||
     !['track','preview','guest'].includes(sheet.kind))return;
  const kind=renditionKind();
  if(sheet.kind===kind&&sheet.source===playingDetails.source)return;
  sheet.request?.abort();
  if(kind==='preview')forgetInspection(sheet.id);
  sheet.source=playingDetails.source;sheet.kind=sheet.state=kind;sheet.tiers=[];
  updateAutoButton(sheet);
  if(kind==='track')inspectQuality(sheet);
  else if(!sheet.speed)showDial(sheet);
}
function watchInspection(sheet){
  clearTimeout(sheet.versionTimer);
  // Session checks only read the profile's generation. Schedule from the
  // last successful check, including a more recent response to /quality.
  const remaining=()=>inspectionChecked+inspectionInterval-Date.now();
  const verify=async()=>{
    if(sheet!==qualitySheet||sheet.kind!=='track')return;
    if(remaining()<=0)await recheck();
    if(sheet===qualitySheet&&sheet.kind==='track')watchInspection(sheet);
  };
  sheet.versionTimer=setTimeout(verify,document.hidden?inspectionInterval:Math.max(1000,remaining()));
}
async function inspectQuality(sheet){
  sheet.request?.abort();
  const controller=sheet.request=new AbortController();
  clearTimeout(sheet.versionTimer);
  sheet.source=playingDetails?.source||current.source;
  let key=inspectionKey(sheet);
  const entry=inspectedTiers.get(key),retry=sheet.state==='unknown'||staleLevels===sheet.id;
  if(!retry&&entry?.until>Date.now()&&!audio.error&&Date.now()-inspectionChecked>=inspectionInterval){
    sheet.state='checking';sheet.tiers=[];
    if(!sheet.speed)showDial(sheet);
    await recheck();
    if(controller.signal.aborted||leaving||sheet!==qualitySheet)return;
  }
  if(!retry&&entry?.until>Date.now()&&!audio.error&&key===inspectionKey(sheet)&&Date.now()-inspectionChecked<inspectionInterval){
    watchInspection(sheet);
    sheet.tiers=entry.tiers;sheet.state='ready';sheet.ref='';
    if(!sheet.speed)showDial(sheet,document.activeElement===sheet.loadingFocus);
    else updateAutoButton(sheet);
    return;
  }
  inspectedTiers.delete(key);
  const attempt=playKey,params=new URLSearchParams(playParams||mediaQuery(current));
  if(retry)params.set('refresh','1');
  sheet.tiers=[];sheet.state='checking';sheet.ref='';
  if(!sheet.speed)showDial(sheet);
  try{
    const result=await request('quality/'+sheet.id+'?'+params,undefined,false,controller.signal);
    if(controller.signal.aborted||leaving||!owner||sheet!==qualitySheet||current?.id!==sheet.id)return;
    if(!Object.hasOwn(platformNames,result.source)||playingDetails?.source&&playingDetails.source!==result.source)throw Error();
    if(validVersion(result.inspectionVersion)){
      syncInspectionVersion(result.inspectionVersion,false);
      key=inspectionKey(sheet);
    }else key=undefined;
    sheet.source=result.source;
    if(result.state==='preview'&&!playingDetails)sheet.kind='preview';
    if(result.state==='preview'&&result.source===current.source)notePreview(attempt);
    sheet.tiers=result.state==='ready'?Object.keys(audioLevels).filter(id=>Array.isArray(result.tiers)&&result.tiers.includes(id)):[];
    sheet.state=sheet.tiers.length?'ready':result.state==='preview'?'preview':'unknown';
    if(staleLevels===sheet.id)staleLevels='';
    if(key&&sheet.state==='ready'&&!result.partial&&key===inspectionKey(sheet)&&!audio.error){
      cacheTiers(key,sheet,result);
    }
  }catch(e){
    if(controller.signal.aborted||sheet!==qualitySheet||leaving)return;
    sheet.state='unknown';sheet.ref=e.ref;
  }
  // An expired grant can be restored on another device while this menu
  // is open. Check the session even when there are no selectable tiers.
  if(sheet.kind==='track')watchInspection(sheet);
  if(!sheet.speed)showDial(sheet,document.activeElement===sheet.loadingFocus);
  else updateAutoButton(sheet);
  updateStream();
}
function qualityPopup(){
  const panel=$('qualityMenu');
  if(isShown(panel))return hideQuality();
  setSurface($('notice'),false);hideQueue();
  const kind=qualityAnchor?.dataset.pref==='quality'?'default':!current?'idle':!trackQuality()?'original':
    renditionKind();
  const sheet=qualitySheet={id:current?.id,source:playingDetails?.source||current?.source,kind,state:kind,tiers:kind==='default'?defaultLevels:[],speed:false};
  sheet.layout=new ResizeObserver(()=>{if(sheet===qualitySheet)positionQuality()});
  sheet.layout.observe(panel);sheet.layout.observe(qualityAnchor);
  panel.scrollTop=0;
  panel.innerHTML='<div class="qualityHead"><button type="button" class="ic rateButton" data-do="speed"></button>'+
    '<div><strong id="qualityTitle" aria-live="polite"></strong><small id="qualityReadout"><span data-stream-info></span></small></div>'+
    '<button type="button" class="ic automaticTier" data-do="autoTier" title="根据网速和缓冲自动选择音质" aria-label="自动选择音质">'+
    '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+
    '<path d="M8.5 16.5 12 7.7l3.5 8.8M10 13.3h4M19.5 6.2A9.5 9.5 0 1 0 21.4 13M19.5 2.8v3.8h-3.8"/></svg></button></div>'+
    '<div id="levelSlot"></div>'+(kind==='default'?'':sourceButtons(current)+qqHelp(current?.id));
  setSurface(panel,true);
  if(kind==='track'){
    // The source and speed controls are live immediately, even if an
    // inspection needs several seconds. A reply cannot dismiss speed mode.
    sheet.loadingFocus=panel;panel.tabIndex=-1;panel.focus({preventScroll:true});
    inspectQuality(sheet);
  }else showDial(sheet,true);
  updateStream();positionQuality();
  connectSurface(qualityAnchor,panel,'morph');
}
$('qualityMenu').addEventListener('focusout',e=>{
  if(e.relatedTarget&&!$('qualityMenu').contains(e.relatedTarget)&&e.relatedTarget!==qualityAnchor)hideQuality();
});
window.addEventListener('resize',positionQuality);
window.addEventListener('blur',()=>hideQuality());
$('rightPane').addEventListener('scroll',()=>{
  if(isShown($('qualityMenu'))&&anchorMoved(qualityAnchor,qualityTop))hideQuality();
},{passive:true});
function changeStream(before){
  if(!current||!current.id.startsWith('s-')||!audio.getAttribute('src')){updateStream();return}
  const position=playbackPosition(),paused=!wantPlayback||audio.ended;
  const prior=audio.readyState>=2&&!audio.error?{mode:before,target:new URLSearchParams(playParams).get('quality')}:previousQuality;
  const autoTarget=qualityFor()==='auto'&&automaticTarget(current,playingDetails?.source);
  play(current.id,null,{position,paused,qualityChange:true,keepQuality:true,manualSource:lockedRecording===current.id,
    autoTarget,rollback:sourceReturn,previousQuality:prior?.mode!==qualityFor()?prior:null});
}
function prefPreview(){
  return `<div class="lyricSample"><span>海风先坐了进来</span><strong>沿着蓝色的弯道</strong><span>把城市留在身后</span></div>`;
}
function preferencePage(){
  const tabs={playback:'播放',appearance:'外观与歌词',...(owner?{accounts:'音乐平台',profile:'账号'}:{})};
  if(!Object.hasOwn(tabs,settingsTab))settingsTab='playback';
  let inner;
  if(settingsTab==='playback'){
    inner=`<div class="prefHead"><div><small>当前播放</small><strong>${esc(current?.title||'未选择曲目')}</strong><span data-stream-info>${esc(streamInfo())}</span></div>${btn('quality','播放音质','wave',23,'qualityJump')}</div>
      <section class="prefBox">
      <div class="prefRow"><span>默认在线音质</span><button class="prefLevel" data-pref="quality" data-do="quality" value="${prefs.quality}">${icon('wave',17)}<span>${qualityLabels[prefs.quality]}</span>${icon('down',14)}</button></div>
      ${choice('优先音源','priority',{auto:'自动',...platformNames})}
      <label class="prefRow"><span>播放失败时自动换源</span><span class="switchGlass"><input aria-label="播放失败时自动换源" role="switch" type="checkbox" data-pref="fallback" ${prefs.fallback?'checked':''}><i class="switchDrop" aria-hidden="true"></i></span></label>
      <label class="prefRow"><span>智能预加载<small id="preloadHint">提前准备下一首的封面和已知音质。站内音频还会缓冲开头几秒。</small></span><span class="switchGlass"><input aria-label="智能预加载" aria-describedby="preloadHint" role="switch" type="checkbox" data-pref="preload" ${prefs.preload?'checked':''}><i class="switchDrop" aria-hidden="true"></i></span></label>
      ${owner?`<label class="prefRow"><span>隐藏 Live、Remix、Demo 等版本</span><span class="switchGlass"><input role="switch" type="checkbox" data-pref="clean" ${prefs.clean?'checked':''}><i class="switchDrop" aria-hidden="true"></i></span></label>
      <label class="prefRow"><span>隐藏不足 60 秒的试听</span><span class="switchGlass"><input role="switch" type="checkbox" data-pref="short" ${prefs.short?'checked':''}><i class="switchDrop" aria-hidden="true"></i></span></label>`:''}
      <div class="prefRow"><span id="sleepLabel">${sleepText()}</span>${glassChoice('睡眠定时',
        sleepChoices(),sleepValue(),'id="sleepSelect" data-pref="sleep"')}</div></section>
      <p class="prefHint">优先音源用于搜索排序和自动换源。</p>`;
  }else if(settingsTab==='appearance'){
    inner=prefPreview()+`<section class="prefBox">
       ${choice('主题','theme',themeItems)}
       <label class="prefRow iconPref"><span>彩色平台图标</span>
         <span class="markPreview" aria-hidden="true">${['qq','netease','spotify'].map(providerMark).join('')}</span>
         <span class="switchGlass"><input role="switch" type="checkbox" data-pref="colorMarks" ${prefs.colorMarks?'checked':''}><i class="switchDrop" aria-hidden="true"></i></span>
       </label>
       <label class="prefRow"><span>封面边缘进度</span><span class="switchGlass"><input role="switch" type="checkbox" data-pref="coverProgress" ${prefs.coverProgress?'checked':''}><i class="switchDrop" aria-hidden="true"></i></span></label>
       <label class="prefRow"><span>底栏同步歌词</span><span class="switchGlass"><input role="switch" type="checkbox" data-pref="dockLyrics" ${prefs.dockLyrics?'checked':''}><i class="switchDrop" aria-hidden="true"></i></span></label>
        ${choice('歌词显示','lyricMode',lyricModes)}
       ${slider('歌词大小','font',80,140,5)}
       ${slider('歌词提前量','offset',-5,5,.1)}
       ${slider('动态光影','motion',0,100,5)}</section>
       <p class="prefHint">正值让歌词提前，负值让歌词延后。将光影调至零可关闭动画。</p>`;
  }else inner=settingsTab==='profile'?profileSettings():accountRows();
  return `<section class="preferences"><div class="prefTitle"><h1>设置</h1>${!['accounts','profile'].includes(settingsTab)?'<button class="link" data-do="resetPrefs">恢复默认</button>':''}</div>
     <div class="prefTabs" role="radiogroup" aria-label="设置分类">${Object.entries(tabs).map(([key,label])=>`<button role="radio" aria-checked="${key===settingsTab}" data-do="tab:${key}">${label}</button>`).join('')}</div>
     <div id="prefPanel">${inner}</div></section>`;
}
function showPreferences(tab='playback'){
  if(!$('stage').hidden)stage(false);
  settingsTab=tab;go('settings');
  if(tab==='accounts'&&owner)refreshAccounts(false);
}
function enhanceFields(){
  if(leaving||!effectsAllowed()||!window.dmGlass?.fields)return;
  const host=$('content').querySelector('.preferences .prefBox,.filterTray .browseChecks');
  if(!host)return;
  window.dmGlass.fields(host,input=>{
    if(input.dataset.discoveryFilter)discovery.changeFilter(input.dataset.discoveryFilter,input.checked);
    else changePref(input);
  });
}
window.addEventListener('dm:glass-ready',enhanceFields);
document.addEventListener('dm:redraw-range',e=>{
  const input=e.target,key=input.dataset.pref;
  if(!['font','motion','offset'].includes(key)||leaving)return;
  // An opt-out at zero may be a preview from an interrupted gesture.
  // Restore the last value actually applied, never save across profiles.
  input.value=String(prefs[key]);
  const out=input.closest('.adjust')?.querySelector('output');
  if(out)out.textContent=displayValue(key);
  drawSlider(input);
},true);
function changePref(target){
  const k=target.dataset.pref;if(!k)return;
  if(k==='sleep'){
    if(target.value==='running')return;
    setSleep(target.value.replace(/^m/,''));
    updateSleep();return;
  }
  prefs[k]=target.type==='checkbox'?target.checked:target.type==='range'?Number(target.value):target.value;
  if(!save(prefName(),prefs)&&k==='colorMarks')toast('浏览器无法保存，图标样式仅在本页生效');
  applyAppearance();
  if(target.type==='range'){
    const out=document.querySelector('[data-value="'+k+'"]');if(out)out.textContent=displayValue(k);
    if(target.isConnected)drawSlider(target);
  }
  if(k==='theme')syncThemeControls();
  if(k==='preload'){cancelPreload();preloadAudio()}
  if(k==='dockLyrics')updateDockLyrics();
  if(k==='lyricMode')renderLyrics();
  if(k==='priority'||k==='fallback')toast('下次点播时生效');
}
function drawSlider(input){
  const size=Number(input.max)-Number(input.min);
  const ratio=size?(Number(input.value)-Number(input.min))/size:0;
  paintRange(input,ratio);
}
$('content').addEventListener('input',e=>{if(e.target.type==='range'&&!e.target.closest('dm-widget'))changePref(e.target)});
$('content').addEventListener('change',e=>{if(e.target.type!=='range'&&!e.target.closest('dm-widget'))changePref(e.target)});
function resetPreferences(){
  if(settingsTab==='appearance'){
    for(const k of ['theme','font','offset','motion','dockLyrics','lyricMode','coverProgress','colorMarks'])prefs[k]=prefsDefault[k];
    renderLyrics();updateDockLyrics();
  }else{
    const before=qualityFor();
    for(const k of ['priority','quality','speed','fallback','preload','clean','short','merge'])prefs[k]=prefsDefault[k];
    applySpeed(audio);
    setSleep('off');temporaryQuality='';changeStream(before);preloadAudio();
  }
  save(prefName(),prefs);applyAppearance();shell();render();
}

const loginNames={...platformNames,qq_wx:'QQ 音乐 · 微信扫码'};
function connectionStatus(data){
  if(!data)return '待检查';
  if(!data.bound)return '未连接';
  if(data.expired)return '授权已失效';
  if(data.reason==='timeout')return '测试曲连接超时，请稍后重试';
  if(data.reason==='limited')return '平台正在限流，请稍后重试';
  if(data.reason==='missing')return '测试曲暂不可用，请试播其他歌曲';
  if(data.reason==='denied')return '测试曲未获播放权限';
  if(data.reason==='upstream')return '平台暂时无法响应，请稍后重试';
  if(data.warning&&data.playback==='available')return '测试曲可播 · 会员或音质信息待确认';
  if(data.playback==='unconfirmed')return '测试曲未能播放，请稍后重试';
  if(data.playback==='preview')return '测试曲仅返回试听';
  if(data.playback==='unknown')return '已保存 · 暂时无法检测播放';
  if(data.warning)return '需要复核';
  if(data.playback==='available')return '测试曲可播'+(data.probeKbps?' · 约 '+data.probeKbps+' kbps':'');
  return data.checked?'已保存授权':'已保存 · 待检查';
}
const authSources=[...qrNames,'spotify','kuwo','migu','joox','qianqian','jamendo','fivesing'];
function accountStatus(src){
  const data=platformData[src],tiers=(data?.tiers||[]).map(k=>qualityLabels[k]).join('、');
  const label=qrNames.includes(src)?data?.bound?'重新扫码':'扫码连接':data?.bound?'更新授权':'配置授权';
  return {label,name:label+' '+platformNames[src],status:connectionStatus(data)+(tiers?' · '+tiers:''),
    unlink:data?.bound?`<button class="link" data-do="unlink:${src}" aria-label="断开 ${esc(platformNames[src])}">断开</button>`:''};
}
function accountRows(){
  if(!owner)return '';
  const lines=authSources.map(src=>{
    const {label,name,status,unlink}=accountStatus(src);
    return `<div class="platformLine"><span class="serviceIcon service-${src}">${providerMark(src)||icon('music',23)}</span>
      <div class="serviceMeta"><strong>${platformNames[src]}</strong><small>${esc(status)}</small></div>
      <div class="serviceButtons"><button class="connect" data-do="connect:${src}" aria-label="${esc(name)}">${label}</button>${unlink}</div></div>`;
  }).join('');
  return `<section class="prefBox accounts">${lines}</section><div class="prefBottom"><span>授权仅供你的账号使用。</span><span class="platformCheck"><button class="link" data-do="refreshAccounts" ${checking?'disabled aria-busy="true"':''}>${checking?'正在检查…':'检查授权与音质'}</button></span></div>
   ${platformError?`<p role="status" class="prefError">${esc(platformError)}</p>`:''}`;
}
function enhancePlatformCheck(){
  if(!owner||leaving||checking||settingsTab!=='accounts'||view!=='settings'||!effectsAllowed())return;
  const slot=document.querySelector('#prefPanel .platformCheck');
  if(!slot||!window.dmGlass?.mountCheck)return;
  slot.addEventListener('dm:restore-action',paintAccountStatus);
  window.dmGlass.mountCheck(slot,async()=>{
    if(checking||leaving||!owner||!slot.isConnected||!await refreshAccounts(true))throw Error('检查未完成');
  });
}
window.addEventListener('dm:glass-ready',enhancePlatformCheck);
function paintAccountStatus(){
  dismissStaleDisconnect();
  if(view!=='settings'||settingsTab!=='accounts'||!owner||leaving)return;
  const panel=$('prefPanel'),refresh=panel?.querySelector('[data-do=refreshAccounts]');
  if(!refresh)return;
  // A slow provider check can finish while a user is tabbing through the
  // list. Preserve the controls and their focus, even if a binding changes.
  for(const row of panel.querySelectorAll('.platformLine')){
    const button=row.querySelector('.connect'),note=row.querySelector('small');
    const {label,name,status,unlink}=accountStatus(button.dataset.do.split(':')[1]);
    if(button.textContent!==label){button.textContent=label;button.setAttribute('aria-label',name)}
    if(note.textContent!==status)note.textContent=status;
    const disconnect=button.nextElementSibling;
    if(unlink&&!disconnect)button.insertAdjacentHTML('afterend',unlink);
    if(!unlink&&disconnect){
      if(document.activeElement===disconnect)button.focus({preventScroll:true});
      disconnect.remove();
    }
  }
  // A focused busy button stays in the tab order. Native disabled would
  // drop its focus to the page and force us to guess where to restore it.
  if(refresh.hasAttribute('data-glass-host')){
    if(checking)refresh.setAttribute('aria-busy','true');
    else refresh.removeAttribute('aria-busy');
  }else if(checking&&document.activeElement===refresh){
    refresh.setAttribute('aria-disabled','true');refresh.setAttribute('aria-busy','true');
  }else{
    refresh.removeAttribute('aria-disabled');markPending(refresh,checking);
  }
  if(!refresh.hasAttribute('data-glass-host'))refresh.textContent=checking?'正在检查…':'检查授权与音质';
  panel.querySelector('.prefError')?.remove();
  if(platformError)panel.insertAdjacentHTML('beforeend','<p role="status" class="prefError">'+esc(platformError)+'</p>');
}
function cancelAccountCheck(){
  settingsSeq++;accountCheck?.controller.abort();accountCheck=null;checking=false;
}
function refreshAccounts(probe){
  if(accountCheck&&(accountCheck.probe||!probe))return accountCheck.task;
  cancelAccountCheck();
  const job=accountCheck={probe,controller:new AbortController()};
  job.task=loadAccounts(job);
  return job.task;
}
async function loadAccounts(job){
  const {probe,controller}=job;
  if(probe)clearQQCheck();
  const seq=settingsSeq;checking=true;platformError='';
  paintAccountStatus();
  try{
    const r=await request('platform',{action:probe?'status':'bindings'},false,controller.signal);
    if(seq===settingsSeq){
      for(const [src,info] of Object.entries(r.platforms)){
        const previous=platformData[src];
        if(!probe&&!r.checked&&info.bound&&previous?.bound&&info.revision===previous.revision&&!info.expired)continue;
        updateGrant(src,info,r.checked);
      }
      if(probe&&!r.checked)platformError='音质检查暂不可用，已更新平台连接状态。';
    }
  }catch(e){if(seq===settingsSeq)platformError=(e.message||'暂时无法检查授权')+(e.ref?' · '+e.ref:'')}
  finally{
    if(seq===settingsSeq){
      accountCheck=null;checking=false;paintAccountStatus();
      if(probe&&!platformError&&view==='settings'&&settingsTab==='accounts'&&owner&&!leaving)
        confirmAction(document.querySelector('[data-do=refreshAccounts]:not([data-glass-host])'),'检查完成');
      if(!probe)enhancePlatformCheck();
    }
  }
  return seq===settingsSeq&&!platformError;
}
function disposeQR(){
  const item=qrState;if(!item)return;
  qrState=null;clearTimeout(item.timer);clearTimeout(item.deadline);
  if(item.blob)URL.revokeObjectURL(item.blob);
  if(item.id&&owner&&!leaving)request('platform',{action:'cancel',source:item.source,id:item.id}).catch(()=>{});
}
modal.addEventListener('close',()=>{if(!modal.open)disposeQR()});
function connectSource(source){
  if(!owner)return;
  if(!qrNames.includes(source))return manualAuth(source);
  if(source==='qq'){
    popup('连接 QQ 音乐',option('qr:qq','使用手机 QQ 扫码','music')+option('qr:qq_wx','使用微信扫码','disc'));
  }else if(source==='soda'){
    popup('连接汽水音乐',option('qr:soda','汽水音乐扫码','music')+option('manual:soda','填写个人 Cookie','lock')+
      '<p class="prefHint">部分会员歌曲可能只提供试听。</p>');
  }else startQR(source);
}
async function startQR(source){
  if(!owner)return;
  disposeQR();
  const scanWith={qq:'手机 QQ',qq_wx:'微信',netease:'网易云音乐',kugou:'酷狗音乐',bilibili:'哔哩哔哩',soda:'汽水音乐'}[source];
  popup(loginNames[source],`<div class="qrBody"><div id="qrFrame"><span class="spin"></span></div><p id="qrText" role="status">正在获取二维码…</p><button data-do="qr:${source}" id="qrAgain" class="pill" hidden>刷新二维码</button></div>`);
  const item=qrState={source};
  const valid=()=>qrState===item&&modal.open&&owner&&!leaving;
  const withRef=(e,text=e.message)=>text+(e.ref?' · '+e.ref:'');
  const finish=message=>{
    if(!valid())return;
    $('qrFrame').replaceChildren();$('qrFrame').hidden=true;$('qrText').textContent=message;$('qrAgain').hidden=false;
    disposeQR();
  };
  const poll=async()=>{
    if(!valid())return;
    try{
      const r=await request('platform',{source,id:item.id,action:'poll'});
      if(!valid())return;
      if(r.status==='success'){
        const key=source==='qq_wx'?'qq':source;
        bindingChanged();
        platformData[key]={bound:true,checked:false};
        item.id=null;disposeQR();modal.close();toast('授权成功');
        save('platformChange',Date.now());refreshAccounts(true);return;
      }
      if(r.status==='verification'&&source==='soda'){
        item.id=null;disposeQR();
        popup('需要短信验证','<p>请在汽水音乐官方应用完成验证后重新扫码，也可使用个人 Cookie。</p>'+
          option('qr:soda','重新扫码','music')+option('manual:soda','填写个人 Cookie','lock'));
        return;
      }
      if(r.status==='expired'||r.status==='failed')return finish(r.status==='expired'?'二维码已过期':'授权未完成，请重试');
      $('qrText').textContent=r.status==='scanned'?'已扫码，请在手机上确认':'请用'+scanWith+'扫描二维码';
      item.errors=0;
    }catch(e){
      if(!valid())return;
      if(e.status===404||e.status===502){
        finish(withRef(e));refreshAccounts(false);return;
      }
      if(e.status===429&&e.backoff){
        $('qrText').textContent=withRef(e);
        item.timer=setTimeout(poll,Math.max(2400,e.retryMs||3000));
        return;
      }
      item.errors=(item.errors||0)+1;
      if(item.errors>=3)return finish(withRef(e,'无法确认授权，请刷新二维码'));
      $('qrText').textContent=withRef(e,'正在重新检查授权…');
    }
    if(valid())item.timer=setTimeout(poll,2400);
  };
  try{
    const data=await request('platform',{action:'start',source});
    if(!valid()){request('platform',{action:'cancel',source,id:data.id}).catch(()=>{});return}
    item.id=data.id;
    const [prefix,b64]=data.image.split(',');
    const blob=new Blob([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],{type:prefix.slice(5,-7)});
    item.blob=URL.createObjectURL(blob);
    const img=new Image();img.alt='平台授权二维码';img.onerror=()=>finish('二维码加载失败');img.src=item.blob;
    $('qrFrame').replaceChildren(img);$('qrText').textContent='请用'+scanWith+'扫描二维码';
    item.deadline=setTimeout(()=>finish('二维码已过期'),data.remaining);
    item.timer=setTimeout(poll,2100);
  }catch(e){
    if(!valid())return;
    const note=withRef(e);
    if(e.status===429&&e.backoff){
      $('qrFrame').hidden=true;$('qrText').textContent=note;
      item.timer=setTimeout(()=>finish(note),e.retryMs||3000);
    }else finish(note);
  }
}
const unlinkChecks=new WeakMap();
function dismissStaleDisconnect(){
  if(!isShown(modal))return;
  const button=modal.querySelector('[data-do^="disconnect:"]'),check=unlinkChecks.get(button);
  if(check&&!button.disabled&&check.revision!==platformData[check.source]?.revision){
    hideDialog(true);toast('平台连接已变化，请重新确认');
  }
}
function unlinkSource(source){
  if(!owner||!platformData[source]?.bound)return;
  const revision=platformData[source].revision;
  if(!revision){
    if(!checking)refreshAccounts(false);
    return toast('正在更新连接状态，请稍后重新确认');
  }
  popup('断开'+platformNames[source],`<p>清除这台服务器保存的授权。歌单和收藏会保留。</p>${pill('disconnect:'+source,'断开并清除','trash','primary')}`);
  unlinkChecks.set(modal.querySelector('[data-do^="disconnect:"]'),{source,revision});
}
async function disconnectSource(source){
  if(!owner||leaving||!isShown(modal))return;
  const button=modal.querySelector('[data-do^="disconnect:"]'),check=unlinkChecks.get(button);
  if(!check||check.source!==source||button.disabled)return;
  if(check.revision!==platformData[source]?.revision)return dismissStaleDisconnect();
  markPending(button,true);
  try{
    await request('platform',{action:'disconnect',source,revision:check.revision});
    if(leaving||!owner)return;
    bindingChanged();
    platformData[source]={bound:false};save('platformChange',Date.now());
    if(modal.contains(button))hideDialog(true);
    toast('已清除平台授权');await refreshAccounts(false);
  }catch(e){
    if(leaving||!owner)return;
    if(modal.contains(button))hideDialog(true);
    toast(e.message);
    if(e.status===409)await refreshAccounts(false);
  }
}
window.addEventListener('storage',e=>{
  if(!owner||leaving||e.key!=='dm.platformChange')return;
  platformData={};
  dismissStaleDisconnect();
  bindingChanged();
  if(view==='settings'&&settingsTab==='accounts')refreshAccounts(false);
});
