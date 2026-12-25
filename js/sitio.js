/* Web de OFZ Gym por pantallas: cada apartado (#/clases, #/horario…) es una pantalla propia, con transición entre ellas.
   Aquí van el enrutado, la barra, la mancuerna 3D que gira (fotogramas renderizados en Blender), el horario y las tarifas
   (salen de la misma ficha que usa el bot: js/datos-gym.js). El chat está en js/chat.js. */
(() => {
  const $ = (id) => document.getElementById(id);
  // la hora de aquí, aunque el móvil del visitante esté en otro huso (Canarias, de viaje…)
  const enMadrid = () => new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Madrid', hourCycle: 'h23' }));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const G = window.GYM || {};
  const QUIETO = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const euros = (n) => `${Number(n).toLocaleString('es-ES', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })} €`;

  // ---------------------------------------------------------------- pantallas
  const pantallas = [...document.querySelectorAll('.pantalla')];
  const rutas = pantallas.map((p) => p.dataset.ruta);
  for (const p of pantallas) { // palabra gigante de fondo
    const m = document.createElement('span'); m.className = 'marca-agua'; m.setAttribute('aria-hidden', 'true'); m.textContent = p.dataset.marca || ''; p.prepend(m);
  }
  const alEntrar = {}; // ruta → función que se ejecuta cada vez que se entra
  let actual = -1;

  const rutaDeHash = () => { const r = decodeURIComponent(location.hash.replace(/^#\/?/, '')).split(/[/?]/)[0]; return rutas.includes(r) ? r : ''; };
  const enlace = (i) => `#/${rutas[i]}`;

  function pintarNav(i) {
    for (const a of $('menu').querySelectorAll('a[href^="#/"]')) { if (a.getAttribute('href') === enlace(i)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
    $('progreso').style.setProperty('--p', `${(i / (pantallas.length - 1)) * 100}%`);
    const ant = i - 1; const sig = i + 1;
    $('pagAnt').hidden = ant < 0; if (ant >= 0) { $('pagAnt').href = enlace(ant); $('pagAntT').textContent = pantallas[ant].dataset.titulo; }
    $('pagSig').hidden = sig >= pantallas.length; if (sig < pantallas.length) { $('pagSig').href = enlace(sig); $('pagSigT').textContent = pantallas[sig].dataset.titulo; }
    $('pagN').innerHTML = `<b>${String(i).padStart(2, '0')}</b> / ${String(pantallas.length - 1).padStart(2, '0')}`;
    document.title = i ? `${pantallas[i].dataset.titulo} · OFZ Gym` : 'OFZ Gym · Gimnasio en el centro de Guadalajara';
  }

  function mostrar(ruta, { primera = false, foco = false } = {}) {
    const i = Math.max(0, rutas.indexOf(ruta));
    if (i === actual) return;
    const antes = actual;
    const cambiar = () => {
      pantallas.forEach((q, j) => { if (j !== i) { q.hidden = true; q.classList.remove('entra'); } });
      const p = pantallas[i];
      p.hidden = false;
      p.querySelectorAll('[data-a]').forEach((el, k) => el.style.setProperty('--i', k));
      void p.offsetWidth; p.classList.add('entra');
      scrollTo(0, 0);
      actual = i; pintarNav(i);
      alEntrar[ruta]?.(p);
      if (foco) (p.querySelector('h1, h2:not(.visualmente-oculto)') || p.querySelector('h2'))?.focus?.({ preventScroll: true });
    };
    document.documentElement.dataset.dir = antes > i ? 'atras' : 'adelante';
    if (!primera && !QUIETO && document.startViewTransition) document.startViewTransition(cambiar);
    else cambiar();
  }
  for (const p of pantallas) p.querySelectorAll('h1, h2').forEach((h) => h.setAttribute('tabindex', '-1'));
  addEventListener('hashchange', () => mostrar(rutaDeHash(), { foco: true }));

  // flechas del teclado para pasar de pantalla (si no se está escribiendo)
  addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || /input|textarea|select/i.test(document.activeElement?.tagName) || document.body.classList.contains('chat-abierto')) return;
    if (document.activeElement?.closest?.('#giro, .segmento')) return;
    if (e.key === 'ArrowRight' && actual < pantallas.length - 1) location.hash = enlace(actual + 1);
    if (e.key === 'ArrowLeft' && actual > 0) location.hash = enlace(actual - 1);
  });

  // ---------------------------------------------------------------- barra y menú del móvil
  const menu = $('menu'); const mb = $('menuBoton');
  menu.querySelectorAll('a').forEach((a, k) => a.style.setProperty('--i', k));
  const ponMenu = (abrir) => {
    menu.classList.toggle('visible', abrir); document.body.classList.toggle('menu-abierto', abrir);
    mb.setAttribute('aria-expanded', String(abrir)); mb.setAttribute('aria-label', abrir ? 'Cerrar el menú' : 'Abrir el menú');
    document.body.style.overflow = abrir ? 'hidden' : '';
  };
  mb.onclick = () => ponMenu(!menu.classList.contains('visible'));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) ponMenu(false); });
  addEventListener('resize', () => { if (innerWidth > 1060 && menu.classList.contains('visible')) ponMenu(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('visible')) ponMenu(false); });
  window.OFZ = { cerrarMenu: () => menu.classList.contains('visible') && ponMenu(false) };

  // ---------------------------------------------------------------- abierto ahora
  const ahora = enMadrid(); const dia = ahora.getDay(); const min = ahora.getHours() * 60 + ahora.getMinutes();
  const finde = dia === 0 || dia === 6;
  const [ab, ci] = finde ? [9 * 60, 14 * 60] : [8 * 60, 22 * 60 + 30];
  const abierto = $('abierto');
  if (min >= ab && min < ci) { abierto.classList.add('si'); abierto.textContent = `Abierto hasta las ${finde ? '14:00' : '22:30'}`; }
  else abierto.textContent = min < ab ? `Abre hoy a las ${finde ? '9:00' : '8:00'}` : `Abre mañana a las ${dia === 5 || dia === 6 ? '9:00' : '8:00'}`;
  for (const tr of document.querySelectorAll('#horas tr')) if (tr.dataset.dias.split(',').includes(String(dia))) tr.classList.add('hoy');

  // ---------------------------------------------------------------- inicio: la mancuerna 3D (36 fotogramas de Blender)
  const N_FOTOS = 36;
  const fotos = Array.from({ length: N_FOTOS }, (_, k) => `assets/3d/mancuerna/m-${String(k + 1).padStart(2, '0')}.webp`);
  const giroImg = $('giroImg'); const giro = $('giro'); const escena = $('escena');
  let foto = 0; let arrastre = null; let ultimoTiempo = 0; let pausa = 0; let cargadas = false;
  const precarga = () => { if (cargadas) return; cargadas = true; fotos.forEach((src) => { const i = new Image(); i.decoding = 'async'; i.src = src; }); };
  const ponFoto = (f) => { foto = ((Math.round(f) % N_FOTOS) + N_FOTOS) % N_FOTOS; giroImg.src = fotos[foto]; };
  let fFino = 0;
  function bucle(t) {
    requestAnimationFrame(bucle);
    if (actual !== 0 || document.hidden || arrastre || QUIETO || t < pausa) { ultimoTiempo = t; return; }
    const dt = Math.min(64, t - ultimoTiempo); ultimoTiempo = t;
    fFino += dt / 90; // ~11 fotogramas por segundo: una vuelta cada 3,3 s
    if (Math.round(fFino) !== foto) ponFoto(fFino);
  }
  requestAnimationFrame(bucle);
  giro.addEventListener('pointerdown', (e) => { precarga(); arrastre = { x: e.clientX, f: fFino }; giro.setPointerCapture(e.pointerId); escena.classList.add('tocada'); });
  giro.addEventListener('pointermove', (e) => { if (!arrastre) return; fFino = arrastre.f - (e.clientX - arrastre.x) / 14; ponFoto(fFino); });
  const suelta = () => { if (arrastre) { arrastre = null; pausa = performance.now() + 1800; } };
  giro.addEventListener('pointerup', suelta); giro.addEventListener('pointercancel', suelta);
  giro.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); fFino += e.key === 'ArrowLeft' ? 1 : -1; ponFoto(fFino); pausa = performance.now() + 2500; escena.classList.add('tocada'); } });
  addEventListener('load', () => setTimeout(precarga, 300));
  // las tarjetas flotantes se mueven un poco con el ratón (profundidad)
  const chips = [...document.querySelectorAll('.chip-flota')];
  if (!QUIETO && matchMedia('(pointer:fine)').matches) addEventListener('pointermove', (e) => {
    if (actual !== 0) return;
    const x = e.clientX / innerWidth - 0.5; const y = e.clientY / innerHeight - 0.5;
    for (const c of chips) { const p = Number(c.dataset.prof); c.style.setProperty('--px', `${x * p}px`); c.style.setProperty('--py', `${y * p}px`); }
  }, { passive: true });

  // ---------------------------------------------------------------- clases: brillo que sigue al ratón
  for (const c of document.querySelectorAll('.clase')) c.addEventListener('pointermove', (e) => {
    const r = c.getBoundingClientRect(); c.style.setProperty('--mx', `${e.clientX - r.left}px`); c.style.setProperty('--my', `${e.clientY - r.top}px`);
  });

  // ---------------------------------------------------------------- horario (de la ficha del bot)
  const DIAS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes'];
  const NOMBRE_DIA = { lunes: 'Lunes', martes: 'Martes', miercoles: 'Miércoles', jueves: 'Jueves', viernes: 'Viernes' };
  const COLOR = { 'Small-Group': ['#ff5a1f', '#0c0c0d'], Pilates: ['#3d7a6e', '#fff'], Step: ['#ffb020', '#0c0c0d'], Combo: ['#d9416b', '#fff'], Gap: ['#5a6bd6', '#fff'], Fitness: ['#2f8fc4', '#fff'], Abdomen: ['#8a8f99', '#fff'] };
  const clases = Object.entries(G.clases?.horario || {}).flatMap(([n, ss]) => (DIAS[Number(n) - 1] ? ss.flatMap((x) => x.actividades.map((actividad) => ({ dia: DIAS[Number(n) - 1], hora: x.hora.replace(/^0/, ''), fin: x.fin.replace(/^0/, ''), actividad }))) : []));
  const aMin = (h) => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
  const hoy = DIAS[dia - 1];
  let k = 0;
  const sesion = (c, larga) => {
    const [f, t] = COLOR[c.actividad] || ['#333', '#fff'];
    const enCurso = c.dia === hoy && min >= aMin(c.hora) && min < aMin(c.fin);
    return `<button class="sesion${enCurso ? ' ahora' : ''}" style="--c:${f};--ct:${t};--k:${k++}" data-act="${esc(c.actividad)}" data-chat data-texto="Quiero reservar ${esc(c.actividad)} el ${esc(NOMBRE_DIA[c.dia].toLowerCase())} a las ${esc(c.hora)}" aria-label="${esc(c.actividad)}, ${esc(NOMBRE_DIA[c.dia])} de ${esc(c.hora)} a ${esc(c.fin)}. Reservar por WhatsApp">${larga ? `<span>${esc(c.actividad)}</span><small>${esc(c.hora)} – ${esc(c.fin)}</small>` : `${esc(c.actividad)}<small>${esc(c.hora)} – ${esc(c.fin)}</small>`}</button>`;
  };
  if (clases.length) {
    const horas = [...new Set(clases.map((c) => c.hora))].sort((a, b) => aMin(a) - aMin(b));
    let h = `<div class="h-cab" role="columnheader"><span class="visualmente-oculto">Hora</span></div>${DIAS.map((d) => `<div class="h-cab${d === hoy ? ' hoy' : ''}" role="columnheader">${NOMBRE_DIA[d]}${d === hoy ? ' · hoy' : ''}</div>`).join('')}`;
    for (const ho of horas) {
      h += `<div class="h-hora" role="rowheader">${esc(ho)}</div>`;
      for (const d of DIAS) { const c = clases.find((x) => x.dia === d && x.hora === ho); h += `<div class="h-celda${d === hoy ? ' hoy' : ''}" role="cell">${c ? sesion(c) : ''}</div>`; }
    }
    $('horarioRejilla').innerHTML = h;
    const elegido = hoy || 'lunes';
    $('dias').innerHTML = DIAS.map((d) => `<button type="button" data-d="${d}" aria-pressed="${d === elegido}">${NOMBRE_DIA[d]}</button>`).join('');
    const pintaDia = (d) => {
      $('listaDia').innerHTML = clases.filter((c) => c.dia === d).sort((a, b) => aMin(a.hora) - aMin(b.hora)).map((c) => sesion(c, true)).join('');
      for (const b of $('dias').children) b.setAttribute('aria-pressed', String(b.dataset.d === d));
      marcaFiltro();
    };
    $('dias').onclick = (e) => { const b = e.target.closest('button'); if (b) pintaDia(b.dataset.d); };
    // filtros: resaltar una actividad en el horario
    const usadas = [...new Set(clases.map((c) => c.actividad))];
    let filtro = '';
    $('leyenda').innerHTML = usadas.map((a) => `<button type="button" aria-pressed="false" data-f="${esc(a)}" style="--c:${(COLOR[a] || ['#333'])[0]};--ct:${(COLOR[a] || [0, '#fff'])[1]}">${esc(a)}</button>`).join('');
    function marcaFiltro() {
      for (const r of [$('horarioRejilla'), $('listaDia')]) {
        if (filtro) r.dataset.f = filtro; else delete r.dataset.f;
        r.querySelectorAll('.sesion').forEach((s) => s.toggleAttribute('data-act-on', s.dataset.act === filtro));
      }
    }
    $('leyenda').onclick = (e) => {
      const b = e.target.closest('button'); if (!b) return;
      filtro = filtro === b.dataset.f ? '' : b.dataset.f;
      for (const x of $('leyenda').children) x.setAttribute('aria-pressed', String(x.dataset.f === filtro));
      marcaFiltro();
    };
    pintaDia(elegido);
  }

  // ---------------------------------------------------------------- segmentos con bola que se desliza
  function moverBola(seg) {
    const on = seg.querySelector('[aria-pressed="true"], [aria-selected="true"]'); const bola = seg.querySelector('.bola');
    if (!on || !bola || !on.offsetWidth) return;
    seg.style.setProperty('--bx', `${on.offsetLeft}px`); seg.style.setProperty('--bw', `${on.offsetWidth}px`);
  }
  addEventListener('resize', () => document.querySelectorAll('.segmento').forEach(moverBola));
  document.fonts?.ready.then(() => document.querySelectorAll('.segmento').forEach(moverBola));

  // ---------------------------------------------------------------- tarifas: mensual, trimestral o anual (las cifras ruedan)
  const T = Object.fromEntries((G.tarifas || []).map((t) => [t.id, t]));
  const basico = T.basico || {}; const medio = T.medio || {};
  const mat = G.matricula ?? 16.5;
  const PERIODOS = {
    mes: { b: [basico.precio ?? 30.5, '/ mes', `+ matrícula ${euros(mat)}`], m: [medio.precio ?? 34.5, '/ mes', `+ matrícula ${euros(mat)}`] },
    tri: { b: [basico.trimestral ?? 91.5, '/ trimestre', 'Sin matrícula'], m: [medio.trimestral ?? 103.5, '/ trimestre', 'Sin matrícula'] },
    anual: { b: [null, '', 'Solo en el Plan Medio'], m: [medio.anual ?? 300, '/ año', `o ${euros(medio.anualFraccionado ?? 25)}/mes, 1 año de permanencia`] },
  };
  const valor = { b: PERIODOS.mes.b[0], m: PERIODOS.mes.m[0] };
  function rueda(k, destino) {
    const el = $(`${k}Cifra`);
    if (destino == null) { el.textContent = '—'; valor[k] = null; return; }
    const desde = valor[k] ?? 0; valor[k] = destino;
    if (QUIETO) { el.textContent = euros(destino); return; }
    const t0 = performance.now(); const dur = 550;
    const paso = (t) => { const p = Math.min(1, (t - t0) / dur); const e = 1 - (1 - p) ** 3; const v = desde + (destino - desde) * e; el.textContent = p < 1 ? euros(Math.round(v * 2) / 2) : euros(destino); if (p < 1) requestAnimationFrame(paso); };
    requestAnimationFrame(paso);
  }
  const ponPeriodo = (p) => {
    const P = PERIODOS[p];
    for (const [k, [cifra, por, nota]] of Object.entries({ b: P.b, m: P.m })) { rueda(k, cifra); $(`${k}Por`).textContent = por; $(`${k}Nota`).textContent = nota; }
    for (const b of $('periodo').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.p === p));
    moverBola($('periodo'));
  };
  $('periodo').onclick = (e) => { const b = e.target.closest('button'); if (b) ponPeriodo(b.dataset.p); };
  alEntrar.tarifas = () => moverBola($('periodo'));

  // ---------------------------------------------------------------- el centro: los metros cuentan hacia arriba
  alEntrar.centro = () => {
    const el = $('metros'); if (QUIETO) return;
    const t0 = performance.now();
    const paso = (t) => { const p = Math.min(1, (t - t0) / 1300); const e = 1 - (1 - p) ** 4; const v = Math.round(1100 * e); el.textContent = v >= 1000 ? `${Math.floor(v / 1000)}.${String(v % 1000).padStart(3, '0')}` : String(v); if (p < 1) requestAnimationFrame(paso); };
    el.textContent = '0'; requestAnimationFrame(paso);
  };

  // ---------------------------------------------------------------- reservar: WhatsApp o app, y la conversación de muestra
  const via = $('via');
  via.onclick = (e) => {
    const b = e.target.closest('[role="tab"]'); if (!b) return;
    for (const t of via.querySelectorAll('[role="tab"]')) { const on = t === b; t.setAttribute('aria-selected', String(on)); $(t.getAttribute('aria-controls')).hidden = !on; }
    moverBola(via);
    if (b.id === 'tab-wa') animaMuestra();
  };
  via.onkeydown = (e) => { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; const t = [...via.querySelectorAll('[role="tab"]')]; const i = t.findIndex((x) => x.getAttribute('aria-selected') === 'true'); const n = t[(i + 1) % t.length]; n.click(); n.focus(); };
  let temporizadores = [];
  function animaMuestra() {
    temporizadores.forEach(clearTimeout); temporizadores = [];
    const bs = [...$('movilChat').children];
    bs.forEach((b) => b.classList.remove('visto'));
    bs.forEach((b, i) => temporizadores.push(setTimeout(() => {
      $('movilEstado').textContent = b.classList.contains('yo') ? 'en línea' : 'escribiendo…';
      temporizadores.push(setTimeout(() => { b.classList.add('visto'); $('movilEstado').textContent = 'en línea'; }, b.classList.contains('yo') ? 0 : 500));
    }, 400 + i * 1100)));
  }
  alEntrar.reservar = () => { moverBola(via); animaMuestra(); };

  // ---------------------------------------------------------------- arranque
  mostrar(rutaDeHash(), { primera: true });
})();
