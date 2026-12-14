/* حساب العميل: مشترياته وطلباته + مكان الطلب + طلب طباعة (TEST) */
(function () {
  if (window.__custHome) return; window.__custHome = 1;
  var C = window.__SB, KEY = 'sb-auth-session';
  var PREVIEW = /[?&#]preview=customer/.test(location.href);
  var ST = {new:'تم الطلب',approved:'تمت الموافقة',preparing:'قيد التحضير',ready:'جاهز',delivered:'تم التسليم',canceled:'ملغي'};
  function sess(){try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){return null}}
  function jwt(t){try{return JSON.parse(atob(t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')))}catch(e){return{}}}
  async function rpc(fn, body){
    var S = sess(); if (!S || !S.access_token) throw new Error('nosession');
    var r = await fetch(C.url+'/rest/v1/rpc/'+fn, {method:'POST', headers:{apikey:C.key, Authorization:'Bearer '+S.access_token, 'Content-Type':'application/json'}, body:JSON.stringify(body||{})});
    var t = await r.text(), j; try{j = JSON.parse(t)}catch(e){j = t}
    if (!r.ok) throw new Error((j && j.message) || ('http '+r.status));
    return j;
  }
  function egp(v){return (Number(v||0)/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}
  function esc(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function okPhone(p){p=String(p==null?'':p).trim();return p.length>=7&&p.length<=20&&/^\+?[0-9][0-9 -]*[0-9]$/.test(p)}
  function friendlyErr(e){var m=String((e&&e.message)||e||'');if(/bad-phone/.test(m))return 'رقم الهاتف مطلوب أو غير صحيح — اكتبه زي 01012345678';if(/bad-lines|bad-product|bad-quantity/.test(m))return 'الأصناف المختارة مش متاحة دلوقتي، جرّب تاني';if(/inactive-account/.test(m))return 'حسابك محتاج تفعيل من المكتبة الأول';return m}
  function dt(o){var t=o&&o.__ts?o.__ts.seconds*1000:(typeof o==='number'?o:Date.parse(o)||0);return t?new Date(t).toLocaleDateString('ar-EG'):''}
  var css = document.createElement('style');
  css.textContent = [
    '.ch-wrap{max-width:820px;margin:0 auto;padding:0 12px 90px;font-family:Cairo,Tahoma,sans-serif}',
    '.ch-banner{background:#3a2c07;border:1px solid #d9a441;color:#f3e9c6;border-radius:12px;padding:10px 14px;margin:12px 0;font-size:14px}',
    '.ch-cards{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:12px 0}',
    '@media(max-width:700px){.ch-cards{grid-template-columns:1fr}}',
    '.ch-card{background:#11151f;border:1px solid #2a3141;border-radius:14px;padding:14px}',
    '.ch-card h3{margin:0 0 6px;font-size:14px;color:#9fb0cc;font-weight:600}',
    '.ch-card b{display:block;font-size:24px;color:#e8b55c}',
    '.ch-card small{color:#8fa0bb;font-size:12px}',
    '.ch-sec{background:#11151f;border:1px solid #2a3141;border-radius:14px;padding:14px;margin:12px 0}',
    '.ch-sec h2{margin:0 0 10px;font-size:17px;color:#e8b55c}',
    '.ch-row{display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px 10px;padding:9px 0;border-bottom:1px solid #1e2534;font-size:14px}',
    '#ch-list{max-height:340px;overflow:auto}',
    '.ch-row:last-child{border-bottom:0}',
    '.ch-tag{background:#d9a441;color:#111;border-radius:7px;padding:1px 8px;font-size:12px;font-weight:700;white-space:nowrap}',
    '.ch-tag.cancel{background:#7a2020;color:#fff}',
    '.ch-prod{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid #1e2534}',
    '.ch-prod:last-child{border-bottom:0}',
    '.ch-prod span{font-size:14px}',
    '.ch-q{display:flex;align-items:center;gap:8px}',
    '.ch-q button{width:34px;height:34px;border-radius:9px;border:1px solid #8a6a2a;background:#0b0f1a;color:#e8b55c;font-size:18px;font-weight:700}',
    '.ch-q b{min-width:22px;text-align:center;color:#f3e9c6}',
    '.ch-btn{width:100%;min-height:46px;border-radius:11px;border:0;background:#d9a441;color:#111;font:700 16px Cairo,Tahoma,sans-serif;margin-top:10px}',
    '.ch-btn.ghost{background:transparent;border:1px solid #8a6a2a;color:#e8b55c}',
    '.ch-in{width:100%;min-height:44px;border-radius:10px;border:1px solid #2a3141;background:#0b0f1a;color:#f3e9c6;padding:10px;margin-top:8px;font:15px Cairo,Tahoma,sans-serif}',
    '.ch-msg{margin-top:8px;font-size:13px;color:#e8b55c}',
    '.ch-msg.err{color:#ff8a8a}'
  ].join('');
  document.head.appendChild(css);

  function el(html){var d=document.createElement('div');d.innerHTML=html.trim();return d.firstElementChild}

  async function boot(){
    var S = sess(); if (!S || !S.access_token) return;
    var uid = jwt(S.access_token).sub, me;
    try { var g = await rpc('tx_get', {p_paths:['users/'+uid]}); me = g && g['users/'+uid] && g['users/'+uid].data; } catch(e) { return }
    if (!me) return;
    var isCust = me.role === 'customer';
    if (!isCust && !PREVIEW) return;
    var host = document.querySelector('.dash-content') || document.querySelector('main') || document.body;
    if (!host || document.querySelector('#ch-home')) return;
    var box = el('<section id="ch-home" class="ch-wrap"></section>');
    host.appendChild(box);
    [].forEach.call(document.querySelectorAll('.dash-stats, .dash-panel, .dash-grid'), function(n){ n.style.display = 'none'; });
    if (PREVIEW && !isCust) box.appendChild(el('<div class="ch-banner">معاينة تصميم · دي شاشة العميل زي ما هتظهر له، بس البيانات هنا من حساب المكتبة.</div>'));
    if (isCust && me.status !== 'active') {
      box.appendChild(el('<div class="ch-banner">حسابك لسه مستني موافقة المكتبة. أول ما يتفعّل هتلاقي طلباتك ومشترياتك هنا.</div>'));
      return;
    }
    var cat, ords;
    try { cat = await rpc('catalog_list'); } catch(e) { cat = {products:[],categories:[]} }
    try { ords = await rpc('catalog_my_orders'); } catch(e) { ords = [] }
    var buys = null;
    try { buys = await rpc('catalog_my_purchases'); } catch(e) { buys = null }
    buys = (buys && buys.length) ? buys : null;
    ords = (ords||[]).slice().sort(function(a,b){return (b.createdAt&&b.createdAt.__ts?b.createdAt.__ts.seconds:0)-(a.createdAt&&a.createdAt.__ts?a.createdAt.__ts.seconds:0)});
    var delivered = ords.filter(function(o){return o.status==='delivered'});
    var live = ords.filter(function(o){return o.status!=='delivered'&&o.status!=='canceled'});
    var spent = delivered.reduce(function(s,o){return s+Number(o.total||0)},0);
    var liveTot = live.reduce(function(s,o){return s+Number(o.total||0)},0);
    var buyTot = buys ? buys.reduce(function(s,b){return s+Number(b.total||0)},0) : 0;
    var ordInv = delivered.filter(function(o){ return !buys || !buys.some(function(b){ return b && b.orderId && b.orderId===o.id; }); });
    var purch = [];
    if (buys) buys.forEach(function(b){ purch.push({number:b.number,total:b.total,due:b.due,at:b.at,tag:''}) });
    ordInv.forEach(function(o){ purch.push({number:o.number,total:o.total,due:0,at:o.createdAt,tag:'طلب'}) });
    purch.sort(function(a,b){ return (b.at&&b.at.__ts?b.at.__ts.seconds:0)-(a.at&&a.at.__ts?a.at.__ts.seconds:0) });
    var purchTot = purch.reduce(function(s,x){return s+Number(x.total||0)},0);

    box.appendChild(el('<div class="ch-cards">'+
      '<div class="ch-card"><h3>مشترياتي</h3><b>'+egp(purch.length?purchTot:spent)+' ج.م</b><small>'+(purch.length? (purch.length+' فاتورة'+(ordInv.length?' · منها '+ordInv.length+' طلب':'')) : (delivered.length+' طلب اتسلّم'))+'</small></div>'+
      '<div class="ch-card"><h3>طلباتي الجارية</h3><b>'+live.length+'</b><small>بقيمة '+egp(liveTot)+' ج.م</small></div>'+
      '<div class="ch-card"><h3>حسابي</h3><b>'+ords.length+'</b><small>إجمالي طلباتك · آخر طلب '+esc(ords[0]?dt(ords[0].createdAt):'—')+'</small></div>'+
    '</div>'));

    // orders list
    var ol = '<div class="ch-sec"><h2>طلباتي</h2>' + (ords.length ? ords.slice(0,8).map(function(o){
      return '<div class="ch-row"><span dir="ltr">'+esc(String(o.number||'').slice(0,14))+'</span><span class="ch-tag'+(o.status==='canceled'?' cancel':'')+'">'+esc(ST[o.status]||o.status)+'</span><span>'+egp(o.total)+' ج.م</span><span style="color:#8fa0bb">'+esc(dt(o.createdAt))+'</span></div>';
    }).join('') : '<div class="ch-row"><span>مفيش طلبات لسه.</span></div>') + '</div>';
    box.appendChild(el(ol));

    // purchase invoices (real sales linked to this customer)
    if (purch.length) {
      var bl = '<div class="ch-sec"><h2>فواتير مشترياتي</h2>' + purch.slice(0,10).map(function(b){
        var d = b.due ? (' · باقي ' + egp(b.due) + ' ج.م') : '';
        var tg = b.tag ? '<span class="ch-tag">'+esc(b.tag)+'</span>' : '';
        return '<div class="ch-row"><span dir="ltr">'+esc(String(b.number||'').slice(0,14))+'</span>'+tg+'<span>'+egp(b.total)+' ج.م'+d+'</span><span style="color:#8fa0bb">'+esc(dt(b.at))+'</span></div>';
      }).join('') + '</div>';
      box.appendChild(el(bl));
    }

    // storefront
    var prods = (cat.products||[]).filter(function(p){return p && p.name});
    var store = el('<div class="ch-sec"><h2>اطلب من المكتبة</h2>'+
      '<input class="ch-in" id="ch-q" placeholder="ابحث عن منتج…">'+
      '<div id="ch-list"></div>'+
      '<div class="ch-row" style="border:0;font-weight:700"><span>الإجمالي</span><span id="ch-tot">0.00 ج.م</span></div>'+
      '<input class="ch-in" id="ch-name" placeholder="الاسم">'+
      '<input class="ch-in" id="ch-phone" placeholder="رقم الهاتف" inputmode="tel">'+
      '<input class="ch-in" id="ch-note" placeholder="ملاحظات (اختياري)">'+
      '<button class="ch-btn" id="ch-send">إرسال الطلب للمكتبة</button>'+
      '<div class="ch-msg" id="ch-m"></div>'+
      '<button class="ch-btn ghost" id="ch-openstore">افتح المتجر كامل</button></div>');
    box.appendChild(store);
    var cart = {};
    var list = store.querySelector('#ch-list'), q = store.querySelector('#ch-q'), tot = store.querySelector('#ch-tot');
    function draw(){
      var term = (q.value||'').trim().toLowerCase();
      var rows = prods.filter(function(p){return !term || String(p.name).toLowerCase().indexOf(term)>=0});
      list.innerHTML = rows.length ? rows.slice(0,40).map(function(p){
        var n = cart[p.id]||0;
        return '<div class="ch-prod"><span>'+esc(p.name)+'<br><small style="color:#8fa0bb">'+egp(p.price)+' ج.م</small></span>'+
          '<span class="ch-q"><button data-m="'+esc(p.id)+'">−</button><b id="cq'+esc(p.id)+'">'+n+'</b><button data-p="'+esc(p.id)+'">+</button></span></div>';
      }).join('') : '<div class="ch-row"><span>مفيش نتائج.</span></div>';
      var t = Object.keys(cart).reduce(function(s,id){var p=prods.filter(function(x){return x.id===id})[0];return s+(p?Number(p.price||0)*cart[id]:0)},0);
      tot.textContent = egp(t)+' ج.م';
    }
    list.addEventListener('click', function(e){
      var b = e.target.closest('button'); if (!b) return;
      var id = b.dataset.p || b.dataset.m; if (!id) return;
      cart[id] = Math.max(0, (cart[id]||0) + (b.dataset.p?1:-1));
      var n = document.getElementById('cq'+id); if (n) n.textContent = cart[id];
      draw();
    });
    q.addEventListener('input', draw);
    store.querySelector('#ch-openstore').onclick = function(){ location.href = './customer-store.html' };
    store.querySelector('#ch-send').onclick = async function(){
      var btn = this, m = store.querySelector('#ch-m');
      var lines = Object.keys(cart).filter(function(k){return cart[k]>0}).map(function(k){return {product:k, quantity:cart[k]}});
      if (!lines.length) { m.className='ch-msg err'; m.textContent='اختار صنف الأول.'; return }
      var nm2=((store.querySelector('#ch-name')||{}).value||'').trim()||String(me.name||'').trim();
      var ph2=((store.querySelector('#ch-phone')||{}).value||'').trim()||((me.phone&&String(me.phone).trim()!=='unknown')?String(me.phone).trim():'');
      if(!nm2){ m.className='ch-msg err'; m.textContent='اكتب الاسم الأول.'; return }
      if(!okPhone(ph2)){ m.className='ch-msg err'; m.textContent='اكتب رقم هاتف صحيح (مثال 01012345678).'; try{(store.querySelector('#ch-phone')||{}).focus()}catch(e){} return }
      btn.disabled = true; m.className='ch-msg'; m.textContent='جارٍ الإرسال…';
      try {
        var r = await rpc('catalog_order_create', {p_lines:lines, p_name:nm2, p_phone:ph2, p_note:store.querySelector('#ch-note').value});
        m.className='ch-msg'; m.textContent = 'تم إرسال الطلب، هيتراجع قريبًا · ' + String(r.number||'').slice(0,14);
        cart = {}; draw();
      } catch(e) { m.className='ch-msg err'; m.textContent = 'تعذر الإرسال: ' + friendlyErr(e); btn.disabled = false }
    };
    draw();

    // print request
    var byCode = function(c){ return prods.filter(function(p){ return String(p.code||'').toUpperCase()===c })[0] };
    var P = function(re){ return prods.filter(function(p){ return re.test(String(p.name)) })[0] };
    var svc = {a4s:byCode('PRNA4S')||P(/A4[^]*وش واحد/), a4d:byCode('PRNA4D')||P(/A4[^]*وش وضهر/), a5s:byCode('PRNA5S')||P(/A5[^]*وش واحد/), a5d:byCode('PRNA5D')||P(/A5[^]*وش وضهر/)};
    var pr = el('<div class="ch-sec"><h2>طلب طباعة</h2>'+'<input class="ch-in" id="ch-pname" placeholder="الاسم">'+'<input class="ch-in" id="ch-pphone" placeholder="رقم الهاتف" inputmode="tel">'+
      '<select class="ch-in" id="ch-size"><option value="A4">A4</option><option value="A5">A5</option></select>'+
      '<select class="ch-in" id="ch-mode"><option value="s">وش واحد (1.00 ج للورقة)</option><option value="d">وش وضهر (1.50 ج للورقة، وآخر ورقة فردية تتحسب وش)</option></select>'+
      '<input class="ch-in" id="ch-pages" placeholder="عدد الصفحات" inputmode="numeric">'+
      '<select class="ch-in" id="ch-paper"><option>ورق أبيض 80 جم</option><option>ورق ملون</option><option>كوشيه</option></select>'+
      '<input class="ch-in" id="ch-pnote" placeholder="تفاصيل الطباعة (اختياري)">'+
      '<div class="ch-row" style="border:0;font-weight:700"><span>الإجمالي</span><span id="ch-ptot">0.00 ج.م</span></div>'+
      '<button class="ch-btn" id="ch-psend">إرسال طلب الطباعة</button>'+
      '<div class="ch-msg" id="ch-pm"></div></div>');
    box.appendChild(pr);
    var q2 = function(id){ return pr.querySelector(id) };
    try{ q2('#ch-pname').value = (me.name||''); q2('#ch-pphone').value = (me.phone&&String(me.phone).trim()!=='unknown')?String(me.phone).trim():''; }catch(e){}
    function priceOf(size, mode, pages){
      var one = 100, dbl = 150;
      if (mode === 's') return pages * one;
      var full = Math.floor(pages/2), odd = pages % 2;
      return full*dbl + (odd?one:0);
    }
    function drawP(){
      var n = parseInt(q2('#ch-pages').value||'0',10) || 0;
      q2('#ch-ptot').textContent = egp(priceOf(q2('#ch-size').value, q2('#ch-mode').value, n)) + ' ج.م';
    }
    q2('#ch-pages').addEventListener('input', drawP);
    q2('#ch-size').addEventListener('change', drawP);
    q2('#ch-mode').addEventListener('change', drawP);
    drawP();
    for (var k in svc) { svc[k] = svc[k] && svc[k].id }
    if (!svc.a4s || !svc.a4d) {
      q2('#ch-psend').disabled = true;
      q2('#ch-pm').className = 'ch-msg err';
      q2('#ch-pm').textContent = 'أصناف خدمة الطباعة مش موجودة في المنتجات.';
    } else {
      q2('#ch-psend').onclick = async function(){
        var b2 = this, m2 = q2('#ch-pm');
        var pages = parseInt(q2('#ch-pages').value||'0',10) || 0;
        var size = q2('#ch-size').value, mode = q2('#ch-mode').value;
        if (pages < 1) { m2.className='ch-msg err'; m2.textContent='اكتب عدد الصفحات.'; return }
        var sId = size==='A4'?svc.a4s:svc.a5s, dId = size==='A4'?svc.a4d:svc.a5d;
        var lines = [];
        if (mode === 's') { lines.push({product:sId, quantity:pages}) }
        else {
          var full = Math.floor(pages/2), odd = pages % 2;
          if (full) lines.push({product:dId, quantity:full});
          if (odd) lines.push({product:sId, quantity:1});
        }
        window.__lastLines = JSON.parse(JSON.stringify(lines)); b2.disabled = true; m2.className='ch-msg'; m2.textContent='جارٍ الإرسال…';
        var note = 'طلب طباعة · '+size+' · '+(mode==='d'?'وش وضهر':'وش واحد')+' · '+pages+' صفحة · '+q2('#ch-paper').value + (q2('#ch-pnote').value?' · '+q2('#ch-pnote').value:'');
        var nm=(q2('#ch-pname').value||'').trim()||String(me.name||'').trim()||((store.querySelector('#ch-name')||{}).value||'').trim();
        var ph=(q2('#ch-pphone').value||'').trim()||((me.phone&&String(me.phone).trim()!=='unknown')?String(me.phone).trim():'')||((store.querySelector('#ch-phone')||{}).value||'').trim();
        if(!nm){ m2.className='ch-msg err'; m2.textContent='اكتب الاسم الأول.'; b2.disabled=false; return }
        if(!okPhone(ph)){ m2.className='ch-msg err'; m2.textContent='اكتب رقم هاتف صحيح (مثال 01012345678).'; try{q2('#ch-pphone').focus()}catch(e){} b2.disabled=false; return }
        try {
          var r2 = await rpc('catalog_order_create', {p_lines:lines, p_name:nm, p_phone:ph, p_note:note});
          m2.className='ch-msg'; m2.textContent = 'تم إرسال طلب الطباعة · ' + String(r2.number||'').slice(0,14) + ' · ' + egp(priceOf(size,mode,pages)) + ' ج.م';
        } catch(e) { m2.className='ch-msg err'; m2.textContent = 'تعذر الإرسال: ' + friendlyErr(e); b2.disabled = false }
      };
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){setTimeout(boot, 2500)});
  else setTimeout(boot, 2500);
  setTimeout(boot, 6000);
})();

/* تنبيه: تسليم طلب مش مربوط بعميل */
(function () {
  if (window.__ofHint) return; window.__ofHint = 1;
  function hintBox(btn, msg) {
    var cur = document.querySelector('#a-order-current') || document;
    var h = cur.querySelector('#ch-of-hint');
    if (!h) {
      h = document.createElement('p'); h.id = 'ch-of-hint';
      h.style.cssText = 'margin:10px 0;padding:10px 12px;border:1px solid #d9a441;border-radius:10px;background:#3a2c07;color:#f3e9c6;font-size:14px;line-height:1.7';
      btn.insertAdjacentElement('afterend', h);
    }
    h.textContent = msg;
  }
  function clearHint() {
    var h = document.querySelector('#ch-of-hint'); if (h) h.remove();
  }
  function noCustomer() {
    var cur = document.querySelector('#a-order-current'); if (!cur) return false;
    if (/مفيش عميل بنفس رقم الطلب/.test(cur.textContent || '')) return true;
    var sels = cur.querySelectorAll('select');
    for (var i = 0; i < sels.length; i++) {
      var s = sels[i];
      if (s.id && s.id.indexOf('of-account') === 0) continue;
      if (s.options.length > 1 && s.value === '') return true;
    }
    return false;
  }
  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('[data-of="deliver"]') : null;
    if (!btn) { if (e.target && e.target.closest && e.target.closest('#a-order-current')) setTimeout(function(){ if(!noCustomer()) clearHint() }, 50); return }
    if (noCustomer()) {
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
      hintBox(btn, 'اربط الطلب بعميل الأول، بعد كده أكد التسليم.');
    } else clearHint();
  }, true);
})();
