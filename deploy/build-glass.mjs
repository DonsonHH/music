// Offline release tool. Neither the site nor the desktop launcher runs npm.
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {brotliCompressSync,gzipSync} from 'node:zlib';
const root=fileURLToPath(new URL('../',import.meta.url));
const deps=resolve(process.env.GLASS_NODE_MODULES||join(root,'node_modules'));
const require=createRequire(join(deps,'build.cjs'));
const read=path=>readFileSync(path,'utf8').replace(/\r\n/g,'\n');
const expected=JSON.parse(read(join(root,'package.json'))).devDependencies;
const vendor=join(root,'vendor','liquid-glass');
const origin=JSON.parse(read(join(vendor,'source.json')));
for(const [file,sha] of Object.entries(origin.files)){
  if(createHash('sha256').update(read(join(vendor,file))).digest('hex')!==sha)
    throw Error('Review the pinned Liquid Glass source before replacing '+file);
}
for(const name of ['react','react-dom','scheduler','esbuild']){
  if(require(name+'/package.json').version!==expected[name])throw Error('Unexpected build dependency '+name);
}
const licenses=new Set(['Liquid Glass UI · '+origin.upstream+' @ '+origin.ref,read(join(vendor,'LICENSE')),
  read(join(vendor,'glass-surface.tsx')).split('//   MIT License')[1].split('import {')[0].trim().replace(/^\/\/ ?/gm,'').trim(),
  ...['react','react-dom','scheduler'].map(n=>read(join(deps,n,'LICENSE')))]);
// These native hosts use only the face and light programs. Unused universal
// programs can occupy a shared ANGLE driver for seconds, even in a Worker.
// Disable only that speculative schedule. All requested programs, optical
// equations and the vendored sources retain their upstream definitions.
const engine=read(join(vendor,'engine.ts'));
const last='const LAST = [EVERY, EVERY & ~FACED]';
if(engine.split(last).length!==2)throw Error('Review the glass precompile schedule');
// Inline SVG copies use data URLs upstream. Skip them in the decorative
// snapshot, alongside personal content. The live DOM stays unobscured and
// the existing media/image/script policies remain in force.
const snapshot=read(join(vendor,'dom-snapshot.ts'));
const guard='if (skip?.(element)) return';
if(snapshot.split(guard).length!==2)throw Error('Review the glass snapshot boundary');
const built=await require('esbuild').build({
  plugins:[{name:'only-requested-glass',setup(build){
    build.onLoad({filter:/[/\\]liquid-glass[/\\]engine\.ts$/},()=>({
      contents:engine.replace(last,'const LAST: number[] = []'),loader:'ts',resolveDir:vendor
    }));
    build.onLoad({filter:/[/\\]liquid-glass[/\\]dom-snapshot\.ts$/},()=>({
      contents:snapshot.replace(guard,"if (skip?.(element) || element.matches('svg,dialog,form,input,textarea,video,audio,iframe,#rows,#events,#verses,#qrFrame,.profile,[data-glass-skip]')) return"),
      loader:'ts',resolveDir:vendor
    }));
  }}],
  absWorkingDir:root,entryPoints:['deploy/optics.jsx'],jsx:'automatic',nodePaths:[deps],bundle:true,platform:'browser',
  define:{'process.env.NODE_ENV':'"production"'},format:'iife',charset:'utf8',target:['es2022'],minify:true,
  legalComments:'inline',banner:{js:'/*!\n'+[...licenses].join('\n')+'\n*/'},write:false
});
if(built.warnings.length)throw Error('Review compiler warnings');
// esbuild removes all unused DOM machinery from the preflight entry. The
// official engine, shader constants and spring parameters remain unedited.
const warm=require('esbuild').buildSync({
  stdin:{contents:engine+'\n'+read(join(root,'deploy','warm-glass.js')),loader:'ts'},
  format:'iife',minify:true,platform:'browser',treeShaking:true,write:false,legalComments:'none',target:'es2022'
});
if(warm.warnings.length)throw Error('Review shader preflight warnings');
const result='if(typeof document==="undefined"){'+warm.outputFiles[0].text+'}else{'+built.outputFiles[0].text+'}\n';
const dest=join(root,'public','optics.js');
if(/<\/script/i.test(result)||!result.includes('webgl2'))throw Error('Not an embeddable optical layer');
if(process.argv.includes('--check')){
  if(read(dest)!==result)throw Error('Rebuild the optical layer before shipping');
}else writeFileSync(dest,result);
console.log('Liquid Glass',origin.ref,'bytes',Buffer.byteLength(result),'gzip',gzipSync(result).length,'br',brotliCompressSync(result).length);
