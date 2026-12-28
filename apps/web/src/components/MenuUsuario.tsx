"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Desplegable, itemMenu } from "@/components/Desplegable";
import { authClient } from "@/lib/auth-client";

type Roles = { proveedor: boolean; backoffice: boolean };

/** Ingresar o menú de la persona con sesión: Mi cuenta, Panel de proveedor y Cerrar sesión (todo en un solo desplegable). */
export function MenuUsuario({ compacto = false }: { compacto?: boolean }) {
  const router = useRouter();
  const { data } = authClient.useSession();
  const [roles, setRoles] = useState<Roles>({ proveedor: false, backoffice: false });
  const usuarioId = data?.user.id;

  useEffect(() => {
    if (!usuarioId) return;
    fetch("/api/v1/yo")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => j && setRoles(j))
      .catch(() => {});
  }, [usuarioId]);

  // Mientras se consulta la sesión se muestra «Ingreso proveedores» (la mayoría llega sin sesión): así sale con el HTML y no aparece tarde.
  if (!data?.user) {
    if (compacto) {
      return (
        <Link href="/ingreso" aria-label="Ingreso proveedores" data-evento="menu_ingreso_proveedores" className="icono-cabecera flex size-11 items-center justify-center rounded-full text-tinta">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></svg>
        </Link>
      );
    }
    return (
      <Link href="/ingreso" data-evento="menu_ingreso_proveedores" className="boton-ingresar flex h-11 items-center rounded-xl bg-tinta px-5 text-[15px] font-semibold text-white hover:bg-verde-oscuro">
        Ingreso proveedores
      </Link>
    );
  }

  const iniciales = data.user.name.split(" ").map((p) => p[0]).join("").toUpperCase().slice(0, 2);

  return (
    <Desplegable
      etiqueta="Menú de tu cuenta"
      alinear="derecha"
      claseBoton={compacto ? "flex size-11 items-center justify-center rounded-full text-tinta" : "flex h-11 items-center gap-2 rounded-xl border-2 border-tinta pl-1.5 pr-3 text-[15px] font-semibold text-tinta"}
      boton={
        <>
          <span aria-hidden="true" className="flex size-8 items-center justify-center rounded-lg bg-verde-claro text-[13px] font-bold text-verde-oscuro">{iniciales}</span>
          {!compacto && <span className="hidden max-w-24 truncate md:inline">{data.user.name.split(" ")[0]}</span>}
          {!compacto && <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>}
        </>
      }
    >
      <div className="px-3 pb-2 pt-1.5 text-sm text-gris"><b className="block truncate text-tinta">{data.user.name}</b><span className="block truncate">{data.user.email}</span></div>
      {roles.proveedor && <Link role="menuitem" href="/panel" className={itemMenu}>Panel de proveedor</Link>}
      <Link role="menuitem" href="/cuenta" className={itemMenu}>Mi cuenta</Link>
      <Link role="menuitem" href="/cuenta/actividad" className={itemMenu}>Mis contactos y reseñas</Link>
      {roles.backoffice && <Link role="menuitem" href="/admin" className={itemMenu}>Backoffice</Link>}
      <button
        role="menuitem"
        type="button"
        className={`${itemMenu} border-t border-borde-suave`}
        onClick={async () => {
          await authClient.signOut();
          router.replace("/");
          router.refresh();
        }}
      >
        Cerrar sesión
      </button>
    </Desplegable>
  );
}
