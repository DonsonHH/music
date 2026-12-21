import {existsSync,readFileSync} from 'node:fs';
import {gzipSync,brotliCompressSync,constants} from 'node:zlib';
import {createHash} from 'node:crypto';
import {join} from 'node:path';

const hash=script=>createHash('sha256').update(script).digest('base64');
const opening="window.dmOpening=fetch('/api/library',{credentials:'same-origin'}).catch(()=>null)";
const escapeJSON=data=>JSON.stringify(data).replace(/[<>&]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));
function encode(html){
  const raw=Buffer.from(html);
  return {raw,gzip:gzipSync(raw,{level:6}),
    br:brotliCompressSync(raw,{params:{[constants.BROTLI_PARAM_QUALITY]:5}})};
}
function encoding(header){
  if(!header)return 'raw';
  const weights=new Map();
  for(const item of header.toLowerCase().split(',')){
    const [name,param]=item.trim().split(/\s*;\s*/);
    const q=param?Number(param.replace(/^q\s*=\s*/,'')):1;
    weights.set(name,q>=0&&q<=1?q:0);
  }
  const any=weights.get('*')??0;
  const options=[['br',weights.get('br')??any],['gzip',weights.get('gzip')??any],
    ['raw',weights.get('identity')??0]];
  const best=options.sort((a,b)=>b[1]-a[1])[0];
  if(best[1]>0)return best[0];
  return weights.get('identity')===0||!weights.has('identity')&&weights.get('*')===0?null:'raw';
}

const sheet='<link rel="stylesheet" href="/style.css">';
const entry='<script type="module" src="/app.js"></script>';
const phone='(max-width:760px)',wide='(width > 760px)',dense='(min-resolution:1.5dppx)';
const highDesktop='(min-width:1700px), '+wide+' and '+dense;
const highPhone=phone+' and '+dense;

export function clientSource(root,urls){
  const read=name=>readFileSync(join(root,'public',name),'utf8').replace(/\r\n/g,'\n');
  const html=read('index.html'),css=['style','discover','personal','player','material','motion'].map(name=>read(name+'.css')).join('\n'),icons=read('icons.js'),app=read('app.js');
  const dependency="import {icon} from './icons.js';";
  if(!app.startsWith(dependency)||!html.includes(sheet)||!html.includes(entry)||!icons.includes('export function icon'))
    throw Error('Check the public page entry points');
  const rules=readFileSync(join(root,'src','music-rules.mjs'),'utf8').replace(/\r\n/g,'\n').replace(/^export /gm,'');
  const script='const artworkURLs='+JSON.stringify(urls)+';\n'+rules+'\n'+icons.replace('export function icon','function icon')+'\n'+app.slice(dependency.length)
    .replace('// motion module',()=>read('motion.js'))
    .replace('// recordings module',()=>read('recordings.js'))
    .replace('// settings module',()=>read('settings.js'))
    .replace('// stage module',()=>read('player.js'))
    .replace('// personal module',()=>read('personal.js'))
    .replace('// cover module',()=>read('covers.js'))
    .replace('// discovery module',()=>read('discover.js'));
  if(!['hydratePreferences','discoveryRender','musicBatch','stageArt'].every(fn=>script.includes('function '+fn+'(')))throw Error('Missing UI module');
  if(/<\/script/i.test(script)||/<\/style/i.test(css))throw Error('Invalid inline asset');
  const heroRules='@media '+highDesktop+'{.hero{--hero:var(--full)}}@media '+highPhone+'{.hero{--hero:var(--dense)}}';
  const cssVersioned=css.replace('/* hero density */',heroRules).replace(/url\((\/(?:art|thumb|compact)\/[a-z]+\.webp)\)/g,(_,path)=>'url('+urls[path]+')');
  return {html,script,css:cssVersioned,input:hash(html+'\0'+script+'\0'+cssVersioned)};
}

// Only the anonymous, already-public projection is eligible for the guest
// bootstrap. No account, session or private metadata is inserted into HTML.
export function buildPage(root,urls){
  const source=clientSource(root,urls),file=join(root,'src','client.min.json');
  const client=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):source;
  if(client.input!==source.input)throw Error('Stale client bundle, rebuild this release');
  const {script,css}=client;
  if(!script||!css||/<\/script/i.test(script)||/<\/style/i.test(css))throw Error('Invalid client bundle');
  const shell=source.html.replaceAll('/mark.svg',urls['/mark.svg']).replace(sheet,()=>'<style>'+css+'</style>')
    .replace(entry,()=>'<script type="module">'+script+'</script>');
  const render=initial=>encode(shell.replace('<!-- initial resources -->',()=>initial));
  const privatePage=render('<script>'+opening+'</script>');
  const policy="; script-src 'sha256-"+hash(script)+"' 'sha256-"+hash(opening)+"'";
  const hero=[
    ['compact/sunsetmobile',phone+' and (resolution < 1.5dppx)'],
    ['dense/sunsetmobile',highPhone],
    ['compact/sunset',wide+' and (width < 1700px) and (resolution < 1.5dppx)'],
    ['dense/sunset',highDesktop]
  ].map(([name,media])=>`<link rel="preload" href="${urls['/'+name+'.webp']}" as="image" fetchpriority="high" media="${media}">`).join('');
  let cached;
  function forGuest(library,settings){
    const key=JSON.stringify(settings);
    if(cached?.library===library&&cached.key===key)return cached.page;
    const payload=library.tracks.length<=80?escapeJSON({owner:false,user:null,policy:settings,remaining:0,tracks:library.tracks}):'';
    if(!payload||payload.length>32000)return privatePage;
    const page=cached?.payload===payload?cached.page:render(hero+'<template id="guest-library">'+payload+'</template>');
    cached={library,key,page,payload};
    return page;
  }
  return function servePage(req,res,library,settings){
    const type=encoding(req.headers['accept-encoding']);
    res.setHeader('Vary','Accept-Encoding, Cookie');
    if(!type){res.writeHead(406,{'Content-Length':'0'});return res.end()}
    const page=library?forGuest(library,settings):privatePage;
    const data=page[type];
    res.setHeader('Content-Security-Policy',res.getHeader('Content-Security-Policy')+policy);
    if(type!=='raw')res.setHeader('Content-Encoding',type);
    res.setHeader('Content-Type','text/html; charset=utf-8');
    res.setHeader('Content-Length',data.length);
    res.end(req.method==='HEAD'?undefined:data);
  };
}
