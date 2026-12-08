// Manda un error a rabbit-tracer (compatible con Sentry) con el DSN de la variable RABBIT_DSN de Vercel.
// Sin RABBIT_DSN no hace nada. Nunca manda IP, cookies ni datos de la persona.
import { randomUUID } from 'node:crypto';

function dsn() {
  const v = process.env.RABBIT_DSN;
  if (!v) return null;
  try {
    const u = new URL(v);
    const proyecto = u.pathname.replace(/^\/+|\/+$/g, '');
    if (!u.username || !/^\d+$/.test(proyecto)) return null;
    return { llave: u.username, url: `${u.protocol}//${u.host}/api/${proyecto}/store/` };
  } catch {
    return null;
  }
}

// Convierte una pila de JS (Chrome, Firefox o Safari) en marcos de Sentry, del más viejo al más nuevo.
export function marcos(pila) {
  const out = [];
  for (const linea of String(pila || '').split('\n').slice(0, 40)) {
    let m = linea.match(/^\s*at (?:(.+?) \()?(.+?):(\d+):(\d+)\)?\s*$/);
    if (!m) {
      const f = linea.match(/^\s*(.*?)@(.+?):(\d+):(\d+)\s*$/);
      if (f) m = [f[0], f[1], f[2], f[3], f[4]];
    }
    if (!m) continue;
    const archivo = m[2].split('?')[0].slice(0, 300);
    out.push({ function: (m[1] || '?').slice(0, 120), filename: archivo, abs_path: archivo, lineno: Number(m[3]), colno: Number(m[4]), in_app: true });
  }
  return out.reverse();
}

export async function reportar({ tipo, mensaje, pila, url, navegador, lado, extra }) {
  const d = dsn();
  if (!d) return false;
  const frames = marcos(pila);
  const evento = {
    event_id: randomUUID().replace(/-/g, ''),
    timestamp: new Date().toISOString(),
    platform: 'javascript',
    level: 'error',
    logger: lado === 'servidor' ? 'vercel' : 'navegador',
    environment: process.env.VERCEL_ENV || 'production',
    release: (process.env.VERCEL_GIT_COMMIT_SHA || '').slice(0, 12) || undefined,
    server_name: 'terreno.todocdmx.com',
    tags: { lado: lado || 'navegador' },
    request: url ? { url, headers: navegador ? { 'User-Agent': navegador } : {} } : undefined,
    exception: {
      values: [{
        type: String(tipo || 'Error').slice(0, 100),
        value: String(mensaje || '').slice(0, 1000),
        stacktrace: frames.length ? { frames } : undefined,
      }],
    },
    extra: extra || undefined,
  };
  try {
    const r = await fetch(d.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Sentry-Auth': `Sentry sentry_version=7, sentry_client=terreno/1.0, sentry_key=${d.llave}`,
      },
      body: JSON.stringify(evento),
      signal: AbortSignal.timeout(4000),
    });
    return r.ok;
  } catch {
    return false;
  }
}
