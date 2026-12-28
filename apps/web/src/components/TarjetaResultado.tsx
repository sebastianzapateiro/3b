import Link from "next/link";
import type { ResultadoBusqueda } from "@/lib/busqueda";
import { avatarClass, getAvatarInfo } from "@/lib/avatar-helper";
import { categoriaCard, contextoActivo, matchingDescripcion, matchingServicios, normalizar, type ContextoCard } from "@/lib/contexto-proveedores";
import { fotoGenericaPara } from "@/lib/foto-generica";

const pesos = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });

const TONO_INSIGNIA: Record<string, string> = {
  verificado: "bg-verde-claro text-verde-oscuro",
  formalizado: "bg-amarillo-suave text-amarillo-oscuro",
  apto_menores: "bg-ladrillo-suave text-ladrillo-oscuro",
  certificado: "bg-verde-claro text-verde-oscuro",
};

function IconoWhatsApp() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 11.5a8.4 8.4 0 0 1-12.6 7.3L3 21l2.3-5.2A8.5 8.5 0 1 1 21 11.5z" />
    </svg>
  );
}

function IconoTelefono() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.7 2z" />
    </svg>
  );
}

/**
 * P2 · Tarjeta de proveedor (vista «Por proveedores»), compacta y de alta conversión.
 * Protagonismo: avatar + nombre + badge sutil `★4,9`/`✓ Verificado` + 📍 localidad/zona.
 * Categoría sutil (11px, mayúsculas, #0F6B5C); descripción real `line-clamp-2` sin `…` repetido;
 * servicios match-first como chips (máx. 3 relevantes + `+N servicios más`); tarifa `Visita desde $X`, `Desde $X` o `A convenir`;
 * 3 CTAs alineados al fondo `h-[38px]`: `Ver perfil`, `WhatsApp` (principal), `Llamar`.
 */
