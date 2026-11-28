/**
 * Carga de datos y regla de publicación de las páginas SEO /servicios/[oficio]... (ver lib/publicacion.ts).
 * Devuelve `publicar`: «si» (indexable), «noindex» (sin oferta suficiente, pero visible) o «no» (404, sin oferta en una sub-ruta).
 */
import { LOCALIDADES_BOGOTA, subcategoriaPorSlug } from "@las3b/shared";
import { buscarProveedores, type PaginaResultados } from "@/lib/busqueda";
import { conteosPorOficio, conteosPorOficioYLocalidad, localidadesConProveedores, minProveedoresSeo, preciosDesde } from "@/lib/publicacion";
import { telefonosPorSlugs } from "@/lib/telefonos";
import type { Variante } from "@/lib/seo-servicios";

const VACIO: PaginaResultados = { items: [], total: 0, pagina: 1, porPagina: 10, categoriaNombre: null };

export async function cargarPaginaServicio(o: { oficio: string; variante: Variante; localidad?: string }) {
  const hallado = subcategoriaPorSlug(o.oficio);
  if (!hallado) return null;
  const localidad = o.localidad ? LOCALIDADES_BOGOTA.find((l) => l.slug === o.localidad) : undefined;
  if (o.localidad && !localidad) return null;
  if (o.variante === "urgente" && !hallado.sub.atiendeUrgencias) return null;

  const [minimoBase, minimoCombinada] = await Promise.all([minProveedoresSeo("base"), minProveedoresSeo("combinada")]);
  const minimo = o.variante === "base" ? minimoBase : minimoCombinada;
  const resultado = await buscarProveedores({
    categoria: o.oficio,
    localidad: localidad?.slug,
    urgencias: o.variante === "urgente",
    conPrecio: o.variante === "economico",
    orden: o.variante === "economico" ? "precio" : undefined,
  }).catch(() => VACIO);

  // La misma cuenta que usa el sitemap: proveedores aprobados con ficha completa (lib/indexacion.ts), no los que haya en la lista.
  const conteos = await conteosPorOficio().catch(() => []);
  const mio = conteos.find((c) => c.oficio === o.oficio);
  const enLocalidad = localidad ? (await conteosPorOficioYLocalidad().catch(() => [])).find((c) => c.oficio === o.oficio && c.localidad === localidad.slug)?.total ?? 0 : 0;
  const disponibles = localidad ? enLocalidad : o.variante === "urgente" ? mio?.urgentes ?? 0 : o.variante === "economico" ? mio?.conPrecio ?? 0 : mio?.total ?? 0;
  const suficiente = disponibles >= minimo;
  // Base: sin oferta se deja visible con noindex. Sub-rutas: con 0 sales 404; con oferta insuficiente pero > 0, noindex.
  const publicar: "si" | "noindex" | "no" = suficiente ? "si" : o.variante === "base" || disponibles > 0 ? "noindex" : "no";
  return {
    ...hallado,
    variante: o.variante,
    localidad,
    resultado,
    suficiente,
    publicar,
    minimo,
    disponibles,
    // Solo para los botones «Llamar» de la landing; nunca entra en la API pública ni en JSON-LD.
    telefonos: await telefonosPorSlugs(resultado.items.map((r) => r.slug)).catch(() => ({})),
    precios: await preciosDesde(o.oficio, localidad?.slug).catch(() => []),
    localidadesFuertes: await localidadesConProveedores(o.oficio, minimoCombinada).catch(() => []),
    variantesPublicadas: {
      urgente: hallado.sub.atiendeUrgencias && (mio?.urgentes ?? 0) >= minimoCombinada,
      economico: (mio?.conPrecio ?? 0) >= minimoCombinada,
    },
  };
}