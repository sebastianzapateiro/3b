"use client";

/**
 * P2 · Panel de filtros de la búsqueda (CU-01): barra lateral en escritorio y hoja inferior en celular.
 * Escritorio: los resultados se actualizan al elegir cada filtro. Celular: se aplican con «Ver N proveedores».
 * Cada opción muestra cuántos proveedores tiene dentro de la búsqueda; las que tienen cero se atenúan.
 */
import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CATEGORIAS, type Subcategoria } from "@las3b/shared";
import {
  EXPLICACION_INSIGNIA,
  ETIQUETA_INSIGNIA,
  FILTROS_VACIOS,
  INSIGNIAS_FILTRO,
  TOPES_VISITA,
  etiquetaTope,
  paramsConLocalidad,
  paramsDesdeValores,
  type CalificacionFiltro,
  type ConteosFiltros,
  type InsigniaFiltro,
  type ValoresFiltros,
  type VisitaFiltro,
} from "@/lib/filtros";

import { PrecioVisitaSuperior } from "@/components/PrecioVisitaSuperior";

type Props = {
  /** Parámetros que no son del panel (q, localidad, categoria, orden), ya serializados. */
  base: string;
  inicial: ValoresFiltros;
  mostrarNinos: boolean;
  vecinas: { slug: string; nombre: string }[];
  conteos: ConteosFiltros;
  /** Se muestra el grupo «Calificación» solo si algún proveedor de la búsqueda tiene reseñas suficientes. */
  mostrarCalificacion: boolean;
  /** Se llama al aplicar (la hoja se cierra). */
  alAplicar?: () => void;
  /** Zonas para el selector de ubicación de la hoja móvil (en escritorio va en la barra de búsqueda). */
  localidades?: { slug: string; nombre: string }[];
  localidadesCartagena?: { slug: string; nombre: string }[];
};

export const chipBase = "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tinta";
const chipOn = "border-verde bg-verde-suave font-semibold text-verde-oscuro";
const chipOff = "border-borde bg-gris-claro text-tinta hover:border-tinta";
const chipVacio = "cursor-not-allowed border-borde-suave bg-piedra text-gris";

/** Máximo de oficios visibles por categoría antes de «Ver todos». */
const OFICIOS_INICIALES = 5;

/** Primeros oficios de la categoría; el oficio activo nunca queda escondido tras «Ver todos». */
function primerosOficios(oficios: Subcategoria[], activoSlug: string | undefined): Subcategoria[] {
  if (oficios.length <= OFICIOS_INICIALES) return oficios;
  const iniciales = oficios.slice(0, OFICIOS_INICIALES);
  if (!activoSlug || iniciales.some((o) => o.slug === activoSlug)) return iniciales;
  const activo = oficios.find((o) => o.slug === activoSlug);
  return activo ? [...iniciales.slice(0, OFICIOS_INICIALES - 1), activo] : iniciales;
}

/** Ícono sencillo para los títulos de grupo. */
function IconoGrupo({ d }: { d: string }) {
  return <svg className="flex-none text-verde" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
}
const D_PERSONA = "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0";
const D_ETIQUETA = "M3 12V4h8l10 10-8 8zM7.5 8h.01";
const D_ESTRELLA = "m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z";
const D_RELOJ = "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2";
const D_PIN = "M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z";

function Marca() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>;
}

/** Chip con conteo. Sin resultados y sin estar activo: atenuado y no se puede pulsar. */
/** `ajustar`: deja que un texto muy largo pase a otra línea; por defecto el chip va en una sola línea. */
export function Chip({ activo, onClick, cuenta, ajustar = false, children }: { activo: boolean; onClick: () => void; cuenta?: number; ajustar?: boolean; children: React.ReactNode }) {
  const vacio = !activo && cuenta === 0;
  return (
    <button
      type="button"
      aria-pressed={activo}
      aria-disabled={vacio || undefined}
      onClick={vacio ? undefined : onClick}
      className={`${chipBase} ${ajustar ? "" : "whitespace-nowrap"} ${activo ? chipOn : vacio ? chipVacio : chipOff}`}
    >
      {activo && <Marca />}
      {children}
      {cuenta !== undefined && <span className={activo ? "" : "font-normal"}>({cuenta})</span>}
    </button>
  );
}

