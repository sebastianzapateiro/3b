/**
 * Beneficios de /proveedores (P2, CU-01): explica en una sola línea qué es LasTresB a quien llega directo desde Google.
 * Para clientes. Fondo blanco, ícono pequeño y separación compacta; la página la oculta cuando hay búsqueda o filtros.
 */
const trazo = { width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

export function BandaConfianza() {
  return (
    <aside aria-label="Cómo funciona LasTresB" className="overflow-x-clip bg-white">
      <p className="mx-auto flex max-w-[1280px] items-center justify-center gap-1.5 whitespace-nowrap px-3 py-2.5 text-[12px] font-semibold text-tinta sm:gap-2 sm:px-6 sm:text-sm">
        <span className="text-verde">
          <svg {...trazo}><path d="M21 11.5a8.4 8.4 0 0 1-12.6 7.3L3 21l2.3-5.2A8.5 8.5 0 1 1 21 11.5z" /></svg>
        </span>
        <span>Escríbeles por WhatsApp</span>
        <span aria-hidden="true" className="text-gris">·</span>
        <span>Gratis, sin comisiones</span>
      </p>
    </aside>
  );
}
