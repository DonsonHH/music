// Build-time check. Uses only the public assets and the declared development compiler.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp,rm,cp,writeFile,readFile,appendFile,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {buildPage} from '../src/page.mjs';
import {artwork} from '../src/artwork.mjs';
import {gunzipSync,brotliDecompressSync} from 'node:zlib';
const root=await mkdtemp(join(tmpdir(),'donson-client-'));
const compile=()=>execFileSync(process.execPath,['deploy/compile-client.mjs'],{maxBuffer:1024*1024});
try{
  await cp('public',join(root,'public'),{recursive:true});await mkdir(join(root,'src'));
  await writeFile(join(root,'src/music-rules.mjs'),await readFile('src/music-rules.mjs'));
  const urls=artwork(root).urls;
  function render(){
    const {servePage,serveAsset}=buildPage(root,urls);
    const headers={},response={getHeader:()=>"default-src 'self'",
      setHeader(name,value){headers[name]=value},
      end(buf){response.text=gunzipSync(buf).toString('utf8');response.bytes=buf.length}};
    const req={method:'GET',headers:{'accept-encoding':'gzip'}};
    servePage(req,response,{tracks:[]},{registrationOpen:false});
    const {text:html,bytes:shell}=response;
    assert(shell<=3072);
    assert(headers['Content-Security-Policy'].includes("script-src 'self'"));
    assert(html.includes('id="guest-library"')&&!html.includes('id="stage"'),'hidden player UI should travel with the cached client');
    assert(!html.includes('src="/app.js"'));
    const paths=[...html.matchAll(/(?:src|href)="(\/v\/[0-9a-f]{64}\/(?:app\.css|app\.js|lens\.js))" (?:data-lens-)?integrity="([^"]+)"/g)];
    assert.equal(paths.length,3);
    let total=shell;
    const sizes={};
    for(const [,url,integrity] of paths){
      assert(serveAsset({...req,url},response));
      const name=url.split('/').at(-1);
      const digest=createHash('sha256').update(response.text).digest();
      assert.equal(integrity,'sha256-'+digest.toString('base64'));
      assert.equal(url,'/v/'+digest.toString('hex')+'/'+name);
      assert(response.bytes>0);
      sizes[name]=response.bytes;
      if(name!=='lens.js')total+=response.bytes;
      if(name==='app.js'){
        assert(response.text.includes('合并同曲多源')&&response.text.includes('封面边缘进度')&&response.text.includes('data-source-mode'));
        assert(response.text.includes('沉浸播放')&&response.text.includes('收起播放器'));
      }
    }
    return {shell,total,sizes};
  }
  const original=render(),client=compile();
  assert(client.equals(compile()),'a fixed release compiles identically');
  await writeFile(join(root,'src/client.min.json'),client);
  const packed=render();
  assert(packed.total<original.total*.93,'release must actually reduce transfer');
  const compiled=JSON.parse(client);
  for(const key of ['script','css','lens']){
    const bytes=Buffer.from(compiled.br[key],'base64');
    assert.equal(brotliDecompressSync(bytes).toString(),compiled[key]);
    const mismatch=structuredClone(compiled);
    mismatch.br[key]=compiled.br[key==='script'?'css':'script'];
    await writeFile(join(root,'src/client.min.json'),JSON.stringify(mismatch));
    assert.throws(render,/Invalid compressed/,'corrupt compressed bytes must never get an immutable response');
  }
  await writeFile(join(root,'src/client.min.json'),client);
  for(const name of ['recordings.js','lens.js','shell.css','controls.css','spring.js','choices.js','interface.js','delivery.js','organize.js','organize.css','lyric-motion.js','surfaces.css','glass.css','glass.js','optics.js']){
    const file=join(root,'public',name),source=await readFile(file);
    await appendFile(file,'\n/* stale bundle */\n');
    assert.throws(render,/stale/i,'never serve stale UI under a new application version');
    await writeFile(file,source);
  }
  // A page opened before an upgrade can request its optical layer later.
  const previous=JSON.parse(client);
  delete previous.br;
  for(const key of ['script','css','lens'])previous[key]+='\n/* earlier release */';
  await writeFile(join(root,'src/client.previous.json'),JSON.stringify(previous));
  const {serveAsset}=buildPage(root,urls);
  for(const [key,name] of [['script','app.js'],['css','app.css'],['lens','lens.js']]){
    const digest=createHash('sha256').update(previous[key]).digest('hex');
    const url='/v/'+digest+'/'+name;
    let body;
    assert(serveAsset({url,method:'GET',headers:{}},{setHeader(){},end(data){body=data}}));
    assert.equal(body.toString('utf8'),previous[key]);
  }
  assert.deepEqual(render(),packed,'retaining the last release must not change the current page');
  console.log('Deterministic client, prior release, SRI and CSP verified',{original,packed,saved:original.total-packed.total});
}finally{await rm(root,{recursive:true,force:true})}
