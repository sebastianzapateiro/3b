/**
 * P2 · Contexto activo (`q`, `categoria`) para tarjetas match-first en «Por proveedores».
 * Código puro. Usa `@las3b/shared` (oficios, sinónimos, claves, problemas). No inventa datos.
 */
import { SINONIMOS_POR_OFICIO, subcategoriaPorSlug } from "@las3b/shared";

export type ContextoCard = { q?: string | null; categoria?: string | null; categoriaNombre?: string | null; /** Servicios u oficios marcados en el buscador (selección múltiple). */ servicios?: string[] | null };
export type ServicioDetallado = { nombre: string; descripcion?: string | null; oficio?: string | null };

export type ProveedorMatch = {
  servicios: string[]; // oficios reales
  serviciosEspecificos: string[]; // servicios reales
  serviciosDetallados?: ServicioDetallado[];
  oficioPrincipal?: string | null;
};

export function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9\s]+/g, " ").replace(/\s+/g, " ").trim();
}

export function contextoActivo(ctx: ContextoCard): boolean {
  return Boolean((ctx.q ?? "").trim() || (ctx.categoria ?? "").trim() || (ctx.servicios ?? []).some((s) => s.trim()));
}

function palabras(texto: string): string[] { return normalizar(texto).split(/\s+/).filter(Boolean); }
function incluye(t: string, q: string): boolean { return Boolean(q) && t.includes(q); }

function matchTexto(texto: string, consulta: string): boolean {
  const t = normalizar(texto); const q = normalizar(consulta);
  if (!t || !q) return false;
  if (incluye(t, q)) return true;
  const pq = palabras(q).filter((p) => p.length >= 3);
  return pq.some((p) => incluye(t, p));
}

function infoCategoria(ctx: ContextoCard) {
  const slug = (ctx.categoria ?? "").trim();
  return slug ? subcategoriaPorSlug(slug) : undefined;
}

function queryTerms(ctx: ContextoCard): string[] {
  const out: string[] = [];
  const q = normalizar((ctx.q ?? "").trim());
  if (q) out.push(q);
  for (const s of ctx.servicios ?? []) {
    const t = normalizar(s.trim());
    if (t) out.push(t);
  }
  if (ctx.categoriaNombre) out.push(normalizar(ctx.categoriaNombre));
  const slug = (ctx.categoria ?? "").trim();
  if (slug) out.push(normalizar(slug.replace(/-/g, " ")));
  const info = infoCategoria(ctx);
  if (info) {
    out.push(normalizar(info.sub.nombre));
    out.push(normalizar(info.sub.slug.replace(/-/g, " ")));
    out.push(normalizar(info.sub.claves));
    out.push(...info.sub.seo.relacionadas.map(normalizar));
    out.push(...info.sub.seo.problemas.map(normalizar));
    out.push(...(SINONIMOS_POR_OFICIO[info.sub.slug] ?? []).map(normalizar));
  }
  return [...new Set(out.filter(Boolean))];
}

function matchCatalogo(texto: string, ctx: ContextoCard): boolean {
  if (!contextoActivo(ctx)) return false;
  return queryTerms(ctx).some((q) => matchTexto(texto, q));
}

/**
 * Servicios u oficios marcados en el buscador que este proveedor cumple. El WHERE ya deja pasar a quien
 * cumple al menos uno (OR); esto cuenta cuántos para ordenar 3/3, 2/3, 1/3 y resaltar los chips.
 */
export function serviciosCoincidentes(proveedor: ProveedorMatch, ctx: ContextoCard): string[] {
  const elegidos = (ctx.servicios ?? []).map((s) => s.trim()).filter(Boolean);
  if (elegidos.length === 0) return [];
  const textos = [...new Set([
    ...(proveedor.servicios ?? []),
    ...(proveedor.oficioPrincipal ? [proveedor.oficioPrincipal] : []),
    ...proveedor.serviciosEspecificos,
  ].filter(Boolean))];
  return elegidos.filter((e) => textos.some((t) => matchTexto(t, e) || matchTexto(e, t)));
}

export function matchingOficios(proveedor: ProveedorMatch, ctx: ContextoCard): string[] {
  if (!contextoActivo(ctx)) return [];
  const oficios = [...new Set([...(proveedor.servicios ?? []), ...(proveedor.oficioPrincipal ? [proveedor.oficioPrincipal] : [])].filter(Boolean))];
  const matching = oficios.filter((o) => matchCatalogo(o, ctx));
  const slug = (ctx.categoria ?? "").trim();
  const info = infoCategoria(ctx);
  if (slug && info && oficios.some((o) => normalizar(o) === normalizar(info.sub.nombre))) {
    return [info.sub.nombre, ...matching.filter((x) => x !== info.sub.nombre)];
  }
  return matching;
}

