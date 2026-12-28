/**
 * A0 / P3 · Registro de proveedor guiado por el asistente conversacional (CU-30).
 * Crea la cuenta, el perfil en borrador con oficios, localidades y fotos, registra consentimientos y deja trazabilidad.
 * Para la API pública /api/v1/registro-asistente; sin sesión. Regla 7: lógica reutilizable.
 */
import { randomBytes } from "node:crypto";
import { and, eq, inArray, isNotNull, or } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@las3b/db";
import { normalizarWhatsapp } from "@las3b/shared";
import { registrarEvento } from "./actividad";
import { guardarCompletitud } from "./completitud";
import { publicarFotoDesdeBuffer } from "./fotos";
import { parametro } from "./parametros";
import { auth } from "./auth";

const { proveedores, proveedorCategorias, proveedorLocalidades, categorias, localidades, user } = schema;

export const MAX_FOTOS_ASISTENTE = 3;

export const esquemaRegistroAsistente = z.object({
  nombre: z.string().trim().min(2, "Escribe tu nombre.").max(80, "El nombre admite hasta 80 caracteres."),
  whatsapp: z
    .string()
    .trim()
    .transform((v, ctx) => normalizarWhatsapp(v) ?? (ctx.addIssue({ code: "custom", message: "Escribe un WhatsApp válido de Colombia, por ejemplo 300 123 4567." }), z.NEVER)),
  correo: z.string().trim().toLowerCase().email("Escribe un correo válido."),
  oficios: z
    .array(z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/))
    .min(1, "Elige al menos un oficio del catálogo.")
    .max(3, "Puedes elegir hasta 3 oficios."),
  otroOficio: z.string().trim().max(120).optional(),
  localidades: z.array(z.string().min(1)).min(1, "Elige al menos una localidad."),
  todaBogota: z.boolean().optional(),
  declaraMayorDeEdad: z.literal(true, { error: "Debes declarar que eres mayor de edad." }),
  aceptaTerminos: z.literal(true, { error: "Debes aceptar los términos y la política de datos." }),
  declaraAutoriaFotos: z.boolean().optional(),
});

export type DatosRegistroAsistente = z.infer<typeof esquemaRegistroAsistente>;
export type RespuestaRegistroAsistente = { error: string } | { ok: true; correo: string; cookies?: string[] };

function detalleError(e: unknown): { code?: string; status: number; mensaje?: string } {
  const err = e as { status?: unknown; body?: { code?: unknown; message?: unknown }; message?: unknown };
  const code = typeof err?.body?.code === "string" ? err.body.code : undefined;
  const mensaje = typeof err?.body?.message === "string" ? err.body.message : undefined;
  const status = typeof err?.status === "number" ? err.status : 400;
  return { code, status, mensaje };
}

const MENSAJES: Record<string, string> = {
  USER_ALREADY_EXISTS: "Ya hay una cuenta con ese correo. Ingresa en /ingreso.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Ya hay una cuenta con ese correo. Ingresa en /ingreso.",
  INVALID_EMAIL: "Revisa el correo, parece que tiene un error.",
  FALTA_CONSENTIMIENTO: "Debes declarar que eres mayor de edad y aceptar los términos y la política de datos.",
  FALTAN_OFICIOS: "Elige al menos un oficio.",
};

export type ResultadoCorreo = { ok: true; disponible: boolean } | { ok: false; error: string };

export async function correoDisponible(correo: string): Promise<ResultadoCorreo> {
  const limpio = correo.trim().toLowerCase();
  if (!z.string().email().safeParse(limpio).success) {
    return { ok: false, error: "Escribe un correo válido." };
  }
  try {
    const [existe] = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, limpio))
      .limit(1);
    return { ok: true, disponible: !existe };
  } catch (e) {
    console.error("[registro-asistente] No se pudo verificar el correo:", e);
    return { ok: false, error: "No pudimos verificar el correo en este momento. Revisa tu conexión e intenta de nuevo." };
  }
}

