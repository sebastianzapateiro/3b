"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { enviarRecordatorios } from "@/lib/recordatorios";
import { exigirBackoffice } from "@/lib/verificacion";

/** B1 · Envía el recordatorio de «completa tu página» a los proveedores marcados. Solo Admin (2FA). */
export async function enviarRecordatoriosAccion(formData: FormData) {
  const actor = await exigirBackoffice(true);
  const ids = z.array(z.uuid()).safeParse(formData.getAll("id"));
  const r = ids.success ? await enviarRecordatorios(ids.data, { id: actor.user.id, rol: actor.rol }) : { error: "Selección no válida." };
  redirect(`/admin/correos?vista=recordatorios&${r.ok ? `ok=${encodeURIComponent(r.ok)}` : `error=${encodeURIComponent(r.error ?? "No se pudo enviar.")}`}`);
}
