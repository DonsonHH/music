import {createCatalog} from '../src/catalog.mjs';
import {decodeCards,MusicDL} from '../src/upstream.mjs';
import {strict as assert} from 'node:assert';
import {memoryUsage} from 'node:process';
if(!global.gc)throw Error('Run with node --expose-gc test/catalog-memory.mjs');
const retained=[];
function measure(){global.gc();global.gc();return Math.round(memoryUsage().heapUsed/1048576*10)/10}
const html=(i,type='song')=>' '.repeat(1024000)+(type==='song'?
 '<li class="song-card" data-source="qq" data-id="long1234567890111'+i+'" data-artist="Long sample artist '+i+'" data-name="An ordinary title '+i+'" data-duration="123"></li>':
 '<button data-source="qq" data-name="Long sample collection '+i+'" data-content-type="album" data-creator="Artist sample '+i+'" data-external-id="long1234567890111'+i+'"></button>');
const cat=createCatalog({getClient:()=>({request:async(path,p)=>new Response(html(p.get('q'),'album'))}),remember:t=>retained.push(t),info:t=>t});
for(let i=0;i<3;i++)decodeCards(html(i));
const before=measure();
for(let i=0;i<24;i++)retained.push(...decodeCards(html(i)));
const songs=measure();
for(let i=0;i<20;i++)await cat.explore(new URLSearchParams({op:'search',type:'album',source:'qq',q:'Set'+i}));
const albums=measure();
const soda=new MusicDL('http://localhost/music','',{socket:'fixture',transport:async(_,url)=>{
  const id=url.searchParams.get('q');
  return new Response(' '.repeat(1024000)+'<li class="song-card" data-source="soda" data-id="'+id+'" data-name="River" '+
    'data-cover="https://p3.byteimg.com/art/'+id+'.jpg?x-signature=fixtureOnly"></li>');
}});
for(let i=0;i<20;i++)await soda.search('song'+i,new AbortController().signal,['soda']);
const covers=measure();
console.log({before,songs,albums,covers,records:retained.length});
assert.equal(retained.length,24);
assert(albums-before<10,'large document retained by metadata');
assert(covers-albums<10,'large document retained by cover signature');
