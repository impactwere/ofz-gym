// El bot de OFZ Gym funcionando dentro del navegador (sin servidor), para GitHub Pages.
// Es el MISMO código que el bot de verdad (Proyectos/OFZ_Gym/BOT_ofz-gym-bot/src): aquí solo se cambian el disco
// (localStorage) y el servidor (las llamadas /api/... del panel se atienden en esta misma página).
// La web y el panel comparten los datos: una clase reservada en el chat de la web aparece en el panel.
import * as app from 'bot/app.js';
import { estado } from 'bot/datos/estado.js';
import { generarDatos } from 'bot/datos/generar.js';
import { negocio, RAIZ_WEB } from 'bot/config.js';
import fs from 'node:fs';

const CLAVE = 'ofz-fs:/datos/estado.json';
const VERSION = 'ofz-demo-v1'; // si cambian los datos de ejemplo, subir el número: se regeneran en todos los navegadores
const listo = (async () => {
  if (localStorage.getItem('ofz-demo-version') !== VERSION || !fs.existsSync('/datos/pagos-socios.xlsx') || !fs.existsSync('/datos/estado.json')) {
    await generarDatos();
    localStorage.setItem('ofz-demo-version', VERSION);
  }
})();

// Otra pestaña (la web o el panel) ha guardado: se cargan sus datos para que las dos vean lo mismo
addEventListener('storage', (e) => {
  if (e.key !== CLAVE || !e.newValue) return;
  try { const nuevo = JSON.parse(e.newValue); for (const k of Object.keys(estado)) delete estado[k]; Object.assign(estado, nuevo); } catch { /* a medias: la siguiente vale */ }
});

// Lo que en el servidor hace un temporizador: listas de espera que caducan y pagos por apuntar
listo.then(() => setInterval(() => { try { app.revisarEsperas(); } catch (e) { console.error(e); } app.reintentarPagos().catch(() => {}); }, 60 * 1000));

const txt = (x) => (typeof x === 'string' ? x : '');
const R = (codigo, datos) => ({ codigo, datos });
const rutas = {
  'GET /api/estado': async (d, url) => R(200, await app.vista(url.searchParams.get('tel') || '', 'recepcion')),
  'POST /api/panel': async (d) => { const r = await app.accionPanel(txt(d.accion), d); return R(r?.error ? 409 : 200, r || { ok: true }); },
  'POST /api/mensaje': async (d) => {
    const tel = txt(d.tel); const texto = txt(d.texto); const id = txt(d.id); const titulo = txt(d.titulo);
    if (!/^\d{8,15}$/.test(tel) || (!texto.trim() && !id)) return R(400, { error: 'Mensaje no válido' });
    await app.recibir(tel, { texto: texto.slice(0, 2000), id: id.slice(0, 200), titulo: titulo.slice(0, 60) });
    return R(200, { ok: true });
  },
  'POST /api/contacto': async () => R(200, { tel: app.nuevoContacto() }),
  'GET /api/recordatorios': async () => R(200, await app.previsualizarRecordatorios()),
  'POST /api/recordatorios': async (d) => (Array.isArray(d.numeros) ? R(200, await app.enviarRecordatorios(d.numeros.slice(0, 500))) : R(400, { error: 'Falta la lista de socios' })),
  'POST /api/staff/mensaje': async (d) => {
    const tel = txt(d.tel); const texto = txt(d.texto);
    if (!/^\d{8,15}$/.test(tel) || !texto.trim()) return R(400, { error: 'Falta el teléfono o el texto' });
    await app.mensajeStaff(tel, texto.slice(0, 2000)); return R(200, { ok: true });
  },
  'POST /api/staff/devolver': async (d) => { app.devolverAlBot(txt(d.tel)); return R(200, { ok: true }); },
  'POST /api/aviso/resolver': async (d) => { app.resolverAviso(txt(d.id)); return R(200, { ok: true }); },
  'POST /api/sin-entender/revisado': async (d) => { app.revisarSinEntender(txt(d.id)); return R(200, { ok: true }); },
  'POST /api/reiniciar': async () => R(200, await app.reiniciar()),
};

async function atender(metodo, url, cuerpo, quien) {
  await listo;
  const ruta = url.pathname.replace(/^.*(\/api\/)/, '$1');
  let d = {}; try { d = cuerpo ? JSON.parse(cuerpo) : {}; } catch { return R(400, { error: 'JSON no válido' }); }
  try {
    return await (async () => {
      // pago de la pasarela de demostración (pago/) y confirmación desde el panel
      const m = ruta.match(/^\/api\/pago\/([a-z0-9]+)$/);
      if (m && metodo === 'GET') return R(200, (await app.infoPago(m[1])) || { error: 'No existe' });
      if (m && metodo === 'POST') { const r = await app.confirmarPago(m[1], { metodo: txt(d.metodo) || 'Tarjeta (enlace)', quien: txt(d.quien) || quien }); return R(r.error ? 409 : 200, r.error ? { error: r.error } : { ok: true, ...r }); }
      const f = rutas[`${metodo} ${ruta}`];
      return f ? await f(d, url) : R(404, { error: 'No encontrado' });
    })();
  } catch (e) { console.error(e); return R(500, { error: 'Error interno' }); }
}

// fetch('/api/…') se atiende aquí; cualquier otra petición sale a internet como siempre
const fetchReal = globalThis.fetch.bind(globalThis);
globalThis.fetch = async (entrada, op = {}) => {
  const url = new URL(typeof entrada === 'string' ? entrada : entrada.url, location.href);
  if (url.origin !== location.origin || !/\/api\//.test(url.pathname)) return fetchReal(entrada, op);
  let quien = ''; try { quien = decodeURIComponent(new Headers(op.headers || {}).get('X-Quien') || '').replace(/[^\p{L}\p{N} .'-]/gu, '').trim().slice(0, 40); } catch { /* nada */ }
  const { codigo, datos } = await atender((op.method || 'GET').toUpperCase(), url, op.body, quien);
  return new Response(JSON.stringify(datos), { status: codigo, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};

globalThis.BOT = { negocio, listo, estado, raiz: RAIZ_WEB };
