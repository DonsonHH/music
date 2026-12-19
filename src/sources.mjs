import {MusicDL,smallText} from './upstream.mjs';
import {request as httpRequest} from 'node:http';
import {Readable} from 'node:stream';

const platforms=['qq','netease','kugou','kuwo'];
export const qualities=['auto','standard','high','lossless','hires'];
export function preferences(params){
  const quality=params.get('quality')||'high',priority=params.get('priority')||'auto';
  return {
    quality:qualities.includes(quality)?quality:'high',
    priority:platforms.includes(priority)?priority:'auto',
    fallback:params.get('fallback')!=='0'
  };
}

// The private daemon can live entirely outside the host's TCP namespace.
// Convert its Unix socket response to the same streaming interface as fetch().
export function socketRequest(socketPath,url,init){
  return new Promise((resolve,reject)=>{
    const req=httpRequest({socketPath,path:url.pathname+url.search,method:init.method,
      headers:{...init.headers,Host:url.host,Connection:'close'},signal:init.signal,agent:false},res=>{
      const code=res.statusCode;
      if(code<200||code>=300&&code<400){res.destroy();reject(Error('Unexpected redirect'));return}
      const body=[204,205,304].includes(code)?null:Readable.toWeb(res);
      if(!body)res.resume();
      resolve(new Response(body,{status:code,headers:res.headers}));
    });
    req.on('error',reject);req.end(init.body);
  });
}

export function sources({upstream,ownerUpstream,ownerSocket,ownerSession}){
  if(!ownerSocket&&new URL(upstream).port===new URL(ownerUpstream).port)throw Error('站主与访客必须使用独立音源');
  function pool(base,cookie,socket){
    const clients=new Map();
    return {
      audio:0,covers:0,lyrics:0,
      get(params){
        const config=preferences(params);
        const key=JSON.stringify(config);
        const existing=clients.get(key);
        clients.delete(key);
        if(clients.size>=8)clients.delete(clients.keys().next().value);
        const client=existing||new MusicDL(base,cookie,{...config,socket,transport:socketRequest});
        clients.set(key,client);
        return client;
      },
      async requireAnonymous(client,signal){
        const check=AbortSignal.any([signal,AbortSignal.timeout(2500)]);
        const r=await client.request('cookies',{},check);
        const state=JSON.parse(await smallText(r,256000));
        if(!state||typeof state!=='object'||Array.isArray(state)||Object.values(state).some(Boolean)){
          clients.clear();
          throw Object.assign(Error('匿名音源暂不可用'),{status:503});
        }
      },
      reset(){clients.clear()}
    };
  }
  return {guest:pool(upstream,'',null),owner:pool(ownerUpstream,ownerSession,ownerSocket)};
}
