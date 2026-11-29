// Firebase-Auth-compatible shim over Supabase Auth REST (prototype). Config: window.__SB={url,key}
const C=()=>globalThis.__SB||(globalThis.window&&window.__SB);
const KEY='sb-auth-session';
const mem={};const store={get:k=>{try{return localStorage.getItem(k)}catch{return mem[k]||null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch{mem[k]=v}},del:k=>{try{localStorage.removeItem(k)}catch{delete mem[k]}}};
// Mirror the session in IndexedDB too: some mobile browsers clear localStorage but keep IndexedDB.
const idb={open:()=>new Promise((res,rej)=>{try{const r=indexedDB.open('agmal-auth',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}}),
 async get(k){try{const d=await this.open();return await new Promise(res=>{const q=d.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>res(q.result||null);q.onerror=()=>res(null)})}catch{return null}},
 async set(k,v){try{const d=await this.open();d.transaction('kv','readwrite').objectStore('kv').put(v,k)}catch{}},
 async del(k){try{const d=await this.open();d.transaction('kv','readwrite').objectStore('kv').delete(k)}catch{}}};
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch{}

const listeners=new Set();
const err=(code,msg)=>Object.assign(new Error(msg||code),{code});
const mapErr=(j,st)=>{const m=(j.error_code||j.msg||j.message||'').toString();
  if(/invalid_credentials|invalid login/i.test(m))return err('auth/invalid-credential');
  if(/weak_password/i.test(m))return err('auth/weak-password');
  if(/user_already_exists|already registered/i.test(m))return err('auth/email-already-in-use');
  if(/validation_failed|invalid.*email/i.test(m))return err('auth/invalid-email');
  if(/over_.*rate_limit|too many|rate limit/i.test(m)||st===429)return err('auth/too-many-requests');
  return err('auth/internal-error',m||('http '+st));};
async function call(path,{method='POST',body,token}={}){const c=C();let r;try{r=await fetch(c.url+'/auth/v1/'+path,{method,headers:{apikey:c.key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});}catch{throw err('auth/network-request-failed');}
  const j=await r.json().catch(()=>({}));if(!r.ok)throw mapErr(j,r.status);return j;}
const jwt=t=>{try{return JSON.parse(atob(t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')))}catch{return{}}};
globalThis.__sbHasAuth=()=>!!(typeof auth!=='undefined'&&auth.currentUser);
export const auth={currentUser:null,app:{options:{}},_s:null,authStateReady(){return _ready}};
function setSession(s){auth._s=s;if(!s){auth.currentUser=null;store.del(KEY);idb.del(KEY);}else{store.set(KEY,JSON.stringify(s));idb.set(KEY,JSON.stringify(s));const u=s.user,cl=jwt(s.access_token);
  auth.currentUser={uid:u.id,email:u.email,displayName:u.user_metadata?.displayName||null,emailVerified:!!u.email_confirmed_at,
    async getIdToken(force){const ex=jwt(auth._s.access_token).exp||0,now=Date.now()/1e3;if(force||now>ex-60){try{await refresh()}catch(e){if(force||now>ex)throw e}}return auth._s.access_token;},
    async getIdTokenResult(){const t=await this.getIdToken();const c=jwt(t);return{token:t,claims:{...c,auth_time:c.iat,email:u.email,email_verified:!!auth.currentUser.emailVerified}};}};}
  listeners.forEach(f=>{try{f(auth.currentUser)}catch{}});}
let _rf=null;async function refresh(){if(_rf)return _rf;const rt=auth._s.refresh_token;_rf=(async()=>{try{let j;try{j=await call('token?grant_type=refresh_token',{body:{refresh_token:rt}})}catch(e){if(e.code==='auth/network-request-failed'){await new Promise(r=>setTimeout(r,1500));j=await call('token?grant_type=refresh_token',{body:{refresh_token:rt}})}else throw e}setSession(j)}finally{_rf=null}})();return _rf}
let _ready=Promise.resolve();
async function takeHash(){try{const h=(globalThis.location&&location.hash||'').replace(/^#/,'');if(!/access_token=/.test(h))return;const q=new URLSearchParams(h);const at=q.get('access_token'),rt=q.get('refresh_token');history.replaceState(null,'',location.pathname+location.search);if(!at)return;const u=await call('user',{method:'GET',token:at});setSession({access_token:at,refresh_token:rt,expires_in:+q.get('expires_in')||3600,token_type:'bearer',user:u});}catch(e){try{history.replaceState(null,'',location.pathname+location.search)}catch{}}}
export function init(){try{const s=JSON.parse(store.get(KEY)||'null');if(s?.access_token){auth._s=s;setSession(s);}}catch{}
  _ready=(async()=>{if(!auth._s){try{const t=await idb.get(KEY);const s2=t&&JSON.parse(t);if(s2?.access_token&&!auth._s){setSession(s2)}}catch{}}await takeHash();})();
  const c=C(); if(c) c.getToken=async(f)=>{if(!auth.currentUser)throw err('auth/unauthenticated');return auth.currentUser.getIdToken(f===true);};}
export async function signInWithEmailAndPassword(a,email,pw){const j=await call('token?grant_type=password',{body:{email,password:pw}});setSession(j);return{user:auth.currentUser};}
export async function createUserWithEmailAndPassword(a,email,pw){const j=await call('signup',{body:{email,password:pw}});if(!j.access_token){// confirmation required: sign in attempt
  try{return await signInWithEmailAndPassword(a,email,pw);}catch(e){throw e;}}setSession(j);return{user:auth.currentUser};}
export async function sendEmailVerification(u){await call('resend',{body:{type:'signup',email:u.email}});}
export async function sendPasswordResetEmail(a,email){await call('recover',{body:{email}});}
export async function reload(u){const j=await call('user',{method:'GET',token:await auth.currentUser.getIdToken()});setSession({...auth._s,user:j});}
export async function signOut(){const t=auth._s?.access_token;try{if(t)await call('logout',{token:t});}catch{}setSession(null);}
export function onAuthStateChanged(a,cb){listeners.add(cb);_ready.then(()=>{if(listeners.has(cb))cb(auth.currentUser)});return()=>listeners.delete(cb);}
export async function signInWithPopup(){const c=C();const back=location.origin+location.pathname;location.href=c.url+'/auth/v1/authorize?provider=google&scopes='+encodeURIComponent('openid email profile')+'&redirect_to='+encodeURIComponent(back)+'&prompt=select_account';return new Promise(()=>{});}
export class GoogleAuthProvider{addScope(){}}
export async function updatePassword(u,pw){await call('user',{method:'PUT',token:await u.getIdToken(),body:{password:pw}});}
