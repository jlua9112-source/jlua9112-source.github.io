// Lo que comparten el panel del computador y la página web del celular. Sin nada de Node: también corre en el navegador.
const HORA = 3600e3, DIA = 24 * HORA, POR_PAGINA = 24;
const plano = t => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const medianoche = ahora => { const h = new Date(new Date(ahora).toLocaleString('en-US', { timeZone: 'America/Santiago' })); return ahora - ((h.getHours() * 60 + h.getMinutes()) * 60 + h.getSeconds()) * 1000; };

const ORDEN = {
  baja: (a, b) => (b.real ?? -1) - (a.real ?? -1) || !a.imagen - !b.imagen || b.vista - a.vista, precio: (a, b) => a.precio - b.precio, caro: (a, b) => b.precio - a.precio,
  nuevo: (a, b) => b.vista - a.vista || !a.imagen - !b.imagen || b.desde - a.desde,
};
export function productos(todo, { q = '', categoria = '', tienda = '', sello = '', orden = 'baja', pagina = 1 } = {}) {
  const palabras = plano(q).split(/\s+/).filter(Boolean).slice(0, 6);
  const lista = todo.filter(o => (!categoria || o.categoria === categoria) && (!tienda || o.tienda === tienda) && (!sello || o.sello.tipo === sello)
    && (!palabras.length || (t => palabras.every(p => t.includes(p)))(plano(o.titulo + ' ' + (o.marca ?? ''))))).sort((Object.hasOwn(ORDEN, orden) ? ORDEN[orden] : ORDEN.baja));
  const n = Math.max(1, Math.min(500, Math.trunc(Number(pagina)) || 1));
  return { total: lista.length, porPagina: POR_PAGINA, pagina: n, lista: lista.slice((n - 1) * POR_PAGINA, n * POR_PAGINA) };
}
export const largas = vias => new Map((vias ?? []).map(([n, estado, temporal, ...f]) => [n, { estado, temporal: Boolean(temporal), fuentes: f.map(([via, k, m]) => ({ via, n: k, hora: m * 60e3 })) }]));
// Junta lo que ven el PC y la nube. "bloqueo" es solo de la lectura directa; "estado" dice si igual hay precios, y por dónde.
const NIVEL = ['sinvia', 'directa', 'otra', 'sin'];
export function juntarVias(cob, dato) {
  const nube = largas(dato?.vias);
  return cob.map(c => {
    const x = nube.get(c.n), estado = NIVEL.find(e => e === c.estado || e === x?.estado);
    const fuentes = [...(c.fuentes ?? []).map(f => ({ ...f, quien: 'computador' })), ...(x?.fuentes ?? []).map(f => ({ ...f, tiendas: [], quien: 'nube' }))].sort((a, b) => b.hora - a.hora);
    return { n: c.n, marca: Boolean(c.marca), estado, bloqueo: c.bloqueo ?? (estado === 'directa' ? null : c.cerrada || x?.temporal ? 'temporal' : null), nubeBloqueada: estado === 'directa' && Boolean(x?.temporal), fuentes };
  });
}
export function salud(pc, dato, ahora) {
  const ok = [...new Set([...pc.cobertura.filter(c => c.ok).map(c => c.n), ...(dato?.ok ?? [])])];
  const bloqueadas = [...new Set([...pc.cobertura.filter(c => c.cerrada).map(c => c.n), ...(dato?.bloqueadas ?? [])])].filter(t => !ok.includes(t));
  const nubeViva = Boolean(dato) && ahora - dato.hora < 3 * HORA;
  return { pc: { hora: pc.ultima, viva: pc.situacion !== 'detenido', hoy: pc.hoy }, nube: dato && { hora: dato.hora, viva: nubeViva, hoy: dato.hoy, resumen: dato.resumen },
    correo: dato && { ...dato.correo, dudoso: !nubeViva }, ok, bloqueadas, vias: juntarVias(pc.cobertura, dato), medida: dato?.medida ?? null, vigilando: nubeViva || pc.situacion !== 'detenido' };
}

