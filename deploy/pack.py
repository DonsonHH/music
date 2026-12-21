"""Produce an explicit runtime allowlist. Never include local state, browser fixtures or credentials."""
from pathlib import Path
import argparse,hashlib,tarfile,io,os,datetime,subprocess
root=Path(__file__).resolve().parents[1]
out=root/'.cache'/'build'
out.mkdir(parents=True,exist_ok=True)
binary=Path(os.environ.get('MUSIC_DL_BIN',root/'.cache'/'release'/'1.1.11'/'music-dl'))
digest=lambda b:hashlib.sha256(b).hexdigest()
if digest(binary.read_bytes())!='bb1fe96199712350699e0acf4f65a2bb48c22ce1b8901c70b03efd8c1aa3343b':
 raise ValueError('Unexpected go-music-dl Linux ARM64 binary')
art='coast evening morning radio summit tide'.split()
names=['server.mjs','src/upstream.mjs','src/files.mjs','src/media.mjs','src/selections.mjs','src/page.mjs','src/artwork.mjs',
       'src/sources.mjs','src/platforms.mjs','src/vendor/qrcode.cjs','src/vendor/LICENSE.qrcode','public/settings.js',
       'deploy/donson-music-owner.service','deploy/private_bridge.py',
       'public/index.html','public/style.css','public/app.js','public/icons.js','public/mark.svg',
       'deploy/donson-music.service','deploy/donson-music-source.service']
names+=['src/'+name+'.mjs' for name in 'identity sessions library profiles uploads catalog variants downloads control music-rules'.split()]
names+=['public/discover.js','public/discover.css','public/covers.js','public/personal.js','public/personal.css','public/player.css','public/player.js',
       'public/material.css','public/motion.css','public/motion.js','public/recordings.js',
       'deploy/members.py','deploy/control.py','deploy/donson-music-members.service']
names+=['starter/audio/'+x+'.mp3' for x in art]
names+=['public/'+kind+'/'+x+'.webp' for kind in ('art','thumb') for x in art+['sunset']]
names+=['public/'+kind+'/'+x+'.webp' for kind in ('compact','dense') for x in art+['sunset','sunsetmobile']]
files={n:root/n for n in names}
files.update({'bin/music-dl':binary,'bin/LICENSE':binary.parent/'LICENSE'})
def pack(path,files):
 with tarfile.open(out/path,'w:gz',compresslevel=5) as tf:
  lines=[]
  for name,p in files.items():
   if not p.is_file() or p.is_symlink():raise ValueError(name)
   external=name in ('bin/music-dl','bin/LICENSE') and p.resolve().parent==binary.resolve().parent
   if not (external or p.resolve().is_relative_to(root)):raise ValueError(name)
   b=p.read_bytes()
   if name.endswith(('.mjs','.service','.html','.js','.css','.svg','.py')):b=b.replace(b'\r\n',b'\n')
   lines.append(digest(b)+'  '+name)
   ti=tarfile.TarInfo(name);ti.mode=0o755 if name=='bin/music-dl' else 0o644;ti.size=len(b);tf.addfile(ti,io.BytesIO(b))
  manifest=('\n'.join(lines)+'\n').encode()
  ti=tarfile.TarInfo('SHA256SUMS');ti.mode=0o644;ti.size=len(manifest);tf.addfile(ti,io.BytesIO(manifest))
 return digest(manifest)
if __name__=='__main__':
 parser=argparse.ArgumentParser()
 parser.add_argument('--minify',action='store_true',help='Compile the static client with the pinned development dependency')
 if parser.parse_args().minify:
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
