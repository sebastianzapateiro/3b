import Link from "next/link";
import { rutaProveedor } from "@las3b/shared";
import type { ResultadoServicio } from "@/lib/busqueda";
import { avatarClass, getAvatarInfo } from "@/lib/avatar-helper";
import { fotoGenericaPara } from "@/lib/foto-generica";

const pesos = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
const POR: Record<string, string> = {
  visita: "por visita",
  hora: "por hora",
  clase: "por clase",
  metro2: "por m²",
  trayecto: "por trayecto",
  trabajo: "por trabajo",
};

function IconoWhatsApp() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 11.5a8.4 8.4 0 0 1-12.6 7.3L3 21l2.3-5.2A8.5 8.5 0 1 1 21 11.5z" />
    </svg>
  );
}

function IconoTelefono() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.7 2z" />
    </svg>
  );
}

export function TarjetaServicio({ s, telefono, origen = "busqueda" }: { s: ResultadoServicio; telefono?: string; origen?: string }) {
  const p = s.proveedor;
  const perfil = rutaProveedor(p.slug, s.oficio ?? undefined);
  // Misma cascada que el perfil y la tarjeta de proveedor: una sola regla en `getAvatarInfo`
  // (foto de perfil → trabajos → silueta del oficio → iniciales como último recurso).
  const avatar = getAvatarInfo({
    fotoPerfil: p.fotoPerfil,
    fotos_trabajos: (s as ResultadoServicio & { fotos_trabajos?: { url?: string; ruta?: string }[] }).fotos_trabajos,
    fotoGenerica: fotoGenericaPara(s.oficio ? [s.oficio] : []),
    nombre: p.nombre || s.nombre,
  });

  return (
    <article className="flex h-full flex-col rounded-[20px] border border-borde-suave bg-white p-4 shadow-[0_2px_10px_rgba(27,38,35,0.05)]">
      <div className="flex flex-col gap-1.5">
        {s.oficio && <span className="block truncate text-[11px] font-semibold uppercase tracking-wide text-[#0F6B5C]">{s.oficio}</span>}

        <h3 className="font-display text-lg font-bold leading-tight text-tinta">{s.nombre}</h3>

        {s.descripcion && (
          <p className="line-clamp-2 text-[13px] leading-snug text-tinta-2">{s.descripcion}</p>
        )}
      </div>

      {/* Avatar discreto del proveedor; sin etiquetas internas */}
      <div className="mt-3 flex items-center gap-2">
        {avatar.url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatar.url} alt={`${p.nombre}${s.oficio ? `, ${s.oficio.toLowerCase()} en Bogotá` : ""}`} className={avatarClass(avatar.type, "md")} />
        ) : (
          <span className={avatarClass(avatar.type, "md")} aria-hidden="true">{avatar.iniciales}</span>
        )}
        <b className="line-clamp-2 font-display text-base leading-tight">{p?.nombre || ""}</b>
      </div>

      {s.serviciosMas ? (
        <Link href={perfil} className="mt-1 self-start text-[12px] font-semibold leading-tight text-verde-oscuro underline">
          Ver {s.serviciosMas} {s.serviciosMas === 1 ? "servicio más" : "servicios más"}
        </Link>
      ) : null}

      <p className="mt-3 self-start rounded-xl border border-borde-suave bg-gris-claro px-3 py-2 text-[14px] text-tinta">
        {s.precioDesde != null ? (
          <>
            <span className="text-gris">Desde </span>
            <b className="text-lg font-bold">{pesos.format(s.precioDesde)}</b>
            <span className="text-gris"> {POR[s.unidad] ?? ""}</span>
          </>
        ) : (
          <span className="font-semibold text-tinta-2">A convenir</span>
        )}
      </p>

      {/* En móvil se reserva la franja derecha para el botón circular de ayuda, sin tapar los CTAs. */}
      <div className="mt-auto flex flex-wrap gap-2 pt-3 max-sm:gap-1.5 max-sm:pr-5">
        <Link href={perfil} className="flex h-[38px] min-w-[100px] flex-1 items-center justify-center rounded-[12px] border-[1.5px] border-borde-campo bg-white px-2.5 text-[13px] font-semibold text-tinta hover:bg-piedra max-sm:min-w-0 max-sm:px-1">
          Ver perfil
        </Link>

        {/* Registra el clic en `contactos` (habilita la reseña) y abre WhatsApp. */}
        <a
          href={`/api/v1/contactos/ir?p=${p.slug}&origen=${origen}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-[38px] min-w-[100px] flex-[1.2] items-center justify-center gap-1.5 rounded-[12px] bg-[#0F6B5C] px-2.5 text-[13px] font-semibold text-white hover:bg-[#0B5247] max-sm:min-w-0 max-sm:px-1">
          <IconoWhatsApp />WhatsApp
        </a>
        {telefono && (
          <a
            href={telefono}
            className="flex h-[38px] min-w-[90px] flex-1 items-center justify-center gap-1.5 rounded-[12px] border-[1.5px] border-borde-campo bg-white px-2.5 text-[13px] font-semibold text-gris hover:bg-piedra hover:text-tinta max-sm:min-w-0 max-sm:px-1">
            <IconoTelefono />Llamar
          </a>
        )}
      </div>
    </article>
  );
}