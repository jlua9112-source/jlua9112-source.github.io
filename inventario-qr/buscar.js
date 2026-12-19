// Búsqueda por nombre, ubicación o código, con letras y números mezclados y sin importar tildes.
export const codigo = (id) => 'P' + String(id).padStart(3, '0');
export const limpio = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
// Para saber si dos nombres son el mismo producto: «Cinta» y «cínta» sí; «caña» y «cana», o «1/2», «1.2» y «12», no.
export const clave = (s) => String(s).normalize('NFC').toLowerCase().replace(/ñ/g, '\u0001').replace(/(?<=\d)[.,](?=\d)/g, '\u0002').replace(/(?<=\d)\/(?=\d)/g, '\u0003')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\u0001-\u0003]+/g, ' ').trim().replace(/\u0001/g, 'ñ').replace(/\u0002/g, '.').replace(/\u0003/g, '/');
// Igual, pero sin distinguir ñ: sirve para avisar «¿no será el mismo?».
export const parecido = (s) => clave(s).replace(/ñ/g, 'n');

// Letras de diferencia entre dos palabras; deja de contar al pasar de 2.
function distancia(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 3;
  let f = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const g = [i];
    for (let j = 1; j <= b.length; j++) g[j] = Math.min(f[j] + 1, g[j - 1] + 1, f[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    f = g;
  }
  return f[b.length];
}
// Cada palabra del producto sirve para una sola palabra escrita: «bodega b» no debe encontrar la Bodega A.
function puntos(p, partes, aprox) {
  const nombre = limpio(p.nombre).split(' '), lugar = limpio(p.lugar).split(' '), cod = codigo(p.id).toLowerCase();
  const toma = (palabras, f) => { const i = palabras.findIndex(f); if (i >= 0) palabras.splice(i, 1); return i >= 0; };
  let total = 0;
  for (const t of partes) {
    let n = 0;
    if (cod === t || String(p.id) === t) n = 10;
    else if (toma(nombre, (w) => w === t)) n = 9;
    else if (toma(nombre, (w) => w.startsWith(t))) n = 7;
    else if (t.startsWith('p') && cod.startsWith(t)) n = 6;
    else if (t.length > 1 && toma(nombre, (w) => w.includes(t))) n = 5;
    else if (toma(lugar, (w) => w === t) || toma(lugar, (w) => w.startsWith(t))) n = 3;
    else if (aprox && t.length > 3 && toma(nombre, (w) => distancia(t, w) <= (t.length > 5 ? 2 : 1) || distancia(t, w.slice(0, t.length)) <= 1)) n = 1;
    if (!n) return 0;
    total += n;
  }
  return total;
}
export function buscar(productos, consulta) {
  const partes = limpio(consulta).split(' ').filter(Boolean).sort((a, b) => b.length - a.length);
  if (!partes.length) return { lista: !String(consulta).trim() ? productos : [], aproximado: false };
  const con = (aprox) => productos.map((p) => [puntos(p, partes, aprox), p]).filter(([n]) => n).sort((a, b) => b[0] - a[0] || a[1].nombre.localeCompare(b[1].nombre, 'es')).map(([, p]) => p);
  const lista = con(false);
  return lista.length ? { lista, aproximado: false } : { lista: con(true), aproximado: true };
}
