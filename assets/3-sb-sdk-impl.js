// Firestore-compatible query layer over Supabase RPC (tx_get / tx_list). Prototype.
const R=()=>globalThis.__sbRpc, rv=v=>globalThis.__sbRv(v);
const DOCID='__name__';
class FieldPath{constructor(...p){this.p=p;}}
const isCol=x=>x&&x.kind==='col', isDoc=x=>x&&x.kind==='doc', isQ=x=>x&&x.kind==='q';
const join=(...a)=>a.filter(s=>s!=='').join('/');
export function getFirestore(app){return {__sb:true,app};}
export function connectFirestoreEmulator(){}
export function collection(p,...segs){const base=p&&p.__sb?'':p.path; const path=join(base,...segs);
  if(path.split('/').length%2!==1)throw new Error('collection path must have odd segments');return{kind:'col',path,id:path.split('/').pop(),firestore:p.firestore||p};}
export function doc(p,...segs){
  if(p&&p.__sb){ if(!segs.length)throw new Error('doc() needs path'); }
  const base=p&&p.__sb?'':p.path; let path=join(base,...segs);
  if(isCol(p)&&!segs.length) path=join(p.path,crypto.randomUUID().replace(/-/g,'').slice(0,20));
  const parts=path.split('/'); if(parts.length%2!==0)throw new Error('doc path must have even segments');
  return{kind:'doc',path,id:parts.at(-1),firestore:p.firestore||p,parent:{kind:'col',path:parts.slice(0,-1).join('/')}};}
export const documentId=()=>DOCID;
export function where(f,op,v){return{t:'where',f:f===DOCID?DOCID:String(f),op,v};}
export function orderBy(f,d='asc'){return{t:'order',f:f===DOCID?DOCID:String(f),d};}
export function limit(n){return{t:'limit',n};}
export function startAfter(...v){return{t:'after',v};}
export function or(){throw new Error('or() not supported in shim');}
export function query(src,...cs){const q={kind:'q',path:src.path,firestore:src.firestore,where:[...(src.where||[])],order:[...(src.order||[])],limit:src.limit,after:src.after};
  for(const c of cs){if(c.t==='where')q.where.push(c);else if(c.t==='order')q.order.push(c);else if(c.t==='limit')q.limit=c.n;else if(c.t==='after')q.after=c.v;}return q;}
export const serverTimestamp=()=>({__sbNow:1});
export const increment=n=>({__sbInc:n});
export const queryEqual=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export const refEqual=(a,b)=>a&&b&&a.path===b.path;
const snapOf=(ref,d)=>({metadata:{fromCache:false,hasPendingWrites:false},id:ref.id,ref,exists:()=>d!==undefined&&d!==null,data:()=>d===null?undefined:d});
export function runTransaction(db,fn){return globalThis.__sbStore.transaction(async t=>{
  const tx={get:async ref=>snapOf(ref,await t.get(ref.path)),set:(ref,d)=>{t.set(ref.path,d);return tx;},update:(ref,d)=>{t.update(ref.path,d);return tx;}};
  return fn(tx);});}
export function setDoc(ref,data,opts){return globalThis.__sbStore.transaction(async t=>{ if(opts&&opts.merge)t.update(ref.path,data); else t.set(ref.path,data); });}
const mkSnap=(r)=>{const d=rv(r.data);return{metadata:{fromCache:false,hasPendingWrites:false},id:r.id,exists:()=>true,data:()=>d,ref:null,version:r.version};};
async function pubDirOpen(){const c=window.__SB;const r=await fetch(c.url+'/rest/v1/rpc/public_director_open',{method:'POST',headers:{apikey:c.key,Authorization:'Bearer '+c.key,'Content-Type':'application/json'},body:'{}'});if(!r.ok)throw new Error('public_director_open '+r.status);return r.json();}
export async function getDoc(ref){let g;
  if(ref.path==='role_availability/director'&&!(globalThis.__sbHasAuth&&globalThis.__sbHasAuth())){g=(await pubDirOpen())?{data:{open:true},version:1}:null;}
  else g=(await R()('tx_get',{p_paths:[ref.path]}))[ref.path];
  if(!g)return{metadata:{fromCache:false,hasPendingWrites:false},id:ref.id,exists:()=>false,data:()=>undefined,ref};const s=mkSnap({id:ref.id,data:g.data,version:g.version});s.ref=ref;return s;}
export const getDocFromServer=getDoc;
async function run(q){
  const parts=q.path.split('/'); if(parts.length!==1&&parts.length!==3)throw new Error('subcollection queries unsupported: '+q.path);
  const where=(q.where||[]).map(w=>[w.f,w.op,w.v]); let order=(q.order||[]).map(o=>[o.f,o.d]); const idLast=order.length&&order.at(-1)[0]===DOCID; if(idLast)order=order.slice(0,-1);
  let after=null;if(q.after){const a=q.after;if(a.length===1&&a[0]&&typeof a[0].data==='function'){const d=a[0].data();after=order.map(o=>String(o[0]).split('.').reduce((x,k)=>x==null?x:x[k],d)).concat([a[0].id]);}else after=a;}
  const rows=await R()('tx_list',{p_collection:q.path,p_where:where,p_order:order,p_after:after,p_limit:q.limit||5000});
  const docs=rows.map(r=>mkSnap(r)); return{metadata:{fromCache:false,hasPendingWrites:false},docs,size:docs.length,empty:!docs.length,forEach:f=>docs.forEach(f)};}
export async function getDocs(src){return run(isCol(src)?query(src):src);}
export const getDocsFromServer=getDocs;
export async function getCountFromServer(src){const s=await run(isCol(src)?query(src):src);return{data:()=>({count:s.size})};}
export function onSnapshot(src,...a){let opts={},next,err;if(typeof a[0]==='object'&&a[0]&&!('next' in a[0])&&typeof a[0]!=='function'){opts=a.shift();}
  if(typeof a[0]==='function'){next=a[0];err=a[1];}else{next=a[0].next;err=a[0].error;}
  let on=true,last='';const tick=async()=>{if(!on)return;try{const v=isDoc(src)?await getDoc(src):await getDocs(isCol(src)?query(src):src);
    const h=JSON.stringify(isDoc(src)?(v.exists()?v.data():null):v.docs.map(d=>[d.id,d.version]));if(h!==last){last=h;next(v);}}catch(e){err&&err(e);}};
  tick();const iv=setInterval(tick,4000);return()=>{on=false;clearInterval(iv);};}
export {FieldPath};
