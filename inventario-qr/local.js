// Reemplaza al servidor en la demostración: todo se guarda en el navegador de quien la prueba.
import { clave, parecido } from './buscar.js';
import { claveEmpresa, pareceRut, validaRut } from './rut.js';

const CLAVE = 'inventario-demo-6', DIAS = 30;
const hace = (min) => new Date(Date.now() - min * 60e3).toISOString();
const inicial = () => {
  const D = { productos: [], mov: [], defectos: [], ultimo: 0, empresas: [['Aseo Central', '99999903-4'], ['Embalajes del Sur', '99999902-6'], ['Seguridad Andes', '99999901-8']].map(([nombre, rut], i) => ({ id: i + 1, nombre, rut })) };
  // Nombre, ubicación, cantidad, mínimo, costo por unidad, cuánto se usa al día y proveedor.
  const base = [['Guantes de nitrilo, caja', 'Bodega A, estante 1', 29, 10, 6990, 1.1, 'Seguridad Andes'], ['Guantes de cuero, par', 'Bodega A, estante 1', 12, 5, 3490, 0.3, 'Seguridad Andes'], ['Cinta de embalaje', 'Bodega A, estante 2', 6, 12, 1290, 1.4, 'Embalajes del Sur'], ['Cinta de peligro', 'Bodega A, estante 2', 14, 4, 2490, 0, 'Seguridad Andes'],
    ['Caja de cartón 40 x 30', 'Bodega B, pasillo 1', 154, 50, 450, 5.5, 'Embalajes del Sur'], ['Caja de cartón 60 x 40', 'Bodega B, pasillo 1', 95, 50, 690, 1.8, 'Embalajes del Sur'], ['Film para pallet', 'Bodega B, pasillo 2', 8, 8, 8990, 1.6, 'Embalajes del Sur'], ['Alcohol gel 1 litro', 'Bodega C, estante 1', 3, 6, 3990, 0.5, 'Aseo Central'],
    ['Casco de seguridad blanco', 'Bodega A, estante 3', 24, 6, 4990, 0, 'Seguridad Andes'], ['Bolsas de basura 80 litros', 'Bodega C, estante 2', 7, 10, 1990, 0.8, 'Aseo Central']];
  for (const [nombre, lugar, cant, min, costo, , proveedor] of base) D.productos.push({ id: ++D.ultimo, nombre, lugar, cant, min, costo, proveedor, version: 1 });
  // Una semana de uso: María trabaja en bodega y Pedro recibe las facturas.
  const semana = [[3, 'Salida', -2, 25, 'María'], [1, 'Salida', -1, 40, 'María'], [10, 'Salida', -3, 75, 'María'], [5, 'Salida por defecto', -6, 140, 'María', 'Llegaron aplastadas por un lado.'], [8, 'Salida', -2, 190, 'María'],
    [1, 'Entrada', 12, 1500, 'Pedro', 'Factura 4821'], [6, 'Salida', -15, 1620, 'María'], [3, 'Salida', -4, 1700, 'María'], [9, 'Entrada', 10, 2950, 'Pedro', 'Factura 4807'], [7, 'Salida', -2, 3000, 'María'],
    [5, 'Entrada', 100, 4400, 'Pedro', 'Factura 4790'], [4, 'Conteo', -1, 5800, 'Pedro', 'Conteo semanal'], [2, 'Salida', -3, 7200, 'María'], [10, 'Entrada', 20, 8600, 'Pedro', 'Factura 4772']];
  // El último mes: salidas diarias según el uso de cada producto y una compra por semana.
  let azar = 7, factura = 4771;
  const tira = () => (azar = (azar * 16807) % 2147483647) / 2147483647;
  for (let dia = 1; dia < DIAS; dia++) {
    base.forEach(([, , , , , uso], i) => {
      const n = Math.floor(uso + tira());
      if (n) semana.push([i + 1, 'Salida', -n, dia * 1440 + 540 + Math.floor(tira() * 480), tira() < 0.8 ? 'María' : 'Pedro']);
    });
    if (dia % 7 === 0) base.forEach(([, , , , , uso], i) => { if (uso >= 1) semana.push([i + 1, 'Entrada', Math.round(uso * 7), dia * 1440 + 600 + i * 7, 'Pedro', `Factura ${factura--}`]); });
  }
  D.mov = semana.map(([p, accion, n, m, u, nota = '']) => ({ p, accion, n, fecha: hace(m), u, nota })).sort((a, b) => b.fecha.localeCompare(a.fecha));
  D.defectos = [{ id: 1, p: 5, fecha: hace(140), tipo: 'Dañado', cant: 6, nota: 'Llegaron aplastadas por un lado.', foto: '', resuelto: 0, u: 'María' }];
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
const pesos = (n) => { if (!Number.isSafeInteger(n) || n < 0 || n > 99999999) falla('Escriba el costo en pesos, sin puntos ni decimales.'); return n; };
const texto = (s) => s?.trim() || falla('Complete los datos.');
const rutDe = (v) => { const r = validaRut(v); return r.rut ?? falla(r.error); };
const idEmpresa = () => Math.max(0, ...D.empresas.map((x) => x.id)) + 1;
function empresaDe(v) {
  const s = String(v ?? '').trim(); if (!s) return '';
  if (pareceRut(s)) { const r = rutDe(s); return (D.empresas.find((x) => x.rut === r) ?? falla('No hay una empresa con ese RUT. Regístrela primero en «Empresas».')).nombre; }
  const k = claveEmpresa(s) || falla('El proveedor debe tener letras o números.'), ya = D.empresas.find((x) => claveEmpresa(x.nombre) === k);
  if (!ya) D.empresas.push({ id: idEmpresa(), nombre: s, rut: null });
  return ya?.nombre ?? s;
}
function empresaUnica({ nombre, rut }, id) {
  const s = texto(nombre), k = claveEmpresa(s) || falla('El nombre debe tener letras o números.'), r = rutDe(rut), otras = D.empresas.filter((x) => x.id !== id);
  if (pareceRut(s)) falla('Escriba el nombre de la empresa, no el RUT.');
  const a = otras.find((x) => claveEmpresa(x.nombre) === k), b = otras.find((x) => x.rut === r);
  if (a) falla(`Ya existe la empresa «${a.nombre}».`, 409);
  if (b) falla(`Ese RUT ya es de «${b.nombre}».`, 409);
  return { nombre: s, rut: r };
}
function sinParecido(nombre, confirmado, id) {
  const r = !confirmado && D.productos.find((p) => !p.retirado && p.id !== id && parecido(p.nombre) === parecido(nombre));
  if (r) throw Object.assign(new Error(`Ya existe «${r.nombre}» en ${r.lugar}. ¿«${nombre}» es otro producto?`), { estado: 409, parecido: true });
}
const agrega = (c) => {
  unico(c.nombre); sinParecido(c.nombre, c.confirmado); texto(c.lugar); entero(c.cant, 0); entero(c.min, 0); pesos(c.costo ?? 0);
  const p = { id: ++D.ultimo, nombre: c.nombre, lugar: c.lugar, cant: c.cant, min: c.min, costo: c.costo ?? 0, proveedor: empresaDe(c.proveedor), version: 1 };
  D.productos.push(p); return p;
};
function unico(nombre, id) {
  if (!clave(texto(nombre))) falla('El nombre debe tener letras o números.');
  const r = D.productos.find((p) => !p.retirado && p.id !== id && clave(p.nombre) === clave(nombre));
  if (r) falla(`Ya existe «${r.nombre}» en ${r.lugar}.`, 409);
}
const anota = (p, accion, n = 0, nota = '') => { D.mov.unshift({ p: p.id, accion, n, queda: p.cant, nota, fecha: new Date().toISOString() }); D.mov.length = Math.min(D.mov.length, 500); };
function cambia(p, n, accion, nota) {
  if (p.cant + n < 0) falla(`No alcanza: quedan ${p.cant}.`, 409);
  entero(p.cant + n, 0); p.cant += n; p.version++; anota(p, accion, n, nota);
  return { cant: p.cant };
}

const ORDENES = {
  'GET estado': () => {
    const desde = hace(DIAS * 1440), usa = (id) => -D.mov.filter((m) => m.p === id && m.accion === 'Salida' && m.fecha >= desde).reduce((s, m) => s + m.n, 0);
    return {
    yo: { usuario: 'Demostración', rol: 'admin' },
    productos: D.productos.filter((p) => !p.retirado).map((p) => ({ costo: 0, ...p, usa: usa(p.id) })).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
    empresas: [...D.empresas].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
    defectos: D.defectos.map((d) => ({ ...d, nombre: D.productos.find((p) => p.id === d.p).nombre, usuario: d.u ?? 'usted' })).sort((a, b) => a.resuelto - b.resuelto || b.id - a.id),
    };
  },
  'GET productos movimientos': (id) => D.mov.filter((m) => m.p === id).slice(0, 8).map((m) => ({ ...m, usuario: m.u ?? 'usted' })),
  'GET historial': () => D.mov.map((m, i) => ({ id: i, fecha: m.fecha, accion: m.accion, n: m.n, queda: m.queda ?? '', nota: m.nota ?? '', usuario: m.u ?? 'usted', nombre: D.productos.find((p) => p.id === m.p)?.nombre })),
  'POST productos': (_, c) => {
    const p = agrega(c); anota(p, 'Producto nuevo', p.cant);
    return { id: p.id };
  },
  'POST importar': (_, { filas }) => {
    filas.forEach((c, i) => { try { anota(agrega(c), 'Producto nuevo', c.cant, 'Importado'); } catch (x) { falla(`Producto ${i + 1}: ${x.message} No se guardó ninguno.`, x.estado); } });
    return { creados: filas.length };
  },
  'POST tomas': (_, { lugar, lista }) => {
    const dif = lista.map((x) => [producto(x.id), entero(x.cant, 0), x.version]);
    if (dif.some(([p, , v]) => p.version !== v)) falla('Algo cambió mientras contaba. Revise y guarde de nuevo.', 409);
    const otros = dif.filter(([p, cant]) => p.cant !== cant);
    for (const [p, cant] of otros) cambia(p, cant - p.cant, 'Conteo', `Toma de inventario · ${lugar}`);
    return { contados: lista.length, diferencias: otros.length };
  },
  'POST empresas': (_, c) => { const x = { id: idEmpresa(), ...empresaUnica(c) }; D.empresas.push(x); return { id: x.id }; },
  'PUT empresas': (id, c) => {
    const x = D.empresas.find((m) => m.id === id) ?? falla('Esa empresa no existe.', 404), n = empresaUnica(c, id);
    for (const p of D.productos) if (p.proveedor === x.nombre && n.nombre !== x.nombre) { p.proveedor = n.nombre; p.version++; }
    Object.assign(x, n); return {};
  },
  'POST empresas retirar': (id) => {
    const x = D.empresas.find((m) => m.id === id) ?? falla('Esa empresa no existe.', 404);
    if (D.productos.some((p) => !p.retirado && p.proveedor === x.nombre)) falla('Todavía hay productos de esta empresa.', 409);
    D.empresas = D.empresas.filter((m) => m !== x); return {};
  },
  'GET seguridad': () => ({ rol: 'admin', dos: false }),
  'PUT productos': (id, c) => {
    const p = producto(id), costo = c.costo ?? p.costo ?? 0; unico(c.nombre, id); if (clave(c.nombre) !== clave(p.nombre)) sinParecido(c.nombre, c.confirmado, id); texto(c.lugar); entero(c.min, 0); pesos(costo);
    Object.assign(p, { nombre: c.nombre, lugar: c.lugar, min: c.min, costo, proveedor: empresaDe(c.proveedor ?? p.proveedor), version: p.version + 1 }); anota(p, 'Edición');
    return {};
  },
  'POST productos mover': (id, { n, nota }) => {
    if (!Number.isSafeInteger(n) || !n) falla('Escriba un número entero.');
    return cambia(producto(id), n, n > 0 ? 'Entrada' : 'Salida', String(nota ?? '').trim().slice(0, 200));
  },
  'POST productos contar': (id, c) => { const p = producto(id), { cant } = c; entero(cant, 0); texto(c.nota); return cant === p.cant ? { cant } : cambia(p, cant - p.cant, 'Conteo', c.nota); },
  'POST productos retirar': (id) => {
    const p = producto(id);
    if (p.cant) falla(`Todavía quedan ${p.cant}. Deje la cantidad en cero antes de retirarlo.`, 409);
    p.retirado = true; return {};
  },
  'POST defectos': (_, c) => {
    const p = producto(c.productoId); entero(c.cant, 1); texto(c.nota);
    if (c.descontar) cambia(p, -c.cant, 'Salida por defecto', c.nota); else anota(p, 'Defecto', 0, c.nota);
    const id = Math.max(0, ...D.defectos.map((d) => d.id)) + 1;
    D.defectos.push({ id, p: p.id, fecha: new Date().toISOString(), tipo: c.tipo, cant: c.cant, nota: c.nota, foto: c.foto, resuelto: 0 });
    return { id };
  },
  'POST defectos resolver': (id, { resuelto }) => { const d = D.defectos.find((x) => x.id === id) ?? falla('Ese reporte no existe.', 404); d.resuelto = resuelto ? 1 : 0; return {}; },
};

// Los 2 pasos se pueden probar de verdad con el celular, pero aquí no hay cuentas que proteger: nada se guarda.
const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567', azar = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((x) => LETRAS[x % 32]).join('');
let secreto = '';
async function codigoDe(vuelta) {
  const bits = [...secreto].map((c) => LETRAS.indexOf(c).toString(2).padStart(5, '0')).join(''), b = new DataView(new ArrayBuffer(8)); b.setBigUint64(0, BigInt(vuelta));
  const k = await crypto.subtle.importKey('raw', Uint8Array.from(bits.match(/.{8}/g), (x) => parseInt(x, 2)), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const h = new DataView(await crypto.subtle.sign('HMAC', k, b));
  return String((h.getUint32(h.getUint8(19) & 15) & 0x7fffffff) % 1e6).padStart(6, '0');
}
const SEGURIDAD = {
  iniciar() { secreto = azar(32); return { secreto, uri: `otpauth://totp/Inventario%20QR:prueba?secret=${secreto}&issuer=Inventario%20QR` }; },
  async activar({ codigo }) {
    const v = Math.floor(Date.now() / 30e3), buenos = await Promise.all([v, v - 1, v + 1].map(codigoDe));
    if (!buenos.includes(String(codigo).replace(/\s/g, ''))) falla('El código no calza. Revise que la hora del celular esté en automático.');
    return { codigos: Array.from({ length: 8 }, () => azar(10).toLowerCase().replace(/^(.{5})/, '$1-')) };
  },
};

globalThis.INVENTARIO_LOCAL = {
  async pide(ruta, metodo, c) {
    const [tema, id, accion] = ruta.split('/');
    if (tema === 'seguridad' && metodo === 'POST') return (SEGURIDAD[id] ?? falla('No existe.', 404))(c);
    const orden = ORDENES[[metodo, tema, accion].filter(Boolean).join(' ')] ?? falla('No existe.', 404);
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
