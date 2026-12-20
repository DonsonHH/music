import {mkdirSync,readFileSync,renameSync,unlinkSync,writeFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {join} from 'node:path';
import {selections} from './selections.mjs';

const fail=(status,message)=>{throw Object.assign(Error(message),{status})};
const suffix=()=>randomBytes(12).toString('hex');
const isId=id=>typeof id==='string'&&/^[\w-]{1,100}$/.test(id);
const ids=items=>Array.isArray(items)&&items.every(isId);
const isRecord=t=>isId(t?.id)&&typeof t.source==='string'&&!!t.source;
const isHistory=items=>Array.isArray(items)&&items.every(isRecord);
function isLibrary(value){
  return value?.tracks&&typeof value.tracks==='object'&&!Array.isArray(value.tracks)&&
    Object.entries(value.tracks).every(([id,t])=>isRecord(t)&&id===t.id&&
      (t.public===undefined||typeof t.public==='boolean'))&&
    ids(value.likes)&&Array.isArray(value.lists)&&
    value.lists.every(l=>isId(l?.id)&&typeof l.name==='string'&&ids(l.ids));
}
function read(file,def,valid,{archiveDamaged=false}={}){
  try{
    const value=JSON.parse(readFileSync(file,'utf8'));
    if(!valid(value))throw new SyntaxError();
    return value;
  }catch(error){
    if(error.code==='ENOENT')return def;
    // Only the history can be rebuilt safely. Never reset a damaged library:
    // it may contain an owner's decision to unpublish an original selection.
    if(error instanceof SyntaxError&&archiveDamaged){
      try{
        renameSync(file,file+'.corrupt-'+suffix());
        return def;
      }catch{}
    }
    throw Object.assign(Error('曲库暂时无法读取，请联系站主核对备份'),{status:503,code:'LIBRARY_UNREADABLE'});
  }
}
function persist(file,value){
  const data=JSON.stringify(value);
  if(Buffer.byteLength(data)>8*1024*1024)fail(422,'曲库已满，请先整理部分歌单');
  const tmp=file+'.'+suffix()+'.tmp';
  try{
    writeFileSync(tmp,data,{mode:0o600,flag:'wx',flush:true});
    renameSync(tmp,file);
  }catch(error){
    if(error.code!=='EEXIST')try{unlinkSync(tmp)}catch{}
    fail(503,'曲库暂时无法保存，请稍后再试');
  }
}
function title(value){
  if(typeof value!=='string'||!value.trim())fail(400,'请填写歌单名');
  return [...value.trim()].slice(0,48).join('');
}

// One instance per identity. Public reads use the owner's published entries,
// never their temporary search results, personal lists or listening history.
export function openLibrary(folder,admin){
  mkdirSync(join(folder,'files'),{recursive:true,mode:0o700});
  const db=join(folder,'library.json'),journal=join(folder,'recent.json');
  let state=read(db,{tracks:{},likes:[],lists:[]},isLibrary);
  let recent=read(journal,[],isHistory,{archiveDamaged:true});
  const hits=new Map();
  let guestView;
  function update(change){
    const next=structuredClone(state);
    change(next);
    if(next.lists.length>300||Object.keys(next.tracks).length>12000||next.lists.some(l=>l.ids.length>3000))
      fail(422,'曲库或歌单已满，请先整理部分曲目');
    persist(db,next);state=next;guestView=undefined;
  }
  const studio=id=>admin&&selections.find(t=>t.id===id);
  const original=t=>({...t,public:state.tracks[t.id]?.public??true});
  function lookup(id,personal=true){
    if(!isId(id))return;
    const base=studio(id);
    const t=base?original(base):Object.hasOwn(state.tracks,id)?state.tracks[id]:null;
    if(!personal)return t?.public?t:null;
    return t||hits.get(id)||recent.find(t=>t.id===id&&t.source!=='local'&&t.source!=='studio');
  }
  const published=()=>[...selections.map(original),...Object.values(state.tracks).filter(t=>t.source!=='studio')].filter(t=>t.public);
  function remember(t){
    hits.delete(t.id);hits.set(t.id,t);
    if(hits.size>4500)hits.delete(hits.keys().next().value);
  }
  function info(t,personal=true){
    const {id,title,artist,album,duration,source}=t;
    return {id,title,artist,album,duration,source,public:admin&&!!t.public,
      cover:source==='studio'?'/art/'+id+'.webp':t.image?'/api/cover/'+id:'/art/radio.webp',
      ...(personal?{saved:Object.hasOwn(state.tracks,id)||source==='studio',preview:!!t.preview}:{})};
  }
  function snapshot(personal){
    if(!personal)return guestView??={tracks:published().map(t=>info(t,false))};
    const saved=Object.values(state.tracks).filter(t=>t.source!=='studio');
    const visible=new Set(saved.map(t=>t.id));
    return {tracks:saved.map(t=>info(t)),likes:state.likes.filter(id=>visible.has(id)),
      lists:state.lists.map(l=>({...l,ids:l.ids.filter(id=>visible.has(id))})),
      recent:recent.map(t=>lookup(t.id)).filter(t=>t&&t.source!=='studio').map(t=>info(t))};
  }
  function listen(id){
    const track=lookup(id);
    if(!track)fail(404,'请重新打开这首歌');
    if(track.source==='studio'||recent[0]?.id===id)return;
    const record=track.source==='local'?{id,source:'local'}:track;
    const next=[record,...recent.filter(t=>t.id!==id)].slice(0,100);
    persist(journal,next);recent=next;
  }
  function clearHistory(){
    persist(journal,[]);recent=[];
  }
  function batch({action,ids,name,list}){
    if(!Array.isArray(ids)||!ids.length||ids.length>3000||!['like','import'].includes(action))fail(400,'请选择 1–3000 首曲目');
    const tracks=[...new Set(ids)].map(id=>lookup(id));
    if(tracks.some(t=>!t||t.source==='studio'))fail(404,'部分曲目已过期，请重新打开歌单');
    let target;
    update(s=>{
      const unique=tracks.map(t=>t.id);
      if(action==='like')s.likes=[...new Set([...unique,...s.likes])];
      else{
        if(list){
          target=s.lists.find(l=>l.id===list);
          if(!target)fail(404,'歌单不存在');
        }else {
          target={id:'p-'+randomBytes(20).toString('base64url'),name:title(name),ids:[]};
          s.lists.push(target);
        }
        target.ids=[...new Set([...target.ids,...unique])];
      }
      for(const t of tracks)s.tracks[t.id]=t;
    });
    return {ok:true,count:tracks.length,list:target?.id};
  }
  function editTrack({id,action,value}){
    const t=lookup(id);
    if(!t)fail(404,'请重新搜索这首歌');
    update(s=>{
      const v={...t};
      if(action==='visibility'&&!admin)fail(403,'仅站主可以管理公开精选');
      if(action==='visibility'&&typeof value==='boolean')v.public=value;
      else if(action==='lyrics'&&v.source==='local'&&typeof value==='string')v.lrc=value.trim().slice(0,120000);
      else if(action==='like'&&typeof value==='boolean'){
        s.likes=s.likes.filter(x=>x!==id);if(value)s.likes.unshift(id);
      }else if(action==='remove'&&v.source!=='studio'){
        delete s.tracks[id];s.likes=s.likes.filter(x=>x!==id);
        for(const list of s.lists)list.ids=list.ids.filter(x=>x!==id);
        return;
      }else if(action!=='save')fail(400,'操作无效');
      s.tracks[id]=v;
    });
    if(action==='remove'){
      hits.delete(id);
      const next=recent.filter(t=>t.id!==id);
      if(next.length!==recent.length){persist(journal,next);recent=next}
    }
    return t;
  }
  function editList({name,id,track,remove}){
    update(s=>{
      if(!id)s.lists.push({name:title(name),id:'p-'+randomBytes(20).toString('base64url'),ids:[]});
      else{
        const list=s.lists.find(l=>l.id===id);
        if(!list)fail(404,'歌单不存在');
        if(remove&&!track)s.lists=s.lists.filter(l=>l.id!==id);
        else if(name&&!track)list.name=title(name);
        else{
          const t=lookup(track);if(!t)fail(404,'曲目不存在');
          list.ids=list.ids.filter(x=>x!==track);
          if(!remove){list.ids.push(track);s.tracks[track]=t}
        }
      }
    });
  }
  return {folder,lookup,published,remember,info,snapshot,listen,clearHistory,editList,editTrack,batch,
    reset(){hits.clear()},saveLocal(t){update(s=>s.tracks[t.id]=t)}};
}
