// Lee una planilla pegada desde Excel o un archivo CSV y la convierte en productos listos para revisar.
import { clave, limpio, parecido } from './buscar.js';

export const MAXIMO_FILAS = 500;
const COLUMNAS = {
  nombre: ['producto', 'nombre', 'descripcion', 'articulo', 'nombre del producto'], lugar: ['ubicacion', 'lugar', 'bodega', 'estante'],
  cant: ['cantidad', 'stock', 'unidades', 'existencia', 'hay'], min: ['minimo', 'stock minimo', 'min'],
  costo: ['costo', 'costo por unidad', 'costo unitario', 'precio costo'], proveedor: ['proveedor'],
};

// Respeta las comillas: una celda puede traer el separador o un salto de línea adentro.
export function celdas(t) {
  t = t.replace(/^\uFEFF/, '');
  const linea = t.split(/\r?\n/, 1)[0], sep = ['\t', ';', ','].sort((a, b) => linea.split(b).length - linea.split(a).length)[0];
  const filas = [[]]; let c = '', dentro = false;
  for (let i = 0; i < t.length; i++) {
    const x = t[i];
    if (dentro) { if (x !== '"') c += x; else if (t[i + 1] === '"') { c += '"'; i++; } else dentro = false; }
    else if (x === '"' && !c) dentro = true;
    else if (x === sep) { filas.at(-1).push(c); c = ''; }
    else if (x === '\n') { filas.at(-1).push(c); c = ''; filas.push([]); }
    else if (x !== '\r') c += x;
  }
  filas.at(-1).push(c);
  return filas.map((f) => f.map((s) => s.trim().replace(/^'(?=[=+\-@])/, '').replace(/\s+/g, ' '))).filter((f) => f.some(Boolean));
}
// «$ 3.990» y «3990,00» son 3990; «12,5» no es un número entero y se avisa.
export function numero(s, vacio) {
  const t = s.replace(/[$\s]/g, '').replace(/,0+$/, '');
  if (!t) return vacio;
  if (/^\d{1,3}(\.\d{3})+$/.test(t)) return Number(t.replace(/\./g, ''));
  return /^\d+$/.test(t) ? Number(t) : NaN;
}
export function leer(texto, existentes = []) {
  const [cab, ...resto] = celdas(texto), pos = {};
  if (!cab) return { error: 'No hay datos. Copie la planilla con sus títulos y péguela aquí.' };
  cab.map(limpio).forEach((t, i) => { for (const k in COLUMNAS) if (!(k in pos) && COLUMNAS[k].includes(t)) pos[k] = i; });
  if (!('nombre' in pos) || !('cant' in pos)) return { error: 'La primera fila debe tener los títulos. Faltan «Producto» o «Cantidad».' };
  if (!resto.length) return { error: 'Solo vienen los títulos. Agregue al menos un producto.' };
  if (resto.length > MAXIMO_FILAS) return { error: `Son ${resto.length} productos. Importe hasta ${MAXIMO_FILAS} por vez.` };
  const ya = new Set(existentes.map((p) => clave(p.nombre))), vistos = new Set(), casi = new Map(existentes.map((p) => [parecido(p.nombre), p]));
  return {
    filas: resto.map((f, i) => {
      const v = (k) => f[pos[k]] ?? '', k = clave(v('nombre'));
      const p = { nombre: v('nombre'), lugar: v('lugar') || 'Sin ubicación', cant: numero(v('cant'), 0), min: numero(v('min'), 0), costo: numero(v('costo'), 0), proveedor: v('proveedor') };
      let problema = '', repetido = false;
      if (!k) problema = 'Falta el nombre';
      else if (p.nombre.length > 80 || p.lugar.length > 80 || p.proveedor.length > 80) problema = 'Texto de más de 80 letras';
      else if (!(p.cant <= 999999)) problema = 'La cantidad no es un número entero';
      else if (!(p.min <= 999999)) problema = 'El mínimo no es un número entero';
      else if (!(p.costo <= 99999999)) problema = 'El costo no es un número entero';
      else if (ya.has(k)) { problema = 'Ya existe, no se toca'; repetido = true; }
      else if (vistos.has(k)) { problema = 'Repetido en la planilla'; repetido = true; }
      // «Cana» cuando ya hay «Caña»: casi siempre es un error de tipeo, así que no entra solo.
      else if (casi.has(parecido(p.nombre))) { const par = casi.get(parecido(p.nombre)); problema = `Se parece a «${par.nombre}»`; repetido = true; }
      vistos.add(k); if (k && !casi.has(parecido(p.nombre))) casi.set(parecido(p.nombre), p);
      return { fila: i + 2, ...p, problema, repetido };
    }),
  };
}
