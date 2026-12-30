/**
 * P2 · Datos de muestra SOLO para ver el diseño de las tarjetas de /proveedores en desarrollo (`/proveedores?demo=1`).
 * No toca la base (en local es la de producción) y no se activa en producción. No son proveedores reales.
 */
import { subcategoriaPorSlug } from "@las3b/shared";
import { normalizarTexto, tokensBase } from "@/lib/busqueda-texto";
import type { ContextoCard } from "@/lib/contexto-proveedores";
import { ordenarProveedoresPorCalidad, ordenarServiciosPorCalidad, prepararListadoServicios, type CalidadProveedor } from "@/lib/listado-calidad";
import { nivelDePerfil } from "@/lib/nivel";
import type { ResultadoBusqueda, ResultadoServicio } from "@/lib/busqueda";

const de = (lista: readonly string[], n: number) => lista[n % lista.length] ?? "";

/**
 * ¿Se muestran las tarjetas de muestra? `?demo=1` solo fuera de producción; en producción nunca,
 * ni con el parámetro. En desarrollo sin base de datos se activa sola para no dejar la página vacía.
 */
export function modoDemo(param: string | undefined, enDesarrollo: boolean, hayBase: boolean): boolean {
  return enDesarrollo && param !== "0" && (param === "1" || !hayBase);
}

/** Teléfono ficticio de la vista de muestra: el botón «Llamar» también se prueba en `?demo=1`. */
export const TELEFONO_DEMO = "tel:+573000000000";

/** `tel:` por slug para las tarjetas de muestra; nunca son números reales. */
export const telefonosDemo = (slugs: string[]): Record<string, string> =>
  Object.fromEntries([...new Set(slugs)].map((slug) => [slug, TELEFONO_DEMO]));

const MUESTRA = [
  { oficio: "Plomería", servicio: "Reparación de fugas", detalle: "Incluye revisión de tuberías y llaves", precio: 60000, unidad: "visita" },
  { oficio: "Electricidad", servicio: "Instalación de tomacorrientes", detalle: "Certificada, con garantía de 3 meses", precio: 45000, unidad: "trabajo" },
  { oficio: "Aseo y limpieza", servicio: "Lavado de muebles", detalle: "Limpieza, desinfección y desodorización", precio: null, unidad: "trabajo" },
  { oficio: "Pisos", servicio: "Piso laminado", detalle: "Decapado y brillado", precio: 10000, unidad: "metro2" },
  { oficio: "Idiomas", servicio: "Clases de inglés", detalle: "Para niños y adultos, virtual o presencial", precio: 100000, unidad: "clase" },
  { oficio: "Construcción y remodelación", servicio: "Remodelación de cocina", detalle: "Albañilería, cerámica y acabados", precio: null, unidad: "trabajo" },
  { oficio: "Pintura", servicio: "Pintura de apartamento", detalle: "Estuco, vinilo y acabados", precio: 25000, unidad: "metro2" },
  { oficio: "Transporte y mudanzas", servicio: "Mudanza dentro de Bogotá", detalle: "Camión, ayudantes y embalaje", precio: 180000, unidad: "trayecto" },
  { oficio: "Mensajería", servicio: "Encomiendas y paquetes", detalle: "Documentos, encomiendas y paquetes; nunca personas", precio: null, unidad: "trayecto" },
] as const;

const NOMBRES = [
  "Rubén Mantenimientos", "Sergio Zapata", "Fabio Medina Arreglos", "Lucía Hogar Limpio",
  "Hernán Eléctricos", "Camila Pinturas", "Andrés Mudanzas Bogotá", "Doña Marta Aseo",
  "Jorge Obras y Remodelaciones", "Mario Cerámica y Pisos", "Claudia Diseño Interior", "Wilson Plomería Express",
  "Nataly Limpieza Profunda", "Óscar Instalaciones", "Paola Pintora de Hogar", "Ricardo Albañilería",
  "Diana Clases de Inglés", "Felipe Mudanzas Seguras", "Mónica Acabados y Estuco", "Javier Electricista 24h",
  "Sandra Aseo de Apartamentos", "Alberto Maestro de Obra", "Lorena Encomiendas", "Esteban Remodela Bogotá",
];
const ZONAS = ["Suba", "Chapinero", "Usaquén", "Kennedy", "Teusaquillo", "Engativá", "Fontibón", "Barrios Unidos"];

/** Calidad determinista de muestra: mezcla perfiles verificados, con foto, con y sin tarifa. */
function calidadDemo(n: number): CalidadProveedor {
  return {
    verificado: n % 4 !== 1,
    conFotoReal: n % 3 !== 2,
    promedio: Number((3.8 + (n % 12) / 10).toFixed(1)),
    totalResenas: (n * 7) % 23,
    descripcion: MUESTRA[n % MUESTRA.length]!.detalle ?? null,
    completitud: 40 + (n % 61),
  };
}

export function servicioDemo(n: number): ResultadoServicio {
  const m = MUESTRA[n % MUESTRA.length]!;
  const slug = `demo-${n % NOMBRES.length}`;
  const calidad = calidadDemo(n);
  // La mayoría de los oficios de muestra publican tarifa; «A convenir» queda para probar el ranking.
  const precio = m.precio ?? (n % 3 === 0 ? null : 85_000 + (n % 5) * 15_000);
  return {
    id: -(n + 1), nombre: m.servicio, descripcion: m.detalle, oficio: m.oficio, precioDesde: precio, unidad: m.unidad,
    proveedor: { slug, nombre: de(NOMBRES, n), nivel: nivelDePerfil(calidad.completitud), fotoPerfil: null, ...calidad },
  };
}

