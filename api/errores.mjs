// Recibe los errores del navegador (assets/js/errores.js) y los pasa a rabbit-tracer.
// Así el DSN vive solo en Vercel (RABBIT_DSN) y la página no se conecta a otro dominio.
import { reportar } from './_rabbit.mjs';

const ORIGEN = 'https://terreno.todocdmx.com';

function texto(v, max) {
  return typeof v === 'string' ? v.slice(0, max) : '';
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).end();
  const origin = req.headers.origin || '';
  if (origin && origin !== ORIGEN) return res.status(403).end();
  if (Number(req.headers['content-length'] || 0) > 16000) return res.status(413).end();

  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = null; } }
  if (!b || typeof b !== 'object' || !texto(b.mensaje, 1000)) return res.status(400).end();

  const pagina = texto(b.pagina, 300);
  await reportar({
    tipo: texto(b.tipo, 100) || 'Error',
    mensaje: texto(b.mensaje, 1000),
    pila: texto(b.pila, 8000) || (b.archivo ? `    at ? (${texto(b.archivo, 300)}:${Number(b.linea) || 0}:${Number(b.columna) || 0})` : ''),
    url: pagina.startsWith(ORIGEN) ? pagina : ORIGEN + '/',
    navegador: texto(req.headers['user-agent'], 300),
    lado: 'navegador',
  });
  return res.status(204).end();
}
