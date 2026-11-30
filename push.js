(function(){
if(window.__push)return;
var C=window.__SB,KEY='sb-auth-session',PUB=window.__VAPID_PUBLIC;
function sess(){try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){return null}}
function b64(s){var p='='.repeat((4-s.length%4)%4),r=(s+p).replace(/-/g,'+').replace(/_/g,'/'),x=atob(r),o=new Uint8Array(x.length);for(var i=0;i<x.length;i++)o[i]=x.charCodeAt(i);return o}
function supported(){return 'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window}
async function reg(){return navigator.serviceWorker.ready}
async function state(){if(!supported())return 'unsupported';if(Notification.permission==='denied')return 'denied';var r=await reg();var s=await r.pushManager.getSubscription();return s?'on':'off'}
async function enable(){
  if(!supported())throw new Error('unsupported');var S=sess();if(!S||!S.access_token)throw new Error('nosession');
  var p=await Notification.requestPermission();if(p!=='granted')throw new Error('denied');
  var r=await reg(),s=await r.pushManager.getSubscription()||await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64(PUB||window.__VAPID_PUBLIC)});
  var res=await fetch(C.url+'/rest/v1/push_subscriptions?on_conflict=endpoint',{method:'POST',headers:{apikey:C.key,Authorization:'Bearer '+S.access_token,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({endpoint:s.endpoint,sub:s.toJSON(),ua:navigator.userAgent.slice(0,200)})});
  if(!res.ok)throw new Error('save-'+res.status);return 'on'}
async function disable(){var S=sess(),r=await reg(),s=await r.pushManager.getSubscription();if(!s)return 'off';
  if(S&&S.access_token)await fetch(C.url+'/rest/v1/push_subscriptions?endpoint=eq.'+encodeURIComponent(s.endpoint),{method:'DELETE',headers:{apikey:C.key,Authorization:'Bearer '+S.access_token}}).catch(function(){});
  await s.unsubscribe();return 'off'}
window.__push={supported:supported,state:state,enable:enable,disable:disable};
})();
