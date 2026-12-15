(function () {
  var RO = window.RO;
  function deptName(depts, id) { var d = (depts || []).find(function (x) { return x.id === id; }); return d ? d.name : ''; }
  RO.search = {
    run: function (list, s, depts) {
      var out = list.slice();
      if (s.section) out = out.filter(function (p) { return (p.tags || []).indexOf(s.section) > -1; });
      if (s.dept) out = out.filter(function (p) { return p.dept === s.dept; });
      if (s.cat) out = out.filter(function (p) { return p.category === s.cat; });
      if (isFinite(s.min)) out = out.filter(function (p) { return p.price >= s.min; });
      if (isFinite(s.max)) out = out.filter(function (p) { return p.price <= s.max; });
      var tokens = RO.norm(s.q).split(/\s+/).filter(Boolean);
      if (tokens.length) {
        out = out.filter(function (p) {
          var hay = RO.norm(p.name + ' ' + p.category + ' ' + deptName(depts, p.dept));
          return tokens.every(function (t) { return hay.indexOf(t) > -1; });
        });
      }
      var off = function (p) { return RO.discount(p.oldPrice, p.price); };
      var rel = function (p) { var n = RO.norm(p.name); return (p.featured ? 2 : 0) + off(p) / 100 + (tokens.length && n.indexOf(tokens[0]) === 0 ? 1 : 0); };
      var by = { desconto: function (a, b) { return off(b) - off(a); }, menor: function (a, b) { return a.price - b.price; }, maior: function (a, b) { return b.price - a.price; } }[s.sort] || function (a, b) { return rel(b) - rel(a); };
      return out.sort(by);
    },
    suggest: function (q, list, depts) {
      var t = RO.norm(q); if (t.length < 2) return [];
      var items = [], seen = {};
      list.forEach(function (p) { if (RO.norm(p.name).indexOf(t) > -1 && items.length < 5) items.push({ type: 'product', label: p.name, value: p.name }); });
      (depts || []).forEach(function (d) {
        if (RO.norm(d.name).indexOf(t) > -1) items.push({ type: 'dept', label: d.name, value: d.id });
        (d.categories || []).forEach(function (c) { if (RO.norm(c).indexOf(t) > -1 && !seen[c]) { seen[c] = 1; items.push({ type: 'cat', label: c, value: c, dept: d.id }); } });
      });
      return items.slice(0, 8);
    }
  };
})();
