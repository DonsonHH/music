import {existsSync,readFileSync} from 'node:fs';
import {gzipSync,brotliCompressSync,brotliDecompressSync,constants} from 'node:zlib';
import {createHash} from 'node:crypto';
import {join} from 'node:path';

const hash=data=>createHash('sha256').update(data).digest();
const opening="window.dmOpening=fetch('/api/library',{credentials:'same-origin'}).catch(()=>null)";
const escapeJSON=data=>JSON.stringify(data).replace(/[<>&]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));
function encode(text,packed){
  const raw=Buffer.from(text);
  let br;
  if(packed===undefined)br=brotliCompressSync(raw,{params:{[constants.BROTLI_PARAM_QUALITY]:5}});
  else{
    try{
      br=Buffer.from(packed,'base64');
      if(br.toString('base64')!==packed||!brotliDecompressSync(br,{maxOutputLength:raw.length}).equals(raw))
        throw Error('Mismatched client bytes');
    }catch{throw Error('Invalid compressed client asset')}
  }
  return {raw,gzip:gzipSync(raw,{level:6}),br};
}
function send(req,res,versions,mime,shared=false){
  const type=encoding(req.headers['accept-encoding']);
  res.setHeader('Vary',shared?'Accept-Encoding':'Accept-Encoding, Cookie');
  if(!type){res.writeHead(406,{'Content-Length':'0'});return res.end()}
  const data=versions[type];
  if(shared)res.setHeader('Cache-Control','public, max-age=604800, immutable');
  if(type!=='raw')res.setHeader('Content-Encoding',type);
  res.setHeader('Content-Type',mime+'; charset=utf-8');
  res.setHeader('Content-Length',data.length);
  res.end(req.method==='HEAD'?undefined:data);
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
  const template=read('index.html'),icons=read('icons.js'),app=read('app.js'),lens=read('lens.js'),optics=read('optics.js');
  const moduleHash=hash(optics);
  const material={src:'/v/'+moduleHash.toString('hex')+'/optics.js',integrity:'sha256-'+moduleHash.toString('base64')};
  const css=['style','discover','personal','player','material','motion','shell','controls','organize','surfaces','glass'].map(name=>read(name+'.css')).join('\n');
  // Keep the fixed player and its sheets in the static bundle. Only the fixed
  // source template is read here, well before a library is supplied.
  const from=template.indexOf('<section id="stage"'),to=template.indexOf(entry);
  if(from===-1||to<=from||!template.slice(from,to).includes('<footer id="player"'))throw Error('Missing player template');
  const header=template.match(/<header>([\s\S]*?)<\/header>/)?.[1];
  if(!header?.includes('id="search"'))throw Error('Missing search box');
  const stage=template.slice(from,to),html=(template.slice(0,from)+template.slice(to)).replace(header,'');
  const dependency="import {icon} from './icons.js';";
  if(!app.startsWith(dependency)||!html.includes(sheet)||!html.includes(entry)||!icons.includes('export function icon')||
    !['spring','choices','interface'].every(name=>app.includes('// '+name+' module')))
    throw Error('Check the public page entry points');
  const rules=readFileSync(join(root,'src','music-rules.mjs'),'utf8').replace(/\r\n/g,'\n').replace(/^export /gm,'');
  const webp=Object.fromEntries(Object.entries(urls).filter(([path])=>!path.endsWith('.avif')));
  const bootstrap="document.querySelector('header').innerHTML="+JSON.stringify(header)+";\n"+
    "document.body.insertAdjacentHTML('beforeend',"+JSON.stringify(stage)+");\n"+
    "document.getElementById('pendingClient').remove();\n";
  const script=bootstrap+'const artworkURLs='+JSON.stringify(webp)+';\n'+rules+'\n'+icons.replace('export function icon','function icon')+'\n'+read('delivery.js')+'\n'+app.slice(dependency.length)
    .replace('// spring module',()=>read('spring.js'))
    .replace('// motion module',()=>read('motion.js'))
    .replace('// choices module',()=>read('choices.js'))
    .replace('// recordings module',()=>read('recordings.js'))
    .replace('// settings module',()=>read('settings.js'))
    .replace('// organize module',()=>read('organize.js'))
    .replace('// lyric motion module',()=>read('lyric-motion.js'))
    .replace('// stage module',()=>read('player.js')+'\n'+read('player-menu.js'))
    .replace('// interface module',()=>read('interface.js')+'\nconst glassAsset='+JSON.stringify(material)+';\n'+read('glass.js'))
    .replace('// personal module',()=>read('personal.js'))
    .replace('// cover module',()=>read('covers.js'))
    .replace('// discovery module',()=>read('discover.js'));
  if(!['hydratePreferences','discoveryRender','musicBatch','stageArt'].every(fn=>script.includes('function '+fn+'(')))throw Error('Missing UI module');
  const heroRules='@media '+highDesktop+'{.hero{--hero:var(--full)}}@media '+highPhone+'{.hero{--hero:var(--dense)}}';
  const cssVersioned=css.replace('/* hero density */',heroRules).replace(/url\((\/(?:art|thumb|compact)\/[a-z]+\.webp)\)/g,(_,path)=>'url('+urls[path]+')');
  return {html,script,css:cssVersioned,lens,optics,input:hash([html,script,cssVersioned,lens].join('\0')).toString('base64')};
}

