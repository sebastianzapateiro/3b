/**
 * Contenido de «¿Cómo funciona LasTresB?» para la home y /como-funciona (P2 búsqueda, P3 perfil, P4 contacto, P5 reseñas; clientes y proveedores).
 * Solo texto y datos: el diseño vive en components/ComoFuncionaHome.tsx y ComoFuncionaPagina.tsx.
 *
 * Trazabilidad (verificada en docs/02-casos-de-uso.md, docs/03-arquitectura.md y el código):
 *  - Cliente 1 y 2 → CU-01 Búsqueda (P2). Cliente 3 → portafolio público (P7; el catálogo de CU no lo numera aquí).
 *  - Cliente 4 → CU-05 (clic en `contactos` y apertura de wa.me, P4). Cliente 5 → reseña por contacto previo (P5, regla 4 de AGENTS.md).
 *  - Proveedor 1 a 3 → alta del proveedor, CU-30 / CU-32 (docs/02, docs/09). Proveedor 4 → página pública del proveedor (P7).
 *  - No se pudo verificar en los docs del repo ningún CU específico para «Cómo funciona»: no se le atribuye ninguno.
 */
import { MARCA } from "@las3b/shared";
import { SITIO_URL } from "@/lib/seo";

export type RolComo = "cliente" | "proveedor";
export type IconoPaso = "lupa" | "tarjeta" | "fotos" | "chat" | "estrella" | "usuario" | "perfil" | "escudo" | "enlace";
export type ColorPanel = "verde" | "ladrillo" | "amarillo" | "tinta";

export type PasoComo = {
  icono: IconoPaso;
  color: ColorPanel;
  titulo: string;
  /** Versión breve, para el recorrido de la home. */
  corto: string;
  /** Versión completa, para /como-funciona. */
  texto: string;
  /** Foto del paso en public/como-funciona/ (ej. "/como-funciona/cliente-1.webp"). Sin ella se usa el degradado con icono. */
  imagen?: string;
  /** Descripción de la foto (alt). */
  alt: string;
};

export type PestanaComo = {
  id: RolComo;
  titulo: string;
  subtexto: string;
  pasos: PasoComo[];
  boton: { texto: string; href: string; tono: "tinta" | "amarillo" };
};

/** Dirección pública para mostrar (sin «https://»), tomada de la configuración del sitio. */
const dominio = (() => {
  try {
    return new URL(SITIO_URL).host;
  } catch {
    return MARCA.dominio;
  }
})();

