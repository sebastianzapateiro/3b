/**
 * P2 / CU-30 · Regla del listado de proveedores: una tarjeta promocional después de cada bloque de fichas.
 * La usa `lib/listado-fichas.tsx` (SSR y lotes de «Ver más»); no toca la base ni muestra datos de nadie.
 */
export const CADA_PROMOCION = 9;

/**
 * Intercala la promoción después de cada bloque de `cada` fichas.
 * `desde` es el número de fichas reales ya mostradas antes de este lote: la posición del bloque se
 * calcula sobre el listado global para que los lotes sucesivos de «Ver más» conserven el ritmo.
 * `promo` recibe el índice global 0-based de la ficha tras la que se inserta.
 * Con menos de un bloque completo en el primer lote no aparece ninguna promoción.
 */
export function intercalarPromocion<T>(fichas: T[], promo: (indiceGlobal: number) => T, cada: number = CADA_PROMOCION, desde = 0): T[] {
  if (cada < 1 || fichas.length === 0) return fichas;
  const salida: T[] = [];
  fichas.forEach((ficha, i) => {
    salida.push(ficha);
    const numeroGlobal = desde + i + 1; // 1-based
    if (numeroGlobal % cada === 0) salida.push(promo(numeroGlobal - 1));
  });
  return salida;
}
