import {createServer} from 'node:http';
import {randomBytes,createHash} from 'node:crypto';
import {readFileSync,existsSync} from 'node:fs';
import {join,dirname,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {execFile,spawn} from 'node:child_process';
import {once} from 'node:events';
import {homedir} from 'node:os';

const here=dirname(fileURLToPath(import.meta.url));
const random=()=>randomBytes(32).toString('base64url');
const failure='无法连接管理通道。请检查网络和本机配对。';
function remote(){
  const profile=join(homedir(),'.donson-music','Admin');
  const dir=existsSync(profile)||!process.env.LOCALAPPDATA?profile:join(process.env.LOCALAPPDATA,'DonsonMusic','Admin');
  const key=join(dir,'device_ed25519'),known=join(dir,'known_hosts');
  const config=JSON.parse(readFileSync(join(dir,'device.json'),'utf8').replace(/^\uFEFF/,''));
  if(!/^[A-Za-z0-9][A-Za-z0-9.-]+$/.test(config.host)||!Number.isInteger(config.port)||config.port<1||config.port>65535||
      !existsSync(key)||!existsSync(known))throw Error(failure);
  const ssh=join(process.env.SystemRoot,'System32','OpenSSH','ssh.exe');
  const args=['-F','none','-T','-i',key,'-p',String(config.port),'-o','BatchMode=yes','-o','IdentitiesOnly=yes',
    '-o','StrictHostKeyChecking=yes','-o','GlobalKnownHostsFile=none','-o','UserKnownHostsFile="'+known.replaceAll('\\','/')+'"',
    '-o','ConnectTimeout=10','-o','ClearAllForwardings=yes','-o','IdentityAgent=none','-o','LogLevel=ERROR',
    'dmusic-control@'+config.host,'control'];
  return data=>new Promise((resolve,reject)=>{
    const client=execFile(ssh,args,{encoding:'utf8',windowsHide:true,timeout:25000,maxBuffer:4*1024*1024},(err,out)=>{
      if(err)return reject(Error(failure));
      try{
        const result=JSON.parse(out);
        if(!result?.error&&(!result?.ok||!result?.policy||!Array.isArray(result.users)))throw Error();
        resolve(result);
      }catch{reject(Error(failure))}
    });
    client.stdin.on('error',()=>{});
    client.stdin.end(JSON.stringify(data));
  });
}

function page(){
  const read=p=>readFileSync(join(here,p),'utf8').replace(/\r\n/g,'\n');
  // Keep the loopback document hash-only. The worker receives the same
  // reviewed bytes, scoped to this one redeemed desktop session.
  const optics=read('../public/optics.js');
  const script=read('admin.js')+'\n;'+optics;
  const html=read('admin.html').replace('<!-- mark -->',()=>read('../public/mark.svg'))
      .replace('<!-- style -->',()=>'<style>'+read('admin.css')+'</style>')
      .replace('<!-- script -->',()=>'<script data-glass-worker="optics.js">'+script+'</script>');
  const hash=createHash('sha256').update(script).digest('base64');
  return {html,optics,csp:`default-src 'none'; script-src 'sha256-${hash}'; worker-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'`};
}

export async function openDesk(control,{idleMs=15*60_000}={}){
  const {html,csp,optics}=page(),ticket='/open/'+random(),cookie='music_'+random().slice(0,12)+'='+random();
  const prefix='/music-'+random()+'/',proof=random();
  const until=Date.now()+45000;
  let origin,redeemed=false,busy=false;
  const timer=setTimeout(close,45000);
  function close(){clearTimeout(timer);clearTimeout(idle);server.close();server.closeAllConnections()}
  const idle=setTimeout(close,idleMs);
  const server=createServer(async(req,res)=>{
    const send=(status,data,type='application/json; charset=utf-8')=>{
      res.writeHead(status,{'Content-Type':type});
      res.end(typeof data==='string'?data:JSON.stringify(data));
    };
    res.setHeader('Cache-Control','private, no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Content-Security-Policy',csp);
    res.setHeader('Cross-Origin-Resource-Policy','same-origin');
    if('http://'+req.headers.host!==origin||req.headers['sec-fetch-site']==='cross-site')return send(403,{});
    if(req.method==='GET'&&req.url===ticket&&!redeemed&&Date.now()<until){
      redeemed=true;clearTimeout(timer);idle.refresh();
      res.setHeader('Set-Cookie',cookie+'; Path='+prefix+'; HttpOnly; SameSite=Strict');
      res.writeHead(303,{Location:prefix});return res.end();
    }
    if(!redeemed||!req.headers.cookie?.split(/;\s*/).includes(cookie))return send(403,{error:'请从桌面重新打开管理中心'});
    if(req.method==='GET'&&req.url===prefix){idle.refresh();return send(200,html,'text/html; charset=utf-8')}
    if(req.method==='GET'&&req.url===prefix+'optics.js')return send(200,optics,'text/javascript; charset=utf-8');
    if(req.method==='GET'&&req.url===prefix+'proof'&&req.headers['x-donson']==='1')
      return send(200,{proof});
    if(req.method!=='POST'||req.url!==prefix+'manage'||req.headers.origin!==origin||req.headers['x-page-proof']!==proof||req.headers['x-donson']!=='1'||
        req.headers['content-type']!=='application/json')return send(403,{});
    if(busy)return send(429,{error:'操作处理中'});
    busy=true;
    try{
      const chunks=[];let n=0;
      for await(const piece of req){if((n+=piece.length)>8192)return send(413,{});chunks.push(piece)}
      const data=JSON.parse(Buffer.concat(chunks));
      if(!data||!['overview','policy','create','revoke','disable','close'].includes(data.action))return send(400,{});
      if(data.action==='close'){
        res.setHeader('Set-Cookie',cookie+'; Path='+prefix+'; HttpOnly; SameSite=Strict; Max-Age=0');
        res.once('finish',()=>setTimeout(close,120).unref());return send(200,{ok:true});
      }
      idle.refresh();
      const result=await control(data);
      return send(result.error?400:200,result);
    }catch{return send(503,{error:failure})}
    finally{busy=false}
  });
  server.maxConnections=12;server.headersTimeout=8000;server.requestTimeout=10000;
  server.listen(0,'127.0.0.1');await once(server,'listening');
  origin='http://127.0.0.1:'+server.address().port;
  return {origin,url:origin+ticket,close};
}

async function main(){
  const control=remote();
  if(process.argv.includes('--check')||process.argv.includes('--verify')){
    const desk=await openDesk(control);
    try{
      const first=await fetch(desk.url,{redirect:'manual'});
      const cookie=first.headers.get('set-cookie')?.split(';')[0];
      const base=desk.origin+first.headers.get('location');
      const page=await fetch(base,{headers:{cookie}});
      if(first.status!==303||!page.ok||!(await page.text()).includes('Donson Music'))throw Error(failure);
      const {proof}=await (await fetch(base+'proof',{headers:{cookie,'x-donson':'1'}})).json();
      const response=await fetch(base+'manage',{method:'POST',headers:{cookie,origin:desk.origin,'x-page-proof':proof,'x-donson':'1','content-type':'application/json'},body:'{"action":"overview"}'});
      const data=await response.json();
      if(!response.ok||!data.ok||!data.users.some(u=>u.role==='owner'))throw Error(failure);
      console.log(JSON.stringify({ok:true,count:data.users.length,policy:data.policy}));
    }finally{desk.close()}
    return;
  }
  const desk=await openDesk(control);
  try{
    const launch=spawn(join(process.env.SystemRoot,'System32','rundll32.exe'),['url.dll,FileProtocolHandler',desk.url],
      {windowsHide:true,detached:true,stdio:'ignore'});
    await once(launch,'spawn');launch.unref();
  }catch(e){desk.close();throw e}
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)main().catch(()=>{
  console.error(failure);process.exitCode=1;
  if(process.platform==='win32'&&!process.argv.some(a=>a==='--verify'||a==='--check'))
    execFile('powershell.exe',['-NoProfile','-NonInteractive','-Command',
      "Add-Type -AssemblyName PresentationFramework; [Windows.MessageBox]::Show('请检查本机管理配对和启动文件。','Donson Music 管理中心') | Out-Null"],{windowsHide:true});
});