export const COMO_FUNCIONA = {
  titulo: "¿Cómo funciona LasTresB?",
  subtitulo: "Encuentras a quien te ayude en tu localidad y le escribes directo por WhatsApp. Es gratis y no cobramos comisiones.",
  home: {
    titulo: "Todo buen trabajo empieza con el proveedor adecuado",
    subtitulo: "Búscalo, compáralo y escríbele directo por WhatsApp. Sin comisiones.",
    enlace: "Ver cómo funciona →",
    boton: "Ver cómo funciona completo →",
  },
  pestanas: [
    {
      id: "cliente",
      titulo: "Soy cliente",
      subtexto: "Busco un servicio",
      pasos: [
        // Foto del banco de imágenes (provisional; ideal)  cliente-1.webp: una persona buscando un servicio en el celular.
        { icono: "lupa", color: "verde", titulo: "Busca lo que necesitas", corto: "En el inicio escribe el servicio, como «plomero» o «clases de inglés», y elige tu localidad.", texto: "En el inicio escribe el servicio, como «plomero» o «clases de inglés», y elige tu localidad. También puedes entrar por categorías o por localidad.", imagen: "/como-funciona/cliente-1.webp", alt: "Hombre sonriendo mientras busca un servicio en su portátil y su tableta" },
        // Foto del banco de imágenes (provisional; ideal)  cliente-2.webp: pantalla con perfiles de proveedores y estrellas.
        { icono: "tarjeta", color: "ladrillo", titulo: "Compara proveedores", corto: "Mira la calificación, las reseñas de clientes reales, las insignias de verificación y en qué localidades atiende cada uno.", texto: "Mira la calificación, las reseñas de clientes reales, las insignias de verificación y en qué localidades atiende cada uno.", imagen: "/como-funciona/cliente-2.webp", alt: "Dos mujeres comparando información frente a un portátil" },
        // Foto del banco de imágenes (provisional; ideal)  cliente-3.webp: galería de trabajos terminados.
        { icono: "fotos", color: "amarillo", titulo: "Revisa su portafolio", corto: "Entra a su página para ver fotos de trabajos, lo que ofrece y lo que dicen sus clientes antes de decidir.", texto: "Entra a su página para ver fotos de trabajos, lo que ofrece y lo que dicen sus clientes antes de decidir.", imagen: "/como-funciona/cliente-3.webp", alt: "Cocina blanca recién remodelada, un trabajo terminado" },
        // Foto del banco de imágenes (provisional; ideal)  cliente-4.webp: celular con una conversación de WhatsApp.
        { icono: "chat", color: "tinta", titulo: "Escríbele por WhatsApp", corto: "Pulsa el botón y cuéntale qué necesitas.", texto: "Pulsa el botón y cuéntale qué necesitas. Acuerden precio, fecha y garantía directamente, sin intermediarios ni comisiones. Deja lo pactado por escrito en el chat.", imagen: "/como-funciona/cliente-4.webp", alt: "Técnico instalando un aire acondicionado" },
        // Foto del banco de imágenes (provisional; ideal)  cliente-5.webp: persona dejando una reseña.
        { icono: "estrella", color: "verde", titulo: "Cuenta cómo te fue", corto: "Comparte tu experiencia y ayuda a otros clientes a elegir.", texto: "Si contactaste al proveedor desde LasTresB, podrás dejar una reseña sobre tu experiencia. Para publicarla, deberás tener una cuenta.", imagen: "/como-funciona/cliente-5.webp", alt: "Pareja remodelando un espacio de su casa" },
      ],
      boton: { texto: "Buscar un servicio", href: "/proveedores", tono: "tinta" },
    },
    {
      id: "proveedor",
      titulo: "Soy proveedor",
      subtexto: "Ofrezco un servicio",
      pasos: [
        // Foto del banco de imágenes (provisional; ideal)  proveedor-1.webp: persona registrándose en el celular.
        { icono: "usuario", color: "verde", titulo: "Crea y activa tu perfil gratis", corto: "Regístrate, agrega tus servicios y publica sin costo.", texto: "Regístrate, agrega tus servicios, tarifas de referencia y las localidades de Bogotá donde trabajas. Revisamos tu información y publicamos tu perfil sin costo.", imagen: "/como-funciona/proveedor-1.webp", alt: "Carpintero cortando madera con una sierra" },
        // Foto del banco de imágenes (provisional; ideal)  proveedor-4.webp: persona compartiendo su enlace con clientes y en redes.
        { icono: "chat", color: "ladrillo", titulo: "Recibe mensajes directo en tu WhatsApp", corto: "Cuando alguien te busque, escribe directo a tu WhatsApp.", texto: "Cuando alguien busque lo que sabes hacer cerca de tu zona, te encontrará en el directorio y te escribirá directamente a tu WhatsApp, sin intermediarios.", imagen: "/como-funciona/proveedor-4.webp", alt: "Manos de un proveedor usando un taladro" },
        // Foto del banco de imágenes (provisional; ideal)  proveedor-3.webp: electricista instalando un tomacorriente.
        { icono: "fotos", color: "amarillo", titulo: "Haz el trabajo y recibe el 100 % de tu pago", corto: "Acuerda el valor y cobra el trabajo completo.", texto: "Acuerda el valor y las condiciones directamente con tu cliente, realiza el servicio y cobra tu trabajo completo. En LasTresB no cobramos comisiones ni mensualidades.", imagen: "/como-funciona/proveedor-3.webp", alt: "Electricista instalando un tomacorriente" },
        // Foto del banco de imágenes (provisional; ideal)  proveedor-2.webp: perfil con fotos de trabajos.
        { icono: "estrella", color: "tinta", titulo: "Pide que te califiquen y consigue más clientes", corto: "Comparte tu perfil y acumula reseñas.", texto: "Al finalizar cada trabajo, comparte tu perfil para que tus clientes te dejen su calificación y comentario. Mientras mejores reseñas tengas, más confianza generarás en tu barrio.", imagen: "/como-funciona/proveedor-2.webp", alt: "Rodillo de pintura sobre una pared" },
      ],
      // Un solo ingreso en el sitio: desde /ingreso sigue el alta del proveedor.
      boton: { texto: "Regístrame como proveedor", href: "/ingreso", tono: "amarillo" },
    },
  ] satisfies PestanaComo[],
};
