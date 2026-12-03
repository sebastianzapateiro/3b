/**
 * P2 · Buscador predictivo (autocomplete/typeahead) de `/proveedores`.
 * Devuelve dos niveles a partir de lo que hay REALMENTE en la base de datos:
 *   1. Categoría / Oficio (`categorias`, `terminos_busqueda`, con su categoría padre).
 *   2. Servicios específicos publicados por proveedores (`servicios_proveedor` visibles, proveedores aprobados/en revisión).
 * Seguro para exponer: nunca devuelve datos privados del proveedor. Tolerante a tildes/mayúsculas (`f_unaccent`, `lower`).
 */
import { and, eq, inArray, isNotNull, sql, type SQL } from "drizzle-orm";
import { db, schema } from "@las3b/db";

const { categorias, terminosBusqueda, serviciosProveedor, proveedores } = schema;

export type SugerenciaCategoria = { nombre: string; slug: string; grupo: string | null; conteo: number };
export type SugerenciaServicio = { nombre: string; oficio: string | null; oficioSlug: string | null };
export type SugerenciasBusqueda = { categorias: SugerenciaCategoria[]; servicios: SugerenciaServicio[] };

/** Normaliza texto libre (sin tildes, minúsculas). */
export function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

/** SQL: comparación sin tildes y en minúsculas (misma función `f_unaccent` de los índices trigram). */
const sinTildes = (col: SQL | SQL.Aliased | unknown) => sql`f_unaccent(lower(${col}))`;

/** Conteo real de proveedores publicados por oficio (slug), para ordenar y mostrar disponibilidad. */
async function conteosPorOficio(): Promise<Map<string, number>> {
  const filas = await db
    .select({ slug: categorias.slug, n: sql<number>`count(distinct ${proveedores.id})::int` })
    .from(proveedores)
    .innerJoin(schema.proveedorCategorias, eq(schema.proveedorCategorias.proveedorId, proveedores.id))
    .innerJoin(categorias, eq(categorias.id, schema.proveedorCategorias.categoriaId))
    .where(and(inArray(proveedores.estado, ["aprobado", "en_revision"]), isNotNull(categorias.padreId)))
    .groupBy(categorias.slug);
  return new Map(filas.map((f) => [f.slug, f.n]));
}

/** Oficios (subcategorías) que coinciden por nombre o por término de búsqueda, con su categoría padre. */
async function oficiosCoincidentes(t: string, limite: number, conteos: Map<string, number>): Promise<SugerenciaCategoria[]> {
  const patron = `%${t}%`;
  // Por nombre de oficio
  const porNombre = await db
    .select({ id: categorias.id, nombre: categorias.nombre, slug: categorias.slug, padreId: categorias.padreId })
    .from(categorias)
    .where(and(isNotNull(categorias.padreId), sql`${sinTildes(categorias.nombre)} like ${patron}`))
    .limit(50);
  // Por término de búsqueda del catálogo
  const porTermino = await db
    .select({ id: terminosBusqueda.categoriaId })
    .from(terminosBusqueda)
    .where(sql`${sinTildes(terminosBusqueda.termino)} like ${patron}`);
  const idsExtra = [...new Set(porTermino.map((x) => x.id))].filter((id) => !porNombre.some((c) => c.id === id));
  const extra = idsExtra.length
    ? await db
        .select({ id: categorias.id, nombre: categorias.nombre, slug: categorias.slug, padreId: categorias.padreId })
        .from(categorias)
        .where(and(isNotNull(categorias.padreId), inArray(categorias.id, idsExtra)))
    : [];

  const todos = [...porNombre, ...extra];
  const visto = new Set<number>();
  const unicos = todos.filter((c) => (visto.has(c.id) ? false : (visto.add(c.id), true)));

  // Nombre de la categoría padre
  const padreIds = [...new Set(unicos.map((c) => c.padreId).filter((x): x is number => x != null))];
  const padres = padreIds.length ? await db.select({ id: categorias.id, nombre: categorias.nombre }).from(categorias).where(inArray(categorias.id, padreIds)) : [];
  const nombrePadre = new Map(padres.map((p) => [p.id, p.nombre]));

  // Orden: coincidencia al inicio primero, luego disponibilidad real, luego alfabético
  const norm = (s: string) => normalizar(s);
  return unicos
    .sort((a, b) => {
      const aInicio = norm(a.nombre).startsWith(t) ? 0 : 1;
      const bInicio = norm(b.nombre).startsWith(t) ? 0 : 1;
      if (aInicio !== bInicio) return aInicio - bInicio;
      const ca = conteos.get(a.slug) ?? 0;
      const cb = conteos.get(b.slug) ?? 0;
      if (ca !== cb) return cb - ca;
      return a.nombre.localeCompare(b.nombre, "es");
    })
    .slice(0, limite)
    .map((c) => ({ nombre: c.nombre, slug: c.slug, grupo: c.padreId != null ? nombrePadre.get(c.padreId) ?? null : null, conteo: conteos.get(c.slug) ?? 0 }));
}

