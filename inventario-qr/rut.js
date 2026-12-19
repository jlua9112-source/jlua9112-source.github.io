// RUT chileno y nombres de empresa: las mismas reglas en el servidor, en las pantallas y en la demostración.
import { parecido } from './buscar.js';

const digito = (cuerpo) => {
  let s = 0, m = 2;
  for (const c of [...cuerpo].reverse()) { s += c * m; m = m === 7 ? 2 : m + 1; }
  const d = 11 - s % 11;
  return d === 11 ? '0' : d === 10 ? 'K' : String(d);
};
// Acepta 76.123.456-7, 76123456-7 o 761234567 y siempre lo guarda igual: así no hay duplicados por escribirlo distinto.
export function validaRut(v) {
  const t = String(v ?? '').normalize('NFKC').toUpperCase().replace(/[\s.\-\u2010-\u2015\u2212]/g, '').replace(/^0+/, '');
  if (!t) return { error: 'Escriba el RUT.' };
  if (!/^\d+[\dK]$/.test(t)) return { error: t.length < 2 ? 'El RUT está incompleto.' : 'El RUT solo lleva números y, al final, un número o una K.' };
  const cuerpo = t.slice(0, -1), dv = t.slice(-1);
  if (cuerpo.length < 7) return { error: 'El RUT está incompleto: faltan números.' };
  if (cuerpo.length > 8) return { error: 'El RUT tiene números de más.' };
  if (/^(\d)\1+$/.test(cuerpo)) return { error: 'Ese RUT no es real: repite el mismo número.' };
  if (digito(cuerpo) !== dv) return { error: 'Ese RUT no existe: el último dígito no calza. Revise los números.' };
  return { rut: `${cuerpo}-${dv}` };
}
export const verRut = (r) => r ? r.replace(/^(\d+)(\d{3})(\d{3})-/, '$1.$2.$3-') : '';
// Pone los puntos y el guion mientras se escribe.
export function escribeRut(v) {
  const t = v.toUpperCase().replace(/[\s.-]/g, '');
  if (!/^\d{1,14}[\dK]?$/.test(t) || t.length < 2) return v;
  return `${t.slice(0, -1).replace(/\B(?=(\d{3})+$)/g, '.')}-${t.slice(-1)}`;
}
// «Viña Sur SpA», «VINA SUR S.p.A.» y «Viña Sur» son la misma empresa.
export const claveEmpresa = (s) => {
  const k = parecido(String(s).replace(/(?<=\p{L})\.(?=\p{L}|\s|$)/gu, ''));
  return k.replace(/( (y )?cia)?( (spa|s ?a|ltda|limitada|eirl))+$/, '') || k;
};
// Alguien puede escribir el RUT en el campo del nombre.
export const pareceRut = (s) => /^[\d.\s-]{7,}k?$/i.test(String(s).trim());
