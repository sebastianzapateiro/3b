/**
 * P2 · Buscador predictivo. GET /api/v1/sugerencias?q=...
 * Devuelve { categorias, servicios } con datos reales de la base (oficios, términos, servicios publicados).
 * `GET /api/v1/sugerencias?q=&populares=1` → lista inicial de oficios más buscados. Sin datos privados. CORS abierto para el panel.
 */
import { NextResponse } from "next/server";
import { popularesBusqueda, sugerenciasBusqueda } from "@/lib/sugerencias-busqueda";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").slice(0, 120);
  const populares = url.searchParams.get("populares") === "1";
  try {
    if (populares) {
      const categorias = await popularesBusqueda(6);
      return NextResponse.json({ categorias, servicios: [] }, { headers: { "Cache-Control": "public, max-age=30" } });
    }
    if (q.trim().length < 1) return NextResponse.json({ categorias: [], servicios: [] });
    const datos = await sugerenciasBusqueda(q);
    return NextResponse.json(datos, { headers: { "Cache-Control": "public, max-age=15" } });
  } catch {
    return NextResponse.json({ categorias: [], servicios: [] });
  }
}
