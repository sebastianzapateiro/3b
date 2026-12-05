import Link from "next/link";

/**
 * P2 / CU-30 · Tarjeta promocional del listado de proveedores: invita a quien ofrece el oficio a crear su perfil.
 * Se intercala cada 9 fichas en /proveedores (app/proveedores/page.tsx); no muestra datos de nadie.
 */
export function PromoProveedores() {
  return (
    <aside aria-label="Invita a proveedores a crear su perfil" className="flex h-full flex-col justify-center gap-2.5 rounded-[20px] border border-borde-suave bg-white p-5">
      <h2 className="font-display text-lg font-bold leading-tight text-tinta">¿Ofreces servicios en Bogotá?</h2>
      <p className="text-sm leading-snug text-tinta-2">Haz que encuentren tu trabajo en LasTresB. Crea tu perfil gratis y permite que nuevos clientes conozcan tus servicios y te contacten directamente.</p>
      <Link
        href="/ingreso"
        className="mt-1 inline-flex h-[38px] items-center justify-center self-start rounded-[12px] bg-verde px-5 text-[14px] font-semibold text-white transition-colors hover:bg-verde-oscuro"
      >
        Crear mi perfil gratis
      </Link>
    </aside>
  );
}