// Only the anonymous, already-public projection is eligible for the guest
// bootstrap. No account, session or private metadata is inserted into HTML.
export function buildPage(root,urls){
  const source=clientSource(root,urls),file=join(root,'src','client.min.json');
  const client=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):source;
  if(client.input!==source.input)throw Error('Stale client bundle, rebuild this release');
  const assets=new Map();
  function asset(name,text,mime,br){
    if(typeof text!=='string'||!text.trim())throw Error('Invalid client bundle');
    const digest=hash(text),url='/v/'+digest.toString('hex')+'/'+name;
    if(!assets.has(url))assets.set(url,{mime,versions:encode(text,br)});
    return {url,integrity:'sha256-'+digest.toString('base64')};
  }
  if(client!==source&&['script','css','lens'].some(key=>typeof client.br?.[key]!=='string'))
    throw Error('Invalid compressed client metadata');
  const app=asset('app.js',client.script,'text/javascript',client.br?.script);
  const style=asset('app.css',client.css,'text/css',client.br?.css);
  const lens=asset('lens.js',client.lens,'text/javascript',client.br?.lens);
  asset('optics.js',source.optics,'text/javascript');
  // Only a verified, explicitly retained public build can supply old URLs.
  // Never serve a newer file for a missing hash or scan arbitrary directories.
  const prior=join(root,'src','client.previous.json');
  if(existsSync(prior)){
    const previous=JSON.parse(readFileSync(prior,'utf8'));
    asset('app.js',previous.script,'text/javascript');
    asset('app.css',previous.css,'text/css');
    asset('lens.js',previous.lens,'text/javascript');
    if(previous.optics)asset('optics.js',previous.optics,'text/javascript');
  }
  const shell=source.html.replaceAll('/mark.svg',urls['/mark.svg']).replace(sheet,'')
    .replace('<div id="shell">','<div id="shell" inert>')
    .replace(entry,'<a id="pendingClient" href="/">重新加载音乐站</a>');
  // A module in <head> runs after parsing. Start it and its CSS in parallel
  // before guest artwork. Only a returning account needs an early API read.
  const head='<link rel="stylesheet" href="'+style.url+'" integrity="'+style.integrity+'">'+
    '<script type="module" src="'+app.url+'" integrity="'+app.integrity+'" fetchpriority="high" '+
    'data-lens-src="'+lens.url+'" data-lens-integrity="'+lens.integrity+'"></script>';
  const policy="; script-src 'self' 'sha256-"+hash(opening).toString('base64')+"'";
  const banners=[
    ['phone','compact/sunsetmobile',phone+' and (resolution < 1.5dppx)'],
    ['small','dense/sunsetmobile',highPhone],
    ['desktop','compact/sunset',wide+' and (width < 1700px) and (resolution < 1.5dppx)'],
    ['wide','dense/sunset',highDesktop]
  ];
  const hero=banners.map(([key,name,media])=>'<link rel="preload" as="image" type="image/avif" data-banner="'+key+
    '" href="'+urls['/'+name+'.avif']+'" fetchpriority="high" media="'+media+'">').join('');
  // The no-fallback probe distinguishes a pending AVIF from an unsupported
  // decoder. The second picture also starts WebP before the module arrives.
  const sources=format=>banners.map(([,name,media])=>
    '<source type="image/'+format+'" media="'+media+'" srcset="'+urls['/'+name+'.'+format]+'">').join('');
  const avif=sources('avif');
  const formats='<picture id="bannerFormat" hidden>'+avif+'<img alt=""></picture>'+
    '<picture class="previewBanner">'+avif+sources('webp')+'<img alt=""></picture>';
  const render=(before,after,tiles='')=>encode(shell.replace('<!-- initial resources -->',()=>before+head+after)
    .replace('</main>',()=>after?'<div id="guestArt">'+formats+(tiles?
      '<div class="heading"><h2>原创单曲</h2></div><div class="cards">'+tiles+'</div>':'')+'</div></main>':'</main>'));
  const privatePage=render('<script>'+opening+'</script>','');
  function covers(tracks){
    return tracks.filter(t=>t.source==='studio'&&Object.hasOwn(urls,'/small/'+t.id+'.avif')).map(({id})=>{
      const set=[['small',128],['regular',168],['dense',336]].map(([size,w])=>urls['/'+size+'/'+id+'.avif']+' '+w+'w').join(',');
      return '<picture class="art" data-tile="'+id+'"><source type="image/avif" srcset="'+set+'" '+
        'sizes="(max-width:440px) 128px,(max-width:560px) 168px,(min-width:761px) and (max-width:1500px) 168px,336px">'+
        '<img alt="" fetchpriority="high" src="'+urls['/regular/'+id+'.webp']+'" srcset="'+urls['/dense/'+id+'.webp']+' 2x"></picture>';
    }).join('');
  }
  let cached;
  function forGuest(library,settings){
    const key=JSON.stringify(settings);
    if(cached?.library===library&&cached.key===key)return cached.page;
    const payload=library.tracks.length<=80?escapeJSON({owner:false,user:null,policy:settings,remaining:0,tracks:library.tracks}):'';
    let page=privatePage;
    if(cached?.payload===payload)page=cached.page;
    else if(payload&&payload.length<=32000){
      const seed='<template id="guest-library">'+payload+'</template>';
      let guest=render('',hero+seed,covers(library.tracks));
      if(guest.gzip.length>3072)guest=render('',hero+seed);
      if(guest.gzip.length<=3072)page=guest;
    }
    cached={library,key,page,payload};
    return page;
  }
  function servePage(req,res,library,settings){
    const page=library?forGuest(library,settings):privatePage;
    res.setHeader('Content-Security-Policy',res.getHeader('Content-Security-Policy')+policy);
    return send(req,res,page,'text/html');
  }
  function serveAsset(req,res){
    const item=assets.get(req.url);
    if(!item||!['GET','HEAD'].includes(req.method))return false;
    send(req,res,item.versions,item.mime,true);
    return true;
  }
  return {servePage,serveAsset};
}
