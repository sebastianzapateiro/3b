/**
 * P2 · Conteo de proveedores disponibles por oficio (CU-01). Público: para el buscador predictivo de la home.
 * Solo oficios y números: nunca devuelve datos privados ni perfiles (regla 1).
 * Cuenta proveedores `aprobado` o `en_revision` (regla 6), igual que la búsqueda.
 */
import { eq, inArray, sql } from "drizzle-orm";
import { db, schema } from "@las3b/db";

const { proveedores, proveedorCategorias, categorias } = schema;

/** Slug del oficio → cuántos proveedores visibles lo ofrecen. Una sola consulta para todos los oficios. */
export async function conteosPorOficio(): Promise<Record<string, number>> {
  const filas = await db
    .select({ slug: categorias.slug, total: sql<number>`count(distinct ${proveedores.id})::int` })
    .from(categorias)
    .innerJoin(proveedorCategorias, eq(proveedorCategorias.categoriaId, categorias.id))
    .innerJoin(proveedores, eq(proveedores.id, proveedorCategorias.proveedorId))
    .where(inArray(proveedores.estado, ["aprobado", "en_revision"]))
    .groupBy(categorias.slug);
  return Object.fromEntries(filas.map((f) => [f.slug, f.total]));
}
