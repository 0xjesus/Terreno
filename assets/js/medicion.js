/* Medición de terreno.todocdmx.com
 *
 * Con GPC o Do Not Track no se carga nada ni se muestra el aviso. Si no:
 * - Sin aceptar: Insightfy cuenta la visita en modo anónimo (data-anonymous): visitas, clics con su
 *   posición, hasta dónde se baja, errores, tiempos de carga y de dónde llegó, sin cookies ni nada
 *   guardado en el navegador; el servidor recorta la IP y el visitante cambia cada día. No se pide
 *   nada a Google ni a Meta (ni Tag Manager, ni GA4, ni el píxel, ni fuentes). Sin grabación ni API
 *   de conversiones.
 * - Aceptando: Insightfy completo con grabación (texto tapado), GA4 con cookies, píxel de Meta y API
 *   de conversiones; el origen de la visita se guarda 30 días. Tag Manager se carga en ese momento
 *   (al dar «Aceptar» o al volver con la aceptación guardada), nunca antes.
 * - Ningún evento lleva lo que la persona escribe en el formulario: solo qué opción eligió y si llenó
 *   los campos.
 */
(function () {
  'use strict';
  var GTM_ID = 'GTM-TMZG4S5T';
  var INSIGHTFY_SITE = '65e5848c-8828-4157-a48c-d57e5bda6cae';
  var CLAVE = 'lc.consentimiento.v1';
  var CLAVE_ORIGEN = 'lc.origen.v1';
  var nav = navigator;
  var noRastrear = nav.globalPrivacyControl === true || nav.doNotTrack === '1' || window.doNotTrack === '1';

  var w = window;
  w.dataLayer = w.dataLayer || [];
  function gtag() { w.dataLayer.push(arguments); }
  gtag('consent', 'default', {
    ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
    analytics_storage: 'denied', functionality_storage: 'granted', security_storage: 'granted'
  });

  function leer(k, almacen) { try { return (almacen || localStorage).getItem(k); } catch (e) { return null; } }
  function guardar(k, v, almacen) { try { (almacen || localStorage).setItem(k, v); } catch (e) { /* sin almacenamiento */ } }
  function borrar(k) { try { localStorage.removeItem(k); } catch (e) { /* nada */ } }
  function acepto() { return !noRastrear && leer(CLAVE) === 'si'; }

  /* ---------- origen de la visita (primer contacto, 30 días) ---------- */
  var PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'gbraid', 'wbraid', 'fbclid', 'ttclid'];
  function origenActual() {
    var q = new URLSearchParams(location.search), o = {}, hay = false;
    PARAMS.forEach(function (p) { var v = q.get(p); if (v) { o[p] = v.slice(0, 100); hay = true; } });
    var ref = document.referrer && document.referrer.indexOf(location.origin) !== 0 ? document.referrer : '';
    if (ref) { try { o.referrer = new URL(ref).hostname; hay = true; } catch (e) { /* nada */ } }
    if (!hay) return null;
    o.landing = location.pathname; o.t = Date.now();
    return o;
  }
  /* sin aceptar, el origen vive solo en la memoria de esta página */
  var origenMemoria = null;
  function origen() {
    var guardado = null;
    if (acepto()) {
      try { guardado = JSON.parse(leer(CLAVE_ORIGEN) || 'null'); } catch (e) { guardado = null; }
      if (guardado && Date.now() - guardado.t > 30 * 864e5) guardado = null;
    }
    if (!guardado) guardado = origenMemoria || (origenMemoria = origenActual());
    if (guardado && acepto() && !leer(CLAVE_ORIGEN)) guardar(CLAVE_ORIGEN, JSON.stringify(guardado));
    return guardado || {};
  }
  function propsOrigen() {
    var o = origen(), p = {};
    if (o.utm_source) p.ft_source = o.utm_source;
    if (o.utm_medium) p.ft_medium = o.utm_medium;
    if (o.utm_campaign) p.ft_campaign = o.utm_campaign;
    if (o.gclid || o.gbraid || o.wbraid) p.ft_click = 'google';
    else if (o.fbclid) p.ft_click = 'meta';
    else if (o.ttclid) p.ft_click = 'tiktok';
    if (o.referrer) p.ft_referrer = o.referrer;
    return p;
  }

  /* ---------- Insightfy ---------- */
  var cola = [];
  function insightfy(nombre, props) {
    if (noRastrear) return;
    if (w.insightfy) w.insightfy.track(nombre, props);
    else if (cola.length < 50) cola.push([nombre, props]);
  }
  function cargarScript(src, attrs, alCargar) {
    var s = document.createElement('script');
    s.async = true; s.src = src;
    Object.keys(attrs || {}).forEach(function (k) { s.setAttribute(k, attrs[k]); });
    if (alCargar) s.onload = alCargar;
    document.head.appendChild(s);
  }
  var comun = { 'data-website-id': INSIGHTFY_SITE, 'data-host': '/_i', 'data-domains': 'terreno.todocdmx.com', 'data-do-not-track': 'true' };
  function arrancarInsightfy() {
    if (noRastrear) return;
    cargarScript('/_i/t.js', Object.assign({ 'data-anonymous': acepto() ? 'false' : 'true' }, comun), function () {
      if (w.insightfy && w.insightfy.consent) w.insightfy.consent(acepto());
      while (cola.length && w.insightfy) { var e = cola.shift(); w.insightfy.track(e[0], e[1]); }
    });
    arrancarGrabador();
  }
  /* la grabación, solo con aceptación: entra al primer gesto (o a los 6 s) para no frenar la carga */
  var grabadorListo = false;
  function arrancarGrabador() {
    if (grabadorListo || !acepto()) return;
    function grabador() {
      if (grabadorListo) return; grabadorListo = true;
      ['pointerdown', 'scroll', 'keydown'].forEach(function (ev) { removeEventListener(ev, grabador); });
      /* la grabación tapa todo el texto y lo que se escribe (el aviso de privacidad lo promete) */
      cargarScript('/_i/r.js', Object.assign({ 'data-mask-text': 'true' }, comun));
    }
    ['pointerdown', 'scroll', 'keydown'].forEach(function (ev) { addEventListener(ev, grabador, { passive: true, once: true }); });
    setTimeout(grabador, 6000);
  }

  /* ---------- Google Tag Manager: solo con aceptación (nada con GPC/DNT) ---------- */
  var gtmCargado = false;
  function concederGoogle() {
    if (acepto()) gtag('consent', 'update', { ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted', analytics_storage: 'granted' });
  }
  function cargarGTM() {
    if (gtmCargado || !acepto()) return;
    gtmCargado = true;
    concederGoogle();
    w.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    cargarScript('https://www.googletagmanager.com/gtm.js?id=' + GTM_ID);
  }

  /* ---------- un evento a todos los destinos ---------- */
  function idEvento() {
    if (w.crypto && crypto.randomUUID) return crypto.randomUUID();
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }
  function cookie(n) { var m = document.cookie.match(new RegExp('(?:^|; )' + n + '=([^;]*)')); return m ? decodeURIComponent(m[1]) : ''; }
  /* meta: nombre de evento estándar de Meta (Contact, Lead, ViewContent) o vacío */
  function medir(nombre, props, meta) {
    props = props || {};
    var conOrigen = Object.assign({}, props, propsOrigen());
    insightfy(nombre, conOrigen);
    if (noRastrear) return;
    /* sin aceptar no va nada a Google ni a Meta: GTM no está cargado y el dataLayer no se llena */
    if (!acepto()) return;
    var eventId = idEvento();
    w.dataLayer.push(Object.assign({ event: nombre, event_id: eventId, meta_event: meta || '' }, conOrigen));
    if (meta && w.fetch) {
      /* API de conversiones (servidor de Vercel): mismo event_id que el píxel para no contar doble */
      var cuerpo = JSON.stringify({ event_name: meta, event_id: eventId, url: location.href, fbp: cookie('_fbp'), fbc: cookie('_fbc'), props: props });
      try { fetch('/api/meta', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: cuerpo, keepalive: true }).catch(function () {}); } catch (e) { /* nada */ }
    }
  }
  w.lcMedir = medir;

  /* ---------- aviso de consentimiento ---------- */
  function aviso() {
    document.querySelectorAll('[data-cambiar-consentimiento]').forEach(function (b) {
      b.addEventListener('click', w.lcCambiarConsentimiento);
    });
    var estado = document.getElementById('estado-consentimiento');
    if (estado) estado.textContent = noRastrear ? 'Tu navegador pide no ser rastreado: no medimos nada.' : (leer(CLAVE) === 'si' ? 'Aceptaste la medición completa: Google Analytics, el píxel de Meta y la grabación.' : (leer(CLAVE) === 'no' ? 'Rechazaste la medición completa: solo contamos tu visita de forma anónima.' : 'Todavía no eliges.'));
    var caja = document.getElementById('consentimiento');
    if (!caja) return;
    if (noRastrear || leer(CLAVE)) { caja.hidden = true; return; }
    caja.hidden = false;
    caja.addEventListener('click', function (e) {
      var b = e.target.closest('[data-consentimiento]');
      if (!b) return;
      var si = b.getAttribute('data-consentimiento') === 'si';
      guardar(CLAVE, si ? 'si' : 'no');
      caja.hidden = true;
      if (si) {
        origen();
        cargarGTM();
        if (w.insightfy && w.insightfy.consent) w.insightfy.consent(true);
        arrancarGrabador();
      }
      insightfy('consentimiento', { decision: si ? 'acepta' : 'rechaza' });
    });
  }
  /* el aviso de privacidad trae un botón para cambiar de opinión */
  w.lcCambiarConsentimiento = function () {
    borrar(CLAVE); borrar(CLAVE_ORIGEN);
    location.reload();
  };

  /* ---------- qué se mide en la página ---------- */
  function lugar(el) {
    if (el.closest('header.top')) return 'encabezado';
    if (el.closest('.hero')) return 'portada';
    if (el.closest('.mbar')) return 'barra_celular';
    if (el.closest('#contacto')) return 'contacto';
    if (el.closest('#plano')) return 'plano';
    var s = el.closest('section[id]'); return s ? s.id : 'otro';
  }
  function simDe(el) { var a = el.closest('article.sim'); return a ? a.id.replace(/^sim-/, '') : ''; }

  function cablear() {
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a, button, summary');
      if (!a) return;
      var href = a.getAttribute('href') || '';
      if (/^https:\/\/wa\.me\//.test(href)) return medir('whatsapp_click', { placement: lugar(a), con_mensaje: href.indexOf('text=') > 0 ? 'si' : 'no' }, 'Contact');
      if (/^tel:/.test(href)) return medir('phone_click', { placement: lugar(a) }, 'Contact');
      if (/^mailto:/.test(href)) return medir('email_click', { placement: lugar(a) }, 'Contact');
      if (/google\.[a-z.]+\/maps/.test(href)) return medir('map_open', { placement: lugar(a) });
      if (a.classList.contains('lb-open')) return medir('gallery_original', { imagen: (href.split('/').pop() || '').slice(0, 60) });
      if (a.closest('.hd-links')) return medir('hd_open', { sim: simDe(a), vista: /planta/i.test(a.textContent) ? 'planta' : 'dron' });
      if (a.classList.contains('zoom')) return medir('gallery_open', { imagen: (href.split('/').pop() || '').slice(0, 60), sim: simDe(a) });
      if (a.closest('.sim-index')) return medir('sim_select', { sim: href.replace('#sim-', '') });
      if (a.classList.contains('menu-btn')) return medir('menu_toggle', { abierto: a.getAttribute('aria-expanded') === 'true' ? 'no' : 'si' });
      if (a.tagName === 'SUMMARY') {
        var abierto = a.parentNode.open;
        if (!abierto) medir('faq_open', { pregunta: a.textContent.trim().slice(0, 60) });
        return;
      }
      if (/^#/.test(href)) return medir(a.closest('#menu') ? 'nav_click' : 'cta_click', { destino: href.slice(1), placement: lugar(a) });
    }, true);

    /* formulario: empezar a llenarlo y mandarlo (abre WhatsApp) */
    var form = document.getElementById('lead');
    if (form) {
      var empezado = false;
      form.addEventListener('focusin', function () { if (!empezado) { empezado = true; medir('form_start', {}); } });
      form.addEventListener('change', function (e) { if (e.target.name === 'interes') medir('form_interes', { interes: e.target.id }); });
      form.addEventListener('submit', function () {
        var r = form.querySelector('input[name=interes]:checked');
        medir('generate_lead', {
          interes: r ? r.id : '', interes_texto: r ? r.value : '',
          con_nombre: form.nombre.value.trim() ? 'si' : 'no', con_empresa: form.empresa.value.trim() ? 'si' : 'no', con_uso: form.uso.value.trim() ? 'si' : 'no'
        }, 'Lead');
      }, true);
    }

    /* secciones vistas (una vez cada una) */
    var vistas = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var id = en.target.id;
        if (!en.isIntersecting || vistas[id]) return;
        vistas[id] = true;
        medir('section_view', { section: id }, id === 'plano' ? 'ViewContent' : '');
      });
    }, { threshold: 0.35 });
    document.querySelectorAll('main section[id], article.sim[id]').forEach(function (s) { io.observe(s); });

    /* videos: primera reproducción de cada uno */
    var vistos = {};
    document.querySelectorAll('video').forEach(function (v) {
      v.addEventListener('play', function () {
        var n = (v.currentSrc || '').split('/').pop().replace(/\.mp4.*$/, '') || 'video';
        if (vistos[n]) return; vistos[n] = true;
        medir('video_play', { video: n });
      });
    });

    /* profundidad de lectura para GA4 (Insightfy la mide solo) */
    var marcas = [25, 50, 75, 90], hechas = {};
    addEventListener('scroll', function () {
      var alto = document.documentElement.scrollHeight - innerHeight;
      if (alto <= 0 || !acepto()) return;
      var pct = (scrollY / alto) * 100;
      marcas.forEach(function (m) { if (pct >= m && !hechas[m]) { hechas[m] = true; w.dataLayer.push({ event: 'scroll_depth', percent: m }); } });
    }, { passive: true });
  }

  origen();
  arrancarInsightfy();
  cargarGTM();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { aviso(); cablear(); });
  else { aviso(); cablear(); }
})();
