(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var top = document.querySelector('.top'), menu = document.getElementById('menu'), btn = document.querySelector('.menu-btn');
  var mbar = document.querySelector('.mbar'), hero = document.querySelector('.hero'), contact = document.getElementById('contacto');

  /* encabezado sólido después del hero y barra de contacto en celular */
  function onScroll() {
    var y = window.scrollY, h = hero.offsetHeight;
    top.classList.toggle('solid', y > 40);
    var c = contact.getBoundingClientRect();
    mbar.classList.toggle('show', y > h * 0.6 && !(c.top < innerHeight && c.bottom > 0));
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* menú en pantallas chicas */
  function setMenu(open) {
    menu.classList.toggle('open', open); top.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', open); btn.querySelector('.menu-label').textContent = open ? 'Cerrar' : 'Menú';
  }
  btn.addEventListener('click', function () { setMenu(!menu.classList.contains('open')); });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); btn.focus(); } });

  /* marcar la sección y la simulación en pantalla */
  function spy(links, rootMargin) {
    var map = {};
    links.forEach(function (a) { var el = document.querySelector(a.getAttribute('href')); if (el) map[el.id] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (a) { a.removeAttribute('aria-current'); });
        var a = map[en.target.id]; a.setAttribute('aria-current', 'true');
        if (a.parentNode.classList.contains('sim-index')) a.parentNode.scrollTo({ left: a.offsetLeft - 16, behavior: reduce ? 'auto' : 'smooth' });
      });
    }, { rootMargin: rootMargin });
    Object.keys(map).forEach(function (id) { io.observe(document.getElementById(id)); });
  }
  spy([].slice.call(menu.querySelectorAll('a')), '-45% 0px -50% 0px');
  spy([].slice.call(document.querySelectorAll('.sim-index a')), '-40% 0px -55% 0px');

  /* videos: solo se reproducen mientras están en pantalla */
  var vids = document.querySelectorAll('video[data-auto]');
  if (reduce) {
    vids.forEach(function (v) { v.controls = true; });
    
  } else {
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var v = en.target;
        if (en.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () { v.controls = true; }); }
        else v.pause();
      });
    }, { threshold: 0.35 });
    vids.forEach(function (v) { vio.observe(v); });
  }

  /* ampliar imágenes dentro de la página */
  var lb = document.getElementById('lb');
  if (lb && lb.showModal) {
    var lbImg = lb.querySelector('img'), lbCap = lb.querySelector('.lb-cap'), lbOpen = lb.querySelector('.lb-open'), last;
    document.querySelectorAll('a[href$=".jpg"], a[href$=".webp"]').forEach(function (a) {
      var img = a.querySelector('img'); if (!img) return;
      a.classList.add('zoom'); a.setAttribute('aria-label', 'Ampliar: ' + img.alt);
      a.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault(); last = a;
        var big = a.getAttribute('href'), is4k = /\/hd\//.test(big);
        lbImg.src = img.currentSrc || img.src; lbImg.alt = img.alt;
        lbCap.textContent = img.alt;
        lbOpen.href = big; lbOpen.textContent = is4k ? 'Abrir original en 4K' : 'Abrir original';
        if (big !== lbImg.src) { var pre = new Image(); pre.onload = function () { if (lb.open && lbOpen.href === pre.src) lbImg.src = big; }; pre.src = big; }
        lb.showModal();
      });
    });
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target.closest('.lb-close') || e.target === lb.querySelector('figure')) lb.close(); });
    lb.addEventListener('close', function () { lbImg.removeAttribute('src'); if (last) last.focus(); });
  }

  /* formulario: arma el mensaje y abre WhatsApp */
  document.getElementById('lead').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target;
    var interes = (f.querySelector('input[name=interes]:checked') || {}).value || 'el terreno';
    var nombre = f.nombre.value.trim(), empresa = f.empresa.value.trim(), uso = f.uso.value.trim();
    var msg = 'Hola, ' + (nombre ? 'soy ' + nombre + (empresa ? ' de ' + empresa : '') + '. ' : '') +
      'Me interesa ' + interes + ' de 3,473 m² en Rafael Lara Grajales (Lote Chiapa).' +
      (uso ? ' Lo quiero para: ' + uso + '.' : '');
    window.open('https://wa.me/522227611743?text=' + encodeURIComponent(msg), '_blank', 'noopener');
  });
})();
