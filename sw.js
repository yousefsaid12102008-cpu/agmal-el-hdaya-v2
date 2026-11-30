const V='agmal-v1';
const SHELL=["./", "./sb-config.js", "./sb-shim.js", "./icon-192.png", "./assets/2-cx1-mx3-app-db1.js", "./assets/60-pv2f-policy-DOTb2-uW.js", "./assets/62-pv2f-preload-helper-DclECHGd.js", "./assets/47-pv2f-index.esm-C6Uy574_.js", "./assets/49-pv2f-index.esm-CnELAr16.js", "./assets/54-pv2f-phase2-CJZZRH1s.js", "./assets/41-pv2f-contact-BCYN-qog.js", "./assets/39-pv2f-app-CmgTnUwe.css", "./sb-mobile.css", "./sb-print.css", "./bell.js", "./ai-fab.js", "./dl-app.js", "./index.html"];
self.addEventListener('install',e=>{e.waitUntil((async()=>{try{const c=await caches.open(V);await Promise.all(SHELL.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})))}catch(_){}})());self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k!==V)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin||u.pathname.endsWith('/sw.js'))return;
  if(r.mode==='navigate'||u.pathname.endsWith('.html')){
    e.respondWith((async()=>{const c=await caches.open(V);
      const net=fetch(r).then(x=>{if(x.ok)c.put(r,x.clone());return x});
      const t=new Promise(res=>setTimeout(()=>res(null),3000));
      try{const x=await Promise.race([net,t]);if(x)return x}catch(_){}
      return (await c.match(r))||net})());return}
  e.respondWith((async()=>{const c=await caches.open(V);const hit=await c.match(r);
    const net=fetch(r).then(x=>{if(x.ok)c.put(r,x.clone());return x}).catch(()=>hit);
    return hit||net})())});
