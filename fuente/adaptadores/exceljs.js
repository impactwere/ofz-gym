// ExcelJS en el navegador: la versión para navegador no lee ni escribe archivos, así que readFile/writeFile
// pasan por el «disco» de localStorage (adaptadores/fs.js). El resto del Excel funciona igual que en el servidor.
import ExcelJSNav from 'exceljs/dist/exceljs.bare.min.js';
import { leerBytes, escribirBytes } from './fs.js';

class Workbook extends ExcelJSNav.Workbook {
  constructor(...a) {
    super(...a);
    const x = this.xlsx;
    x.readFile = async (ruta) => x.load(leerBytes(ruta).buffer);
    x.writeFile = async (ruta) => escribirBytes(ruta, new Uint8Array(await x.writeBuffer()));
  }
}
export default { ...ExcelJSNav, Workbook };
