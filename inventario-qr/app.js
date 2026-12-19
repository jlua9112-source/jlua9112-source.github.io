import { buscar, codigo, limpio } from './buscar.js';
import { leer } from './importar.js';
import { claveEmpresa, escribeRut, validaRut, verRut } from './rut.js';
/* global qrcode, jsQR */
// En la demostración pública no hay servidor: local.js guarda todo en el navegador.
const LOCAL = globalThis.INVENTARIO_LOCAL, BASE = location.href.split('#')[0];
const $ = (i) => document.getElementById(i), V = $('v');
const e = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fecha = (f) => new Date(f).toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' });
const ICONOS = {
  caja: 'M3 7.5 12 3l9 4.5v9L12 21l-9-4.5zM3 7.5l9 4.5 9-4.5M12 12v9', qr: 'M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16',
  alerta: 'M12 4 2.8 19.5h18.4zM12 10v4M12 17v.01', ajustes: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4', gente: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.4-3.6 3-5.5 6.500-5.500s6.100 1.900 6.500 5.500M16 4.500a3.500 3.500 0 0 1 0 6.200M18 14.800c2 .7 3.200 2.500 3.500 5.200',
  reloj: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.500 2', etiqueta: 'M4 4h8l8.500 8.500-8 8L4 12zM8 8v.01', lupa: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l4.500 4.500',
  mas: 'M12 5v14M5 12h14', menos: 'M5 12h14', cerrar: 'M6 6l12 12M18 6 6 18', baja: 'M12 4v11M7 11l5 5 5-5M5 20h14', izq: 'M15 5l-7 7 7 7', der: 'M9 5l7 7-7 7',
  reinicia: 'M4 9h10a5.500 5.500 0 0 1 0 11H9M8 5 4 9l4 4', salir: 'M10 4H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4M10 12h10M16 8l4 4-4 4', lapiz: 'M4 20l1-4.500L16.500 4l3.500 3.500L8.500 19zM14 6.500l3.500 3.500', cuenta: 'M5 12.500l4.500 4.500L19 7', impresora: 'M7 8V4h10v4M7 17H4V9h16v8h-3M7 14h10v6H7z',
  edificio: 'M4 20V5h10v15M14 10h6v10M2.5 20h19M7 9h4M7 13h4M7 17h4', candado: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3M12 15v2', subir: 'M12 16V5M7 10l5-5 5 5M5 20h14', lista: 'M10 6h10M10 12h10M10 18h10M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2',
  inicio: 'M3 11 12 4l9 7M5 9.5V20h5v-6h4v6h5V9.5', informe: 'M6 3h9l4 4v14H6zM14 3v5h5M9 17v-3M12.500 17v-6M16 17v-4', enviar: 'M4 12 20 4l-6 16-3-7zM11 13l9-9', copiar: 'M9 9h11v11H9zM5 15H4V4h11v1',
};
const ico = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONOS[n]}"/></svg>`;
const volver = (atr) => `<button type="button" class="volver np" ${atr}>${ico('izq')}Volver</button>`;
const codigoQr = (p) => { const q = qrcode(0, 'M'); q.addData(`${BASE}#p=${codigo(p.id)}`); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); };
// La marca del medidor queda en el mínimo, a un tercio del largo.
const estado = (p) => p.cant < p.min ? ['falta', 'Reponer'] : p.cant < p.min * 1.5 ? ['justo', 'Justo'] : ['', 'Bien'];
const nivel = (p) => `<svg class="niv ${estado(p)[0]}" viewBox="0 0 99 8" preserveAspectRatio="none" aria-hidden="true"><rect width="${Math.min(99, Math.round(33 * p.cant / Math.max(1, p.min)))}" height="8"/><line x1="33" x2="33" y1="0" y2="8"/></svg>`;
const tag = (p) => `<span class="tag ${estado(p)[0]}">${estado(p)[1]}</span>`;
// Plata y tiempo: lo que el dueño quiere saber además de la cantidad.
const peso = (n) => '$' + Math.round(n).toLocaleString('es-CL');
const valor = (ps) => ps.reduce((s, p) => s + p.cant * (p.costo || 0), 0);
const dias = (p) => p.usa ? Math.floor(p.cant * 30 / p.usa) : null; // al ritmo de los últimos 30 días
const alcanza = (p) => dias(p) === null ? 'Sin salidas en 30 días' : dias(p) < 1 ? 'Se acaba hoy' : `Alcanza para ${dias(p)} ${dias(p) === 1 ? 'día' : 'días'}`;
const PRONTO = 7, pronto = (p) => p.cant < p.min || (dias(p) !== null && dias(p) <= PRONTO);
// Pedir lo necesario para un mes de uso, sin bajar del mínimo; si casi no se usa, el doble del mínimo.
const sugerido = (p) => Math.max(1, Math.max(p.min * 2, p.min + (p.usa || 0)) - p.cant);

let filtro = 'todos';
let D = null, vista = '', actual = null, consulta = '', camara = null, vivo = null, ocupado = false, foto = '', pedido = 0, aviso;
const admin = () => D?.yo.rol === 'admin', veDinero = () => LOCAL || admin(), busca = (id) => D?.productos.find((p) => p.id === id);

function avisa(m) {
  $('msg').textContent = m; $('msg').classList.add('ver');
  clearTimeout(aviso); aviso = setTimeout(() => $('msg').classList.remove('ver'), 3500);
}

async function api(ruta, metodo = 'GET', c) {
  if (LOCAL) return LOCAL.pide(ruta, metodo, c);
  let r;
  try {
    r = await fetch('/api/' + ruta, { method: metodo, headers: metodo === 'GET' ? {} : { 'content-type': 'application/json', 'x-inventario': '1' }, body: c && JSON.stringify(c), signal: AbortSignal.timeout(15000) });
  } catch { throw Object.assign(new Error('Sin conexión. Intente otra vez: no se contará doble.'), { red: true }); }
  const j = await r.json().catch(() => ({ error: 'Respuesta no válida.' }));
  if (r.status === 401 && D) fuera();
  if (j.configurar2 && D) { D = null; empezar().catch(() => fuera()); }
  if (!r.ok) throw Object.assign(new Error(j.error), { estado: r.status, configurar2: j.configurar2, reinicia: j.reinicia, parecido: j.parecido });
  return j;
}

