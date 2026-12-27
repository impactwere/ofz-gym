// Construye lo que publica GitHub Pages a partir del bot de OFZ Gym:
//   js/bot.js         el motor del bot (mismo código que Proyectos/OFZ_Gym/BOT_ofz-gym-bot/src) para el navegador
//   js/datos-gym.js   horario, tarifas y preguntas de negocio.json para la web (la web y el bot dicen lo mismo)
//   panel/index.html  el panel del bot (Bot/public/index.html) con acceso, vuelta a la web y el motor dentro
//   assets/fuentes/   la letra del panel
// Uso:  npm run construir        (BOT_DIR=<carpeta del bot> si no está en ../BOT_ofz-gym-bot)
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { blindarPanel } from './seguridad.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, '..');
const BOT = path.resolve(process.env.BOT_DIR || path.join(RAIZ, '..', 'BOT_ofz-gym-bot'));
if (!fs.existsSync(path.join(BOT, 'src', 'app.js'))) { console.error(`No encuentro el bot en ${BOT} (pon BOT_DIR=...)`); process.exit(1); }

const ADAPT = path.join(AQUI, 'adaptadores');
const nodo = {
  'node:fs': path.join(ADAPT, 'fs.js'),
  'node:path': path.join(ADAPT, 'path.js'),
  'node:async_hooks': path.join(ADAPT, 'async_hooks.js'),
  'node:crypto': path.join(ADAPT, 'crypto.js'),
  'node:url': path.join(ADAPT, 'url.js'),
  'node:os': path.join(ADAPT, 'os.js'),
};
// varios.js lleva todos los sustitutos; cada módulo de Node lee la parte que le toca
const reexporta = {
  'path.js': "import { path } from './varios.js'; export default path; export const { join, resolve, dirname, basename, extname, sep } = path;",
  'async_hooks.js': "export { AsyncLocalStorage } from './varios.js';",
  'crypto.js': "import { crypto } from './varios.js'; export default crypto;",
  'url.js': "export { fileURLToPath } from './varios.js';",
  'os.js': "export default { tmpdir: () => '/tmp' };",
};
for (const [f, c] of Object.entries(reexporta)) fs.writeFileSync(path.join(ADAPT, f), `// generado por construir.mjs\n${c}\n`);

