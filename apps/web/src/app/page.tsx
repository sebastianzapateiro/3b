import Link from "next/link";
import { CATEGORIAS, LOCALIDADES_BOGOTA, MARCA } from "@las3b/shared";
import type { Metadata } from "next";
import { CarruselCategorias } from "@/components/categorias/CarruselCategorias";
import { JsonLd } from "@/components/JsonLd";
import { TarjetaProveedor } from "@/components/TarjetaProveedor";
import { RECOMENDADOS_DEMO } from "@/lib/demo";
import { proveedoresDestacados } from "@/lib/destacados";
import { conteosPorOficio } from "@/lib/publicacion";
import { jsonLdLista, jsonLdSitio, meta } from "@/lib/seo";
import { ComoFuncionaHome } from "@/components/ComoFuncionaHome";
import { BuscadorInicio } from "@/components/BuscadorInicio";
import { Faq } from "@/components/Faq";
import { FAQ_HOME } from "@/lib/faqs";

/** Home (CU-01, CU-03). Diseño de referencia: docs/mockups/Home_web.dc.html y Home_movil.dc.html. */
export const metadata: Metadata = meta({
  titulo: "LasTresB: servicios y oficios de confianza en Bogotá",
  descripcion: "Plomeros, electricistas, profesores, instaladores y más oficios de confianza en tu localidad de Bogotá. Reseñas reales y WhatsApp directo, sin comisiones.",
  ruta: "/",
});

/** Los perfiles y la popularidad del Home salen de la base: se refrescan cada 5 minutos. */
export const revalidate = 300;


const CONFIANZA = [
  {
    titulo: "Identidad verificada",
    texto: "Revisamos el documento y el WhatsApp de cada proveedor",
    extra: " antes de publicarlo",
    color: "#0F6B5C",
    icono: (
      <>
        <path d="M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),
  },
  {
    titulo: "Reseñas de clientes reales",
    texto: "Solo califica quien contactó al proveedor desde LasTresB",
    extra: "",
    color: "#C2452D",
    icono: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
  },
  {
    titulo: "Sin comisiones",
    texto: "Lo que pagas va completo al proveedor",
    extra: ". LasTresB no cobra por contactar",
    color: "#9A6F00",
    icono: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .9-3 2s1 1.7 3 2 3 .9 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6v2M12 16v2" />
      </>
    ),
  },
];

const h2 = "font-display text-[22px] font-bold sm:text-[26px] sm:tracking-[-0.6px]";

function TresPuntos({ oscuro = false }: { oscuro?: boolean }) {
  return (
    <span className="flex gap-[3px]" aria-hidden="true">
      <span className={`size-2 rounded-full ${oscuro ? "bg-verde-vivo" : "bg-verde"}`} />
      <span className={`size-2 rounded-full ${oscuro ? "bg-ladrillo-claro" : "bg-ladrillo"}`} />
      <span className="size-2 rounded-full bg-amarillo" />
    </span>
  );
}

