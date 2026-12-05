// Ficha del gimnasio y ajustes del bot cuando corre en el navegador (sustituye a src/config.js del bot).
import negocioJson from 'bot-ficha';

// La raíz de la web (vale igual desde la portada que desde /panel/): sale de dónde se cargó js/bot.js
const script = globalThis.document?.currentScript?.src || globalThis.location?.href || '';
export const RAIZ_WEB = script ? new URL('../', script).href : '/';
export const RAIZ = '/';
export const DIR_DATOS = '/datos';
export const PUERTO = 0;
// el bot hace los enlaces de pago como `${BASE_URL}/pago/<id>`: aquí van a la página pago/ de la web
export const BASE_URL = `${RAIZ_WEB}pago/#`;
export const negocio = { ...negocioJson, identidad: { ...negocioJson.identidad, logo: `${RAIZ_WEB}assets/marca/logo-panel.png` } };
export const cloud = { token: '', phoneId: '', verifyToken: '', appSecret: '', version: 'v23.0' };
