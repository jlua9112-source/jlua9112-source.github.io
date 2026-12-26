// Todo texto que viene de las tiendas pasa por esc(): nunca se inserta como código.
const $ = id => document.getElementById(id);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const pesos = n => '$' + Math.round(n).toLocaleString('es-CL'), numero = n => Number(n).toLocaleString('es-CL');
const reloj = ms => new Date(ms).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hour12: false });
const fecha = ms => new Date(ms).toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit' });
const cuando = ms => new Date(ms).toDateString() === new Date().toDateString() ? reloj(ms) : `${fecha(ms)} ${reloj(ms)}`;
const icono = n => `<svg class="icon" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const segura = u => /^https:\/\//.test(u ?? '') ? esc(u) : '';
const foto = p => `<span class="foto">${segura(p.imagen) ? `<img src="${segura(p.imagen)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : icono('sinfoto')}</span>`;
const pedir = globalThis.pedirWeb ?? (async r => { const x = await fetch(r); if (!x.ok) throw new Error((await x.json().catch(() => ({}))).error ?? x.status); return x.json(); });   // en la web los datos llegan por otro camino
const poner = (el, html) => { if (el.dataset.html !== html) { el.dataset.html = html; el.innerHTML = html; } };   // solo redibuja si cambió
document.addEventListener('error', e => { if (e.target.matches?.('.foto img')) e.target.outerHTML = icono('sinfoto'); }, true);

const SELLOS = { original: 'bueno', generico: 'malo', riesgo: 'malo', pendiente: 'neutro' };
const sello = s => `<span class="sello ${SELLOS[s.tipo] ?? 'neutro'}" title="${esc(s.detalle)}">${esc(s.texto)}</span>`;
const signo = n => (n < 0 ? '−' : '+') + pesos(Math.abs(n));
// Precio ancla contra precio real, lado a lado.
const desglose = a => `<dl class="desglose">${[
  [a.antes_via === 'tienda' ? 'Tachado por la tienda' : 'Precio anterior', a.antes > a.precio ? `<s>${pesos(a.antes)}</s>` : 'No anuncia', a.anunciado ? `anuncia -${a.anunciado} %` : ''],
  ['Precio real', a.referencia ? pesos(a.referencia) : 'Sin datos', a.porque === 'habitual' ? `habitual, ${a.dias_habitual} días` : a.porque ? `hoy en ${esc(a.porque)}` : 'falta historial'],
  ['Precio hoy', pesos(a.precio), ''], ['Descuento real', a.real === null ? '¿?' : `${a.real} %`, a.referencia && a.precio > a.referencia ? 'más caro que lo real' : '', a.real >= 75 ? 'bajo' : a.real !== null && a.real < 10 ? 'sube' : ''],
  ['Venta rápida est.', a.venta === null ? '–' : pesos(a.venta), a.venta === null ? '' : `${Math.round(a.parte * 100)} % del real`], ['Ganancia neta est.', a.neta === null ? '–' : signo(a.neta), a.neta === null ? '' : 'tras 15 % de colchón', a.neta === null ? '' : a.neta < 0 ? 'sube' : 'bajo'],
].map(([t, v, n, c]) => `<div><dt>${t}</dt><dd class="${c ?? ''}">${v}</dd>${n ? `<span>${n}</span>` : ''}</div>`).join('')}</dl>`;

const filtro = { q: '', categoria: '', tienda: '', sello: '', orden: 'baja', pagina: 1 };
let seccion = 'inicio', tipo = '', ultimaVista = 0, turno = 0;

async function verProductos() {
  const mio = ++turno, r = await pedir('/api/productos?' + new URLSearchParams(filtro));
  if (mio !== turno) return;   // llegó tarde: ya hay otra búsqueda
  const paginas = Math.max(1, Math.ceil(r.total / r.porPagina));
  $('cuenta').textContent = r.texto ?? (r.total ? `${numero(r.total)} productos vistos en las últimas 24 horas` : '');
  poner($('productos'), r.lista.map(p => `<button class="producto" data-id="${esc(p.id)}">${foto(p)}${p.real >= 5 ? `<span class="baja">-${p.real}% real</span>` : ''}
    <span class="datos"><span class="tienda">${esc(p.tienda)}<br>${esc(p.fuente)}, ${cuando(p.vista)}</span><span class="titulo">${esc(p.titulo)}</span>${sello(p.sello)}<span class="precio">${pesos(p.precio)}</span>
    <span class="antes">${p.anunciado ? `Anuncia -${p.anunciado} %: <s>${pesos(p.antes)}</s><br>` : ''}${p.referencia ? `Precio real ${pesos(p.referencia)}<br>Descuento real <b class="${p.real >= 75 ? 'bajo' : p.real < 10 ? 'sube' : ''}">${p.real} %</b><br>Ganancia est. ${signo(p.neta)}` : 'Sin historial todavía'}</span></span></button>`).join('')
    || '<p class="vacio">No hay productos con esos filtros. Pruebe con otra palabra o quite un filtro.</p>');
  $('pagina').textContent = `${filtro.pagina} de ${paginas}`; $('antes').disabled = filtro.pagina <= 1; $('despues').disabled = filtro.pagina >= paginas;
}

function grafico(v) {
  if (!v.length) return '<p class="vacio">Todavía no hay vueltas.</p>';
  const A = 640, H = 190, izq = 44, base = 160, max = Math.max(...v.map(x => x.leidos), 1), tope = Math.ceil(max / 500) * 500, paso = (A - izq) / v.length, ancho = Math.max(1, Math.min(24, paso - 2));
  const y = n => base - n / tope * 145;
  return `<svg viewBox="0 0 ${A} ${H}" role="img" aria-label="Precios leídos en ${v.length} vueltas; la última leyó ${numero(v.at(-1).leidos)}">
    ${[0, tope / 2, tope].map(n => `<line x1="${izq}" x2="${A}" y1="${y(n)}" y2="${y(n)}"/><text x="${izq - 6}" y="${y(n) + 4}" text-anchor="end">${numero(n)}</text>`).join('')}
    ${v.map((x, i) => `<g><title>${cuando(x.hora)}: ${numero(x.leidos)} precios</title><rect x="${izq + i * paso}" y="10" width="${paso}" height="150" fill="transparent"/><rect class="barra" x="${izq + i * paso + (paso - ancho) / 2}" y="${y(x.leidos)}" width="${ancho}" height="${base - y(x.leidos)}" rx="${Math.min(2, ancho / 2)}"/></g>`).join('')}
    <text x="${izq}" y="${H - 8}">${cuando(v[0].hora)}</text>${v.length > 1 ? `<text x="${A}" y="${H - 8}" text-anchor="end">${cuando(v.at(-1).hora)}</text>` : ''}</svg>`;
}
const vacio = t => `<li class="vacio">${t}</li>`;
function tarea(r) {
  const [fuente, ...resto] = r.tarea.split(':'), que = resto.join(':');
  const nombre = fuente === 'bloqueo' ? `${que} no dejó leer` : fuente === 'knasta' ? `Buscó “${que}” en Knasta` : `Buscó “${que}” en ${fuente}`;
  return `<li><time>${cuando(r.hora)}</time><span class="cuerpo">${esc(nombre)}${r.error && fuente !== 'bloqueo' ? `<span class="chico">${esc(r.error)}</span>` : ''}</span><span class="derecha">${r.error ? 'sin lectura' : `${r.leidos} precios`}</span></li>`;
}

const MOTIVO = { 403: 'su página rechaza programas (403)', 429: 'su página limita los pedidos (429)', temporal: 'su página rechazó al bot hace poco; se reintenta en 6 horas' };
const GRUPOS = [['directa', 'Lectura directa'], ['otra', 'Con precios por otra vía'], ['sin', 'Sin precios por ahora'], ['sinvia', 'Sin vía estable']];
function verVias(vias) {
  const fuente = f => `<li><span>${f.via === 'directa' ? 'Su propia página' : esc(f.via)}${f.tiendas?.length ? ` <small>(${esc(f.tiendas.slice(0, 4).join(', '))})</small>` : ''}</span><span>${numero(f.n)} ${f.n === 1 ? 'producto' : 'productos'}</span><span>${cuando(f.hora)}, ${f.quien}</span></li>`;
  return GRUPOS.map(([k, titulo]) => { const l = vias.filter(v => v.estado === k); return !l.length ? '' : `<div class="card mt-3"><div class="card-header"><h2 class="card-title">${titulo} <span class="text-secondary">${l.length}</span></h2></div><ul class="vias">${l.map(v => `<li><div class="via-nombre"><b>${esc(v.n)}</b>${v.bloqueo ? `<span class="sello malo">BLOQUEO DIRECTO</span><small>${esc(MOTIVO[v.bloqueo] ?? v.bloqueo)}</small>` : ''}${v.nubeBloqueada ? '<small>La nube no puede leerla; la lee el computador</small>' : ''}</div>${v.fuentes.length ? `<ul class="fuentes">${v.fuentes.map(fuente).join('')}</ul>` : `<p class="fuentes text-secondary">${k === 'sinvia' ? 'Ninguna fuente pública entrega sus precios de forma confiable.' : 'Ninguna fuente la mostró en 24 horas.'}</p>`}</li>`).join('')}</ul></div>`; }).join('');
}

async function verEstado() {
  const e = await pedir('/api/estado');
  $('corte').hidden = true;
  $('situacion').className = 'situacion ' + e.situacion;
  const faltan = e.proxima ? Math.ceil((e.proxima - e.ahora) / 60e3) : 0;
  const texto = e.situacion === 'buscando' ? 'Buscando ahora' : e.situacion === 'detenido' ? `Detenido desde ${cuando(e.ultima)}` : faltan > 0 ? `Próxima vuelta en ${faltan} min` : 'Por empezar';
  if ($('situacion-texto').textContent !== texto) $('situacion-texto').textContent = texto;

  const total = e.categorias.reduce((s, c) => s + c.n, 0);
  poner($('categorias'), [{ categoria: '', n: total }, ...e.categorias].map(c => `<button type="button" data-categoria="${esc(c.categoria)}" aria-pressed="${filtro.categoria === c.categoria}">${esc(c.categoria || 'Todo')} <span>${numero(c.n)}</span></button>`).join(''));
  if (document.activeElement !== $('tienda')) { poner($('tienda'), '<option value="">Todas las tiendas</option>' + e.tiendas.map(t => `<option value="${esc(t.tienda)}">${esc(t.tienda)} (${t.n})</option>`).join('')); $('tienda').value = filtro.tienda; }

  verSalud(e.salud, e.numeros.avisos);
  const n = e.numeros;
  poner($('numeros'), [[n.productos, 'productos vigilados'], [n.leidos, 'precios leídos en 24 horas'], [n.cambios, 'cambios de precio en 24 horas'], [n.avisos, 'avisos de compra enviados']].map(([a, b]) => `<div><b>${numero(a)}</b><span>${b}</span></div>`).join(''));
  poner($('ronda'), e.ronda.map(tarea).join('') || vacio('Todavía no hay búsquedas.'));
  poner($('grafico'), grafico(e.vueltas));
  poner($('cambios'), e.cambios.map(c => { const d = Math.round((c.precio / c.antes - 1) * 100); return `<li><time>${cuando(c.desde)}</time><span class="cuerpo"><button data-id="${esc(c.id)}">${esc(c.titulo)}</button><span class="chico">${esc(c.tienda)}</span></span><span class="derecha">${pesos(c.precio)}<span class="chico ${d > 0 ? 'sube' : 'bajo'}">${d > 0 ? 'subió' : 'bajó'} ${Math.abs(d)} %</span></span></li>`; }).join('') || vacio('Ningún precio cambió en 3 días.'));
  poner($('revisadas'), e.revisadas.map(a => `<li><span class="cuerpo"><button data-id="${esc(a.id)}">${esc(a.titulo)}</button><span class="chico">${esc(a.tienda)}. ${a.enviada ? 'Avisada.' : 'No avisó: ' + esc(a.motivo)}</span></span><span class="derecha">${pesos(a.precio)}<span class="chico">${a.descuento} % real</span></span></li>`).join('') || vacio('Nada revisado todavía.'));
  poner($('lista-tiendas'), (e.tiendasTodas ?? e.tiendas).map(t => `<li><span class="cuerpo">${esc(t.tienda)}<span class="chico">Última lectura ${cuando(t.vista)}</span></span><span class="derecha">${numero(t.n)} productos</span></li>`).join('') || vacio('Sin lecturas en 24 horas.'));
  $('copia').hidden = !e.copia;
  poner($('vias'), verVias(e.salud.vias));

  if (e.ultima !== ultimaVista) { ultimaVista = e.ultima; if (seccion === 'ofertas') await verProductos(); if (seccion === 'inicio') await verAuditoria(); if (seccion === 'super') await verSuper(); }
}

const CORREO = { enviado: 'Enviado', reintentando: 'Reintentando', silenciado: 'Silenciado por filtro' };
function verSalud(s, avisosPc) {
  const dato = (t, v, n, clase = '') => `<div class="${clase}"><span>${t}</span><b>${v}</b><small>${n}</small></div>`;
  const cuantas = e => s.vias.filter(v => v.estado === e).length;
  const equipo = (t, x) => dato(t, x ? cuando(x.hora) : 'Sin datos', x ? (x.viva ? 'funcionando' : 'sin señal reciente') : 'esperando su primera señal', x?.viva ? 'vivo' : 'quieto');
  poner($('salud'), equipo('Nube', s.nube) + equipo('Computador', s.pc)
    + dato('Tiendas y marcas', `${cuantas('directa') + cuantas('otra')} con precios`, `${cuantas('directa')} directas, ${cuantas('otra')} por otra vía<br><a href="#tiendas">${cuantas('sin') + cuantas('sinvia')} sin precios</a>`)
    + dato('Productos analizados hoy', numero(s.pc.hoy + (s.nube?.hoy ?? 0)), s.nube ? `${numero(s.pc.hoy)} computador, ${numero(s.nube.hoy)} nube` : 'solo computador')
    + dato('Correo a Gmail', s.correo ? CORREO[s.correo.estado] : 'Sin datos', !s.correo ? 'lo informa la nube' : s.correo.dudoso ? 'dato antiguo' : s.correo.estado === 'enviado' ? `último a las ${cuando(s.correo.hora)}` : s.correo.estado === 'silenciado' ? 'nada pasó los filtros en 24 h' : 'se repite en la próxima vuelta', s.correo?.estado === 'reintentando' ? 'quieto' : ''));
  poner($('regla'), !s.vigilando ? 'Ahora el bot está detenido: que no haya alertas todavía no significa nada.'
    : s.correo?.estado === 'enviado' || avisosPc ? '[FRANCOTIRADOR] sale desde 75 % real; [OPORTUNIDAD], desde 60 % real con más ganancia.'
    : 'Si hoy no hay alertas de [FRANCOTIRADOR], no es que el bot duerma: significa que nada llegó a 75 % real. Las de 60 % salen como [OPORTUNIDAD].');
}
const TIPOS = { '': 'Todas', inflado: 'Descuento inflado', generico: 'Marca o modelo', vendedor: 'Vendedor sin verificar', ganancia: 'Poca ganancia' };
async function verAuditoria() {
  const pedido = tipo, d = await pedir('/api/auditoria?' + new URLSearchParams({ tipo }));
  if (pedido !== tipo) return;
  $('prueba-numero').textContent = d.revisadas ? `${numero(d.sinBaja)} de ${numero(d.revisadas)}` : 'Juntando datos';
  $('prueba-texto').textContent = d.revisadas ? 'productos anunciados hoy con 40 % o más de rebaja, y con historial para comparar, tenían 0 % real.' : 'El bot está leyendo los precios anteriores.';
  poner($('tipos'), Object.entries(TIPOS).map(([t, n]) => `<button type="button" data-tipo="${t}" aria-pressed="${t === tipo}">${n} <span>${numero(t ? d.cuentas[t] : d.revisadas)}</span></button>`).join(''));
  const fila = (a, nube) => `<li>${nube ? '' : foto(a)}<div class="cuerpo"><span class="chico">${esc(a.tienda)}. Fuente: ${esc(a.fuente)}, leído ${cuando(a.vista)}${nube ? ' por la nube' : ''}</span>
    ${nube ? (segura(a.url) ? `<a href="${segura(a.url)}" target="_blank" rel="noopener noreferrer">${esc(a.titulo)}</a>` : esc(a.titulo)) : `<button data-id="${esc(a.id)}">${esc(a.titulo)}</button>`}
    ${a.oportunidad ? '<span class="sello bueno">[OPORTUNIDAD]</span>' : `<strong class="motivo">Descartado: ${esc(a.motivos.map(m => m.texto).slice(0, 3).join('; '))}</strong>`}${sello(a.sello)}${desglose(a)}</div></li>`;
  poner($('oportunidades'), d.oportunidades.map(a => fila(a)).join('') || vacio('Ninguna por ahora.'));
  poner($('descartes'), [...d.lista.map(a => [a, false]), ...d.nube.map(a => [a, true])].sort(([a], [b]) => (b.anunciado - b.real) - (a.anunciado - a.real)).map(x => fila(...x)).join('') || vacio('Ningún caso con ese motivo por ahora.'));
}
const cantidadDe = a => a.unidad === 'envase' ? 'un envase' : `${a.cantidad.toLocaleString('es-CL', { maximumFractionDigits: 3 })} ${a.unidad}${a.cantidad === 1 ? '' : a.unidad === 'unidad' ? 'es' : 's'}`;
const NO_PASO = { inflado: 'Rebaja anunciada mayor que la real', normal: 'Oferta normal o precio de siempre', referencia: 'Sin 30 días de historial todavía', marca: 'Marca propia o sin identificar', ganancia: 'Deja poca ganancia', tipo: 'Perecible o de baja rotación', vendedor: 'Lo vende un tercero' };
function filaSuper(a) {
  const por = `por ${a.unidad}`, dato = (t, v, n = '', c = '') => `<div><dt>${t}</dt><dd class="${c}">${v}</dd>${n ? `<span>${n}</span>` : ''}</div>`;
  return `<li>${foto(a)}<div class="cuerpo"><span class="chico">${esc(a.tipo)} en ${esc(a.tienda)}. Fuente: ${esc(a.fuente)}, leído ${cuando(a.vista)}</span>${segura(a.url) ? `<a href="${segura(a.url)}" target="_blank" rel="noopener noreferrer">${esc(a.titulo)}</a>` : esc(a.titulo)}
    ${a.francotirador ? '<span class="sello bueno">[FRANCOTIRADOR]</span>' : `<strong class="motivo">Descartado: ${esc(a.motivos.map(m => m.texto).slice(0, 3).join('; '))}</strong>`}
    <dl class="desglose">${dato('Precio hoy', pesos(a.precio), cantidadDe(a))}${dato(`Hoy ${por}`, pesos(a.porUnidad))}${dato(`Real ${por}`, a.referencia ? pesos(a.referencia) : 'Sin datos', a.contra ? esc(a.contra) + (a.dias ? `, ${a.dias} días` : '') : '')}${dato('Descuento real', a.real === null ? '¿?' : `${a.real} %`, a.anunciado ? `anuncia -${a.anunciado} %` : '', a.real >= 75 ? 'bajo' : a.real !== null && a.real < 10 ? 'sube' : '')}${dato('Ganancia neta est.', a.neta === null ? '–' : signo(a.neta), '', a.neta === null ? '' : a.neta < 0 ? 'sube' : 'bajo')}</dl></div></li>`;
}
async function verSuper() {
  const d = await pedir('/api/super'), orden = o => Object.entries(o).sort((a, b) => b[1] - a[1]);
  poner($('super-numeros'), [[d.total, 'productos auditados en 24 horas'], [d.conHistorial, 'con historial para comparar'], [d.totalFalsas, 'rebajas falsas o infladas'], [d.francotirador.length, 'pasaron todos los filtros']].map(([a, b]) => `<div><b>${numero(a)}</b><span>${b}</span></div>`).join(''));
  $('super-nube').textContent = d.nota ?? (d.nube ? `Esto lo leyó el computador. La nube, a las ${cuando(d.horaNube)}: ${numero(d.nube.total)} auditados, ${numero(d.nube.falsas)} rebajas falsas, ${numero(d.nube.pasaron)} pasaron.` : 'Esto lo leyó el computador.');
  poner($('super-pasaron'), d.francotirador.map(filaSuper).join('') || vacio('Nada pasó en 24 horas. Es lo normal: los errores de 75 % en despensa son muy escasos.'));
  const filas = l => l.map(([n, c]) => `<li><span class="cuerpo">${esc(n)}</span><span class="derecha">${numero(c)}</span></li>`).join('');
  poner($('super-tipos'), filas(orden(d.tipos).map(([n, c]) => [n === 'Otros' ? 'Otros: perecibles y baja rotación' : n, c])) || vacio('Todavía no hay lecturas.'));
  poner($('super-motivos'), filas(orden(d.motivos).map(([k, c]) => [NO_PASO[k] ?? k, c])) || vacio('Todavía no hay lecturas.'));
  poner($('super-falsas'), d.falsas.map(filaSuper).join('') || vacio('Ninguna rebaja falsa por ahora.'));
}
async function verAvisos() {
  const a = await pedir('/api/avisos');
  poner($('mensajes'), (a.error ? vacio('No pude leer los mensajes: ' + esc(a.error)) : '') + (a.lista.map(m => `<li><time>${cuando(m.hora)}</time><span class="cuerpo">${m.url ? `<a href="${esc(m.url)}" target="_blank" rel="noopener noreferrer">${esc(m.titulo)}</a>` : esc(m.titulo)}<span class="chico">${m.prueba ? 'Prueba. ' : ''}${esc(m.texto)}</span></span></li>`).join('') || (a.error ? '' : vacio(a.vacio ?? 'Ningún mensaje en las últimas 12 horas.'))));
}

function historial(p) {
  const t = p.tramos, precios = [...t.map(x => x.precio), ...(p.habitual ? [p.habitual] : [])], min = Math.min(...precios), max = Math.max(...precios), ini = t[0].desde, fin = Math.max(t.at(-1).hasta, ini + 1);
  const x = ms => 8 + (ms - ini) / (fin - ini) * 484, y = n => max === min ? 55 : 95 - (n - min) / (max - min) * 75;
  const d = t.map((s, i) => `${i ? 'L' : 'M'}${x(s.desde)} ${y(s.precio)}L${x(t[i + 1]?.desde ?? s.hasta)} ${y(s.precio)}`).join('');
  return `<svg viewBox="0 0 500 125" role="img" aria-label="Historial del precio desde el ${fecha(ini)}">${p.habitual ? `<line x1="8" x2="492" y1="${y(p.habitual)}" y2="${y(p.habitual)}" stroke-dasharray="4 4"/><text x="492" y="${y(p.habitual) - 5}" text-anchor="end">Habitual ${pesos(p.habitual)}</text>` : ''}<path d="${d}"/><text x="8" y="118">${cuando(ini)}</text><text x="492" y="118" text-anchor="end">${cuando(fin)}</text></svg>`;
}
async function abrirFicha(id) {
  const p = await pedir('/api/producto?id=' + encodeURIComponent(id)), r = p?.revision;
  if (!p) return;
  const ml = 'https://listado.mercadolibre.cl/' + encodeURIComponent(p.titulo.replace(/[^\p{L}\p{N} ]/gu, ' ').trim().replace(/\s+/g, '-'));
  $('ficha').innerHTML = `<div class="ficha">${foto(p)}<div><span class="text-secondary">${esc(p.tienda)}${p.marca ? ` · ${esc(p.marca)}` : ''}</span><h2 id="ficha-titulo">${esc(p.titulo)}</h2>
    <span class="precio">${pesos(p.precio)}</span>${p.real >= 5 ? `<span class="baja">-${p.real}% real</span>` : ''}
    <div class="antes">Fuente: ${esc(p.fuente)}, leído ${cuando(p.vista)}.</div>${sello(p.sello)}<p class="antes">${esc(p.sello.detalle)}</p>
    ${desglose(p)}<ul class="pasos">${[['marca', 'Marca reconocida'], ['modelo', 'Modelo identificado'], ['vendedor', 'Vendedor confiable'], ['descuento', '75 % o más real'], ['ganancia', 'Ganancia suficiente']].map(([k, t]) => `<li class="${p.filtros[k] ? 'bajo' : 'sube'}">${p.filtros[k] ? '✓' : '✗'} ${t}</li>`).join('')}</ul>
    <p>${p.oportunidad ? '<b>Cumple [OPORTUNIDAD]:</b> 60 % real o más y $20.000 o más de ganancia estimada. No llega al 75 % de [FRANCOTIRADOR].' : p.motivos.length ? `<b>Descartado:</b> ${esc(p.motivos.map(m => m.texto).join('; '))}.` : '<b>Pasa los cinco filtros.</b> Falta que el bot confirme precio y stock en la tienda.'}</p>
    <div class="acciones">${segura(p.url) ? `<a class="btn btn-primary" href="${segura(p.url)}" target="_blank" rel="noopener noreferrer">${icono('ir')}&nbsp;Ver en la tienda</a>` : ''}<a class="btn" href="${esc(ml)}" target="_blank" rel="noopener noreferrer">Comparar en Mercado Libre</a><button class="btn" data-cerrar>Cerrar</button></div>
    <div id="historial">${historial(p)}</div>
    ${r ? `<div class="revision"><b>${r.enviada ? 'El bot avisó esta oferta' : 'El bot la revisó y no avisó'}</b> (${cuando(r.hora)}, a ${pesos(r.precio)})<br>${r.enviada ? '' : `Motivo: ${esc(r.motivo)}<br>`}${r.neta != null ? `Si la vendiera rápido a ${pesos(r.venta)}, le quedarían cerca de ${pesos(r.neta)}.` : ''}</div>` : ''}</div></div>`;
  $('ficha').showModal();
}

const SECCIONES = ['inicio', 'ofertas', 'super', 'vivo', 'avisos', 'tiendas'];
function ir() {
  const s = location.hash.slice(1); seccion = SECCIONES.includes(s) ? s : 'inicio';
  for (const x of SECCIONES) $('s-' + x).hidden = x !== seccion;
  document.querySelectorAll('.secciones a').forEach(a => a.hash === '#' + seccion ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  scrollTo(0, 0);
  if (seccion === 'inicio') intentar(verAuditoria); if (seccion === 'ofertas') intentar(verProductos); if (seccion === 'avisos') intentar(verAvisos); if (seccion === 'super') intentar(verSuper);
}
const intentar = f => f().catch(e => { console.warn(e.message); if (e instanceof TypeError) { $('corte').hidden = false; $('situacion').className = 'situacion detenido'; $('situacion-texto').textContent = 'Sin conexión'; } });
const filtrar = cambio => { Object.assign(filtro, { pagina: 1 }, cambio); if (seccion !== 'ofertas') location.hash = 'ofertas'; else intentar(verProductos); };

let espera;
$('q').addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(() => filtrar({ q: $('q').value }), 250); });
$('formulario').addEventListener('submit', e => { e.preventDefault(); clearTimeout(espera); filtrar({ q: $('q').value }); $('q').blur(); });
$('tienda').addEventListener('change', e => filtrar({ tienda: e.target.value }));
$('sello').addEventListener('change', e => filtrar({ sello: e.target.value }));
$('tipos').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { tipo = b.dataset.tipo; intentar(verAuditoria); } });
$('orden').addEventListener('change', e => filtrar({ orden: e.target.value }));
$('categorias').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; document.querySelectorAll('#categorias button').forEach(x => x.setAttribute('aria-pressed', x === b)); filtrar({ categoria: b.dataset.categoria }); });
$('antes').addEventListener('click', () => { filtrar({ pagina: filtro.pagina - 1 }); scrollTo(0, 0); });
$('despues').addEventListener('click', () => { filtrar({ pagina: filtro.pagina + 1 }); scrollTo(0, 0); });
document.addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) intentar(() => abrirFicha(b.dataset.id)); else if (e.target.closest('[data-cerrar]') || e.target === $('ficha')) $('ficha').close(); });
addEventListener('hashchange', ir);
addEventListener('datos-nuevos', () => { ultimaVista = 0; intentar(verEstado); if (seccion === 'avisos') intentar(verAvisos); });
ir(); intentar(verEstado);
setInterval(() => { if (!document.hidden) intentar(verEstado); }, 3000);
setInterval(() => { if (!document.hidden && seccion === 'avisos') intentar(verAvisos); }, 60000);
