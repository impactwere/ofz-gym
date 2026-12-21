# Web de OFZ Gym (con el bot en el navegador) · ImpactWere

<!-- Generado por _Montaje/claude_md.py de la carpeta de trabajo (repositorio impactwere/impactwere). No edites lo de arriba de
     «Notas propias»: cámbialo en ese script y vuelve a lanzarlo. Lo de «Notas propias» es tuyo y se conserva. -->

- **Repositorio:** https://github.com/impactwere/ofz-gym (público) · rama `main`
- **Su sitio en la carpeta de trabajo:** `Proyectos/OFZ_Gym/WEB_ofz-gym` (la marca `WEB_` dice qué es: web publicada)
- **Qué es:** Web de OFZ Gym con el bot en el navegador
- **Publicado en:** https://impactwere.github.io/ofz-gym/

Responde siempre en español.

## 1. Antes de empezar CUALQUIER tarea (obligatorio, en este orden)

1. `git status` → si hay archivos cambiados que no son de esta tarea, **para y pregunta** de quién son antes de tocar nada.
2. `git fetch` y `git status -sb` → si la primera línea dice `behind` (o `detrás`), un compañero ha subido cambios: `git pull --ff-only`.
   Si el pull no se puede hacer limpio (conflicto, o la rama se ha separado), **para y explica las dos versiones**; no lo resuelvas a ciegas.
3. Si dice `ahead` (o `adelante`), hay commits de una sesión anterior sin subir: dilo y súbelos (punto 2 de abajo) antes de empezar lo nuevo.
4. Lee la memoria del equipo antes de cambiar el comportamiento: `../../../Programas/PROGRAMA_memoria-bots/REGLAS.md` («Lo esencial») y `../../../Programas/PROGRAMA_memoria-bots/sectores/Gimnasio.md`. Son fallos ya vistos: se aplican desde el principio.
5. Es una web: lee `../../../context/README.md` (lista de publicación, legal, seguridad, diseño sin ruido) y `../../../Programas/PROGRAMA_memoria-bots/webs/REGLAS-WEB.md` antes de crear o cambiar nada. Si hay que rediseñarla o rehacerla de cero, primero el selector de estilos (`python ../../../context/06_Diseño_y_contenido/selector-estilos/estilos.py --negocio "…" --sector …`) y que la persona elija.
6. **Skills que apoyan la tarea:** abre `../../../Recursos_Claude/SKILLS-POR-TAREA.md` (apartado 1 y el 0) y carga con `Skill` las que encajen, solo esas. Para este repositorio, como mínimo: `diseno-web` (o el selector de estilos) para diseñar · `revision-web` (o `web-quality-audit` + `better-interface`), `accessibility` y `break-ui` para revisar · `copywriting` para textos · `seo` y `../../../context/09_SEO/SEO.md` si es una web real · `owasp-cheatsheets` (filas «Web estática» y «Formularios»). Siempre: `superpowers:brainstorming` antes de algo nuevo · `superpowers:systematic-debugging` si algo falla · `/code-review` o `ponytail-review` antes de subir · `superpowers:verification-before-completion` antes de decir «hecho».

## 2. Al terminar cada cambio que funcione (obligatorio)

1. Pruebas: `npm run construir`. **Si fallan, no se sube**: arregla o deshaz, y dilo.
   Y como es una web, también `node ../../../context/04_Pruebas_y_simulaciones/revisar-todo.mjs .` (todo de una vez) o, por separado, `node ../../../context/04_Pruebas_y_simulaciones/verificar-web.mjs .` sin ningún MAL (la lista de publicación entera), `node ../../../context/04_Pruebas_y_simulaciones/csp-humo.mjs . --aviso` (la CSP no rompe nada y el aviso de demo se ve al cargar), si lleva asistente `node ../../../context/04_Pruebas_y_simulaciones/sonda-asistente.mjs .`, `node ../../../context/04_Pruebas_y_simulaciones/accesibilidad.mjs .` sin fallos graves y, si cambia el aspecto, `node ../../../context/06_Diseño_y_contenido/ruido-visual.mjs index.html`.
2. `git add` solo de los archivos que has tocado (nunca `git add .` a ciegas), `git commit -m "qué cambia y por qué"` y **`git push`**.
3. `git status -sb` otra vez: no debe quedar `ahead` ni archivos sin guardar. Si el push se rechaza porque alguien subió antes: `git pull --rebase`, pruebas otra vez y `git push`.
4. Di qué has cambiado, qué has comprobado y qué no.

Nunca: `git push --force`, reescribir la historia de la rama principal, saltarse comprobaciones (`--no-verify`), ni subir `.env`, claves, `datos/` o copias.
Cambios grandes o arriesgados: rama (`git switch -c <nombre>`), `git push -u origin <nombre>` y *pull request* (`gh pr create`).

## 3. Reglas de este repositorio

- GitHub Pages: un push a `main` publica en https://impactwere.github.io/ofz-gym/ (panel en `/panel/`).
- `js/bot.js`, `js/datos-gym.js` y `panel/index.html` son **generados** por `npm run construir` desde `../BOT_ofz-gym-bot`: no se editan a mano.
- Datos reales de clientes: no se copian, no se pegan en herramientas externas y no se usan en pruebas ni simulaciones.
- Las claves viven en `.env` (local) y en el servicio donde se despliega; aquí solo sus nombres. Si ves una clave en algo que se va a subir, para y avisa.

## 4. Comandos

- `npm install` · `npm run construir` · `npm run ver` (si existe) para verla en local

## 5. El resto de ImpactWere

Las reglas del equipo, el mapa de carpetas y todos los repositorios están en el `CLAUDE.md` de la raíz de la carpeta de trabajo (`../../../CLAUDE.md`).
Para ver de un vistazo si algún repositorio tiene cambios sin subir o sin traer: `../../../COMPROBAR.cmd`.
Si este repositorio está clonado suelto (sin la carpeta de trabajo): `gh repo clone impactwere/impactwere` y sigue su `README.md`.

## Notas propias

(Apunta aquí lo que aprendas de este repositorio que no esté en el código: decisiones, cuentas, trampas.)
