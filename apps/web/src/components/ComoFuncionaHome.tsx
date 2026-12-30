import Link from "next/link";
import { COLOR, MediaPaso } from "@/components/ComoFuncionaMedia";
import { ComoFuncionaTabs } from "@/components/ComoFuncionaTabs";
import { COMO_FUNCIONA, type PestanaComo } from "@/lib/como-funciona.content";

/**
 * Home · recorrido corto «cómo funciona» (P2/P3). Horizontal desde 900px; vertical en móvil.
 * Servidor; solo las pestañas son cliente.
 */
function Recorrido({ pestana }: { pestana: PestanaComo }) {
  const n = pestana.pasos.length;
  return (
    <ol className={`relative grid gap-4 min-[600px]:gap-6 min-[900px]:gap-4 ${n === 5 ? "min-[900px]:grid-cols-5" : "min-[900px]:grid-cols-4"}`}>
      {/* Línea punteada por detrás de los círculos: vertical en móvil, horizontal en escritorio. */}
      <span aria-hidden="true" className="absolute bottom-8 left-7 top-7 border-l-2 border-dotted border-borde-campo min-[900px]:hidden" />
      <span aria-hidden="true" className="absolute left-[10%] right-[10%] top-[55px] hidden border-t-4 border-dotted border-borde-campo min-[900px]:block" />
      {pestana.pasos.map((p, i) => (
        <li key={p.titulo} className="relative flex items-start gap-3 min-[600px]:gap-4 min-[900px]:flex-col min-[900px]:items-center min-[900px]:gap-3 min-[900px]:text-center">
          <div className="relative flex-none">
            <div className={`relative size-14 overflow-hidden rounded-full border-[3px] border-crema ring-2 min-[600px]:size-20 min-[900px]:size-[118px] min-[900px]:border-[5px] ${COLOR[p.color].aro}`}>
              <MediaPaso paso={p} sizes="(max-width: 600px) 56px, (max-width: 900px) 80px, 118px" tamanoIcono="size-6 min-[600px]:size-8 min-[900px]:size-11" />
            </div>
            <span className="absolute -right-1 -top-1 flex size-6 items-center justify-center rounded-full bg-white font-display text-xs font-extrabold text-ladrillo shadow-sm min-[600px]:size-7 min-[600px]:text-sm min-[900px]:size-[34px] min-[900px]:text-base">{i + 1}</span>
          </div>
          <div className="flex min-w-0 flex-col gap-0.5 pt-0.5 min-[900px]:pt-0">
            <h3 className="font-display text-[16px] font-extrabold leading-tight sm:text-lg">{p.titulo}</h3>
            <p className="line-clamp-2 text-[13px] leading-[1.4] text-tinta-2">{p.corto}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function ComoFuncionaHome() {
  const h = COMO_FUNCIONA.home;
  return (
    <section aria-labelledby="como-home-titulo" className="mx-auto flex max-w-[1200px] flex-col gap-5 px-5 py-6 sm:gap-8 sm:px-6 sm:py-10">
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
        <div className="flex max-w-[720px] flex-col gap-1.5">
          <h2 id="como-home-titulo" className="text-balance font-display text-[23px] font-extrabold leading-[1.12] tracking-[-0.03em] sm:text-[36px]">{h.titulo}</h2>
          <p className="text-[14px] text-tinta-2 sm:text-lg">{h.subtitulo}</p>
        </div>
        <Link href="/como-funciona" className="inline-flex min-h-10 items-center text-[14px] font-semibold text-ladrillo hover:text-ladrillo-oscuro">{h.enlace}</Link>
      </header>
      <ComoFuncionaTabs
        prefijo="como-home"
        pestanas={COMO_FUNCIONA.pestanas.map((p) => ({ id: p.id, titulo: p.titulo, subtexto: p.subtexto, panel: <Recorrido pestana={p} /> }))}
      />
      <div className="flex justify-center">
        <Link href="/como-funciona" className="inline-flex min-h-10 items-center text-[14px] font-semibold text-tinta underline underline-offset-4 hover:text-verde-oscuro sm:text-[15px]">{h.boton}</Link>
      </div>
    </section>
  );
}