/** Crea usuario + proveedor en borrador con los datos del asistente. Las fotos llegan ya validadas en tamaño/count por la ruta. */
export async function registrarDesdeAsistente(
  datos: DatosRegistroAsistente,
  fotos: File[],
  req: Request,
): Promise<RespuestaRegistroAsistente> {
  const fotoMaxMb = await parametro("foto_max_mb");
  if (fotos.length > MAX_FOTOS_ASISTENTE) return { error: `Puedes adjuntar máximo ${MAX_FOTOS_ASISTENTE} fotos.` };
  if (fotos.length > 0 && !datos.declaraAutoriaFotos) return { error: "Confirma que las fotos son de tu trabajo y puedes publicarlas." };

  const slugs = [...new Set(datos.oficios)].slice(0, 3);
  const validas = await db
    .select({ id: categorias.id, slug: categorias.slug })
    .from(categorias)
    .where(and(inArray(categorias.slug, slugs), isNotNull(categorias.padreId), eq(categorias.activa, true)));
  if (validas.length === 0) return { error: "Elige al menos un oficio válido del catálogo." };

  // Localidades: «toda-bogota» y «toda-cartagena» marcan todas las de su ciudad; además, las elegidas una a una.
  const condiciones = [inArray(localidades.slug, [...new Set(datos.localidades)])];
  if (datos.todaBogota || datos.localidades.includes("toda-bogota")) condiciones.push(eq(localidades.ciudad, "bogota"));
  if (datos.localidades.includes("toda-cartagena")) condiciones.push(eq(localidades.ciudad, "cartagena"));
  const locs = await db.select({ id: localidades.id }).from(localidades).where(and(or(...condiciones), eq(localidades.activa, true)));
  if (locs.length === 0) return { error: "Elige al menos una localidad o zona." };

  // Validar fotos antes de crear la cuenta.
  const buffers: { buffer: Buffer; mime: string }[] = [];
  for (const foto of fotos) {
    const mime = mimeDeFoto(foto);
    if (!mime) return { error: "Las fotos deben ser JPG o PNG." };
    if (foto.size <= 0 || foto.size > fotoMaxMb * 1024 * 1024) return { error: `Cada foto debe pesar menos de ${fotoMaxMb} MB.` };
    buffers.push({ buffer: Buffer.from(await foto.arrayBuffer()), mime });
  }

  const cabeceras = new Headers(req.headers);
  const cookie = (cabeceras.get("cookie") ?? "")
    .split(/;\s*/)
    .filter((c) => c && !c.startsWith("l3b_tipo="))
    .concat("l3b_tipo=proveedor")
    .join("; ");
  cabeceras.set("cookie", cookie);

  const password = randomBytes(32).toString("base64url");
  let cookies: string[] = [];
  try {
    const cuerpo = {
      name: datos.nombre,
      email: datos.correo,
      password,
      callbackURL: "/ingreso?verificado=1",
      declaraMayorDeEdad: true,
      aceptaPoliticas: true,
      telefono: datos.whatsapp,
      oficios: validas.map((v) => v.slug),
    };
    // asResponse permite capturar las cookies de sesión y reenviarlas al navegador (flujo chat sin volver a loguearse).
    const signUpRes = await auth.api.signUpEmail({ body: cuerpo, headers: cabeceras, asResponse: true } as never);
    if (signUpRes instanceof Response) {
      cookies = typeof signUpRes.headers.getSetCookie === "function" ? signUpRes.headers.getSetCookie() : [];
      if (!signUpRes.ok) {
        const body = (await signUpRes.json().catch(() => ({}))) as { code?: string; message?: string };
        return { error: MENSAJES[body.code ?? ""] || body.message || "No pudimos crear tu cuenta. Intenta de nuevo." };
      }
    }
  } catch (e) {
    const { code, status, mensaje } = detalleError(e);
    return { error: MENSAJES[code ?? ""] || mensaje || "No pudimos crear tu cuenta. Intenta de nuevo." };
  }

  const [u] = await db.select({ id: user.id }).from(user).where(eq(user.email, datos.correo)).limit(1);
  if (!u) return { error: "La cuenta se creó, pero no pudimos completar el perfil. Ingresa y completa tu perfil." };
  const [p] = await db.select({ id: proveedores.id, notasInternas: proveedores.notasInternas }).from(proveedores).where(eq(proveedores.usuarioId, u.id)).limit(1);
  if (!p) return { error: "La cuenta se creó, pero no pudimos crear el perfil. Ingresa y completa tu perfil." };

  const nota = [
    p.notasInternas?.trim(),
    "Registro por asistente conversacional paso a paso.",
    datos.otroOficio ? `Oficio indicado (otro): ${datos.otroOficio}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  await db.update(proveedores).set({ whatsapp: datos.whatsapp, notasInternas: nota, updatedAt: new Date() }).where(eq(proveedores.id, p.id));

  // Localidades (el borrador inicial no las trae).
  await db.delete(proveedorLocalidades).where(eq(proveedorLocalidades.proveedorId, p.id));
  await db.insert(proveedorLocalidades).values(locs.map((l) => ({ proveedorId: p.id, localidadId: l.id }))).onConflictDoNothing();
  await guardarCompletitud(p.id);

  // Fotos opcionales, misma validación/procesamiento del proyecto.
  for (const foto of buffers) {
    const r = await publicarFotoDesdeBuffer(p.id, foto.buffer, foto.mime, { declaraAutoria: true });
    if ("error" in r) console.error("[registro-asistente] Foto no publicada:", r.error);
  }

  await registrarEvento(p.id, "creado", {
    campos: ["asistente conversacional", "registro guiado"],
    detalle: `Registro paso a paso desde el asistente. Oficios: ${validas.map((v) => v.slug).join(", ")}.${datos.otroOficio ? ` Otro: ${datos.otroOficio}.` : ""}`,
    clave: `asistente:${p.id}`,
  });

  return { ok: true, correo: datos.correo, ...(cookies.length > 0 ? { cookies } : {}) };
}

function mimeDeFoto(archivo: File): "image/jpeg" | "image/png" | null {
  if (archivo.type === "image/jpeg" || archivo.type === "image/png") return archivo.type;
  const ext = archivo.name.split(".").pop()?.toLowerCase();
  if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
  if (ext === "png") return "image/png";
  return null;
}
