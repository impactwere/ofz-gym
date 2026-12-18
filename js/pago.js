/* Pasarela de DEMOSTRACIÓN: no se cobra nada ni se envían datos de tarjeta a ningún sitio.
   En el gimnasio de verdad este enlace lleva a la pasarela del banco (Redsys, Stripe…) y el bot recibe la confirmación. */
(async () => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const euros = (n) => `${Number(n).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
  const id = (location.hash.match(/pago\/([a-z0-9]+)/) || [])[1];
  const fin = (ok, tit, txt) => { $('cuerpo').innerHTML = `<div class="estado${ok ? '' : ' mal'}"><div class="ico" aria-hidden="true">${ok ? '✅' : '⚠️'}</div><h1>${esc(tit)}</h1><p>${esc(txt)}</p><a class="volver" href="../">← Volver a la web de OFZ Gym</a></div>`; };
  if (!id) return fin(false, 'Enlace no válido', 'Este enlace de pago no está completo. Pídele uno nuevo al asistente de WhatsApp.');
  await window.BOT.listo;
  const p = await (await fetch(`../api/pago/${id}`)).json();
  if (!p || p.error) return fin(false, 'Pago no encontrado', 'Puede que el enlace haya caducado. Escribe al asistente y te manda otro.');
  if (p.estado === 'pagado' || p.estado === 'rectificado') return fin(true, 'Ya está pagado', `El pago ${p.ref} ya figura como pagado. No tienes que hacer nada más.`);
  if (p.estado !== 'pendiente') return fin(false, 'Este enlace ya no vale', p.motivo || 'El pago se anuló. Escribe al asistente si necesitas otro.');
  $('cuerpo').innerHTML = `<p class="concepto">${esc(p.concepto)}</p><p class="importe">${euros(p.importe)}</p><p class="ref">Referencia <b>${esc(p.ref)}</b></p>
    <form id="f" novalidate>
      <label>Número de tarjeta<input inputmode="numeric" autocomplete="off" value="4242 4242 4242 4242" aria-describedby="nota"></label>
      <div class="fila"><label>Caducidad<input autocomplete="off" value="12/29"></label><label>CVC<input inputmode="numeric" autocomplete="off" value="123"></label></div>
      <button>Pagar ${euros(p.importe)}</button>
    </form>
    <p class="nota" id="nota">Demostración: es una tarjeta de prueba y no se cobra nada.</p>`;
  $('f').onsubmit = async (e) => {
    e.preventDefault(); const b = e.target.querySelector('button'); b.disabled = true; b.textContent = 'Procesando…';
    await new Promise((r) => setTimeout(r, 900));
    const r = await (await fetch(`../api/pago/${id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ metodo: 'Tarjeta (enlace)', quien: 'Pasarela' }) })).json();
    if (r.error) return fin(false, 'No se ha podido completar', r.error);
    fin(true, 'Pago completado', `Gracias. Te hemos confirmado el pago ${p.ref} por WhatsApp.`);
  };
})();
