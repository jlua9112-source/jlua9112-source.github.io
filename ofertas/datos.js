// Datos del panel en la web: los lee del canal del bot, comprueba la firma y se refresca solo cuando termina una vuelta.
import { leerUltimo, unir } from './comun.mjs';
const TEMA = 'cpv6decee4441d44942b22f4dd9', LLAVE = {"kty":"EC","crv":"P-256","x":"LQwlzwrlUos2Ftu_WEgzEI05NB4IEIW7kHwPr5lyzoo","y":"6bP86JH5i2BFO6PrjEhn63B6i0TgpaGaeGF9v0h2uGM"};   // llave pública: solo sirve para comprobar que los datos son del bot
const GUARDADO = new URL('ultimo.json', location.href).href;
let doc = null, id = 0, cargando = null, hecho = null, minuto = 0;
async function cargar(aviso) {
  const nuevo = await leerUltimo(TEMA, LLAVE, id, undefined, aviso);
  if (nuevo) {
    id = nuevo.id; doc = nuevo.datos; hecho = null; dispatchEvent(new Event('datos-nuevos'));
    try { (await caches.open('panel')).put(GUARDADO, new Response(JSON.stringify(doc))); } catch { /* sin espacio: no importa */ }
  } else if (!doc) { doc = await (await (await caches.open('panel')).match(GUARDADO))?.json() ?? null; hecho = null; }
}
const actualizar = aviso => cargando ??= cargar(aviso).finally(() => { cargando = null; });
globalThis.pedirWeb = async ruta => {
  if (!doc) { try { await actualizar(); } catch (e) { throw new TypeError(e.message); } if (!doc) throw new TypeError('todavía no hay datos'); }
  const u = new URL(ruta, location.href), p = Object.fromEntries(u.searchParams), ahora = Date.now();
  if (!hecho || Math.floor(ahora / 20e3) !== minuto) { hecho = unir(doc, ahora); minuto = Math.floor(ahora / 20e3); }
  return { '/api/estado': () => hecho.estado, '/api/productos': () => hecho.productos(p), '/api/auditoria': () => hecho.auditoria(p.tipo), '/api/super': () => hecho.despensa, '/api/avisos': () => hecho.avisos, '/api/producto': () => hecho.producto(p.id) }[u.pathname]();
};
const intentar = aviso => actualizar(aviso).catch(e => console.warn(e.message));
new EventSource(`https://ntfy.sh/${TEMA}/sse`).addEventListener('message', e => intentar(e.data));
document.addEventListener('visibilitychange', () => { if (!document.hidden) intentar(); });
setInterval(() => { if (!document.hidden) intentar(); }, 120e3);
