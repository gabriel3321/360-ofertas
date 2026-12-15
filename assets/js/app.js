/* Página pública: vitrine, busca, filtros e navegação. */
(function () {
  'use strict';
  var RO = window.RO, esc = RO.esc;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var PAGE = 24;
  var state = { q: '', dept: '', cat: '', section: '', min: NaN, max: NaN, sort: 'relevancia', limit: PAGE };
  var all = [], depts = [];
  var grid = $('#grid'), qEl = $('#q'), sIdx = -1;

  var PAGES = {
    sobre: ['Sobre o Radar Ofertas 360', '<p><strong>Seu radar de economia!</strong> O Radar Ofertas 360 é uma vitrine de ofertas, descontos e cupons de vários segmentos, com atenção a preço e oportunidade.</p><p>Não somos uma loja: não vendemos, não recebemos pagamentos e não entregamos produtos. Ao tocar em uma oferta, você segue direto para o site parceiro, onde a compra é concluída.</p><p>Esta é uma <strong>versão de teste</strong>. Os produtos exibidos são demonstrativos.</p>'],
    privacidade: ['Política de privacidade', '<p><em>Texto-modelo da versão de teste. Revise com apoio jurídico antes de publicar a versão oficial.</em></p><p>Este site não exige cadastro e não coleta dados pessoais por formulários. Para fins de teste, o navegador guarda localmente (LocalStorage) um contador de cliques nas ofertas e, no painel administrativo, as alterações feitas por você. Esses dados permanecem no seu dispositivo.</p><p>Ao seguir para um site parceiro, passam a valer a política de privacidade e os termos desse site. Fontes tipográficas podem ser carregadas do Google Fonts.</p>'],
    termos: ['Termos de uso', '<p><em>Texto-modelo da versão de teste.</em></p><p>O conteúdo do Radar Ofertas 360 tem caráter informativo. Preços, descontos, cupons e disponibilidade são definidos pelos sites parceiros e podem mudar sem aviso. O Radar Ofertas 360 não se responsabiliza pela negociação, entrega, garantia ou atendimento prestados pelos sites parceiros.</p><p>Imagens e produtos desta versão são demonstrativos.</p>'],
    afiliados: ['Aviso sobre links de afiliados', '<p>Os links de produtos deste site são links de afiliados. Se você comprar depois de clicar em uma oferta, o Radar Ofertas 360 pode receber uma comissão do site parceiro, <strong>sem nenhum custo adicional para você</strong>.</p>'],
    precos: ['Aviso sobre preços', '<p><strong>Preços sujeitos a alterações no site parceiro.</strong></p><p>Os valores e descontos exibidos podem mudar a qualquer momento. Confirme o preço final, o frete e as condições antes de concluir a compra.</p>']
  };

  function deptById(id) { return depts.find(function (d) { return d.id === id; }); }
  function scrollToCatalog() { $('#ofertas').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); }
  function pressed(el, on) { el.setAttribute('aria-pressed', on ? 'true' : 'false'); }

  /* ---------- renderização ---------- */
  function renderSocials() {
    var html = RO.config.social.map(function (s) { return '<a class="soc" href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer" aria-label="' + esc(s.name) + '">' + RO.icon(s.icon, 20) + '</a>'; }).join('');
    ['#socialsTop', '#socialsDrawer', '#socialsFoot'].forEach(function (s) { $(s).innerHTML = html; });
  }
  function deptButtons(cls) { return depts.map(function (d) { return '<button type="button" class="' + cls + '" data-dept="' + esc(d.id) + '">' + RO.icon(d.icon, 20) + '<span>' + esc(d.name) + '</span></button>'; }).join(''); }
  function renderDepts() {
    $('#depts').innerHTML = deptButtons('dept');
    $('#mega').innerHTML = deptButtons('mega-item');
    $('#drawerDepts').innerHTML = deptButtons('drawer-item');
    $('#footDepts').innerHTML = depts.map(function (d) { return '<li><button type="button" data-dept="' + esc(d.id) + '">' + esc(d.name) + '</button></li>'; }).join('');
  }
  function renderTabs() {
    $('#tabs').innerHTML = [{ id: '', name: 'Todas', icon: 'radar' }].concat(RO.sections).map(function (s) {
      return '<button type="button" class="tab" data-section="' + s.id + '">' + RO.icon(s.icon, 18) + '<span>' + esc(s.name) + '</span></button>';
    }).join('');
  }
  function renderCatSelect() {
    var sel = $('#fCat'), opts = '<option value="">Todas as categorias</option>';
    if (state.dept) { (deptById(state.dept) || { categories: [] }).categories.forEach(function (c) { opts += '<option>' + esc(c) + '</option>'; }); }
    else depts.forEach(function (d) { opts += '<optgroup label="' + esc(d.name) + '">' + (d.categories || []).map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('') + '</optgroup>'; });
    sel.innerHTML = opts; sel.value = state.cat;
  }
  function renderActive() {
    var c = [];
    if (state.q) c.push(['q', 'Busca: ' + state.q]);
    if (state.section) c.push(['section', (RO.sections.find(function (s) { return s.id === state.section; }) || {}).name]);
    if (state.dept) c.push(['dept', (deptById(state.dept) || {}).name]);
    if (state.cat) c.push(['cat', state.cat]);
    if (isFinite(state.min) || isFinite(state.max)) c.push(['price', 'Preço: ' + (isFinite(state.min) ? RO.money(state.min) : 'qualquer') + ' a ' + (isFinite(state.max) ? RO.money(state.max) : 'sem limite')]);
    $('#active').innerHTML = c.map(function (x) { return '<button type="button" class="chip" data-clear="' + x[0] + '" aria-label="Remover filtro: ' + esc(x[1]) + '">' + esc(x[1]) + RO.icon('close', 14) + '</button>'; }).join('');
  }
  function emptyHTML(total) {
    return '<div class="empty">' + RO.icon('radar', 56) + '<h3>' + (total ? 'Nenhuma oferta encontrada' : 'Ainda não há ofertas publicadas') + '</h3>' +
      '<p>' + (total ? 'Não achamos resultados com esses filtros. Tente outro termo, ajuste o preço ou limpe os filtros.' : 'Cadastre e publique produtos no painel administrativo para eles aparecerem aqui.') + '</p>' +
      (total ? '<button type="button" class="btn btn-yellow" data-reset>Limpar filtros</button>' : '<a class="btn btn-yellow" href="admin.html">Abrir painel de teste</a>') + '</div>';
  }
  function renderGrid() {
    var res = RO.search.run(all, state, depts), shown = res.slice(0, state.limit);
    $('#count').textContent = res.length ? res.length + (res.length === 1 ? ' oferta encontrada' : ' ofertas encontradas') : 'Nenhuma oferta encontrada';
    grid.innerHTML = res.length ? shown.map(RO.products.card).join('') : emptyHTML(all.length);
    grid.setAttribute('aria-busy', 'false');
    $('#more').hidden = res.length <= shown.length;
  }
  function refresh(skipGrid) {
    $$('.tab').forEach(function (b) { pressed(b, b.dataset.section === state.section); });
    $$('.dept').forEach(function (b) { pressed(b, b.dataset.dept === state.dept); });
    renderCatSelect(); renderActive();
    if (!skipGrid) renderGrid();
  }

  /* ---------- ações ---------- */
  function setFilter(patch, scroll) {
    Object.assign(state, patch, { limit: PAGE });
    if ('q' in patch) qEl.value = state.q;
    refresh(); if (scroll) scrollToCatalog();
  }
  function resetAll() {
    state.q = ''; state.dept = ''; state.cat = ''; state.section = ''; state.min = NaN; state.max = NaN; state.sort = 'relevancia'; state.limit = PAGE;
    qEl.value = ''; $('#fMin').value = ''; $('#fMax').value = ''; $('#fSort').value = 'relevancia';
    refresh();
  }
  function go(token) {
    closeMenus();
    if (token === 'ofertas') return scrollToCatalog();
    var p = token.split(':');
    if (p[0] === 'secao') setFilter({ section: p[1], dept: '', cat: '' }, true);
    else if (p[0] === 'dept') setFilter({ dept: p[1], cat: '' }, true);
    else scrollToCatalog();
  }

  /* ---------- menus ---------- */
  var drawer = $('#drawer'), overlay = $('#overlay'), mega = $('#mega'), megaBtn = $('#megaBtn'), header = $('.site-header');
  function openDrawer() { drawer.classList.add('open'); overlay.classList.add('show'); $('#burger').setAttribute('aria-expanded', 'true'); $('#drawerClose').focus(); }
  function closeMenus() {
    drawer.classList.remove('open'); overlay.classList.remove('show'); $('#burger').setAttribute('aria-expanded', 'false');
    mega.hidden = true; megaBtn.setAttribute('aria-expanded', 'false'); hideSuggest();
  }
  $('#burger').onclick = openDrawer; $('#drawerClose').onclick = closeMenus; overlay.onclick = closeMenus;
  megaBtn.onclick = function (e) { e.stopPropagation(); var open = mega.hidden; closeMenus(); mega.hidden = !open; megaBtn.setAttribute('aria-expanded', String(open)); };
  $('#searchToggle').onclick = function () {
    var open = header.classList.toggle('search-open'); this.setAttribute('aria-expanded', String(open));
    if (open) qEl.focus();
  };
  document.addEventListener('click', function (e) { if (!e.target.closest('.mega-wrap')) { mega.hidden = true; megaBtn.setAttribute('aria-expanded', 'false'); } if (!e.target.closest('.search')) hideSuggest(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeMenus(); } });

  /* ---------- sugestões de busca ---------- */
  var sug = $('#suggest'), sItems = [];
  function hideSuggest() { sug.hidden = true; qEl.setAttribute('aria-expanded', 'false'); sIdx = -1; qEl.removeAttribute('aria-activedescendant'); }
  function showSuggest() {
    sItems = RO.search.suggest(qEl.value, all, depts);
    if (!sItems.length) return hideSuggest();
    var tag = { product: 'Produto', dept: 'Departamento', cat: 'Categoria' };
    sug.innerHTML = sItems.map(function (s, k) { return '<li role="option" id="sg' + k + '" data-i="' + k + '"><span>' + esc(s.label) + '</span><small>' + tag[s.type] + '</small></li>'; }).join('');
    sug.hidden = false; qEl.setAttribute('aria-expanded', 'true'); sIdx = -1;
  }
  function pick(k) {
    var s = sItems[k]; if (!s) return;
    hideSuggest();
    if (s.type === 'product') setFilter({ q: s.value, dept: '', cat: '' }, true);
    else if (s.type === 'dept') setFilter({ q: '', dept: s.value, cat: '' }, true);
    else setFilter({ q: '', dept: s.dept, cat: s.value }, true);
  }
  sug.addEventListener('mousedown', function (e) { var li = e.target.closest('li'); if (li) { e.preventDefault(); pick(+li.dataset.i); } });
  qEl.addEventListener('input', RO.debounce(function () { state.q = qEl.value; state.limit = PAGE; refresh(); showSuggest(); }, 90));
  qEl.addEventListener('keydown', function (e) {
    if (sug.hidden || !sItems.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); sIdx = (sIdx + (e.key === 'ArrowDown' ? 1 : -1) + sItems.length) % sItems.length;
      $$('li', sug).forEach(function (li, k) { li.setAttribute('aria-selected', String(k === sIdx)); });
      qEl.setAttribute('aria-activedescendant', 'sg' + sIdx);
    } else if (e.key === 'Enter' && sIdx > -1) { e.preventDefault(); pick(sIdx); }
  });
  $('#searchForm').addEventListener('submit', function (e) { e.preventDefault(); hideSuggest(); state.q = qEl.value; refresh(); scrollToCatalog(); qEl.blur(); });
  qEl.addEventListener('search', function () { state.q = qEl.value; refresh(); });

  /* ---------- eventos globais ---------- */
  document.addEventListener('click', function (e) {
    var t;
    if ((t = e.target.closest('[data-link]'))) { e.preventDefault(); go(t.dataset.link); return; }
    if ((t = e.target.closest('.tab'))) { setFilter({ section: t.dataset.section }, true); return; }
    if ((t = e.target.closest('[data-dept]'))) {
      var id = t.dataset.dept, toggle = t.classList.contains('dept');
      closeMenus(); setFilter({ dept: toggle && state.dept === id ? '' : id, cat: '' }, true); return;
    }
    if ((t = e.target.closest('[data-clear]'))) {
      var k = t.dataset.clear;
      if (k === 'price') { state.min = state.max = NaN; $('#fMin').value = ''; $('#fMax').value = ''; setFilter({}); }
      else setFilter(k === 'dept' ? { dept: '', cat: '' } : (function (o) { o[k] = ''; return o; })({}));
      return;
    }
    if (e.target.closest('[data-reset]')) { resetAll(); return; }
    if ((t = e.target.closest('[data-page]'))) {
      var p = PAGES[t.dataset.page]; $('#pageTitle').textContent = p[0]; $('#pageBody').innerHTML = p[1]; $('#pageDlg').showModal();
    }
  });
  $('#pageDlg').addEventListener('click', function (e) { if (e.target === this) this.close(); });
  $('#fCat').onchange = function () { setFilter({ cat: this.value }); };
  $('#fSort').onchange = function () { setFilter({ sort: this.value }); };
  var onPrice = RO.debounce(function () { state.min = RO.parsePrice($('#fMin').value); state.max = RO.parsePrice($('#fMax').value); state.limit = PAGE; refresh(); }, 250);
  $('#fMin').oninput = onPrice; $('#fMax').oninput = onPrice;
  $('#clear').onclick = resetAll;
  $('#more').onclick = function () { state.limit += PAGE; renderGrid(); };

  /* ---------- inicialização ---------- */
  async function init() {
    RO.hydrate(); renderSocials();
    $('#grid').innerHTML = RO.products.skeleton(10);
    var ok = await RO.store.init();
    depts = RO.store.get('categories') || [];
    all = RO.products.visible(RO.store.get('products'));
    renderDepts(); renderTabs(); refresh(true);
    var banners = (RO.store.get('banners') || []).filter(function (b) { return b.active !== false && b.image; });
    if (banners.length) new RO.Carousel($('#carousel'), banners); else $('.hero').hidden = true;
    if (!ok && !all.length) {
      grid.innerHTML = '<div class="empty">' + RO.icon('info', 48) + '<h3>Não foi possível carregar as ofertas</h3><p>Os arquivos da pasta <code>data/</code> não foram encontrados. Se você abriu o <code>index.html</code> direto do computador, use um servidor local ou publique no GitHub Pages.</p></div>';
      $('#count').textContent = 'Erro ao carregar'; grid.setAttribute('aria-busy', 'false');
    } else renderGrid();
  }
  init();
})();
