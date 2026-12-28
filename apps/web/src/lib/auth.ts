/**
 * A0 · Autenticación (Better Auth). Web: cookie httpOnly. App móvil (fase 2): tokens vía /api/auth.
 * Reglas: docs/03-arquitectura.md § Autenticación.
 */
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { magicLink, twoFactor } from "better-auth/plugins";
import { db, schema } from "@las3b/db";
import { ipDeLaPeticion, registrarConsentimientos } from "./consentimientos";
import { POLITICAS_POR_TIPO, tipoDeCabeceras } from "./ingreso";
import { eq } from "drizzle-orm";
import { enviarCorreo } from "./correo";
import { bienvenidaCliente, bienvenidaProveedor, confirmarCorreo, enlaceIngreso, recuperarClave } from "./plantillas";

export const googleHabilitado = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

/** Apple Sign-In: se activa solo cuando existan las credenciales (cuenta de Apple Developer). */
export const appleHabilitado = Boolean(process.env.APPLE_CLIENT_ID && process.env.APPLE_CLIENT_SECRET);

const social = {
  ...(googleHabilitado ? { google: { clientId: process.env.GOOGLE_CLIENT_ID!, clientSecret: process.env.GOOGLE_CLIENT_SECRET! } } : {}),
  ...(appleHabilitado ? { apple: { clientId: process.env.APPLE_CLIENT_ID!, clientSecret: process.env.APPLE_CLIENT_SECRET! } } : {}),
};

/** El sitio puede servirse con y sin «www» (según el dominio principal en Vercel). Better Auth rechaza con
 * INVALID_ORIGIN cualquier origen distinto de BETTER_AUTH_URL, así que se aceptan ambas variantes del mismo dominio.
 */
function origenesConfiables(): string[] {
  const base = process.env.BETTER_AUTH_URL ?? process.env.NEXT_PUBLIC_SITE_URL;
  if (!base) return [];
  try {
    const u = new URL(base);
    const sinWww = u.host.replace(/^www\./, "");
    return [`${u.protocol}//${sinWww}`, `${u.protocol}//www.${sinWww}`];
  } catch {
    return [];
  }
}

/** Slugs de oficio que vienen en el cuerpo del registro (`oficios`), sin repetidos y máximo 3. */
function oficiosDelRegistro(cuerpo: unknown): string[] {
  const crudo = (cuerpo as { oficios?: unknown } | null)?.oficios;
  const ids = Array.isArray(crudo) ? crudo.filter((s): s is string => typeof s === "string" && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s)) : [];
  return [...new Set(ids)].slice(0, 3);
}

