/* agmal push (web side). Safe no-op in a plain browser without a session.
   1) register the Android FCM token in fcm_tokens
   2) new sale / new store order -> instant notification through the existing
      Supabase function send-push-fcm (it holds the FCM credentials; no keys here)
   3) one overdue-debt reminder per day, on first open, owner/director only,
      same 15-day rule as bell.js
*/
(function(){
if(window.__agmalPush)return;
var C=window.__SB,KEY='sb-auth-session',DAY=86400000;
function sess(){try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){return null}}
function tk(){var s=sess();return (s&&s.access_token)||''}
function devtoken(){try{return (window.AndroidBridge&&AndroidBridge.getFcmToken)?(AndroidBridge.getFcmToken()||''):''}catch(e){return ''}}
function uid(){var t=tk();try{var p=t.split('.')[1];var j=JSON.parse(atob(p.replace(/-/g,'+').replace(/_/g,'/')));return j.sub||''}catch(e){return ''}}
function egp(p){return (Number(p||0)/100).toFixed(2)}
function tsMs(v){if(!v)return 0;if(typeof v==='number')return v;if(typeof v==='string'){var n=Date.parse(v);return isNaN(n)?0:n}
 if(v.__ts&&typeof v.__ts.seconds==='number')return v.__ts.seconds*1000;if(typeof v.seconds==='number')return v.seconds*1000;if(typeof v.toMillis==='function')return v.toMillis();return 0}
async function rpc(fn,body){var t=tk();if(!t)throw new Error('no session');
 var r=await fetch(C.url+'/rest/v1/rpc/'+fn,{method:'POST',headers:{apikey:C.key,Authorization:'Bearer '+t,'Content-Type':'application/json'},body:JSON.stringify(body)});
 if(!r.ok)throw new Error(fn+' '+r.status);return r.json()}
function list(coll,where){return rpc('tx_list',{p_collection:coll,p_where:where||[],p_order:[],p_after:null,p_limit:500})}
async function send(title,body,ids){ids=(ids||[]).filter(Boolean);if(!ids.length||!tk())return null;
 try{var r=await fetch(C.url+'/functions/v1/send-push-fcm',{method:'POST',headers:{apikey:C.key,Authorization:'Bearer '+tk(),'Content-Type':'application/json'},body:JSON.stringify({title:title,body:body,user_ids:ids})});
  return r.ok?(await r.json().catch(function(){return null})):null}catch(e){return null}}
var STAFF=null;
async function staff(){if(STAFF)return STAFF;try{var rows=await list('users',[]);
 STAFF=(rows||[]).filter(function(r){var d=r.data||{};return (d.role==='owner'||d.role==='director')&&d.status==='active'}).map(function(r){return r.id})}catch(e){STAFF=[]}return STAFF}

/* ---- 1) device token registration ---- */
async function reg(){
  try{
    var t=devtoken();if(!t)return;
    var S=sess();if(!S||!S.access_token)return;
    if(localStorage.getItem('fcm-last')===t)return;
    var r=await fetch(C.url+'/rest/v1/fcm_tokens?on_conflict=token',{method:'POST',headers:{apikey:C.key,Authorization:'Bearer '+S.access_token,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({token:t,ua:navigator.userAgent.slice(0,200),updated_at:new Date().toISOString()})});
    if(r.ok)localStorage.setItem('fcm-last',t);
  }catch(e){}
}
function kick(){setTimeout(reg,1500);setTimeout(reg,8000);setTimeout(reg,20000)}
addEventListener('load',kick);
addEventListener('storage',function(e){if(!e||e.key===null||e.key===KEY)kick()});
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible')reg()});
var n=0,iv=setInterval(function(){reg();if(++n>=12)clearInterval(iv)},30000);

/* ---- 2) new sale / new order ---- */
async function announce(op,path){
  try{
    var d=(op&&op.data)||{},isOrder=String(path).indexOf('phase3_orders/')===0;
    var me=uid(),ids=[];
    try{ids=(await staff()).filter(function(x){return x!==me})}catch(e){ids=[]}
    var total=Number(d.total||0),due=Number(d.due||0),num=String(d.number||d.seq||'').slice(0,24);
    var title=isOrder?'طلب جديد من المتجر':'فاتورة جديدة';
    var body=(num?num+' · ':'')+egp(total)+' ج.م'+(due>0?' · آجل':'');
    var out=null;
    if(ids.length)out=await send(title,body,ids);
    /* staff sale path: send-push-fcm is owner-only, so a cashier/director sale uses notify-sale.
       The server builds the message from the stored sale, so no free text leaves this client. */
    if(!out&&!isOrder){
      var sid=String(path).split('/')[1];
      try{
        var r2=await fetch(C.url+'/functions/v1/notify-sale',{method:'POST',headers:{apikey:C.key,Authorization:'Bearer '+tk(),'Content-Type':'application/json'},body:JSON.stringify({sale_id:sid})});
        out=r2.ok?(await r2.json().catch(function(){return null})):null;
      }catch(e){}
    }
    return out;
  }catch(e){return null}
}
var _f=window.fetch;
if(typeof _f==='function'&&!_f.__agmalHook){
  var wf=function(u,o){
    var p=_f.apply(this,arguments);
    try{
      var url=String((u&&u.url)||u||'');
      if(url.indexOf('/rest/v1/rpc/tx_commit')>-1&&o&&typeof o.body==='string'){
        var b=JSON.parse(o.body),ops=(b&&b.p_ops)||[];
        for(var i=0;i<ops.length;i++){(function(op){
          var path=String((op&&op.path)||'');
          if(op&&op.op==='set'&&(path.indexOf('phase3_sales/')===0||path.indexOf('phase3_orders/')===0)){
            p.then(function(r){if(r&&r.ok)announce(op,path)}).catch(function(){});
          }
        })(ops[i])}
      }
    }catch(e){}
    return p;
  };
  wf.__agmalHook=1;window.fetch=wf;
}

/* ---- 3) one overdue-debt reminder a day ---- */
function cairoDay(){try{return new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())}catch(e){return new Date().toISOString().slice(0,10)}}
async function debts(force){
  try{
    if(!tk())return {skipped:'no session'};
    var me=uid();
    if(!force){
      /* send-push-fcm is owner-only, so only the owner's own device may trigger this
         (a director session would claim the day and then fail to send). */
      var mine=null;
      try{mine=(await rpc('tx_get',{p_paths:['users/'+me]}))['users/'+me]}catch(e){}
      var rd=(mine&&mine.data)||{};
      if(rd.role!=='owner'||rd.status!=='active')return {skipped:'owner only'};
    }
    var day=cairoDay();
    if(localStorage.getItem('debt-push-day')===day)return {skipped:'already today'};
    var r=await Promise.all([list('phase3_customers'),list('phase4_debt_receipts'),list('phase4_debt_openings'),list('phase3_sales',[['due','>',0]]),list('phase3_sale_cancellations'),list('phase5_debt_reminders').catch(function(){return[]})]);
    var cu=r[0]||[],rc=r[1]||[],op=r[2]||[],sa=r[3]||[],canc=r[4]||[],rem=r[5]||[];
    var cancelled={};canc.forEach(function(x){cancelled[x.id]=1});
    var R={};rem.forEach(function(x){R[x.id]=x.data||{}});
    var lastPay={},first={};
    rc.forEach(function(x){var d=x.data||{},ms=tsMs(d.at);if(d.customer&&ms)lastPay[d.customer]=Math.max(lastPay[d.customer]||0,ms)});
    sa.forEach(function(x){var d=x.data||{};if(cancelled[x.id]||!d.customer)return;var ms=tsMs(d.at);
      if(Number(d.paid)>0)lastPay[d.customer]=Math.max(lastPay[d.customer]||0,ms);
      if(Number(d.due)>0)first[d.customer]=Math.min(first[d.customer]||Infinity,ms)});
    op.forEach(function(x){var d=x.data||{},ms=Date.parse(d.occurredOn)||tsMs(d.at);if(d.customer&&ms)first[d.customer]=Math.min(first[d.customer]||Infinity,ms)});
    var now=Date.now(),out=[];
    cu.forEach(function(x){var d=x.data||{};if(d.active===false||!(Number(d.due)>0))return;
      var m=R[x.id]||{},ref=Math.max(lastPay[x.id]||0,m.last||0)||first[x.id]||0;
      var days=ref?Math.floor((now-ref)/DAY):0;
      if(days>=15)out.push({days:days,due:Number(d.due)})});
    if(!out.length){localStorage.setItem('debt-push-day',day);return {sent:0,overdue:0}}
    /* one reminder per day across every device: claim the day in the DB first.
       tx_commit with expect 0 succeeds for exactly one caller. */
    var marker='push_log/debt-'+day;
    try{await rpc('tx_commit',{p_expect:{[marker]:0},p_ops:[{op:'set',path:marker,data:{kind:'debt-daily',at:Date.now(),by:me,overdue:out.length}}]})}
    catch(e){localStorage.setItem('debt-push-day',day);return {skipped:'another device already sent today'}}
    var sum=0,maxd=0;out.forEach(function(o){sum+=o.due;if(o.days>maxd)maxd=o.days});
    var ids=await staff();if(ids.indexOf(me)<0)ids.push(me);
    var res=await send('تأخير سداد',out.length+' عميل · '+egp(sum)+' ج.م · أقدم تأخير '+maxd+' يوم',ids);
    localStorage.setItem('debt-push-day',day);
    return {overdue:out.length,sum:sum,to:ids.length,sent:res};
  }catch(e){return {err:String(e&&e.message||e).slice(0,80)}}
}
setTimeout(function(){debts(false)},12000);
window.__agmalPush={reg:reg,debts:debts,send:send,announce:announce,token:devtoken};
})();
