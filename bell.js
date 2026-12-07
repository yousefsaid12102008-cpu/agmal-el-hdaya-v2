(function(){
if(window.__bell)return;window.__bell=1;
var C=window.__SB,KEY='sb-auth-session',DAY=864e5,DAYS=15,S=null;
function sess(){try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){return null}}
function jwt(t){try{return JSON.parse(atob(t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')))}catch(e){return{}}}
async function token(){S=sess();if(!S||!S.access_token)return null;
 if(Date.now()/1e3>(jwt(S.access_token).exp||0)-60)return null;return S.access_token}
async function rpc(fn,body){var t=await token();if(!t)throw new Error('nosession');
 var r=await fetch(C.url+'/rest/v1/rpc/'+fn,{method:'POST',headers:{apikey:C.key,Authorization:'Bearer '+t,'Content-Type':'application/json'},body:JSON.stringify(body)});
 var j=await r.json();if(!r.ok)throw new Error((j&&j.message)||r.status);return j}
async function call(fn,body){if(typeof window.__sbRpc==='function'){try{return await window.__sbRpc(fn,body)}catch(e){if(String(e&&e.message||e)!=='nosession')throw e}}return rpc(fn,body)}
async function all(c,where){var out=[],after=null,lim=5000;for(;;){var r=await call('tx_list',{p_collection:c,p_where:where||[],p_order:[],p_after:after,p_limit:lim});out=out.concat(r);if(r.length<lim)break;after=[r[r.length-1].id]}return out}
var tsMs=function(d){return d&&d.__ts?d.__ts.seconds*1000:0};
var egp=function(m){return (Number(m||0)/100).toFixed(2)};
var ready=false,noUid=null,el={},items=[],open=false,role=null;
function css(){var s=document.createElement('style');s.textContent=
'[data-bell="1"] .n{position:absolute;top:-4px;right:-4px;min-width:20px;height:20px;border-radius:10px;background:#d9a441;color:#111;font:700 12px/20px Cairo,Tahoma,sans-serif;text-align:center;padding:0 5px;display:none}'+
'#bell-pan{position:fixed;z-index:9999;max-height:70vh;overflow:auto;background:#0b0f1a;border:1px solid #8a6a2a;border-radius:14px;color:#e8edf7;font-family:Cairo,Tahoma,Arial,sans-serif;display:none;direction:rtl;box-shadow:0 8px 30px rgba(0,0,0,.6)}'+
'#bell-pan h4{margin:0;padding:12px 14px;color:#e8b55c;font-size:16px;border-bottom:1px solid #2a2f3d;display:flex;justify-content:space-between;align-items:center}'+
'#bell-pan h4 small{color:#9fb0cc;font-weight:400;font-size:12px}'+
'#bell-pan a.it{display:block;padding:11px 14px;border-bottom:1px solid #1f2636;color:#e8edf7;text-decoration:none;font-size:15px;line-height:1.5}#bell-pan a.it:hover{background:#141c2e}'+
'#bell-pan a.it b{color:#e8b55c}#bell-pan a.it small{display:block;color:#9fb0cc;font-size:12px}#bell-pan .empty{padding:18px 14px;color:#9fb0cc;text-align:center}'+
'.erp-top [data-bell="1"]{display:inline-flex!important;align-items:center;justify-content:center;min-width:44px;min-height:44px;flex:0 0 auto}'+
'@media print{[data-bell="1"],#bell-pan{display:none!important}}';
document.head.appendChild(s)}
function ui(){css();
 var p=document.createElement('div');p.id='bell-pan';document.body.appendChild(p);el.p=p;
 document.addEventListener('click',function(e){if(open&&!p.contains(e.target)&&!(el.b&&el.b.contains(e.target))){open=false;p.style.display='none'}})}
function place(){var r=el.b.getBoundingClientRect();var w=Math.min(360,innerWidth-16);var l=Math.max(8,Math.min(r.left,innerWidth-w-8));el.p.style.top=(r.bottom+8)+'px';el.p.style.left=l+'px';el.p.style.width=w+'px'}
function bind(){var b=document.querySelector('.erp-top .notifications,#bell-btn');if(!b||b.getAttribute('data-bell')==='1'){if(b)el.b=b;return}
 b.setAttribute('data-bell','1');b.removeAttribute('disabled');b.disabled=false;b.setAttribute('aria-label','الإشعارات Notifications');b.title='الإشعارات';b.style.position='relative';b.style.opacity='1';b.style.cursor='pointer';b.style.color='#e8b55c';
 var n=document.createElement('span');n.className='n';b.appendChild(n);el.b=b;el.n=n;
 b.addEventListener('click',function(e){e.stopPropagation();open=!open;if(open){place();el.p.style.display='block';refresh();setTimeout(pushRow,50)}else el.p.style.display='none'});draw()}
function esc(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function draw(){draw0();if(open)pushRow()}
function draw0(){if(!el.n)return;var n=items.filter(function(i){return !i.news||i.fresh}).length;el.n.style.display=n?'block':'none';el.n.textContent=n>99?'99+':n;
 if(el.p)el.p.innerHTML='<h4>الإشعارات <small>Notifications</small></h4><div id="push-row"></div>'+(n?items.map(function(i){return '<a class="it" href="'+i.href+'"'+(i.news?' style="background:#0f1729"':'')+'><b>'+esc(i.t)+'</b>'+(i.tag?' <span style="background:'+(i.kind==='alert'?'#c0392b;color:#fff':'#d9a441;color:#111')+';border-radius:6px;padding:0 7px;font-size:11px;font-weight:800">'+esc(i.tag)+'</span>':'')+(i.s?'<small>'+esc(i.s)+'</small>':'')+(i.news?'<small>من المالك · '+new Date(i.at).toLocaleDateString('ar-EG')+'</small>':'')+'</a>'}).join(''):'<div class="empty">لا توجد إشعارات الآن</div>')}
function pushRow(){var r=document.getElementById('push-row');if(!r||!window.__push)return;window.__push.state().then(function(s){if(s==='unsupported'){r.innerHTML='';return}var on=s==='on';r.innerHTML='<div style="padding:10px 14px;border-bottom:1px solid #1f2636;display:flex;align-items:center;justify-content:space-between;gap:8px"><span style="font-size:13px;color:#9fb0cc">'+(s==='denied'?'الإشعارات محظورة من إعدادات المتصفح':(on?'إشعارات الجهاز مفعّلة':'إشعارات الجهاز Push'))+'</span>'+(s==='denied'?'':'<button id="push-btn" style="background:'+(on?'transparent':'#d9a441')+';color:'+(on?'#e8b55c':'#111')+';border:1px solid #8a6a2a;border-radius:10px;padding:7px 12px;font:700 13px Cairo,Tahoma,sans-serif;cursor:pointer;min-height:36px">'+(on?'إيقاف':'تفعيل')+'</button>')+'</div>';var bt=document.getElementById('push-btn');if(bt)bt.onclick=function(e){e.stopPropagation();bt.disabled=true;(on?window.__push.disable():window.__push.enable()).then(pushRow,function(er){bt.disabled=false;bt.textContent=String(er&&er.message)==='denied'?'مرفوض':'تعذّر';})}})}
async function debts(){var r=await Promise.all([all('phase3_customers'),all('phase4_debt_receipts'),all('phase4_debt_openings'),all('phase3_sales',[['due','>',0]]),all('phase3_sale_cancellations'),all('phase5_debt_reminders').catch(function(){return[]})]);
 var cu=r[0],rc=r[1],op=r[2],sa=r[3],canc=r[4],rem=r[5];var cancelled={};canc.forEach(function(x){cancelled[x.id]=1});var R={};rem.forEach(function(x){R[x.id]=x.data});
 var lastPay={},first={};var upd=function(o,c,ms){if(c&&ms)o[c]=Math.max(o[c]||0,ms)};var low=function(o,c,ms){if(c&&ms)o[c]=Math.min(o[c]||Infinity,ms)};
 rc.forEach(function(x){upd(lastPay,x.data.customer,tsMs(x.data.at))});
 sa.forEach(function(x){var d=x.data;if(cancelled[x.id]||!d.customer)return;var ms=tsMs(d.at);if(Number(d.paid)>0)upd(lastPay,d.customer,ms);if(Number(d.due)>0)low(first,d.customer,ms)});
 op.forEach(function(x){low(first,x.data.customer,Date.parse(x.data.occurredOn)||tsMs(x.data.at))});
 var now=Date.now(),out=[];
 cu.forEach(function(x){var d=x.data;if(d.active===false||!(Number(d.due)>0))return;var m=R[x.id]||{};var ref=Math.max(lastPay[x.id]||0,m.last||0)||first[x.id]||0;var days=ref?Math.floor((now-ref)/DAY):0;
  if(days>=(window.__bellDays||DAYS))out.push({days:days,t:'تأخر سداد: '+(d.name||x.id),s:egp(d.due)+' ج.م · '+days+' يوم من آخر معاملة',href:'./debt-reminders.html'})});
 out.sort(function(a,b){return b.days-a.days});return out}
async function stock(){var r=await Promise.all([all('products'),all('stock')]);var q={};r[1].forEach(function(x){var p=x.data.product;q[p]=(q[p]||0)+(Number(x.data.qty)||0)});
 var out=[];r[0].forEach(function(x){var d=x.data;if(d.active===false)return;var m=d.minStock;if(!(Number.isInteger(m)&&m>0))return;var a=q[x.id]||0;if(a<=m)out.push({t:'نقص مخزون: '+(d.name||x.id),s:'المتاح '+a+' · الحد الأدنى '+m,href:'./index.html'})});return out}
async function pending(){var r=await all('users',[['status','==','pending']]);return r.length?[{t:'حسابات جديدة تنتظر موافقتك ('+r.length+')',s:'راجع الطلبات قبل دخولهم النظام',href:'./index.html'}]:[]}
var KN={announce:'إعلان',news:'خبر',alert:'تنبيه مهم'},STAFF=['owner','director','manager','employee','cashier'],SEEN='bell-news-seen',NDAYS=30;
function inAud(a,r){return a==='all'||(a==='staff'&&STAFF.indexOf(r)>=0)||(a==='cashier'&&r==='cashier')}
async function news(){var r=await all('announcements');var min=Date.now()-NDAYS*DAY,seen=Number(localStorage.getItem(SEEN)||0);
 return r.map(function(x){return Object.assign({id:x.id},x.data)}).filter(function(d){return !d.deleted&&d.at>min&&inAud(d.aud,role)}).sort(function(a,b){return b.at-a.at}).slice(0,15).map(function(d){return{news:1,fresh:d.at>seen,at:d.at,t:d.title,s:d.body,tag:KN[d.kind]||'خبر',kind:d.kind,href:(role==='owner'?'./news.html':'#')}})}
var busy=false;
async function refresh(){if(busy)return;busy=true;try{
 var mgr=role==='owner'||role==='director';var res=mgr?await Promise.all([debts().catch(function(){return[]}),stock().catch(function(){return[]}),pending().catch(function(){return[]})]):[[],[],[]];
 var nw=await news().catch(function(){return[]});items=[].concat(nw,res[2],res[0],res[1]);draw()}catch(e){}busy=false}
async function boot(){try{var t=await token();if(!t)return;var uid=jwt(t).sub;if(uid===noUid)return;var g=await rpc('tx_get',{p_paths:['users/'+uid]});var me=g['users/'+uid];
 if(!me||me.data.status!=='active'||me.data.role==='customer'){noUid=uid;return}role=me.data.role;
 if(!el.p)ui();role=me.data.role;ready=true;bind();draw();refresh()}catch(e){}}
function start(){boot();setInterval(function(){if(ready){bind();return}boot()},4000);setInterval(function(){if(ready)refresh()},600000)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