export const auth = betterAuth({
  appName: "LasTresB",
  trustedOrigins: origenesConfiables(),
  advanced: {
    // Vercel fija x-real-ip con la IP del cliente. Sin una IP válida, Better Auth junta a todos en un solo
    // contador del límite de intentos (5 ingresos por minuto para todo el sitio).
    ipAddress: { ipAddressHeaders: ["x-real-ip", "x-forwarded-for"] },
  },
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
      twoFactor: schema.twoFactor,
    },
  }),
  emailAndPassword: {
    enabled: true,
    // El registro genera la clave en el servidor (/api/v1/registro) y nadie la ve: el ingreso es por enlace mágico.
    // Se conserva para cuentas del backoffice (clave + TOTP) y para recuperación, no como método habitual.
    minPasswordLength: 8,
    requireEmailVerification: false,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      void enviarCorreo({ para: user.email, ...recuperarClave({ nombre: user.name, url }) });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true,
    autoSignInAfterVerification: true, // entra al panel inmediatamente tras confirmar correo
    sendVerificationEmail: async ({ user, url }) => {
      void enviarCorreo({ para: user.email, ...confirmarCorreo({ nombre: user.name, url }) });
    },
    // Después de confirmar el correo, enviamos un mensaje de bienvenida y indicamos cómo ingresar.
    afterEmailVerification: async (user) => {
      const [prov] = await db.select({ id: schema.proveedores.id }).from(schema.proveedores).where(eq(schema.proveedores.usuarioId, user.id)).limit(1);
      void enviarCorreo({ para: user.email, ...(prov ? bienvenidaProveedor({ nombre: user.name }) : bienvenidaCliente({ nombre: user.name })) });
    },
  },
  socialProviders: social,
  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 días (PWA); el equipo del backoffice, 8 h: ver lib/verificacion.ts
    updateAge: 60 * 60 * 24,
    // La base está lejos (~170 ms por consulta): la sesión se guarda firmada en una cookie y getSession no consulta
    // la base durante 5 min. Costo: cerrar sesiones o suspender una cuenta tarda hasta 5 min en surtir efecto.
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },
  user: {
    additionalFields: {
      declaraMayorDeEdad: { type: "boolean", required: false, defaultValue: false, input: true },
      telefono: { type: "string", required: false, input: true },
    },
  },
  hooks: {
    // CU-07 / RF-19: el registro con correo exige mayoría de edad y aceptar las políticas (casillas no premarcadas).
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/sign-up/email") return;
      if (ctx.body?.declaraMayorDeEdad !== true || ctx.body?.aceptaPoliticas !== true) {
        throw new APIError("BAD_REQUEST", {
          code: "FALTA_CONSENTIMIENTO",
          message: "Debes declarar que eres mayor de edad y aceptar los términos y la política de datos.",
        });
      }
      // El proveedor trae desde el registro sus oficios (1 a 3): con ellos puede empezar a crear sus servicios.
      if (tipoDeCabeceras(ctx.headers) === "proveedor" && oficiosDelRegistro(ctx.body).length === 0) {
        throw new APIError("BAD_REQUEST", { code: "FALTAN_OFICIOS", message: "Elige al menos un oficio." });
      }
    }),
  },
  databaseHooks: {
    // Cuenta eliminada (CU-27) o suspendida: no se crea sesión, sea con clave, Google o enlace de invitación.
    session: {
      create: {
        before: async (s) => {
          const [u] = await db.select({ eliminadoEn: schema.user.eliminadoEn, suspendidoHasta: schema.user.suspendidoHasta }).from(schema.user).where(eq(schema.user.id, s.userId)).limit(1);
          if (u?.eliminadoEn) throw new APIError("FORBIDDEN", { code: "CUENTA_ELIMINADA", message: "Esta cuenta fue eliminada." });
          if (u?.suspendidoHasta && u.suspendidoHasta > new Date()) throw new APIError("FORBIDDEN", { code: "CUENTA_SUSPENDIDA", message: "Tu cuenta está suspendida. Escríbenos si crees que es un error." });
        },
      },
    },
    user: {
      create: {
        after: async (user, ctx) => {
          // Aviso al equipo por cada cuenta nueva con correo o Google (las que crea el equipo no avisan).
          const conGoogle = ctx?.path?.startsWith("/callback") ?? false;
          if (ctx?.path === "/sign-up/email" || conGoogle) {
            const { avisarRegistroAlEquipo } = await import("./avisos-equipo");
            void avisarRegistroAlEquipo({
              nombre: user.name,
              correo: user.email,
              telefono: (user as { telefono?: string | null }).telefono,
              tipo: tipoDeCabeceras(ctx?.headers),
              metodo: conGoogle ? "Google" : "correo y clave",
              oficios: conGoogle ? [] : oficiosDelRegistro(ctx?.body),
            });
          }
          if (ctx?.path !== "/sign-up/email") return;
          // El tipo elegido en /ingreso (cookie): el proveedor acepta sus términos y queda con el borrador del alta
          // (CU-30), así al confirmar el correo e ingresar entra directo a /panel.
          const tipo = tipoDeCabeceras(ctx.headers);
          await registrarConsentimientos(user.id, [...POLITICAS_POR_TIPO[tipo]], {
            ip: ipDeLaPeticion(ctx.headers),
            userAgent: ctx.headers?.get("user-agent") ?? null,
          });
          if (tipo === "proveedor") {
            // Import dinámico: alta-proveedor → documentos → auth formaría un ciclo.
            const { crearBorrador } = await import("./alta-proveedor");
            await crearBorrador(user, ctx.headers, oficiosDelRegistro(ctx.body));
          }
        },
      },
    },
  },
  // Límite por IP: más estricto en los intentos de ingreso y de creación de cuenta.
  rateLimit: {
    enabled: true,
    window: 60,
    max: 30,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-in/social": { window: 60, max: 10 },
      "/sign-up/email": { window: 60, max: 5 },
    },
  },
  // «Confiar en este equipo» dura lo mismo que la sesión del backoffice (8 h); por defecto Better Auth usa 30 días.
  plugins: [
    twoFactor({ issuer: "LasTresB", trustDeviceMaxAge: 8 * 60 * 60 }),
    // Ingreso sin clave: solo cuentas ya registradas y con correo confirmado. Token de un solo uso, hashear en base.
    magicLink({
      expiresIn: 15 * 60,
      disableSignUp: true,
      storeToken: "hashed",
      sendMagicLink: async ({ email, url }) => {
        void enviarCorreo({ para: email, ...enlaceIngreso({ url }) });
      },
    }),
    nextCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;
