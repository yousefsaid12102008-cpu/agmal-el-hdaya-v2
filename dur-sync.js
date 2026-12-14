/* dur-sync: keeps the order durable-attempt record on the server (collection pending_order_ops)
   so a second device sees an unconfirmed attempt. localStorage stays the source the UI reads;
   the server copy is a mirror, and it is skipped when the network is down. */
(function(){
  var COLL='pending_order_ops';
  function sess(){try{return JSON.parse(localStorage.getItem('sb-auth-session')||'null')}catch(e){return null}}
  function cfg(){return window.__SB||{}}
  function rpc(fn,body){var s=sess(),C=cfg();
    if(!s||!s.access_token||!C.url)return Promise.reject(new Error('no-session'));
    return fetch(C.url+'/rest/v1/rpc/'+fn,{method:'POST',headers:{apikey:C.key,Authorization:'Bearer '+s.access_token,'Content-Type':'application/json'},body:JSON.stringify(body)})
      .then(function(r){return r.text().then(function(t){var j;try{j=JSON.parse(t)}catch(e){j=t}if(!r.ok)throw new Error((j&&j.message)||('http '+r.status));return j})})}
  function idFor(k){return 'op_'+String(k).replace(/[^A-Za-z0-9]+/g,'_').slice(0,140)}
  function write(path,data,ver){var exp={};exp[path]=ver;
    return rpc('tx_commit',{p_expect:exp,p_ops:[{op:'set',path:path,data:data}]})}
  function push(key,record){if(!key)return Promise.resolve(false);
    var path=COLL+'/'+idFor(key);
    var body={key:key,record:record||null,cleared:!record,
      at:{__ts:{seconds:Math.floor(Date.now()/1000),nanoseconds:0}}};
    return write(path,body,0).then(function(){return true}).catch(function(){
      return rpc('tx_get',{p_paths:[path]}).then(function(g){var cur=g&&g[path];
        return write(path,body,(cur&&cur.version)||0).then(function(){return true})})}).catch(function(){return false})}
  function pull(){var s=sess();if(!s||!s.access_token)return Promise.resolve({ok:false,why:'no-session'});
    return rpc('tx_list',{p_collection:COLL,p_where:[],p_order:[],p_after:null,p_limit:200}).then(function(rows){
      var seeded=0,skipped=0;
      (rows||[]).forEach(function(r){var d=r.data||{};if(!d.key||!d.record||d.cleared)return;
        var cur=null;try{cur=localStorage.getItem(d.key)}catch(e){}
        if(cur){skipped++;return}
        try{localStorage.setItem(d.key,JSON.stringify(d.record));seeded++}catch(e){}
      });
      var remote=null,remoteKey=null;
      (rows||[]).forEach(function(r){var d=r.data||{};if(d.key&&d.record&&!d.cleared&&(d.record.state==='uncertain')){remote=d.record;remoteKey=d.key}});
      if(remote)banner(remote,remoteKey);
      return {ok:true,seeded:seeded,skipped:skipped,total:(rows||[]).length,remote:remoteKey};
    }).catch(function(e){return {ok:false,why:String(e.message||e)}})}
  function localKeys(){var out=[];try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);
      if(k&&k.indexOf('agmal:')===0&&k.indexOf(':v1:')>0)out.push(k)}}catch(e){return out}return out}
  function syncOut(){var ks=localKeys();if(!ks.length)return Promise.resolve({ok:true,pushed:0});
    var n=0;
    return ks.reduce(function(pr,k){return pr.then(function(){
      var raw=null;try{raw=localStorage.getItem(k)}catch(e){}
      if(!raw)return;var rec=null;try{rec=JSON.parse(raw)}catch(e){return}
      return push(k,rec).then(function(ok){if(ok)n++})})},Promise.resolve()).then(function(){return {ok:true,pushed:n}})}
  function banner(rec,key){
    try{
      var old=document.getElementById('dur-sync-banner'); if(old)old.remove();
      if(sessionStorage.getItem('dur-sync-dismissed')===key)return;
      var d=document.createElement('div'); d.id='dur-sync-banner';
      d.setAttribute('dir','rtl');
      d.style.cssText='position:fixed;inset-inline:10px;bottom:10px;z-index:99999;background:#3d2e0b;color:#f3e9d2;border:1px solid #8a6a2a;border-radius:14px;padding:12px 14px;font-family:Cairo,Tahoma,Arial,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.45)';
      var t=document.createElement('div');
      t.style.cssText='font-weight:700;margin-bottom:6px';
      t.textContent='فيه محاولة طلب غير مؤكدة على جهاز تاني';
      var b=document.createElement('div');
      b.style.cssText='font-size:.9rem;line-height:1.7;white-space:pre-wrap';
      b.textContent=(rec&&rec.summary)||'';
      var row=document.createElement('div');
      row.style.cssText='display:flex;gap:8px;margin-top:10px;flex-wrap:wrap';
      var ok=document.createElement('button');
      ok.textContent='تم، شفتها'; ok.style.cssText='flex:1;min-height:40px;border-radius:10px;border:1px solid #8a6a2a;background:#141c2e;color:#f3e9d2;font-family:inherit;cursor:pointer';
      ok.onclick=function(){try{sessionStorage.setItem('dur-sync-dismissed',key)}catch(e){} d.remove()};
      var no=document.createElement('button');
      no.textContent='تجاهل المحاولة'; no.style.cssText='flex:1;min-height:40px;border-radius:10px;border:1px solid #c0392b;background:#8f2a20;color:#fff;font-family:inherit;cursor:pointer';
      no.onclick=function(){push(key,null).then(function(){try{localStorage.removeItem(key)}catch(e){} d.remove()})};
      row.appendChild(ok); row.appendChild(no);
      d.appendChild(t); d.appendChild(b); d.appendChild(row);
      document.body.appendChild(d);
    }catch(e){}
  }
  window.__durSync={pull:pull,push:push,idFor:idFor,syncOut:syncOut,localKeys:localKeys,banner:banner};
  var pulledFor=null;
  function tick(){
    var s=sess(); var uid=s&&s.user?s.user.id:null;
    if(!uid)return;
    if(pulledFor===uid)return;
    pulledFor=uid;
    pull().then(function(r){if(r&&r.ok&&r.seeded)try{document.dispatchEvent(new CustomEvent('agmal:dur-seeded',{detail:r}))}catch(e){}
      return syncOut()});
  }
  function boot(){setTimeout(tick,900);setInterval(tick,1500)}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
