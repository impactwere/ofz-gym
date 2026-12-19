// Cierra el panel generado (panel/index.html) igual que el resto de la web: CSP con la huella sha256 de cada script en línea,
// política de referer, descripción y pie con el aviso legal. Lo usa construir.mjs; también se puede lanzar suelto:
//   node fuente/seguridad.mjs panel/index.html
// Las huellas se calculan sobre el texto con saltos de línea LF, que es como lo guarda git y lo sirve GitHub Pages
// (.gitattributes fija eol=lf para los .html).
import crypto from 'node:crypto';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const huella = (s) => `'sha256-${crypto.createHash('sha256').update(s, 'utf8').digest('base64')}'`;

// Accesibilidad del panel (WCAG 1.4.3 contraste y nombre del tooltip), aquí porque el panel sale del bot y no se edita a
// mano. Cada cambio es texto exacto: si el bot cambia y deja de encontrarse, avisa en vez de fallar en silencio.
function accesible(h) {
  const cambios = [
    ['--tenue:#7f7c77', '--tenue:#96938e'],                                   // texto tenue: 4,4:1 → 6:1 sobre el fondo
    ['background:var(--morado);color:#fff}', 'background:var(--morado);color:#0c0c0d}'], // avatar sobre naranja: 3,1:1 → 6,3:1
    // la etiqueta flotante repite lo que el elemento ya anuncia con su aria-label: para el lector de pantalla sobra
    ["tip.setAttribute('role', 'tooltip');", "tip.setAttribute('role', 'tooltip'); tip.setAttribute('aria-hidden', 'true');"],
  ];
  for (const [de, a] of cambios) {
    if (h.includes(a)) continue;
    if (!h.includes(de)) { console.warn(`seguridad.mjs (accesibilidad): ya no encuentro «${de}» en el panel`); continue; }
    h = h.split(de).join(a);
  }
  return h;
}

export function blindarPanel(h) {
  h = h.split('\r\n').join('\n');
  h = accesible(h);
  // quita lo que pusiera una pasada anterior, para que sea idempotente
  h = h.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>\n/g, '').replace(/<meta name="referrer"[^>]*>\n/g, '')
    .replace(/<meta name="description" content="Panel de recepción[^>]*>\n/g, '').replace(/<p class="pie-legal">[\s\S]*?<\/p>\n(?=<\/body>)/g, '');
  const enLinea = [...h.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*type="application\/(?:ld\+)?json")[^>]*>([\s\S]*?)<\/script>/g)].map((m) => huella(m[1]));
  const csp = [
    "default-src 'self'",
    `script-src 'self' ${enLinea.join(' ')}`.trim(),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
  const ancla = '<meta name="robots" content="noindex">\n';
  if (!h.includes(ancla)) throw new Error('El panel ha cambiado: no encuentro la meta robots para poner la CSP detrás');
  h = h.replace(ancla, `${ancla}<meta http-equiv="Content-Security-Policy" content="${csp}">\n<meta name="referrer" content="strict-origin-when-cross-origin">\n`
    + '<meta name="description" content="Panel de recepción de OFZ Gym (demostración de ImpactWere): socios, pagos, clases y conversaciones del asistente.">\n');
  if ((h.match(/<\/body>/g) || []).length !== 1) throw new Error('El panel ha cambiado: no hay un único </body>');
  h = h.replace('</body>', '<p class="pie-legal">Demostración de ImpactWere con datos inventados: no es el panel real de OFZ Gym. <a href="../privacidad.html">Aviso legal y privacidad</a></p>\n</body>');
  return h;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const f = process.argv[2] || 'panel/index.html';
  fs.writeFileSync(f, blindarPanel(fs.readFileSync(f, 'utf8')));
  console.log(`CSP y pie legal puestos en ${f}`);
}
