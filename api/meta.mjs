// API de conversiones de Meta para terreno.todocdmx.com.
// El navegador llama aquí solo si la persona aceptó la medición; manda el mismo event_id que el píxel
// para que Meta no cuente doble. No recibe ni manda nombre, teléfono ni correo: solo IP, navegador,
// cookies del píxel (_fbp/_fbc) y la URL. Sin META_PIXEL_ID y META_CAPI_TOKEN en Vercel no hace nada.
import { reportar } from './_rabbit.mjs';

const PERMITIDOS = new Set(['Contact', 'Lead', 'ViewContent']);
const ORIGEN = 'https://terreno.todocdmx.com';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).end();
  const pixel = process.env.META_PIXEL_ID;
  const token = process.env.META_CAPI_TOKEN;
  if (!pixel || !token) return res.status(204).end();
  const origin = req.headers.origin || '';
  if (origin && origin !== ORIGEN) return res.status(403).end();
  if (req.headers.dnt === '1' || req.headers['sec-gpc'] === '1') return res.status(204).end();

  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = null; } }
  if (!b || !PERMITIDOS.has(b.event_name) || typeof b.event_id !== 'string' || b.event_id.length > 64) {
    return res.status(400).end();
  }
  const url = typeof b.url === 'string' && b.url.startsWith(ORIGEN) ? b.url.split('#')[0].slice(0, 500) : ORIGEN + '/';
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const user_data = { client_ip_address: ip || undefined, client_user_agent: String(req.headers['user-agent'] || '').slice(0, 400) };
  if (typeof b.fbp === 'string' && /^fb\.\d\.\d+\.\d+$/.test(b.fbp)) user_data.fbp = b.fbp;
  if (typeof b.fbc === 'string' && /^fb\.\d\.\d+\.[A-Za-z0-9_-]+$/.test(b.fbc)) user_data.fbc = b.fbc;
  const custom_data = {};
  const p = b.props && typeof b.props === 'object' ? b.props : {};
  for (const k of ['placement', 'interes', 'section']) if (typeof p[k] === 'string') custom_data[k] = p[k].slice(0, 60);

  const evento = { event_name: b.event_name, event_time: Math.floor(Date.now() / 1000), event_id: b.event_id, event_source_url: url, action_source: 'website', user_data, custom_data };
  const cuerpo = { data: [evento] };
  if (process.env.META_TEST_EVENT_CODE) cuerpo.test_event_code = process.env.META_TEST_EVENT_CODE;
  try {
    const r = await fetch(`https://graph.facebook.com/v21.0/${pixel}/events?access_token=${encodeURIComponent(token)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo), signal: AbortSignal.timeout(4000),
    });
    if (!r.ok) await reportar({ tipo: 'MetaCapiError', mensaje: `Meta respondió ${r.status} a ${b.event_name}`, url, lado: 'servidor' });
    return res.status(r.ok ? 204 : 502).end();
  } catch (e) {
    await reportar({ tipo: (e && e.name) || 'Error', mensaje: `API de conversiones: ${(e && e.message) || e}`, pila: e && e.stack, url, lado: 'servidor' });
    return res.status(502).end();
  }
}
