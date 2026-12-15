(function () {
  var RO = (window.RO = window.RO || {});
  RO.sections = [
    { id: 'superofertas', name: 'Superofertas', icon: 'bolt' },
    { id: 'cupons', name: 'Cupons', icon: 'ticket' },
    { id: 'dia', name: 'Ofertas do dia', icon: 'sun' },
    { id: 'vendidos', name: 'Mais vendidos', icon: 'fire' },
    { id: 'achadinhos', name: 'Achadinhos', icon: 'gem' }
  ];
  var MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  RO.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return MAP[c]; }); };
  RO.norm = function (s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); };
  var fmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  RO.money = function (n) { return fmt.format(n); };
  RO.parsePrice = function (v) {
    if (typeof v === 'number') return v;
    var s = String(v || '').replace(/[^\d.,]/g, '');
    if (!s) return NaN;
    if (s.indexOf(',') > -1) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    return parseFloat(s);
  };
  RO.discount = function (old, price) { return old && price && old > price ? Math.round((1 - price / old) * 100) : 0; };
  RO.uid = function () { return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); };
  RO.isHttp = function (u) { try { var x = new URL(u); return x.protocol === 'http:' || x.protocol === 'https:'; } catch (e) { return false; } };
  RO.debounce = function (fn, ms) { var t; return function () { var a = arguments, c = this; clearTimeout(t); t = setTimeout(function () { fn.apply(c, a); }, ms); }; };
  RO.hydrate = function (root) {
    (root || document).querySelectorAll('[data-icon]').forEach(function (el) { el.innerHTML = RO.icon(el.dataset.icon, +el.dataset.size || 20); });
  };
  RO.toast = function (msg, type) {
    var box = document.getElementById('toasts');
    if (!box) return;
    var t = document.createElement('div');
    t.className = 'toast ' + (type || 'ok');
    t.textContent = msg;
    box.appendChild(t);
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 300); }, 3800);
  };
})();
