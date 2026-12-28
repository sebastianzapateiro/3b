"use client";

/** P2 · Selector «Ordenar por»: ordena servicios o cambia a la vista por proveedores, sin botón aparte. */
import { useRouter } from "next/navigation";
import { CONTROL_FILA } from "@/components/BuscadorProveedores";
import { VISTA_SERVICIOS, paramsSelectorOrden } from "@/lib/filtros";

type Opcion = { valor: string; texto: string };

export function SelectorOrden({ actual, opciones, base, compacta = false }: { actual: string; opciones: Opcion[]; base: string; compacta?: boolean }) {
  const router = useRouter();
  // En móvil el texto visible por defecto es «Ordenar»; «Servicios» sigue en el desplegable para volver a esa vista.
  const valor = compacta && actual === VISTA_SERVICIOS ? "" : actual;
  return (
    <div className="flex min-w-0 shrink-0 items-center">
      <select
        aria-label="Ordenar por"
        value={valor}
        onChange={(e) => router.push(`/proveedores?${paramsSelectorOrden(base, e.target.value)}`, { scroll: false })}
        className={compacta
          ? `${CONTROL_FILA} shrink-0 appearance-none border-[1.5px] border-borde-campo bg-white px-3 text-tinta`
          : "h-9 min-w-0 rounded-xl border-[1.5px] border-borde-campo bg-white px-2 text-xs font-semibold text-tinta"}
      >
        {compacta && <option value="" disabled hidden>Ordenar</option>}
        {opciones.map((o) => <option key={o.valor} value={o.valor}>{o.texto}</option>)}
      </select>
    </div>
  );
}
