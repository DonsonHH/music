// A recording is a view over the current profile's results. Keep original
// tracks intact so saves, downloads and playback continue to use real ids.
const fold=value=>String(value||'').normalize('NFKC').toLowerCase().replace(/[\u200b-\u200d\ufeff]/g,'');
const compact=value=>value.replace(/[\s\p{P}\p{S}]+/gu,'');
const separator=/[\/、&×]|(?<![a-z0-9])(?:feat(?:uring)?|ft)(?:\.|\s+)/i;
const unknown=new Set(['','未知','未知歌手','未知艺术家','unknown','unknownartist','variousartists','群星']);
const edition=/(?<![a-z0-9])(?:live|dj|remix|demo|acoustic|instrumental|karaoke|cover|bootleg|rework|mashup|sped[\s-]*up|slowed)(?![a-z0-9])|现场|演唱会|混音|伴奏|纯音乐|翻唱|试唱|清唱|加速版|降速版/g;

function recordingKey(track){
  const artists=[...new Set(fold(track.artist).split(separator).map(compact))].sort();
  const raw=fold(track.title),title=compact(raw);
  if(!title||artists.some(name=>unknown.has(name)))return;
  // Keep venue names and dates. Version markers must survive collapsing
  // punctuation and spaces, e.g. "Alive" must not equal "A (Live)".
  const versions=(raw.match(edition)||[]).map(compact);
  return JSON.stringify([title,artists,versions]);
}

function completeness(t){
  return Number(!!t.image)+Number(!!t.album)+Number(t.duration>0);
}

function selectSources(rows,{preview,priority,bound}){
  const compare=(a,b)=>Number(preview(a))-Number(preview(b))||
    Number(b.source===priority)-Number(a.source===priority)||
    Number(bound?.has(b.source)||false)-Number(bound?.has(a.source)||false)||
    completeness(b)-completeness(a);
  const best=new Map();
  for(const t of rows){
    const previous=best.get(t.source);
    if(!previous||compare(t,previous)<0)best.set(t.source,t);
  }
  return [...best.values()].sort(compare);
}

export function groupRecordings(tracks,options){
  const buckets=new Map();
  for(const t of tracks){
    const key=recordingKey(t)??t;
    if(!buckets.has(key))buckets.set(key,[]);
    buckets.get(key).push(t);
  }
  // Partition from the shortest known length. A middle entry may not bridge
  // a gap of more than four seconds, even if it is the preferred recording.
  const membership=new Map();
  for(const rows of buckets.values()){
    let start=-Infinity,group,ambiguous=false;
    const known=rows.filter(t=>t.duration>0).sort((a,b)=>a.duration-b.duration);
    for(const track of known){
      if(track.duration-start>4){
        if(group)ambiguous=true;
        start=track.duration;group=[];
      }
      membership.set(track,group);
    }
    const missing=group&&!ambiguous?group:[];
    for(const track of rows)if(!membership.has(track))membership.set(track,missing);
  }
  // Recover relevance order before choosing the best variant per platform.
  const ordered=[];
  for(const track of tracks){
    const group=membership.get(track);
    if(!group.length)ordered.push(group);
    group.push(track);
  }
  return ordered.map(rows=>selectSources(rows,options));
}
