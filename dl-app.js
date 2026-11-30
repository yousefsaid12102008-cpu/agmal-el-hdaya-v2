(function(){
if(/\bwv\b|; wv\)/.test(navigator.userAgent)||window.__noDl)return;
var s=document.createElement('style');
s.textContent='#dl-app-btn{position:fixed;top:12px;left:12px;z-index:9998;display:flex;align-items:center;gap:8px;background:#060A13;color:#e8b55c;border:1.5px solid #d9a441;border-radius:999px;padding:8px 14px 8px 12px;font:700 14px Cairo,Tahoma,Arial,sans-serif;text-decoration:none;box-shadow:0 4px 18px rgba(0,0,0,.55);direction:rtl}#dl-app-btn:hover,#dl-app-btn:focus-visible{background:#d9a441;color:#111;outline:none}#dl-app-btn svg{width:20px;height:20px;flex:none}#dl-app-btn small{display:block;font-weight:500;font-size:11px;opacity:.85;line-height:1.1}@media(max-width:640px){#dl-app-btn{top:auto;bottom:12px;left:12px;padding:8px 12px;min-height:44px;font-size:13px}#dl-app-btn small{display:none}body{padding-bottom:76px!important}}@media print{#dl-app-btn{display:none}}';
document.head.appendChild(s);
var a=document.createElement('a');a.id='dl-app-btn';a.href='./download.html';a.setAttribute('aria-label','تحميل البرنامج Download app');
a.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m0 0l-4.5-4.5M12 15l4.5-4.5M4 20h16"/></svg><span>تحميل البرنامج<small>Download app</small></span>';
document.body.appendChild(a);
function li(){try{return !!localStorage.getItem('sb-auth-session')}catch(e){return false}}
function sync(){a.style.display=li()?'none':''}sync();setInterval(sync,1500);
})();
