/**
 * A0 / P3 · Registro con correo (CU-07, CU-30). La contraseña se genera en el servidor con randomBytes y nunca
 * viaja al navegador ni se muestra: el ingreso es por enlace mágico al correo (regla 7, lógica reutilizable).
 * Better Auth ejecuta aquí los mismos hooks de consentimiento, oficios y borrador que en el registro del cliente.
 */
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { auth } from "@/lib/auth";

const esquema = z.object({
  nombre: z.string().trim().min(2, "Escribe tu nombre.").max(80, "El nombre admite hasta 80 caracteres."),
  correo: z.string().trim().toLowerCase().email("Escribe un correo válido."),
  whatsapp: z.string().trim().max(20).nullish(),
  oficios: z.array(z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)).min(1).max(3).optional(),
  declaraMayorDeEdad: z.literal(true),
  aceptaPoliticas: z.literal(true),
});

const MENSAJES: Record<string, string> = {
  USER_ALREADY_EXISTS: "Ya hay una cuenta con ese correo. Pide un enlace de ingreso.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Ya hay una cuenta con ese correo. Pide un enlace de ingreso.",
  INVALID_EMAIL: "Revisa el correo, parece que tiene un error.",
  FALTA_CONSENTIMIENTO: "Declara que eres mayor de edad y acepta los términos y la política de datos.",
  FALTAN_OFICIOS: "Elige al menos un oficio.",
};

/** Extrae el código y el estado de un error de Better Auth sin depender de su clase concreta. */
function detalleError(e: unknown): { code?: string; status: number; mensaje?: string } {
  const err = e as { status?: unknown; body?: { code?: unknown; message?: unknown }; message?: unknown };
  const code = typeof err?.body?.code === "string" ? err.body.code : undefined;
  const mensaje = typeof err?.body?.message === "string" ? err.body.message : undefined;
  const status = typeof err?.status === "number" ? err.status : 400;
  return { code, status, mensaje };
}

export async function POST(req: Request) {
  const crudo = await req.json().catch(() => null);
  const r = esquema.safeParse(crudo);
  if (!r.success) {
    return Response.json({ error: r.error.issues[0]?.message ?? "Revisa los datos del formulario." }, { status: 400 });
  }

  const { nombre, correo, whatsapp, oficios } = r.data;
  // 32 bytes aleatorios del PRNG del sistema; la clave existe solo para Better Auth y el equipo nunca la ve.
  const password = randomBytes(32).toString("base64url");

  try {
    // `aceptaPoliticas` y `oficios` los leen los hooks de auth.ts, no son columnas del usuario
    // (el tipo inferido de signUpEmail solo declara los campos del usuario, por eso se ensancha aquí).
    const cuerpo = {
      name: nombre,
      email: correo,
      password,
      callbackURL: "/ingreso?verificado=1",
      declaraMayorDeEdad: true,
      aceptaPoliticas: true,
      ...(whatsapp ? { telefono: whatsapp } : {}),
      ...(oficios ? { oficios } : {}),
    };
    await auth.api.signUpEmail({ body: cuerpo, headers: req.headers } as never);
    return Response.json({ ok: true, correo });
  } catch (e) {
    const { code, status, mensaje } = detalleError(e);
    return Response.json(
      { error: (code && MENSAJES[code]) || mensaje || "No pudimos crear tu cuenta. Intenta de nuevo." },
      { status },
    );
  }
}
