import {createHash,randomBytes,scrypt,timingSafeEqual} from 'node:crypto';
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {mkdir,rename,unlink,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {promisify} from 'node:util';

function fail(status,message){throw Object.assign(Error(message),{status})}
const invalid=()=>fail(400,'请检查输入内容');
const denied=()=>fail(401,'请重新登录');
const isMember=id=>typeof id==='string'&&/^[a-f0-9]{32}$/.test(id);
const isTime=value=>Number.isSafeInteger(value)&&value>=0;
function normalizeEmail(input){
  if(typeof input!=='string'||input.length>512)return '';
  const email=input.trim().toLowerCase(),[local,domain,...rest]=email.split('@');
  if(email.length>254||!local||local.length>64||!domain||rest.length||
    !/^[a-z0-9.!#$%&'*+/=?^_\x60{|}~-]+$/.test(local)||local.startsWith('.')||local.endsWith('.')||local.includes('..'))return '';
  const labels=domain.split('.');
  if(labels.length<2||!labels.every(label=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)))return '';
  return email;
}
function displayName(value){
  const name=typeof value==='string'?value.trim():'';
  if(!name||[...name].length>32||/[\p{Cc}\p{Cs}\u202a-\u202e\u2066-\u2069]/u.test(name))fail(400,'昵称需要 1–32 个字符');
  return name;
}
function newPassword(value){
  const size=typeof value==='string'&&value.length<=256?[...value].length:0;
  if(size<10||size>128||!value.trim()||/[\p{Cs}\u0000]/u.test(value))fail(400,'密码需要 10–128 个字符');
  return value;
}

// Only one ~32 MiB derivation at a time on the Jetson. Bound the waiters too.
const derive=promisify(scrypt);
let tail=Promise.resolve(),outstanding=0;
async function deriveKey(password,salt){
  if(outstanding>=8)fail(503,'登录请求较多，请稍后再试');
  outstanding++;
  const result=tail.then(()=>derive(password,salt,32,{N:32768,r:8,p:3,maxmem:48*1024*1024}));
  tail=result.then(()=>{},()=>{});
  try{return await result}finally{outstanding--}
}
async function hash(password){
  const salt=randomBytes(16);
  const key=await deriveKey(password,salt);
  return {scheme:'scrypt-v1',salt:salt.toString('hex'),hash:key.toString('hex')};
}
function validCredential(value){
  return value?.scheme==='scrypt-v1'&&typeof value.salt==='string'&&/^[a-f0-9]{32}$/.test(value.salt)&&
    typeof value.hash==='string'&&/^[a-f0-9]{64}$/.test(value.hash);
}
function publicUser({id,name,email,disabled,createdAt,lastLoginAt}){
  return {id,role:id==='owner'?'owner':'member',name,email,verified:false,disabled,createdAt,lastLoginAt};
}

function damaged(){throw Error('账号数据损坏或不可读取，请检查权限或从备份恢复')}
function load(filename){
  let data;
  try{data=JSON.parse(readFileSync(filename,'utf8'))}catch(error){
    if(error.code==='ENOENT')return null;
    damaged();
  }
  if(data?.version!==1||!Array.isArray(data.users)||typeof data.registrationOpen!=='boolean'||
    typeof data.downloadsEnabled!=='boolean')damaged();
  return data;
}

// Reserve an attempt before awaiting scrypt. Simultaneous failures count individually.
function attempts(limit=8){
  const table=new Map();
  return key=>{
    const now=Date.now(),times=(table.get(key)||[]).filter(at=>at>now-60000);
    if(times.length>=limit)fail(429,'尝试次数过多，请稍后再试');
    table.delete(key);
    if(table.size>=4096)table.delete(table.keys().next().value);
    times.push(now);table.set(key,times);
    return ()=>{if(table.get(key)===times)table.delete(key)};
  };
}

export function createIdentity({folder,ownerUsername,ownerPasswordDigest,notify=()=>{}}){
  if(typeof ownerUsername!=='string'||!ownerUsername||!Buffer.isBuffer(ownerPasswordDigest)||ownerPasswordDigest.length!==32)
    throw Error('请检查站主登录配置');
  const legacy=Buffer.from(ownerPasswordDigest),reserved=normalizeEmail(ownerUsername);
  const filename=join(folder,'accounts.json'),users=new Map(),emails=new Map(),revisions=new Map();
  const clientAttempt=attempts(16),signInAttempt=attempts(),verificationAttempt=attempts(),enrollmentAttempt=attempts();
  let registrationOpen=false,downloadsEnabled=true;
  function index(user){
    const old=users.get(user.id);
    if(old?.email)emails.delete(old.email);
    users.set(user.id,user);
    if(user.email)emails.set(user.email,user.id);
  }
  // Distinguish a first launch from accidental loss of an existing account
  // store. Never reactivate a retired bootstrap password after file loss.
  const initialized=join(folder,'accounts.initialized');
  const exclusive={mode:0o600,flag:'wx',flush:true};
  const data=load(filename);
  if(!data&&existsSync(initialized))damaged();
  let onDisk=!!data;
  if(data){
    ({registrationOpen,downloadsEnabled}=data);
    for(const user of data.users){
      const owner=user?.id==='owner';
      if(!user||(!owner&&!isMember(user.id))||users.has(user.id)||typeof user.disabled!=='boolean'||(owner&&user.disabled))damaged();
      if(!isTime(user.createdAt)||!isTime(user.lastLoginAt)||typeof user.name!=='string'||!user.name||user.name.length>128)damaged();
      if(!(owner&&user.credential===null)&&!validCredential(user.credential))damaged();
      if(!(owner&&user.email==='')){
        const {email}=user;
        if(!email||normalizeEmail(email)!==email||emails.has(email)||(!owner&&email===reserved))damaged();
      }
      index(user);
    }
    if(!users.has('owner'))damaged();
    if(!existsSync(initialized))writeFileSync(initialized,'1\n',exclusive);
  }else index({id:'owner',name:ownerUsername,email:'',disabled:false,createdAt:0,lastLoginAt:0,credential:null});

  // Only the short commit phase is serialized. Password work runs outside it.
  // Build each snapshot from the latest committed users, including login times.
  let pending=Promise.resolve(),writers=0;
  function commit(change){
    if(writers>=16)fail(503,'账号信息更新较多，请稍后再试');
    writers++;
    const task=pending.then(change).finally(()=>{writers--});
    pending=task.catch(()=>{});
    return task;
  }
  async function save(user,policy={},validate=()=>{}){
    const next={version:1,registrationOpen:policy.registrationOpen??registrationOpen,
      downloadsEnabled:policy.downloadsEnabled??downloadsEnabled,users:[...users.values()]};
    if(user){
      const position=next.users.findIndex(u=>u.id===user.id);
      if(position===-1)next.users.push(user);else next.users[position]=user;
    }
    const tmp=filename+'.'+randomBytes(12).toString('hex')+'.tmp';
    let createdMarker=false;
    try{
      await mkdir(folder,{recursive:true,mode:0o700});
      await writeFile(tmp,JSON.stringify(next),exclusive);
      if(!onDisk){await writeFile(initialized,'1\n',exclusive);createdMarker=true}
      validate();
      await rename(tmp,filename);
    }catch(error){
      await unlink(tmp).catch(()=>{});
      if(createdMarker)await unlink(initialized).catch(()=>{});
      if(error.status)throw error;
      fail(503,'账号信息暂时无法保存，请稍后再试');
    }
    onDisk=true;
    if(user)index(user);
    ({registrationOpen,downloadsEnabled}=next);
  }
  const get=id=>users.has(id)?publicUser(users.get(id)):null;
  const policy=()=>({registrationOpen,downloadsEnabled,emailVerification:false});
  function revoke(id,reason){
    revisions.set(id,(revisions.get(id)||0)+1);
    notify(id,reason);
  }
  async function matches(user,password){
    if(typeof password!=='string'||!password||password.length>2048||/[\p{Cs}]/u.test(password))return false;
    // Every well-formed password pays the same bounded scrypt cost, including
    // unknown non-email names and the owner before their first password change.
    const credential=user?.credential;
    const key=await deriveKey(password,credential?Buffer.from(credential.salt,'hex'):randomBytes(16));
    if(credential)return timingSafeEqual(key,Buffer.from(credential.hash,'hex'));
    const match=timingSafeEqual(createHash('sha256').update(password).digest(),legacy);
    return user?.id==='owner'&&match;
  }
  async function login(data,ip){
    clientAttempt(ip);
    const name=typeof data?.username==='string'?data.username.trim():'';
    const email=normalizeEmail(name);
    const user=users.get(name===ownerUsername?'owner':emails.get(email));
    const target=user?'id:'+user.id:'name:'+(email||name).slice(0,254);
    const clear=signInAttempt(ip+'|'+target);
    const revision=revisions.get(user?.id);
    if(!await matches(user,data?.password)||user.disabled)return null;
    return commit(async()=>{
      if(revision!==revisions.get(user.id))return null;
      const updated={...users.get(user.id),lastLoginAt:Date.now()};
      if(user.id==='owner'&&!onDisk)index(updated);
      else await save(updated);
      clear();
      return publicUser(updated);
    });
  }
  function available(email,id){
    if(!email)fail(400,'请填写有效邮箱');
    if((id!=='owner'&&reserved===email)||(emails.has(email)&&emails.get(email)!==id))fail(409,'这个邮箱暂时无法使用');
  }
  async function enroll(data,admin,ip,valid){
    const check=()=>{
      if(!admin&&!registrationOpen)fail(403,'暂未开放注册');
      if(!valid())denied();
    };
    check();
    if(!admin)enrollmentAttempt(ip);
    const email=normalizeEmail(data.email);
    if(!email)fail(400,'请填写有效邮箱');
    const name=displayName(data.name==null||typeof data.name==='string'&&!data.name.trim()?
      email.split('@')[0].slice(0,32):data.name);
    const credential=await hash(newPassword(data.password));
    return commit(async()=>{
      check();
      available(email);
      let id;
      do{id=randomBytes(16).toString('hex')}while(users.has(id));
      const now=Date.now();
      const user={id,name,email,credential,disabled:false,createdAt:now,lastLoginAt:admin?0:now};
      await save(user,{},check);
      return publicUser(user);
    });
  }
  async function action(data,id,ip,valid=()=>true){
    const op=data?.action;
    if(op==='register'){
      if(id)fail(409,'请先退出当前账号');
      return {ok:true,user:await enroll(data,false,ip,valid),relogin:false};
    }
    if(!['profile','signOutAll','bindEmail','changePassword'].includes(op))invalid();
    const user=users.get(id),revision=revisions.get(id);
    const check=()=>{
      if(!user||user.disabled||revisions.get(id)!==revision||!valid())denied();
    };
    check();
    let patch;
    if(op==='profile')patch={name:displayName(data.name)};
    else if(op!=='signOutAll'){
      const clear=verificationAttempt(ip+'|'+id);
      if(!await matches(user,data.currentPassword))fail(401,'当前密码不正确');
      check();clear();
      if(op==='bindEmail')patch={email:normalizeEmail(data.email)};
      else{
        const password=newPassword(data.newPassword);
        if(password===data.currentPassword)fail(400,'新密码需要和当前密码不同');
        patch={credential:await hash(password)};
      }
    }
    return commit(async()=>{
      check();
      if(op==='bindEmail')available(patch.email,id);
      if(patch)await save({...users.get(id),...patch},{},check);
      if(op!=='profile')revoke(id,op);
      return {ok:true,user:get(id),relogin:op!=='profile'};
    });
  }
  async function admin(data){
    const op=data?.action;
    if(op==='policy'){
      const {registrationOpen:open,downloadsEnabled:download}=data;
      if((open===undefined&&download===undefined)||(open!==undefined&&typeof open!=='boolean')||
        (download!==undefined&&typeof download!=='boolean'))invalid();
      await commit(()=>save(null,data));
    }else if(op==='disable'||op==='revoke'){
      await commit(async()=>{
        const user=users.get(data.id);
        if(!user)fail(404,'账号不存在');
        if(op==='disable'){
          if(user.id==='owner')fail(403,'不能停用站主账号');
          if(typeof data.disabled!=='boolean')invalid();
          await save({...user,disabled:data.disabled});
        }
        revoke(user.id,op==='revoke'?op:data.disabled?'disable':'enable');
      });
    }else if(op==='create')await enroll(data,true,null,()=>true);
    else if(op!=='overview')invalid();
    return {ok:true,policy:policy(),users:[...users.values()].map(publicUser)};
  }
  return {get,policy,login,action,admin};
}