export function proveedorDemo(n: number): ResultadoBusqueda {
  const m = MUESTRA[n % MUESTRA.length]!;
  const calidad = calidadDemo(n);
  const precio = m.precio ?? (n % 3 === 0 ? null : 85_000 + (n % 5) * 15_000);
  return {
    slug: `demo-${n % NOMBRES.length}`, nombre: de(NOMBRES, n),
    servicios: [m.oficio],
    localidades: [de(ZONAS, n), de(ZONAS, n + 2)],
    promedio: calidad.promedio, totalResenas: calidad.totalResenas, nivel: nivelDePerfil(calidad.completitud),
    insignias: calidad.verificado ? [{ clave: "verificado", nombre: "Identidad verificada" }] : [],
    precioDesde: precio, atiendeUrgencias: n % 4 === 0, disponible24h: n % 5 === 0,
    precioVisita: m.unidad === "visita" ? precio : null, visitaAConvenir: n % 3 === 1, fotoPerfil: null,
    serviciosOfrecidos: [m.oficio], serviciosEspecificos: [m.servicio], serviciosDetallados: [{ nombre: m.servicio, descripcion: m.detalle ?? null, oficio: m.oficio }], oficioPrincipal: m.oficio, descripcion: calidad.descripcion,
  };
}

/** 90 servicios de muestra de 24 proveedores distintos (10 por oficio, para probar lotes y agrupación). */
export const TOTAL_DEMO = 90;
export const serviciosDemo = (mostrar: number) => Array.from({ length: Math.min(mostrar, TOTAL_DEMO) }, (_, i) => servicioDemo(i));
export const proveedoresDemo = (mostrar: number) => Array.from({ length: Math.min(mostrar, TOTAL_DEMO) }, (_, i) => proveedorDemo(i));

export type FiltroDemo = {
  q?: string | null;
  categoria?: string | null;
  categoriaNombre?: string | null;
  servicios?: string[] | null;
  orden?: string | null;
  /** Contexto ya construido (opcional; si no, se arma con los campos anteriores). */
  contexto?: ContextoCard;
};

/** Arma el contexto de coincidencia para el ranking de las tarjetas de muestra. */
function contextoDe(f: FiltroDemo): ContextoCard {
  return f.contexto ?? { q: f.q ?? null, categoria: f.categoria ?? null, categoriaNombre: f.categoriaNombre ?? null, servicios: f.servicios ?? [] };
}

function nombresCategoria(categoria?: string | null): string[] {
  if (!categoria) return [];
  return categoria.split(",").map((s) => subcategoriaPorSlug(s.trim())?.sub.nombre ?? s.trim().replace(/-/g, " ")).filter(Boolean);
}

function pasaFiltro(texto: string, f: FiltroDemo): boolean {
  const cats = nombresCategoria(f.categoria);
  const t = normalizarTexto(texto);
  if (cats.length > 0 && !cats.some((c) => t.includes(normalizarTexto(c)))) return false;
  const tokens = tokensBase(f.q ?? "");
  if (tokens.length > 0 && !tokens.some((tok) => t.includes(tok))) return false;
  return true;
}

/** Igual que `buscarServicios` en modo agrupado, pero sin tocar la base: sirve para validar el diseño. */
export function listadoDemoServicios(f: FiltroDemo, mostrar: number): { items: ResultadoServicio[]; total: number } {
  const base = serviciosDemo(TOTAL_DEMO).filter((s) => pasaFiltro(`${s.nombre} ${s.oficio ?? ""} ${s.descripcion ?? ""}`, f));
  if ((f.orden ?? "relevancia") !== "relevancia") {
    return { items: base.slice(0, Math.min(mostrar, 240)), total: base.length };
  }
  const agrupados = prepararListadoServicios(base, contextoDe(f));
  return {
    items: agrupados.slice(0, Math.min(mostrar, 240)),
    total: new Set(agrupados.map((s) => s.proveedor.slug)).size,
  };
}

/** Calidad determinista de un proveedor de muestra a partir de su slug `demo-N` (coincide con su primera tarjeta). */
export function calidadDemoPorSlug(slug: string): CalidadProveedor {
  const n = Number(slug.replace("demo-", "")) || 0;
  return calidadDemo(n);
}

/** Igual que `buscarProveedores`, pero sin tocar la base. */
export function listadoDemoProveedores(f: FiltroDemo, mostrar: number): { items: ResultadoBusqueda[]; total: number } {
  const filtrados = proveedoresDemo(TOTAL_DEMO).filter((p) => pasaFiltro(`${p.nombre} ${p.serviciosOfrecidos.join(" ")} ${p.descripcion ?? ""}`, f));
  // El generador repite proveedor por índice de servicio: la vista de proveedores muestra uno solo por slug.
  const unicos = new Map<string, ResultadoBusqueda>();
  for (const p of filtrados) if (!unicos.has(p.slug)) unicos.set(p.slug, p);
  const base = [...unicos.values()];
  const calidadPorSlug = new Map(base.map((p) => [p.slug, calidadDemoPorSlug(p.slug)]));
  const items = (f.orden ?? "relevancia") === "relevancia"
    ? ordenarProveedoresPorCalidad(base, (p) => calidadPorSlug.get(p.slug)!)
    : base;
  return { items: items.slice(0, Math.min(mostrar, 240)), total: items.length };
}
