/**
 * P7 · Imagen para compartir la ficha de un proveedor (Open Graph, 1200×630): la vista previa que sale en WhatsApp, Facebook, etc.
 * Muestra lo que el proveedor cargó: su foto de perfil o logo (o, sin ella, su primera foto de trabajo), su nombre, oficios,
 * localidades, calificación y hasta 3 fotos de trabajos. La marca LasTresB va pequeña abajo. Para quien recibe el enlace.
 * Las fotos están en WebP (Storage) y next/og no lo lee: se pasan a JPEG con sharp. Solo se descargan URLs públicas de nuestro Storage.
 */
import { CIUDADES, COLORES, LOCALIDADES_BOGOTA, MARCA, ZONAS_CARTAGENA } from "@las3b/shared";
import { definidas, fuente, MonogramaOg, TAM_OG } from "@/lib/og";
import type { PortafolioCompleto } from "@/lib/portafolio-completo";

/** Descarga una foto pública de nuestro Storage y la devuelve recortada en cuadrado como data URL JPEG; sin ella, undefined. */
async function fotoParaOg(url: string | null | undefined, lado: number): Promise<string | undefined> {
  const base = process.env.SUPABASE_URL?.replace(/\/$/, "");
  if (!url || !base || !url.startsWith(`${base}/storage/v1/object/public/`)) return undefined;
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!r.ok) return undefined;
    const sharp = (await import("sharp")).default;
    const jpeg = await sharp(Buffer.from(await r.arrayBuffer()))
      .rotate()
      .resize(lado, lado, { fit: "cover" })
      .flatten({ background: "#FFFFFF" }) // logos con fondo transparente
      .jpeg({ quality: 82 })
      .toBuffer();
    return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
  } catch {
    return undefined;
  }
}

const iniciales = (nombre: string) =>
  nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");

export async function imagenOgProveedor(p: PortafolioCompleto) {
  const { ImageResponse } = await import("next/og");

  // Foto principal: perfil o logo; si no hay, la primera de trabajos. Las miniaturas, las demás fotos de trabajos.
  const fotosTrabajo = p.fotos.map((f) => f.rutaMiniatura ?? f.ruta);
  const usaTrabajoComoPrincipal = !p.fotoPerfil && fotosTrabajo.length > 0;
  const [principal, ...miniaturas] = await Promise.all([
    fotoParaOg(p.fotoPerfil ?? fotosTrabajo[0], 440),
    ...fotosTrabajo.slice(usaTrabajoComoPrincipal ? 1 : 0, usaTrabajoComoPrincipal ? 4 : 3).map((u) => fotoParaOg(u, 180)),
  ]);
  const extras = definidas(miniaturas);

  const nombre = p.nombre.length > 60 ? `${p.nombre.slice(0, 57)}…` : p.nombre;
  const oficio = p.categorias[0] ?? "Servicios";
  const otrosOficios = p.categorias.slice(1, 3).join(" · ");
  const cartagena = p.ciudad === "cartagena";
  const ciudad = CIUDADES[p.ciudad].nombre;
  const total = cartagena ? ZONAS_CARTAGENA.length : LOCALIDADES_BOGOTA.length;
  const mostrar = cartagena ? 1 : 3; // las zonas de Cartagena tienen nombres largos
  const zona = p.localidades.length >= total ? `toda ${ciudad}` : `${p.localidades.slice(0, mostrar).join(", ") || ciudad}${p.localidades.length > mostrar ? ` y ${p.localidades.length - mostrar} más` : ""}${cartagena && p.localidades.length > 0 ? `, ${ciudad}` : ""}`;
  const calificacion = p.totalResenas ? `Calificación ${p.promedio.toFixed(1).replace(".", ",")} de 5 · ${p.totalResenas} ${p.totalResenas === 1 ? "reseña" : "reseñas"}` : "";
  const llamado = "Escríbele por WhatsApp";

  const fonts = definidas([
    await fuente("Bricolage Grotesque", 800, nombre + oficio + "LasTresB" + iniciales(p.nombre)),
    await fuente("Inter", 600, otrosOficios + "Atiende en También: " + zona + calificacion + llamado + MARCA.dominio + "·"),
  ]);
  const tamNombre = nombre.length > 40 ? 52 : nombre.length > 24 ? 62 : 74;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: COLORES.crema, padding: 56, gap: 52 }}>
        {/* Foto o logo del proveedor */}
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center" }}>
          {principal ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={principal} width={440} height={440} style={{ borderRadius: 36, objectFit: "cover", border: "6px solid #FFFFFF" }} alt="" />
          ) : (
            <div style={{ width: 440, height: 440, borderRadius: 36, background: COLORES.verde, display: "flex", alignItems: "center", justifyContent: "center", color: "#FFFFFF", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 170 }}>
              {iniciales(p.nombre)}
            </div>
          )}
        </div>

        {/* Datos del proveedor */}
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ display: "flex" }}>
              <div style={{ display: "flex", background: COLORES.verde, color: "#FFFFFF", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 26, padding: "8px 20px", borderRadius: 999 }}>{oficio}</div>
            </div>
            <div style={{ display: "flex", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: tamNombre, lineHeight: 1.04, letterSpacing: -1.5, color: COLORES.tinta }}>{nombre}</div>
            {otrosOficios && <div style={{ display: "flex", fontFamily: "Inter", fontWeight: 600, fontSize: 26, color: "#3E4A47" }}>También: {otrosOficios}</div>}
            <div style={{ display: "flex", fontFamily: "Inter", fontWeight: 600, fontSize: 28, color: "#3E4A47" }}>Atiende en {zona}</div>
            {calificacion && <div style={{ display: "flex", fontFamily: "Inter", fontWeight: 600, fontSize: 28, color: COLORES.tinta }}>{calificacion}</div>}
          </div>

          {extras.length > 0 && (
            <div style={{ display: "flex", gap: 14 }}>
              {extras.map((src, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={i} src={src} width={124} height={124} style={{ borderRadius: 18, objectFit: "cover" }} alt="" />
              ))}
            </div>
          )}

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", background: COLORES.tinta, color: "#FFFFFF", fontFamily: "Inter", fontWeight: 600, fontSize: 24, padding: "12px 22px", borderRadius: 14 }}>{llamado}</div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <MonogramaOg ancho={56} />
              <div style={{ display: "flex", fontFamily: "Inter", fontWeight: 600, fontSize: 22, color: COLORES.verde }}>{MARCA.dominio}</div>
            </div>
          </div>
        </div>
      </div>
    ),
    { ...TAM_OG, fonts },
  );
}
