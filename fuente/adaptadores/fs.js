// «Disco» del bot dentro del navegador: cada archivo es una entrada de localStorage.
// El bot cree que escribe /datos/estado.json o /datos/pagos-socios.xlsx; aquí queda en localStorage['ofz-fs:/datos/...'].
// Los archivos binarios (el Excel de cuotas) se guardan en base64 con el prefijo «b64:».
// Las copias (.bak y datos/copias/) no se guardan: ocuparían el doble y el navegador tiene ~5 MB.
const PRE = 'ofz-fs:';
const memoria = new Map(); // si localStorage no está disponible (modo privado estricto), se trabaja en memoria
const ls = (() => { try { const k = '__p'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return localStorage; } catch { return null; } })();
const crudo = (r) => (ls ? ls.getItem(PRE + r) : memoria.get(r) ?? null);
const B64 = 'b64:';
const aB64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return B64 + btoa(s); };
const deB64 = (s) => Uint8Array.from(atob(s.slice(B64.length)), (c) => c.charCodeAt(0));
const aTexto = (v) => (v instanceof Uint8Array ? aB64(v) : v instanceof ArrayBuffer ? aB64(new Uint8Array(v)) : String(v));
const poner = (r, v) => {
  if (/\.bak$|\/copias\/|\.corrupto-/.test(r)) return;
  const t = aTexto(v);
  if (ls) {
    try { ls.setItem(PRE + r, t); ls.setItem(`${PRE}#t:${r}`, String(Date.now())); } catch (e) { console.error('No cabe en el navegador:', e.message); }
  } else memoria.set(r, t);
};
const quitar = (r) => { if (ls) { ls.removeItem(PRE + r); ls.removeItem(`${PRE}#t:${r}`); } else memoria.delete(r); };
const claves = () => (ls ? Object.keys(ls).filter((k) => k.startsWith(PRE) && !k.startsWith(`${PRE}#`)).map((k) => k.slice(PRE.length)) : [...memoria.keys()]);
const noExiste = (r) => Object.assign(new Error(`ENOENT: ${r}`), { code: 'ENOENT' });

/** Para el Excel: los bytes del archivo. */
export const leerBytes = (r) => { const v = crudo(r); if (v === null) throw noExiste(r); return v.startsWith(B64) ? deB64(v) : new TextEncoder().encode(v); };
export const escribirBytes = (r, u8) => poner(r, u8);

const fds = new Map(); let sig = 3;
const fs = {
  existsSync: (r) => crudo(r) !== null || claves().some((k) => k.startsWith(`${r}/`)),
  readFileSync: (r, enc) => { const v = crudo(r); if (v === null) throw noExiste(r); if (v.startsWith(B64)) return enc ? new TextDecoder().decode(deB64(v)) : deB64(v); return v; },
  writeFileSync: (r, v) => poner(r, v),
  mkdirSync: () => {},
  copyFileSync: (a, b) => { const v = crudo(a); if (v === null) throw noExiste(a); poner(b, v); },
  renameSync: (a, b) => { const v = crudo(a); if (v === null) throw noExiste(a); poner(b, v); quitar(a); },
  rmSync: (r) => quitar(r),
  unlinkSync: (r) => quitar(r),
  readdirSync: (dir) => [...new Set(claves().filter((k) => k.startsWith(`${dir}/`)).map((k) => k.slice(dir.length + 1).split('/')[0]))],
  statSync: (r) => { const v = crudo(r); if (v === null) throw noExiste(r); return { size: v.length, mtimeMs: Number(ls?.getItem(`${PRE}#t:${r}`)) || 0, isDirectory: () => false, isFile: () => true }; },
  openSync: (r) => { const fd = sig++; fds.set(fd, { r, partes: [] }); return fd; },
  writeSync: (fd, v) => { fds.get(fd).partes.push(v); },
  fsyncSync: () => {},
  closeSync: (fd) => {
    const f = fds.get(fd); fds.delete(fd); if (!f) return;
    const bin = f.partes.some((p) => typeof p !== 'string');
    if (!bin) return poner(f.r, f.partes.join(''));
    const u8s = f.partes.map((p) => (typeof p === 'string' ? new TextEncoder().encode(p) : p instanceof ArrayBuffer ? new Uint8Array(p) : p));
    const todo = new Uint8Array(u8s.reduce((n, p) => n + p.length, 0)); let i = 0; for (const p of u8s) { todo.set(p, i); i += p.length; }
    poner(f.r, todo);
  },
};
export default fs;
export const { existsSync, readFileSync, writeFileSync, mkdirSync, copyFileSync, renameSync, rmSync, unlinkSync, readdirSync, statSync, openSync, writeSync, fsyncSync, closeSync } = fs;
