/**
 * A0 / P3 · POST /api/v1/registro-asistente — Registro guiado paso a paso desde el asistente conversacional.
 * Crea usuario + proveedor en borrador, guarda oficios/localidades/fotos, registra consentimientos y deja trazabilidad.
 */
import { NextResponse } from "next/server";
import { esquemaRegistroAsistente, registrarDesdeAsistente } from "@/lib/registro-asistente";
import { ipDeLaPeticion } from "@/lib/consentimientos";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const intentos = new Map<string, { n: number; hasta: number }>();
const MAX_POR_IP = 8;

function limitado(ip: string | null) {
  if (!ip) return false;
  const ahora = Date.now();
  const actual = intentos.get(ip);
  if (!actual || actual.hasta < ahora) {
    intentos.set(ip, { n: 1, hasta: ahora + 3_600_000 });
    return false;
  }
  actual.n += 1;
  return actual.n > MAX_POR_IP;
}

function leerLista(fd: FormData, clave: string): string[] {
  const todos = fd.getAll(clave).map(String).filter(Boolean);
  if (todos.length === 1) {
    const v = todos[0]!;
    if (v.startsWith("[")) {
      try {
        const parsed = JSON.parse(v);
        if (Array.isArray(parsed)) return parsed.map(String);
      } catch {}
    }
  }
  return todos;
}

export async function POST(req: Request) {
  const ip = ipDeLaPeticion(req.headers);
  if (limitado(ip)) return NextResponse.json({ error: "Hiciste varias solicitudes seguidas. Intenta de nuevo en un rato." }, { status: 429 });

  const ct = req.headers.get("content-type") ?? "";
  if (!ct.includes("multipart/form-data")) {
    return NextResponse.json({ error: "Formato de solicitud no válido." }, { status: 400 });
  }

  const fd = await req.formData().catch(() => null);
  if (!fd) return NextResponse.json({ error: "No pudimos leer los datos." }, { status: 400 });

  const datos = {
    nombre: String(fd.get("nombre") ?? ""),
    whatsapp: String(fd.get("whatsapp") ?? ""),
    correo: String(fd.get("correo") ?? ""),
    oficios: leerLista(fd, "oficios"),
    otroOficio: String(fd.get("otroOficio") ?? "").trim() || undefined,
    localidades: leerLista(fd, "localidades"),
    todaBogota: String(fd.get("todaBogota") ?? "") === "true",
    declaraMayorDeEdad: String(fd.get("declaraMayorDeEdad") ?? "") === "true",
    aceptaTerminos: String(fd.get("aceptaTerminos") ?? "") === "true",
    declaraAutoriaFotos: String(fd.get("declaraAutoriaFotos") ?? "") === "true",
  };

  const r = esquemaRegistroAsistente.safeParse(datos);
  if (!r.success) return NextResponse.json({ error: r.error.issues[0]?.message ?? "Revisa los datos." }, { status: 400 });

  const fotos = fd.getAll("fotos").filter((v): v is File => v instanceof File && v.size > 0);
  try {
    const res = await registrarDesdeAsistente(r.data, fotos, req);
    if ("error" in res) return NextResponse.json(res, { status: 400 });
    const { cookies, ...body } = res;
    const respuesta = NextResponse.json(body);
    for (const c of cookies ?? []) respuesta.headers.append("set-cookie", c);
    return respuesta;
  } catch (e) {
    console.error("[registro-asistente] Error inesperado:", e);
    return NextResponse.json({ error: "No pudimos crear tu perfil en este momento. Intenta de nuevo." }, { status: 503 });
  }
}
