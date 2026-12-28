/**
 * B1 · Pide una URL firmada de un solo uso para que el equipo suba la foto de perfil de un proveedor (bucket `privado`).
 * POST { mime, bytes } → { camino, url }. Después: PUT de la foto a `url` y POST /api/v1/admin/proveedores/[id]/foto-perfil.
 * Solo rol admin. Reutiliza `prepararFoto` (mismas validaciones que el panel del proveedor).
 */
import { NextResponse } from "next/server";
import { z } from "zod";
import { prepararFoto } from "@/lib/fotos";
import { verificarSesionAdmin } from "@/lib/verificacion";

export const dynamic = "force-dynamic";

const cuerpo = z.object({ mime: z.string().max(60), bytes: z.number().int() });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const v = await verificarSesionAdmin();
  if (v.error || !v.user || !v.rol) return NextResponse.json({ error: "Sin acceso al backoffice" }, { status: 401 });
  if (!v.roles.includes("admin")) return NextResponse.json({ error: "Solo los administradores pueden editar la foto de perfil." }, { status: 403 });
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) return NextResponse.json({ error: "Proveedor no válido" }, { status: 400 });
  const datos = cuerpo.safeParse(await req.json().catch(() => null));
  if (!datos.success) return NextResponse.json({ error: "Datos incompletos" }, { status: 400 });
  const r = await prepararFoto(id, datos.data, true);
  return "error" in r ? NextResponse.json(r, { status: 422 }) : NextResponse.json(r);
}
