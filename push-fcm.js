/* Web side: inside the Android WebView app, register the FCM token in fcm_tokens. Safe no-op in browsers. */
(function(){
var C=window.__SB,KEY='sb-auth-session';
function sess(){try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){return null}}
async function reg(){
  try{
    if(!window.AndroidBridge||!AndroidBridge.getFcmToken)return;
    var t=AndroidBridge.getFcmToken();if(!t)return;
    var S=sess();if(!S||!S.access_token)return;
    if(localStorage.getItem('fcm-last')===t)return;
    var r=await fetch(C.url+'/rest/v1/fcm_tokens?on_conflict=token',{method:'POST',headers:{apikey:C.key,Authorization:'Bearer '+S.access_token,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({token:t,ua:navigator.userAgent.slice(0,200),updated_at:new Date().toISOString()})});
    if(r.ok)localStorage.setItem('fcm-last',t);
  }catch(e){}
}
addEventListener('load',function(){setTimeout(reg,3000);setTimeout(reg,15000)});
})();