/** Servicios específicos publicados (`servicios_proveedor`) que coinciden por nombre. */
async function serviciosCoincidentes(t: string, limite: number): Promise<SugerenciaServicio[]> {
  const patron = `%${t}%`;
  const filas = await db
    .select({ nombre: serviciosProveedor.nombre, oficio: categorias.nombre, oficioSlug: categorias.slug })
    .from(serviciosProveedor)
    .innerJoin(proveedores, eq(proveedores.id, serviciosProveedor.proveedorId))
    .leftJoin(categorias, eq(categorias.id, serviciosProveedor.categoriaId))
    .where(and(eq(serviciosProveedor.visible, true), inArray(proveedores.estado, ["aprobado", "en_revision"]), sql`${sinTildes(serviciosProveedor.nombre)} like ${patron}`))
    .orderBy(sql`${sinTildes(serviciosProveedor.nombre)}`, serviciosProveedor.id)
    .limit(limite * 3);
  // Quitar duplicados por nombre (case/acentos) manteniendo oficio
  const visto = new Set<string>();
  const out: SugerenciaServicio[] = [];
  for (const f of filas) {
    const k = `${normalizar(f.nombre)}::${f.oficioSlug ?? ""}`;
    if (visto.has(k)) continue;
    visto.add(k);
    out.push({ nombre: f.nombre, oficio: f.oficio, oficioSlug: f.oficioSlug });
    if (out.length >= limite) break;
  }
  return out;
}

/** Búsqueda predictiva. `q` puede tener 1+ caracteres; se ignoran tildes y mayúsculas. */
export async function sugerenciasBusqueda(q: string, limiteCategorias = 6, limiteServicios = 8): Promise<SugerenciasBusqueda> {
  const t = normalizar(q);
  if (t.length < 1) return { categorias: [], servicios: [] };
  const conteos = await conteosPorOficio().catch(() => new Map<string, number>());
  const [cats, servs] = await Promise.all([
    oficiosCoincidentes(t, limiteCategorias, conteos).catch(() => [] as SugerenciaCategoria[]),
    serviciosCoincidentes(t, limiteServicios).catch(() => [] as SugerenciaServicio[]),
  ]);
  return { categorias: cats, servicios: servs };
}

/** Oficios más buscados/oferta para el estado inicial (input vacío con focus): 5-6. */
export async function popularesBusqueda(limite = 6): Promise<SugerenciaCategoria[]> {
  const conteos = await conteosPorOficio().catch(() => new Map<string, number>());
  const todos = await db
    .select({ id: categorias.id, nombre: categorias.nombre, slug: categorias.slug, padreId: categorias.padreId, orden: categorias.orden })
    .from(categorias)
    .where(isNotNull(categorias.padreId));
  const padreIds = [...new Set(todos.map((c) => c.padreId).filter((x): x is number => x != null))];
  const padres = padreIds.length ? await db.select({ id: categorias.id, nombre: categorias.nombre }).from(categorias).where(inArray(categorias.id, padreIds)) : [];
  const nombrePadre = new Map(padres.map((p) => [p.id, p.nombre]));
  return todos
    .sort((a, b) => {
      const ca = conteos.get(a.slug) ?? 0;
      const cb = conteos.get(b.slug) ?? 0;
      if (ca !== cb) return cb - ca;
      return a.nombre.localeCompare(b.nombre, "es");
    })
    .slice(0, limite)
    .map((c) => ({ nombre: c.nombre, slug: c.slug, grupo: c.padreId != null ? nombrePadre.get(c.padreId) ?? null : null, conteo: conteos.get(c.slug) ?? 0 }));
}
