/**
 * P2 / P7 · Avatar circular del proveedor (CU-01, RF-37). Cascada única para listados y ficha pública:
 * foto de perfil → primera foto de trabajo → iniciales sobre fondo cálido. Solo datos públicos (regla 1).
 */
export interface AvatarInfo {
  type: "perfil" | "trabajo" | "generica" | "iniciales";
  url?: string;
  iniciales: string;
  color: string;
}

/** Resuelve el avatar con una sola regla, compartida por tarjetas y perfil. */
export function getAvatarInfo(
  datos: {
    fotoPerfil?: string | null;
    fotos_trabajos?: { url?: string; ruta?: string }[];
    /** Silueta por oficio: se muestra, pero no cuenta como foto real para indexar. */
    fotoGenerica?: string | null;
    nombre?: string;
  },
): AvatarInfo {
  if (datos.fotoPerfil) {
    return { type: "perfil", url: datos.fotoPerfil, iniciales: "", color: "#0F6B5C" };
  }

  const primera = datos.fotos_trabajos?.find((f) => f?.url || f?.ruta);
  if (primera) {
    return { type: "trabajo", url: primera.url || primera.ruta, iniciales: "", color: "#0F6B5C" };
  }

  if (datos.fotoGenerica) {
    return { type: "generica", url: datos.fotoGenerica, iniciales: "", color: "#0F6B5C" };
  }

  const iniciales = (datos.nombre ?? "")
    .split(" ")
    .map((palabra) => palabra[0] ?? "")
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return { type: "iniciales", url: undefined, iniciales, color: "#0F6B5C" };
}

/** Clases del avatar circular: `sm` para resultados, `md` para servicios y `lg` para la ficha. */
export function avatarClass(tipo: AvatarInfo["type"], tamano: "sm" | "md" | "lg" = "sm"): string {
  const base = {
    sm: "size-12 border-2 border-crema text-sm",
    md: "size-14 border-2 border-crema text-sm",
    lg: "size-24 border-4 border-crema text-[34px] lg:size-28 lg:text-[40px]",
  }[tamano];
  if (tipo === "iniciales") {
    return `flex flex-none items-center justify-center rounded-full bg-[#D7E8E2] font-display font-extrabold text-verde-oscuro ${base}`;
  }
  const anillo = tipo === "perfil" ? "ring-4 ring-[#0F6B5C]" : "ring-2 ring-[#0F6B5C]/20";
  return `flex-none rounded-full object-cover ${base} ${anillo}`;
}
