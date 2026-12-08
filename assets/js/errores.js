/* Errores de la página → rabbit-tracer (servidor propio de errores), por /api/errores.
 *
 * Solo manda fallos de los scripts de este sitio (no de extensiones del navegador): el mensaje, el
 * archivo, la línea y la pila. Sin cookies, sin nada guardado en el navegador y sin lo que la persona
 * escribe. Como mucho 5 por página y sin repetir el mismo mensaje.
 */
(function () {
  'use strict';
  var w = window;
  var vistos = {};
  var enviados = 0;
  var ORIGEN = location.origin;

  function propio(archivo, pila) {
    var texto = String(archivo || '') + '\n' + String(pila || '');
    if (/(chrome|moz|safari)-extension:|webkit-masked-url:/.test(texto)) return false;
    return !archivo || String(archivo).indexOf(ORIGEN) === 0;
  }

  function mandar(datos) {
    if (enviados >= 5) return;
    var llave = datos.tipo + ':' + datos.mensaje;
    if (vistos[llave]) return;
    vistos[llave] = 1;
    enviados++;
    datos.pagina = location.origin + location.pathname;
    var cuerpo = JSON.stringify(datos).slice(0, 12000);
    try {
      if (navigator.sendBeacon && navigator.sendBeacon('/api/errores', new Blob([cuerpo], { type: 'application/json' }))) return;
    } catch (e) { /* sigue con fetch */ }
    try {
      fetch('/api/errores', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: cuerpo, keepalive: true })['catch'](function () {});
    } catch (e) { /* nada */ }
  }

  w.addEventListener('error', function (ev) {
    if (!ev || ev.target !== w) return; // fallos de carga de imágenes o scripts: no
    var err = ev.error;
    var mensaje = String((err && err.message) || ev.message || '');
    if (!mensaje || mensaje === 'Script error.') return;
    var pila = err && err.stack ? String(err.stack) : '';
    if (!propio(ev.filename, pila)) return;
    mandar({ tipo: (err && err.name) || 'Error', mensaje: mensaje, pila: pila, archivo: ev.filename || '', linea: ev.lineno || 0, columna: ev.colno || 0 });
  });

  w.addEventListener('unhandledrejection', function (ev) {
    var r = ev && ev.reason;
    var mensaje = r && r.message ? String(r.message) : String(r);
    var pila = r && r.stack ? String(r.stack) : '';
    if (!mensaje || !propio('', pila)) return;
    mandar({ tipo: (r && r.name) || 'UnhandledRejection', mensaje: mensaje, pila: pila, archivo: '', linea: 0, columna: 0 });
  });
})();
