import { CIUDADES, type Ciudad } from "@las3b/shared";

/**
 * P8 · Casillas de localidades del proveedor (alta y perfil), agrupadas por ciudad: Bogotá y Cartagena.
 * Cada casilla envía `localidad` con el id, como antes; el agrupado es solo visual.
 */
export function CasillasLocalidades({ localidades, elegidas }: { localidades: { id: number; nombre: string; ciudad: string }[]; elegidas: Set<number> }) {
  const grupos = (Object.keys(CIUDADES) as Ciudad[]).map((c) => ({ ciudad: c, locs: localidades.filter((l) => l.ciudad === c) })).filter((g) => g.locs.length > 0);
  return (
    <div className="flex flex-col gap-3">
      {grupos.map((g) => (
        <div key={g.ciudad} className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-tinta-2">{CIUDADES[g.ciudad].nombre}</span>
          <div className="flex flex-wrap gap-2">
            {g.locs.map((l) => (
              <label key={l.id} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-[1.5px] border-borde-campo px-4 py-2 text-sm has-[:checked]:border-verde has-[:checked]:bg-verde has-[:checked]:font-semibold has-[:checked]:text-white">
                <input type="checkbox" name="localidad" value={l.id} defaultChecked={elegidas.has(l.id)} className="size-4 accent-white" />
                {l.nombre}
              </label>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
