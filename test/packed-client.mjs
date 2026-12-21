// Build-time check. Uses only the public assets and the declared development compiler.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp,rm,cp,writeFile,readFile,appendFile,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {buildPage} from '../src/page.mjs';
import {artwork} from '../src/artwork.mjs';
import {gunzipSync} from 'node:zlib';
const root=await mkdtemp(join(tmpdir(),'donson-client-'));
const compile=()=>execFileSync(process.execPath,['deploy/compile-client.mjs'],{maxBuffer:1024*1024});
try{
  await cp('public',join(root,'public'),{recursive:true});await mkdir(join(root,'src'));
  await writeFile(join(root,'src/music-rules.mjs'),await readFile('src/music-rules.mjs'));
  const urls=artwork(root).urls;
  function render(){
    const serve=buildPage(root,urls);let html,csp,size;
    serve({method:'GET',headers:{'accept-encoding':'gzip'}},{
      getHeader:()=>"default-src 'self'",
      setHeader(name,value){if(name==='Content-Security-Policy')csp=value},
      end(buf){size=buf.length;html=gunzipSync(buf).toString('utf8')}
    },{tracks:[]},{registrationOpen:false});
    const script=html.match(/<script type="module">([\s\S]+?)<\/script>/)[1];
    const digest=createHash('sha256').update(script).digest('base64');
    assert(csp.includes("'sha256-"+digest+"'"));
    assert(html.includes('id="guest-library"')&&html.includes('data-do="collapse"'));
    assert(html.includes('合并同曲多源')&&html.includes('封面边缘进度')&&html.includes('data-source-mode'));
    assert(!html.includes('src="/app.js"'));return size;
  }
  const original=render(),client=compile();
  assert(client.equals(compile()),'a fixed release compiles identically');
  await writeFile(join(root,'src/client.min.json'),client);
  const packed=render();assert(packed<original*.93,'release must actually reduce transfer');
  await appendFile(join(root,'public/recordings.js'),'\n// stale bundle\n');
  assert.throws(render,/stale/i,'never serve stale UI under a new application version');
  console.log('Deterministic client and CSP verified',{original,packed,saved:original-packed});
}finally{await rm(root,{recursive:true,force:true})}
