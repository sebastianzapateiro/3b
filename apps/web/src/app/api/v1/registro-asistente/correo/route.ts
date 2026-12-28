/**
 * A0 · POST /api/v1/registro-asistente/correo — Verifica si un correo ya está registrado (paso 3 del asistente).
 */
import { NextResponse } from "next/server";
import { z } from "zod";
import { correoDisponible } from "@/lib/registro-asistente";
import { ipDeLaPeticion } from "@/lib/consentimientos";

export const dynamic = "force-dynamic";

const intentos = new Map<string, { n: number; hasta: number }>();
const MAX_POR_IP = 20;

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

const esquema = z.object({ correo: z.string().trim().toLowerCase().email() });

export async function POST(req: Request) {
  const ip = ipDeLaPeticion(req.headers);
  if (limitado(ip)) return NextResponse.json({ error: "Espera un momento e intenta de nuevo." }, { status: 429 });
  const cuerpo = await req.json().catch(() => null);
  const r = esquema.safeParse(cuerpo);
  if (!r.success) return NextResponse.json({ error: "Escribe un correo válido." }, { status: 400 });

  try {
    const resultado = await correoDisponible(r.data.correo);
    if (!resultado.ok) {
      return NextResponse.json({ error: resultado.error }, { status: 503 });
    }
    if (!resultado.disponible) {
      return NextResponse.json({ disponible: false, error: "Ya hay una cuenta con ese correo. Puedes ingresar en /ingreso." });
    }
    return NextResponse.json({ disponible: true });
  } catch (e) {
    console.error("[registro-asistente/correo] Error inesperado:", e);
    return NextResponse.json({ error: "No pudimos verificar el correo en este momento. Intenta de nuevo." }, { status: 503 });
  }
}
