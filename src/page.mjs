import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {join} from 'node:path';

// The shell contains no catalog, session, remote data or private assets.
// Compute the exact CSP digest and compressed representation once at startup.
export function buildPage(root){
  const read=name=>readFileSync(join(root,'public',name),'utf8').replace(/\r\n/g,'\n');
  const html=read('index.html'),css=read('style.css'),icons=read('icons.js'),app=read('app.js');
  const dependency="import {icon} from './icons.js';";
  const sheet='<link rel="stylesheet" href="/style.css">';
  const entry='<script type="module" src="/app.js"></script>';
  if(!app.startsWith(dependency)||!html.includes(sheet)||!html.includes(entry)||!icons.includes('export function icon'))
    throw Error('Check the public page entry points');
  const script=icons.replace('export function icon','function icon')+'\n'+app.slice(dependency.length)
    .replace('// settings module',()=>read('settings.js'));
  if(!script.includes('function hydratePreferences('))throw Error('Missing settings module');
  if(/<\/script/i.test(script)||/<\/style/i.test(css))throw Error('Invalid inline asset');
  const hash=createHash('sha256').update(script).digest('base64');
  const raw=Buffer.from(html.replace(sheet,()=>'<style>'+css+'</style>').replace(entry,()=>'<script type="module">'+script+'</script>'));
  const gzip=gzipSync(raw,{level:6});
  return function servePage(req,res){
    const compressed=/(?:^|,)\s*gzip\s*(?:,|$)/i.test(req.headers['accept-encoding']||'');
    const data=compressed?gzip:raw;
    res.setHeader('Content-Security-Policy',res.getHeader('Content-Security-Policy')+"; script-src 'sha256-"+hash+"'");
    res.setHeader('Vary','Accept-Encoding');
    if(compressed)res.setHeader('Content-Encoding','gzip');
    res.setHeader('Content-Type','text/html; charset=utf-8');
    res.setHeader('Content-Length',data.length);
    res.end(req.method==='HEAD'?undefined:data);
  };
}
