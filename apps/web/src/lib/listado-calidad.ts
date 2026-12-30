/**
 * P2 · Calidad, ranking y agrupación del listado de resultados (CU-01).
 * Código puro y reutilizable por `/proveedores`, `/api/v1` y las pruebas; no lee la base
 * ni expone datos privados (regla 1). Ordena calidad antes que volumen de servicios.
 */
import { normalizar, type ContextoCard } from "@/lib/contexto-proveedores";

/** Señales públicas de calidad de un perfil (sin documento, dirección ni datos privados). */
export type CalidadProveedor = {
  verificado: boolean;
  /** Foto de perfil real o foto de trabajos publicada (no la silueta genérica por oficio). */
  conFotoReal: boolean;
  promedio: number;
  totalResenas: number;
  descripcion: string | null;
  completitud: number;
};

export type ServicioCalidad = {
  id: number;
  nombre: string;
  descripcion: string | null;
  oficio: string | null;
  /** null = «A convenir». */
  precioDesde: number | null;
  proveedor: { slug: string } & CalidadProveedor;
};

export type ProveedorCalidad = { slug: string } & CalidadProveedor;

/** Confianza visible: 2 por identidad verificada + 1 por foto real o portafolio cargado. */
export function nivelConfianza(p: CalidadProveedor): number {
  return (p.verificado ? 2 : 0) + (p.conFotoReal ? 1 : 0);
}

/** Tiene tarifa numérica publicada (no «A convenir» ni «Visita a convenir»). */
export function conTarifaClara(precioDesde: number | null | undefined): boolean {
  return typeof precioDesde === "number" && Number.isFinite(precioDesde) && precioDesde > 0;
}

/** Reseñas, calificación y descripciones completas; el volumen de servicios no suma. */
export function puntuacionReputacion(p: CalidadProveedor, descripcionServicio?: string | null): number {
  const calificacion = Math.min(Math.max(p.promedio, 0), 5) * 10;
  const resenas = Math.min(Math.max(p.totalResenas, 0), 20) * 2;
  const texto = descripcionServicio?.trim() ? 6 : 0;
  const presentacion = p.descripcion?.trim() ? 6 : 0;
  return calificacion + resenas + texto + presentacion;
}

/** Coincidencia contextual del servicio con lo que buscó la persona (sin primar cantidad de servicios). */
export function coincideContexto(s: Pick<ServicioCalidad, "nombre" | "oficio" | "descripcion">, ctx?: ContextoCard): boolean {
  if (!ctx) return false;
  const terminos = [ctx.q, ctx.categoriaNombre, ctx.categoria, ...(ctx.servicios ?? [])]
    .map((t) => normalizar((t ?? "").trim().replace(/-/g, " ")))
    .filter((t) => t.length >= 3);
  if (terminos.length === 0) return false;
  const texto = normalizar(`${s.nombre} ${s.oficio ?? ""} ${s.descripcion ?? ""}`);
  return terminos.some((t) => texto.includes(t) || t.includes(texto));
}

/**
 * Orden por defecto (relevancia):
 * 1) perfil verificado y con foto real/portafolio, 2) tarifa numérica, 3) reseñas y descripción,
 * 4) coincidencia con la búsqueda y mejor tarifa; perfiles incompletos o sin precio al final.
 */
export function compararServiciosPorCalidad(a: ServicioCalidad, b: ServicioCalidad, ctx?: ContextoCard): number {
  return (
    nivelConfianza(b.proveedor) - nivelConfianza(a.proveedor) ||
    Number(conTarifaClara(b.precioDesde)) - Number(conTarifaClara(a.precioDesde)) ||
    Number(coincideContexto(b, ctx)) - Number(coincideContexto(a, ctx)) ||
    puntuacionReputacion(b.proveedor, b.descripcion) - puntuacionReputacion(a.proveedor, a.descripcion) ||
    (a.precioDesde ?? Number.MAX_SAFE_INTEGER) - (b.precioDesde ?? Number.MAX_SAFE_INTEGER) ||
    b.proveedor.completitud - a.proveedor.completitud ||
    a.id - b.id
  );
}

/** Mismo criterio para la vista «por proveedores»: la entrada conserva el orden de relevancia como desempate. */
export function compararProveedoresPorCalidad(a: CalidadProveedor, b: CalidadProveedor): number {
  return (
    nivelConfianza(b) - nivelConfianza(a) ||
    puntuacionReputacion(b) - puntuacionReputacion(a) ||
    b.completitud - a.completitud
  );
}

export function ordenarServiciosPorCalidad<T extends ServicioCalidad>(items: T[], ctx?: ContextoCard): T[] {
  // Copia y orden estable: a igual calidad conserva el orden previo del listado.
  return [...items].sort((a, b) => compararServiciosPorCalidad(a, b, ctx));
}

export function ordenarProveedoresPorCalidad<T>(items: T[], calidadDe: (x: T) => CalidadProveedor = (x) => x as unknown as CalidadProveedor): T[] {
  return [...items].sort((a, b) => compararProveedoresPorCalidad(calidadDe(a), calidadDe(b)));
}

/**
 * Una sola tarjeta por proveedor, la mejor ya ordenada (relevancia y calidad), y cuántos
 * servicios más tiene ese proveedor dentro de los filtros actuales (`Ver X servicios más`).
 */
export function deduplicarPorProveedor<T extends ServicioCalidad & { serviciosMas?: number }>(items: T[]): T[] {
  const totales = new Map<string, number>();
  for (const s of items) totales.set(s.proveedor.slug, (totales.get(s.proveedor.slug) ?? 0) + 1);
  const vistos = new Set<string>();
  const salida: T[] = [];
  for (const s of items) {
    const slug = s.proveedor.slug;
    if (vistos.has(slug)) continue;
    vistos.add(slug);
    salida.push({ ...s, serviciosMas: Math.max(0, (totales.get(slug) ?? 1) - 1) });
  }
  return salida;
}

/** Prepara la vista por defecto: ordena por calidad y agrupa por proveedor. */
export function prepararListadoServicios<T extends ServicioCalidad & { serviciosMas?: number }>(items: T[], ctx?: ContextoCard): T[] {
  return deduplicarPorProveedor(ordenarServiciosPorCalidad(items, ctx));
}
