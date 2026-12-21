// This tool runs only on the release builder. The server uses Node built-ins.
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {artwork} from '../src/artwork.mjs';
import {clientSource} from '../src/page.mjs';

const require=createRequire(import.meta.url);
const compiler=require(process.env.ESBUILD_PACKAGE||'esbuild');
if(compiler.version!==require('../package.json').devDependencies.esbuild)throw Error('Unexpected client compiler version');
const root=fileURLToPath(new URL('../',import.meta.url));
const {script,css,input}=clientSource(root,artwork(root).urls);
const options={minify:true,charset:'utf8',legalComments:'none'};
const js=compiler.transformSync(script,{...options,format:'esm',target:'es2022'});
const style=compiler.transformSync(css,{...options,loader:'css',target:['safari16','chrome115','firefox115']});
if(js.warnings.length||style.warnings.length)throw Error('Review compiler warnings before publishing');
process.stdout.write(JSON.stringify({input,script:js.code,css:style.code}));
