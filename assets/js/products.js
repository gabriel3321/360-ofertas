(function () {
  var RO = window.RO, esc = RO.esc;
  var REL = 'noopener noreferrer sponsored nofollow';
  RO.products = {
    visible: function (list) { return (list || []).filter(function (p) { return p.status === 'published' && p.active !== false; }); },
    card: function (p) {
      var off = RO.discount(p.oldPrice, p.price), href = esc(p.link), name = esc(p.name);
      var img = esc(p.image || 'assets/images/placeholder.svg');
      return '<article class="card" data-id="' + esc(p.id) + '">' +
        '<a class="card-img" href="' + href + '" target="_blank" rel="' + REL + '" data-go="' + esc(p.id) + '" tabindex="-1" aria-hidden="true">' +
        '<img src="' + img + '" alt="' + name + '" loading="lazy" decoding="async" width="400" height="400">' +
        (off ? '<span class="badge-off">-' + off + '%</span>' : '') + (p.demo ? '<span class="badge-test">Teste</span>' : '') + '</a>' +
        '<div class="card-body"><h3 class="card-name">' + name + '</h3>' +
        '<div class="prices">' + (off ? '<s class="old"><span class="sr">Preço anterior </span>' + RO.money(p.oldPrice) + '</s>' : '') +
        '<strong class="now"><span class="sr">Preço promocional </span>' + RO.money(p.price) + '</strong></div>' +
        '<a class="btn btn-yellow" href="' + href + '" target="_blank" rel="' + REL + '" data-go="' + esc(p.id) + '">Ver produto na loja<span class="sr"> — ' + name + '</span></a></div></article>';
    },
    skeleton: function (n) { return new Array(n + 1).join('<div class="card sk" aria-hidden="true"><div class="card-img"></div><div class="card-body"><i></i><i class="s"></i><b></b></div></div>'); }
  };
  function track(e) { var a = e.target.closest && e.target.closest('[data-go]'); if (a) RO.store.addClick(a.dataset.go); }
  document.addEventListener('click', track);
  document.addEventListener('auxclick', track);
})();
