// Reemplaza al servidor en la demostración: todo se guarda en el navegador de quien la prueba.
import { limpio } from './buscar.js';

const CLAVE = 'inventario-demo-2';
const hace = (min) => new Date(Date.now() - min * 60e3).toISOString();
const inicial = () => {
  const D = { productos: [], mov: [], defectos: [], ultimo: 0 };
  for (const [nombre, lugar, cant, min] of [['Guantes de nitrilo, caja', 'Bodega A, estante 1', 29, 10], ['Guantes de cuero, par', 'Bodega A, estante 1', 12, 5], ['Cinta de embalaje', 'Bodega A, estante 2', 6, 12], ['Cinta de peligro', 'Bodega A, estante 2', 14, 4], ['Caja de cartón 40 x 30', 'Bodega B, pasillo 1', 154, 50], ['Caja de cartón 60 x 40', 'Bodega B, pasillo 1', 95, 50], ['Film para pallet', 'Bodega B, pasillo 2', 8, 8], ['Alcohol gel 1 litro', 'Bodega C, estante 1', 3, 6], ['Casco de seguridad blanco', 'Bodega A, estante 3', 24, 6], ['Bolsas de basura 80 litros', 'Bodega C, estante 2', 7, 10]]) {
    D.productos.push({ id: ++D.ultimo, nombre, lugar, cant, min, version: 1 });
  }
  D.mov = [[1, 'Salida', -1, 12], [1, 'Salida', -2, 95], [5, 'Salida por defecto', -6, 140], [1, 'Entrada', 12, 180], [7, 'Salida', -1, 210]].map(([p, accion, n, m]) => ({ p, accion, n, fecha: hace(m) }));
  D.defectos = [{ id: 1, p: 5, fecha: hace(140), tipo: 'Dañado', cant: 6, nota: 'Llegaron aplastadas por un lado.', foto: '', resuelto: 0 }];
  return D;
};
function lee() {
  try { const d = JSON.parse(localStorage.getItem(CLAVE)); if (d?.productos) return d; } catch { /* datos dañados o sin permiso */ }
  return inicial();
}
let D = lee();
const falla = (mensaje, estado = 400) => { throw Object.assign(new Error(mensaje), { estado }); };
const producto = (id) => D.productos.find((p) => p.id === id && !p.retirado) ?? falla('Ese producto no está en el inventario.', 404);
const entero = (n, min) => { if (!Number.isSafeInteger(n) || n < min || n > 999999) falla('Escriba un número entero válido.'); return n; };
const texto = (s) => s?.trim() || falla('Complete los datos.');
function unico(nombre, id) {
  if (!limpio(texto(nombre))) falla('El nombre debe tener letras o números.');
  const r = D.productos.find((p) => !p.retirado && p.id !== id && limpio(p.nombre) === limpio(nombre));
  if (r) falla(`Ya existe «${r.nombre}» en ${r.lugar}.`, 409);
}
const anota = (p, accion, n = 0) => { D.mov.unshift({ p: p.id, accion, n, fecha: new Date().toISOString() }); D.mov.length = Math.min(D.mov.length, 500); };
function cambia(p, n, accion) {
  if (p.cant + n < 0) falla(`No alcanza: quedan ${p.cant}.`, 409);
  entero(p.cant + n, 0); p.cant += n; p.version++; anota(p, accion, n);
  return { cant: p.cant };
}

const ORDENES = {
  'GET estado': () => ({
    yo: { usuario: 'Demostración', rol: 'admin' },
    productos: D.productos.filter((p) => !p.retirado).map((p) => ({ ...p })).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
    defectos: D.defectos.map((d) => ({ ...d, nombre: D.productos.find((p) => p.id === d.p).nombre, usuario: 'usted' })).sort((a, b) => a.resuelto - b.resuelto || b.id - a.id),
  }),
  'GET productos movimientos': (id) => D.mov.filter((m) => m.p === id).slice(0, 8).map((m) => ({ ...m, usuario: 'usted' })),
  'POST productos': (_, c) => {
    unico(c.nombre); texto(c.lugar); entero(c.cant, 0); entero(c.min, 0);
    const p = { id: ++D.ultimo, nombre: c.nombre, lugar: c.lugar, cant: c.cant, min: c.min, version: 1 };
    D.productos.push(p); anota(p, 'Producto nuevo', p.cant);
    return { id: p.id };
  },
  'PUT productos': (id, c) => {
    const p = producto(id); unico(c.nombre, id); texto(c.lugar); entero(c.min, 0);
    Object.assign(p, { nombre: c.nombre, lugar: c.lugar, min: c.min, version: p.version + 1 }); anota(p, 'Edición');
    return {};
  },
  'POST productos mover': (id, { n }) => {
    if (!Number.isSafeInteger(n) || !n) falla('Escriba un número entero.');
    return cambia(producto(id), n, n > 0 ? 'Entrada' : 'Salida');
  },
  'POST productos contar': (id, { cant }) => { const p = producto(id); entero(cant, 0); return cant === p.cant ? { cant } : cambia(p, cant - p.cant, 'Conteo'); },
  'POST productos retirar': (id) => {
    const p = producto(id);
    if (p.cant) falla(`Todavía quedan ${p.cant}. Deje la cantidad en cero antes de retirarlo.`, 409);
    p.retirado = true; return {};
  },
  'POST defectos': (_, c) => {
    const p = producto(c.productoId); entero(c.cant, 1); texto(c.nota);
    if (c.descontar) cambia(p, -c.cant, 'Salida por defecto'); else anota(p, 'Defecto');
    const id = Math.max(0, ...D.defectos.map((d) => d.id)) + 1;
    D.defectos.push({ id, p: p.id, fecha: new Date().toISOString(), tipo: c.tipo, cant: c.cant, nota: c.nota, foto: c.foto, resuelto: 0 });
    return { id };
  },
  'POST defectos resolver': (id, { resuelto }) => { const d = D.defectos.find((x) => x.id === id) ?? falla('Ese reporte no existe.', 404); d.resuelto = resuelto ? 1 : 0; return {}; },
};

globalThis.INVENTARIO_LOCAL = {
  async pide(ruta, metodo, c) {
    const [tema, id, accion] = ruta.split('/'), orden = ORDENES[[metodo, tema, accion].filter(Boolean).join(' ')] ?? falla('No existe.', 404);
    if (metodo === 'GET') return orden(+id);
    D = lee(); // otra pestaña pudo cambiar los datos
    const antes = JSON.stringify(D);
    try { const r = orden(+id, c); this.guarda(); return r; } catch (x) { D = JSON.parse(antes); throw x; }
  },
  guarda() {
    try { localStorage.setItem(CLAVE, JSON.stringify(D)); } catch { falla('No queda espacio en este navegador. Vuelva a los datos de ejemplo.'); }
  },
  reinicia() { D = inicial(); this.guarda(); },
  alCambiar(f) { addEventListener('storage', (v) => { if (v.key === CLAVE) { D = lee(); f(); } }); },
};
