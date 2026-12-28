import Link from "next/link";
import { rutaPublicaDe } from "@/lib/ruta-proveedor";
import { redirect } from "next/navigation";
import { Aviso } from "@/components/cuenta";
import { CargaDocumento } from "@/components/CargaDocumento";
import { pendientesAlta, whatsappParaCampo } from "@/lib/alta-proveedor";
import { estadoDocumentos } from "@/lib/documentos";
import { datosParaConfirmar, exigirProveedor } from "@/lib/panel";
import { FormConfirmar } from "./FormConfirmar";

/**
 * P3 / CU-30 / CU-51 · Último paso del alta, propia o asistida: el proveedor revisa sus datos, sube lo que falte,
 * acepta términos y autorizaciones él mismo (Ley 1581, regla 5) y envía su perfil a revisión.
 */
const tarjeta = "flex flex-col gap-3 rounded-[22px] border border-borde-suave bg-white p-5 sm:p-6";
const casilla = "mt-0.5 size-5 flex-none accent-verde";

export const metadata = { title: "Publicar" };

export default async function Confirmar({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { proveedor: p } = await exigirProveedor();
  if (p.estado !== "borrador") redirect("/panel");
  const sp = await searchParams;
  const [datos, docs, alta] = await Promise.all([datosParaConfirmar(p.id), estadoDocumentos(p.id), pendientesAlta(p.id)]);
  const faltan = alta.tareas.filter((t) => !t.ok && !t.opcional);
  const rutaPublica = await rutaPublicaDe(p.id, p.slug);

  return (
    <div className="flex flex-col gap-5">
      {sp.error && <Aviso tono="error">{sp.error}</Aviso>}
      <p className="rounded-[18px] bg-amarillo-suave p-4 text-[15px] leading-normal text-amarillo-oscuro">
        Revisa tus datos y, si todo está bien, publícalo. Pasa primero por la revisión del equipo: los clientes lo ven solo cuando lo apruebe.
      </p>
      {faltan.length > 0 && (
        <section className="flex flex-col gap-2 rounded-[18px] bg-ladrillo-suave p-4 text-[15px] text-ladrillo-oscuro">
          <b>Antes de enviar te falta:</b>
          <ul className="flex flex-col gap-1">
            {faltan.map((t) => <li key={t.clave}><Link href={t.href} className="font-semibold underline">{t.titulo}</Link></li>)}
          </ul>
        </section>
      )}

      <section className={tarjeta}>
        <h2 className="font-display text-2xl font-bold">1. Revisa tus datos</h2>
        <dl className="grid gap-x-4 gap-y-2 text-[15px] sm:grid-cols-[180px_minmax(0,1fr)]">
          <dt className="text-gris">Nombre público</dt><dd>{p.nombre}</dd>
          <dt className="text-gris">WhatsApp</dt><dd>{whatsappParaCampo(p.whatsapp) || "—"}</dd>
          <dt className="text-gris">Tu página</dt><dd className="font-mono text-sm">lastresb.com.co{rutaPublica}</dd>
          <dt className="text-gris">Qué ofreces</dt><dd>{datos.categorias.join(", ") || "—"}</dd>
          <dt className="text-gris">Dónde trabajas</dt><dd>{datos.localidades.join(", ") || "—"}</dd>
          <dt className="text-gris">Servicios con precio</dt><dd>{datos.servicios}</dd>
          <dt className="text-gris">Presentación</dt><dd>{p.presentacion || "—"}</dd>
        </dl>
        <p className="text-sm text-gris">
          ¿Algo no está bien? Corrige tu <Link href="/panel/perfil" className="font-semibold text-verde underline">perfil</Link>, tus{" "}
          <Link href="/panel/servicios" className="font-semibold text-verde underline">servicios</Link> o tus{" "}
          <Link href="/panel/verificacion" className="font-semibold text-verde underline">datos de identidad</Link>.
        </p>
      </section>

      <section className={tarjeta}>
        <h2 className="font-display text-2xl font-bold">2. Tus documentos</h2>
        <div className="flex flex-col gap-2.5">
          {docs.lista.map((d) => <CargaDocumento key={d.tipo} doc={d} />)}
        </div>
        <p className="text-sm text-gris">Son privados: solo los ve el equipo de verificación y cada apertura queda registrada.</p>
      </section>

      <FormConfirmar faltan={faltan.length > 0} exigeAvisoSalud={datos.exigeAvisoSalud} exigeLey1918={datos.exigeLey1918} />
    </div>
  );
}
