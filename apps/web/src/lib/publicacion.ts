/**
 * P2 · Regla de publicación de las páginas SEO por oficio (evita páginas vacías).
 * Una página solo se genera, se indexa y entra al sitemap si hay proveedores aprobados con ficha indexable
 * (FICHA_INDEXABLE_SQL). El mínimo es el parámetro `min_proveedores_seo` de `configuracion` (CU-79): si no está
 * fijado, basta 1 para la página base del oficio y 2 para las sub-rutas (oficio + localidad, urgente y económico).
 * Si el equipo fija el parámetro, ese valor aplica a todas las variantes.
 */
import { eq, sql } from "drizzle-orm";
import { db, schema, consultar } from "@las3b/db";
import { FICHA_INDEXABLE_SQL } from "@/lib/indexacion";

/** Página base de un oficio (y, con `min_proveedores_localidad`, la de una localidad). */
export const MIN_PROVEEDORES_SEO_POR_DEFECTO = 1;
/** Sub-rutas combinadas: oficio + localidad, urgente y económico. */
export const MIN_PROVEEDORES_SEO_COMBINADA_POR_DEFECTO = 2;

export type UmbralSeo = "base" | "combinada";

const porDefecto = (tipo: UmbralSeo) => (tipo === "combinada" ? MIN_PROVEEDORES_SEO_COMBINADA_POR_DEFECTO : MIN_PROVEEDORES_SEO_POR_DEFECTO);

export async function minProveedoresSeo(tipo: UmbralSeo = "base"): Promise<number> {
  try {
    const [c] = await db.select({ valor: schema.configuracion.valor }).from(schema.configuracion).where(eq(schema.configuracion.clave, "min_proveedores_seo")).limit(1);
    const n = Number(c?.valor);
    return Number.isFinite(n) && n > 0 ? n : porDefecto(tipo);
  } catch {
    return porDefecto(tipo);
  }
}

const filas = <T,>(r: unknown) => r as T[];

export type ConteoOficio = { oficio: string; total: number; urgentes: number; conPrecio: number; modificado: Date | null };
export type ConteoLocal = { oficio: string; localidad: string; total: number; modificado: Date | null };

const TIENE_PRECIO = sql`EXISTS (SELECT 1 FROM servicios_proveedor s WHERE s.proveedor_id = p.id AND s.visible AND s.precio_desde IS NOT NULL)`;

/** Conteos por oficio de proveedores aprobados (visibles): total, con urgencias/24 h y con precio publicado. */
export async function conteosPorOficio(): Promise<ConteoOficio[]> {
  return filas<ConteoOficio>(
    await consultar(sql`
      SELECT c.slug AS oficio,
             count(DISTINCT p.id)::int AS total,
             count(DISTINCT p.id) FILTER (WHERE p.atiende_urgencias OR p.disponible_24h)::int AS urgentes,
             count(DISTINCT p.id) FILTER (WHERE ${TIENE_PRECIO})::int AS "conPrecio",
             max(p.updated_at) AS modificado
      FROM proveedores p
      JOIN proveedor_categorias pc ON pc.proveedor_id = p.id
      JOIN categorias c ON c.id = pc.categoria_id
      WHERE ${FICHA_INDEXABLE_SQL} AND c.activa
      GROUP BY c.slug`),
  );
}

/** Conteos por categoría padre: la misma ficha indexable que usa el sitemap, agrupada por los oficios que contiene. */
export async function conteosPorCategoria(): Promise<{ categoria: string; total: number }[]> {
  return filas<{ categoria: string; total: number }>(
    await consultar(sql`
      SELECT padre.slug AS categoria, count(DISTINCT p.id)::int AS total
      FROM proveedores p
      JOIN proveedor_categorias pc ON pc.proveedor_id = p.id
      JOIN categorias c ON c.id = pc.categoria_id AND c.activa
      JOIN categorias padre ON padre.id = c.padre_id AND padre.activa
      WHERE ${FICHA_INDEXABLE_SQL}
      GROUP BY padre.slug`),
  );
}

/** Conteos por oficio y localidad. */
export async function conteosPorOficioYLocalidad(): Promise<ConteoLocal[]> {
  return filas<ConteoLocal>(
    await consultar(sql`
      SELECT c.slug AS oficio, l.slug AS localidad, count(DISTINCT p.id)::int AS total, max(p.updated_at) AS modificado
      FROM proveedores p
      JOIN proveedor_categorias pc ON pc.proveedor_id = p.id
      JOIN categorias c ON c.id = pc.categoria_id
      JOIN proveedor_localidades pl ON pl.proveedor_id = p.id
      JOIN localidades l ON l.id = pl.localidad_id
      WHERE ${FICHA_INDEXABLE_SQL} AND c.activa
      GROUP BY c.slug, l.slug`),
  );
}

/** Localidades con más proveedores para un oficio (solo las que ya cumplen el mínimo): enlaces internos seguros. */
export async function localidadesConProveedores(oficio: string, minimo: number, limite = 6) {
  const filasLocales = await conteosPorOficioYLocalidad();
  return filasLocales
    .filter((f) => f.oficio === oficio && f.total >= minimo)
    .sort((a, b) => b.total - a.total)
    .slice(0, limite)
    .map((f) => f.localidad);
}

/** «Precio desde» más bajo de cada proveedor visible del oficio (para el rango de las preguntas frecuentes). */
export async function preciosDesde(oficio: string, localidad?: string): Promise<number[]> {
  const r = filas<{ precio: string }>(
    await consultar(sql`
      SELECT min(s.precio_desde)::text AS precio
      FROM proveedores p
      JOIN proveedor_categorias pc ON pc.proveedor_id = p.id
      JOIN categorias c ON c.id = pc.categoria_id AND c.slug = ${oficio}
      JOIN servicios_proveedor s ON s.proveedor_id = p.id AND s.visible AND s.precio_desde IS NOT NULL
      ${localidad ? sql`JOIN proveedor_localidades pl ON pl.proveedor_id = p.id JOIN localidades l ON l.id = pl.localidad_id AND l.slug = ${localidad}` : sql``}
      WHERE ${FICHA_INDEXABLE_SQL}
      GROUP BY p.id`),
  );
  return r.map((x) => Number(x.precio)).filter((n) => Number.isFinite(n));
}
