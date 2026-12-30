import Image from "next/image";
import Link from "next/link";
import { Fragment } from "react";
import { IconoCategoria } from "@/components/CategoriaVisual";
import { etiquetaAccesible, VELO, type TileMosaico } from "@/lib/mosaico";

/** Columnas por tamaño (clases estáticas para que Tailwind las genere): tablet usa un grid de 6, escritorio uno de 12. */
const COLUMNAS: Record<number, string> = {
  6: "min-[600px]:col-span-6",
  3: "min-[600px]:col-span-3",
};
const COLUMNAS_FILA3 = "min-[600px]:col-span-3 min-[900px]:col-span-6";

const velo = `linear-gradient(to top, rgba(${VELO.rgb}, ${VELO.opacidadBase}) 0, rgba(${VELO.rgb}, ${VELO.opacidadTexto}) ${VELO.altoTexto}px, rgba(${VELO.rgb}, 0) ${VELO.altoTotal}px)`;

/**
 * Tile del mosaico: foto (o degradado con ícono gigante) de fondo y tres oficios enlazados a su landing.
 * El enlace de categoría cubre todo el tile; los oficios van encima con `z-10` para no anidar `<a>`.
 */
export function CategoryTile({ tile, prioridad = false, carrusel = false }: { tile: TileMosaico; prioridad?: boolean; carrusel?: boolean }) {
  const { tema, disposicion } = tile;
  const foto = tema.foto;
  const grande = !carrusel && disposicion.columnas === 6 && disposicion.fila === 1;
  // Con foto el texto es blanco sobre el velo; sin foto depende del tema (Clases usa tinta y no lleva velo).
  const oscuro = !foto && tema.textoSinFoto === "tinta";
  // En el carrusel del Home todos miden lo mismo y el contenedor da el ancho; en /categorias/… usan el grid de 12 columnas.
  const columnas = carrusel ? "snap-start" : disposicion.fila === 3 ? COLUMNAS_FILA3 : (COLUMNAS[disposicion.columnas] ?? COLUMNAS[3]);
  const alto = carrusel ? "h-[142px] sm:h-[210px]" : disposicion.fila === 1 ? "h-[200px] min-[600px]:h-[300px] min-[900px]:h-[330px]" : "h-[200px] min-[600px]:h-[300px]";

  return (
    <article
      className={`group relative isolate flex ${alto} ${columnas} flex-col justify-end overflow-hidden rounded-[18px] p-3.5 transition-transform duration-200 hover:-translate-y-0.5 focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-tinta motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:rounded-[26px] sm:p-[22px] ${oscuro ? "text-tinta" : "text-white"}`}
      style={foto ? undefined : { backgroundImage: `linear-gradient(135deg, ${tema.desde}, ${tema.hasta})` }}
    >
      <Link href={tile.href} aria-label={etiquetaAccesible(tile)} className="absolute inset-0 z-0" />
      {foto ? (
        <Image src={foto.src} alt={foto.alt} fill priority={prioridad} sizes={carrusel ? "(max-width: 600px) 48vw, 300px" : grande ? "(min-width: 900px) 510px, 100vw" : "(min-width: 900px) 250px, (min-width: 600px) 50vw, 100vw"} className="-z-20 object-cover" />
      ) : (
        <IconoCategoria icono={tile.icono} grosor={0.7} className="absolute -right-5 -top-5 -z-10 size-[120px] opacity-[.22] sm:size-[170px]" />
      )}
      {!oscuro && <span aria-hidden="true" className="absolute inset-0 -z-10" style={{ backgroundImage: velo }} />}

      <span className="pointer-events-none relative z-10 flex flex-col gap-1 sm:gap-1.5">
        {tile.etiqueta && <span className="hidden text-xs font-bold uppercase tracking-[.14em] opacity-90 sm:block">{tile.etiqueta}</span>}
        <b className={`font-display font-extrabold leading-[1.05] ${grande ? "text-[28px]" : "text-[17px] sm:text-[23px]"}`}>{tile.nombre}</b>
        {/* Dos líneas también en móvil: así el tercer oficio del tile (p. ej. Mensajería) no queda oculto. */}
        <span className="line-clamp-2 text-[11px] opacity-90 sm:text-[13px]">
          {tile.oficios.map((oficio, i) => (
            <Fragment key={oficio.slug}>
              {i > 0 && <span aria-hidden="true"> · </span>}
              <Link href={`/servicios/${oficio.slug}`} className="pointer-events-auto underline decoration-white/40 decoration-1 underline-offset-2 hover:decoration-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                {oficio.nombre}
              </Link>
            </Fragment>
          ))}
        </span>
        <span className="mt-1 flex items-center justify-between gap-2 sm:mt-2">
          <span className="text-[11px] font-bold sm:text-[13px]">{tile.total} oficios</span>
          <span className="hidden rounded-full bg-white px-3.5 py-1.5 text-[13px] font-bold sm:inline-flex" style={{ color: tema.pildora }}>Ver todo</span>
        </span>
      </span>
    </article>
  );
}
