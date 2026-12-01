import type { Metadata } from "next";
import { ComoFuncionaPagina } from "@/components/ComoFuncionaPagina";
import { Faq } from "@/components/Faq";
import { JsonLd } from "@/components/JsonLd";
import { COMO_FUNCIONA } from "@/lib/como-funciona.content";
import { FAQ_COMO_FUNCIONA } from "@/lib/faqs";
import { absoluta, jsonLdMigas, meta } from "@/lib/seo";

export const metadata: Metadata = meta({ titulo: "¿Cómo funciona LasTresB? Paso a paso", descripcion: "Busca un servicio en tu localidad de Bogotá, compara reseñas y escribe directo por WhatsApp. Gratis y sin comisiones. Así de fácil.", ruta: "/como-funciona" });

/** Se puede enlazar a una pestaña con /como-funciona?como=cliente|proveedor. */
export default function PaginaComoFunciona() {
  const cliente = COMO_FUNCIONA.pestanas[0]!;
  const proveedor = COMO_FUNCIONA.pestanas[1]!;
  const howTo = (nombre: string, pasos: typeof cliente.pasos, ancla: string) => ({
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: nombre,
    inLanguage: "es-CO",
    step: pasos.map((p, i) => ({ "@type": "HowToStep", position: i + 1, name: p.titulo, text: p.texto, url: `${absoluta("/como-funciona")}#${ancla}-${i + 1}` })),
  });

  return (
    <>
      <JsonLd datos={jsonLdMigas([{ nombre: "Inicio", ruta: "/" }, { nombre: "¿Cómo funciona?", ruta: "/como-funciona" }])} />
      <JsonLd datos={howTo("Cómo contratar un servicio en LasTresB", cliente.pasos, "paso")} />
      <JsonLd datos={howTo("Cómo ofrecer tus servicios en LasTresB", proveedor.pasos, "proveedor-paso")} />
      <main className="mx-auto flex max-w-[1000px] flex-col gap-6 px-5 pb-14 pt-4 sm:gap-8 sm:px-6 sm:pt-10">
        <ComoFuncionaPagina />

        <section aria-labelledby="comparativa-titulo" className="flex flex-col gap-4 border-t border-borde-suave pt-8 sm:pt-10">
          <div className="flex flex-col gap-2 text-center">
            <h2 id="comparativa-titulo" className="text-balance font-display text-[28px] font-extrabold leading-[1.1] tracking-[-0.02em] sm:text-[38px]">
              LasTresB vs. intermediarios tradicionales en Bogotá
            </h2>
            <p className="mx-auto max-w-[680px] text-[15px] leading-relaxed text-tinta-2 sm:text-base">
              LasTresB es un directorio de contacto directo: comparas proveedores, hablas por WhatsApp y acuerdas el servicio sin intermediarios ni comisiones.
            </p>
          </div>
          <div className="overflow-x-auto rounded-[22px] border border-borde-suave bg-white">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm sm:text-[15px]">
              <caption className="sr-only">Comparación entre LasTresB e intermediarios tradicionales en Bogotá</caption>
              <thead className="bg-piedra text-tinta">
                <tr>
                  <th scope="col" className="px-4 py-4 font-semibold sm:px-5">Característica</th>
                  <th scope="col" className="px-4 py-4 font-semibold text-verde-oscuro sm:px-5">LasTresB</th>
                  <th scope="col" className="px-4 py-4 font-semibold text-tinta-2 sm:px-5">Intermediarios tradicionales</th>
                </tr>
              </thead>
              <tbody className="text-tinta-2">
                <tr className="border-t border-borde-suave">
                  <th scope="row" className="px-4 py-4 font-semibold text-tinta sm:px-5">Comisión para el cliente</th>
                  <td className="px-4 py-4 sm:px-5"><span className="font-semibold text-verde-oscuro">0% (Gratis)</span></td>
                  <td className="px-4 py-4 sm:px-5">15% a 30% de recargo</td>
                </tr>
                <tr className="border-t border-borde-suave bg-crema/40">
                  <th scope="row" className="px-4 py-4 font-semibold text-tinta sm:px-5">Contacto con el especialista</th>
                  <td className="px-4 py-4 sm:px-5"><span className="font-semibold text-verde-oscuro">Directo por WhatsApp desde el primer momento</span></td>
                  <td className="px-4 py-4 sm:px-5">Chat bloqueado hasta pagar</td>
                </tr>
                <tr className="border-t border-borde-suave">
                  <th scope="row" className="px-4 py-4 font-semibold text-tinta sm:px-5">Cobertura en Bogotá</th>
                  <td className="px-4 py-4 sm:px-5"><span className="font-semibold text-verde-oscuro">20 localidades y barrios</span></td>
                  <td className="px-4 py-4 sm:px-5">Cobertura limitada</td>
                </tr>
                <tr className="border-t border-borde-suave bg-crema/40">
                  <th scope="row" className="px-4 py-4 font-semibold text-tinta sm:px-5">Acuerdo de precio y horario</th>
                  <td className="px-4 py-4 sm:px-5"><span className="font-semibold text-verde-oscuro">Trato directo sin terceros</span></td>
                  <td className="px-4 py-4 sm:px-5">Tarifas rígidas impuestas por la plataforma</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </main>
      <Faq preguntas={FAQ_COMO_FUNCIONA} />
    </>
  );
}
