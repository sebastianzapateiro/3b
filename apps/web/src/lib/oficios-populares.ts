/**
 * Orden de los oficios del Home (P1/CU-03). La popularidad combina la oferta real de la base
 * (proveedores con ficha indexable, `conteosPorOficio`) con la demanda editorial de Bogotá que ya
 * trae la taxonomía (`popular`). Si la base no responde, quedan primero los oficios demandados y
 * después el orden alfabético: la tira nunca se queda vacía.
 */
import { TODAS_LAS_SUBCATEGORIAS } from "@las3b/shared";

export type OficioPopular = (typeof TODAS_LAS_SUBCATEGORIAS)[number];

/** De mayor a menor popularidad: disponibilidad real → demanda en Bogotá → alfabético. */
export function oficiosPorPopularidad(conteos: Map<string, number>): OficioPopular[] {
  return [...TODAS_LAS_SUBCATEGORIAS].sort((a, b) => {
    const ca = conteos.get(a.sub.slug) ?? 0;
    const cb = conteos.get(b.sub.slug) ?? 0;
    if (ca !== cb) return cb - ca;
    if (a.sub.popular !== b.sub.popular) return a.sub.popular ? -1 : 1;
    return a.sub.nombre.localeCompare(b.sub.nombre, "es");
  });
}
