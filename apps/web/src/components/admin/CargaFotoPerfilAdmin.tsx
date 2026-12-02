"use client";

/**
 * B1 · El equipo sube o quita la foto de perfil a nombre de un proveedor. Reutiliza `CargaFotoPerfil`
 * con las rutas administrativas (`/api/v1/admin/proveedores/[id]/foto-perfil`, solo rol admin) y `quitarFotoPerfilAdmin`.
 */
import { CargaFotoPerfil } from "@/components/CargaFotoPerfil";
import { quitarFotoPerfilAdmin } from "@/app/admin/actions";

export function CargaFotoPerfilAdmin({ proveedorId, actual, iniciales, maxMb }: { proveedorId: string; actual: string | null; iniciales: string; maxMb: number }) {
  return (
    <CargaFotoPerfil
      actual={actual}
      iniciales={iniciales}
      maxMb={maxMb}
      quitar={quitarFotoPerfilAdmin}
      subidaUrl={`/api/v1/admin/proveedores/${proveedorId}/foto-perfil/subida`}
      confirmarUrl={`/api/v1/admin/proveedores/${proveedorId}/foto-perfil`}
      camposQuitar={<input type="hidden" name="proveedorId" value={proveedorId} />}
      textoAutorizacion="El proveedor autoriza mostrar esta foto públicamente a los clientes."
      mensajeExito="Listo, foto de perfil actualizada."
      etiquetaSubir="Subir foto"
    />
  );
}
