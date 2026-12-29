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
const actionSource=['glass-action-button.tsx','glass-button-group.tsx','glass-layer.tsx','glass-dropdown-menu.tsx','glass-search.tsx','glass-slide-to-confirm.tsx','controls/RangeSlider.tsx','controls/Switch.tsx','controls/Checkbox.tsx','controls/shared.ts']
  .map(n=>read(join(vendor,n))).join('\n');
const tailwind=await require('tailwindcss').compile(
  read(join(deps,'tailwindcss','theme.css')).replace('@theme default','@theme inline')+
  // The app sets 15px on :root. Keep the kit's four-pixel spacing scale
  // independent of that typography, including the icon and the droplet.
  '\n@theme inline { --spacing: 4px; --text-sm: 14px; }'+
  '\n@custom-variant dark (&:where([data-theme=dark], [data-theme=dark] *));'+
  '\n:is(.platformCheck,.confirmSlide,dm-widget,dm-actions,dm-find,.collectionFilters) { @tailwind utilities; }');
const tokens=actionSource.replace(/\/\/[^\n]*/g,'').split(/[\s`'"${}]+/);
const utilities=tailwind.build([...tokens,'bg-violet-200','text-violet-950','bg-rose-600','text-white']);
const actionCSS=require('esbuild').transformSync(utilities,{loader:'css',minify:true,target:'es2022'}).code;
if(!actionCSS.includes('.h-10')||!actionCSS.includes('.platformCheck'))throw Error('Missing action button utilities');
// Adapt scheduling only in the web bundle. Check every seam against the
// pinned source. The worker and the registry files keep the original code.
const engine=read(join(vendor,'engine.ts'));
function schedule(source,anchor,replacement){
  if(source.split(anchor).length!==2)throw Error('Review upstream shader scheduling at '+anchor);
  return source.replace(anchor,()=>replacement);
}
// Avoid starting two universal shaders on every page. A later, less common
// shader (e.g. the first connected menu) may still have a cold driver cache.
let webEngine=schedule(engine,'const LAST = [EVERY, EVERY & ~FACED]','const LAST: number[] = []');
const parallel="const beside = gl.getExtension('KHR_parallel_shader_compile')";
webEngine=schedule(webEngine,parallel,parallel+'\n  if (!beside) return null');
// Both the renderer and the cross-fade mixer can request a program before
// the idle warm-up sees it. Each program is linked once. Share a short
// negative result across animation frames and keep a completed result.
const completion='const compiled = (program: WebGLProgram) => !beside || !!gl.getProgramParameter(program, beside.COMPLETION_STATUS_KHR)';
webEngine=schedule(webEngine,completion,`const nextCheck = new WeakMap<WebGLProgram, number>()
  const compiled = (program: WebGLProgram) => {
    const due = nextCheck.get(program)
    if (due === 0) return true
    const now = performance.now()
    if (due && now < due) return false
    const done = !!gl.getProgramParameter(program, beside.COMPLETION_STATUS_KHR)
    nextCheck.set(program, done ? 0 : now + 64)
    return done
  }`);
const mixer='if (!m || m.sure) return !!m';
webEngine=schedule(webEngine,mixer,mixer+'\n    if (!compiled(m.program)) return false');
// Starting the transient neck shader for a menu that disappears at once
// can stall the *next* page on the same GPU process even after this closes.
// Let the first frame-bearing view settle before opting into that family.
const start='const start = (parts: number) => {';
webEngine=schedule(webEngine,start,`const warmUntil = new WeakMap<WebGLProgram, number>()
  const linkBudget = 15000
  let framesWanted = false
  ${start}
    if (!framesWanted && (parts & PARTS.frame)) return undefined`);
webEngine=schedule(webEngine,'gl.linkProgram(started)',`gl.linkProgram(started)
    gl.flush()
    warmUntil.set(started, performance.now() + linkBudget)`);
// Visible menus own their retry timers. An abandoned menu must not keep
// the idle warm-up alive. Bound speculative work for other programs too.
const cold='const cold = [...programs.values()].filter(';
webEngine=schedule(webEngine,cold,`const now = performance.now()
    const cold = [...programs.values()].filter(p =>
      !(p.parts & PARTS.frame) && now < (warmUntil.get(p.started) ?? 0)
    ).filter(`);
// pick returns undefined while a link is in flight and null on actual failure.
// Never ask for LINK_STATUS until the nonblocking completion query succeeds.
const pick='const pick = (need: number): Drawing | null';
webEngine=schedule(webEngine,pick,pick+' | undefined');
webEngine=schedule(webEngine,'      take(p)\n',`      if (!finished(p)) return undefined
      take(p)
`);
const draw='const draw = (v: GlassView, refresh: boolean, repaint: boolean';
webEngine=schedule(webEngine,draw,`const pending = new WeakMap<GlassView, { attempts: number, queued: boolean }>()
  const retryDelay = 80
  const deferPaint = (v: GlassView) => {
    const wait = pending.get(v) ?? { attempts: 0, queued: false }
    if (wait.queued) return
    // Count actual retries, so a background tab can't exhaust the budget.
    if (wait.attempts * retryDelay >= linkBudget) return giveUp(null)
    wait.queued = true
    pending.set(v, wait)
    setTimeout(() => {
      if (pending.get(v) !== wait) return
      if (dead || !views.has(v)) return pending.delete(v)
      wait.queued = false
      wait.attempts++
      v.repaint = v.dirty = true
      wake()
    }, retryDelay)
  }
  `+draw);
const select='const into = pick(needOf(m, count > 0, passes))';
webEngine=schedule(webEngine,select,`const required = needOf(m, count > 0, passes)
    if (!framesWanted && (required & PARTS.frame)) {
      framesWanted = (pending.get(v)?.attempts ?? 0) * retryDelay >= 480
    }
    const into = !framesWanted && (required & PARTS.frame) ? undefined : pick(required)
    if (into === undefined) {
      on.sent.length = 0
      return deferPaint(v)
    }
    if (pending.has(v)) pending.delete(v)`);
const drawn='    v.drawn?.()';
webEngine=schedule(webEngine,drawn,`    if (v.canvas.parentElement?.localName === 'dm-popup' && !v.canvas.hasAttribute('data-painted'))
      v.canvas.setAttribute('data-painted', '')
`+drawn);
webEngine=schedule(webEngine,'    engine = after\n',`    engine = after
    if (after === null) window.dispatchEvent(new Event('dm:glass-unavailable'))
`);
const built=await require('esbuild').build({
  plugins:[{name:'on-demand-programs',setup(build){
    build.onLoad({filter:/[/\\]liquid-glass[/\\]engine\.ts$/},()=>({
      contents:webEngine,loader:'ts',resolveDir:vendor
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
