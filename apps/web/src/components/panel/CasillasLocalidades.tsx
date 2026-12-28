"use client";

/**
 * Localidades del proveedor (panel alta/perfil): misma UX moderna, contrato CasillasLocalidades.
 * Mantiene `name="localidad"`, `localidades` y `elegidas: Set<number>` para autoguardado/forms.
 */
import { useMemo, useState } from "react";
import { CIUDADES, type Ciudad } from "@las3b/shared";

type Loc = { id: number; nombre: string; ciudad: string };

const ZONAS_BOGOTA: { nombre: string; slugs: string[] }[] = [
  { nombre: "Norte", slugs: ["usaquen", "chapinero"] },
  { nombre: "Noroccidente", slugs: ["suba", "barrios-unidos", "engativa"] },
  { nombre: "Centro y Oriente", slugs: ["santa-fe", "la-candelaria", "teusaquillo", "los-martires", "antonio-narino", "puente-aranda", "san-cristobal"] },
  { nombre: "Suroccidente", slugs: ["kennedy", "bosa", "fontibon"] },
  { nombre: "Sur", slugs: ["rafael-uribe-uribe", "ciudad-bolivar", "usme", "tunjuelito", "sumapaz"] },
];

function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function Chip({ id, nombre, marcada, alCambiar }: { id: number; nombre: string; marcada: boolean; alCambiar: () => void }) {
  return (
    <label className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition sm:text-sm ${marcada ? "border-verde bg-verde text-white" : "border-borde-campo bg-white text-tinta-2 hover:border-verde/50 hover:bg-piedra"}`}>
      <input type="checkbox" name="localidad" value={id} checked={marcada} onChange={alCambiar} className="sr-only" />
      <span aria-hidden="true" className={`flex size-4 items-center justify-center rounded border text-[10px] ${marcada ? "border-white/60 bg-white/20 text-white" : "border-borde-campo text-transparent"}`}>✓</span>
      {nombre}
    </label>
  );
}

export function CasillasLocalidades({ localidades, elegidas }: { localidades: Loc[]; elegidas: Set<number> }) {
  const [marcadas, setMarcadas] = useState<number[]>([...elegidas]);

  const ciudades = useMemo(() => {
    return (Object.keys(CIUDADES) as Ciudad[]).map((c) => {
      const items = localidades.filter((l) => l.ciudad === c);
      if (items.length === 0) return null;
      if (c === "bogota") {
        const porSlug = new Map(items.map((l) => [normalizar(l.nombre), l]));
        const usados = new Set<number>();
        const zonas = ZONAS_BOGOTA.map((z) => {
          const zlocs = z.slugs.map((s) => porSlug.get(s)).filter((l): l is Loc => Boolean(l));
          zlocs.forEach((l) => usados.add(l.id));
          return { nombre: z.nombre, locs: zlocs };
        }).filter((z) => z.locs.length > 0);
        const resto = items.filter((l) => !usados.has(l.id));
        if (resto.length > 0) zonas.push({ nombre: "Otras zonas", locs: resto });
        return { ciudad: c, nombre: CIUDADES[c].nombre, locs: items, zonas };
      }
      return { ciudad: c, nombre: CIUDADES[c].nombre, locs: items, zonas: [{ nombre: CIUDADES[c].nombre, locs: items }] };
    }).filter((g): g is NonNullable<typeof g> => Boolean(g));
  }, [localidades]);

  const idsTodas = useMemo(() => localidades.map((l) => l.id), [localidades]);
  const alternar = (id: number) => setMarcadas((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]));
  const alternarIds = (ids: number[]) => {
    const completa = ids.length > 0 && ids.every((id) => marcadas.includes(id));
    setMarcadas((m) => (completa ? m.filter((id) => !ids.includes(id)) : [...new Set([...m, ...ids])]));
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold text-tinta-2">¿Dónde trabajas?</span>
        <span className="rounded-full bg-piedra px-2.5 py-1 text-xs font-medium text-tinta-2">{marcadas.length} de {localidades.length} seleccionadas</span>
      </div>

      <div className="flex flex-wrap gap-2">
        {ciudades.map((c) => {
          const ids = c.locs.map((l) => l.id);
          const completa = ids.length > 0 && ids.every((id) => marcadas.includes(id));
          const etiqueta = c.ciudad === "bogota" ? "Toda Bogotá" : (CIUDADES[c.ciudad]?.todo ?? `Toda ${c.nombre}`);
          return (
            <button key={c.ciudad} type="button" onClick={() => alternarIds(ids)} className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition ${completa ? "border-verde bg-verde text-white" : "border-verde/40 bg-verde-suave text-verde-oscuro hover:bg-verde/10"}`}>
              <span aria-hidden="true" className={`flex size-4 items-center justify-center rounded border text-[10px] ${completa ? "border-white/60 bg-white/20" : "border-verde/40"}`}>{completa ? "✓" : ""}</span>
              {etiqueta}
            </button>
          );
        })}
        {marcadas.length > 0 && <button type="button" onClick={() => setMarcadas([])} className="inline-flex min-h-10 items-center px-2 text-sm font-medium text-gris hover:text-tinta">Limpiar</button>}
      </div>

      <div className="flex flex-col gap-4">
        {ciudades.map((c) => (
          <div key={c.ciudad} className="flex flex-col gap-3">
            {ciudades.length > 1 && <span className="text-xs font-bold uppercase tracking-[0.6px] text-gris">{c.nombre}</span>}
            {c.zonas.map((z) => {
              const ids = z.locs.map((l) => l.id);
              const n = ids.filter((id) => marcadas.includes(id)).length;
              const completa = n === ids.length && ids.length > 0;
              return (
                <div key={`${c.ciudad}-${z.nombre}`} className="rounded-2xl border border-borde-suave bg-crema/40 p-3">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-tinta">{z.nombre}</span>
                      {n > 0 && <span className="rounded-full bg-verde-suave px-2 py-0.5 text-[11px] font-semibold text-verde-oscuro">{n}</span>}
                    </div>
                    {ids.length > 1 && <button type="button" onClick={() => alternarIds(ids)} className="text-xs font-semibold text-verde hover:text-verde-oscuro">{completa ? "Quitar zona" : "Toda la zona"}</button>}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {z.locs.map((l) => <Chip key={l.id} id={l.id} nombre={l.nombre} marcada={marcadas.includes(l.id)} alCambiar={() => alternar(l.id)} />)}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
