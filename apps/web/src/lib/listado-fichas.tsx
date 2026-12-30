/**
 * P2 · Fichas del listado de /proveedores (CU-01): lote inicial y lotes sucesivos de «Ver más resultados».
 * Lo comparten la página (SSR) y la Server Action, para que el ranking, la agrupación por proveedor,
 * el conteo real y los teléfonos (solo servidor, nunca en la API) sean idénticos en todos los lotes.
 */
import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { rutaPrincipalProveedor, rutaProveedor } from "@las3b/shared";
import { BannerProveedores } from "@/components/BannerProveedores";
import { TarjetaResultado } from "@/components/TarjetaResultado";
import { TarjetaServicio } from "@/components/TarjetaServicio";
import {
  buscarProveedores,
  buscarServicios,
  filtrosDesdeParams,
  type PaginaResultados,
  type PaginaServicios,
  type ResultadoBusqueda,
  type ResultadoServicio,
} from "@/lib/busqueda";
import type { ContextoCard } from "@/lib/contexto-proveedores";
import { listadoDemoProveedores, listadoDemoServicios, telefonosDemo } from "@/lib/demo-listado";
import { COOKIE_SOLICITUD, obtenerSolicitud } from "@/lib/solicitudes";
import { telefonosPorSlugs } from "@/lib/telefonos";
import { CADA_PROMOCION, intercalarPromocion } from "@/lib/promocion-listado";
import { listaCompletaDe, paramsDeFiltros, type FiltrosUrl } from "@/lib/listado-filtros";

export type { FiltrosUrl };

export type ElementoLista = { nombre: string; ruta: string };

export type LoteListado = {
  fichas: ReactNode[];
  /** Tarjetas reales devueltas en este lote (sin contar el banner promocional). */
  cantidad: number;
  /** Total real de resultados: proveedores distintos cuando la vista está agrupada. */
  total: number;
  categoriaNombre: string | null;
  relacionadoCon: string | null;
  /** URLs públicas del lote para el JSON-LD ItemList (sin teléfonos ni datos privados). */
  elementos: ElementoLista[];
};

/** Respuesta de la acción de «Ver más»: un lote o un error para que el cliente ofrezca reintentar. */
export type ResultadoMas = LoteListado | { error: true };

const LOTE_VACIO: LoteListado = {
  fichas: [],
  cantidad: 0,
  total: 0,
  categoriaNombre: null,
  relacionadoCon: null,
  elementos: [],
};

/**
 * Trae las tarjetas del rango `[desde, hasta)` ya ordenadas y agrupadas, con sus teléfonos
 * públicos resueltos en servidor y el banner promocional en su posición global.
 * Lanza si la base no responde: la página y la acción deciden cómo mostrar el error.
 */
export async function fichasResultados(filtros: FiltrosUrl, hasta: number, desde = 0): Promise<LoteListado> {
  const listaCompleta = listaCompletaDe(filtros);
  const porServicios = filtros.vista === "servicios" && filtros.ubic !== "exacta";
  const agrupado = porServicios && (filtros.orden ?? "relevancia") === "relevancia";
  const contexto: ContextoCard = { q: filtros.q ?? null, categoria: filtros.categoria ?? null, servicios: filtros.servicios };

  if (filtros.demo) {
    return fichasDemo(filtros, { ...contexto, orden: filtros.orden }, hasta, desde, porServicios, listaCompleta);
  }

  const params = paramsDeFiltros(filtros);
  const f = filtrosDesdeParams(params);
  let punto;
  if (filtros.ubic === "exacta" && filtros.solicitud) {
    const id = (await cookies()).get(COOKIE_SOLICITUD)?.value;
    const solicitud = id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) ? await obtenerSolicitud(id) : null;
    punto = solicitud?.punto ?? undefined;
  }

  if (porServicios) {
    const resultado: PaginaServicios = await buscarServicios({ ...f, mostrar: hasta, agruparPorProveedor: agrupado });
    const lote = resultado.items.slice(desde, hasta);
    const telefonos = await telefonosPorSlugs(lote.map((s) => s.proveedor.slug)).catch((): Record<string, string> => ({}));
    const tarjetas = lote.map((s) => (
      <TarjetaServicio key={s.id} s={s} telefono={telefonos[s.proveedor.slug]} origen="listado" />
    ));
    const elementos = lote.map((s) => ({
      nombre: `${s.nombre} · ${s.proveedor.nombre}`,
      ruta: rutaProveedor(s.proveedor.slug, s.oficio ?? undefined),
    }));
    return conPromocion(
      { ...LOTE_VACIO, total: resultado.total, categoriaNombre: resultado.categoriaNombre, relacionadoCon: resultado.relacionadoCon ?? null, elementos },
      tarjetas,
      desde,
      listaCompleta,
    );
  }

  const resultado: PaginaResultados = await buscarProveedores({ ...f, mostrar: hasta, punto });
  const lote = resultado.items.slice(desde, hasta);
  const telefonos = await telefonosPorSlugs(lote.map((r) => r.slug)).catch((): Record<string, string> => ({}));
  const tarjetas = lote.map((r) => (
    <TarjetaResultado
      key={r.slug}
      r={r}
      telefono={telefonos[r.slug]}
      origen="listado"
      contexto={{ ...contexto, categoriaNombre: resultado.categoriaNombre }}
    />
  ));
  const elementos = lote.map((r) => ({
    nombre: r.nombre,
    ruta: rutaPrincipalProveedor(r.slug, r.servicios, r.oficioPrincipal),
  }));
  return conPromocion(
    { ...LOTE_VACIO, total: resultado.total, categoriaNombre: resultado.categoriaNombre, elementos },
    tarjetas,
    desde,
    listaCompleta,
  );
}

