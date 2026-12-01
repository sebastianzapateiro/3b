import Link from "next/link";

/**
 * P2 / CU-30 · Tarjeta promocional del listado de proveedores: invita a quien ofrece el oficio a crear su perfil.
 * Se intercala cada 9 fichas en /proveedores (app/proveedores/page.tsx); no muestra datos de nadie.
 */
export function PromoProveedores() {
  return (
    <aside aria-label="Invita a proveedores a crear su perfil" className="flex h-full flex-col justify-center gap-2.5 rounded-[20px] border-2 border-dashed border-verde bg-[#F5EFE4] p-5">
      <h2 className="font-display text-lg font-bold leading-tight text-tinta">¿Trabajas en este oficio en Bogotá o Cartagena?</h2>
      <p className="text-sm leading-snug text-tinta-2">Aparece cuando busquen tus servicios y recibe contactos directos por WhatsApp sin comisiones.</p>
      <Link
        href="/ingreso"
        className="mt-1 inline-flex h-11 items-center justify-center self-start rounded-campo bg-verde px-5 text-[15px] font-semibold text-white transition-colors hover:bg-verde-oscuro"
      >
        Crear mi perfil gratis →
      </Link>
    </aside>
  );
}