export default async function Home() {
  // Sin base (p. ej. en local sin el túnel) la tira sigue mostrando todos los oficios y los perfiles no aparecen.
  const [destacados, conteos] = await Promise.all([
    proveedoresDestacados().catch((e) => {
      console.warn("[home] no se pudieron cargar los perfiles:", e instanceof Error ? e.message.slice(0, 100) : e);
      return [];
    }),
    conteosPorOficio().catch((e) => {
      console.warn("[home] no se pudieron cargar los conteos:", e instanceof Error ? e.message.slice(0, 100) : e);
      return [];
    }),
  ]);
  const popularidad = new Map(conteos.map((c) => [c.oficio, c.total]));
  const simulado = destacados.length === 0 && process.env.NODE_ENV !== "production";

  return (
    <>
      <JsonLd datos={jsonLdSitio()} />
      <JsonLd datos={jsonLdLista("Categorías de servicios en Bogotá", CATEGORIAS.map((c) => ({ nombre: c.nombre, ruta: `/categorias/${c.slug}` })))} />

      <main data-inicio>
        {/* Banner verde: la cabecera verde se funde con él y el buscador queda a caballo entre el verde y el blanco. */}
        <section className="bg-verde px-5 pb-28 pt-6 text-center text-white sm:px-6 sm:pb-28 sm:pt-8">
          <div className="mx-auto flex max-w-[860px] flex-col items-center gap-[18px] sm:gap-4">
            <span className="inline-flex h-[30px] items-center rounded-full bg-white/12 px-3.5 text-[13px] font-semibold text-[#DDEBE7] sm:h-8 sm:text-sm">
              <span className="sm:hidden">{MARCA.lema}</span>
              <span className="hidden sm:inline">Gratis · Sin comisiones · Hecho en Bogotá</span>
            </span>
            <h1 className="text-balance font-display text-[38px] font-extrabold leading-[1.05] tracking-[-1.2px] sm:text-[3.1rem] sm:leading-[1.05] sm:tracking-[-1.5px]">
              Encuentra quién te ayude, <span className="text-amarillo">cerca de ti.</span>
            </h1>
            <p className="max-w-[700px] text-base leading-normal text-[#DDEBE7] sm:text-base sm:leading-relaxed">
              <span className="sm:hidden">Plomeros, profesores, acarreos y oficios de confianza en tu localidad. Escríbeles directo por WhatsApp, sin comisiones.</span>
              <span className="hidden sm:inline">
                Plomeros, profesores particulares, acarreos y oficios de confianza en tu localidad. Compara reseñas reales y escríbeles directo por WhatsApp. 100% gratis para clientes y proveedores, sin costo de inscripción ni comisión.
              </span>
            </p>
          </div>
        </section>

        <section className="relative z-10 mx-auto -mt-16 mb-6 flex max-w-[1000px] flex-col items-center gap-5 px-4 sm:-mt-14 sm:mb-8 sm:px-6">
          <div className="w-full">
            <BuscadorInicio demo={simulado} />
          </div>
        </section>
        {/* Exploración principal: un solo carrusel con foto, ordenado por oferta real. Cada tarjeta abre su
            categoría y sus oficios enlazan directo a la landing; no se repite el enlace general de proveedores. */}
        <section id="categorias" className="mx-auto flex max-w-[1200px] scroll-mt-4 flex-col gap-3.5 px-5 pb-7 pt-2 sm:gap-5 sm:px-6 sm:pb-10 sm:pt-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className={h2}>Explora por categoría</h2>
            <Link href="/proveedores" className="text-sm font-semibold text-ladrillo hover:text-ladrillo-oscuro sm:text-[15px]">
              Ver todos los proveedores →
            </Link>
          </div>
          <CarruselCategorias conteos={popularidad} />

          {/* Banner de proveedores: una sola franja baja, sin competir con el buscador ni con las categorías. */}
          <div className="mt-1 flex flex-col gap-4 rounded-2xl border-l-4 border-amarillo bg-verde px-6 py-4 text-white md:flex-row md:items-center md:justify-between">
            <div className="flex min-w-0 flex-col gap-1">
              <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.12em] text-amarillo">
                <span className="size-1.5 flex-none rounded-full bg-amarillo" aria-hidden="true" />
                Para proveedores · Bogotá y Cartagena
              </span>
              <p className="font-display text-[17px] font-bold leading-tight sm:text-[19px]">¿Ofreces un oficio o servicio en Bogotá o Cartagena?</p>
              <p className="text-[13px] leading-snug text-[#DDEBE7] sm:text-sm">Recibe clientes directo en tu WhatsApp sin comisiones.</p>
            </div>
            <Link
              href="/ingreso"
              className="inline-flex h-11 flex-none items-center justify-center self-start rounded-campo bg-amarillo px-5 text-[15px] font-bold text-tinta transition-colors hover:bg-[#e6ac00] md:self-auto"
            >
              Inscribirme gratis →
            </Link>
          </div>
        </section>

        {(destacados.length > 0 || simulado) && (
          <section aria-labelledby="servicios-disponibles" className="mx-auto flex max-w-[1200px] flex-col gap-3.5 px-5 pb-7 pt-2 sm:gap-5 sm:px-6 sm:pb-10 sm:pt-0">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="servicios-disponibles" className={h2}>Servicios disponibles</h2>
            </div>
            {/* Perfiles reales; sin ninguno, los de ejemplo solo fuera de producción (reservan el espacio). Móvil muestra 2 tarjetas; escritorio, 3. */}
            <div className="flex flex-col gap-3.5 sm:flex-row sm:flex-wrap sm:gap-4 [&>*:nth-child(n+3)]:hidden sm:[&>*:nth-child(n+3)]:flex">
              {(destacados.length > 0 ? destacados : RECOMENDADOS_DEMO).map((p) => <TarjetaProveedor key={p.slug} proveedor={p} />)}
            </div>
          </section>
        )}

        <section className="mx-auto flex max-w-[1200px] flex-col gap-3 px-5 pb-7 pt-2 sm:px-6 sm:py-10">
          <h2 className={`${h2} sm:sr-only`}>Por qué confiar</h2>
          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:gap-4">
            {CONFIANZA.map((c) => (
              <div
                key={c.titulo}
                className="flex items-start gap-3 rounded-2xl border border-borde-suave bg-white p-3.5 sm:flex-[1_1_300px] sm:gap-3.5 sm:rounded-none sm:border-0 sm:bg-transparent sm:px-0 sm:py-1"
              >
                <svg className="size-[22px] flex-none sm:size-[26px]" viewBox="0 0 24 24" fill="none" stroke={c.color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {c.icono}
                </svg>
                <span className="flex flex-col gap-0.5 sm:gap-1">
                  <b className="text-[15px] sm:text-[16px]">{c.titulo}</b>
                  <span className="text-sm leading-[1.45] text-tinta-2 sm:text-[15px] sm:leading-normal">
                    {c.texto}
                    <span className="hidden sm:inline">{c.extra}</span>.
                  </span>
                </span>
              </div>
            ))}
          </div>
        </section>

        <ComoFuncionaHome />

        <section className="mx-auto max-w-[1200px] px-5 pb-7 pt-1 sm:px-6 sm:pb-10 sm:pt-0">
          <div className="flex flex-wrap items-center gap-10 rounded-3xl bg-tinta px-5 py-6 text-white sm:rounded-[32px] sm:px-10 sm:py-11">
            <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-3 sm:gap-4">
              <span className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-[1px] text-amarillo">
                <TresPuntos oscuro />
                Para proveedores
              </span>
              <h2 className="text-balance font-display text-[26px] font-extrabold leading-[1.1] sm:text-[32px] sm:leading-[1.05] sm:tracking-[-0.8px]">
                ¿Ofreces un servicio? Crea gratis tu página web.
              </h2>
              <p className="max-w-[520px] text-[15px] leading-normal text-[#D5DCDA] sm:text-[16px] sm:leading-relaxed">
                Tu portafolio con dirección propia, código QR para tus volantes y reseñas de tus clientes. Es 100% gratis, sin costo de inscripción ni comisión, y tus clientes te escriben directo por WhatsApp.
                <span className="hidden sm:inline"> Compártelo por WhatsApp y redes, y mira cuántos te visitan.</span>
              </p>
              <span className="self-start rounded-lg bg-amarillo px-2.5 py-1.5 font-mono text-sm text-tinta sm:hidden">lastresb.com.co/tu-nombre</span>
              <Link
                href="/ingreso"
                className="mt-1 flex h-13 items-center justify-center rounded-campo bg-crema px-7 text-base font-bold text-tinta sm:mt-0 sm:h-[54px] sm:self-start sm:bg-amarillo"
              >
                Registrarme como proveedor
              </Link>
            </div>
            <div className="hidden min-w-0 flex-[0_1_360px] items-center gap-4 rounded-[22px] bg-crema p-[18px] text-tinta sm:flex">
              <svg className="flex-none" width="96" height="96" viewBox="0 0 21 21" role="img" aria-label="Ejemplo de código QR">
                <rect width="21" height="21" fill="#FFFFFF" />
                <path d="M0 0h7v7H0zM14 0h7v7h-7zM0 14h7v7H0z" fill="#1B2623" />
                <path d="M1 1h5v5H1zM15 1h5v5h-5zM1 15h5v5H1z" fill="#FFFFFF" />
                <path d="M2 2h3v3H2zM16 2h3v3h-3zM2 16h3v3H2z" fill="#1B2623" />
                <path
                  d="M8 1h1v2H8zM10 0h2v1h-2zM9 4h3v1H9zM8 6h1v3H8zM11 7h2v2h-2zM14 8h3v1h-3zM18 8h2v2h-2zM8 10h4v1H8zM13 10h1v3h-1zM15 11h2v2h-2zM19 12h2v1h-2zM8 13h2v2H8zM11 14h1v3h-1zM14 15h2v1h-2zM17 15h1v3h-1zM9 17h1v3H9zM12 18h3v1h-3zM19 17h2v2h-2zM14 20h4v1h-4zM1 8h4v1H1zM3 10h2v2H3zM0 12h2v1H0z"
                  fill="#1B2623"
                />
              </svg>
              <span className="flex min-w-0 flex-col gap-1.5">
                <b className="text-[15px]">Tu dirección propia</b>
                <span className="break-words font-mono text-sm text-verde-oscuro">lastresb.com.co/tu-nombre</span>
                <span className="text-[13px] leading-snug text-gris">Imprímelo en volantes, tarjetas o el vidrio de tu carro.</span>
              </span>
            </div>
          </div>
        </section>

        <section className="mx-auto hidden max-w-[1200px] flex-col gap-4 px-5 pb-14 sm:flex sm:px-6">
          <h2 className="font-display text-2xl font-bold">Busca por localidad</h2>
          <nav aria-label="Localidades" className="flex flex-wrap gap-x-5 gap-y-2 text-[15px]">
            {LOCALIDADES_BOGOTA.map((l) => (
              <Link key={l.slug} href={`/localidades/${l.slug}`} className="inline-flex min-h-9 items-center text-verde hover:text-verde-oscuro">
                {l.nombre}
              </Link>
            ))}
          </nav>
        </section>
      </main>
      <Faq preguntas={FAQ_HOME} />
    </>
  );
}
