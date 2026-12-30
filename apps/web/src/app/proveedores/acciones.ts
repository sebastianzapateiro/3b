"use server";

/**
 * P2 · Acción delgada de «Ver más resultados» (CU-01): solo llama a la lógica de servidor
 * reutilizable (regla 7). Las tarjetas se renderizan en el servidor (teléfonos y datos privados
 * nunca viajan al cliente) y se devuelven como nodos de interfaz para anexarlos al listado.
 */
import { fichasResultados, type LoteListado } from "@/lib/listado-fichas";
import type { FiltrosUrl } from "@/lib/listado-filtros";

export type ResultadoMas = LoteListado | { error: true };

export async function cargarMasResultados(filtros: FiltrosUrl, hasta: number, desde: number): Promise<ResultadoMas> {
  try {
    return await fichasResultados(filtros, hasta, desde);
  } catch {
    // La página inicial ya muestra los resultados; si el lote siguiente falla, el cliente ofrece reintentar.
    return { error: true };
  }
}
