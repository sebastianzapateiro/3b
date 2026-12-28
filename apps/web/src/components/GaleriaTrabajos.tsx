"use client";

/**
 * P7 · Fotos de trabajos del portafolio con visor ampliado. Público.
 * Un clic abre la foto en grande (<dialog> modal: Escape o tocar fuera cierra, devuelve el foco);
 * flechas en pantalla, del teclado o deslizar el dedo pasan entre todas las fotos, también las que no caben en la cuadrícula.
 */
import { useEffect, useRef, useState } from "react";
import { altFotoTrabajo } from "@/lib/alt-imagenes";
import type { FotoTrabajo } from "@/lib/portafolio-completo";

const VISIBLES = 4;

export function GaleriaTrabajos({ fotos, oficio }: { fotos: FotoTrabajo[]; oficio?: string | null }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [actual, setActual] = useState<number | null>(null);
  const inicioToque = useRef<number | null>(null);
  const total = fotos.length;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (actual !== null && !d.open) d.showModal();
    if (actual === null && d.open) d.close();
  }, [actual]);

  const mover = (paso: number) => setActual((i) => (i === null ? i : (i + paso + total) % total));
  const foto = actual !== null ? fotos[actual] : null;
  const ocultas = total - VISIBLES;

  return (
    <>
      <div className="grid grid-cols-3 gap-2 lg:grid-cols-4 lg:gap-2.5">
        {fotos.slice(0, VISIBLES).map((f, i) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setActual(i)}
            className="group relative aspect-square cursor-zoom-in overflow-hidden rounded-[14px] bg-borde-suave focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-tinta lg:rounded-2xl"
          >
            <span className="sr-only">Ampliar: </span>
            <img src={f.rutaMiniatura ?? f.ruta} alt={altFotoTrabajo(f, oficio, i + 1, total)} className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105" loading="lazy" />
            {i === VISIBLES - 1 && ocultas > 0 && (
              <span className="absolute inset-0 flex items-center justify-center bg-black/45 font-display text-2xl font-bold text-white">+{ocultas}</span>
            )}
          </button>
        ))}
      </div>

      <dialog
        ref={ref}
        aria-label="Fotos de trabajos"
        onClose={() => setActual(null)}
        onClick={(e) => e.target === e.currentTarget && setActual(null)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") mover(1);
          if (e.key === "ArrowLeft") mover(-1);
        }}
        // En el celular, deslizar el dedo a un lado pasa de foto.
        onTouchStart={(e) => { inicioToque.current = e.touches[0]?.clientX ?? null; }}
        onTouchEnd={(e) => {
          const desde = inicioToque.current;
          const hasta = e.changedTouches[0]?.clientX;
          inicioToque.current = null;
          if (desde === null || hasta === undefined || Math.abs(hasta - desde) < 50 || total < 2) return;
          mover(hasta < desde ? 1 : -1);
        }}
        className="m-auto max-h-none max-w-none bg-transparent p-0 backdrop:bg-black/85"
      >
        {foto && actual !== null && (
          <figure className="flex flex-col items-center gap-3">
            <img
              src={foto.ruta}
              alt={altFotoTrabajo(foto, oficio, actual + 1, total)}
              className="max-h-[80dvh] max-w-[94vw] rounded-2xl object-contain shadow-[0_12px_40px_rgba(0,0,0,0.4)]"
            />
            <figcaption className="max-w-[94vw] text-center text-sm text-white">
              {foto.descripcion ? `${foto.descripcion} · ` : ""}
              {actual + 1} de {total}
            </figcaption>
          </figure>
        )}
        <button type="button" onClick={() => setActual(null)} aria-label="Cerrar" className={`${boton} fixed right-3 top-3`}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
        {total > 1 && (
          <>
            <button type="button" onClick={() => mover(-1)} aria-label="Foto anterior" className={`${boton} fixed left-3 top-1/2 -translate-y-1/2`}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="m15 6-6 6 6 6" /></svg>
            </button>
            <button type="button" onClick={() => mover(1)} aria-label="Foto siguiente" className={`${boton} fixed right-3 top-1/2 -translate-y-1/2`}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
            </button>
          </>
        )}
      </dialog>
    </>
  );
}

const boton = "flex size-12 items-center justify-center rounded-full bg-white/90 text-tinta shadow-md hover:bg-white focus-visible:outline-3 focus-visible:outline-white";
