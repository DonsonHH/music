// A recording is a view over the current profile's results. Keep original
// tracks intact so saves, downloads and playback continue to use real ids.
const fold=value=>String(value||'').normalize('NFKC').toLowerCase().replace(/[\u200b-\u200d\ufeff]/g,'');
const compact=value=>value.replace(/[\s\p{P}\p{S}]+/gu,'');
// NFKC folds the full-width comma. Keep names such as “Tyler, The Creator”
// intact, including in mixed credits where another artist follows.
const separator=/[\/、&×]|,(?!\s*the\s)|(?<![a-z0-9])(?:feat(?:uring)?|ft)(?:\.|\s+)/i;
const unknown=new Set(['','未知','未知歌手','未知艺术家','佚名','unknown','unknownartist','unknownsinger','variousartists','群星']);
const tolerance=4;
const edition=/(?<![a-z0-9])(?:live|dj|remix|demo|acoustic|instrumental|karaoke|cover|bootleg|rework|mashup|spee?d[\s‐‑–—-]*up|slowed|nightcore)(?![a-z0-9])|现场|演唱会|混音|伴奏|纯音乐|翻唱|试唱|清唱|加速版|降速版|慢速版/g;

// Automatic playback keeps title punctuation and meaningful symbols. Accept a
// different ordering of the same credits without matching an unknown artist.
export function sameCredits(a,b){
  const credits=t=>[...new Set(fold(t.artist).split(separator).map(name=>name.trim().replace(/\s+/g,' ')))].sort();
  const first=credits(a),second=credits(b);
  if(first.length!==second.length||first.some((name,i)=>!name||unknown.has(compact(name))||name!==second[i]))return false;
  const title=t=>fold(t.title).trim().replace(/\s+/g,' ');
  return !!title(a)&&title(a)===title(b);
}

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

export function matchQuery(track){
  if(typeof track.title!=='string'||typeof track.artist!=='string'||!recordingKey(track))return '';
  const title=track.title.trim(),artist=track.artist.normalize('NFKC').split(separator).join(' ').replace(/\s+/g,' ').trim();
  // Never allow stored metadata to enter the resolver's link importer.
  if(/https?:|spotify:|www\.|:\/\/|[\\\x00-\x1f]/i.test(title+' '+artist))return '';
  // Preserve both fields within the same 120-character limit as a typed query.
  const head=title.slice(0,Math.max(80,119-artist.length));
  return head+' '+artist.slice(0,119-head.length);
}

function durationProfile(rows){
  const known=rows.filter(t=>t.duration>0).sort((a,b)=>a.duration-b.duration);
  const ambiguous=known.length>1&&known.at(-1).duration-known[0].duration>tolerance;
  return {known,ambiguous};
}

export function matchingRecordings(seed,tracks,options){
  const key=recordingKey(seed);
  if(!key)return [];
  const same=tracks.filter(t=>t.id!==seed.id&&t.source!==seed.source&&recordingKey(t)===key);
  // Check the entire recording before filtering by the seed's duration. A
  // distant edit still makes an unknown-length candidate unsafe to assign.
  const {ambiguous}=durationProfile([seed,...same]);
  const distance=t=>t.duration&&seed.duration?Math.abs(t.duration-seed.duration):0;
  const rows=same.filter(t=>distance(t)<=tolerance&&(!ambiguous||(t.duration>0)===(seed.duration>0)));
  rows.sort((a,b)=>distance(a)-distance(b));
  let min=seed.duration||Infinity,max=seed.duration||0;
  return selectSources(rows,options).filter(t=>{
    if(!t.duration)return true;
    if(t.duration-min>tolerance||max-t.duration>tolerance)return false;
    min=Math.min(min,t.duration);max=Math.max(max,t.duration);
    return true;
  });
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
    let start=-Infinity,group;
    const {known,ambiguous}=durationProfile(rows);
    for(const track of known){
      if(track.duration-start>tolerance){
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
