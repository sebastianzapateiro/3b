"use client";

/**
 * Localidades de un proveedor para el equipo (CU-51, B1): casillas en 3 columnas agrupadas por ciudad, con «Todo Bogotá»
 * y «Toda Cartagena» primero en su grupo, que marcan o desmarcan las de esa ciudad.
 * Envía cada localidad marcada como `localidad` (el servidor no cambia); los «Todo…» solo ayudan a marcar y no se envían.
 */
import { useState } from "react";
import { CIUDADES, type Ciudad } from "@las3b/shared";

const casilla = "flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg px-2 text-[15px] hover:bg-piedra";

export function SelectorLocalidades({ locs, inicial = [] }: { locs: { id: number; nombre: string; ciudad: string }[]; inicial?: number[] }) {
  const [marcadas, setMarcadas] = useState<number[]>(inicial);
  const grupos = (Object.keys(CIUDADES) as Ciudad[]).map((c) => ({ ciudad: c, locs: locs.filter((l) => l.ciudad === c) })).filter((g) => g.locs.length > 0);
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-2 text-sm font-semibold">Localidades donde trabaja</legend>
      {grupos.map((g) => {
        const ids = g.locs.map((l) => l.id);
        const todas = ids.every((id) => marcadas.includes(id));
        return (
          <div key={g.ciudad} className="flex flex-col gap-0.5">
            {grupos.length > 1 && <span className="px-2 pt-2 text-[13px] font-bold uppercase tracking-[0.6px] text-gris">{CIUDADES[g.ciudad].nombre}</span>}
            <div className="grid grid-cols-1 gap-x-3 gap-y-0.5 sm:grid-cols-2 lg:grid-cols-3">
              <label className={`${casilla} font-semibold`}>
                <input type="checkbox" checked={todas} onChange={() => setMarcadas((m) => (todas ? m.filter((id) => !ids.includes(id)) : [...new Set([...m, ...ids])]))} className="size-[18px] accent-verde" />
                {CIUDADES[g.ciudad].todo}
              </label>
              {g.locs.map((l) => (
                <label key={l.id} className={casilla}>
                  <input type="checkbox" name="localidad" value={l.id} checked={marcadas.includes(l.id)} onChange={() => setMarcadas((m) => (m.includes(l.id) ? m.filter((x) => x !== l.id) : [...m, l.id]))} className="size-[18px] accent-verde" />
                  {l.nombre}
                </label>
              ))}
            </div>
          </div>
        );
      })}
    </fieldset>
  );
}
