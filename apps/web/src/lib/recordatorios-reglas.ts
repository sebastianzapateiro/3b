/**
 * B1 · Qué le falta a un proveedor para que se le recuerde completar su página. Lógica pura (sin base de datos), para el equipo.
 */
import { FOTOS_MINIMAS } from "./completitud";

export type DatosRecordatorio = {
  estado: string;
  fotoPerfil: string | null;
  presentacion: string | null;
  servicios: number;
  localidades: number;
  fotos: number;
  identidad: boolean;
};

/** Lo pendiente, en las palabras que lee el proveedor. La identidad solo se pide mientras el registro está en borrador. */
export function faltantes(d: DatosRecordatorio): string[] {
  const lista: [boolean, string][] = [
    [d.servicios === 0, "Tus servicios y precios"],
    [d.localidades === 0, "Las localidades donde trabajas"],
    [d.estado === "borrador" && !d.identidad, "Tus datos de identidad (son privados)"],
    [!d.fotoPerfil, "Tu foto de perfil"],
    [d.fotos < FOTOS_MINIMAS, `Fotos de tus trabajos (mínimo ${FOTOS_MINIMAS})`],
    [!d.presentacion?.trim(), "Tu presentación («Sobre mí»)"],
  ];
  return lista.filter(([falta]) => falta).map(([, texto]) => texto);
}