const navegador = {
  name: 'bot-en-el-navegador',
  setup(b) {
    b.onResolve({ filter: /^node:/ }, (a) => (nodo[a.path] ? { path: nodo[a.path] } : { errors: [{ text: `Módulo de Node sin sustituto: ${a.path}` }] }));
    // el Excel: la versión de navegador de ExcelJS, con lectura y escritura por el «disco» de localStorage
    b.onResolve({ filter: /^exceljs$/ }, () => ({ path: path.join(ADAPT, 'exceljs.js') }));
    b.onResolve({ filter: /^exceljs\/dist\// }, (a) => ({ path: path.join(BOT, 'node_modules', a.path) }));
    // la configuración del bot lee archivos y variables del servidor: en el navegador se usa la suya
    const CONFIG = path.join(AQUI, 'config-navegador.js');
    b.onResolve({ filter: /(^|\/)config\.js$/ }, (a) => (a.path.startsWith('bot/') || a.path.startsWith('.') ? { path: CONFIG } : undefined));
    b.onResolve({ filter: /^bot\// }, (a) => ({ path: path.join(BOT, 'src', a.path.slice(4)) }));
    b.onResolve({ filter: /^bot-ficha$/ }, () => ({ path: path.join(BOT, 'negocio.json') }));
  },
};

await build({
  entryPoints: [path.join(AQUI, 'entrada.js')],
  bundle: true, minify: true, format: 'iife', target: 'es2022', charset: 'utf8', legalComments: 'none',
  outfile: path.join(RAIZ, 'js', 'bot.js'),
  banner: { js: '/* Asistente de WhatsApp de OFZ Gym (ImpactWere), demostración en el navegador. Socios y pagos de ejemplo inventados. */\nvar process={env:{},pid:1};var Buffer={from:(s)=>(typeof s==="string"?s:s instanceof ArrayBuffer?new Uint8Array(s):s)};var global=globalThis;' },
  plugins: [navegador], logLevel: 'warning',
});

// --- los datos de la web, sacados de la misma ficha que usa el bot ---------------------------------------
const N = JSON.parse(fs.readFileSync(path.join(BOT, 'negocio.json'), 'utf8'));
const web = {
  clases: N.clases, tarifas: N.tarifas, matricula: N.matricula, otrasTarifas: N.otrasTarifas, taquillas: N.taquillas,
  entrenamientoPersonal: N.entrenamientoPersonal, apertura: N.apertura, aperturaHoras: N.aperturaHoras,
};
fs.writeFileSync(path.join(RAIZ, 'js', 'datos-gym.js'), `/* generado por fuente/construir.mjs a partir de Bot/negocio.json: no editar aquí */\nwindow.GYM=${JSON.stringify(web)};\n`);

// --- el panel ----------------------------------------------------------------------------------
let h = fs.readFileSync(path.join(BOT, 'public', 'index.html'), 'utf8').split('\r\n').join('\n');
const cambia = (de, a, que) => { if (!h.includes(de)) throw new Error(`El panel ha cambiado: no encuentro ${que}`); h = h.replace(de, a); };
h = h.replaceAll('url(/fuentes/', 'url(../assets/fuentes/');
// los colores de OFZ (negro y naranja de sus columnas) desde el primer pintado, no solo al llegar los datos
cambia('/* Identidad de hecsport.com: negro, morado de acción, verde neón de «vivo», Fira Sans y la franja diagonal */', '/* Identidad de OFZ Gym: negro, naranja de acción (el de las columnas del centro), ámbar y la franja diagonal */', 'el comentario de identidad');
cambia('--tinta:#eeebf3; --suave:#a9a3b3; --tenue:#7d7787;', '--tinta:#efede9; --suave:#aaa7a1; --tenue:#7f7c77;', 'los grises');
cambia('--morado:#7848a8; --morado-hi:#9860c8; --morado-txt:#c9a6f0; --morado-suave:#7848a82e;', '--morado:#ff5a1f; --morado-hi:#ff7a45; --morado-txt:#ffa47e; --morado-suave:#ff5a1f2e;', 'el color de acción');
cambia('background:linear-gradient(90deg,var(--morado) 0 30%,transparent 30% 45%,var(--verde) 45% 100%)', 'background:linear-gradient(90deg,var(--morado) 0 30%,transparent 30% 45%,#ffb020 45% 100%)', 'la franja');
h = h.replaceAll('.btn.p{background:var(--morado);border-color:var(--morado);color:#fff;', '.btn.p{background:var(--morado);border-color:var(--morado);color:#0c0c0d;');
// colores de cada clase: los mismos que el horario de la web (js/sitio.js)
cambia('.c-pilates{color:#d1a3ff}.c-funcional{color:#ffa463}.c-tonofit{color:#4fe0c2}.c-balance{color:#7fb2ff}.c-stretch{color:#f5d76e}.c-suspension{color:#ff8fc4}.c-hiit{color:#ff7a7a}',
  '.c-smallgroup{color:#ff7a45}.c-pilates{color:#6fc2b0}.c-step{color:#ffb020}.c-combo{color:#ff7a9c}.c-gap{color:#94a1ff}.c-fitness{color:#6cc0ee}.c-abdomen{color:#c3c7cf}', 'los colores de las clases');
// cabecera: el logo de OFZ es ancho; la franja va detrás del nombre y los textos caben en una línea
// en el teléfono y la tableta: campos de 16 px (el iPhone amplía la página al tocar uno más pequeño), botones que se aciertan y una cabecera que cabe
cambia('</head>', '<style>@media (max-width:1100px),(pointer:coarse){#soy,#texto{font-size:16px!important}.ver{min-height:32px}}@media (min-width:701px) and (max-width:1000px){.barra .chip,.barra .sub{display:none}}</style>\n</head>', 'el final de la cabecera');
cambia('.marca-txt{margin-left:40px;', '.marca-txt{margin-left:46px;', 'el hueco del nombre');
h = h.replace('.franja{position:absolute;left:86px;', '.franja{position:absolute;left:206px;');
cambia('<span class="sub">Asistente de WhatsApp y panel de recepción</span>', '<span class="sub">Panel de recepción</span>', 'el subtítulo');
h = h.replaceAll('src="/logo.png"', 'src="../assets/marca/logo-panel.png"');
cambia('<link rel="icon" href="/logo.png">', '<link rel="icon" href="../assets/marca/icono-48.png" type="image/png">\n<meta name="robots" content="noindex">\n<meta name="theme-color" content="#0c0c0d">\n<link rel="stylesheet" href="../css/acceso.css">', 'el icono');
cambia('<header class="barra">', '<header class="barra">\n  <a class="volver" href="../" title="Volver a la web de OFZ Gym" aria-label="Volver a la web de OFZ Gym">←</a>', 'la cabecera');
cambia('<span class="chip">Datos de demostración</span>', '<span class="chip" title="Los datos de esta demostración viven solo en este navegador">Demostración</span>', 'el aviso de demostración');
// el motor del bot va antes que el código del panel: sus fetch('/api/...') los atiende él
cambia('</main>\n\n<script>', '</main>\n\n<script src="../js/bot.js"></script>\n<script src="../js/acceso.js"></script>\n<script>', 'el código del panel');
fs.mkdirSync(path.join(RAIZ, 'panel'), { recursive: true });
// CSP con huellas, referer, descripción y pie legal (fuente/seguridad.mjs)
h = blindarPanel(h);
fs.writeFileSync(path.join(RAIZ, 'panel', 'index.html'), `<!-- generado por fuente/construir.mjs a partir de Bot/public/index.html: no editar aquí -->\n${h}`);

fs.mkdirSync(path.join(RAIZ, 'assets', 'fuentes'), { recursive: true });
for (const f of fs.readdirSync(path.join(BOT, 'public', 'fuentes'))) fs.copyFileSync(path.join(BOT, 'public', 'fuentes', f), path.join(RAIZ, 'assets', 'fuentes', f));

console.log(`Listo: js/bot.js (${(fs.statSync(path.join(RAIZ, 'js', 'bot.js')).size / 1024).toFixed(0)} KB), js/datos-gym.js y panel/index.html, desde ${BOT}`);
