import Link from "next/link";
import { Aviso, Chip, Encabezado, Iniciales, tarjeta, botonOscuro } from "@/components/admin/Ui";
import { etiquetaSegmento, listarProveedoresAdmin } from "@/lib/admin";

/** B1 · Lista de proveedores; cada fila abre su vista visual unificada `/admin/proveedores/[id]`. */
const ESTADO: Record<string, { texto: string; tono: "amarillo" | "verde" | "rojo" | "gris" }> = {
  pendiente: { texto: "Pendiente", tono: "amarillo" },
  aprobado: { texto: "Aprobado", tono: "verde" },
  en_revision: { texto: "En revisión", tono: "amarillo" },
  rechazado: { texto: "Rechazado", tono: "rojo" },
  borrador: { texto: "Borrador", tono: "gris" },
  pausado: { texto: "Pausado", tono: "gris" },
  pausado_por_rut: { texto: "Pausado por RUT", tono: "gris" },
  suspendido: { texto: "Suspendido", tono: "rojo" },
};

export const metadata = { title: "Proveedores" };

export default async function Proveedores({ searchParams }: { searchParams: Promise<{ q?: string; ok?: string; error?: string }> }) {
  const sp = await searchParams;
  const filas = await listarProveedoresAdmin(sp.q);

  return (
    <>
      <Encabezado titulo="Proveedores" subtitulo="Todos los perfiles. Cada clic abre la vista visual unificada para revisar, editar y aprobar.">
        <div className="flex flex-wrap items-center gap-3">
          <form className="flex h-11 min-w-0 flex-[0_1_360px] items-center gap-2 rounded-xl border-[1.5px] border-borde-campo bg-white px-3">
            <input name="q" type="search" defaultValue={sp.q} aria-label="Buscar proveedor" placeholder="Nombre, teléfono o slug" className="min-w-0 flex-1 bg-transparent text-[15px] outline-none" />
          </form>
          <Link href="/admin/proveedores/nuevo" className={botonOscuro}>+ Registrar proveedor</Link>
        </div>
      </Encabezado>

      <main className="flex flex-col gap-4 px-5 pb-10 pt-6 lg:px-8">
        <Aviso ok={sp.ok} error={sp.error} />
        <div className={`${tarjeta} overflow-x-auto`}>
          <table className="w-full min-w-[720px] border-collapse text-sm">
            <thead>
              <tr className="bg-crema text-left text-gris">
                <th className="px-[18px] py-3 font-semibold">Proveedor</th>
                <th className="px-3 py-3 font-semibold">Segmento</th>
                <th className="px-3 py-3 font-semibold">Estado</th>
                <th className="px-[18px] py-3"><span className="sr-only">Acción</span></th>
              </tr>
            </thead>
            <tbody>
              {filas.length === 0 ? (
                <tr><td colSpan={4} className="border-t border-borde-suave px-[18px] py-8 text-center text-gris">No hay proveedores.</td></tr>
              ) : filas.map((f) => {
                const e = ESTADO[f.estado] ?? { texto: f.estado, tono: "gris" as const };
                return (
                  <tr key={f.id} className="border-t border-borde-suave">
                    <td className="px-[18px] py-3.5">
                      <span className="flex items-center gap-2.5"><Iniciales nombre={f.nombre} /><span className="flex flex-col"><b>{f.nombre}</b><span className="text-[13px] text-gris">{f.slug}</span></span></span>
                    </td>
                    <td className="px-3 py-3.5">{etiquetaSegmento(f.segmento)}</td>
                    <td className="px-3 py-3.5"><Chip tono={e.tono}>{e.texto}</Chip></td>
                    <td className="px-[18px] py-3.5 text-right"><Link href={`/admin/proveedores/${f.id}`} className="inline-flex h-10 items-center rounded-[10px] bg-tinta px-4 font-semibold text-white">Abrir</Link></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </main>
    </>
  );
}
