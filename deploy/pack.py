"""Produce an explicit runtime allowlist. Never include local state, browser fixtures or credentials."""
from pathlib import Path
import argparse,hashlib,tarfile,io,os,datetime,subprocess,json
root=Path(__file__).resolve().parents[1]
out=root/'.cache'/'build'
out.mkdir(parents=True,exist_ok=True)
binary=Path(os.environ.get('MUSIC_DL_BIN',root/'.cache'/'release'/'1.1.11'/'music-dl'))
private_binary=Path(os.environ.get('MUSIC_PRIVATE_DL_BIN',root/'.cache'/'release'/'1.1.12'/'music-dl'))
digest=lambda b:hashlib.sha256(b).hexdigest()
if digest(binary.read_bytes())!='bb1fe96199712350699e0acf4f65a2bb48c22ce1b8901c70b03efd8c1aa3343b':
 raise ValueError('Unexpected go-music-dl Linux ARM64 binary')
if digest(private_binary.read_bytes())!='56f86f4dedbafa95b40da84a604f207c412c67a9d919b6f56cf754064745caa1':
 raise ValueError('Unexpected private go-music-dl Linux ARM64 binary')
art='coast evening morning radio summit tide'.split()
names=['server.mjs','src/upstream.mjs','src/files.mjs','src/media.mjs','src/selections.mjs','src/page.mjs','src/artwork.mjs',
       'src/sources.mjs','src/platforms.mjs','src/vendor/qrcode.cjs','src/vendor/LICENSE.qrcode','public/settings.js',
       'deploy/donson-music-owner.service','deploy/private_bridge.py',
       'public/index.html','public/style.css','public/app.js','public/icons.js','public/mark.svg',
       'deploy/donson-music.service','deploy/donson-music-source.service']
names+=['src/'+name+'.mjs' for name in 'identity sessions library profiles uploads catalog variants downloads control music-rules diagnostics'.split()]
names+=['public/discover.js','public/discover.css','public/covers.js','public/personal.js','public/personal.css','public/player.css','public/player.js','public/player-menu.js',
       'public/material.css','public/motion.css','public/motion.js','public/recordings.js','public/organize.js','public/organize.css','public/lyric-motion.js',
       'public/shell.css','public/controls.css','public/surfaces.css','public/spring.js','public/choices.js','public/interface.js','public/lens.js','public/delivery.js',
       'deploy/members.py','deploy/control.py','deploy/donson-music-members.service']
names+=['starter/audio/'+x+'.mp3' for x in art]
names+=['public/'+kind+'/'+x+'.webp' for kind in ('art','thumb') for x in art+['sunset']]
names+=['public/'+kind+'/'+x+'.webp' for kind in ('compact','dense') for x in art+['sunset','sunsetmobile']]
names+=['public/'+kind+'/'+x+'.avif' for kind in ('small','regular','dense') for x in art]
names+=['public/regular/'+x+'.webp' for x in art]
names+=['public/'+kind+'/'+x+'.avif' for kind in ('compact','dense') for x in ('sunset','sunsetmobile')]
names+=['public/glass.css','public/glass.js','public/optics.js']
files={n:root/n for n in names}
files.update({'bin/music-dl':binary,'bin/LICENSE':binary.parent/'LICENSE'})
files.update({'bin/private/music-dl':private_binary,'bin/private/LICENSE':private_binary.parent/'LICENSE'})
def pack(path,files):
 with tarfile.open(out/path,'w:gz',compresslevel=5) as tf:
  lines=[]
  for name,p in files.items():
   if not p.is_file() or p.is_symlink():raise ValueError(name)
   external=(name in ('bin/music-dl','bin/LICENSE') and p.resolve().parent==binary.resolve().parent or
             name in ('bin/private/music-dl','bin/private/LICENSE') and p.resolve().parent==private_binary.resolve().parent)
   if not (external or p.resolve().is_relative_to(root)):raise ValueError(name)
   b=p.read_bytes()
   if name.endswith(('.mjs','.service','.html','.js','.css','.svg','.py')):b=b.replace(b'\r\n',b'\n')
   lines.append(digest(b)+'  '+name)
   ti=tarfile.TarInfo(name);ti.mode=0o755 if name in ('bin/music-dl','bin/private/music-dl') else 0o644;ti.size=len(b);tf.addfile(ti,io.BytesIO(b))
  manifest=('\n'.join(lines)+'\n').encode()
  ti=tarfile.TarInfo('SHA256SUMS');ti.mode=0o644;ti.size=len(manifest);tf.addfile(ti,io.BytesIO(manifest))
 return digest(manifest)
