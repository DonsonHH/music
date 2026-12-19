import {createServer} from 'node:http';
import {chmodSync,existsSync,lstatSync,unlinkSync} from 'node:fs';
import {once} from 'node:events';

// This listener is never attached to the public HTTP server or a TCP port.
export async function serveControl(path,manage){
  if(!path?.startsWith('/'))throw Error('Expected an absolute Unix socket path');
  if(existsSync(path)){
    if(!lstatSync(path).isSocket())throw Error('Unexpected control socket path');
    unlinkSync(path);
  }
  const ctl=createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Content-Type','application/json; charset=utf-8');
    try{
      if(req.method!=='POST'||req.url!=='/control'||req.headers['content-type']!=='application/json')throw Error();
      let n=0;const parts=[];
      for await(const buf of req){if((n+=buf.length)>8192)throw Error();parts.push(buf)}
      const result=await manage(JSON.parse(Buffer.concat(parts)));
      res.end(JSON.stringify(result));
    }catch(e){
      res.statusCode=e.status||400;
      res.end(JSON.stringify({error:e.status?e.message:'管理请求失败'}));
    }
  });
  ctl.maxConnections=6;
  ctl.requestTimeout=15000;ctl.headersTimeout=8000;
  ctl.listen(path);
  await once(ctl,'listening');
  chmodSync(path,0o660);
  return ctl;
}
