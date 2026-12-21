"use client";

/**
 * P2 / CU-30 · Banner visual rotativo de la grilla de /proveedores.
 * - Solo en la vista general (sin búsqueda ni filtros): la página decide si lo intercala.
 * - Rota cada 5 s con fundido; se pausa al pasar el mouse (y con el foco del teclado).
 * - Con `prefers-reduced-motion` no rota solo ni anima: los puntos siguen cambiando a mano.
 * - Ocupa el alto de la fila (`h-full`) con las imágenes en `object-cover`: nunca descuadra la grilla ni provoca CLS.
 * - Toda la tarjeta abre el ingreso/registro de proveedores; los puntos quedan por encima para elegir otro banner.
 */
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

export type BannerProveedor = { src: string; alt: string };

/** Los 4 banners (public/images/banners, webp de 1000×500). */
export const BANNERS_PROVEEDORES: BannerProveedor[] = [
  { src: "/images/banners/plomeria.webp", alt: "Proveedor de plomería en Bogotá arreglando una fuga bajo el lavaplatos" },
  { src: "/images/banners/pintura.webp", alt: "Proveedor de pintura y acabados en Bogotá renovando un muro" },
  { src: "/images/banners/aseo.webp", alt: "Proveedor de aseo y limpieza del hogar en Bogotá" },
  { src: "/images/banners/compara-opciones.webp", alt: "Compara proveedores del hogar en Bogotá por zona, especialidad y precio" },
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
      className="relative h-full min-h-[240px] overflow-hidden rounded-[20px] border border-borde-suave bg-crema sm:min-h-[280px]"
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
          className={`object-cover object-center ${reducido ? "" : "transition-opacity duration-700"} ${i === activo ? "opacity-100" : "opacity-0"}`}
          priority={i === 0}
        />
      ))}

      {/* Toda la tarjeta lleva al ingreso/registro de proveedores. */}
      <Link href="/ingreso" aria-label="Inscribirme como proveedor en LasTresB" className="absolute inset-0 z-10" />

      {/* Franja inferior para que los puntos se lean sobre cualquier imagen. */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-20 bg-gradient-to-t from-black/45 to-transparent" />
      <div className="absolute inset-x-0 bottom-1.5 z-20 flex items-center justify-center gap-1">
        {banners.map((b, i) => (
          <button
            key={b.src}
            type="button"
            onClick={() => setActivo(i)}
            aria-label={`Ver banner ${i + 1} de ${banners.length}: ${b.alt}`}
            aria-current={i === activo ? "true" : undefined}
            className="flex size-8 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <span aria-hidden="true" className={`h-2 rounded-full bg-white transition-all ${reducido ? "" : "duration-300"} ${i === activo ? "w-5 opacity-100" : "w-2 opacity-60 hover:opacity-100"}`} />
          </button>
        ))}
      </div>
    </div>
  );
}
