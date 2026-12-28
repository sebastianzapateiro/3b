"use client";

/** P2 · Selector «Ordenar por»: el orden se aplica al cambiarlo, sin botón aparte. */
import { useRouter } from "next/navigation";

export function SelectorOrden({ actual, opciones, base }: { actual: string; opciones: { valor: string; texto: string }[]; base: string }) {
  const router = useRouter();
  return (
    <div className="flex min-w-0 shrink-0 items-center">
      <select
        aria-label="Ordenar por"
        value={actual}
        onChange={(e) => {
          const p = new URLSearchParams(base);
          p.delete("pagina");
          p.set("orden", e.target.value);
          router.push(`/proveedores?${p}`, { scroll: false });
        }}
        className="h-9 min-w-0 rounded-xl border-[1.5px] border-borde-campo bg-white px-2 text-xs font-semibold text-tinta"
      >
        {opciones.map((o) => <option key={o.valor} value={o.valor}>{o.texto}</option>)}
      </select>
    </div>
  );
}
