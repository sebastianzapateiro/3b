/**
 * A0 / P3 · Registro con correo (CU-07, CU-30). Crea la cuenta y el perfil en borrador,
 * inicia sesión en el navegador y dispara el correo de verificación sin bloquear el acceso al panel.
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
  USER_ALREADY_EXISTS: "Ya hay una cuenta con ese correo. Ingresa con tu correo y contraseña, o usa el enlace de ingreso.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Ya hay una cuenta con ese correo. Ingresa con tu correo y contraseña, o usa el enlace de ingreso.",
  INVALID_EMAIL: "Revisa el correo, parece que tiene un error.",
  FALTA_CONSENTIMIENTO: "Declara que eres mayor de edad y acepta los términos y la política de datos.",
  FALTAN_OFICIOS: "Elige al menos un oficio.",
};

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
  const password = randomBytes(32).toString("base64url");

  try {
    const cuerpo = {
      name: nombre,
      email: correo,
      password,
      callbackURL: "/panel?bienvenida=1",
      declaraMayorDeEdad: true,
      aceptaPoliticas: true,
      ...(whatsapp ? { telefono: whatsapp } : {}),
      ...(oficios ? { oficios } : {}),
    };
    const signUpRes = await auth.api.signUpEmail({ body: cuerpo, headers: req.headers, asResponse: true } as never);
    if (signUpRes instanceof Response) {
      if (!signUpRes.ok) {
        const body = (await signUpRes.json().catch(() => ({}))) as { code?: string; message?: string };
        return Response.json(
          { error: MENSAJES[body.code ?? ""] || body.message || "No pudimos crear tu cuenta. Intenta de nuevo." },
          { status: signUpRes.status },
        );
      }
      const cookies = typeof signUpRes.headers.getSetCookie === "function" ? signUpRes.headers.getSetCookie() : [];
      const respuesta = Response.json({ ok: true, correo, destino: "/panel?bienvenida=1" });
      for (const c of cookies) respuesta.headers.append("set-cookie", c);
      return respuesta;
    }
    return Response.json({ ok: true, correo, destino: "/panel?bienvenida=1" });
  } catch (e) {
    const { code, status, mensaje } = detalleError(e);
    return Response.json(
      { error: (code && MENSAJES[code]) || mensaje || "No pudimos crear tu cuenta. Intenta de nuevo." },
      { status },
    );
  }
}