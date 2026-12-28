/**
 * P2 · Filtros de la búsqueda (CU-01): constantes, textos y lectura de parámetros de la URL.
 * Es código puro (sin base de datos): lo usan el servidor, la API de conteo y el panel de filtros del navegador.
 */
import { TODAS_LAS_SUBCATEGORIAS, categoriaPorSlug } from "@las3b/shared";

export const INSIGNIAS_FILTRO = ["verificado", "formalizado", "certificado", "apto_menores"] as const;
export type InsigniaFiltro = (typeof INSIGNIAS_FILTRO)[number];

/** `relevancia` es el orden por defecto (nivel del perfil y luego reseñas); `calificacion` solo se ofrece con proveedores de 3+ reseñas. */
// `recientes` = más recientes (proveedores.createdAt / servicio más nuevo); solo se ofrecen `calificacion`/`resenas` con datos reales (`RESENAS_MINIMAS`).
export const ORDENES = ["relevancia", "recientes", "calificacion", "resenas", "precio"] as const;
export type Orden = (typeof ORDENES)[number];

/** Topes del filtro «Precio de la visita» (COP). Para cambiarlos basta editar esta lista: la interfaz se arma sola. */
export const TOPES_VISITA: readonly number[] = [50_000, 100_000, 150_000];

export const ETIQUETA_INSIGNIA: Record<InsigniaFiltro, string> = {
  verificado: "Identidad verificada",
  formalizado: "Con RUT",
  certificado: "Con certificado o curso",
  apto_menores: "Verificado para trabajar con niños",
};

/** Explicación de una línea de cada insignia (ícono «i» del panel). */
export const EXPLICACION_INSIGNIA: Record<InsigniaFiltro, string> = {
  verificado: "Revisamos su documento de identidad y su WhatsApp antes de publicarlo.",
  formalizado: "Tiene su RUT verificado por el equipo.",
  certificado: "Subió una matrícula, certificación o curso de su oficio y el equipo lo revisó.",
  apto_menores: "Presentó la autorización y la verificación de antecedentes de la Ley 1918 para trabajar con niños. Dura 6 meses.",
};

export type CalificacionFiltro = "0" | "4" | "4.5";
/** «convenir» = proveedores que marcaron visita_a_convenir; un número = tope de la visita publicada. */
export type VisitaFiltro = "" | "convenir" | `${number}`;

export const pesos = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
export const etiquetaTope = (tope: number) => `Hasta ${pesos.format(tope)}`;

/** El chip «Verificado para trabajar con niños» solo aplica en sectores educativos: Clases y refuerzo y Recreacionistas lo tienen siempre; en el nuevo sector de Cursos y capacitaciones aplica solo a los oficios que lo exigen (p. ej. refuerzo escolar). */
export function aplicaNinos(categoria: string | undefined): boolean {
  if (!categoria) return false;
  if (categoria === "clases-y-refuerzo") return true;
  if (categoria === "recreacionistas") return true;
  const oficio = TODAS_LAS_SUBCATEGORIAS.find(({ sub }) => sub.slug === categoria);
  const sector = oficio?.padre.slug;
  if (sector === "clases-y-refuerzo") return true;
  if (sector === "cursos-y-capacitaciones") return oficio?.sub.exigeInsigniaMenores ?? false;
  return false;
}

/** Reseñas verificadas mínimas para mostrar «Calificación» y «Mejor calificados». */
export const RESENAS_MINIMAS = 3;

/** Cuántos proveedores tiene cada opción del panel dentro de la búsqueda actual (sin los demás filtros). */
export type ConteosFiltros = {
  insignias: Record<InsigniaFiltro, number>;
  hoy: number;
  h24: number;
  /** Clave = tope en COP o «convenir». */
  visita: Record<string, number>;
  /** Proveedores con RESENAS_MINIMAS o más reseñas. */
  conResenas: number;
  cal4: number;
  cal45: number;
};

export type ValoresFiltros = {
  insignias: InsigniaFiltro[];
  cal: CalificacionFiltro;
  visita: VisitaFiltro;
  hoy: boolean;
  h24: boolean;
  tambien: string[];
};

export const FILTROS_VACIOS: ValoresFiltros = { insignias: [], cal: "0", visita: "", hoy: false, h24: false, tambien: [] };

/** Lee de los parámetros de la URL solo los filtros del panel (no la consulta ni la localidad base). */
export function valoresDesdeParams(p: URLSearchParams): ValoresFiltros {
  const insignias = p.getAll("insignia").filter((i): i is InsigniaFiltro => (INSIGNIAS_FILTRO as readonly string[]).includes(i));
  const cal = p.get("cal");
  const visitaCruda = p.get("visita") ?? "";
  const visita: VisitaFiltro = visitaCruda === "convenir" ? "convenir" : TOPES_VISITA.includes(Number(visitaCruda)) ? (visitaCruda as VisitaFiltro) : "";
  return {
    insignias: [...new Set(insignias)],
    cal: cal === "4" || cal === "4.5" ? cal : "0",
    visita,
    hoy: p.get("hoy") === "1",
    h24: p.get("h24") === "1",
    tambien: p.getAll("tambien"),
  };
}

/** Escribe los filtros del panel en unos parámetros de URL (los vacíos no se escriben). */
export function paramsDesdeValores(v: ValoresFiltros, base?: URLSearchParams): URLSearchParams {
  const p = new URLSearchParams(base);
  for (const k of ["insignia", "cal", "visita", "hoy", "h24", "tambien", "pagina"]) p.delete(k);
  for (const i of v.insignias) p.append("insignia", i);
  if (v.cal !== "0") p.set("cal", v.cal);
  if (v.visita) p.set("visita", v.visita);
  if (v.hoy) p.set("hoy", "1");
  if (v.h24) p.set("h24", "1");
  for (const t of v.tambien) p.append("tambien", t);
  return p;
}

/** Parámetros del panel con la ubicación elegida en la hoja móvil (sin perder búsqueda ni filtros). */
export function paramsConLocalidad(v: ValoresFiltros, base: URLSearchParams | string, localidad: string): URLSearchParams {
  const p = paramsDesdeValores(v, new URLSearchParams(base));
  p.delete("mostrar");
  if (localidad) p.set("localidad", localidad);
  else p.delete("localidad");
  return p;
}

/** Valores especiales del selector combinado «Ordenar» de `/proveedores` para cambiar de vista. */
export const VISTA_SERVICIOS = "vista:servicios";
export const VISTA_PROVEEDORES = "vista:proveedores";

/**
 * Aplica una elección del selector «Ordenar» conservando los filtros actuales:
 * `Proveedores` cambia la vista; `Servicios` o cualquier criterio de orden vuelven a la vista de servicios.
 */
export function paramsSelectorOrden(base: URLSearchParams | string, valor: string): URLSearchParams {
  const p = new URLSearchParams(base);
  p.delete("pagina");
  p.delete("mostrar");
  if (valor === VISTA_PROVEEDORES) {
    p.set("vista", "proveedores");
    p.delete("orden");
  } else if (valor === VISTA_SERVICIOS) {
    p.delete("vista");
    p.delete("orden");
  } else {
    // Un criterio de orden de servicios restaura esa vista sin romper los filtros.
    p.delete("vista");
    if (valor === "relevancia") p.delete("orden");
    else p.set("orden", valor);
  }
  return p;
}
