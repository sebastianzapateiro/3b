"use client";

/** P2 · Selector «Ordenar por»: ordena servicios o cambia a la vista por proveedores, sin botón aparte. */
import { useRouter } from "next/navigation";
import { paramsSelectorOrden } from "@/lib/filtros";

type Opcion = { valor: string; texto: string };

export function SelectorOrden({ actual, opciones, base, compacta = false }: { actual: string; opciones: Opcion[]; base: string; compacta?: boolean }) {
  const router = useRouter();
  return (
    <div className="flex min-w-0 shrink-0 items-center">
      <select
        aria-label="Ordenar por"
        value={actual}
        onChange={(e) => router.push(`/proveedores?${paramsSelectorOrden(base, e.target.value)}`, { scroll: false })}
        className={compacta
          ? "h-12 w-[112px] shrink-0 truncate rounded-[14px] border-[1.5px] border-borde-campo bg-white px-2.5 text-[13px] font-semibold text-tinta"
          : "h-9 min-w-0 rounded-xl border-[1.5px] border-borde-campo bg-white px-2 text-xs font-semibold text-tinta"}
      >
        {opciones.map((o) => <option key={o.valor} value={o.valor}>{o.texto}</option>)}
      </select>
    </div>
  );
}