export function PanelFiltros({ base, inicial, mostrarNinos, vecinas, conteos, mostrarCalificacion, alAplicar, localidades = [], localidadesCartagena = [], modo }: Props & { modo: "escritorio" | "hoja" | "superior" }) {
  const router = useRouter();
  const idDefiniciones = useId();
  const idCategorias = useId();
  const [v, setV] = useState<ValoresFiltros>(inicial);
  const [zona, setZona] = useState(() => new URLSearchParams(base).get("localidad") ?? "");
  const [total, setTotal] = useState<number | null>(null);
  const [definiciones, setDefiniciones] = useState(false);
  const [disponibilidadAbierta, setDisponibilidadAbierta] = useState(false);
  const [categoriasAbiertas, setCategoriasAbiertas] = useState<Record<string, boolean>>({});
  const [oficiosExpandidos, setOficiosExpandidos] = useState<Record<string, boolean>>({});

  useEffect(() => setV(inicial), [inicial]);
  useEffect(() => setZona(new URLSearchParams(base).get("localidad") ?? ""), [base]);

  // Conteo en vivo (solo en la hoja del celular, donde alimenta el botón).
  useEffect(() => {
    if (modo !== "hoja") return;
    const control = new AbortController();
    const espera = setTimeout(() => {
      const p = paramsConLocalidad(v, base, zona);
      fetch(`/api/v1/buscar/conteo?${p}`, { signal: control.signal })
        .then((r) => r.json())
        .then((d: { total: number }) => setTotal(d.total))
        .catch(() => {});
    }, 250);
    return () => {
      clearTimeout(espera);
      control.abort();
    };
  }, [v, zona, base, modo]);

  /** En la hoja el cambio es un borrador; en las barras visibles se aplica al instante. */
  const cambiar = (parcial: Partial<ValoresFiltros>) => {
    const nuevo = { ...v, ...parcial };
    setV(nuevo);
    if (modo !== "hoja") router.push(`/proveedores?${paramsConLocalidad(nuevo, base, zona)}`, { scroll: false });
  };
  const alternarInsignia = (c: InsigniaFiltro) =>
    cambiar({ insignias: v.insignias.includes(c) ? v.insignias.filter((i) => i !== c) : [...v.insignias, c] });
  const alternarVecina = (s: string) => cambiar({ tambien: v.tambien.includes(s) ? v.tambien.filter((t) => t !== s) : [...v.tambien, s] });

  const aplicar = () => {
    router.push(`/proveedores?${paramsConLocalidad(v, base, zona)}`);
    alAplicar?.();
  };
  const categoriaActual = new URLSearchParams(base).get("categoria") ?? undefined;
  // Servicios elegidos en el buscador: Limpiar también los quita (es lo que muestran los chips de la barra).
  const serviciosActuales = new URLSearchParams(base).getAll("servicio");
  const irCategoria = (slug: string | null) => {
    const p = paramsConLocalidad(v, base, zona);
    if (slug) p.set("categoria", slug); else p.delete("categoria");
    router.push(`/proveedores?${p}`);
    alAplicar?.();
  };
  const hayFiltros = v.insignias.length > 0 || v.cal !== "0" || v.visita !== "" || v.hoy || v.h24 || v.tambien.length > 0;
  const hayAlgoQueLimpiar = hayFiltros || Boolean(categoriaActual) || serviciosActuales.length > 0;
  const limpiar = () => {
    const p = paramsConLocalidad({ ...FILTROS_VACIOS, tambien: [] }, base, zona);
    // Categoría y servicios del buscador vuelven al listado amplio; q y la zona elegida se conservan.
    p.delete("categoria"); p.delete("servicio");
    setV({ ...FILTROS_VACIOS, tambien: [] });
    router.push(`/proveedores?${p}`);
  };

  const insigniasVisibles = INSIGNIAS_FILTRO.filter((i) => i !== "apto_menores" || mostrarNinos);
  const calificaciones: { v: CalificacionFiltro; t: string; n?: number }[] = [
    { v: "0", t: "Todas" },
    { v: "4", t: "★ 4+", n: conteos.cal4 },
    { v: "4.5", t: "★ 4,5+", n: conteos.cal45 },
  ];
  const visitas: { v: VisitaFiltro; t: string; n?: number }[] = [
    { v: "", t: "Cualquiera" },
    ...TOPES_VISITA.map((t) => ({ v: String(t) as VisitaFiltro, t: etiquetaTope(t), n: conteos.visita[String(t)] ?? 0 })),
    { v: "convenir", t: "A convenir", n: conteos.visita.convenir ?? 0 },
  ];

  const grupo = "flex flex-col gap-2.5 border-0 p-0 [&:not(:first-child)]:border-t [&:not(:first-child)]:border-borde-suave [&:not(:first-child)]:pt-5";
  const legenda = "mb-1 flex items-center gap-2 text-[15px] font-bold text-tinta";

  const textoBoton =
    total === null
      ? "Ver proveedores"
      : total === 0
        ? hayFiltros ? "Sin resultados: prueba quitar un filtro" : "Ver proveedores"
        : `Ver ${total} ${total === 1 ? "proveedor" : "proveedores"}`;

  return (
    <div className="flex min-h-0 w-full flex-col gap-3">
      {modo !== "superior" && (
        <>
      <div className="flex flex-none items-center justify-between">
        <b className="font-display text-xl text-tinta">Filtros</b>
        <button
          type="button"
          onClick={limpiar}
          aria-disabled={!hayAlgoQueLimpiar || undefined}
          className={`inline-flex min-h-11 items-center text-sm font-semibold ${hayAlgoQueLimpiar ? "text-verde hover:text-verde-oscuro" : "cursor-not-allowed text-gris opacity-70"}`}
        >
          Limpiar
        </button>
      </div>

      {/* Desplazamiento propio: ningún chip queda tapado por el botón fijo del celular. Una sola jerarquía; sin doble «Filtros». */}
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto pb-4 pr-1">
        {/* En móvil la ubicación vive aquí (la barra de búsqueda solo tiene el campo de texto). */}
        {modo === "hoja" && localidades.length > 0 && (
          <div role="group" aria-label="Ubicación" className={grupo}>
            <span className={legenda}><IconoGrupo d={D_PIN} />Ubicación</span>
            <select
              aria-label="Zona"
              value={zona}
              onChange={(e) => setZona(e.target.value)}
              className="h-12 w-full min-w-0 rounded-campo border-[1.5px] border-borde-campo bg-white px-3 text-[15px] font-medium text-tinta"
            >
              <option value="">Todas las zonas</option>
              <optgroup label="Bogotá">
                <option value="bogota">Toda Bogotá</option>
                {localidades.map((l) => <option key={l.slug} value={l.slug}>{l.nombre}</option>)}
              </optgroup>
              {localidadesCartagena.length > 0 && (
                <optgroup label="Cartagena">
                  <option value="cartagena">Toda Cartagena</option>
                  {localidadesCartagena.map((l) => <option key={l.slug} value={l.slug}>{l.nombre}</option>)}
                </optgroup>
              )}
            </select>
          </div>
        )}

        {/* Categorías y servicios: acordeón por categoría; máximo de oficios iniciales + «Ver todos». Sin markup oculto ni duplicados. */}
        <div role="group" aria-label="Categorías y servicios" className={grupo}>
          <span className={legenda}><IconoGrupo d={D_ETIQUETA} />Categorías y servicios</span>
          <ul className="flex flex-col gap-0.5 text-sm">
            <li>
              <button type="button" onClick={() => irCategoria(null)} aria-pressed={!categoriaActual} className={`w-full rounded-lg px-2.5 py-1.5 text-left ${!categoriaActual ? "bg-verde-claro font-semibold text-verde-oscuro" : "text-tinta hover:bg-crema"}`}>Todos</button>
            </li>
            {CATEGORIAS.map((c) => {
              const subs = c.subcategorias;
              const oficioActivoSlug = subs.find((s) => s.slug === categoriaActual)?.slug;
              const seleccionadaSub = Boolean(oficioActivoSlug);
              const seleccionadaCat = categoriaActual === c.slug || seleccionadaSub;
              const abierta = categoriasAbiertas[c.slug] ?? seleccionadaCat;
              const verTodos = oficiosExpandidos[c.slug] ?? false;
              const visibles = verTodos ? subs : primerosOficios(subs, oficioActivoSlug);
              const hayMasOficios = subs.length > OFICIOS_INICIALES;
              const idOficios = `${idCategorias}-oficios-${c.slug}`;
              return (
                <li key={c.slug} className="rounded-lg">
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => irCategoria(c.slug)} aria-pressed={categoriaActual === c.slug} className={`min-w-0 flex-1 rounded-lg px-2.5 py-1.5 text-left font-semibold ${categoriaActual === c.slug ? "bg-verde-claro text-verde-oscuro" : "text-tinta hover:bg-piedra"}`}>{c.nombre}</button>
                    <button
                      type="button"
                      onClick={() => setCategoriasAbiertas((a) => ({ ...a, [c.slug]: !(a[c.slug] ?? seleccionadaCat) }))}
                      aria-expanded={abierta}
                      aria-controls={idOficios}
                      aria-label={abierta ? `Contraer ${c.nombre}` : `Expandir ${c.nombre}`}
                      className="flex size-8 flex-none items-center justify-center rounded-lg text-gris hover:bg-piedra hover:text-tinta"
                    >
                      <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className={`size-4 transition ${abierta ? "rotate-180" : ""}`}><path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" /></svg>
                    </button>
                  </div>
                  {abierta && (
                    <ul id={idOficios} className="mt-0.5 flex flex-col gap-0.5 border-l border-borde-suave pl-2">
                      {visibles.map((s) => (
                        <li key={s.slug}>
                          <button type="button" onClick={() => irCategoria(s.slug)} aria-pressed={categoriaActual === s.slug} className={`w-full rounded-lg px-2.5 py-1.5 text-left text-[13px] ${categoriaActual === s.slug ? "bg-verde-claro font-semibold text-verde-oscuro" : "text-tinta-2 hover:bg-piedra"}`}>{s.nombre}</button>
                        </li>
                      ))}
                      {hayMasOficios && (
                        <li>
                          <button type="button" onClick={() => setOficiosExpandidos((a) => ({ ...a, [c.slug]: !verTodos }))} aria-expanded={verTodos} className="w-full rounded-lg px-2.5 py-1.5 text-left text-[12px] font-semibold text-verde hover:bg-verde-claro hover:text-verde-oscuro">
                            {verTodos ? "Ver menos" : "Ver todos"}
                          </button>
                        </li>
                      )}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        <div role="group" aria-label="Quiero que el proveedor tenga" className={grupo}>
          <div className={`${legenda} flex-wrap justify-between gap-x-3`}>
            <span className="flex items-center gap-2"><IconoGrupo d={D_PERSONA} />Quiero que el proveedor tenga</span>
            <button type="button" aria-expanded={definiciones} aria-controls={idDefiniciones} onClick={() => setDefiniciones((a) => !a)} className="text-[13px] font-semibold text-verde underline">
              ¿Qué significa cada uno?
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {insigniasVisibles.map((c) => (
              <Chip key={c} activo={v.insignias.includes(c)} onClick={() => alternarInsignia(c)} cuenta={conteos.insignias[c]} ajustar={ETIQUETA_INSIGNIA[c].length > 30}>{ETIQUETA_INSIGNIA[c]}</Chip>
            ))}
          </div>
          {definiciones && (
            <dl id={idDefiniciones} className="flex flex-col gap-1.5 rounded-xl bg-piedra px-3 py-2.5 text-[13px] leading-snug text-tinta-2">
              {insigniasVisibles.map((c) => (
                <div key={c}><dt className="inline font-semibold">{ETIQUETA_INSIGNIA[c]}: </dt><dd className="inline">{EXPLICACION_INSIGNIA[c]}</dd></div>
              ))}
            </dl>
          )}
        </div>

        {(mostrarCalificacion || v.cal !== "0") && (
          <div role="group" aria-label="Calificación" className={grupo}>
            <span className={legenda}><IconoGrupo d={D_ESTRELLA} />Calificación</span>
            <div className="flex flex-wrap gap-2">
              {calificaciones.map((o) => <Chip key={o.v} activo={v.cal === o.v} onClick={() => cambiar({ cal: o.v })} cuenta={o.n}>{o.t}</Chip>)}
            </div>
          </div>
        )}

        <div role="group" aria-label="Precio de la visita" className={grupo}>
          <span className={legenda}><IconoGrupo d={D_ETIQUETA} />Precio de la visita</span>
          <p className="text-[13px] leading-snug text-gris">La visita es lo que cobra el proveedor por ir, revisar y cotizar. Algunos la acuerdan contigo, por ejemplo si están cerca.</p>
          <div className="flex flex-wrap gap-2">
            {visitas.map((o) => <Chip key={o.v || "todas"} activo={v.visita === o.v} onClick={() => cambiar({ visita: o.v })} cuenta={o.n}>{o.t}</Chip>)}
          </div>
        </div>

        <div role="group" aria-label="Disponibilidad" className={grupo}>
          <span className={legenda}><IconoGrupo d={D_RELOJ} />Disponibilidad</span>
          <div className="flex flex-wrap gap-2">
            <Chip activo={v.hoy} onClick={() => cambiar({ hoy: !v.hoy })} cuenta={conteos.hoy}>Urgente hoy</Chip>
            <Chip activo={v.h24} onClick={() => cambiar({ h24: !v.h24 })} cuenta={conteos.h24}>24 horas</Chip>
          </div>
        </div>

        {vecinas.length > 0 && (
          <div role="group" aria-label="También en localidades vecinas" className={grupo}>
            <span className={legenda}><IconoGrupo d={D_PIN} />También en localidades vecinas</span>
            <div className="flex flex-wrap gap-2">
              {vecinas.map((s) => <Chip key={s.slug} activo={v.tambien.includes(s.slug)} onClick={() => alternarVecina(s.slug)}>{s.nombre}</Chip>)}
            </div>
          </div>
        )}
      </div>
        </>
      )}

      {modo === "hoja" && (
        <div className="flex-none border-t border-borde-suave bg-white pt-3">
          <button
            type="button"
            onClick={total === 0 && hayFiltros ? undefined : aplicar}
            aria-disabled={(total === 0 && hayFiltros) || undefined}
            className={`min-h-12 w-full rounded-campo px-4 py-2 text-[15px] font-semibold leading-tight ${total === 0 && hayFiltros ? "cursor-not-allowed border border-borde-campo bg-piedra text-tinta" : "bg-tinta text-white"}`}
          >
            {textoBoton}
          </button>
        </div>
      )}
      {modo === "superior" && (
        <section aria-label="Filtros" className="flex w-full flex-col gap-2 border-y border-borde-suave bg-white py-3 sm:flex-row sm:items-center">
          {/* Barra secundaria limpia: solo «Precio visita» y «Disponibilidad», alineadas a la izquierda. */}
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:pb-1 max-sm:pr-12 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <PrecioVisitaSuperior inicial={v.visita} onCambiar={(v) => cambiar({ visita: v as any })} conteos={conteos.visita} />
            <div className="relative shrink-0">
              <button type="button" onClick={() => setDisponibilidadAbierta((abierta) => !abierta)} className={`flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold ${v.hoy || v.h24 ? "border-verde bg-verde-suave text-verde-oscuro" : "border-borde text-tinta hover:bg-piedra"}`}>
                Disponibilidad
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
              </button>
              {disponibilidadAbierta && <div className="absolute left-0 top-full z-30 mt-2 flex w-56 flex-wrap gap-2 rounded-xl border border-borde-suave bg-white p-3 shadow-lg">
                <Chip activo={v.hoy} onClick={() => cambiar({ hoy: !v.hoy })} cuenta={conteos.hoy}>Urgente hoy</Chip>
                <Chip activo={v.h24} onClick={() => cambiar({ h24: !v.h24 })} cuenta={conteos.h24}>24 horas</Chip>
              </div>}
            </div>
          </div>
          {hayAlgoQueLimpiar && <button type="button" onClick={limpiar} className="min-h-11 shrink-0 px-2 text-sm font-semibold text-verde hover:text-verde-oscuro">Limpiar</button>}
        </section>
      )}
    </div>
  );
}

/** Botón «Filtros» + hoja inferior (celular). */
export function HojaFiltros({ activos, ...props }: Props & { activos: number }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} className="flex h-12 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-[14px] bg-tinta px-4 text-[15px] font-semibold text-white">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" /><circle cx="16" cy="6" r="2" /><circle cx="10" cy="12" r="2" /><circle cx="18" cy="18" r="2" /></svg>
        Filtros{activos > 0 ? ` (${activos})` : ""}
      </button>
      <dialog
        ref={ref}
        aria-label="Filtros"
        onClick={(e) => e.target === ref.current && ref.current?.close()}
        className="m-0 mt-auto max-h-[88dvh] w-full max-w-none flex-col overflow-hidden rounded-t-[24px] bg-white p-5 backdrop:bg-black/40 open:flex"
      >
        <button type="button" onClick={() => ref.current?.close()} aria-label="Cerrar filtros" className="absolute right-3 top-3 z-10 flex size-11 items-center justify-center rounded-full text-tinta">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
        <PanelFiltros {...props} modo="hoja" alAplicar={() => ref.current?.close()} />
      </dialog>
    </>
  );
}