export function matchServicio(servicio: string, proveedor: ProveedorMatch, ctx: ContextoCard): boolean {
  return matchCatalogo(servicio, ctx);
}

export function matchingServicios(proveedor: ProveedorMatch, ctx: ContextoCard): string[] {
  if (!contextoActivo(ctx)) return [];
  return proveedor.serviciosEspecificos.filter((s) => matchServicio(s, proveedor, ctx));
}

export function matchingOficioPrincipal(proveedor: ProveedorMatch, ctx: ContextoCard): boolean {
  if (!proveedor.oficioPrincipal || !contextoActivo(ctx)) return false;
  return matchingOficios(proveedor, ctx).some((x) => normalizar(x) === normalizar(proveedor.oficioPrincipal!));
}

export function matchFirst<T>(items: T[], match: (x: T) => boolean): { relevantes: T[]; restantes: T[]; ordenados: T[] } {
  const relevantes: T[] = []; const restantes: T[] = [];
  for (const x of items) (match(x) ? relevantes : restantes).push(x);
  return { relevantes, restantes, ordenados: [...relevantes, ...restantes] };
}

export function matchingServicioDetallado(proveedor: ProveedorMatch, ctx: ContextoCard): ServicioDetallado | null {
  const matchingNames = matchingServicios(proveedor, ctx).map(normalizar);
  if (matchingNames.length === 0) return null;
  return (proveedor.serviciosDetallados ?? []).find((d) => matchingNames.includes(normalizar(d.nombre))) ?? null;
}

export function matchingDescripcion(proveedor: ProveedorMatch, ctx: ContextoCard): string | null {
  if (!contextoActivo(ctx)) return null; // sin contexto, `TarjetaResultado` usa `descripcion` general
  return matchingServicioDetallado(proveedor, ctx)?.descripcion?.trim() || null;
}

export function categoriaCard(proveedor: ProveedorMatch, ctx: ContextoCard, categoriaPrincipal: string | null): string | null {
  if (!contextoActivo(ctx)) return categoriaPrincipal;
  const info = infoCategoria(ctx);
  if (info) return info.sub.nombre;
  const matching = matchingOficios(proveedor, ctx);
  if (matching.length > 0) return matching[0]!;
  return matchingServicioDetallado(proveedor, ctx)?.oficio ?? null;
}

export function matchScore(proveedor: ProveedorMatch, ctx: ContextoCard): number {
  if (!contextoActivo(ctx)) return 0;
  const matchingS = matchingServicios(proveedor, ctx).length;
  const matchingO = matchingOficios(proveedor, ctx).length;
  const totalS = proveedor.serviciosEspecificos.length;
  const totalO = proveedor.servicios?.length ?? 0;
  const volumen = totalS + totalO;
  const matchCount = matchingS + matchingO;
  const proporcionTotal = matchCount / Math.max(volumen, 1);
  const proporcionServicios = matchingS / Math.max(totalS, 1);
  const especialista = matchingO <= 1 && totalO <= 1 ? 12 : proporcionTotal >= 0.5 ? 8 : proporcionTotal >= 0.25 ? 4 : 0;
  // Cada servicio marcado en el buscador que cumple pesa más que el resto: ordena 3/3, 2/3, 1/3.
  return (matchingOficioPrincipal(proveedor, ctx) ? 40 : 0) + (matchingO > 0 ? 20 : 0) + matchingS * 8 + proporcionTotal * 30 + proporcionServicios * 20 + especialista + serviciosCoincidentes(proveedor, ctx).length * 100;
}

export function ordenarPorContexto<T>(items: T[], proveedorDe: (x: T) => ProveedorMatch, ctx: ContextoCard, orden?: string | null): T[] {
  if (!contextoActivo(ctx) || (orden && orden !== "relevancia")) return items;
  const original = new Map(items.map((x, i) => [x, i]));
  return matchFirst(items, (x) => matchScore(proveedorDe(x), ctx) > 0).ordenados.sort((a, b) => {
    const sa = matchScore(proveedorDe(a), ctx); const sb = matchScore(proveedorDe(b), ctx);
    return sa !== sb ? sb - sa : (original.get(a) ?? 0) - (original.get(b) ?? 0);
  });
}
