import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';

// This list is intentionally closed. Neither uploads nor any provider response
// is a deployable asset, regardless of extension or a query-string version.
const covers=['coast','morning','radio','tide','summit','evening','sunset'];
export function artwork(root){
  const urls={},entries=new Map();
  const names=['mark.svg','compact/sunsetmobile.webp','dense/sunsetmobile.webp'];
  for(const name of covers)for(const kind of ['art','thumb','compact','dense'])names.push(kind+'/'+name+'.webp');
  for(const name of covers)if(name!=='sunset'){
    names.push('regular/'+name+'.webp');
    for(const kind of ['small','regular','dense'])names.push(kind+'/'+name+'.avif');
  }
  for(const kind of ['compact','dense'])names.push(kind+'/sunset.avif',kind+'/sunsetmobile.avif');
  for(const name of names){
    const data=readFileSync(join(root,'public',name));
    const key=createHash('sha256').update(data).digest('hex').slice(0,20);
    const url='/v/'+key+'/'+name;
    urls['/'+name]=url;
    entries.set(url,{data,type:name==='mark.svg'?'image/svg+xml':name.endsWith('.avif')?'image/avif':'image/webp'});
  }
  function serve(req,res){
    const asset=entries.get(req.url);
    if(!asset||!['GET','HEAD'].includes(req.method))return false;
    res.setHeader('Content-Type',asset.type);
    res.setHeader('Content-Length',asset.data.length);
    res.setHeader('Cache-Control','public, max-age=604800, immutable');
    res.end(req.method==='HEAD'?undefined:asset.data);
    return true;
  }
  return {serve,urls};
}
