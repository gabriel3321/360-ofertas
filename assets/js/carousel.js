(function () {
  var RO = window.RO, esc = RO.esc;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  RO.Carousel = function (root, banners, opts) {
    opts = opts || {};
    var n = banners.length, i = 0, timer = null, userPaused = reduce, hold = false, moved = false;
    var delay = opts.delay || 6000;
    root.setAttribute('role', 'region'); root.setAttribute('aria-roledescription', 'carrossel'); root.setAttribute('aria-label', 'Banners promocionais');
    root.innerHTML = '<div class="car-track">' + banners.map(function (b, k) {
      var ext = RO.isHttp(b.link);
      var cta = b.cta && b.link ? '<a class="btn btn-yellow" href="' + (ext ? esc(b.link) : '#ofertas') + '"' + (ext ? ' target="_blank" rel="noopener noreferrer"' : ' data-link="' + esc(b.link) + '"') + '>' + esc(b.cta) + '</a>' : '';
      return '<div class="slide" role="group" aria-roledescription="slide" aria-label="' + (k + 1) + ' de ' + n + '"><img src="' + esc(b.image) + '" alt="" ' + (k ? 'loading="lazy"' : 'fetchpriority="high"') + ' draggable="false">' +
        '<div class="copy"><h2>' + esc(b.title) + '</h2>' + (b.subtitle ? '<p>' + esc(b.subtitle) + '</p>' : '') + cta + '</div></div>';
    }).join('') + '</div>' +
      (n > 1 ? '<button class="car-btn prev" type="button" aria-label="Banner anterior">' + RO.icon('left', 22) + '</button><button class="car-btn next" type="button" aria-label="Próximo banner">' + RO.icon('right', 22) + '</button>' +
        '<div class="car-ui"><div class="dots" role="group" aria-label="Escolher banner">' + banners.map(function (b, k) { return '<button class="dot" type="button" aria-label="Ir para o banner ' + (k + 1) + '"></button>'; }).join('') + '</div>' +
        '<button class="car-pause" type="button"></button></div>' : '');
    var track = root.querySelector('.car-track'), slides = [].slice.call(root.querySelectorAll('.slide')), dots = [].slice.call(root.querySelectorAll('.dot')), pb = root.querySelector('.car-pause');
    function paint() {
      track.style.transform = 'translateX(' + (-i * 100) + '%)';
      slides.forEach(function (s, k) { s.inert = k !== i; s.setAttribute('aria-hidden', k !== i ? 'true' : 'false'); });
      dots.forEach(function (d, k) { d.setAttribute('aria-current', k === i ? 'true' : 'false'); });
    }
    function go(k) { i = (k + n) % n; paint(); }
    function stop() { clearInterval(timer); timer = null; }
    function start() { stop(); if (n > 1 && !userPaused && !hold && !document.hidden) timer = setInterval(function () { go(i + 1); }, delay); }
    function label() { if (pb) { pb.innerHTML = RO.icon(userPaused ? 'play' : 'pause', 18); pb.setAttribute('aria-label', userPaused ? 'Retomar rotação automática' : 'Pausar rotação automática'); } }
    paint(); label(); start();
    if (n < 2) return;
    root.querySelector('.prev').onclick = function () { go(i - 1); start(); };
    root.querySelector('.next').onclick = function () { go(i + 1); start(); };
    dots.forEach(function (d, k) { d.onclick = function () { go(k); start(); }; });
    pb.onclick = function () { userPaused = !userPaused; label(); start(); };
    root.addEventListener('mouseenter', function () { hold = true; stop(); });
    root.addEventListener('mouseleave', function () { hold = false; start(); });
    root.addEventListener('focusin', function () { hold = true; stop(); });
    root.addEventListener('focusout', function () { hold = false; start(); });
    document.addEventListener('visibilitychange', start);
    root.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') { go(i - 1); start(); } if (e.key === 'ArrowRight') { go(i + 1); start(); } });
    /* gestos de arrastar / deslizar */
    var x0 = null, dx = 0, id = null;
    root.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button,a') || (e.pointerType === 'mouse' && e.button !== 0)) return;
      x0 = e.clientX; dx = 0; id = e.pointerId; moved = false;
    });
    root.addEventListener('pointermove', function (e) {
      if (x0 === null || e.pointerId !== id) return;
      dx = e.clientX - x0;
      if (Math.abs(dx) > 6) { moved = true; track.classList.add('drag'); try { root.setPointerCapture(id); } catch (er) {} }
      if (moved) track.style.transform = 'translateX(calc(' + (-i * 100) + '% + ' + dx + 'px))';
    });
    function end(e) {
      if (x0 === null || (e && e.pointerId !== id)) return;
      track.classList.remove('drag');
      var w = root.clientWidth;
      if (Math.abs(dx) > Math.min(70, w * 0.15)) go(dx < 0 ? i + 1 : i - 1); else paint();
      x0 = null; start();
    }
    root.addEventListener('pointerup', end); root.addEventListener('pointercancel', end);
    root.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  };
})();
