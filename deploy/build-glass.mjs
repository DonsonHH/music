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
const components=['react','react-dom','scheduler','@ui-sdk/core','@ui-sdk/react','tailwindcss'];
for(const name of [...components,'esbuild']){
  if(JSON.parse(read(join(deps,name,'package.json'))).version!==expected[name])throw Error('Unexpected build dependency '+name);
}
const licenses=new Set(['Liquid Glass UI · '+origin.upstream+' @ '+origin.ref,read(join(vendor,'LICENSE')),
  read(join(vendor,'glass-surface.tsx')).split('//   MIT License')[1].split('import {')[0].trim().replace(/^\/\/ ?/gm,'').trim(),
  ...components.map(n=>read(join(deps,n,'LICENSE')))]);
// Scope the registry component's utilities to the action and confirmation. No
// Tailwind preflight or global utility classes can restyle the native player.
const actionSource=['glass-action-button.tsx','glass-slide-to-confirm.tsx','controls/RangeSlider.tsx','controls/Switch.tsx','controls/Checkbox.tsx','controls/shared.ts']
  .map(n=>read(join(vendor,n))).join('\n');
const tailwind=await require('tailwindcss').compile(
  read(join(deps,'tailwindcss','theme.css')).replace('@theme default','@theme inline')+
  // The app sets 15px on :root. Keep the kit's four-pixel spacing scale
  // independent of that typography, including the icon and the droplet.
  '\n@theme inline { --spacing: 4px; --text-sm: 14px; }'+
  '\n@custom-variant dark (&:where([data-theme=dark], [data-theme=dark] *));'+
  '\n:is(.platformCheck,.confirmSlide,dm-widget) { @tailwind utilities; }');
const tokens=actionSource.replace(/\/\/[^\n]*/g,'').split(/[\s`'"${}]+/);
const utilities=tailwind.build([...tokens,'bg-violet-200','text-violet-950','bg-rose-600','text-white']);
const actionCSS=require('esbuild').transformSync(utilities,{loader:'css',minify:true,target:'es2022'}).code;
if(!actionCSS.includes('.h-10')||!actionCSS.includes('.platformCheck'))throw Error('Missing action button utilities');
// Do not rewrite components, shader code or the DOM snapshotter. Omit only
// the two speculative universal preloads from the web bundle. They block
// Chrome's shared ANGLE driver, even when the page has no animated surface.
const engine=read(join(vendor,'engine.ts'));
const preloads='const LAST = [EVERY, EVERY & ~FACED]';
if(engine.split(preloads).length!==2)throw Error('Review upstream precompile schedule');
const built=await require('esbuild').build({
  plugins:[{name:'on-demand-programs',setup(build){
    build.onLoad({filter:/[/\\]liquid-glass[/\\]engine\.ts$/},()=>({
      contents:engine.replace(preloads,'const LAST: number[] = []'),loader:'ts',resolveDir:vendor
    }));
  }}],
  absWorkingDir:root,entryPoints:['deploy/optics.jsx'],jsx:'automatic',nodePaths:[deps],bundle:true,platform:'browser',
  define:{'process.env.NODE_ENV':'"production"',MUSIC_ACTION_CSS:JSON.stringify(actionCSS)},
  format:'iife',charset:'utf8',target:['es2022'],minify:true,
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
