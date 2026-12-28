/**
 * P3 / P8 / B1 · Oficio principal del proveedor (`proveedor_categorias.principal`): manda en la URL principal (/nombre/oficio),
 * el canonical, el sitemap, el título, la descripción y la vista previa. Siempre hay uno si el proveedor tiene oficios.
 * Lo elige el proveedor en su panel o el equipo en la ficha; al registrarse queda el primer oficio que escogió.
 * Cambiarlo mueve la URL principal: la anterior sigue funcionando y declara la nueva como canonical (lib/ficha-seo.ts).
 */
import { and, eq, inArray, ne, notInArray } from "drizzle-orm";
import { db, schema } from "@las3b/db";
import { oficioPrincipal } from "@las3b/shared";
import { registrarEvento } from "@/lib/actividad";

const { proveedorCategorias, categorias } = schema;

/** `db` o la transacción en curso. */
type Ejecutor = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

/**
 * Deja exactamente un oficio principal: el preferido si es de sus oficios; si no, el que ya tenía; si no, el primero alfabético
 * (la misma regla con la que se calculaba antes, así la URL no cambia sola). Devuelve el id del principal o null si no tiene oficios.
 */
export async function fijarOficioPrincipal(ej: Ejecutor, proveedorId: string, preferidoId?: number | null): Promise<number | null> {
  const filas = await ej
    .select({ id: proveedorCategorias.categoriaId, principal: proveedorCategorias.principal, nombre: categorias.nombre })
    .from(proveedorCategorias)
    .innerJoin(categorias, eq(categorias.id, proveedorCategorias.categoriaId))
    .where(eq(proveedorCategorias.proveedorId, proveedorId));
  if (filas.length === 0) return null;
  const alfabetico = oficioPrincipal(filas.map((f) => f.nombre));
  const elegido =
    filas.find((f) => f.id === preferidoId)?.id ??
    filas.find((f) => f.principal)?.id ??
    filas.find((f) => f.nombre === alfabetico)!.id;
  if (filas.every((f) => f.principal === (f.id === elegido))) return elegido;
  // Primero se apagan los demás: el índice único admite un solo principal por proveedor.
  await ej.update(proveedorCategorias).set({ principal: false }).where(and(eq(proveedorCategorias.proveedorId, proveedorId), ne(proveedorCategorias.categoriaId, elegido)));
  await ej.update(proveedorCategorias).set({ principal: true }).where(and(eq(proveedorCategorias.proveedorId, proveedorId), eq(proveedorCategorias.categoriaId, elegido)));
  return elegido;
}

/**
 * Reemplaza los oficios del proveedor sin perder el principal: borra solo los que ya no están, agrega los nuevos y
 * vuelve a fijar el principal (el preferido, el que tenía si sigue o el primero alfabético).
 */
export async function reemplazarOficios(ej: Ejecutor, proveedorId: string, categoriaIds: number[], preferidoId?: number | null): Promise<void> {
  const ids = [...new Set(categoriaIds)];
  if (ids.length === 0) return;
  await ej.delete(proveedorCategorias).where(and(eq(proveedorCategorias.proveedorId, proveedorId), notInArray(proveedorCategorias.categoriaId, ids)));
  await ej.insert(proveedorCategorias).values(ids.map((categoriaId) => ({ proveedorId, categoriaId }))).onConflictDoNothing();
  await fijarOficioPrincipal(ej, proveedorId, preferidoId);
}

/** Cambio explícito del oficio principal (panel del proveedor o ficha del equipo). Solo acepta uno de sus oficios. */
export async function elegirOficioPrincipal(proveedorId: string, categoriaId: number): Promise<{ ok: true; nombre: string } | { error: string }> {
  const [suyo] = await db
    .select({ nombre: categorias.nombre })
    .from(proveedorCategorias)
    .innerJoin(categorias, eq(categorias.id, proveedorCategorias.categoriaId))
    .where(and(eq(proveedorCategorias.proveedorId, proveedorId), inArray(proveedorCategorias.categoriaId, [categoriaId])))
    .limit(1);
  if (!suyo) return { error: "Ese oficio no es uno de los tuyos." };
  await db.transaction((tx) => fijarOficioPrincipal(tx, proveedorId, categoriaId));
  await registrarEvento(proveedorId, "cambios", { campos: ["oficio principal"] });
  return { ok: true, nombre: suyo.nombre };
}
