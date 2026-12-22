"use client";

/**
 * P2 / CU-30 · Banner visual rotativo de la grilla de /proveedores.
 * - Solo en la vista general (sin búsqueda ni filtros): la página decide si lo intercala.
 * - Rota cada 5 s con un fundido suave; se pausa al pasar el mouse (y con el foco del teclado).
 * - Con `prefers-reduced-motion` no rota solo ni anima: los puntos siguen cambiando a mano.
 * - Misma morfología que las tarjetas vecinas (`h-full`, radio 20, borde y sombra): nunca descuadra la fila ni provoca CLS.
 * - Responsive medido (18 dic 2026, con iframes del tamaño real): 375 px en 1 columna = 333×250; 912 px en 2 columnas = 418×314
 *   (igual que su vecina); 1280 px en 3 columnas = 373×280 (fila completa a 280). En los tres casos la caja queda en 4:3.
 * - Las imágenes llenan la tarjeta con `object-cover` y un encuadre a la izquierda (`objectPosition` por banner) que conserva
 *   el bloque de texto (3B, titular y CTA) y recorta solo el borde de la foto.
 * - Toda la tarjeta enlaza al ingreso/registro de proveedores; los puntos quedan por encima para elegir otro banner.
 */
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

export type BannerProveedor = { src: string; alt: string; /** Encuadre de `object-cover`: por defecto conserva el bloque de texto de la izquierda. */ posicion?: string };

/** Los 4 banners (public/images/banners). */
export const BANNERS_PROVEEDORES: BannerProveedor[] = [
  { src: "/images/banners/plomeria.webp", alt: "Proveedor de plomería en Bogotá arreglando una fuga bajo el lavaplatos", posicion: "left center" },
  { src: "/images/banners/pintura.webp", alt: "Proveedor de pintura y acabados en Bogotá renovando un muro", posicion: "left center" },
  { src: "/images/banners/aseo.webp", alt: "Proveedor de aseo y limpieza del hogar en Bogotá", posicion: "left center" },
  { src: "/images/banners/compara-opciones.webp", alt: "Compara proveedores del hogar en Bogotá por zona, especialidad y precio", posicion: "left center" },
];

export const INTERVALO_BANNER_MS = 5000;

export function BannerProveedores({ banners = BANNERS_PROVEEDORES }: { banners?: BannerProveedor[] }) {
  const [activo, setActivo] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [reducido, setReducido] = useState(false);

  // «Reducir movimiento»: sin rotación automática ni transición (los puntos siguen funcionando).
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sincronizar = () => setReducido(mq.matches);
    sincronizar();
    mq.addEventListener("change", sincronizar);
    return () => mq.removeEventListener("change", sincronizar);
  }, []);

  useEffect(() => {
    if (pausado || reducido || banners.length < 2) return;
    const t = setInterval(() => setActivo((i) => (i + 1) % banners.length), INTERVALO_BANNER_MS);
    return () => clearInterval(t);
  }, [pausado, reducido, banners.length]);

  return (
    <div
      role="group"
      aria-label="Banners de servicios en Bogotá"
      className="group relative aspect-[4/3] h-full min-h-[250px] max-w-full overflow-hidden rounded-[20px] border border-gray-100 bg-[#FBF7F0] shadow-sm transition-shadow duration-300 hover:shadow-md sm:min-h-[280px] lg:aspect-auto"
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onFocus={() => setPausado(true)}
      onBlur={() => setPausado(false)}
    >
      {banners.map((b, i) => (
        <Image
          key={b.src}
          src={b.src}
          alt={i === activo ? b.alt : ""}
          fill
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className={`object-cover ${reducido ? "" : "transition-opacity duration-[600ms]"} ${i === activo ? "opacity-100" : "opacity-0"}`}
          style={{ objectPosition: b.posicion ?? "left center" }}
        />
      ))}

      {/* Toda la tarjeta lleva al ingreso/registro de proveedores. */}
      <Link href="/ingreso" aria-label="Inscribirme como proveedor en LasTresB" className="absolute inset-0 z-10" />

      {/* Puntos flotantes abajo al centro: eligen el banner a mano. */}
      <div className="absolute inset-x-0 bottom-2 z-20 flex justify-center">
        <div className="flex items-center gap-0.5 rounded-full bg-white/85 px-1 shadow-sm backdrop-blur">
          {banners.map((b, i) => (
            <button
              key={b.src}
              type="button"
              onClick={() => setActivo(i)}
              aria-label={`Ver banner ${i + 1} de ${banners.length}: ${b.alt}`}
              aria-current={i === activo ? "true" : undefined}
              className="flex size-8 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verde"
            >
              <span aria-hidden="true" className={`h-1.5 rounded-full transition-all ${reducido ? "" : "duration-300"} ${i === activo ? "w-4 bg-verde" : "w-1.5 bg-tinta/35 hover:bg-tinta/60"}`} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
