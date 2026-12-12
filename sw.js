const V='agmal-v15';
const SHELL=["./", "./sb-config.js", "./sb-shim.js", "./icon-192.png", "./assets/2-cx1-mx3-app-db1.js", "./assets/60-pv2f-policy-DOTb2-uW.js", "./assets/62-pv2f-preload-helper-DclECHGd.js", "./assets/47-pv2f-index.esm-C6Uy574_.js", "./assets/49-pv2f-index.esm-CnELAr16.js", "./assets/54-pv2f-phase2-CJZZRH1s.js", "./assets/41-pv2f-contact-BCYN-qog.js", "./assets/39-pv2f-app-CmgTnUwe.css", "./sb-mobile.css", "./sb-print.css", "./bell.js", "./push-fcm.js", "./ai-fab.js", "./dl-app.js", "./index.html"];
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
    const net=fetch(r).then(x=>{if(x.ok)c.put(r,x.clone());return x});
    const t=new Promise(res=>setTimeout(()=>res(null),2500));
    try{const x=await Promise.race([net,t]);if(x)return x}catch(_){}
    return (await c.match(r))||net})())});

self.addEventListener('push',e=>{let d={};try{d=e.data?e.data.json():{}}catch(_){d={title:'مكتبة أجمل الهدايا',body:e.data?e.data.text():''}}
  e.waitUntil(self.registration.showNotification(d.title||'مكتبة أجمل الهدايا',{body:d.body||'',icon:'./icon-192.png',badge:'./icon-192.png',dir:'rtl',lang:'ar',data:{url:d.url||'./'}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();const u=new URL((e.notification.data&&e.notification.data.url)||'./',self.registration.scope).href;
  e.waitUntil((async()=>{const cs=await clients.matchAll({type:'window',includeUncontrolled:true});for(const c of cs){if(c.url.startsWith(self.registration.scope)){await c.focus();try{await c.navigate(u)}catch(_){}return}}await clients.openWindow(u)})())});
