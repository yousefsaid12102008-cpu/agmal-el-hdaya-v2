// Supabase store shim: replaces Firestore-backed phase3/4 store. Config via window.__SB = {url,key,getToken}
(function(){
function rv(v){if(v&&typeof v==='object'){if(Array.isArray(v))return v.map(rv);if(v.__ts&&typeof v.__ts.seconds==='number'){const s=v.__ts.seconds,n=v.__ts.nanoseconds;return{seconds:s,nanoseconds:n,toDate(){return new Date(s*1e3+Math.floor(n/1e6))},toMillis(){return s*1e3+Math.floor(n/1e6)},toJSON(){return{__ts:{seconds:s,nanoseconds:n}}}};}const o={};for(const k in v)o[k]=rv(v[k]);return o;}return v;}
  async function rpc(fn, body){
    const c = window.__SB; let tok = await c.getToken(), r, forced=false;
    for(let a=0;;a++){
      try{ r = await fetch(c.url+'/rest/v1/rpc/'+fn, {method:'POST',
        headers:{apikey:c.key, Authorization:'Bearer '+tok, 'Content-Type':'application/json'}, body:JSON.stringify(body)}); }
      catch(e){ if(a<3){ await new Promise(x=>setTimeout(x,800*(a+1))); continue; } throw e; }
      if(r.status===401 && !forced){ forced=true; try{ tok = await c.getToken(true); continue; }catch(e){} }
      break;
    }
    const j = await r.json().catch(()=>({}));
    if(!r.ok){ const e=new Error(j.message||r.statusText); e.code=j.code; throw e; }
    return j;
  }
  async function transaction(fn){
    for(let a=0;;a++){
      const reads={}, ops=[], cache={};
      const t={
        async get(p){ if(!(p in reads)){ const ps=[p]; let m=p.match(/^stock\/[^~\/]+~(.+)$/); if(m) globalThis.__sbLastWh=m[1]; m=p.match(/^products\/([^\/]+)$/); if(m){ const id=m[1]; for(const x of ['product_variants/'+id, globalThis.__sbLastWh?'stock/'+id+'~'+globalThis.__sbLastWh:null]) if(x&&!(x in reads)) ps.push(x); } const res=await rpc('tx_get',{p_paths:ps}); for(const q of ps){ const g=res[q]; reads[q]=g?g.version:0; cache[q]=g?rv(g.data):undefined; } } return cache[p]; },
        set(p,d){ ops.push({op:'set',path:p,data:d}); },
        update(p,d){ ops.push({op:'update',path:p,data:d}); }
      };
      let out; try{ out = await fn(t); }catch(e){ console.log('TXERR',e.code||'',e.message); throw e; }
      try {
        // self-registration: new accounts are not active, so tx_commit denies the users write; use the server-side register_profile function
        const um = ops.length>=1 && ops[0].op==='set' && /^users\/[^\/]+$/.test(ops[0].path) ? ops[0] : null;
        if(um && um.data && um.data.status==='pending' && um.data.role==='customer' && reads[um.path]===0 && ['customer','employee'].includes(um.data.requestedRole) && ops.slice(1).every(o=>o.op==='set' && /^audit_logs\//.test(o.path))){
          await rpc('register_profile',{p_requested_role:um.data.requestedRole}); return out;
        }
        await rpc('tx_commit',{p_expect:reads,p_ops:ops}); return out; }
      catch(e){ if(e.code==='40001' && a<20) continue; throw e; }
    }
  }
  const rc=new Map(),TTL=10000;
  function cachedRpc(fn,body){
    if(fn!=='tx_list'&&fn!=='tx_get'){ rc.clear(); return rpc(fn,body).finally(()=>rc.clear()); }
    const k=fn+JSON.stringify(body), h=rc.get(k), now=Date.now();
    if(h&&now-h.t<TTL) return h.p.then(v=>structuredClone(v));
    const p=rpc(fn,body); const e={t:now+1e9,p}; rc.set(k,e); p.then(()=>{e.t=Date.now()},()=>{});
    p.catch(()=>{ if(rc.get(k)===e) rc.delete(k); });
    return p.then(v=>structuredClone(v));
  }
  const tr0=transaction; async function transaction2(fn){ try{ return await tr0(fn); } finally{ rc.clear(); } }
  globalThis.__sbStore = { transaction: transaction2 }; globalThis.__sbRpc = cachedRpc; globalThis.__sbRv = rv;
})();
