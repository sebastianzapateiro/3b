"use client";

/**
 * P2 · Rejilla de resultados de /proveedores con «Ver más resultados» progresivo (CU-01).
 * Las tarjetas las renderiza el servidor (teléfonos y datos privados nunca llegan como datos al
 * cliente): el lote inicial entra como nodos y los siguientes se piden a la Server Action, que
 * devuelve nodos listos para anexar. El enlace conserva `?mostrar=` como respaldo sin JavaScript.
 */
import { useState, type MouseEvent, type ReactNode } from "react";
import { cargarMasResultados } from "@/app/proveedores/acciones";
import { paramsDeFiltros, type FiltrosUrl } from "@/lib/listado-filtros";

type Props = {
  filtros: FiltrosUrl;
  /** Tarjetas (y banners) del primer lote, renderizadas en el servidor. */
  inicial: ReactNode[];
  /** Tarjetas reales del lote inicial, sin contar banners. */
  cantidadInicial: number;
  totalInicial: number;
  /** Tamaño de cada lote sucesivo (LOTE_LISTADO). */
  lote: number;
  etiquetaBoton: string;
};

export function ListadoResultados({ filtros, inicial, cantidadInicial, totalInicial, lote, etiquetaBoton }: Props) {
  const [nodos, setNodos] = useState<ReactNode[]>(inicial);
  const [cantidad, setCantidad] = useState(cantidadInicial);
  const [total, setTotal] = useState(totalInicial);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(false);
  const [agotado, setAgotado] = useState(cantidadInicial >= totalInicial);

  /** URL completa con `mostrar` para el respaldo sin JS y para abrir en pestaña nueva. */
  function hrefPara(hasta: number): string {
    const p = paramsDeFiltros(filtros);
    p.set("mostrar", String(hasta));
    return `/proveedores?${p.toString()}`;
  }

  async function cargarLote() {
    if (cargando || agotado) return;
    setCargando(true);
    setError(false);
    const desde = cantidad;
    const hasta = desde + lote;
    const r = await cargarMasResultados(filtros, hasta, desde);
    setCargando(false);
    if ("error" in r) {
      setError(true);
      return;
    }
    setNodos((prev) => [...prev, ...r.fichas]);
    setCantidad((c) => c + r.cantidad);
    setTotal(r.total);
    if (r.cantidad === 0 || desde + r.cantidad >= r.total) setAgotado(true);
  }

  function alClicEnlace(e: MouseEvent<HTMLAnchorElement>) {
    // Clic normal: carga sin recargar. Con modificadores (nueva pestaña, etc.) deja navegar.
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    void cargarLote();
  }

  return (
    <>
      <section aria-label="Resultados" className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3">
        {nodos}
      </section>

      {!agotado && (
        <div className="flex w-full flex-col items-center gap-1 pt-2">
          <a
            href={hrefPara(cantidad + lote)}
            onClick={alClicEnlace}
            aria-busy={cargando}
            className="flex h-12 items-center justify-center rounded-[14px] border-[1.5px] border-tinta px-6 text-[15px] font-semibold text-tinta transition-colors hover:bg-tinta hover:text-white aria-disabled:pointer-events-none aria-disabled:opacity-60"
          >
            {cargando ? "Cargando resultados…" : etiquetaBoton}
          </a>
          <span className="text-[13px] text-gris" aria-live="polite">
            Mostrando {cantidad} de {total}
          </span>
          {error && (
            <p role="alert" className="flex flex-wrap items-center justify-center gap-1 text-[13px] font-semibold text-ladrillo-oscuro">
              No se pudieron cargar más resultados.
              <button type="button" onClick={() => void cargarLote()} className="underline">
                Reintentar
              </button>
            </p>
          )}
        </div>
      )}
    </>
  );
}
