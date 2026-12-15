/* Painel administrativo experimental — dados salvos apenas no LocalStorage deste navegador. */
(function () {
  'use strict';
  var RO = window.RO, esc = RO.esc;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var SESSION = 'ro360:admin';
  var view = $('#view'), titleEl = $('#viewTitle'), actionsEl = $('#topActions');
  var currentPicker = null;
  var ICON_LABEL = { car: 'Carro', tv: 'TV', laptop: 'Notebook', phone: 'Celular', washer: 'Eletrodoméstico', house: 'Casa', shirt: 'Roupa', sparkle: 'Brilho', wrench: 'Ferramenta', ball: 'Esporte', paw: 'Pet', tag: 'Etiqueta', gem: 'Joia' };

  var P = function () { return RO.store.get('products') || []; };
  var D = function () { return RO.store.get('categories') || []; };
  var B = function () { return RO.store.get('banners') || []; };
  var deptName = function (id) { var d = D().find(function (x) { return x.id === id; }); return d ? d.name : '—'; };
  var sectionName = function (id) { return (RO.sections.find(function (s) { return s.id === id; }) || {}).name || id; };
  var fmtPrice = function (n) { return String(n).replace('.', ','); };

  /* ---------- utilitários ---------- */
  function ask(title, msg, ok) {
    return new Promise(function (res) {
      var d = $('#confirmDlg'); $('#cTitle').textContent = title; $('#cMsg').textContent = msg; $('#cOk').textContent = ok || 'Confirmar';
      d.returnValue = ''; d.onclose = function () { res(d.returnValue === 'yes'); }; d.showModal();
    });
  }
  function download(name, obj) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1500);
  }
  function setHead(t, html) { titleEl.textContent = t; document.title = t + ' — Painel de teste'; actionsEl.innerHTML = html ? '<div class="top-actions">' + html + '</div>' : ''; }
  function E(f, n) { return f.elements.namedItem(n); }
  function slug(s) { return RO.norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item'; }
  function updateProduct(id, patch) { RO.store.set('products', P().map(function (p) { return p.id === id ? Object.assign({}, p, patch) : p; })); }
  function bars(items, empty) {
    if (!items.length) return '<p class="empty-s">' + empty + '</p>';
    var max = Math.max.apply(null, items.map(function (i) { return i.value; })) || 1;
    return '<ul class="bars">' + items.map(function (i) { return '<li><span>' + esc(i.label) + '</span><b>' + i.value + '</b><div class="bar"><i style="width:' + Math.max(4, i.value / max * 100) + '%"></i></div></li>'; }).join('') + '</ul>';
  }

  /* ---------- imagem: arquivo, URL e Ctrl+V ---------- */
  function loadImg(src, cors) {
    return new Promise(function (res, rej) {
      var i = new Image(); if (cors) i.crossOrigin = 'anonymous';
      i.onload = function () { res(i); }; i.onerror = function () { rej(new Error('img')); }; i.src = src;
    });
  }
  function toData(img, maxSide, q) {
    var w0 = img.naturalWidth || 800, h0 = img.naturalHeight || 800, r = Math.min(1, maxSide / Math.max(w0, h0));
    var c = document.createElement('canvas'); c.width = Math.round(w0 * r); c.height = Math.round(h0 * r);
    var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', q);
  }
  async function fromFile(file, o) {
    if (!file || file.type.indexOf('image/') !== 0) throw new Error('Escolha um arquivo de imagem (JPG, PNG, WebP…).');
    if (file.size > 15 * 1024 * 1024) throw new Error('Imagem muito grande (máximo 15 MB).');
    var url = URL.createObjectURL(file);
    try { return toData(await loadImg(url), o.maxSide, 0.82); }
    catch (e) { throw new Error('Não foi possível ler essa imagem.'); }
    finally { URL.revokeObjectURL(url); }
  }
  async function fromURL(u, o) {
    if (!RO.isHttp(u)) throw new Error('Informe uma URL completa que comece com http:// ou https://.');
    try { return toData(await loadImg(u, true), o.maxSide, 0.82); }
    catch (e) {
      try { await loadImg(u, false); RO.toast('Usando a URL original (o site da imagem não permite compressão). Ela pode deixar de carregar se for removida de lá.'); return u; }
      catch (e2) { throw new Error('Não foi possível carregar uma imagem dessa URL.'); }
    }
  }
  function picker(box, o) {
    var st = { value: o.value || '' };
    box.innerHTML = '<div class="pick"><div class="pick-prev' + (o.wide ? ' wide' : '') + '"></div><p class="meta"></p><div class="pick-act"><label class="btn btn-ghost"><span class="fl">Escolher arquivo</span><input type="file" accept="image/*" hidden></label><button type="button" class="btn btn-ghost" data-rm>Remover</button></div>' +
      '<div class="pick-url"><input type="url" placeholder="Ou cole a URL de uma imagem (https://…)" aria-label="URL da imagem"><button type="button" class="btn btn-ghost" data-url>Usar URL</button></div>' +
      '<p class="hint">Dica: copie uma imagem e pressione <strong>Ctrl+V</strong> nesta página. Também dá para arrastar o arquivo até aqui. Cada item tem uma única fotografia.</p></div>';
    var root = $('.pick', box), prev = $('.pick-prev', box);
    function paint() {
      prev.innerHTML = st.value ? '<img alt="Pré-visualização da imagem" src="' + esc(st.value) + '">' : '<span>Nenhuma imagem ainda</span>';
      $('.meta', box).textContent = st.value ? (st.value.indexOf('data:') === 0 ? 'Imagem comprimida, cerca de ' + Math.round(st.value.length * 0.75 / 1024) + ' KB' : 'Imagem por URL externa') : '';
      $('.fl', box).textContent = st.value ? 'Substituir arquivo' : 'Escolher arquivo';
      $('[data-rm]', box).hidden = !st.value;
    }
    async function set(fn) {
      try { st.value = await fn(); paint(); o.onChange(st.value); } catch (e) { RO.toast(e.message, 'error'); }
    }
    var api = { file: function (f) { return set(function () { return fromFile(f, o); }); }, url: function (u) { return set(function () { return fromURL(u, o); }); }, get: function () { return st.value; } };
    $('input[type=file]', box).onchange = function () { if (this.files[0]) api.file(this.files[0]); this.value = ''; };
    $('[data-url]', box).onclick = function () { api.url($('.pick-url input', box).value.trim()); };
    $('[data-rm]', box).onclick = function () { st.value = ''; paint(); o.onChange(''); };
    root.addEventListener('dragover', function (e) { e.preventDefault(); root.classList.add('drag'); });
    root.addEventListener('dragleave', function () { root.classList.remove('drag'); });
    root.addEventListener('drop', function (e) { e.preventDefault(); root.classList.remove('drag'); var f = e.dataTransfer.files[0]; if (f) api.file(f); });
    paint(); currentPicker = api; return api;
  }
  document.addEventListener('paste', function (e) {
    if (!currentPicker || !e.clipboardData) return;
    var items = [].slice.call(e.clipboardData.items || []);
    var img = items.filter(function (i) { return i.type.indexOf('image/') === 0; })[0];
    if (img) { e.preventDefault(); currentPicker.file(img.getAsFile()); return; }
    var t = (e.clipboardData.getData('text') || '').trim();
    if (RO.isHttp(t) && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) { e.preventDefault(); currentPicker.url(t); }
  });

  /* ---------- dashboard ---------- */
  function vDash() {
    setHead('Dashboard', '<a class="btn btn-yellow" href="#/produto/novo">' + RO.icon('plus', 18) + 'Novo produto</a>');
    var p = P(), clicks = RO.store.clicks(), total = 0;
    var top = p.map(function (x) { var c = clicks[x.id] || 0; total += c; return { label: x.name, value: c }; }).filter(function (x) { return x.value > 0; }).sort(function (a, b) { return b.value - a.value; }).slice(0, 6);
    var byDept = {};
    p.forEach(function (x) { if (clicks[x.id]) byDept[x.dept] = (byDept[x.dept] || 0) + clicks[x.id]; });
    var deptItems = Object.keys(byDept).map(function (k) { return { label: deptName(k), value: byDept[k] }; }).sort(function (a, b) { return b.value - a.value; });
    var k = function (l, v) { return '<div class="kpi"><span>' + l + '</span><b>' + v + '</b></div>'; };
    view.innerHTML = '<div class="kpis">' + k('Produtos', p.length) + k('Publicados', p.filter(function (x) { return x.status === 'published'; }).length) + k('Rascunhos', p.filter(function (x) { return x.status === 'draft'; }).length) + k('Em destaque', p.filter(function (x) { return x.featured; }).length) + k('Cliques (teste)', total) + '</div>' +
      '<div class="two"><div class="panel"><h2>Produtos mais clicados</h2>' + bars(top, 'Ainda não há cliques. Abra o site neste navegador e clique em algumas ofertas.') + '</div>' +
      '<div class="panel"><h2>Cliques por departamento</h2>' + bars(deptItems, 'Sem dados por enquanto.') + '</div></div>' +
      '<div class="panel"><h2>Sobre as estatísticas</h2><p class="empty-s">Os cliques são contados no LocalStorage do navegador onde o site foi aberto, apenas para testar a interface. Métricas reais de acesso e conversão virão com a integração futura (Cloudflare).</p><div class="row-btns" style="margin-top:12px"><button class="btn btn-ghost" data-act="resetClicks">Zerar contador de cliques</button></div></div>';
  }

  /* ---------- produtos ---------- */
  var pf = { q: '', status: '', dept: '' };
  function vProducts() {
    setHead('Produtos', '<a class="btn btn-yellow" href="#/produto/novo">' + RO.icon('plus', 18) + 'Novo produto</a>');
    view.innerHTML = '<div class="filters"><label class="fld"><span>Buscar produto</span><input id="fq" type="search" placeholder="Nome ou categoria" value="' + esc(pf.q) + '"></label>' +
      '<label class="fld"><span>Situação</span><select id="fs"><option value="">Todas</option><option value="published">Publicados</option><option value="draft">Rascunhos</option><option value="inactive">Desativados</option></select></label>' +
      '<label class="fld"><span>Departamento</span><select id="fd"><option value="">Todos</option>' + D().map(function (d) { return '<option value="' + esc(d.id) + '">' + esc(d.name) + '</option>'; }).join('') + '</select></label></div>' +
      '<p class="hint" style="margin:0 0 10px">Um produto aparece no site quando está <strong>Publicado</strong> e <strong>Ativo</strong>.</p><div class="tbl-wrap" id="tbl"></div>';
    $('#fs').value = pf.status; $('#fd').value = pf.dept;
    $('#fq').oninput = RO.debounce(function () { pf.q = this.value; table(); }.bind($('#fq')), 120);
    $('#fs').onchange = function () { pf.status = this.value; table(); };
    $('#fd').onchange = function () { pf.dept = this.value; table(); };
    table();
  }
  function table() {
    var clicks = RO.store.clicks(), q = RO.norm(pf.q);
    var rows = P().filter(function (p) {
      if (pf.dept && p.dept !== pf.dept) return false;
      if (pf.status === 'published' && p.status !== 'published') return false;
      if (pf.status === 'draft' && p.status !== 'draft') return false;
      if (pf.status === 'inactive' && p.active !== false) return false;
      return !q || RO.norm(p.name + ' ' + p.category).indexOf(q) > -1;
    }).sort(function (a, b) { return (b.created || 0) - (a.created || 0); });
    $('#tbl').innerHTML = !rows.length ? '<p class="empty-s" style="padding:24px;text-align:center">Nenhum produto encontrado. <a href="#/produto/novo">Cadastrar produto</a></p>' :
      '<table><thead><tr><th>Produto</th><th>Preço</th><th>Desc.</th><th>Situação</th><th>Ativo</th><th>Cliques</th><th>Ações</th></tr></thead><tbody>' + rows.map(function (p) {
        var off = RO.discount(p.oldPrice, p.price);
        return '<tr><td><div class="t-prod"><img src="' + esc(p.image || 'assets/images/placeholder.svg') + '" alt="" loading="lazy"><span>' + esc(p.name) + '<small>' + esc(deptName(p.dept)) + ' · ' + esc(p.category) + '</small></span></div></td>' +
          '<td><strong>' + RO.money(p.price) + '</strong>' + (off ? '<br><small class="muted"><s>' + RO.money(p.oldPrice) + '</s></small>' : '') + '</td><td>' + (off ? '<span class="pill off">-' + off + '%</span>' : '—') + '</td>' +
          '<td><select class="mini" data-act="status" data-id="' + esc(p.id) + '" aria-label="Situação"><option value="published"' + (p.status === 'published' ? ' selected' : '') + '>Publicado</option><option value="draft"' + (p.status !== 'published' ? ' selected' : '') + '>Rascunho</option></select></td>' +
          '<td><label class="switch"><input type="checkbox" data-act="active" data-id="' + esc(p.id) + '"' + (p.active !== false ? ' checked' : '') + ' aria-label="Ativo"><span></span></label></td><td>' + (clicks[p.id] || 0) + '</td>' +
          '<td><div class="acts"><button type="button" class="sm' + (p.featured ? ' on' : '') + '" data-act="feat" data-id="' + esc(p.id) + '" aria-pressed="' + !!p.featured + '" aria-label="Destaque" title="Destaque">' + RO.icon('star', 18) + '</button>' +
          '<a class="sm" href="#/produto/' + esc(p.id) + '" aria-label="Editar" title="Editar">' + RO.icon('edit', 18) + '</a><button type="button" class="sm del" data-act="del" data-id="' + esc(p.id) + '" aria-label="Excluir" title="Excluir">' + RO.icon('trash', 18) + '</button></div></td></tr>';
      }).join('') + '</tbody></table>';
  }

  /* ---------- formulário de produto ---------- */
  function vForm(id) {
    var isNew = !id || id === 'novo';
    var cur = isNew ? { status: 'published', active: true, featured: false, tags: [], image: '' } : P().find(function (p) { return p.id === id; });
    if (!cur) { setHead('Produto não encontrado'); view.innerHTML = '<div class="panel"><p>Esse produto não existe mais.</p><a class="btn btn-navy" href="#/produtos">Voltar para produtos</a></div>'; return; }
    setHead(isNew ? 'Novo produto' : 'Editar produto', '<a class="btn btn-ghost" href="#/produtos">Voltar</a>');
    var depts = D(), image = cur.image || '';
    view.innerHTML = '<form class="pf" id="pform" novalidate><div class="panel"><h2>Dados do produto</h2>' +
      '<div class="stack"><label class="fld"><span>Nome do produto</span><input name="name" maxlength="120" value="' + esc(cur.name || '') + '" placeholder="Ex.: Air Fryer 4 L"><span class="err-t" data-err="name"></span></label></div>' +
      '<div class="form-grid"><label class="fld"><span>Departamento</span><select name="dept">' + depts.map(function (d) { return '<option value="' + esc(d.id) + '"' + (d.id === cur.dept ? ' selected' : '') + '>' + esc(d.name) + '</option>'; }).join('') + '</select></label>' +
      '<label class="fld"><span>Categoria</span><select name="category"></select><span class="err-t" data-err="category"></span></label></div>' +
      '<div class="form-grid"><label class="fld"><span>Preço original (opcional)</span><input name="oldPrice" inputmode="decimal" placeholder="R$ 0,00" value="' + (cur.oldPrice ? fmtPrice(cur.oldPrice) : '') + '"><span class="err-t" data-err="oldPrice"></span></label>' +
      '<label class="fld"><span>Preço promocional</span><input name="price" inputmode="decimal" placeholder="R$ 0,00" value="' + (cur.price ? fmtPrice(cur.price) : '') + '"><span class="err-t" data-err="price"></span></label></div><div class="disc" id="disc" aria-live="polite"></div>' +
      '<div class="stack" style="margin-top:12px"><label class="fld"><span>Link de afiliado</span><input name="link" type="url" placeholder="https://…" value="' + esc(cur.link || '') + '"><span class="err-t" data-err="link"></span></label></div>' +
      '<div class="form-grid"><label class="fld"><span>Situação</span><select name="status"><option value="published"' + (cur.status === 'published' ? ' selected' : '') + '>Publicado</option><option value="draft"' + (cur.status === 'draft' ? ' selected' : '') + '>Rascunho</option></select></label>' +
      '<div><label class="check"><input type="checkbox" name="featured"' + (cur.featured ? ' checked' : '') + '> Produto em destaque</label><label class="check"><input type="checkbox" name="active"' + (cur.active !== false ? ' checked' : '') + '> Ativo no site</label></div></div>' +
      '<fieldset><legend>Seções do site (opcional)</legend><div class="checks">' + RO.sections.map(function (s) { return '<label class="check"><input type="checkbox" name="tag" value="' + s.id + '"' + ((cur.tags || []).indexOf(s.id) > -1 ? ' checked' : '') + '> ' + esc(s.name) + '</label>'; }).join('') + '</div></fieldset>' +
      '<div class="form-actions"><button class="btn btn-navy" type="submit">' + RO.icon('check', 18) + 'Salvar produto</button><a class="btn btn-ghost" href="#/produtos">Cancelar</a></div></div>' +
      '<div><div class="panel"><h2>Fotografia</h2><div id="pick"></div><span class="err-t" data-err="image" style="color:var(--red);font-weight:600;font-size:13px"></span></div><div class="panel"><h2>Pré-visualização</h2><div class="live" id="live"></div></div></div></form>';
    var f = $('#pform');
    function fillCats(keep) {
      var d = depts.find(function (x) { return x.id === E(f,'dept').value; }), list = (d ? d.categories : []).slice();
      if (keep && list.indexOf(keep) < 0) list.push(keep);
      E(f,'category').innerHTML = list.map(function (c) { return '<option' + (c === keep ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('');
    }
    function vals() {
      var price = RO.parsePrice(E(f,'price').value), old = E(f,'oldPrice').value.trim() ? RO.parsePrice(E(f,'oldPrice').value) : null;
      return { name: E(f,'name').value.trim(), dept: E(f,'dept').value, category: E(f,'category').value, price: price, oldPrice: old, link: E(f,'link').value.trim(), status: E(f,'status').value, featured: E(f,'featured').checked, active: E(f,'active').checked, tags: $$('[name=tag]:checked', f).map(function (c) { return c.value; }), image: image };
    }
    function live() {
      var v = vals(), off = RO.discount(v.oldPrice, v.price);
      $('#disc').textContent = off ? 'Desconto calculado: ' + off + '%' : '';
      $('#live').innerHTML = RO.products.card({ id: 'x', name: v.name || 'Nome do produto', price: isFinite(v.price) ? v.price : 0, oldPrice: isFinite(v.oldPrice) ? v.oldPrice : null, image: image, link: '#' });
    }
    fillCats(cur.category); live();
    picker($('#pick'), { value: image, maxSide: 900, onChange: function (v) { image = v; live(); } });
    E(f,'dept').onchange = function () { fillCats(); live(); };
    f.addEventListener('input', live);
    f.onsubmit = function (e) {
      e.preventDefault();
      var v = vals(), err = {};
      $$('[data-err]', f).forEach(function (s) { s.textContent = ''; });
      if (v.name.length < 3) err.name = 'Informe o nome do produto (mínimo 3 letras).';
      if (!v.category) err.category = 'Escolha uma categoria. Cadastre novas em Categorias.';
      if (!isFinite(v.price) || v.price <= 0) err.price = 'Informe o preço promocional.';
      if (v.oldPrice !== null && (!isFinite(v.oldPrice) || (isFinite(v.price) && v.oldPrice <= v.price))) err.oldPrice = 'O preço original deve ser maior que o promocional.';
      if (!RO.isHttp(v.link)) err.link = 'Cole o link de afiliado completo (https://…).';
      if (v.status === 'published' && !v.image) err.image = 'Adicione uma fotografia para publicar, ou salve como rascunho.';
      var keys = Object.keys(err);
      if (keys.length) { keys.forEach(function (k) { $('[data-err=' + k + ']', f).textContent = err[k]; }); RO.toast('Revise os campos destacados.', 'error'); var first = E(f,keys[0]); if (first && first.focus) first.focus(); return; }
      var obj = Object.assign({}, cur, v);
      if (isNew) { obj.id = RO.uid(); obj.created = Date.now(); obj.demo = false; RO.store.set('products', P().concat([obj])); }
      else RO.store.set('products', P().map(function (p) { return p.id === cur.id ? obj : p; }));
      RO.toast(v.status === 'published' ? 'Produto publicado.' : 'Rascunho salvo.');
      location.hash = '#/produtos';
    };
  }

  /* ---------- categorias ---------- */
  function vCats() {
    setHead('Categorias');
    var depts = D(), iconOpts = function (sel) { return RO.deptIcons.map(function (i) { return '<option value="' + i + '"' + (i === sel ? ' selected' : '') + '>' + ICON_LABEL[i] + '</option>'; }).join(''); };
    view.innerHTML = '<div class="panel"><h2>Novo departamento</h2><form class="inline" id="newDept"><input name="name" placeholder="Nome do departamento" maxlength="40" required aria-label="Nome do departamento"><select name="icon" aria-label="Ícone">' + iconOpts('tag') + '</select><button class="btn btn-navy" type="submit">Adicionar</button></form></div>' +
      depts.map(function (d) {
        return '<div class="dep" data-dep="' + esc(d.id) + '"><div class="dep-top"><span class="dep-ico">' + RO.icon(d.icon, 22) + '</span><input value="' + esc(d.name) + '" data-act="dname" aria-label="Nome do departamento" maxlength="40"><select data-act="dicon" aria-label="Ícone">' + iconOpts(d.icon) + '</select><button type="button" class="sm del" data-act="ddel" aria-label="Excluir departamento">' + RO.icon('trash', 18) + '</button></div>' +
          '<div class="tagc">' + (d.categories || []).map(function (c) { return '<span class="chip">' + esc(c) + '<button type="button" class="icon-btn" style="width:26px;height:26px" data-act="crm" data-cat="' + esc(c) + '" aria-label="Remover categoria ' + esc(c) + '">' + RO.icon('close', 14) + '</button></span>'; }).join('') + '</div>' +
          '<form class="inline" data-act="cadd"><input name="cat" placeholder="Nova categoria" maxlength="40" required aria-label="Nova categoria em ' + esc(d.name) + '"><button class="btn btn-ghost" type="submit">Adicionar categoria</button></form></div>';
      }).join('');
  }
  function saveDepts(fn) { RO.store.set('categories', fn(D().map(function (d) { return Object.assign({}, d, { categories: (d.categories || []).slice() }); }))); }

  /* ---------- banners ---------- */
  var bEdit = null, bImg = '';
  function vBanners() {
    setHead('Banners', '<button type="button" class="btn btn-yellow" data-act="bnew">' + RO.icon('plus', 18) + 'Novo banner</button>');
    var list = B();
    view.innerHTML = '<p class="hint" style="margin:0 0 12px">Os banners ativos aparecem no carrossel da página inicial, na ordem abaixo.</p>' + (!list.length ? '<div class="panel"><p class="empty-s">Nenhum banner cadastrado. Sem banners, o carrossel fica oculto.</p></div>' :
      '<div class="cards-b">' + list.map(function (b, i) {
        return '<div class="bn"><img src="' + esc(b.image) + '" alt=""><div><h3>' + esc(b.title) + '</h3><p>' + esc(b.subtitle || '') + '</p></div><div class="bn-row"><label class="check"><span class="switch"><input type="checkbox" data-act="bactive" data-id="' + esc(b.id) + '"' + (b.active !== false ? ' checked' : '') + '><span></span></span> Ativo</label>' +
          '<span style="margin-left:auto" class="acts"><button type="button" class="sm" data-act="bup" data-id="' + esc(b.id) + '" aria-label="Mover para cima"' + (i === 0 ? ' disabled' : '') + '>' + RO.icon('up', 18) + '</button><button type="button" class="sm" data-act="bdown" data-id="' + esc(b.id) + '" aria-label="Mover para baixo"' + (i === list.length - 1 ? ' disabled' : '') + '>' + RO.icon('chevron', 18) + '</button>' +
          '<button type="button" class="sm" data-act="bedit" data-id="' + esc(b.id) + '" aria-label="Editar banner">' + RO.icon('edit', 18) + '</button><button type="button" class="sm del" data-act="bdel" data-id="' + esc(b.id) + '" aria-label="Excluir banner">' + RO.icon('trash', 18) + '</button></span></div></div>';
      }).join('') + '</div>');
  }
  function openBanner(b) {
    bEdit = b || null; bImg = b ? b.image : '';
    var f = $('#bannerForm');
    $('#bTitle').textContent = b ? 'Editar banner' : 'Novo banner';
    E(f,'title').value = b ? b.title : ''; E(f,'subtitle').value = b ? b.subtitle || '' : ''; E(f,'cta').value = b ? b.cta || '' : ''; E(f,'link').value = b ? b.link || '' : ''; E(f,'active').checked = b ? b.active !== false : true;
    picker($('#bannerPick'), { value: bImg, maxSide: 1600, wide: true, onChange: function (v) { bImg = v; } });
    $('#bannerDlg').showModal();
  }
  $('#bCancel').onclick = function () { $('#bannerDlg').close(); };
  $('#bannerDlg').addEventListener('close', function () { currentPicker = null; });
  $('#bannerForm').onsubmit = function (e) {
    e.preventDefault();
    var f = this, link = E(f,'link').value.trim();
    var okLink = !link || RO.isHttp(link) || (/^secao:/.test(link) && RO.sections.some(function (s) { return 'secao:' + s.id === link; })) || (/^dept:/.test(link) && D().some(function (d) { return 'dept:' + d.id === link; }));
    if (!okLink) return RO.toast('Destino inválido. Use secao:cupons, dept:casa ou um link https://.', 'error');
    if (!bImg) return RO.toast('Adicione uma imagem para o banner.', 'error');
    var obj = { id: bEdit ? bEdit.id : 'b' + Date.now().toString(36), title: E(f,'title').value.trim(), subtitle: E(f,'subtitle').value.trim(), cta: E(f,'cta').value.trim(), link: link, image: bImg, active: E(f,'active').checked };
    RO.store.set('banners', bEdit ? B().map(function (x) { return x.id === bEdit.id ? obj : x; }) : B().concat([obj]));
    $('#bannerDlg').close(); RO.toast('Banner salvo.'); vBanners();
  };

  /* ---------- dados: importar / exportar ---------- */
  function vData() {
    setHead('Dados');
    view.innerHTML = '<div class="data-grid"><div class="panel"><h2>Exportar</h2><p>Baixe seus dados em JSON. Para publicar no site, substitua os arquivos da pasta <code>data/</code> do repositório pelos exportados e faça o commit.</p><div class="row-btns"><button class="btn btn-navy" data-act="exp-all">' + RO.icon('download', 18) + 'Backup completo</button><button class="btn btn-ghost" data-act="exp-products">products.json</button><button class="btn btn-ghost" data-act="exp-categories">categories.json</button><button class="btn btn-ghost" data-act="exp-banners">banners.json</button></div></div>' +
      '<div class="panel"><h2>Importar</h2><p>Aceita um backup completo ou os arquivos <code>products.json</code>, <code>categories.json</code> e <code>banners.json</code>. Os dados atuais do mesmo tipo serão substituídos.</p><label class="btn btn-ghost">' + RO.icon('upload', 18) + 'Escolher arquivo JSON<input type="file" id="imp" accept=".json,application/json" hidden></label></div>' +
      '<div class="panel"><h2>Restaurar dados de exemplo</h2><p>Apaga as alterações deste navegador e volta a usar os arquivos da pasta <code>data/</code>.</p><button class="btn btn-danger" data-act="reset">Restaurar exemplos</button></div>' +
      '<div class="panel"><h2>Situação atual</h2><p>' + P().length + ' produtos · ' + D().length + ' departamentos · ' + B().length + ' banners</p></div></div>';
    $('#imp').onchange = function () { if (this.files[0]) importFile(this.files[0]); this.value = ''; };
  }
  var num = function (v) { var n = RO.parsePrice(v); return isFinite(n) ? n : null; };
  var clean = {
    products: function (a) {
      var skipped = 0, out = [];
      a.forEach(function (p) {
        var price = num(p && p.price);
        if (!p || !String(p.name || '').trim() || !price) { skipped++; return; }
        var old = num(p.oldPrice);
        out.push({ id: String(p.id || RO.uid()), name: String(p.name).trim(), dept: String(p.dept || ''), category: String(p.category || ''), oldPrice: old && old > price ? old : null, price: price, link: String(p.link || ''), image: String(p.image || ''), status: p.status === 'published' ? 'published' : 'draft', active: p.active !== false, featured: !!p.featured, tags: (Array.isArray(p.tags) ? p.tags : []).filter(function (t) { return RO.sections.some(function (s) { return s.id === t; }); }), demo: !!p.demo, created: +p.created || Date.now() });
      });
      return { list: out, skipped: skipped };
    },
    categories: function (a) { return { list: a.filter(function (d) { return d && d.name; }).map(function (d) { return { id: String(d.id || slug(d.name)), name: String(d.name), icon: ICON_LABEL[d.icon] ? d.icon : 'tag', categories: (Array.isArray(d.categories) ? d.categories : []).map(String) }; }), skipped: 0 }; },
    banners: function (a) { return { list: a.filter(function (b) { return b && b.title; }).map(function (b) { return { id: String(b.id || 'b' + Date.now().toString(36)), title: String(b.title), subtitle: String(b.subtitle || ''), cta: String(b.cta || ''), link: String(b.link || ''), image: String(b.image || ''), active: b.active !== false }; }), skipped: 0 }; }
  };
  var LABEL = { products: 'produtos', categories: 'departamentos', banners: 'banners' };
  async function importFile(file) {
    var j, out = {};
    try { j = JSON.parse(await file.text()); } catch (e) { return RO.toast('Esse arquivo não é um JSON válido.', 'error'); }
    if (Array.isArray(j)) {
      if (!j.length) return RO.toast('O arquivo está vazio.', 'error');
      if (j[0].categories) out.categories = j; else if ('title' in j[0] && !('price' in j[0])) out.banners = j; else out.products = j;
    } else if (j && typeof j === 'object') { ['products', 'categories', 'banners'].forEach(function (k) { if (Array.isArray(j[k])) out[k] = j[k]; }); }
    var keys = Object.keys(out);
    if (!keys.length) return RO.toast('Não encontrei produtos, categorias ou banners nesse arquivo.', 'error');
    var res = {}, skipped = 0;
    keys.forEach(function (k) { res[k] = clean[k](out[k]); skipped += res[k].skipped; });
    var msg = 'Substituir ' + keys.map(function (k) { return LABEL[k] + ' (' + res[k].list.length + ' novos)'; }).join(', ') + '?' + (skipped ? ' ' + skipped + ' item(ns) inválido(s) serão ignorados.' : '');
    if (!(await ask('Importar dados', msg, 'Importar'))) return;
    keys.forEach(function (k) { RO.store.set(k, res[k].list); });
    RO.toast('Importação concluída.'); vData();
  }

  /* ---------- eventos ---------- */
  view.addEventListener('click', async function (e) {
    var t = e.target.closest('[data-act]'); if (!t || t.tagName === 'FORM') return;
    var a = t.dataset.act, id = t.dataset.id;
    if (a === 'feat') { var p = P().find(function (x) { return x.id === id; }); updateProduct(id, { featured: !p.featured }); table(); RO.toast(p.featured ? 'Destaque removido.' : 'Produto em destaque.'); }
    else if (a === 'del') { var pd = P().find(function (x) { return x.id === id; }); if (await ask('Excluir produto', 'Excluir "' + pd.name + '"? Essa ação não pode ser desfeita.', 'Excluir')) { RO.store.set('products', P().filter(function (x) { return x.id !== id; })); table(); RO.toast('Produto excluído.'); } }
    else if (a === 'resetClicks') { if (await ask('Zerar cliques', 'Zerar o contador de cliques deste navegador?', 'Zerar')) { RO.store.resetClicks(); vDash(); RO.toast('Contador zerado.'); } }
    else if (a === 'bnew') openBanner();
    else if (a === 'bedit') openBanner(B().find(function (b) { return b.id === id; }));
    else if (a === 'bdel') { if (await ask('Excluir banner', 'Excluir este banner?', 'Excluir')) { RO.store.set('banners', B().filter(function (b) { return b.id !== id; })); vBanners(); RO.toast('Banner excluído.'); } }
    else if (a === 'bup' || a === 'bdown') { var l = B().slice(), i = l.findIndex(function (b) { return b.id === id; }), j = a === 'bup' ? i - 1 : i + 1; if (j >= 0 && j < l.length) { var tmp = l[i]; l[i] = l[j]; l[j] = tmp; RO.store.set('banners', l); vBanners(); } }
    else if (a === 'ddel') {
      var did = t.closest('[data-dep]').dataset.dep, used = P().filter(function (x) { return x.dept === did; }).length;
      if (used) return RO.toast('Há ' + used + ' produto(s) neste departamento. Mova ou exclua antes.', 'error');
      if (await ask('Excluir departamento', 'Excluir o departamento e suas categorias?', 'Excluir')) { saveDepts(function (l) { return l.filter(function (d) { return d.id !== did; }); }); vCats(); }
    } else if (a === 'crm') {
      var dd = t.closest('[data-dep]').dataset.dep, cat = t.dataset.cat, n = P().filter(function (x) { return x.dept === dd && x.category === cat; }).length;
      if (n) return RO.toast('Há ' + n + ' produto(s) nesta categoria. Mova ou exclua antes.', 'error');
      saveDepts(function (l) { l.forEach(function (d) { if (d.id === dd) d.categories = d.categories.filter(function (c) { return c !== cat; }); }); return l; }); vCats();
    } else if (a === 'exp-all') { download('radar-ofertas-backup-' + new Date().toISOString().slice(0, 10) + '.json', { app: 'radar-ofertas-360', products: P(), categories: D(), banners: B() }); }
    else if (/^exp-/.test(a)) { var k = a.slice(4); download(k + '.json', RO.store.get(k)); }
    else if (a === 'reset') { if (await ask('Restaurar exemplos', 'Apagar as alterações deste navegador e voltar aos dados da pasta data/?', 'Restaurar')) { RO.store.resetAll(); location.reload(); } }
  });
  view.addEventListener('change', function (e) {
    var t = e.target, a = t.dataset.act; if (!a) return;
    if (a === 'status') { updateProduct(t.dataset.id, { status: t.value }); RO.toast(t.value === 'published' ? 'Publicado.' : 'Movido para rascunhos.'); }
    else if (a === 'active') { updateProduct(t.dataset.id, { active: t.checked }); RO.toast(t.checked ? 'Produto ativado.' : 'Produto desativado.'); }
    else if (a === 'bactive') { RO.store.set('banners', B().map(function (b) { return b.id === t.dataset.id ? Object.assign({}, b, { active: t.checked }) : b; })); RO.toast(t.checked ? 'Banner ativado.' : 'Banner desativado.'); }
    else if (a === 'dname') { var nm = t.value.trim(); if (!nm) { vCats(); return; } saveDepts(function (l) { l.forEach(function (d) { if (d.id === t.closest('[data-dep]').dataset.dep) d.name = nm; }); return l; }); RO.toast('Nome atualizado.'); }
    else if (a === 'dicon') { saveDepts(function (l) { l.forEach(function (d) { if (d.id === t.closest('[data-dep]').dataset.dep) d.icon = t.value; }); return l; }); vCats(); }
  });
  view.addEventListener('submit', function (e) {
    var f = e.target;
    if (f.id === 'newDept') {
      e.preventDefault(); var name = E(f,'name').value.trim(), id = slug(name);
      if (D().some(function (d) { return d.id === id || RO.norm(d.name) === RO.norm(name); })) return RO.toast('Já existe um departamento com esse nome.', 'error');
      saveDepts(function (l) { l.push({ id: id, name: name, icon: E(f,'icon').value, categories: [] }); return l; }); RO.toast('Departamento criado.'); vCats();
    } else if (f.dataset.act === 'cadd') {
      e.preventDefault(); var c = E(f,'cat').value.trim(), dep = f.closest('[data-dep]').dataset.dep;
      if (D().some(function (d) { return d.categories.some(function (x) { return RO.norm(x) === RO.norm(c); }); })) return RO.toast('Essa categoria já existe.', 'error');
      saveDepts(function (l) { l.forEach(function (d) { if (d.id === dep) d.categories.push(c); }); return l; }); vCats();
    }
  });

  /* ---------- rotas e login ---------- */
  function route() {
    currentPicker = null;
    var h = (location.hash || '#/dashboard').replace(/^#\/?/, '').split('/'), name = h[0] || 'dashboard';
    var views = { dashboard: vDash, produtos: vProducts, produto: vForm, categorias: vCats, banners: vBanners, dados: vData };
    (views[name] || vDash)(h[1]);
    var key = name === 'produto' ? 'produtos' : (views[name] ? name : 'dashboard');
    $$('[data-nav]').forEach(function (a) { if (a.dataset.nav === key) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    window.scrollTo(0, 0);
  }
  async function boot() {
    var ok = await RO.store.init();
    if (!ok) RO.toast('Não consegui ler a pasta data/. Abra pelo GitHub Pages ou por um servidor local.', 'error');
    route(); window.addEventListener('hashchange', route);
  }
  function enter() { $('#login').hidden = true; $('#app').hidden = false; RO.hydrate(); boot(); }
  var sess = function (v) { try { return v === undefined ? sessionStorage.getItem(SESSION) : (v ? sessionStorage.setItem(SESSION, '1') : sessionStorage.removeItem(SESSION)); } catch (e) { return null; } };
  $('#loginForm').onsubmit = function (e) { e.preventDefault(); if ($('#pw').value === RO.config.demoPassword) { sess(true); enter(); } else $('#loginErr').hidden = false; };
  $('#logout').onclick = function () { sess(false); location.hash = ''; location.reload(); };
  if (sess() === '1') enter();
})();