// randomUUID no existe en páginas http de la red local.
function nuevoId() {
  const h = [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join('');
  return h.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
}
// Si la red falla a mitad, el reintento conserva su número y el servidor lo cuenta una sola vez.
const pendientes = new Map();
async function enviar(ruta, metodo, c, conOp = false) {
  if (ocupado) return null;
  ocupado = true;
  const k = ruta + JSON.stringify(c);
  if (conOp) {
    if (!pendientes.has(k)) pendientes.set(k, nuevoId());
    c = { ...c, op: pendientes.get(k) };
  }
  try {
    let r;
    try { r = await api(ruta, metodo, c); } catch (x) {
      if (!x.parecido) throw x;
      if (!confirm(x.message)) throw new Error('No se guardó. Use el producto que ya existe.');
      r = await api(ruta, metodo, { ...c, confirmado: true });
    }
    pendientes.delete(k);
    await cargar().catch(() => {});
    return r;
  } catch (x) {
    if (!x.red) pendientes.delete(k);
    avisa(x.message);
    if (x.estado === 409 && D) await cargar().catch(() => {});
    return null;
  } finally { setTimeout(() => { ocupado = false; }, 250); }
}

async function cargar() {
  const n = ++pedido, d = await api('estado');
  if (n !== pedido) return; // ya se pidió una versión más nueva
  D = d; cuentaDefectos();
  if (vista === 'productos') pintaLista();
  else if (vista === 'defectos') pintaDefectos();
  else if (vista === 'resumen') P.resumen();
  else if (vista === 'ficha') {
    const p = busca(actual);
    if (p) pintaFicha(p); else { avisa('Este producto fue retirado.'); ir('productos'); }
  }
}
function conectar() {
  if (LOCAL) { $('yo').innerHTML = '<strong>Demostración</strong><span>Datos inventados</span>'; return LOCAL.alCambiar(() => cargar().catch(() => {})); }
  vivo?.close(); vivo = new EventSource('/api/eventos');
  const pone = (b) => {
    if (!D) return;
    $('yo').innerHTML = `<strong>${e(D.yo.usuario)}</strong><span class="vivo ${b ? '' : 'corte'}">${admin() ? 'Administrador' : 'Operador'}, ${b ? 'en vivo' : 'reconectando'}</span>`;
  };
  vivo.onopen = () => pone(true);
  vivo.onmessage = () => cargar().catch(() => {});
  vivo.onerror = () => { pone(false); if (D) api('estado').catch(() => {}); };
}
function apaga() { camara?.getTracks().forEach((p) => p.stop()); camara = null; }
function fuera() {
  apaga(); vivo?.close(); D = null; vista = ''; consulta = '';
  $('nav').hidden = $('salir').hidden = true; $('yo').textContent = ''; filtro = 'todos'; document.body.classList.add('fuera');
  pantallaEntrar();
}
const MADRE = { pedido: 'resumen', ficha: 'productos', nuevo: 'productos', editar: 'productos', contar: 'productos', reportar: 'defectos', importar: 'productos', toma: 'admin', empresas: 'admin', seguridad: 'admin', etiquetas: 'admin', historial: 'admin', usuarios: 'admin', informe: 'admin' };
function ir(v, arg) {
  apaga(); vista = v; actual = arg; foto = ''; P[v](arg);
  $('nav').querySelectorAll('button').forEach((b) => [vista, MADRE[vista]].includes(b.dataset.ir) ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  scrollTo(0, 0);
}
const formu = (id, f) => { $(id).onsubmit = (v) => { v.preventDefault(); f((i) => $(i).value.trim(), v.submitter); }; };

async function pantallaEntrar() {
  const { configurar, demo } = await api('inicio').catch(() => ({}));
  V.innerHTML = `<section class="lema"><div class="marca">${document.querySelector('.marca').innerHTML}</div><div class="lema-txt"><h2>Sepa qué hay en su bodega, ahora mismo.</h2><ul class="ventajas">${['Stock en vivo desde cualquier celular', 'Aviso antes de quedarse sin productos', 'Pedido al proveedor por WhatsApp en un toque'].map((t) => `<li>${ico('cuenta')}${t}</li>`).join('')}</ul></div>
<div class="etiqueta" aria-hidden="true">${codigoQr({ id: 1 })}<div><b>P001</b>Cada producto con<br>su propio código QR</div></div></section>
<div class="acceso">${demo ? `<div class="prueba"><h3>Probar la demostración</h3><p class="suave">Entre con un toque. Los datos son inventados.</p><button class="b" data-demo="admin">Entrar como administrador</button><button class="b s" data-demo="bodega">Entrar como operador</button></div>` : ''}
<form id="fl"><h3>${configurar ? 'Crear el administrador' : 'Entrar con su cuenta'}</h3>
${configurar ? '<label for="co">Código de instalación</label><input id="co" required autocomplete="off">' : ''}
<label for="us">Usuario</label><input id="us" required autocomplete="username" autocapitalize="none">
<label for="cl">Contraseña</label><input id="cl" type="password" required ${configurar ? 'minlength="10" autocomplete="new-password"' : 'autocomplete="current-password"'}>
<p class="mal" id="er" role="alert"></p><button class="b ${demo ? 's' : ''}">${configurar ? 'Crear' : 'Entrar'}</button></form></div>`;
  const intenta = async (b, f) => {
    b.disabled = true;
    try { const r = await f(); if (r?.boleto) return pantallaCodigo(r.boleto); await empezar(); } catch (x) { if ($('er')) { $('er').textContent = x.message; b.disabled = false; } }
  };
  V.querySelectorAll('[data-demo]').forEach((b) => { b.onclick = () => intenta(b, () => api('demo', 'POST', { usuario: b.dataset.demo })); });
  $('fl').onsubmit = (v) => {
    v.preventDefault(); const usuario = $('us').value, contrasena = $('cl').value;
    intenta(v.submitter, async () => {
      if (configurar) await api('configurar', 'POST', { codigo: $('co').value.trim(), usuario, contrasena });
      return api('entrar', 'POST', { usuario, contrasena });
    });
  };
}
// Segundo paso: la contraseña ya está bien, falta el código del celular.
function pantallaCodigo(boleto) {
  document.querySelector('.acceso').innerHTML = `<form id="f2"><span class="escudo">${ico('candado')}</span><h3>Verificación en 2 pasos</h3><p class="suave" id="ex2">Abra la aplicación de códigos de su celular y escriba los 6 números de «Inventario QR».</p>
<label for="c2">Código</label><input id="c2" class="codigo" inputmode="numeric" autocomplete="one-time-code" autocapitalize="none" maxlength="12" required><p class="mal" id="er" role="alert"></p><button class="b">Entrar</button>
<div class="alternativas"><button type="button" class="enlace" id="res">Usar un código de respaldo</button><button type="button" class="enlace" id="vol">Volver</button></div></form>`;
  const c = $('c2'); let enviando = false; c.focus();
  const manda = async () => {
    if (enviando) return;
    enviando = true; $('er').textContent = '';
    try { await api('verificar', 'POST', { boleto, codigo: c.value }); await empezar(); } catch (x) {
      if (x.reinicia) { await pantallaEntrar(); $('er').textContent = x.message; } else if (c.isConnected) { $('er').textContent = x.message; c.value = ''; c.focus(); }
    }
    enviando = false;
  };
  $('f2').onsubmit = (v) => { v.preventDefault(); manda(); };
  c.oninput = () => { if (/^\d{6}$/.test(c.value)) manda(); };
  $('vol').onclick = () => pantallaEntrar();
  $('res').onclick = () => { $('ex2').textContent = 'Escriba uno de los códigos de respaldo que guardó. Cada uno sirve una sola vez.'; c.inputMode = 'text'; c.placeholder = 'abcde-12345'; c.value = ''; c.focus(); $('res').hidden = true; };
}
async function empezar() {
  try { D = await api('estado'); } catch (x) {
    if (!x.configurar2) throw x;
    // El dueño la exige y esta persona todavía no la tiene: se activa antes de ver nada más.
    vivo?.close(); apaga(); vista = ''; $('nav').hidden = $('salir').hidden = true; document.body.classList.add('fuera');
    V.innerHTML = `<section class="lema"><div class="marca">${document.querySelector('.marca').innerHTML}</div><div class="lema-txt"><h2>Un paso más para proteger su cuenta.</h2><p>Su empresa pide verificación en 2 pasos a todo el equipo. Se activa una sola vez y toma un minuto.</p></div></section><div class="acceso"><div><section class="panel" id="seg"></section><button class="enlace" id="sale">Salir</button></div></div>`;
    $('sale').onclick = async () => { await api('salir', 'POST', {}).catch(() => {}); fuera(); };
    return activarDos(await api('seguridad'), () => empezar());
  }
  document.body.classList.remove('fuera'); $('salir').innerHTML = ico(LOCAL ? 'reinicia' : 'salir'); $('salir').hidden = $('nav').hidden = false;
  $('nav').innerHTML = [['resumen', 'Resumen', 'inicio'], ['productos', 'Productos', 'caja'], ['escanear', 'Escanear', 'qr'], ['defectos', 'Defectos', 'alerta'], ...(LOCAL ? [['informe', 'Informe', 'informe', 'grande'], ['historial', 'Historial', 'reloj', 'grande'], ['toma', 'Toma de inventario', 'lista', 'grande'], ['empresas', 'Empresas', 'edificio', 'grande'], ['etiquetas', 'Etiquetas QR', 'etiqueta', 'grande'], ['seguridad', 'Seguridad', 'candado', 'grande']] : admin() ? [['admin', 'Administrar', 'ajustes', 'chico'], ...SECCIONES.map((x) => [...x, 'grande'])] : [['seguridad', 'Seguridad', 'candado']])].map(([k, t, i, c = '']) => `<button data-ir="${k}" class="${c}">${ico(i)}${t}</button>`).join('');
  cuentaDefectos();
  conectar(); desdeEnlace();
}
const SECCIONES = [['informe', 'Informe', 'informe'], ['toma', 'Toma de inventario', 'lista'], ['empresas', 'Empresas', 'edificio'], ['usuarios', 'Usuarios', 'gente'], ['historial', 'Historial', 'reloj'], ['etiquetas', 'Etiquetas QR', 'etiqueta'], ['seguridad', 'Seguridad', 'candado']];
function cuentaDefectos() {
  const b = $('nav').querySelector('[data-ir=defectos]'), n = D.defectos.filter((d) => !d.resuelto).length; if (!b) return;
  b.querySelector('b')?.remove(); if (n) b.insertAdjacentHTML('beforeend', `<b aria-label="${n} pendientes">${n}</b>`);
}
function desdeEnlace() {
  const m = location.hash.match(/^#p=P?(\d+)$/i), p = m && busca(+m[1]);
  if (p) ir('ficha', p.id); else ir('resumen');
}

// Resalta lo escrito sin tocar las tildes del nombre.
function marca(nombre) {
  const t = limpio(consulta).split(' ').filter(Boolean);
  return nombre.split(/(\s+)/).map((w) => {
    const x = limpio(w), h = t.find((k) => x.startsWith(k));
    return h && x.length === w.length ? `<mark>${e(w.slice(0, h.length))}</mark>${e(w.slice(h.length))}` : e(w);
  }).join('');
}
const sugerencias = (lista) => limpio(consulta) ? lista.filter((p) => limpio(p.nombre) !== limpio(consulta)).slice(0, 4) : [];

function pintaLista() {
  const r = buscar(D.productos, consulta), grupos = { todos: () => true, reponer: (p) => p.cant < p.min, bien: (p) => p.cant >= p.min }, lista = r.lista.filter(grupos[filtro]);
  $('limpia').hidden = !consulta;
  $('suger').hidden = !sugerencias(r.lista).length;
  $('suger').innerHTML = sugerencias(r.lista).map((p) => `<button data-completa="${e(p.nombre)}">${marca(p.nombre)}</button>`).join('');
  $('filtros').innerHTML = [['todos', 'Todos'], ['reponer', 'Por reponer'], ['bien', 'Con stock']].map(([k, t]) => `<button data-filtro="${k}" aria-pressed="${k === filtro}">${t} <b>${r.lista.filter(grupos[k]).length}</b></button>`).join('');
  $('cuenta').textContent = consulta && r.aproximado && lista.length ? '¿Quiso decir…?' : '';
  $('nada').hidden = !!lista.length;
  $('nada').textContent = consulta ? `No hay productos con «${consulta}» aquí.` : filtro === 'reponer' ? 'Nada por reponer. Todo está sobre el mínimo.' : 'Todavía no hay productos aquí.';
  $('lista').hidden = !lista.length;
  $('lista').innerHTML = lista.slice(0, 200).map((p) => `<li><button class="item prod" data-ficha="${p.id}"><span class="cod">${codigo(p.id)}</span><span class="pn">${marca(p.nombre)}<small><span class="cm">${codigo(p.id)}, </span>${marca(p.lugar)}</small></span>${nivel(p)}<span class="n">${p.cant}</span>${tag(p)}</button></li>`).join('');
}
async function pintaFicha(p) {
  $('c').textContent = p.cant; $('nom').textContent = p.nombre; $('det').textContent = `${codigo(p.id)}, ${p.lugar}`;
  $('niv').innerHTML = `${nivel(p)}<div class="pie"><span>Mínimo: ${p.min}</span>${tag(p)}</div>
<dl class="datos"><div><dt>Uso</dt><dd>${p.usa ? `${p.usa} en 30 días` : 'Sin salidas'}</dd></div><div class="${pronto(p) ? 'falta' : ''}"><dt>Cobertura</dt><dd>${dias(p) === null ? '—' : dias(p) < 1 ? 'Se acaba hoy' : `${dias(p)} ${dias(p) === 1 ? 'día' : 'días'}`}</dd></div>${veDinero() ? `<div><dt>Valor</dt><dd>${p.costo ? peso(p.cant * p.costo) : 'Sin costo'}</dd></div>` : ''}${p.proveedor ? `<div><dt>Proveedor</dt><dd>${e(p.proveedor)}</dd></div>` : ''}</dl>`;
  const m = await api(`productos/${p.id}/movimientos`).catch(() => null);
  if (!m || vista !== 'ficha' || actual !== p.id) return;
  $('movs').innerHTML = m.map((x) => `<li class="item"><span>${e(x.accion)}<small>${fecha(x.fecha)}, ${e(x.usuario)}${x.nota ? ` · ${e(x.nota)}` : ''}</small></span><span class="n ${x.n > 0 ? 'mas' : 'menos'}">${x.n > 0 ? '+' : x.n < 0 ? '−' : ''}${Math.abs(x.n) || ''}</span></li>`).join('');
}
function pintaDefectos() {
  $('defs').innerHTML = D.defectos.map((d) => `<article class="panel def">${d.foto ? `<img class="foto" loading="lazy" src="${LOCAL ? e(d.foto) : `/api/defectos/${d.id}/foto`}" alt="Foto del defecto en ${e(d.nombre)}">` : ''}<div><span class="tag ${d.resuelto ? '' : 'falta'}">${d.resuelto ? 'Resuelto' : 'Pendiente'}</span><strong>${e(d.nombre)}</strong><small>${d.cant} ${d.cant === 1 ? 'unidad' : 'unidades'}, ${e(d.tipo.toLowerCase())}<br>${fecha(d.fecha)}, ${e(d.usuario)}</small><p>${e(d.nota)}</p>${admin() ? `<button class="b s" data-resuelve="${d.id}" data-a="${d.resuelto ? 0 : 1}">${d.resuelto ? 'Volver a abrir' : ico('cuenta') + 'Marcar resuelto'}</button>` : ''}</div></article>`).join('') || '<p class="vacio">No hay defectos registrados.</p>';
}
const proveedores = (ps = D.productos) => [...new Set(ps.map((x) => x.proveedor).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
const campos = (p = {}) => `<label for="a">Nombre</label><input id="a" maxlength="80" required autocomplete="off" value="${e(p.nombre)}"><p id="parecidos" class="suave" role="status"></p>
<label for="l">Ubicación</label><input id="l" maxlength="80" required autocomplete="off" value="${e(p.lugar)}">
<label for="pv">Proveedor <span class="opc">(opcional)</span></label><input id="pv" maxlength="80" autocomplete="off" placeholder="Nombre o RUT" value="${e(p.proveedor)}">
<label for="pc">Costo por unidad, en pesos <span class="opc">(opcional)</span></label><input id="pc" type="number" min="0" max="99999999" step="1" inputmode="numeric" placeholder="Ej.: 3990" value="${p.costo || ''}"><p class="suave">Sirve para saber cuánta plata hay en bodega y cuánto cuesta cada pedido.</p>`;
// El RUT suelto y con puntos: se encuentra de las dos formas.
const paraBuscar = (es) => es.map((x) => ({ id: 'x', nombre: x.nombre, lugar: x.rut ? `${x.rut.replace('-', '')} ${verRut(x.rut)}` : '' }));
// Sugerencias debajo del campo, aunque se escriba sin tildes, sin ñ o con un error.
function autocompleta(id, opciones) {
  const c = $(id), caja = document.createElement('div');
  caja.className = 'suger'; caja.hidden = true; c.after(caja);
  const pinta = () => {
    const r = (c.value.trim() ? buscar(opciones, c.value).lista : opciones).filter((x) => x.nombre !== c.value).slice(0, 4);
    caja.hidden = !r.length; caja.innerHTML = r.map((x) => `<button type="button">${e(x.nombre)}</button>`).join('');
  };
  c.addEventListener('input', pinta); c.addEventListener('focus', pinta);
  c.addEventListener('blur', () => { caja.hidden = true; });
  c.addEventListener('keydown', (v) => { if (v.key === 'Escape') caja.hidden = true; });
  caja.onpointerdown = (v) => v.preventDefault(); // no perder el foco antes del toque
  caja.onclick = (v) => { const b = v.target.closest('button'); if (b) { c.value = b.textContent; caja.hidden = true; } };
}
const campoRut = (id, v) => `<label for="${id}">RUT</label><input id="${id}" maxlength="20" required autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Ej.: 76.543.210-K" value="${verRut(v)}"><p class="suave" id="${id}m" role="status"></p>`;
// Avisa mientras se escribe si el RUT es falso o si ya es de otro.
function vigilaRut(id, duenio) {
  const c = $(id), m = $(id + 'm');
  const revisa = (final) => {
    const r = validaRut(c.value), de = r.rut && duenio(r.rut), malo = de ? `Ese RUT ya es de «${de}».` : r.error || '';
    c.setCustomValidity(c.value.trim() ? malo : '');
    const decir = malo && c.value.trim() && (final || de || /no existe|no es real|de más|solo lleva/.test(malo) && c.value.replace(/\D/g, '').length > 7);
    m.textContent = decir ? malo : r.rut && !de ? 'RUT correcto.' : ''; m.className = decir ? 'mal' : 'suave';
  };
  c.oninput = () => { if (c.selectionStart === c.value.length) c.value = escribeRut(c.value); revisa(false); };
  c.onblur = () => revisa(true);
  if (c.value) revisa(false);
}
function vigilaNombre(id) {
  autocompleta('l', [...new Set(D.productos.map((x) => x.lugar))].map((nombre) => ({ id: 'x', nombre, lugar: '' })));
  autocompleta('pv', paraBuscar(D.empresas));
  $('a').oninput = () => {
    const q = $('a').value, r = limpio(q).length > 2 ? buscar(D.productos.filter((p) => p.id !== id), q).lista.slice(0, 3) : [];
    $('parecidos').textContent = r.length ? 'Ya existe algo parecido: ' + r.map((p) => `${p.nombre} (${codigo(p.id)})`).join(', ') : '';
  };
}

const verHistorial = () => LOCAL || admin();
// Columnas de las salidas diarias: una sola serie, sin leyenda; el detalle va en la etiqueta al pasar o enfocar.
function grafico(h, n = 14) {
  const dias = Array.from({ length: n }, (_, i) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (n - 1 - i)); return { d, u: 0 }; });
  const pos = new Map(dias.map((x, i) => [x.d.toDateString(), i]));
  for (const x of h) if (x.accion === 'Salida') { const i = pos.get(new Date(x.fecha).toDateString()); if (i !== undefined) dias[i].u -= x.n; }
  const total = dias.reduce((s, x) => s + x.u, 0), max = Math.max(...dias.map((x) => x.u)), tope = Math.max(4, Math.ceil(max / 4) * 4), alto = dias.findIndex((x) => x.u === max);
  const nombre = (d) => d.toLocaleDateString('es-CL', { weekday: 'short', day: 'numeric', month: 'short' });
  return `<div class="gcab"><div><h3>Salidas por día</h3><p class="suave">Unidades usadas en los últimos ${n} días</p></div><div class="gcifras"><div><b>${total.toLocaleString('es-CL')}</b><small>en total</small></div><div><b>${(total / n).toLocaleString('es-CL', { maximumFractionDigits: 1 })}</b><small>promedio diario</small></div></div></div>
<div class="plano"><div class="eje" aria-hidden="true"><span>${tope}</span><span>${tope / 2}</span><span>0</span></div>
<ol class="barras" aria-label="Salidas por día, últimos ${n} días">${dias.map((x, i) => `<li tabindex="0" data-h="${(x.u / tope * 100).toFixed(1)}%" aria-label="${e(nombre(x.d))}: ${x.u} unidades" data-t="${e(nombre(x.d))} · ${x.u} ${x.u === 1 ? 'unidad' : 'unidades'}"${i === n - 1 ? ' class="hoy"' : ''}><span class="col">${i === alto && max ? `<em>${max}</em>` : ''}</span><small>${i % 2 === (n - 1) % 2 ? x.d.getDate() : ''}</small></li>`).join('')}</ol></div>`;
}
const P = {
  // Lo primero que ve el dueño: qué falta, qué pasó hoy y qué está pendiente.
  async resumen() {
    const ps = D.productos, falta = ps.filter((p) => p.cant < p.min), pend = D.defectos.filter((d) => !d.resuelto).length, unidades = ps.reduce((s, p) => s + p.cant, 0);
    // Primero lo que está bajo el mínimo; después lo que se acaba esta semana aunque todavía no llegue al mínimo.
    const atencion = ps.filter(pronto).sort((a, b) => (b.cant < b.min) - (a.cant < a.min) || (dias(a) ?? 1e9) - (dias(b) ?? 1e9)), semana = atencion.length - falta.length;
    const hora = new Date().getHours(), saludo = hora < 12 ? 'Buenos días' : hora < 20 ? 'Buenas tardes' : 'Buenas noches';
    V.innerHTML = `<div class="cab"><div><p class="sobre">${saludo}</p><h2>Resumen</h2><p class="suave">${e(new Date().toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' }))}</p></div>${atencion.length ? `<button class="b" data-ir="pedido">${ico('enviar')}Armar pedido</button>` : ''}</div>
${!LOCAL && admin() && !D.yo.dos ? `<button class="protege" data-ir="seguridad">${ico('candado')}<span><b>Proteja su cuenta</b><small>Active la verificación en 2 pasos: aunque alguien sepa su contraseña, no podrá entrar.</small></span>${ico('der')}</button>` : ''}
<div class="kpis">${veDinero() ? `<button class="kpi hero" data-ir="informe"><i>${ico('informe')}</i><small>Valor en bodega</small><b>${peso(valor(ps))}</b><span>${ps.length} productos, ${unidades.toLocaleString('es-CL')} unidades</span></button>` : `<button class="kpi hero" data-ir="productos"><i>${ico('caja')}</i><small>Productos</small><b>${ps.length}</b><span>${unidades.toLocaleString('es-CL')} unidades en bodega</span></button>`}
<button class="kpi ${falta.length ? 'falta' : ''}" data-filtra="reponer"><i>${ico('caja')}</i><small>Por reponer</small><b>${falta.length}</b><span>${semana > 0 ? `y ${semana} se ${semana === 1 ? 'acaba' : 'acaban'} esta semana` : 'bajo el mínimo'}</span></button>
<button class="kpi" ${verHistorial() ? 'data-ir="historial"' : 'disabled'}><i>${ico('reloj')}</i><small>Movimientos hoy</small><b id="mh">–</b><span>entradas y salidas</span></button>
<button class="kpi ${pend ? 'falta' : ''}" data-ir="defectos"><i>${ico('alerta')}</i><small>Defectos</small><b>${pend}</b><span>${pend === 1 ? 'pendiente' : 'pendientes'}</span></button></div>
${verHistorial() ? '<section class="panel grafico" id="gr" aria-busy="true"><div class="gcab"><div><h3>Salidas por día</h3><p class="suave">Unidades usadas en los últimos 14 días</p></div></div><div class="barras-vacio"></div></section>' : ''}
<div class="dos"><section><h3>Necesita atención</h3>${atencion.length ? `<ul class="lista">${atencion.map((p) => `<li><button class="item" data-ficha="${p.id}"><span>${e(p.nombre)}<small>Hay ${p.cant}, mínimo ${p.min}. ${alcanza(p)}.</small></span>${p.cant < p.min ? tag(p) : '<span class="tag justo">Esta semana</span>'}</button></li>`).join('')}</ul>` : '<p class="vacio">Todo está sobre el mínimo y alcanza para más de una semana.</p>'}</section>
${verHistorial() ? '<section><h3>Última actividad</h3><ul class="lista" id="act"><li class="item suave">Cargando…</li></ul></section>' : ''}</div>
<div class="fila atajos">${LOCAL ? `<button class="b s" data-ir="informe">${ico('informe')}Informe</button><button class="b s" data-ir="historial">${ico('reloj')}Historial</button><button class="b s" data-ir="toma">${ico('lista')}Toma de inventario</button><button class="b s" data-ir="empresas">${ico('edificio')}Empresas</button><button class="b s" data-ir="etiquetas">${ico('etiqueta')}Etiquetas QR</button><button class="b s" data-ir="seguridad">${ico('candado')}Seguridad</button>` : ''}</div>`;
    if (!verHistorial()) return;
    const h = await api('historial').catch(() => null);
    if (!h || vista !== 'resumen' || !$('act')) return;
    const hoy = new Date().toDateString();
    $('mh').textContent = h.filter((x) => x.n && new Date(x.fecha).toDateString() === hoy).length;
    if ($('gr')) { $('gr').innerHTML = grafico(h); $('gr').querySelectorAll('[data-h]').forEach((x) => x.style.setProperty('--h', x.dataset.h)); $('gr').removeAttribute('aria-busy'); }
    $('act').innerHTML = h.slice(0, 6).map((x) => `<li class="item"><span>${e(x.accion)}${x.nombre ? `: ${e(x.nombre)}` : ''}<small>${fecha(x.fecha)}, ${e(x.usuario)}</small></span><span class="n ${x.n > 0 ? 'mas' : 'menos'}">${x.n > 0 ? '+' : x.n < 0 ? '−' : ''}${Math.abs(x.n) || ''}</span></li>`).join('') || '<li class="item suave">Todavía no hay movimientos.</li>';
  },
  // Arma el mensaje para el proveedor con lo que está bajo el mínimo.
  pedido() {
    const falta = D.productos.filter(pronto), provs = proveedores(falta);
    let prov = '';
    V.innerHTML = `${volver('data-ir="resumen"')}<div class="cab"><div><h2>Pedido al proveedor</h2><p class="suave">Incluye lo que está bajo el mínimo y lo que se acaba esta semana. La cantidad sugerida cubre un mes de uso. Puede cambiarla.</p></div></div>
${provs.length > 1 ? `<div class="filtros" role="group" aria-label="Proveedor">${['', ...provs].map((x) => `<button data-prov="${e(x)}" aria-pressed="${!x}">${e(x || 'Todos')} <b>${falta.filter((p) => !x || p.proveedor === x).length}</b></button>`).join('')}</div>` : ''}
${falta.length ? `<div class="dos"><div><ul class="lista pedido">${falta.map((p) => `<li class="item"><label for="pd${p.id}">${e(p.nombre)}<small>Hay ${p.cant}, mínimo ${p.min}. ${alcanza(p)}.${p.proveedor ? ` ${e(p.proveedor)}.` : ''}${veDinero() && p.costo ? ` ${peso(p.costo)} c/u.` : ''}</small></label><input id="pd${p.id}" type="number" min="0" max="99999" step="1" inputmode="numeric" data-pide="${p.id}" value="${sugerido(p)}"></li>`).join('')}</ul>${veDinero() ? '<p class="total" id="tot" role="status"></p>' : ''}</div>
<form class="panel" id="fp"><label for="tx">Mensaje</label><textarea id="tx" rows="9"></textarea><div class="fila"><a class="b" id="wa" target="_blank" rel="noopener">${ico('enviar')}Enviar por WhatsApp</a><button type="button" class="b s" id="cp">${ico('copiar')}Copiar</button></div></form></div>` : '<p class="vacio">No hay nada por reponer.</p>'}`;
    if (!falta.length) return;
    const pon = () => { $('wa').href = 'https://wa.me/?text=' + encodeURIComponent($('tx').value); };
    const arma = () => {
      const pide = [...V.querySelectorAll('[data-pide]')].filter((i) => +i.value > 0).map((i) => [busca(+i.dataset.pide), Math.ceil(+i.value)]).filter(([p]) => p && (!prov || p.proveedor === prov));
      $('tx').value = `Hola${prov ? `, ${prov}` : ''}. Le hago el siguiente pedido:\n\n${pide.map(([p, n]) => `• ${p.nombre}: ${n}`).join('\n')}\n\nQuedo atento. Gracias.`; pon();
      if ($('tot')) $('tot').innerHTML = `Costo estimado del pedido: <b>${peso(pide.reduce((s, [p, n]) => s + n * (p.costo || 0), 0))}</b>`;
    };
    V.querySelectorAll('[data-pide]').forEach((i) => { i.oninput = arma; });
    V.querySelectorAll('[data-prov]').forEach((b) => {
      b.onclick = () => {
        prov = b.dataset.prov; V.querySelectorAll('[data-prov]').forEach((x) => x.setAttribute('aria-pressed', x === b));
        V.querySelectorAll('[data-pide]').forEach((i) => { i.closest('li').hidden = !!prov && busca(+i.dataset.pide)?.proveedor !== prov; }); arma();
      };
    });
    $('tx').oninput = pon; $('fp').onsubmit = (v) => v.preventDefault(); arma();
    $('cp').onclick = async () => {
      try { await navigator.clipboard.writeText($('tx').value); avisa('Pedido copiado.'); } catch { $('tx').select(); avisa('Seleccione el texto y cópielo.'); }
    };
  },
  productos() {
    V.innerHTML = `<div class="cab"><h2>Productos</h2>${admin() ? `<div class="fila"><button class="b s" data-csv="p">${ico('baja')}Excel</button><button class="b s" data-ir="importar">${ico('subir')}Importar</button><button class="b" data-ir="nuevo">${ico('mas')}Agregar</button></div>` : ''}</div>
<div class="busca">${ico('lupa')}<input id="q" type="text" aria-label="Buscar por nombre, código o ubicación" inputmode="search" enterkeyhint="search" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="80" placeholder="Nombre, código o ubicación"><button id="limpia" aria-label="Borrar búsqueda" hidden>${ico('cerrar')}</button></div>
<div class="suger" id="suger" role="group" aria-label="Sugerencias" hidden></div><div class="filtros" id="filtros" role="group" aria-label="Filtrar"></div><p id="cuenta" class="suave" role="status"></p><ul class="lista" id="lista"></ul><p class="vacio" id="nada" role="status" hidden></p>`;
    const q = $('q'), pon = (t) => { q.value = consulta = t; pintaLista(); };
    pon(consulta);
    q.oninput = () => { consulta = q.value; pintaLista(); };
    q.onkeydown = (v) => {
      const r = buscar(D.productos, consulta).lista, s = sugerencias(r)[0];
      if (v.key === 'Tab' && !v.shiftKey && s) { v.preventDefault(); pon(s.nombre); }
      else if (v.key === 'Enter' && consulta && r.length) ir('ficha', r[0].id);
      else if (v.key === 'Escape') pon('');
    };
    $('limpia').onclick = () => { pon(''); q.focus(); };
  },
  ficha(id) {
    const p = busca(id);
    if (!p) { avisa('Ese código no está en el inventario.'); return ir('productos'); }
    V.innerHTML = `${volver('data-ir="productos"')}<div class="dos"><div><section class="panel stock"><div><div class="quien"><div><h2 id="nom"></h2><small id="det"></small></div>${codigoQr(p)}</div>
<div class="cant"><button class="b s" data-mov="-1" aria-label="Sacar uno">${ico('menos')}</button><strong id="c" aria-live="polite"></strong><button class="b" data-mov="1" aria-label="Agregar uno">${ico('mas')}</button></div><div id="niv"></div></div>
<form id="fm"><label for="x">Mover varios</label><div class="entrada"><input id="x" type="number" min="1" max="99999" step="1" inputmode="numeric" placeholder="Cantidad" required><button class="b" value="1">Entran</button><button class="b s" value="-1">Salen</button></div><label for="xn" class="opc">Nota, opcional</label><input id="xn" maxlength="200" autocomplete="off" placeholder="Ej.: factura 4821 o retiro de Juan"></form></section>
<div class="fila"><button class="b r" data-reportar="${id}">${ico('alerta')}Reportar un defecto</button>${admin() ? `<button class="b s" data-editar="${id}">${ico('lapiz')}Editar</button><button class="b s" data-contar="${id}">Corregir conteo</button><button class="b s" data-retirar="${id}">Retirar</button>` : ''}</div></div>
<section><h3>Últimos movimientos</h3><ul class="lista" id="movs"></ul></section></div>`;
    pintaFicha(p);
    const mueve = async (n, nota = '') => {
      const r = await enviar(`productos/${id}/mover`, 'POST', nota ? { n, nota } : { n }, true);
      if (!r) return;
      if ($('x')) { $('x').value = ''; $('xn').value = ''; }
      avisa(`${n > 0 ? 'Entraron' : 'Salieron'} ${Math.abs(n)}. Quedan ${r.cant}.`);
    };
    V.querySelectorAll('[data-mov]').forEach((b) => { b.onclick = () => mueve(+b.dataset.mov); });
    formu('fm', (g, b) => mueve(+g('x') * +b.value, g('xn')));
  },
  nuevo() {
    V.innerHTML = `${volver('data-ir="productos"')}<div class="cab"><h2>Agregar producto</h2></div><form class="panel" id="fn">${campos()}<label for="k">Cantidad</label><input id="k" type="number" min="0" max="999999" step="1" required><label for="m">Mínimo antes de reponer</label><input id="m" type="number" min="0" max="999999" step="1" value="5" required><div class="fila"><button class="b">Guardar</button><button type="button" class="b s" data-ir="productos">Cancelar</button></div></form>`;
    vigilaNombre();
    formu('fn', async (g) => {
      const r = await enviar('productos', 'POST', { nombre: g('a'), lugar: g('l'), cant: +g('k'), min: +g('m'), costo: +g('pc'), proveedor: g('pv') });
      if (r) { ir('ficha', r.id); avisa('Producto guardado.'); }
    });
  },
  editar(id) {
    const p = busca(id); let version = p.version;
    V.innerHTML = `${volver(`data-ficha="${id}"`)}<div class="cab"><h2>Editar producto</h2></div><form class="panel" id="fn">${campos(p)}<label for="m">Mínimo antes de reponer</label><input id="m" type="number" min="0" max="999999" step="1" value="${p.min}" required><div class="fila"><button class="b">Guardar</button><button type="button" class="b s" data-ficha="${id}">Cancelar</button></div></form>`;
    vigilaNombre(id);
    formu('fn', async (g) => {
      const antes = version, r = await enviar(`productos/${id}`, 'PUT', { nombre: g('a'), lugar: g('l'), min: +g('m'), costo: +g('pc'), proveedor: g('pv'), version });
      if (r) { ir('ficha', id); return avisa('Cambios guardados.'); }
      const n = busca(id); if (!n || !$('a')) return;
      version = n.version;
      if (version !== antes) { $('a').value = n.nombre; $('l').value = n.lugar; $('m').value = n.min; $('pc').value = n.costo || ''; $('pv').value = n.proveedor || ''; }
    });
  },
  contar(id) {
    const p = busca(id); let version = p.version;
    V.innerHTML = `${volver(`data-ficha="${id}"`)}<div class="cab"><h2>Corregir conteo</h2></div><form class="panel" id="fn"><p>${e(p.nombre)}. El sistema dice <strong id="dice">${p.cant}</strong>.</p><label for="k">Cantidad real contada</label><input id="k" type="number" min="0" max="999999" step="1" required><label for="no">Motivo</label><input id="no" maxlength="200" required placeholder="Ej.: conteo de fin de mes"><div class="fila"><button class="b">Guardar</button><button type="button" class="b s" data-ficha="${id}">Cancelar</button></div></form>`;
    formu('fn', async (g) => {
      const r = await enviar(`productos/${id}/contar`, 'POST', { cant: +g('k'), nota: g('no'), version }, true);
      if (r) { ir('ficha', id); return avisa('Conteo corregido.'); }
      const n = busca(id); if (n && $('dice')) { version = n.version; $('dice').textContent = n.cant; }
    });
  },
  escanear() {
    V.innerHTML = `<div class="cab"><h2>Escanear</h2></div><div class="visor"><video id="cam" playsinline muted></video></div><p id="ayuda" role="status">Apunte al código QR del producto.</p><form id="fe"><label for="cod">O escriba el código</label><input id="cod" placeholder="P001" autocapitalize="characters" autocomplete="off" required><div class="fila"><button class="b">Buscar</button></div></form>`;
    formu('fe', (g) => {
      const m = g('cod').match(/^P?0*(\d+)$/i);
      if (m && busca(+m[1])) ir('ficha', +m[1]); else avisa('Ese código no está en el inventario.');
    });
    abreCamara();
  },
  defectos() {
    V.innerHTML = `<div class="cab"><h2>Defectos</h2><button class="b" data-reportar="0">${ico('mas')}Reportar</button></div><div id="defs" class="rejilla"></div>`;
    pintaDefectos();
  },
  reportar(id) {
    V.innerHTML = `${volver('data-ir="defectos"')}<div class="cab"><h2>Reportar un defecto</h2></div><form class="panel" id="fd"><label for="p">Producto</label><select id="p">${D.productos.map((p) => `<option value="${p.id}" ${p.id === id ? 'selected' : ''}>${e(p.nombre)}</option>`).join('')}</select>
<label for="ti">Problema</label><select id="ti"><option>Dañado</option><option>Vencido</option><option>Incompleto</option><option>No corresponde al pedido</option></select>
<label for="ca">Unidades afectadas</label><input id="ca" type="number" min="1" max="99999" step="1" value="1" required><label class="check"><input id="de" type="checkbox"> Sacarlas del inventario</label>
<label for="no">Detalle</label><textarea id="no" rows="3" maxlength="400" required></textarea><label for="fo">Foto</label><input id="fo" type="file" accept="image/*" capture="environment"><img id="pre" class="foto" alt="Vista previa de la foto" hidden>
<div class="fila"><button class="b" id="gd">Guardar reporte</button><button type="button" class="b s" data-ir="defectos">Cancelar</button></div></form>`;
    $('fo').onchange = async (v) => {
      const a = v.target.files[0]; foto = ''; $('pre').hidden = true;
      if (!a) return;
      const boton = $('gd'); boton.disabled = true;
      try {
        const im = await createImageBitmap(a), r = Math.min(1, 1200 / Math.max(im.width, im.height)), c = document.createElement('canvas');
        c.width = im.width * r; c.height = im.height * r; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        const lista = c.toDataURL('image/jpeg', 0.72);
        if (boton.isConnected) { foto = lista; $('pre').src = foto; $('pre').hidden = false; }
      } catch { avisa('No se pudo leer la foto. Pruebe con otra.'); }
      boton.disabled = false;
    };
    formu('fd', async (g) => {
      const r = await enviar('defectos', 'POST', { productoId: +g('p'), tipo: g('ti'), cant: +g('ca'), nota: g('no'), descontar: $('de').checked, foto }, true);
      if (r) { ir('defectos'); avisa('Reporte guardado.'); }
    });
  },
  admin() {
    V.innerHTML = `<div class="cab"><h2>Administrar</h2></div><ul class="lista menu">${SECCIONES.map(([k, t, i]) => `<li><button class="item" data-ir="${k}">${ico(i)}${t}${ico('der')}</button></li>`).join('')}</ul>`;
  },
  // Empresas proveedoras: un nombre y un RUT por empresa, sin repetir.
  empresas(id) {
    const x = D.empresas.find((m) => m.id === id), usan = (m) => D.productos.filter((p) => p.proveedor === m.nombre).length;
    V.innerHTML = `<div class="cab"><div><h2>Empresas</h2><p class="suave">Sus proveedores. No se puede repetir el nombre ni el RUT.</p></div></div><div class="dos"><div><div class="busca">${ico('lupa')}<input id="be" aria-label="Buscar por nombre o RUT" autocomplete="off" placeholder="Nombre o RUT"></div><ul class="lista" id="le"></ul><p class="vacio" id="ne" hidden></p></div>
<div><h3>${x ? 'Editar empresa' : 'Agregar empresa'}</h3><form class="panel" id="fe2"><label for="en">Nombre</label><input id="en" maxlength="80" required autocomplete="off" value="${e(x?.nombre)}"><p class="mal" id="enm" role="status"></p>${campoRut('et', x?.rut)}<div class="fila"><button class="b">Guardar</button>${x ? `<button type="button" class="b s" data-ir="empresas">Cancelar</button>${usan(x) ? '' : '<button type="button" class="b r" id="eq">Quitar</button>'}` : ''}</div></form></div></div>`;
    const otras = D.empresas.filter((m) => m.id !== id);
    const pinta = () => {
      const q = $('be').value, r = q.trim() ? buscar(paraBuscar(D.empresas), q) : { lista: D.empresas };
      $('le').hidden = !r.lista.length; $('ne').hidden = !!r.lista.length; $('ne').textContent = q.trim() ? `No hay empresas con «${q}».` : 'Todavía no hay empresas.';
      $('le').innerHTML = r.lista.map((m) => { const real = D.empresas.find((k) => k.nombre === m.nombre); return `<li><button class="item" data-empresa="${real.id}"><span>${e(real.nombre)}<small>${real.rut ? verRut(real.rut) : 'Sin RUT'} · ${usan(real)} ${usan(real) === 1 ? 'producto' : 'productos'}</small></span>${real.rut ? ico('lapiz') : '<span class="tag falta">Falta RUT</span>'}</button></li>`; }).join('');
      $('le').querySelectorAll('[data-empresa]').forEach((b) => { b.onclick = () => ir('empresas', +b.dataset.empresa); });
    };
    pinta(); $('be').oninput = pinta;
    $('en').oninput = () => {
      const k = claveEmpresa($('en').value), r = k && otras.find((m) => claveEmpresa(m.nombre) === k), m = r ? `Ya existe «${r.nombre}».` : '';
      $('enm').textContent = m; $('en').setCustomValidity(m);
    };
    vigilaRut('et', (rut) => otras.find((m) => m.rut === rut)?.nombre);
    if (x) $('en').scrollIntoView({ block: 'center' });
    formu('fe2', async (g) => {
      const r = await enviar(x ? `empresas/${id}` : 'empresas', x ? 'PUT' : 'POST', { nombre: g('en'), rut: g('et') });
      if (r) { ir('empresas'); avisa('Empresa guardada.'); }
    });
    if ($('eq')) $('eq').onclick = async () => { if (confirm(`¿Quitar «${x.nombre}»?`) && await enviar(`empresas/${id}/retirar`, 'POST', {})) { ir('empresas'); avisa('Empresa quitada.'); } };
  },
  async usuarios() {
    V.innerHTML = '<h2>Usuarios</h2><p>Cargando…</p>';
    const u = await api('usuarios').catch((x) => { avisa(x.message); return []; });
    if (vista !== 'usuarios') return;
    V.innerHTML = `<div class="cab"><h2>Usuarios</h2></div><div class="dos"><ul class="lista">${u.map((x) => `<li class="item"><span>${e(x.usuario)}<small>${x.rut ? verRut(x.rut) : 'Falta RUT'} · ${x.rol === 'admin' ? 'Administrador' : 'Operador'} · ${x.activo ? 'Activo' : 'Bloqueado'} · ${x.dos ? 'Con 2 pasos' : 'Sin 2 pasos'}</small></span>${x.usuario === D.yo.usuario ? '<span class="suave">Usted</span>' : `<span class="acciones">${x.dos ? `<button class="b s" data-quitados="${x.id}" data-u="${e(x.usuario)}">Quitar 2 pasos</button>` : ''}<button class="b s" data-activa="${x.id}" data-a="${x.activo ? 0 : 1}">${x.activo ? 'Bloquear' : 'Activar'}</button></span>`}</li>`).join('')}</ul>
<div><h3>Crear usuario</h3><form class="panel" id="fu"><label for="us">Usuario</label><input id="us" required autocomplete="off" autocapitalize="none">${campoRut('ur')}<label for="ro">Permiso</label><select id="ro"><option value="operador">Operador</option><option value="admin">Administrador</option></select><p class="suave">El operador mueve stock y reporta defectos. El administrador puede todo.</p><label for="cl">Contraseña, mínimo 10 caracteres</label><input id="cl" type="password" minlength="10" required autocomplete="new-password"><div class="fila"><button class="b">Crear usuario</button></div></form>
<h3 class="sep">Agregar o corregir un RUT</h3><form class="panel" id="fr"><label for="ru">Usuario</label><select id="ru">${u.map((x) => `<option value="${x.id}">${e(x.usuario)}</option>`).join('')}</select>${campoRut('rr')}<div class="fila"><button class="b">Guardar RUT</button></div></form>
<h3 class="sep">Cambiar la contraseña de otra persona</h3><form class="panel" id="fc"><label for="cu">Usuario</label><select id="cu" required>${u.filter((x) => x.usuario !== D.yo.usuario).map((x) => `<option value="${x.id}">${e(x.usuario)}</option>`).join('')}</select><label for="cn">Contraseña nueva</label><input id="cn" type="password" minlength="10" required autocomplete="new-password"><div class="fila"><button class="b">Cambiar</button></div></form></div></div>`;
    vigilaRut('ur', (r) => u.find((x) => x.rut === r)?.usuario);
    vigilaRut('rr', (r) => u.find((x) => x.rut === r && x.id !== +$('ru').value)?.usuario);
    formu('fr', async (g) => { if (await enviar(`usuarios/${g('ru')}`, 'PUT', { rut: g('rr') })) { ir('usuarios'); avisa('RUT guardado.'); } });
    formu('fu', async (g) => {
      if (await enviar('usuarios', 'POST', { usuario: g('us'), rut: g('ur'), rol: g('ro'), contrasena: $('cl').value })) { ir('usuarios'); avisa('Usuario creado.'); }
    });
    formu('fc', async (g) => {
      if (await enviar(`usuarios/${g('cu')}`, 'PUT', { contrasena: $('cn').value }) && D) { ir('usuarios'); avisa('Contraseña cambiada. Se cerraron sus sesiones.'); }
    });
  },
  async historial() {
    V.innerHTML = '<h2>Historial</h2><p>Cargando…</p>';
    const h = await api('historial').catch((x) => { avisa(x.message); return []; });
    if (vista !== 'historial') return;
    V.innerHTML = `<div class="cab"><div><h2>Historial</h2><p class="suave">Quién hizo qué. No se puede editar ni borrar desde el programa.</p></div><button class="b s" id="hc">${ico('baja')}Excel</button></div><div class="busca">${ico('lupa')}<input id="fh" aria-label="Filtrar el historial" autocomplete="off" placeholder="Usuario, producto o acción"></div><div class="tabla panel"><table><thead><tr><th>Fecha</th><th>Usuario</th><th>Acción</th><th>Cambio</th></tr></thead><tbody id="hb"></tbody></table></div>`;
    const pinta = () => {
      const q = limpio($('fh').value).split(' ');
      $('hb').innerHTML = h.filter((x) => { const t = limpio(`${x.usuario} ${x.accion} ${x.nombre ?? ''} ${x.nota}`); return q.every((k) => t.includes(k)); }).slice(0, 200)
        .map((x) => `<tr><td>${fecha(x.fecha)}</td><td>${e(x.usuario)}</td><td>${e(x.accion)}<small>${e([x.nombre, x.nota].filter(Boolean).join(' · '))}</small></td><td>${x.n > 0 ? '+' : ''}${x.n || ''}</td></tr>`).join('');
    };
    pinta(); $('fh').oninput = pinta;
    $('hc').onclick = () => csv('historial.csv', [['Fecha', 'Usuario', 'Acción', 'Producto', 'Cambio', 'Queda', 'Nota'], ...h.map((x) => [fecha(x.fecha), x.usuario, x.accion, x.nombre ?? '', x.n, x.queda ?? '', x.nota])]);
  },
  // El informe del mes para el dueño o el contador: se imprime o se guarda como PDF.
  async informe() {
    V.innerHTML = '<h2>Informe</h2><p>Cargando…</p>';
    const h = await api('historial').catch((x) => { avisa(x.message); return null; });
    if (vista !== 'informe' || !h) return;
    const ps = D.productos, hoy = new Date(), desde = new Date(hoy - 30 * 864e5), per = h.filter((x) => new Date(x.fecha) >= desde);
    const suma = (accion) => Math.abs(per.filter((x) => x.accion === accion).reduce((s, x) => s + x.n, 0));
    const usados = ps.filter((p) => p.usa).sort((a, b) => b.usa - a.usa).slice(0, 5);
    const quietos = ps.filter((p) => !p.usa && p.cant).sort((a, b) => b.cant * (b.costo || 0) - a.cant * (a.costo || 0));
    const pedir = ps.filter(pronto), defs = D.defectos.filter((d) => new Date(d.fecha) >= desde);
    const dia = (f) => f.toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' });
    const tabla = (cab, filas, pie = '') => `<div class="tabla panel"><table><thead><tr>${cab.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${filas.join('')}</tbody>${pie}</table></div>`;
    V.innerHTML = `<div class="cab"><div><h2>Informe de inventario</h2><p class="suave">Del ${dia(desde)} al ${dia(hoy)}</p></div><div class="fila np"><button class="b s" data-csv="p">${ico('baja')}Excel</button><button class="b" data-imprime="1">${ico('impresora')}Imprimir o guardar PDF</button></div></div>
<div class="kpis"><div class="kpi"><small>Valor en bodega</small><b>${peso(valor(ps))}</b><span>${ps.length} productos</span></div>
<div class="kpi"><small>Entradas</small><b>${suma('Entrada').toLocaleString('es-CL')}</b><span>unidades recibidas</span></div>
<div class="kpi"><small>Salidas</small><b>${suma('Salida').toLocaleString('es-CL')}</b><span>unidades usadas</span></div>
<div class="kpi ${defs.length ? 'falta' : ''}"><small>Defectos</small><b>${defs.length}</b><span>${defs.reduce((s, d) => s + d.cant, 0)} unidades afectadas</span></div></div>
<section class="bloque"><h3>Por comprar</h3>${pedir.length ? tabla(['Producto', 'Hay', 'Cobertura', 'Sugerido', 'Costo'], pedir.map((p) => `<tr><td>${e(p.nombre)}</td><td>${p.cant}</td><td>${dias(p) === null ? '—' : `${dias(p)} días`}</td><td>${sugerido(p)}</td><td>${p.costo ? peso(sugerido(p) * p.costo) : '—'}</td></tr>`),
      `<tfoot><tr><td colspan="4">Total estimado</td><td>${peso(pedir.reduce((s, p) => s + sugerido(p) * (p.costo || 0), 0))}</td></tr></tfoot>`) : '<p class="vacio">No hay nada por comprar.</p>'}</section>
<div class="dos"><section class="bloque"><h3>Lo más usado</h3>${usados.length ? tabla(['Producto', 'Salidas', 'Cobertura'], usados.map((p) => `<tr><td>${e(p.nombre)}</td><td>${p.usa}</td><td>${alcanza(p).replace('Alcanza para ', '')}</td></tr>`)) : '<p class="vacio">No hubo salidas.</p>'}</section>
<section class="bloque"><h3>Sin movimiento en 30 días</h3>${quietos.length ? `<p class="suave">Plata detenida en bodega: <b>${peso(valor(quietos))}</b>. Conviene comprar menos de esto.</p>${tabla(['Producto', 'Hay', 'Valor'], quietos.map((p) => `<tr><td>${e(p.nombre)}</td><td>${p.cant}</td><td>${p.costo ? peso(p.cant * p.costo) : '—'}</td></tr>`))}` : '<p class="vacio">Todo tuvo movimiento.</p>'}</section></div>
<p class="suave pie-inf">Generado el ${fecha(hoy)} con Inventario QR. La cobertura se calcula con el uso de los últimos 30 días.</p>`;
  },
  importar() {
    V.innerHTML = `${volver('data-ir="productos"')}<div class="cab"><div><h2>Importar productos</h2><p class="suave">Copie su planilla en Excel, con los títulos, y péguela aquí. También puede subir un archivo CSV.</p></div><button class="b s" id="mod">${ico('baja')}Planilla de ejemplo</button></div>
<div class="panel"><label for="pg">Datos</label><textarea id="pg" rows="6" spellcheck="false" placeholder="Producto	Ubicación	Cantidad	Mínimo	Costo	Proveedor"></textarea><div class="fila"><label class="b s archivo">${ico('subir')}Elegir archivo CSV<input type="file" id="ar" accept=".csv,.txt,.tsv,text/csv"></label></div><p class="suave">Obligatorios: Producto y Cantidad. Los productos que ya existen no se modifican.</p><p class="mal" id="er" role="alert"></p></div><div id="prev"></div>`;
    let filas = [];
    const revisa = () => {
      const t = $('pg').value; $('er').textContent = $('prev').innerHTML = ''; filas = [];
      if (!t.trim()) return;
      const r = leer(t, D.productos);
      if (r.error) { $('er').textContent = r.error; return; }
      filas = r.filas.filter((f) => !f.problema);
      const malas = r.filas.filter((f) => f.problema && !f.repetido).length, rep = r.filas.filter((f) => f.repetido).length;
      const ver = [...r.filas].sort((a, b) => !!b.problema - !!a.problema || a.fila - b.fila).slice(0, 100);
      $('prev').innerHTML = `<section class="bloque sep"><div class="cab"><div><h3>Revise antes de guardar</h3><p class="suave" role="status">${filas.length} ${filas.length === 1 ? 'listo' : 'listos'} para importar${rep ? `, ${rep} ${rep === 1 ? 'repetido' : 'repetidos'}` : ''}${malas ? `, ${malas} con error` : ''}.</p></div><button class="b" id="gi" ${filas.length ? '' : 'hidden'}>Importar ${filas.length} ${filas.length === 1 ? 'producto' : 'productos'}</button></div>
<div class="tabla panel"><table><thead><tr><th>Fila</th><th>Producto</th><th>Cantidad</th><th>Costo</th><th>Estado</th></tr></thead><tbody>${ver.map((f) => `<tr><td>${f.fila}</td><td>${e(f.nombre) || '—'}<small>${e([f.lugar, f.proveedor].filter(Boolean).join(' · '))}</small></td><td>${Number.isNaN(f.cant) ? '?' : f.cant}</td><td>${Number.isNaN(f.costo) ? '?' : f.costo ? peso(f.costo) : '—'}</td><td><span class="tag ${f.repetido ? 'justo' : f.problema ? 'falta' : ''}">${e(f.problema || 'Listo')}</span></td></tr>`).join('')}</tbody></table></div>${r.filas.length > 100 ? `<p class="suave">Se muestran 100 de ${r.filas.length}; primero las que tienen problema.</p>` : ''}</section>`;
      $('gi').onclick = async () => {
        $('gi').disabled = true;
        const x = await enviar('importar', 'POST', { filas: filas.map(({ nombre, lugar, cant, min, costo, proveedor }) => ({ nombre, lugar, cant, min, costo, proveedor })) }, true);
        if (x) { consulta = ''; filtro = 'todos'; ir('productos'); avisa(x.creados === 1 ? 'Se importó 1 producto.' : `Se importaron ${x.creados} productos.`); } else if ($('gi')) revisa();
      };
    };
    $('pg').oninput = revisa;
    $('ar').onchange = async (v) => {
      const a = v.target.files[0]; if (!a) return;
      if (a.size > 1e6) { $('er').textContent = 'El archivo es demasiado grande. Divídalo en partes.'; return; }
      const b = await a.arrayBuffer(), [x, y] = new Uint8Array(b); let t;
      if (!$('pg')) return;
      v.target.value = '';
      if (x === 0x50 && y === 0x4b) { $('er').textContent = 'Es un archivo de Excel. Ábralo, copie las celdas y péguelas aquí, o guárdelo como CSV.'; return; }
      // Excel en español suele guardar el CSV con la codificación antigua de Windows.
      try { t = new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { t = new TextDecoder('windows-1252').decode(b); }
      $('pg').value = t; revisa();
    };
    $('mod').onclick = () => csv('planilla-ejemplo.csv', [['Producto', 'Ubicación', 'Cantidad', 'Mínimo', 'Costo', 'Proveedor'], ['Tornillo 6 x 1, caja', 'Bodega A, estante 1', 40, 10, 2990, 'Mi proveedor'], ['Pintura blanca 1 galón', 'Bodega B', 12, 4, 15990, '']]);
  },
  // Se elige una ubicación, se cuenta lo que hay y se guardan juntas las diferencias.
  toma(lugar) {
    const lugares = [...new Set(D.productos.map((p) => p.lugar))].sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
    const cab = (t, s) => `<div class="cab"><div><h2>${t}</h2><p class="suave">${s}</p></div></div>`;
    if (!lugar) {
      V.innerHTML = cab('Toma de inventario', 'Elija dónde va a contar. Puede avanzar por partes, sin cerrar la bodega.') + (lugares.length ? `<ul class="lista menu">${['*', ...lugares].map((l) => { const n = D.productos.filter((p) => l === '*' || p.lugar === l).length; return `<li><button class="item" data-toma="${e(l)}">${ico(l === '*' ? 'caja' : 'lista')}<span>${e(l === '*' ? 'Toda la bodega' : l)}<small>${n} ${n === 1 ? 'producto' : 'productos'}</small></span>${ico('der')}</button></li>`; }).join('')}</ul>` : '<p class="vacio">Primero agregue productos.</p>');
      V.querySelectorAll('[data-toma]').forEach((b) => { b.onclick = () => ir('toma', b.dataset.toma); });
      return;
    }
    const nombre = lugar === '*' ? 'Toda la bodega' : lugar, ps = D.productos.filter((p) => lugar === '*' || p.lugar === lugar).map((p) => ({ ...p }));
    V.innerHTML = `${volver('data-ir="toma"')}${cab(e(nombre), 'Escriba lo que contó. Lo que deje en blanco no se toca.')}
<form id="ft"><ul class="lista pedido">${ps.map((p) => `<li class="item"><label for="t${p.id}">${e(p.nombre)}<small>${codigo(p.id)}, el sistema dice <span data-dice="${p.id}">${p.cant}</span><span class="dif" data-dif="${p.id}"></span></small></label><input id="t${p.id}" type="number" min="0" max="999999" step="1" inputmode="numeric" data-cuenta="${p.id}"></li>`).join('')}</ul><p class="total" id="rt" role="status"></p><div class="fila"><button class="b">Guardar toma</button></div></form>`;
    const contados = () => [...V.querySelectorAll('[data-cuenta]')].filter((i) => i.value !== '').map((i) => [ps.find((p) => p.id === +i.dataset.cuenta), +i.value]);
    const suma = () => {
      V.querySelectorAll('[data-dif]').forEach((x) => { x.textContent = ''; x.className = 'dif'; });
      const c = contados(), dif = c.filter(([p, n]) => n !== p.cant), plata = dif.reduce((s, [p, n]) => s + (n - p.cant) * (p.costo || 0), 0);
      for (const [p, n] of c) { const x = V.querySelector(`[data-dif="${p.id}"]`), d = n - p.cant; x.textContent = d ? ` · ${d > 0 ? 'sobran' : 'faltan'} ${Math.abs(d)}` : ' · calza'; x.classList.add(d ? d > 0 ? 'mas' : 'menos' : 'ok'); }
      $('rt').innerHTML = `Contados: <b>${c.length} de ${ps.length}</b>. Con diferencia: <b>${dif.length}</b>${plata ? `. Efecto en la bodega: <b>${plata < 0 ? '−' : '+'}${peso(Math.abs(plata))}</b>` : ''}`;
    };
    $('ft').oninput = suma; suma();
    $('ft').onsubmit = async (v) => {
      v.preventDefault(); const c = contados();
      if (!c.length) return avisa('Cuente al menos un producto.');
      const r = await enviar('tomas', 'POST', { lugar: nombre, lista: c.map(([p, cant]) => ({ id: p.id, cant, version: p.version })) }, true);
      if (r) { ir('toma'); return avisa(r.diferencias ? `Toma guardada: ${r.diferencias} con diferencia.` : 'Toma guardada. Todo calza.'); }
      // Otra persona movió algo: se muestran las cantidades nuevas sin borrar lo contado.
      if (!$('ft') || !D) return;
      ps.forEach((p) => { const n = busca(p.id); if (n) { Object.assign(p, n); V.querySelector(`[data-dice="${p.id}"]`).textContent = n.cant; } }); suma();
    };
  },
  async seguridad() {
    V.innerHTML = '<h2>Seguridad</h2><p>Cargando…</p>';
    const s = await api('seguridad').catch((x) => { avisa(x.message); return null; });
    if (vista !== 'seguridad' || !s) return;
    const claras = ['Cada persona entra con su propia cuenta', 'Contraseña más un código que cambia cada 30 segundos', 'Códigos de respaldo si pierde el celular', 'El dueño puede exigirlo a todo el equipo', 'Bloqueo automático si alguien intenta adivinar', 'Historial que nadie puede borrar desde el programa'];
    V.innerHTML = `<div class="cab"><div><h2>Seguridad</h2><p class="suave">${LOCAL ? 'Pruebe cómo se protege la cuenta de su equipo.' : `Su cuenta: ${e(s.usuario)}`}</p></div></div><div class="dos"><div><section class="panel" id="seg"></section>
${LOCAL || s.rol !== 'admin' ? '' : `<section class="panel sep"><h3>Para todo el equipo</h3><label class="check"><input type="checkbox" id="ex" ${s.exigir ? 'checked' : ''}> Exigir 2 pasos a todos los usuarios</label><p class="suave">Quien no la tenga deberá activarla para seguir usando el inventario.</p></section>`}</div>
${LOCAL ? `<section class="panel"><h3>Qué incluye la versión para empresas</h3><ul class="ventajas claras">${claras.map((t) => `<li>${ico('cuenta')}${t}</li>`).join('')}</ul></section>`
    : `<div><section class="panel"><h3>Sesiones abiertas</h3><p>${s.sesiones === 1 ? 'Solo esta.' : `${s.sesiones}, contando esta.`}</p>${s.sesiones > 1 ? '<div class="fila"><button class="b s" id="ot">Cerrar las demás</button></div>' : ''}</section>
<section class="panel sep"><h3>Cambiar mi contraseña</h3><form id="fk"><label for="ka">Contraseña actual</label><input id="ka" type="password" required autocomplete="current-password"><label for="kn">Contraseña nueva, mínimo 10 caracteres</label><input id="kn" type="password" minlength="10" required autocomplete="new-password">${s.dos ? campoCodigo('kc') : ''}<div class="fila"><button class="b">Cambiar</button></div></form></section></div>`}</div>`;
    if (s.dos) conDos(s); else activarDos(s, async () => { await cargar().catch(() => {}); ir('seguridad'); });
    if (LOCAL) return;
    if ($('ex')) $('ex').onchange = async (v) => {
      const valor = v.target.checked;
      if (await enviar('seguridad/exigir', 'POST', { valor })) { ir('seguridad'); avisa(valor ? 'Ahora todos deben usar 2 pasos.' : 'Los 2 pasos quedan opcionales.'); } else if ($('ex')) $('ex').checked = !valor;
    };
    if ($('ot')) $('ot').onclick = async () => { if (await enviar('seguridad/sesiones', 'POST', {})) { ir('seguridad'); avisa('Se cerraron las demás sesiones.'); } };
    $('fk').onsubmit = async (v) => {
      v.preventDefault();
      if (await enviar('seguridad/contrasena', 'POST', { actual: $('ka').value, nueva: $('kn').value, codigo: $('kc')?.value })) { ir('seguridad'); avisa('Contraseña cambiada. Se cerraron las demás sesiones.'); }
    };
  },
  etiquetas() {
    V.innerHTML = `<div class="cab np"><div><h2>Etiquetas QR</h2><p class="suave">Imprima, recorte y pegue cada código en su estante.</p></div><button class="b" data-imprime="1">${ico('impresora')}Imprimir</button></div><div class="et">${D.productos.map((p) => `<div>${codigoQr(p)}<span>${codigo(p.id)}</span>${e(p.nombre)}</div>`).join('')}</div>`;
  },
};

const campoCodigo = (id) => `<label for="${id}">Código de 6 dígitos</label><input id="${id}" class="codigo" inputmode="numeric" autocomplete="one-time-code" maxlength="12" required>`;
const dibujaQr = (t) => { const q = qrcode(0, 'M'); q.addData(t); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); };
// Los errores quedan dentro del formulario: más claros que un aviso que desaparece.
async function pideSeguro(que, c, boton) {
  boton.disabled = true; $('es').textContent = '';
  try { return await api('seguridad/' + que, 'POST', c); } catch (x) { if ($('es')) $('es').textContent = x.message; return null; } finally { boton.disabled = false; }
}
function activarDos(s, listo) {
  const caja = $('seg'), titulo = `<div class="titulo-seg"><span class="escudo">${ico('candado')}</span><div><h3>Verificación en 2 pasos</h3><span class="tag ${LOCAL ? 'justo' : 'falta'}">${LOCAL ? 'Prueba' : 'Desactivada'}</span></div></div>`;
  caja.innerHTML = `${titulo}<p class="suave">Además de la contraseña, se pide un código que solo aparece en su celular. Sirve Google Authenticator, Microsoft Authenticator u otra aplicación parecida.</p>
<form id="s1">${LOCAL ? '' : '<label for="sc">Confirme su contraseña</label><input id="sc" type="password" required autocomplete="current-password">'}<p class="mal" id="es" role="alert"></p><div class="fila"><button class="b">${LOCAL ? 'Probarla ahora' : 'Activar'}</button></div></form>`;
  $('s1').onsubmit = async (v) => {
    v.preventDefault();
    const r = await pideSeguro('iniciar', { contrasena: $('sc')?.value }, v.submitter);
    if (!r || !caja.isConnected) return;
    caja.innerHTML = `${titulo}<ol class="pasos"><li>Abra la aplicación de códigos en su celular y toque «agregar».</li><li>Escanee este código:<div class="qr2">${dibujaQr(r.uri)}</div><details><summary>No puedo escanearlo</summary><p class="suave">Escriba esta clave en la aplicación:</p><code>${e(r.secreto.match(/.{1,4}/g).join(' '))}</code></details></li><li>Escriba abajo el código que aparece.</li></ol>
<form id="s2">${campoCodigo('sk')}<p class="mal" id="es" role="alert"></p><div class="fila"><button class="b">Comprobar</button></div></form>`;
    $('sk').focus({ preventScroll: true });
    $('s2').onsubmit = async (w) => {
      w.preventDefault();
      const x = await pideSeguro('activar', { codigo: $('sk').value }, w.submitter);
      if (x && caja.isConnected) muestraRespaldos(x.codigos, listo);
    };
  };
}
function muestraRespaldos(codigos, listo) {
  $('seg').innerHTML = `<div class="titulo-seg"><span class="escudo ok">${ico('cuenta')}</span><div><h3>${LOCAL ? 'Código correcto' : 'Guarde estos códigos'}</h3><span class="tag">${LOCAL ? 'Así entraría su equipo' : 'Verificación activa'}</span></div></div><p>Si pierde el celular, entre con uno de estos códigos. <strong>Cada uno sirve una sola vez y no se vuelven a mostrar.</strong></p><ul class="respaldos">${codigos.map((c) => `<li><code>${e(c)}</code></li>`).join('')}</ul>${LOCAL ? '<p class="suave">Son códigos de muestra. En la demostración no hay cuentas, así que no se le pedirán al entrar.</p>' : ''}
<div class="fila"><button class="b s" id="rc">${ico('copiar')}Copiar</button><button class="b" id="rl">${LOCAL ? 'Terminar' : 'Ya los guardé'}</button></div>`;
  $('rc').onclick = async () => { try { await navigator.clipboard.writeText(codigos.join('\n')); avisa('Códigos copiados. Guárdelos en un lugar seguro.'); } catch { avisa('No se pudo copiar. Anótelos en papel.'); } };
  $('rl').onclick = () => listo();
}
function conDos(s) {
  const pocos = s.respaldos < 3;
  $('seg').innerHTML = `<div class="titulo-seg"><span class="escudo ok">${ico('candado')}</span><div><h3>Verificación en 2 pasos</h3><span class="tag">Activa</span></div></div><p class="${pocos ? 'mal' : 'suave'}">Códigos de respaldo disponibles: ${s.respaldos}.${pocos ? ' Pida códigos nuevos.' : ''}</p>
<form id="s3"><label for="sc">Contraseña</label><input id="sc" type="password" required autocomplete="current-password">${campoCodigo('sk')}<p class="mal" id="es" role="alert"></p><div class="fila"><button class="b s" value="respaldos">Códigos de respaldo nuevos</button>${s.exigir ? '' : '<button class="b r" value="quitar">Desactivar</button>'}</div></form>`;
  $('s3').onsubmit = async (v) => {
    v.preventDefault(); const que = v.submitter.value;
    if (que === 'quitar' && !confirm('¿Desactivar la verificación en 2 pasos? Su cuenta quedará protegida solo por la contraseña.')) return;
    const r = await pideSeguro(que, { contrasena: $('sc').value, codigo: $('sk').value }, v.submitter);
    if (!r || !$('seg')) return;
    if (r.codigos) return muestraRespaldos(r.codigos, () => ir('seguridad'));
    await cargar().catch(() => {}); ir('seguridad'); avisa('Verificación desactivada.');
  };
}

async function abreCamara() {
  const vi = $('cam');
  try {
    const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    if (!vi.isConnected) return s.getTracks().forEach((x) => x.stop());
    camara = s; vi.srcObject = s; await vi.play();
  } catch {
    if (vi.isConnected) { vi.hidden = true; $('ayuda').textContent = 'No se pudo abrir la cámara aquí. Escanee con la cámara normal del celular o escriba el código.'; }
    return;
  }
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); let visto = '';
  (function lee() {
    if (!vi.isConnected || !camara) return;
    if (vi.videoWidth) {
      const r = Math.min(1, 640 / vi.videoWidth); c.width = vi.videoWidth * r; c.height = vi.videoHeight * r; x.drawImage(vi, 0, 0, c.width, c.height);
      const q = jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
      if (q && q.data !== visto) {
        visto = q.data; const m = q.data.match(/(?:#p=|^)P(\d+)$/);
        if (m && busca(+m[1])) return ir('ficha', +m[1]);
        avisa('Ese QR no es de este inventario.');
      }
    }
    setTimeout(lee, 150);
  })();
}
// El apóstrofo evita que Excel ejecute una fórmula escrita por otra persona.
function csv(nombre, filas) {
  const c = (s) => '"' + (typeof s !== 'number' && /^[=+\-@\t\r]/.test(s) ? "'" + s : String(s)).replace(/"/g, '""') + '"';
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + filas.map((r) => r.map(c).join(';')).join('\r\n')], { type: 'text/csv' }));
  a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

document.addEventListener('click', async (v) => {
  const b = v.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (b.id === 'salir' && LOCAL) { if (confirm('¿Borrar sus cambios y volver a los datos de ejemplo?')) { LOCAL.reinicia(); consulta = ''; filtro = 'todos'; await cargar(); ir('productos'); } }
  else if (b.id === 'salir') { await api('salir', 'POST', {}).catch(() => {}); if (D) fuera(); }
  else if (d.ir) ir(d.ir);
  else if (d.ficha) ir('ficha', +d.ficha);
  else if (d.reportar) ir('reportar', +d.reportar);
  else if (d.editar) ir('editar', +d.editar);
  else if (d.contar) ir('contar', +d.contar);
  else if (d.filtra) { filtro = d.filtra; ir('productos'); }
  else if (d.filtro) { filtro = d.filtro; pintaLista(); $('filtros').querySelector('[aria-pressed=true]').focus(); }
  else if (d.completa) { $('q').value = consulta = d.completa; pintaLista(); $('q').focus(); }
  else if (d.imprime) print();
  else if (d.csv) csv('inventario.csv', [['Código', 'Producto', 'Ubicación', 'Cantidad', 'Mínimo', 'Estado', 'Costo por unidad', 'Valor', 'Salidas 30 días', 'Días que alcanza', 'Proveedor'], ...D.productos.map((p) => [codigo(p.id), p.nombre, p.lugar, p.cant, p.min, p.cant < p.min ? 'Reponer' : 'Bien', p.costo ?? '', p.costo ? p.cant * p.costo : '', p.usa, dias(p) ?? '', p.proveedor ?? ''])]);
  else if (d.resuelve) enviar(`defectos/${d.resuelve}/resolver`, 'POST', { resuelto: d.a === '1' });
  else if (d.quitados) { if (confirm(`¿Quitar los 2 pasos a ${d.u}? Úselo solo si perdió su celular. Se cerrarán sus sesiones.`) && await enviar(`usuarios/${d.quitados}`, 'PUT', { quitarDos: true })) { ir('usuarios'); avisa('Listo. Ahora entra solo con su contraseña.'); } }
  else if (d.activa) { if (await enviar(`usuarios/${d.activa}`, 'PUT', { activo: d.a === '1' })) ir('usuarios'); }
  else if (d.retirar && confirm('¿Retirar este producto? Su historial se conserva.')) {
    if (await enviar(`productos/${d.retirar}/retirar`, 'POST', {})) { if (vista === 'ficha') ir('productos'); avisa('Producto retirado.'); }
  }
});
addEventListener('hashchange', () => { if (D) desdeEnlace(); });
addEventListener('pagehide', apaga);
empezar().catch(() => pantallaEntrar());
