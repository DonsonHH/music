// This tool runs only on the release builder. The server uses Node built-ins.
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {brotliCompressSync,constants} from 'node:zlib';
import {artwork} from '../src/artwork.mjs';
import {clientSource} from '../src/page.mjs';

const require=createRequire(import.meta.url);
const compiler=require(process.env.ESBUILD_PACKAGE||'esbuild');
if(compiler.version!==require('../package.json').devDependencies.esbuild)throw Error('Unexpected client compiler version');
const root=fileURLToPath(new URL('../',import.meta.url));
const {script,css,lens,input}=clientSource(root,artwork(root).urls);
const options={minify:true,charset:'utf8',legalComments:'none'};
const js=compiler.transformSync(script,{...options,format:'esm',target:'es2022'});
const optical=compiler.transformSync(lens,{...options,format:'iife',target:'es2022'});
const style=compiler.transformSync(css,{...options,loader:'css',target:['safari16','chrome115','firefox115']});
if(js.warnings.length||style.warnings.length||optical.warnings.length)throw Error('Review compiler warnings before publishing');
// High-effort compression happens once on the builder, never on the website.
const files={script:js.code,css:style.code,lens:optical.code};
const br={};
for(const [name,code] of Object.entries(files)){
  br[name]=brotliCompressSync(code,{params:{[constants.BROTLI_PARAM_QUALITY]:11}}).toString('base64');
}
process.stdout.write(JSON.stringify({input,...files,br}));
