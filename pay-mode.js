/* Cashier payment mode: دفع كامل / دفع جزء / آجل.
   Overlay only: the app bundle is untouched. «آجل» just sets the paid amounts to zero,
   so the remainder lands on the selected customer exactly as it already does today. */
(function () {
  if (window.__payMode) return 'already';
  window.__payMode = 1;
  var CSS = '#pm-bar{display:flex;gap:8px;margin:0 0 10px;grid-column:1/-1}' +
    '#pm-bar button{flex:1;min-height:44px;padding:8px 6px;border-radius:12px;border:1px solid #2b3550;background:transparent;color:inherit;font:inherit;font-weight:600}' +
    '#pm-bar button.on{background:#E9BD72;color:#1b1405;border-color:#E9BD72}' +
    '#pm-note{margin:0 0 8px;font-size:12px;line-height:1.7;color:#E9BD72;grid-column:1/-1}';
  function ensure() {
    var pay = document.getElementById('e-payments');
    if (!pay || !pay.parentNode) return false;
    if (document.getElementById('pm-bar')) return true;
    if (!document.getElementById('pm-css')) {
      var st = document.createElement('style'); st.id = 'pm-css'; st.textContent = CSS;
      (document.head || document.documentElement).appendChild(st);
    }
    var bar = document.createElement('div'); bar.id = 'pm-bar';
    bar.innerHTML = '<button type="button" data-pm="full">دفع كامل</button>' +
      '<button type="button" data-pm="part">دفع جزء</button>' +
      '<button type="button" data-pm="credit">آجل</button>';
    var note = document.createElement('p'); note.id = 'pm-note'; note.hidden = true;
    note.textContent = 'آجل: المدفوع صفر، والباقي كله هيتسجل دين على العميل المختار.';
    pay.parentNode.insertBefore(note, pay);
    pay.parentNode.insertBefore(bar, note);
    var first = bar.querySelector('button[data-pm="full"]');
    if (first) first.classList.add('on');
    bar.__mode = 'full';
    function sync() {
      note.hidden = bar.__mode !== 'credit';
    }
    bar.__sync = sync;
    bar.onclick = function (e) {
      var b = e.target.closest ? e.target.closest('button[data-pm]') : null;
      if (!b) return;
      var mode = b.getAttribute('data-pm');
      bar.__mode = mode;
      [].forEach.call(bar.querySelectorAll('button'), function (x) { x.classList.toggle('on', x === b); });
      var paid = ['cash', 'wallet', 'bank'].map(function (m) { return document.getElementById('e-paid-' + m); }).filter(Boolean);
      if (mode === 'credit') {
        paid.forEach(function (i) {
          i.value = '0.00';
          i.dispatchEvent(new Event('input', { bubbles: true }));
          i.dispatchEvent(new Event('change', { bubbles: true }));
        });
        if (bar.__sync) bar.__sync();
      } else if (mode === 'full') {
        var ex = document.getElementById('e-exact');
        if (ex) ex.click();
        if (bar.__sync) bar.__sync();
      } else {
        if (bar.__sync) bar.__sync();
      }
    };
    return true;
  }
  window.__payModeEnsure = ensure;
  document.addEventListener('change', function (e) {
    if (e.target && e.target.id === 'e-customer') {
      var bar = document.getElementById('pm-bar');
      if (bar && bar.__sync) bar.__sync();
    }
  }, true);
  try {
    var mo = new MutationObserver(function () { ensure(); });
    mo.observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) {}
  ensure();
  return 'ok';
})();

/* طباعة الفاتورة: كل الفاتورة على صفحة A4 واحدة (الأنماط في invoice-onepage.css). */
(function () {
  if (document.getElementById('onepage-css')) return;
  var l = document.createElement('link');
  l.id = 'onepage-css';
  l.rel = 'stylesheet';
  l.href = './invoice-onepage.css';
  (document.head || document.documentElement).appendChild(l);
})();
