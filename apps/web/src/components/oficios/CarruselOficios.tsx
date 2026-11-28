import Link from "next/link";
import { Desplazamiento } from "@/components/categorias/Desplazamiento";
import type { OficioPopular } from "@/lib/oficios-populares";

const numero = new Intl.NumberFormat("es-CO");

/**
 * Tira del Home con TODOS los oficios, en el orden que manda `oficiosPorPopularidad`.
 * Cada píldora abre directo la página de especialidad (/servicios/[slug]); el botón de pausa
 * y el respeto a `prefers-reduced-motion` viven en `Desplazamiento`.
 */
export function CarruselOficios({ oficios, conteos }: { oficios: OficioPopular[]; conteos: Map<string, number> }) {
  const pildoras = oficios.map(({ sub }) => {
    const total = conteos.get(sub.slug) ?? 0;
    return (
      <Link
        key={sub.slug}
        href={`/servicios/${sub.slug}`}
        className="inline-flex shrink-0 items-center gap-2 rounded-full border border-borde bg-white px-4 py-2 text-sm font-semibold text-tinta transition-colors hover:border-verde hover:bg-verde-claro hover:text-verde-oscuro focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-verde"
      >
        <span aria-hidden="true" className="size-2 rounded-full bg-verde" />
        {/* Sin oferta real no mostramos un «· 0» que desanima y ensucia la lectura. */}
        <span>{sub.nombre}{total > 0 ? ` · ${numero.format(total)}` : ""}</span>
      </Link>
    );
  });

  return (
    <Desplazamiento
      etiqueta="Oficios en Bogotá, de mayor a menor popularidad"
      clase="-mx-5 flex gap-2 overflow-x-auto scroll-px-5 px-5 pb-2 sm:-mx-6 sm:gap-2.5 sm:px-6 sm:scroll-px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      copia={pildoras.map((p, i) => <span key={`copia-${i}`} aria-hidden="true" inert className="contents">{p}</span>)}
    >
      {pildoras}
    </Desplazamiento>
  );
}
