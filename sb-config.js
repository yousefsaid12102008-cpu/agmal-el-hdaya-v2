window.__SB={url:'https://oycqjyudlosorkfzxebf.supabase.co',key:'sb_publishable_3tVS1Rbz_hIQjySq_vik1Q_X9wJ4OX5'};
window.__VAPID_PUBLIC='BE7kqoAgU7CiJi9dUQVuPojwt0FoqTfc8LahyH5u-XGl3HxmOjNPpiJgkAIyZ3_Bw_i_GWeIP4Sberl9gqbtwIs';
/* قفل التحديث الإجباري — يشتغل جوه تطبيق الأندرويد بس، ويسيب الدخول لو مفيش نت أو مفيش إعداد. */
(function(){
  try{
    var A=window.AndroidBridge; if(!A)return;
    var v=0;
    try{if(typeof A.getVersionCode==='function')v=parseInt(A.getVersionCode(),10)||0}catch(e){}
    if(!v){try{v=(typeof A.getFcmToken==='function')?3:2}catch(e){v=2}}
    function paint(){
      if(document.getElementById('app-update-gate'))return;
      var d=document.createElement('div');d.id='app-update-gate';
      d.style.cssText='position:fixed;inset:0;z-index:2147483647;background:#060A13;color:#e8edf7;font-family:Cairo,Tahoma,Arial,sans-serif;direction:rtl;display:flex;align-items:center;justify-content:center;padding:22px;text-align:center';
      d.innerHTML='<div style="max-width:420px"><div style="font-size:1.45rem;font-weight:700;color:#e8b55c;margin:0 0 10px">لازم تحدّث التطبيق</div><p style="color:#9fb0cc;line-height:1.9;margin:0 0 12px">النسخة اللي عندك قديمة، ولازم تحدّثها قبل ما تكمل شغل. اقفل التطبيق وافتحه تاني، واختار «تحديث الآن» من الرسالة اللي هتظهر.</p><p style="color:#7f8aa3;font-size:.85rem;line-height:1.8;margin:0">لو الرسالة مش ظاهرة: افتح الموقع من كروم ونزّل النسخة الجديدة.</p></div>';
      var add=function(){(document.body||document.documentElement).appendChild(d)};
      if(document.body)add();else document.addEventListener('DOMContentLoaded',add);
      try{document.documentElement.style.overflow='hidden'}catch(e){}
    }
    var ctl=window.AbortController?new AbortController():null;
    var to=ctl?setTimeout(function(){try{ctl.abort()}catch(e){}},3000):null;
    fetch('./app-version.json?x='+Date.now(),{cache:'no-store',signal:ctl?ctl.signal:undefined})
     .then(function(r){return r.ok?r.json():null})
     .then(function(j){if(to)clearTimeout(to);var m=j?Number(j.minVersionCode||0):0;if(m>0&&v>0&&v<m)paint()})
     .catch(function(){if(to)clearTimeout(to)});
  }catch(e){}
})();
