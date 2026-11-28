import Link from "next/link";
import { EtiquetaOficio } from "@/components/EtiquetaOficio";
import { NivelPerfilMarca } from "@/components/TarjetaProveedor";
import type { ResultadoServicio } from "@/lib/busqueda";
import { avatarClass, getAvatarInfo } from "@/lib/avatar-helper";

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
  const perfil = `/${p.slug}`;
  // Misma cascada que el perfil y la tarjeta de proveedor: una sola regla en `getAvatarInfo`.
  const avatar = getAvatarInfo({
    fotoPerfil: p.fotoPerfil,
    fotos_trabajos: (s as ResultadoServicio & { fotos_trabajos?: { url?: string; ruta?: string }[] }).fotos_trabajos,
    nombre: p.nombre || s.nombre,
  });

  return (
    <article className="flex h-full flex-col rounded-[20px] border border-borde-suave bg-white p-4 shadow-[0_2px_10px_rgba(27,38,35,0.05)]">
      <div className="flex flex-col gap-2">
        {s.oficio && <EtiquetaOficio texto={s.oficio} />}

        <h3 className="font-display text-lg font-bold leading-tight text-tinta">{s.nombre}</h3>

        {s.descripcion && (
          <p className="line-clamp-2 text-sm leading-snug text-tinta-2">{s.descripcion}</p>
        )}
      </div>

      {/* Avatar circular "Lo ofrece" a la izquierda, alineado al fondo */}
      <div className="mt-3 flex items-center gap-2">
        {avatar.url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatar.url} alt={`Foto de ${p.nombre}`} className={avatarClass(avatar.type, "md")} />
        ) : (
          <span className={avatarClass(avatar.type, "md")} aria-hidden="true">{avatar.iniciales}</span>
        )}

        <div className="flex flex-col gap-1">
          <span className="text-xs text-gris">Lo ofrece</span>
          <b className="truncate font-display text-base">{p?.nombre || ""}</b>
          {/* Simulamos NivelPerfilMarca con la info del proveedor */}
          {p.nivel && <span className="text-[10px]">Nivel: {String(p.nivel)}</span>}
        </div>
      </div>

      <p className="mt-3 self-start rounded-xl border border-borde-suave bg-gris-claro px-3 py-2 text-[15px] text-tinta">
        {s.precioDesde != null ? (
          <>
            <span className="text-gris">Desde </span>
            <b className="text-lg">{pesos.format(s.precioDesde)}</b>
            <span className="text-gris"> {POR[s.unidad] ?? ""}</span>
          </>
        ) : (
          <b className="text-base">A convenir</b>
        )}
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        <Link href={perfil} className="flex h-[46px] min-w-[110px] flex-1 items-center justify-center rounded-[14px] border-[1.5px] border-ladrillo bg-white px-2 text-[15px] font-semibold text-ladrillo hover:bg-coral-suave">
          Ver perfil
        </Link>

        {/* Registra el clic en `contactos` (habilita la reseña) y abre WhatsApp. */}
        <a
          href={`/api/v1/contactos/ir?p=${p.slug}&origen=${origen}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-[46px] min-w-[110px] flex-[1.2] items-center justify-center gap-1.5 rounded-[14px] bg-verde px-2 text-[15px] font-semibold text-white hover:bg-verde-oscuro">
          <IconoWhatsApp />WhatsApp
        </a>
        {telefono && (
          <a
            href={telefono}
            className="flex h-[46px] min-w-[95px] flex-1 items-center justify-center gap-1.5 rounded-[14px] border-[1.5px] border-tinta bg-white px-2 text-[15px] font-semibold text-tinta hover:bg-piedra">
            <IconoTelefono />Llamar
          </a>
        )}
      </div>
    </article>
  );
}