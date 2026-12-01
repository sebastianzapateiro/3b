"use client";

/**
 * Localidades de un proveedor (CU-51, B1): agrupadas por zona, con «Toda Bogotá», «Toda la zona»,
 * contador y chips compactos. Envía cada localidad marcada como `localidad` (mismo contrato); los botones solo marcan.
 */
import { useMemo, useState } from "react";

type Loc = { id: number; nombre: string };

const ZONAS: { nombre: string; slugs: string[] }[] = [
  { nombre: "Norte", slugs: ["usaquen", "chapinero"] },
  { nombre: "Noroccidente", slugs: ["suba", "barrios-unidos", "engativa"] },
  { nombre: "Centro y Oriente", slugs: ["santa-fe", "la-candelaria", "teusaquillo", "los-martires", "antonio-narino", "puente-aranda", "san-cristobal"] },
  { nombre: "Suroccidente", slugs: ["kennedy", "bosa", "fontibon"] },
  { nombre: "Sur", slugs: ["rafael-uribe-uribe", "ciudad-bolivar", "usme", "tunjuelito", "sumapaz"] },
];

function normalizar(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function ChipLoc({ loc, marcada, alCambiar }: { loc: Loc; marcada: boolean; alCambiar: () => void }) {
  return (
    <label className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition sm:text-sm ${marcada ? "border-verde bg-verde text-white" : "border-borde-campo bg-white text-tinta-2 hover:border-verde/50 hover:bg-piedra"}`}>
      <input type="checkbox" name="localidad" value={loc.id} checked={marcada} onChange={alCambiar} className="sr-only" />
      <span aria-hidden="true" className={`flex size-4 items-center justify-center rounded border text-[10px] ${marcada ? "border-white/60 bg-white/20 text-white" : "border-borde-campo text-transparent"}`}>✓</span>
      {loc.nombre}
    </label>
  );
}

export function SelectorLocalidades({ locs, inicial = [] }: { locs: Loc[]; inicial?: number[] }) {
  const [marcadas, setMarcadas] = useState<number[]>(inicial);

  const grupos = useMemo(() => {
    const porSlug = new Map(locs.map((l) => [normalizar(l.nombre), l]));
    const usados = new Set<number>();
    const zonas = ZONAS.map((z) => {
      const items = z.slugs.map((s) => porSlug.get(s)).filter((l): l is Loc => Boolean(l));
      items.forEach((l) => usados.add(l.id));
      return { nombre: z.nombre, locs: items };
    }).filter((z) => z.locs.length > 0);
    const resto = locs.filter((l) => !usados.has(l.id));
    if (resto.length > 0) zonas.push({ nombre: "Otras zonas", locs: resto });
    return zonas;
  }, [locs]);

  const idsTodas = useMemo(() => locs.map((l) => l.id), [locs]);
  const todoBogota = locs.length > 0 && marcadas.length === locs.length;

  const alternar = (id: number) => setMarcadas((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]));
  const alternarZona = (ids: number[]) => {
    const completa = ids.every((id) => marcadas.includes(id));
    setMarcadas((m) => (completa ? m.filter((id) => !ids.includes(id)) : [...new Set([...m, ...ids])]));
  };

  return (
    <fieldset className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <legend className="text-sm font-semibold">Localidades donde trabaja</legend>
        <span className="rounded-full bg-piedra px-2.5 py-1 text-xs font-medium text-tinta-2">
          {marcadas.length} de {locs.length} seleccionadas
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setMarcadas(todoBogota ? [] : idsTodas)}
          className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition ${todoBogota ? "border-verde bg-verde text-white" : "border-verde/40 bg-verde-suave text-verde-oscuro hover:bg-verde/10"}`}
        >
          <span aria-hidden="true" className={`flex size-4 items-center justify-center rounded border text-[10px] ${todoBogota ? "border-white/60 bg-white/20" : "border-verde/40"}`}>{todoBogota ? "✓" : ""}</span>
          Toda Bogotá
        </button>
        {marcadas.length > 0 && (
          <button type="button" onClick={() => setMarcadas([])} className="inline-flex min-h-10 items-center px-2 text-sm font-medium text-gris hover:text-tinta">
            Limpiar
          </button>
        )}
      </div>

      <div className="flex flex-col gap-3">
        {grupos.map((z) => {
          const ids = z.locs.map((l) => l.id);
          const n = ids.filter((id) => marcadas.includes(id)).length;
          const completa = n === ids.length && ids.length > 0;
          return (
            <div key={z.nombre} className="rounded-2xl border border-borde-suave bg-crema/40 p-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-tinta">{z.nombre}</span>
                  {n > 0 && <span className="rounded-full bg-verde-suave px-2 py-0.5 text-[11px] font-semibold text-verde-oscuro">{n}</span>}
                </div>
                <button type="button" onClick={() => alternarZona(ids)} className="text-xs font-semibold text-verde hover:text-verde-oscuro">
                  {completa ? "Quitar zona" : "Toda la zona"}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {z.locs.map((l) => <ChipLoc key={l.id} loc={l} marcada={marcadas.includes(l.id)} alCambiar={() => alternar(l.id)} />)}
              </div>
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}