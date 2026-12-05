/* Web de OFZ Gym: barra superior, horario, tarifas y el chat de WhatsApp.
   El chat habla con el bot real del gimnasio, que se carga en esta misma página la primera vez que se abre
   (js/bot.js atiende las llamadas /api/...). Lo que se reserva aquí aparece en el panel (panel/), y lo que
   recepción escribe desde el panel llega aquí. Horario y tarifas salen de la misma ficha que usa el bot (js/datos-gym.js). */
(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (s) => esc(s).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>').replace(/\*([^*\n]+)\*/g, '<b>$1</b>').replace(/_([^_\n]+)_/g, '<i>$1</i>').replace(/\n/g, '<br>');
  const hora = (ts) => new Date(ts).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  const G = window.GYM || {};
  const euros = (n) => `${Number(n).toLocaleString('es-ES', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })} €`;

  // ---------------------------------------------------------------- barra superior
  const cab = $('cab');
  const solida = () => cab.classList.toggle('solida', scrollY > 24 || document.body.classList.contains('menu-abierto'));
  addEventListener('scroll', solida, { passive: true }); solida();
  const menu = $('menu'); const mb = $('menuBoton');
  const ponMenu = (abrir) => {
    menu.classList.toggle('visible', abrir); document.body.classList.toggle('menu-abierto', abrir);
    mb.setAttribute('aria-expanded', String(abrir)); mb.setAttribute('aria-label', abrir ? 'Cerrar el menú' : 'Abrir el menú');
    document.body.style.overflow = abrir ? 'hidden' : ''; solida();
  };
  mb.onclick = () => ponMenu(!menu.classList.contains('visible'));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) ponMenu(false); });
  addEventListener('resize', () => { if (innerWidth > 1024 && menu.classList.contains('visible')) ponMenu(false); });
  addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (menu.classList.contains('visible')) ponMenu(false); else if (!$('chat').hidden) cerrar(); });

  // la sección que se está viendo queda marcada en la barra
  const enlaces = [...menu.querySelectorAll('a[href^="#"]')];
  const obs = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) for (const a of enlaces) a.setAttribute('aria-current', String(a.getAttribute('href') === `#${e.target.id}`));
  }, { rootMargin: '-45% 0px -50% 0px' });
  for (const a of enlaces) { const s = document.querySelector(a.getAttribute('href')); if (s) obs.observe(s); }
  obs.observe($('inicio'));

  // ---------------------------------------------------------------- abierto ahora
  const ahora = new Date(); const dia = ahora.getDay(); const min = ahora.getHours() * 60 + ahora.getMinutes();
  const finde = dia === 0 || dia === 6;
  const [ab, ci] = finde ? [9 * 60, 14 * 60] : [8 * 60, 22 * 60 + 30];
  const abierto = $('abierto');
  if (min >= ab && min < ci) { abierto.classList.add('si'); abierto.textContent = `Abierto hasta las ${finde ? '14:00' : '22:30'}`; }
  else abierto.textContent = min < ab ? `Abre hoy a las ${finde ? '9:00' : '8:00'}` : `Abre mañana a las ${dia === 5 || dia === 6 ? '9:00' : '8:00'}`;
  for (const tr of document.querySelectorAll('#horas tr')) if (tr.dataset.dias.split(',').includes(String(dia))) tr.classList.add('hoy');

  // ---------------------------------------------------------------- horario (de la ficha del bot)
  const DIAS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes'];
  const NOMBRE_DIA = { lunes: 'Lunes', martes: 'Martes', miercoles: 'Miércoles', jueves: 'Jueves', viernes: 'Viernes' };
  const COLOR = { 'Small-Group': ['#ff5a1f', '#0c0c0d'], Pilates: ['#3d7a6e', '#fff'], Step: ['#ffb020', '#0c0c0d'], Combo: ['#d9416b', '#fff'], Gap: ['#5a6bd6', '#fff'], Fitness: ['#2f8fc4', '#fff'], Abdomen: ['#8a8f99', '#fff'] };
  const clases = Object.entries(G.clases?.horario || {}).flatMap(([n, ss]) => (DIAS[Number(n) - 1] ? ss.flatMap((x) => x.actividades.map((actividad) => ({ dia: DIAS[Number(n) - 1], hora: x.hora.replace(/^0/, ''), fin: x.fin.replace(/^0/, ''), actividad }))) : []));
  const fin = (c) => c.fin;
  const sesion = (c, larga) => {
    const [f, t] = COLOR[c.actividad] || ['#333', '#fff'];
    return `<button class="sesion" style="--c:${f};--ct:${t}" data-chat data-texto="Quiero reservar ${esc(c.actividad)} el ${esc(NOMBRE_DIA[c.dia].toLowerCase())} a las ${esc(c.hora)}" aria-label="${esc(c.actividad)}, ${esc(NOMBRE_DIA[c.dia])} de ${esc(c.hora)} a ${esc(fin(c))}. Reservar por WhatsApp">${larga ? `<span>${esc(c.actividad)}</span><small>${esc(c.hora)} – ${esc(fin(c))}</small>` : `${esc(c.actividad)}<small>${esc(c.hora)} – ${esc(fin(c))}</small>`}</button>`;
  };
  if (clases.length) {
    const horas = [...new Set(clases.map((c) => c.hora))].sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
    const hoy = DIAS[dia - 1];
    let h = `<div class="h-cab" role="columnheader"><span class="visualmente-oculto">Hora</span></div>${DIAS.map((d) => `<div class="h-cab${d === hoy ? ' hoy' : ''}" role="columnheader">${NOMBRE_DIA[d]}${d === hoy ? ' · hoy' : ''}</div>`).join('')}`;
    for (const ho of horas) {
      h += `<div class="h-hora" role="rowheader">${esc(ho)}</div>`;
      for (const d of DIAS) { const c = clases.find((x) => x.dia === d && x.hora === ho); h += `<div class="h-celda" role="cell">${c ? sesion(c) : ''}</div>`; }
    }
    $('horarioRejilla').innerHTML = h;
    const elegido = hoy || 'lunes';
    $('dias').innerHTML = DIAS.map((d) => `<button type="button" data-d="${d}" aria-pressed="${d === elegido}">${NOMBRE_DIA[d]}</button>`).join('');
    const pintaDia = (d) => {
      $('listaDia').innerHTML = clases.filter((c) => c.dia === d).sort((a, b) => a.hora.localeCompare(b.hora, 'es', { numeric: true })).map((c) => sesion(c, true)).join('');
      for (const b of $('dias').children) b.setAttribute('aria-pressed', String(b.dataset.d === d));
    };
    $('dias').onclick = (e) => { const b = e.target.closest('button'); if (b) pintaDia(b.dataset.d); };
    pintaDia(elegido);
    const usadas = [...new Set(clases.map((c) => c.actividad))];
    $('leyenda').innerHTML = usadas.map((a) => `<span style="--c:${(COLOR[a] || ['#333'])[0]}">${esc(a)}</span>`).join('');
  }

  // ---------------------------------------------------------------- tarifas: mensual, trimestral o anual
  const T = Object.fromEntries((G.tarifas || []).map((t) => [t.id, t]));
  const basico = T.basico || {}; const medio = T.medio || {};
  const mat = G.matricula ?? 16.5;
  const PERIODOS = {
    mes: { b: [basico.precio ?? 30.5, '/ mes', `+ matrícula ${euros(mat)}`], m: [medio.precio ?? 34.5, '/ mes', `+ matrícula ${euros(mat)}`] },
    tri: { b: [basico.trimestral ?? 91.5, '/ trimestre', 'Sin matrícula'], m: [medio.trimestral ?? 103.5, '/ trimestre', 'Sin matrícula'] },
    anual: { b: [null, '', 'Solo en el Plan Medio'], m: [medio.anual ?? 300, '/ año', `o ${euros(medio.anualFraccionado ?? 25)}/mes, 1 año de permanencia`] },
  };
  const ponPeriodo = (p) => {
    const P = PERIODOS[p];
    for (const [k, [cifra, por, nota]] of Object.entries({ b: P.b, m: P.m })) {
      $(`${k}Cifra`).textContent = cifra == null ? '—' : euros(cifra);
      $(`${k}Por`).textContent = por; $(`${k}Nota`).textContent = nota;
    }
    for (const b of $('periodo').children) b.setAttribute('aria-pressed', String(b.dataset.p === p));
  };
  $('periodo').onclick = (e) => { const b = e.target.closest('button'); if (b) ponPeriodo(b.dataset.p); };
  ponPeriodo('mes');

  // ---------------------------------------------------------------- la conversación de muestra entra al verse
  const muestra = $('movilChat');
  if (muestra) {
    const burbujas = [...muestra.children];
    new IntersectionObserver((es, o) => {
      if (!es[0].isIntersecting) return; o.disconnect();
      burbujas.forEach((b, i) => setTimeout(() => b.classList.add('vista'), 250 + i * 650));
    }, { threshold: 0.35 }).observe(muestra);
  }

  // ---------------------------------------------------------------- chat con el bot
  // El motor del bot (1 MB) solo se descarga cuando alguien abre el chat.
  let botCargado = null;
  const cargarBot = () => (botCargado ||= new Promise((ok, mal) => {
    if (window.BOT) return ok();
    const s = document.createElement('script'); s.src = 'js/bot.js'; s.onload = ok; s.onerror = mal; document.head.appendChild(s);
  }).then(() => window.BOT.listo));
  addEventListener('load', () => { (window.requestIdleCallback || setTimeout)(() => { const l = document.createElement('link'); l.rel = 'prefetch'; l.href = 'js/bot.js'; document.head.appendChild(l); }); });

  const CLAVE_TEL = 'ofz-web-tel';
  const SUG = ['¿Qué clases hay hoy?', 'Precios', 'Quiero probar gratis', 'Reservar Pilates', 'Mis reservas', '¿Cómo me doy de baja?'];
  const SOCIA = '34600000101'; // Lucía, socia de ejemplo con el Plan Medio (los mismos datos que ve el panel)
  let comoSocia = sessionStorage.getItem('ofz-como-socia') === '1';
  let tel = comoSocia ? SOCIA : (localStorage.getItem(CLAVE_TEL) || '');
  const ponQuien = () => {
    $('chatQuien').textContent = comoSocia ? 'Escribes como Lucía, socia del Plan Medio.' : 'Escribes como visitante.';
    $('chatCambia').textContent = comoSocia ? 'Volver a visitante' : 'Probar como socia';
  };
  ponQuien();
  let mensajes = []; let huella = ''; let ocupado = false; let sondeo = null; let pendiente = null; let cargando = false;

  async function api(ruta, cuerpo) {
    const r = await fetch(ruta, cuerpo === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) });
    const d = await r.json(); if (!r.ok) throw new Error(d.error || 'Error'); return d;
  }
  async function miTel() {
    if (/^\d{8,15}$/.test(tel)) return tel;
    if (comoSocia) return (tel = SOCIA);
    tel = (await api('/api/contacto', {})).tel; localStorage.setItem(CLAVE_TEL, tel); return tel;
  }
  async function leer() {
    if (!tel) return;
    try { const d = await api(`/api/estado?tel=${encodeURIComponent(tel)}`); mensajes = d.chat || []; } catch { return; }
    pintar();
  }
  function burbuja(m, ultimoBot) {
    const msg = m.msg || {}; const yo = m.dir === 'in';
    const tag = m.autor === 'staff' ? '<b class="tag">Recepción</b><br>' : '';
    let acc = '';
    if (!yo && msg.type === 'buttons') acc = `<div class="cm-acc">${(msg.buttons || []).map((b) => `<button data-id="${esc(b.id)}" data-titulo="${esc(b.title)}" ${m === ultimoBot ? '' : 'disabled'}>${esc(b.title)}</button>`).join('')}</div>`;
    if (!yo && msg.type === 'list') acc = `<div class="cm-acc"><button data-lista="${esc(m.id)}" ${m === ultimoBot ? '' : 'disabled'}>☰ ${esc(msg.button || 'Ver opciones')}</button></div>`;
    return `<p class="cm ${yo ? 'yo' : 'el'}">${tag}${fmt(msg.text || msg.titulo || '')}<span class="h">${hora(m.ts)}</span></p>${acc}`;
  }
  function pintar() {
    const ultimoBot = [...mensajes].reverse().find((m) => m.dir !== 'in');
    const h = `${mensajes.length}:${pendiente || ''}:${ocupado}:${cargando}`;
    if (h === huella) return; huella = h;
    const caja = $('chatMsgs');
    let html = mensajes.length ? '' : '<p class="cm el">¡Hola! 👋 Soy el asistente de <b>OFZ Gym</b>. Te reservo clases, te cuento precios y horarios, o te apunto al gimnasio. ¿Qué necesitas?</p>';
    html += mensajes.map((m) => burbuja(m, ultimoBot)).join('');
    if (pendiente) html += `<p class="cm yo">${fmt(pendiente)}</p>`;
    if (ocupado || cargando) html += '<div class="escribiendo" aria-label="Escribiendo"><i></i><i></i><i></i></div>';
    caja.innerHTML = html;
    caja.scrollTop = caja.scrollHeight;
    $('chatSug').innerHTML = mensajes.length > 2 ? '' : SUG.map((s) => `<button type="button">${esc(s)}</button>`).join('');
    $('chatEstado').textContent = ocupado || cargando ? 'escribiendo…' : 'contesta al momento';
  }
  async function enviar(cuerpo, visible) {
    if (ocupado) return;
    ocupado = true; pendiente = visible; pintar();
    const espera = new Promise((r) => setTimeout(r, 600 + Math.random() * 500)); // como en WhatsApp: «escribiendo…»
    try { await cargarBot(); await miTel(); await api('/api/mensaje', { tel, ...cuerpo }); } catch (e) { console.error(e); }
    await espera;
    ocupado = false; pendiente = null; huella = ''; await leer();
  }
  function abrirLista(id) {
    const m = mensajes.find((x) => x.id === id); if (!m) return;
    const hoja = document.createElement('div'); hoja.className = 'hoja'; hoja.setAttribute('role', 'dialog'); hoja.setAttribute('aria-label', m.msg.button || 'Opciones');
    hoja.innerHTML = (m.msg.sections || []).map((s) => `<h3>${esc(s.title || '')}</h3>${(s.rows || []).map((r) => `<button data-id="${esc(r.id)}" data-titulo="${esc(r.title)}">${esc(r.title)}${r.description ? `<small>${esc(r.description)}</small>` : ''}</button>`).join('')}`).join('');
    hoja.onclick = (e) => { const b = e.target.closest('[data-id]'); if (b) { enviar({ id: b.dataset.id, titulo: b.dataset.titulo }, b.dataset.titulo); hoja.remove(); } };
    document.querySelector('.chat-caja').appendChild(hoja);
    hoja.querySelector('button')?.focus();
  }
  $('chatMsgs').onclick = (e) => {
    const l = e.target.closest('[data-lista]'); if (l) return abrirLista(l.dataset.lista);
    const b = e.target.closest('button[data-id]'); if (b) enviar({ id: b.dataset.id, titulo: b.dataset.titulo }, b.dataset.titulo);
  };
  $('chatSug').onclick = (e) => { const b = e.target.closest('button'); if (b) enviar({ texto: b.textContent }, b.textContent); };
  $('chatForm').onsubmit = (e) => { e.preventDefault(); const t = $('chatTexto').value.trim(); if (!t) return; $('chatTexto').value = ''; enviar({ texto: t }, t); };

  let foco = null;
  async function abrir(texto) {
    foco = document.activeElement;
    if (menu.classList.contains('visible')) ponMenu(false);
    $('chat').hidden = false; document.body.classList.add('chat-abierto');
    document.querySelector('.hoja')?.remove();
    huella = ''; cargando = !window.BOT; pintar();
    if (!texto) $('chatTexto').focus();
    try { await cargarBot(); } catch { cargando = false; $('chatMsgs').insertAdjacentHTML('beforeend', '<p class="cm el">No he podido cargar el asistente. Prueba a recargar la página.</p>'); return; }
    cargando = false; huella = ''; await leer(); pintar();
    clearInterval(sondeo); sondeo = setInterval(() => { if (!ocupado) leer(); }, 2000); // lo que conteste recepción desde el panel
    if (texto) enviar({ texto }, texto);
  }
  function cerrar() {
    $('chat').hidden = true; document.body.classList.remove('chat-abierto'); clearInterval(sondeo);
    (foco && document.contains(foco) ? foco : $('chatFlotante')).focus?.();
  }
  $('chatCerrar').onclick = cerrar;
  $('chatCambia').onclick = async () => {
    comoSocia = !comoSocia; sessionStorage.setItem('ofz-como-socia', comoSocia ? '1' : '');
    tel = comoSocia ? SOCIA : (localStorage.getItem(CLAVE_TEL) || ''); mensajes = []; huella = ''; ponQuien(); pintar();
    await leer();
  };
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-chat]'); if (b) { e.preventDefault(); abrir(b.dataset.texto || ''); } });

  // un saludo junto al botón de WhatsApp, una vez por visita
  if (!sessionStorage.getItem('ofz-saludo')) setTimeout(() => {
    if (!$('chat').hidden) return; const f = $('chatFlotante'); f.classList.add('saluda'); sessionStorage.setItem('ofz-saludo', '1');
    setTimeout(() => f.classList.remove('saluda'), 6000);
  }, 4000);
})();
