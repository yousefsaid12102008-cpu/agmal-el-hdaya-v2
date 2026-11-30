(function(){
if(window.__aiFab||/assistant\.html/.test(location.pathname))return;window.__aiFab=1;
var KS='sb-auth-session',KP='ai-fab-pos',D=56,fab,panel,fr;
var css='#ai-fab{position:fixed;z-index:9997;width:'+D+'px;height:'+D+'px;border-radius:50%;background:#060A13;color:#e8b55c;border:2px solid #d9a441;box-shadow:0 6px 22px rgba(0,0,0,.6);display:none;align-items:center;justify-content:center;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;font:800 15px Cairo,Tahoma,Arial,sans-serif;padding:0}#ai-fab.on{display:flex}#ai-fab:active,#ai-fab.drag{cursor:grabbing;transform:scale(1.06)}#ai-fab:focus-visible{outline:3px solid #fff;outline-offset:2px}#ai-fab svg{width:28px;height:28px;pointer-events:none}'
+'#ai-panel{position:fixed;z-index:9999;display:none;flex-direction:column;background:#060A13;border:1.5px solid #d9a441;border-radius:16px;box-shadow:0 12px 40px rgba(0,0,0,.7);overflow:hidden;width:min(430px,calc(100vw - 24px));height:min(680px,calc(100vh - 24px));left:12px;bottom:12px}#ai-panel.on{display:flex}'
+'#ai-panel header{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;background:#0b1220;border-bottom:1px solid #3a2f14;color:#e8b55c;font:700 14px Cairo,Tahoma,Arial,sans-serif;direction:rtl}#ai-panel button{background:none;border:1px solid #d9a441;color:#e8b55c;border-radius:8px;min-width:44px;min-height:36px;font:700 14px Cairo,Tahoma,Arial,sans-serif;cursor:pointer}#ai-panel iframe{flex:1;border:0;width:100%;background:#060A13}'
+'@media(max-width:640px){#ai-panel{left:0;right:0;bottom:0;width:100%;height:88vh;border-radius:16px 16px 0 0}}@media print{#ai-fab,#ai-panel{display:none!important}}';
function load(){try{return JSON.parse(localStorage.getItem(KP))}catch(e){return null}}
function clamp(x,y){return[Math.max(4,Math.min(innerWidth-D-4,x)),Math.max(4,Math.min(innerHeight-D-4,y))]}
function place(x,y){var c=clamp(x,y);fab.style.left=c[0]+'px';fab.style.top=c[1]+'px';return c}
function loggedIn(){try{return !!localStorage.getItem(KS)}catch(e){return false}}
function open(){if(!fr){fr=document.createElement('iframe');fr.src='./assistant.html';fr.title='المساعد';fr.onload=function(){try{var d=fr.contentDocument;d.querySelectorAll('a[href*="index.html"],a[href="./"]').forEach(function(a){a.style.display='none'})}catch(_){}}}if(!fr.parentNode)panel.appendChild(fr);panel.classList.add('on');fab.style.visibility='hidden'}
function close(){panel.classList.remove('on');fab.style.visibility=''}
function init(){
 var s=document.createElement('style');s.textContent=css;document.head.appendChild(s);
 fab=document.createElement('button');fab.id='ai-fab';fab.type='button';fab.setAttribute('aria-label','المساعد AI Assistant');fab.title='المساعد · اسحبه لأي مكان';
 fab.innerHTML='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l1.8 5.2L19 9l-5.2 1.8L12 16l-1.8-5.2L5 9l5.2-1.8L12 2zM19 14l.9 2.6L22.5 17.5l-2.6.9L19 21l-.9-2.6-2.6-.9 2.6-.9L19 14zM5 15l.7 2 2 .7-2 .7L5 20.5l-.7-2.1-2-.7 2-.7L5 15z"/></svg>';
 panel=document.createElement('div');panel.id='ai-panel';panel.setAttribute('role','dialog');panel.setAttribute('aria-label','المساعد');
 panel.innerHTML='<header><span>المساعد · Assistant</span><button type="button" aria-label="إغلاق">✕</button></header>';
 panel.querySelector('button').onclick=close;
 document.body.appendChild(fab);document.body.appendChild(panel);
 var p=load();place(p?p.x:12,p?p.y:innerHeight-D-84);
 var sx,sy,ox,oy,moved=false,down=false;
 fab.addEventListener('pointerdown',function(e){down=true;moved=false;sx=e.clientX;sy=e.clientY;var r=fab.getBoundingClientRect();ox=r.left;oy=r.top;try{fab.setPointerCapture(e.pointerId)}catch(_){}});
 fab.addEventListener('pointermove',function(e){if(!down)return;var dx=e.clientX-sx,dy=e.clientY-sy;if(!moved&&Math.abs(dx)+Math.abs(dy)<8)return;moved=true;fab.classList.add('drag');place(ox+dx,oy+dy)});
 fab.addEventListener('pointerup',function(){if(!down)return;down=false;fab.classList.remove('drag');if(moved){var r=fab.getBoundingClientRect();try{localStorage.setItem(KP,JSON.stringify({x:r.left,y:r.top}))}catch(_){}}else open()});
 fab.addEventListener('pointercancel',function(){down=false;fab.classList.remove('drag')});
 fab.addEventListener('keydown',function(e){var st=e.shiftKey?40:12,r=fab.getBoundingClientRect(),k=e.key;if(k==='Enter'||k===' '){e.preventDefault();open();return}var m={ArrowLeft:[-st,0],ArrowRight:[st,0],ArrowUp:[0,-st],ArrowDown:[0,st]}[k];if(m){e.preventDefault();var c=place(r.left+m[0],r.top+m[1]);try{localStorage.setItem(KP,JSON.stringify({x:c[0],y:c[1]}))}catch(_){}}});
 document.addEventListener('keydown',function(e){if(e.key==='Escape')close()});
 addEventListener('resize',function(){var r=fab.getBoundingClientRect();place(r.left,r.top)});
 setInterval(function(){fab.classList.toggle('on',loggedIn())},1500);fab.classList.toggle('on',loggedIn());
}
if(document.body)init();else addEventListener('DOMContentLoaded',init);
})();
