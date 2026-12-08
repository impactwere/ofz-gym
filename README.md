# OFZ Gym · web y panel (propuesta de ImpactWere)

Web: https://impactwere.github.io/ofz-gym/ · Panel: https://impactwere.github.io/ofz-gym/panel/

Web del gimnasio OFZ Gym (Olympic Fitness Zone, calle San Roque, Guadalajara) con el asistente de WhatsApp
funcionando dentro de la página. No hay servidor: el bot es el mismo código que el bot real
(`Proyectos/OFZ_Gym/BOT_ofz-gym-bot`, repositorio privado) empaquetado para el navegador, y guarda sus datos en el
`localStorage` de quien lo prueba. La web y el panel comparten esos datos: una clase reservada en el chat
aparece en el panel, y lo que recepción escribe desde el panel llega al chat.

| Ruta | Qué es |
|---|---|
| `index.html`, `css/sitio.css`, `js/sitio.js` | La web: barra superior con atajo al panel, clases, horario, tarifas, centro, WhatsApp, app, preguntas y contacto |
| `panel/` | Panel de administración del bot (generado: no editar a mano) |
| `pago/` | Pasarela de pago de demostración (no cobra nada) |
| `js/bot.js`, `js/datos-gym.js` | El motor del bot y los datos del horario y tarifas (generados) |
| `fuente/` | Lo que genera lo anterior: `npm run construir` |

## Cambiar algo

- **Horario, tarifas, preguntas, textos del bot**: en el bot (`Bot/negocio.json` o `Bot/src`), y luego aquí
  `npm install` (la primera vez) y `npm run construir`. El horario y los precios de la web salen de la misma ficha.
- **La web**: `index.html`, `css/sitio.css`, `js/sitio.js`.
- Publicar: `git push` (GitHub Pages sirve la rama `main`).
- Si cambian los datos de ejemplo del bot, subir `VERSION` en `fuente/entrada.js` para que se regeneren.

Fotos del centro, logo y capturas de la app: de ofzgym.es. Los socios y pagos del panel son inventados.

## Diseño por pantallas (v2)
- Cada apartado es una pantalla propia (`#/clases`, `#/horario`…): `js/sitio.js` hace de enrutador con View Transitions,
  paginador abajo y flechas ← → del teclado. El chat vive en `js/chat.js` y `css/chat.css`.
- Piezas 3D hechas en Blender (`assets/3d/`): mancuerna giratoria de 36 fotogramas (se arrastra), pesa rusa, discos y chincheta.
  Se regeneran con `fuente/blender/ofz3d.py` (Blender en línea de órdenes) y `fuente/blender/convertir.py` (PNG → WebP).