export function TarjetaResultado({ r, telefono, origen = "busqueda", contexto = {} }: { r: ResultadoBusqueda; telefono?: string; origen?: string; contexto?: ContextoCard }) {
  const perfil = `/${r.slug}`;
  const verificado = r.insignias.some((i) => i.clave === "verificado");
  const rating = r.promedio > 0 ? r.promedio.toLocaleString("es-CO", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : null;
  const activo = contextoActivo(contexto);

  // Contextual match-first: servicios que hicieron match con `q`/`categoria`; nunca rellenar con oficios ajenos cuando hay match.
  const servicios = r.serviciosEspecificos?.length ? r.serviciosEspecificos : [];
  const matching = matchingServicios(r, contexto);
  const matchingSet = new Set(matching.map(normalizar));
  const matchingCount = matching.length;
  const listaServicios = activo && matchingCount > 0 ? matching : servicios;
  const visibles = listaServicios.slice(0, 3);
  const extra = Math.max(0, servicios.length - visibles.length);

  // Eyebrow superior: categoría/subcategoría que hizo match; sin contexto, categoría principal.
  const categoriaPrincipal = r.oficioPrincipal ?? r.servicios[0] ?? null;
  const categoria = categoriaCard(r, contexto, categoriaPrincipal);

  // Descripción contextual: con búsqueda/filtro, solo descripción específica del servicio match; si no, NO ruido de otro oficio.
  const descripcionCard = activo ? matchingDescripcion(r, contexto) : (r.descripcion ?? null);

  const localidades = r.localidades.slice(0, 2).join(" · ");
  const zonasExtra = r.localidades.length > 2 ? ` +${r.localidades.length - 2}` : "";

  // Tarifa: visita con precio > precio desde > cotización sin costo.
  const textoPrecio =
    r.precioVisita != null
      ? `Visita desde ${pesos.format(r.precioVisita)}`
      : r.precioDesde != null
        ? `Desde ${pesos.format(r.precioDesde)}`
        : null;

  const distintivos = [
    ...(r.atiendeUrgencias ? [{ k: "urg", t: "Atiende urgencias", c: "bg-piedra text-tinta-2" }] : []),
    ...(r.disponible24h ? [{ k: "24h", t: "24 horas", c: "bg-piedra text-tinta-2" }] : []),
    ...r.insignias.map((i) => ({ k: i.clave, t: i.nombre, c: TONO_INSIGNIA[i.clave] ?? "bg-piedra text-tinta-2" })).filter((x) => x.k !== "verificado"),
  ];

  // Misma cascada que la ficha: foto de perfil → trabajo → silueta del oficio → iniciales (último recurso).
  const avatar = getAvatarInfo({
    fotoPerfil: r.fotoPerfil,
    fotoGenerica: fotoGenericaPara(r.oficioPrincipal ? [r.oficioPrincipal, ...r.servicios] : r.servicios),
    nombre: r.nombre,
  });

  const btn = "flex h-[38px] flex-1 items-center justify-center gap-1.5 rounded-[12px] px-2.5 text-[13px] font-semibold transition-colors max-sm:min-w-0 max-sm:px-1";

  return (
    <article className="flex h-full flex-col rounded-[20px] border border-borde-suave bg-white p-4 shadow-[0_2px_10px_rgba(27,38,35,0.05)]">
      {/* Avatar + identidad + cercanía */}
      <div className="flex items-start gap-3">
        <Link href={perfil} className="flex-none" aria-label={`Ver perfil de ${r.nombre}`}>
          {avatar.url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatar.url} alt={`${r.nombre}${r.servicios[0] ? `, ${r.servicios[0].toLowerCase()} en Bogotá` : ""}`} className={avatarClass(avatar.type, "md")} />
          ) : (
            <span className={avatarClass(avatar.type, "md")} aria-hidden="true">{avatar.iniciales}</span>
          )}
        </Link>
        <div className="min-w-0 flex-1">
          {categoria && <span className="block truncate text-[11px] font-semibold uppercase tracking-wide text-[#0F6B5C]">{categoria}</span>}
          <Link href={perfil} className="block line-clamp-2 font-display text-lg font-bold leading-tight text-tinta">{r.nombre}</Link>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-gris">
            {rating && <span className="inline-flex items-center gap-0.5 font-semibold text-amarillo-oscuro">★ {rating}</span>}
            {verificado && <span className="inline-flex items-center gap-0.5 font-semibold text-[#0F6B5C]">✓ Verificado</span>}
            {localidades && <span className="inline-flex min-w-0 items-center gap-0.5"><span aria-hidden="true">📍</span><span className="truncate">{localidades}{zonasExtra}</span></span>}
          </div>
        </div>
      </div>

      {/* Descripción contextual, sin `…` repetido de categoría */}
      {descripcionCard && <p className="mt-2 line-clamp-2 text-[13px] leading-snug text-tinta-2">{descripcionCard}</p>}

      {/* Servicios match-first como chips: máx. 3 relevantes + `+N servicios más`. */}
      {visibles.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {visibles.map((s) => {
            const esMatch = matchingSet.has(normalizar(s));
            return (
              <li key={s} className={`max-w-full truncate rounded-full border px-2 py-0.5 text-[11px] font-medium ${activo && esMatch ? "border-[#0F6B5C]/30 bg-[#0F6B5C]/8 text-tinta-2" : "border-borde-suave bg-[#FBF7F0] text-tinta-2"}`}>{s}</li>
            );
          })}
          {extra > 0 && <li className="rounded-full bg-piedra px-2 py-0.5 text-[11px] font-semibold text-gris">+{extra} servicios más</li>}
        </ul>
      )}

      {distintivos.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {distintivos.map((d) => <span key={d.k} className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${d.c}`}>{d.t}</span>)}
        </div>
      )}

      {/* Tarifa con mayor protagonismo (sin colores ni decoración extra) */}
      <p className="mt-2 text-[14px] flex items-center gap-1.5">
        {textoPrecio ? (
          <>
            <span className="font-bold text-tinta">{textoPrecio}</span>
            <span
              className="ml-1 flex items-center cursor-help"
              title="Precio orientativo: el valor final se acuerda por WhatsApp o llamada"
            >
              ⓘ
            </span>
          </>
        ) : (
          <span className="font-semibold text-tinta-2">
            Visita a convenir
          </span>
        )}
      </p>

      {/* 3 CTAs alineados al fondo, h-38; WhatsApp principal. En móvil se reserva la franja derecha para el botón de ayuda. */}
      <div className="mt-auto flex gap-2 pt-3 max-sm:gap-1.5 max-sm:pr-5">
        <Link href={perfil} className={`${btn} border-[1.5px] border-borde-campo bg-white text-tinta hover:bg-piedra`}>Ver perfil</Link>
        <a
          href={`/api/v1/contactos/ir?p=${r.slug}&origen=${origen}`}
          target="_blank"
          rel="noopener noreferrer"
          className={`${btn} bg-[#0F6B5C] text-white hover:bg-[#0B5247] max-sm:flex-[1.2]`}
        >
          <IconoWhatsApp />WhatsApp
        </a>
        {telefono && (
          <a href={telefono} className={`${btn} border-[1.5px] border-borde-campo bg-white text-gris hover:bg-piedra hover:text-tinta`}>
            <IconoTelefono />Llamar
          </a>
        )}
      </div>
    </article>
  );
}
