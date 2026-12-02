/**
 * B1 · Confirma la foto de perfil que el equipo subió a nombre de un proveedor: valida el tipo real, la convierte a WebP
 * cuadrado y la publica. POST { camino, declaraAutoria, perfil? }. Solo rol admin. Queda en `auditoria` (regla 3).
 * Reutiliza `confirmarFotoPerfil`. La foto es pública; los datos privados no se tocan.
 */
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@las3b/db";
import { auditar } from "@/lib/auditoria";
import { confirmarFotoPerfil } from "@/lib/fotos";
import { verificarSesionAdmin } from "@/lib/verificacion";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const cuerpo = z.object({ camino: z.string().max(200), declaraAutoria: z.boolean(), perfil: z.boolean().optional() });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const v = await verificarSesionAdmin();
  if (v.error || !v.user || !v.rol) return NextResponse.json({ error: "Sin acceso al backoffice" }, { status: 401 });
  if (!v.roles.includes("admin")) return NextResponse.json({ error: "Solo los administradores pueden editar la foto de perfil." }, { status: 403 });
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) return NextResponse.json({ error: "Proveedor no válido" }, { status: 400 });
  const datos = cuerpo.safeParse(await req.json().catch(() => null));
  if (!datos.success) return NextResponse.json({ error: "Datos incompletos" }, { status: 400 });
  const r = await confirmarFotoPerfil(id, { camino: datos.data.camino, autoriza: datos.data.declaraAutoria });
  if ("error" in r) return NextResponse.json(r, { status: 422 });
  await auditar({ actorId: v.user.id, rol: v.rol, accion: "foto_perfil_cargada_equipo", objetoTipo: "proveedor", objetoId: id });
  const [p] = await db.select({ slug: schema.proveedores.slug }).from(schema.proveedores).where(eq(schema.proveedores.id, id)).limit(1);
  revalidatePath(`/admin/proveedores/${id}`);
  if (p) revalidatePath(`/${p.slug}`);
  return NextResponse.json(r, { status: 201 });
}
