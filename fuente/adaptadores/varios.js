// Sustitutos mínimos de los módulos de Node que usa el bot (path, async_hooks, crypto, url, zlib).
const unir = (...p) => p.filter(Boolean).join('/').replace(/\/+/g, '/');
export const path = {
  join: unir, resolve: unir,
  dirname: (r) => r.replace(/\/[^/]*$/, '') || '/',
  basename: (r) => r.split('/').pop(),
  extname: (r) => (r.match(/\.[^./]*$/) || [''])[0],
  sep: '/',
};

// «Quién» usa el panel durante una orden: se guarda mientras dura (también si la orden es asíncrona)
export class AsyncLocalStorage {
  constructor() { this.actual = undefined; }
  getStore() { return this.actual; }
  run(store, fn) {
    const antes = this.actual; this.actual = store;
    let r;
    try { r = fn(); } catch (e) { this.actual = antes; throw e; }
    if (r && typeof r.then === 'function') return r.finally(() => { this.actual = antes; });
    this.actual = antes; return r;
  }
}

// En la demo no hay WhatsApp real: la firma de Meta nunca se comprueba
export const crypto = {
  createHmac: () => ({ update() { return this; }, digest: () => '' }),
  timingSafeEqual: () => false,
  randomBytes: (n) => ({ toString: () => Array.from(globalThis.crypto.getRandomValues(new Uint8Array(n)), (b) => b.toString(16).padStart(2, '0')).join('') }),
  randomUUID: () => globalThis.crypto.randomUUID(),
};
export const fileURLToPath = () => '/';
export default {};
