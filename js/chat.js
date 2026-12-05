/* Web de OFZ Gym: el chat de WhatsApp.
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
    window.OFZ?.cerrarMenu?.();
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
