/** P2 · Conteos de proveedores por oficio para las sugerencias de la home. Público, sin datos privados. */
import { conteosPorOficio } from "@/lib/conteos-oficios";

/** Se consulta en cada petición (no se prerenderiza al compilar: la base no siempre está disponible en el build). */
export const dynamic = "force-dynamic";

/** Los conteos cambian poco: la CDN los guarda 5 minutos. */
export async function GET() {
  const conteos = await conteosPorOficio();
  return Response.json(conteos, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } });
}
