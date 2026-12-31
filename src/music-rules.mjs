// Pure rules shared by the provider adapter, local-library search and the UI.
// buildPage embeds these declarations in the browser module at startup.
export const sourceNames=Object.freeze({netease:'网易云音乐',qq:'QQ 音乐',kugou:'酷狗音乐',kuwo:'酷我音乐',
  migu:'咪咕音乐',soda:'汽水音乐',apple:'Apple Music',spotify:'Spotify',bilibili:'哔哩哔哩',
  jamendo:'Jamendo',joox:'JOOX',qianqian:'千千音乐',fivesing:'5sing'});
const sourceIds=Object.keys(sourceNames);
// Playable choices are supplied per track. This vocabulary is shared with
// the player, never used as a promise that a particular recording has a tier.
export const audioLevels=Object.freeze({low:'流畅',standard:'标准',higher:'较高品质',high:'高品质',
  ultra:'超高品质',lossless:'无损',hires:'Hi-Res',atmos:'全景声',atmos_51:'全景声 5.1',master:'母带'});
const bitrates={low:64,standard:128,higher:192,high:320};
const rateOverrides={soda:{standard:64,higher:128},bilibili:{standard:132,high:192},
  jamendo:{low:96,standard:112},joox:{low:96}};
export const tierBitrate=(source,tier)=>rateOverrides[source]?.[tier]||bitrates[tier];
export const lookupText=text=>String(text||'').normalize('NFKC').toLowerCase().replace(/\s+/g,'');
export const matchesSong=(t,q)=>!q||t&&[t.title,t.artist,t.album].some(x=>lookupText(x).includes(q));
export const musicSupport=Object.freeze({
  song:sourceIds,playlist:sourceIds,album:sourceIds.filter(p=>!['bilibili','fivesing'].includes(p)),
  categories:['netease','qq','kugou','kuwo','migu','qianqian','joox','soda','apple','spotify'],
  charts:['netease','qq','kugou','kuwo','soda','migu','apple','spotify'],
  mine:['netease','qq','kugou','soda','spotify','bilibili'],
  recommend:['netease','qq','kugou','kuwo','spotify']
});
export const previewSource=source=>source==='apple'||source==='spotify';
export const translatedSources=['netease','kugou','kuwo','qq'];
export function compatibleQuality(source,requested){
  if(previewSource(source))return 'preview';
  if(['master','ultra','atmos','atmos_51'].includes(requested)&&source!=='qq')requested='lossless';
  if(requested==='higher'&&!['netease','joox','jamendo','soda','fivesing'].includes(source))requested='high';
  if(requested==='low'&&!['jamendo','joox','qianqian','migu','bilibili'].includes(source))requested='standard';
  if(requested==='hires'&&['qq','qianqian','jamendo','joox'].includes(source))return 'lossless';
  if(requested==='lossless'&&source==='bilibili'||source==='fivesing'&&['lossless','hires'].includes(requested))return 'high';
  return requested;
}
// Lossless files vary by recording. These are conservative budgets in kbps,
// never evidence of the format that actually reached the listener.
const streamBudget=(source,tier)=>tierBitrate(source,tier)||({lossless:2000,hires:5200})[tier];
const saveBandwidth=network=>network?.saveData||/(^|-)2g$/.test(network?.effectiveType);
export function automaticQuality(source,tiers,network,speed,measured,ceiling=Infinity){
  const hint=network?.downlink;
  const kbps=measured||(Number.isFinite(hint)&&hint>0?hint*1000:640);
  const limit=saveBandwidth(network)?128:network?.effectiveType==='3g'?320:Infinity;
  const available=Math.min(ceiling,limit,kbps*.7/speed);
  const choices=(tiers||['standard','high','lossless']).filter(id=>streamBudget(source,id)&&compatibleQuality(source,id)===id);
  return choices.findLast(id=>streamBudget(source,id)<=available)||choices[0];
}
// Measure the end of the contiguous range, not seconds remaining (which
// shrink during playback). Fast and slow averages favour the safer rate.
export function playbackBandwidth(){
  let since,edge,fast,slow,measured=-Infinity,quickSong,quickUntil=0;
  const resetWindow=()=>{since=undefined};
  const estimate=now=>now-measured<300000?Math.min(fast,slow):0;
  function record(now,current){
    if(!estimate(now))fast=slow=current;
    else{fast+=.75*(current-fast);slow+=.25*(current-slow)}
    measured=now;
  }
  // Some browsers finish the whole transfer in one progress event.
  // Require two distinct songs and charge at least a second for each.
  function complete(now,start,id,kbits){
    const elapsed=now-start;
    if(measured>=start||elapsed<100||elapsed>2000||kbits<1024)return;
    if(now<quickUntil&&id!==quickSong)record(now,kbits*1000/Math.max(1000,elapsed));
    quickSong=id;quickUntil=now+90000;
  }
  function sample(now,end,rate){
    if(!end||!rate)return resetWindow();
    const elapsed=now-since;
    if(since!==undefined&&elapsed<=8000&&end>=edge){
      if(elapsed<1000)return;
      const kbits=(end-edge)*rate;
      if(kbits<128&&elapsed<4000)return;
      if(kbits>=128){
        quickUntil=0;
        record(now,kbits*1000/elapsed);
      }
    }
    since=now;edge=end;
  }
  return {sample,complete,estimate,resetWindow};
}
// The same nominal bitrate can identify a different tier on each platform.
export function qualityFromRate(source,rate){
  if(!rate||!Object.hasOwn(sourceNames,source))return;
  const matches=Object.keys(bitrates).filter(id=>{
    const expected=tierBitrate(source,id);
    return compatibleQuality(source,id)===id&&Math.abs(rate-expected)<=expected*.15;
  });
  if(matches.length===1)return matches[0];
}
const versionWord=/\b(?:live|remix|demo|bootleg|acoustic|instrumental|karaoke|cover|rework|mashup)\b|现场|演唱会|混音|伴奏|翻唱|试唱|清唱|纯音乐版|加速版|降速版/i;
const editWord=/\b(?:dj|spee?d[\s‐‑–—-]*up|slowed|nightcore)\b|慢速版/i;
const editSuffix=/[\s‐‑–—·:|\p{Script=Han}-](?:dj(?:\s*(?:mix|edit|舞曲))?|spee?d[\s‐‑–—-]*up|slowed(?:\s*down)?(?:\s*(?:(?:[+&/]|and)\s*)?reverb)?|nightcore)(?:\s*(?:ver\.?|version|版))?$|慢速版$/iu;
function alternateVersion(raw){
  const title=String(raw||'').normalize('NFKC').replace(/[\u200b-\u200d\ufeff]/g,'').trim();
  if(!versionWord.test(title)&&!editWord.test(title))return false;
  // "Live Forever" and "Cover Me" can be original titles. Look for version
  // annotations, suffixes and conventional descriptions of concert recordings.
  // A bare title such as “DJ” or an opening “DJ …” is not an edit label.
  if(editSuffix.test(title))return true;
  for(const match of title.matchAll(/[(【\[]([^)\]】]+)[)\]】]/g)){
    const label=match[1].trim();
    if(versionWord.test(label)||editSuffix.test(' '+label)||/^dj\b.+(?:mix|edit|版)$/i.test(label))return true;
  }
  const suffix=title.split(/\s*[-‐‑–—|·:]\s*/).slice(1);
  return suffix.some(part=>versionWord.test(part))||
    /(?:^|\s|[\p{Script=Han}])(?:live|remix|demo|bootleg|acoustic|instrumental|karaoke|cover|rework|mashup)(?:\s+(?:ver\.?|version))?$|\blive版|(?:现场|演唱会|混音|伴奏|翻唱|试唱|清唱|纯音乐|加速|降速)版$|(?:现场|混音|伴奏|翻唱)$|(?:演唱会|现场)\s*(?:live|20\d\d)?$/iu.test(title);
}
export function allowedTrack(track,{clean=true,short=true}={}){
  return !(clean&&alternateVersion(track.title)||
    short&&track.source!=='local'&&track.source!=='studio'&&
      (track.preview||previewSource(track.source)||track.duration>0&&track.duration<60));
}
