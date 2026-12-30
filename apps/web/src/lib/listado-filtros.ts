/**
 * P2 · Contrato serializable de los filtros de /proveedores (CU-01).
 * Es código puro y seguro para el cliente: lo comparten la página (SSR), la Server Action
 * de «Ver más resultados» y el componente que carga lotes, para que la URL y la acción
 * construyan exactamente los mismos parámetros. No importa `next/headers`, base ni servidor.
 */
import type { InsigniaFiltro, Orden } from "@/lib/filtros";

/** Parámetros serializables de /proveedores (los que viajan a la acción de «Ver más resultados»). */
export type FiltrosUrl = {
  q?: string;
  localidad?: string;
  categoria?: string;
  orden?: Orden;
  servicios: string[];
  insignias: InsigniaFiltro[];
  cal?: string;
  visita?: string;
  hoy?: boolean;
  h24?: boolean;
  tambien: string[];
  vista: "servicios" | "proveedores";
  ubic?: "exacta";
  solicitud?: boolean;
  demo?: boolean;
};

/** Convierte los filtros del listado en la query string canónica de /proveedores. */
export function paramsDeFiltros(f: FiltrosUrl): URLSearchParams {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.localidad) p.set("localidad", f.localidad);
  if (f.categoria) p.set("categoria", f.categoria);
  if (f.orden) p.set("orden", f.orden);
  for (const s of f.servicios) p.append("servicio", s);
  for (const i of f.insignias) p.append("insignia", i);
  if (f.cal && f.cal !== "0") p.set("cal", f.cal);
  if (f.visita) p.set("visita", f.visita);
  if (f.hoy) p.set("hoy", "1");
  if (f.h24) p.set("h24", "1");
  for (const t of f.tambien) p.append("tambien", t);
  if (f.vista) p.set("vista", f.vista);
  if (f.ubic) p.set("ubic", f.ubic);
  if (f.solicitud) p.set("solicitud", "1");
  if (f.demo) p.set("demo", "1");
  return p;
}

/** Lista completa sin búsqueda ni filtros (la única que lleva banners promocionales y JSON-LD de lista). */
export function listaCompletaDe(f: FiltrosUrl): boolean {
  return !(
    f.q || f.localidad || f.categoria || f.orden || f.servicios.length || f.insignias.length ||
    (f.cal && f.cal !== "0") || f.visita || f.hoy || f.h24 || f.tambien.length ||
    f.ubic || f.solicitud
  );
}