// ---------- Página web: datos firmados
const bytes = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));
export async function comprobar(cuerpo, firma, llave) {
  const k = await crypto.subtle.importKey('jwk', llave, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  try { return await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k, bytes(firma), cuerpo); } catch { return false; }
}
// El envío más nuevo que de verdad firmó el bot. null: no hay ninguno en 3 horas, que es lo que ntfy guarda los archivos.
// aviso: el mensaje recién llegado en vivo; ntfy lo entrega antes de guardarlo en la lista.
export async function leerUltimo(tema, llave, desdeId = 0, sitio = 'https://ntfy.sh/', aviso = '') {
  const r = await fetch(`${sitio}${tema}/json?poll=1&since=3h`, { cache: 'no-store', signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`ntfy respondió ${r.status}`);
  const vistos = new Set(), envios = ((await r.text()) + '\n' + aviso).split('\n').filter(Boolean).flatMap(l => { try { return [JSON.parse(l)]; } catch { return []; } }).filter(m => m.event === 'message' && m.attachment?.url?.startsWith(sitio + 'file/') && !vistos.has(m.id) && vistos.add(m.id)).reverse();
  for (const m of envios.slice(0, 6)) {
    if (m.id === desdeId) return null;
    const a = await fetch(m.attachment.url, { signal: AbortSignal.timeout(30000) });
    if (!a.ok) continue;
    const cuerpo = await a.arrayBuffer();
    if (!await comprobar(cuerpo, m.message, llave)) continue;
    return { id: m.id, datos: JSON.parse(await new Response(new Blob([cuerpo]).stream().pipeThrough(new DecompressionStream('gzip'))).text()) };
  }
  if (envios.length && desdeId === 0) throw new Error('no pude leer los datos del bot');
  return null;
}

// ---------- Página web: junta las dos partes con la misma forma que responde el panel del computador
const sumar = (a, b) => { const r = { ...a }; for (const [k, v] of Object.entries(b ?? {})) r[k] = (r[k] ?? 0) + v; return r; };
const contar = (lista, campo) => { const c = new Map(); for (const x of lista) if (x[campo]) c.set(x[campo], (c.get(x[campo]) ?? 0) + 1); return [...c].map(([k, n]) => ({ [campo]: k, n })).sort((a, b) => b.n - a.n); };
const n = x => Number(x).toLocaleString('es-CL');
export function unir(doc, ahora) {
  const { pc, nube } = doc, partes = [pc, nube].filter(Boolean), todas = f => partes.flatMap(f), dato = nube?.dato ?? null;
  const vistos = new Map();
  for (const p of todas(x => x.productos)) if (ahora - p.vista < 36 * HORA && !(vistos.get(p.id)?.vista >= p.vista)) vistos.set(p.id, p);
  const lista = [...vistos.values()], hoy = medianoche(ahora);
  const vivaPc = Boolean(pc) && ahora - pc.hora < 25 * 60e3, ultima = Math.max(pc?.hora ?? 0, nube?.hora ?? 0), vivaNube = Boolean(nube) && ahora - nube.hora < 3 * HORA;
  const parte = { cobertura: pc?.estado.cobertura ?? nube?.estado.cobertura ?? [], ultima: pc?.hora ?? null, situacion: vivaPc ? 'espera' : 'detenido', hoy: pc && pc.hora >= hoy ? pc.estado.hoy : 0 };
  const s = salud(parte, dato && { ...dato, hoy: dato.hora >= hoy ? dato.hoy : 0 }, ahora);
  if (!pc) s.pc = null;
  const tiendas = new Map();
  for (const t of todas(x => x.estado.tiendas)) { const y = tiendas.get(t.tienda); tiendas.set(t.tienda, { tienda: t.tienda, n: (y?.n ?? 0) + t.n, vista: Math.max(y?.vista ?? 0, t.vista) }); }
  const numeros = partes.reduce((r, x) => sumar(r, x.estado.numeros), {});
  const reciente = (campo, clave, tope) => todas(x => x.estado[campo]).sort((a, b) => b[clave] - a[clave]).slice(0, tope);
  const estado = { ahora, situacion: vivaPc || vivaNube ? 'espera' : 'detenido', ultima, proxima: vivaPc ? pc.inicio + 10 * 60e3 + 70e3 : nube ? nube.inicio + 30 * 60e3 : null, numeros, hoy: parte.hoy,
    ronda: reciente('ronda', 'hora', 60), vueltas: reciente('vueltas', 'hora', 300).filter(v => ahora - v.hora < DIA).reverse(), cambios: reciente('cambios', 'desde', 30),
    revisadas: todas(x => x.estado.revisadas).sort((a, b) => b.enviada - a.enviada || b.descuento - a.descuento || b.neta - a.neta).slice(0, 60),
    tiendas: contar(lista, 'tienda'), tiendasTodas: [...tiendas.values()].sort((a, b) => b.n - a.n), categorias: contar(lista, 'categoria'), salud: s, copia: false };
  const mejores = l => { const v = new Set(); return l.filter(p => !v.has(p.tienda + p.titulo) && v.add(p.tienda + p.titulo)); };
  const casos = todas(x => x.auditoria.lista).map(id => vistos.get(id)).filter(Boolean);
  const auditoria = tipo => ({ oportunidades: mejores(lista.filter(p => p.oportunidad).sort((a, b) => b.neta - a.neta)).slice(0, 20), lista: mejores(casos.filter(a => !tipo || a.motivos.some(m => m.tipo === tipo))).slice(0, 60), nube: [],
    cuentas: partes.reduce((r, x) => sumar(r, x.auditoria.cuentas), {}), revisadas: partes.reduce((r, x) => r + x.auditoria.revisadas, 0), sinBaja: partes.reduce((r, x) => r + x.auditoria.sinBaja, 0) });
  const S = partes.map(x => x.super), t = k => S.reduce((r, x) => r + x[k], 0), m = k => S.reduce((r, x) => sumar(r, x[k]), {});
  const despensa = { total: t('total'), conHistorial: t('conHistorial'), totalFalsas: t('totalFalsas'), tipos: m('tipos'), motivos: m('motivos'), francotirador: S.flatMap(x => x.francotirador), falsas: S.flatMap(x => x.falsas).sort((a, b) => (b.anunciado - b.real) - (a.anunciado - a.real)).slice(0, 30), nota: 'Suma lo que leyeron la nube y el computador.' };
  return { estado, auditoria, despensa, avisos: { lista: todas(x => x.avisos).sort((a, b) => b.hora - a.hora), vacio: 'Ningún aviso en 7 días.' }, producto: id => vistos.get(id) ?? null,
    productos: f => { const r = productos(lista, f); return { ...r, texto: r.total ? `${n(r.total)} productos. Entre la nube y el computador se vieron ${n(numeros.productos)} en 24 horas.` : '' }; } };
}
