/* Camada de dados. Hoje: JSON em /data + LocalStorage (testes).
   Futuro: troque as funções load/write por chamadas a uma API (Cloudflare Workers + banco). */
(function () {
  var RO = window.RO;
  var K = { products: 'ro360:products', categories: 'ro360:categories', banners: 'ro360:banners', clicks: 'ro360:clicks' };
  var FILES = { products: 'data/products.json', categories: 'data/categories.json', banners: 'data/banners.json' };
  var mem = {}, failed = false;
  function read(k) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  async function load(name) {
    var saved = read(K[name]);
    if (saved) return saved;
    try {
      var r = await fetch(FILES[name], { cache: 'no-cache' });
      if (!r.ok) throw new Error(r.status);
      return await r.json();
    } catch (e) { failed = true; return []; }
  }
  RO.store = {
    init: async function () { for (var n in FILES) mem[n] = await load(n); return !failed; },
    get: function (n) { return mem[n]; },
    set: function (n, v) {
      mem[n] = v;
      var ok = write(K[n], v);
      if (!ok) RO.toast('Armazenamento do navegador cheio. Use imagens menores ou exporte e limpe dados.', 'error');
      return ok;
    },
    clicks: function () { return read(K.clicks) || {}; },
    addClick: function (id) { var c = read(K.clicks) || {}; c[id] = (c[id] || 0) + 1; write(K.clicks, c); },
    resetClicks: function () { try { localStorage.removeItem(K.clicks); } catch (e) {} },
    resetAll: function () { Object.keys(K).forEach(function (k) { try { localStorage.removeItem(K[k]); } catch (e) {} }); },
    failed: function () { return failed; }
  };
})();
