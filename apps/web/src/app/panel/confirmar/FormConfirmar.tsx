"use client";

import Link from "next/link";
import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { enviarARevision } from "@/app/panel/actions";
import { AVISO_SERVICIOS_SALUD } from "@las3b/shared";
import { enviarEvento } from "@/lib/analitica-eventos";

const tarjeta = "flex flex-col gap-3 rounded-[22px] border border-borde-suave bg-white p-5 sm:p-6";
const casilla = "mt-0.5 size-5 flex-none accent-verde";

export function FormConfirmar({ faltan, exigeAvisoSalud, exigeLey1918 }: { faltan: boolean; exigeAvisoSalud: boolean; exigeLey1918: boolean }) {
  const router = useRouter();
  const [estado, accion, pendiente] = useActionState(enviarARevision, null);

  useEffect(() => {
    if (!estado?.ok) return;
    enviarEvento("proveedor_enviado_revision", { origen: "panel_confirmar" });
    router.push("/panel?ok=" + encodeURIComponent("Listo: enviaste tu perfil a revisión. Te avisamos cuando quede publicado."));
  }, [estado, router]);

  return (
    <form action={accion} className={tarjeta}>
      <h2 className="font-display text-2xl font-bold">3. Acepta y publica</h2>
      {estado?.error && <p role="alert" className="rounded-[14px] bg-ladrillo-suave px-4 py-3 text-sm text-ladrillo-oscuro">{estado.error}</p>}
      <fieldset className="flex flex-col gap-3 text-sm leading-snug text-tinta-2">
        <legend className="sr-only">Autorizaciones</legend>
        <label className="flex items-start gap-2"><input type="checkbox" name="aceptaTerminosProveedor" required className={casilla} /><span>Acepto los <Link href="/terminos-proveedores" target="_blank" className="font-semibold text-verde underline">términos de uso para proveedores</Link> y entiendo que el servicio, el precio y la garantía los acuerdo con cada cliente.</span></label>
        <label className="flex items-start gap-2"><input type="checkbox" name="aceptaDatos" required className={casilla} /><span>Autorizo el tratamiento de mis datos personales (documento, fecha de nacimiento y, solo si decido darla, mi dirección) y, si decido subirla, la foto de mi documento, para verificar mi identidad. Entiendo que es privada y que subirla es voluntario, según la <Link href="/privacidad" target="_blank" className="font-semibold text-verde underline">política de tratamiento de datos</Link>.</span></label>
        <label className="flex items-start gap-2"><input type="checkbox" name="declaraNoPermitidos" required className={casilla} /><span>Declaro que no ofreceré transporte de personas, cuidado de personas, enfermería ni otros servicios de salud (salvo veterinaria y fisioterapia).</span></label>
        {exigeAvisoSalud && (
          <label className="flex items-start gap-2 rounded-[14px] border-2 border-amarillo-oscuro bg-amarillo-suave p-3"><input type="checkbox" name="aceptaAvisoSalud" required className={casilla} /><span><b>Aviso importante.</b> {AVISO_SERVICIOS_SALUD}</span></label>
        )}
        {exigeLey1918 && (
          <label className="flex items-start gap-2"><input type="checkbox" name="autorizaLey1918" required className={casilla} /><span>Mi categoría trabaja con menores. Autorizo la consulta de antecedentes en el registro de inhabilidades (Ley 1918 de 2018) para recibir la insignia «Apto para menores».</span></label>
        )}
      </fieldset>
      <button type="submit" disabled={faltan || pendiente} className="h-[52px] rounded-campo bg-tinta text-base font-semibold text-white disabled:opacity-40">{pendiente ? "Enviando..." : "Publicar"}</button>
    </form>
  );
}
