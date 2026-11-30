const V='agmal-v1';
self.addEventListener('install',()=>self.skipWaiting());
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
