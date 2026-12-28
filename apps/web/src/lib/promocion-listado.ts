/**
 * P2 / CU-30 · Regla del listado de proveedores: una tarjeta promocional después de cada bloque de fichas.
 * Se usa en /proveedores (app/proveedores/page.tsx); no toca la base ni muestra datos de nadie.
 */
export const CADA_PROMOCION = 9;

/** Intercala la promoción después de cada `cada` fichas. Con menos de un bloque completo no aparece. */
export function intercalarPromocion<T>(fichas: T[], promo: (indice: number) => T, cada: number = CADA_PROMOCION): T[] {
  if (cada < 1 || fichas.length < cada) return fichas;
  return fichas.flatMap((ficha, i) => ((i + 1) % cada === 0 ? [ficha, promo(i)] : [ficha]));
}