/** Rama de muestra (`?demo=1`, solo desarrollo): mismo orden y agrupación, sin base ni teléfonos reales. */
function fichasDemo(
  filtros: FiltrosUrl,
  filtroDemo: { q?: string | null; categoria?: string | null; servicios?: string[] | null; orden?: string | null },
  hasta: number,
  desde: number,
  porServicios: boolean,
  listaCompleta: boolean,
): LoteListado {
  if (porServicios) {
    const r = listadoDemoServicios(filtroDemo, hasta);
    const lote: ResultadoServicio[] = r.items.slice(desde, hasta);
    const telefonos = telefonosDemo(lote.map((s) => s.proveedor.slug));
    const tarjetas = lote.map((s) => <TarjetaServicio key={s.id} s={s} telefono={telefonos[s.proveedor.slug]} origen="listado" />);
    const elementos = lote.map((s) => ({
      nombre: `${s.nombre} · ${s.proveedor.nombre}`,
      ruta: rutaProveedor(s.proveedor.slug, s.oficio ?? undefined),
    }));
    return conPromocion({ ...LOTE_VACIO, total: r.total, elementos }, tarjetas, desde, listaCompleta);
  }

  const r = listadoDemoProveedores(filtroDemo, hasta);
  const lote: ResultadoBusqueda[] = r.items.slice(desde, hasta);
  const telefonos = telefonosDemo(lote.map((p) => p.slug));
  const tarjetas = lote.map((p) => (
    <TarjetaResultado key={p.slug} r={p} telefono={telefonos[p.slug]} origen="listado" contexto={{ q: filtros.q ?? null, categoria: filtros.categoria ?? null, servicios: filtros.servicios }} />
  ));
  const elementos = lote.map((p) => ({
    nombre: p.nombre,
    ruta: rutaPrincipalProveedor(p.slug, p.servicios, p.oficioPrincipal),
  }));
  return conPromocion({ ...LOTE_VACIO, total: r.total, elementos }, tarjetas, desde, listaCompleta);
}

/**
 * Inserta el banner promocional después de cada bloque de `CADA_PROMOCION` tarjetas reales,
 * contando desde el inicio global del listado (así los lotes sucesivos conservan la posición).
 * Solo en la lista completa: con búsqueda o filtros el listado se deja limpio.
 */
function conPromocion(base: LoteListado, tarjetas: ReactNode[], desde: number, listaCompleta: boolean): LoteListado {
  if (!listaCompleta) return { ...base, fichas: tarjetas, cantidad: tarjetas.length };
  const fichas = intercalarPromocion(
    tarjetas,
    (indiceGlobal) => <BannerProveedores key={`banner-${indiceGlobal + 1}`} />,
    CADA_PROMOCION,
    desde,
  );
  return { ...base, fichas, cantidad: tarjetas.length };
}