def retain_client(release):
 # Only accept a compiled release's whitelisted, manifest-verified client.
 # An earlier retained bundle is deliberately never copied recursively.
 release=release.resolve(strict=True)
 source=release/'src/client.min.json'
 manifest=release/'SHA256SUMS'
 for path in (source,manifest):
  if path.resolve()!=path or not path.is_file() or path.stat().st_size>2_097_152:
   raise ValueError('Unexpected previous release path or size')
 data=source.read_bytes()
 entries=[line for line in manifest.read_text('utf8').splitlines() if line.endswith('  src/client.min.json')]
 if entries!=[digest(data)+'  src/client.min.json']:
  raise ValueError('Previous release integrity check failed')
 record=json.loads(data)
 fields=('input','script','css','lens')
 if not isinstance(record,dict) or set(record)-{'br'}!=set(fields) or not all(isinstance(record[k],str) and record[k].strip() for k in fields):
  raise ValueError('Expected a compiled client with an external optical layer')
 previous={k:record[k] for k in fields}
 optics=release/'public/optics.js'
 if optics.exists():
  if optics.resolve()!=optics or not optics.is_file() or optics.stat().st_size>1_048_576:
   raise ValueError('Unexpected previous optics path or size')
  code=optics.read_bytes()
  if [s for s in manifest.read_text('utf8').splitlines() if s.endswith('  public/optics.js')]!=[digest(code)+'  public/optics.js']:
   raise ValueError('Previous optics integrity check failed')
  if '/v/'+digest(code)+'/optics.js' not in record['script']:
   raise ValueError('Previous client and optics differ')
  previous['optics']=code.decode('utf8')
 target=out/'client.previous.json'
 target.write_text(json.dumps(previous,ensure_ascii=False,separators=(',',':')),'utf8')
 return target
if __name__=='__main__':
 parser=argparse.ArgumentParser()
 parser.add_argument('--minify',action='store_true',help='Compile the static client with the pinned development dependency')
 parser.add_argument('--previous-release',type=Path,help='Retain hashed client assets from one verified, extracted release')
 args=parser.parse_args()
 if args.previous_release:
  files['src/client.previous.json']=retain_client(args.previous_release)
 if args.minify:
  bundle=out/'client.min.json'
  bundle.write_bytes(subprocess.check_output(['node','deploy/compile-client.mjs'],cwd=root))
  files['src/client.min.json']=bundle
 tag=datetime.date.today().strftime('%Y%m%d')+'-'+pack('release.tar.gz',files)[:10]
 checks=['test/'+name+'.test.mjs' for name in 'production music isolation catalog identity profiles delivery music-adapter session-pool storage'.split()]
 if set(checks)!={p.relative_to(root).as_posix() for p in (root/'test').glob('*.test.mjs')}:
  raise ValueError('Update the QA allowlist before releasing')
 pack('qa.tar.gz',{name:root/name for name in [*checks,'test/catalog-memory.mjs','test/upstream-abort.mjs','test/slow-playlists.mjs','test/bridges.py']})
 (out/'tag.txt').write_text(tag)
 print(tag,len(files),'files',digest((out/'release.tar.gz').read_bytes()))
