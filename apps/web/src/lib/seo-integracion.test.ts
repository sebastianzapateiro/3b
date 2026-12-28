/**
 * Pruebas de integración del SEO (10 nov 2026) con DATOS DE PRUEBA: no hay base de datos real aquí. Comprueban cómo se arman juntos
 * el sitemap, robots.txt, los metadatos, el schema, los enlaces y los ALT. NO prueban las consultas SQL (FICHA_INDEXABLE_SQL), que quedan
 * por validar contra la base, ni cómo recibe Google las páginas.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { CATEGORIAS, LOCALIDADES_BOGOTA, SINONIMOS_POR_OFICIO, TODAS_LAS_SUBCATEGORIAS, categoriaPorSlug, rutaProveedor, subcategoriaPorSlug, sugerirSlug } from "@las3b/shared";
import { altFotoTrabajo } from "@/lib/alt-imagenes";
import { construirMosaico } from "@/lib/mosaico";
import { jsonLdProveedor, jsonLdServicio, meta, SITIO_URL } from "@/lib/seo";
import { descripcion, descripcionProblema } from "@/lib/seo-servicios";
import { construirSitemap, paginasFijas, type DatosSitemap } from "@/lib/sitemap-construir";

const conUrgencias = TODAS_LAS_SUBCATEGORIAS.find(({ sub }) => sub.atiendeUrgencias)!.sub;
const sinUrgencias = TODAS_LAS_SUBCATEGORIAS.find(({ sub }) => !sub.atiendeUrgencias)!.sub;
const localidad = LOCALIDADES_BOGOTA[0]!.slug;
const otraLocalidad = LOCALIDADES_BOGOTA[1]!.slug;

const vacio: DatosSitemap = { proveedores: [], localidades: [], oficios: [], combinaciones: [], categorias: [], minimo: 1, minimoCombinada: 2 };
const urls = (d: Partial<DatosSitemap>) => construirSitemap({ ...vacio, ...d }).map((e) => e.url);
const ruta = (r: string) => `${SITIO_URL}${r}`;

describe("sitemap: escenarios de datos", () => {
  it("sin proveedores aprobados: solo las páginas fijas, sin categorías vacías", () => {
    const fijas = paginasFijas(vacio).map((e) => e.url);
    expect(urls({})).toEqual(fijas);
    expect(fijas.some((u) => u.includes("/servicios/") || u.includes("/localidades/") || u.includes("/categorias/"))).toBe(false);
  });

  it("categorías: entran solo las que tienen al menos una ficha indexable", () => {
    const conOferta = CATEGORIAS[0]!;
    const sinOferta = CATEGORIAS[1]!;
    const lista = urls({ categorias: [{ categoria: conOferta.slug, total: 1 }, { categoria: sinOferta.slug, total: 0 }] });
    expect(lista).toContain(ruta(`/categorias/${conOferta.slug}`));
    expect(lista).not.toContain(ruta(`/categorias/${sinOferta.slug}`));
  });

  it("incluye la ficha de un proveedor indexable en su ruta /nombre/oficio y la fecha real de modificación", () => {
    const e = construirSitemap({ ...vacio, proveedores: [{ slug: "jorge-perez", actualizado: "2026-11-01T10:00:00.000Z", oficios: [conUrgencias.nombre] }] }).find((x) => x.url === ruta(rutaProveedor("jorge-perez", conUrgencias.nombre)));
    expect(e).toBeDefined();
    expect(e!.lastModified).toBe("2026-11-01T10:00:00.000Z");
  });

  it("excluye datos incompletos: una ficha sin oficios no aparece", () => {
    expect(urls({ proveedores: [{ slug: "sin-oficio", actualizado: "2026-11-01T00:00:00.000Z", oficios: [] }] }).some((u) => u.includes("sin-oficio"))).toBe(false);
  });

  it("no repite una URL aunque dos oficios del proveedor den la misma ruta", () => {
    const lista = urls({ proveedores: [{ slug: "ana", actualizado: "2026-11-01T00:00:00.000Z", oficios: [conUrgencias.nombre, conUrgencias.nombre] }] });
    expect(new Set(lista).size).toBe(lista.length);
  });

  it("localidades: solo entran las que tienen oferta y existen", () => {
    const lista = urls({ localidades: [localidad, "no-existe"] });
    expect(lista).toContain(ruta(`/localidades/${localidad}`));
    expect(lista).not.toContain(ruta(`/localidades/${otraLocalidad}`));
    expect(lista.some((u) => u.includes("no-existe"))).toBe(false);
  });

  it("servicios: la página base del oficio entra desde 1 proveedor indexable", () => {
    const oficio = (total: number) => ({ oficio: sinUrgencias.slug, total, urgentes: 0, conPrecio: 0, modificado: null });
    expect(urls({ oficios: [oficio(0)] })).not.toContain(ruta(`/servicios/${sinUrgencias.slug}`));
    expect(urls({ oficios: [oficio(1)] })).toContain(ruta(`/servicios/${sinUrgencias.slug}`));
  });

  it("servicios: sub-rutas (urgente y económico) exigen 2 proveedores, no 1", () => {
    const base = (o: string, urgentes: number, conPrecio: number) => ({ oficio: o, total: 5, urgentes, conPrecio, modificado: null });
    expect(urls({ oficios: [base(conUrgencias.slug, 1, 0)] })).not.toContain(ruta(`/servicios/${conUrgencias.slug}/urgente`));
    expect(urls({ oficios: [base(conUrgencias.slug, 2, 0)] })).toContain(ruta(`/servicios/${conUrgencias.slug}/urgente`));
    expect(urls({ oficios: [base(sinUrgencias.slug, 5, 0)] })).not.toContain(ruta(`/servicios/${sinUrgencias.slug}/urgente`));
    expect(urls({ oficios: [base(sinUrgencias.slug, 0, 1)] })).not.toContain(ruta(`/servicios/${sinUrgencias.slug}/economico`));
    expect(urls({ oficios: [base(sinUrgencias.slug, 0, 2)] })).toContain(ruta(`/servicios/${sinUrgencias.slug}/economico`));
  });

  it("oficio + localidad: entra desde 2; con 1 no; con oficio o localidad inexistente, no", () => {
    const c = (o: string, l: string, total: number) => ({ oficio: o, localidad: l, total, modificado: null });
    const lista = urls({ combinaciones: [c(sinUrgencias.slug, localidad, 2), c(sinUrgencias.slug, otraLocalidad, 1), c("oficio-inventado", localidad, 9), c(sinUrgencias.slug, "localidad-inventada", 9)] });
    expect(lista).toContain(ruta(`/servicios/${sinUrgencias.slug}/${localidad}`));
    expect(lista).not.toContain(ruta(`/servicios/${sinUrgencias.slug}/${otraLocalidad}`));
    expect(lista.some((u) => u.includes("inventad"))).toBe(false);
  });

  it("todas las URLs son absolutas, sin parámetros ni rutas privadas o de resultados", () => {
    const lista = urls({
      proveedores: [{ slug: "ana", actualizado: "2026-11-01T00:00:00.000Z", oficios: [conUrgencias.nombre] }],
      localidades: [localidad],
      oficios: [{ oficio: conUrgencias.slug, total: 9, urgentes: 9, conPrecio: 9, modificado: null }],
      combinaciones: [{ oficio: conUrgencias.slug, localidad, total: 9, modificado: null }],
    });
    for (const u of lista) {
      expect(u.startsWith("https://")).toBe(true);
      expect(u).not.toContain("?");
      expect(u).not.toMatch(/\/(admin|panel|api|cuenta|ingreso|ingresar|registro|contactar|reportar|consentimiento|calificar)(\/|$)/);
    }
    expect(new Set(lista).size).toBe(lista.length);
  });
});

describe("robots.txt", () => {
  afterEach(() => {
    vi.resetModules();
    vi.unstubAllEnvs();
  });

  it("en producción bloquea solo backoffice, API, zonas con sesión y la muestra ?demo=1; no bloquea páginas noindex ni el sitemap", async () => {
    vi.stubEnv("SITIO_INDEXABLE", "true");
    vi.resetModules();
    const { default: robots, RUTAS_BLOQUEADAS } = await import("@/app/robots");
    const r = robots();
    const regla = Array.isArray(r.rules) ? r.rules[0]! : r.rules;
    expect(regla.disallow).toEqual(RUTAS_BLOQUEADAS);
    // La vista de muestra nunca se rastrea (y su página, además, lleva noindex).
    expect(RUTAS_BLOQUEADAS).toContain("/*?demo=1");
    // Páginas con noindex: Google debe poder rastrearlas para leer esa directiva.
    for (const p of ["/ingreso", "/contactar", "/reportar", "/proveedores", "/proveedores/registro", "/recuperar", "/nueva-clave", "/consentimiento"]) {
      expect(RUTAS_BLOQUEADAS.some((b) => p.startsWith(b))).toBe(false);
    }
    // Lo importante sí se rastrea.
    for (const p of ["/", "/proveedores", "/servicios/plomero", "/localidades/suba", "/guias", "/sitemap.xml"]) {
      expect(RUTAS_BLOQUEADAS.some((b) => p.startsWith(b))).toBe(false);
    }
    expect(r.sitemap).toBe(`${SITIO_URL}/sitemap.xml`);
  });

  it("invita a los rastreadores de IA con las mismas rutas bloqueadas", async () => {
    vi.stubEnv("SITIO_INDEXABLE", "true");
    vi.resetModules();
    const { default: robots, RUTAS_BLOQUEADAS, RASTREADORES_IA } = await import("@/app/robots");
    const reglas = robots().rules as { userAgent: string | string[]; allow?: string; disallow?: string[] }[];
    const ia = reglas.find((x) => Array.isArray(x.userAgent) && x.userAgent.includes("GPTBot"))!;
    expect(ia.userAgent).toEqual(RASTREADORES_IA);
    expect(ia.allow).toBe("/");
    expect(ia.disallow).toEqual(RUTAS_BLOQUEADAS);
    for (const b of ["ClaudeBot", "PerplexityBot", "Google-Extended"]) expect(RASTREADORES_IA).toContain(b);
  });

  it("el sitemap declara las imágenes de la ficha y de «Cómo funciona»", async () => {
    const { construirSitemap } = await import("@/lib/sitemap-construir");
    const e = construirSitemap({ ...vacio, proveedores: [{ slug: "ana", actualizado: "2026-11-01T00:00:00.000Z", oficios: ["Aseo"], imagenes: ["https://x/a.jpg"] }] });
    expect(e.find((x) => x.url.endsWith("/ana/aseo"))?.images).toEqual(["https://x/a.jpg"]);
    expect(e.find((x) => x.url.endsWith("/como-funciona"))?.images?.length).toBe(9);
  });

  it("fuera de producción cierra todo el sitio", async () => {
    vi.stubEnv("SITIO_INDEXABLE", "false");
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.resetModules();
    const { default: robots } = await import("@/app/robots");
    const regla = robots().rules as { disallow: string };
    expect(regla.disallow).toBe("/");
  });
});

describe("metadata: canonical y noindex", () => {
  const base = { titulo: "Plomero en Suba", descripcion: "x".repeat(130), ruta: "/servicios/plomero/suba" };

  it("página indexable: canonical a sí misma y sin directiva de robots propia", () => {
    const m = meta(base);
    expect(m.alternates?.canonical).toBe(base.ruta);
    expect(m.robots).toBeUndefined();
  });

  it("página noindex: noindex + follow y canonical a sí misma (nunca a otra URL)", () => {
    const m = meta({ ...base, noindex: true });
    expect(m.robots).toEqual({ index: false, follow: true });
    expect(m.alternates?.canonical).toBe(base.ruta);
  });

  it("el título lleva la marca una sola vez", () => {
    expect(String((meta(base).title as { absolute: string }).absolute).match(/LasTresB/g)).toHaveLength(1);
    expect(String((meta({ ...base, titulo: "Hola | LasTresB" }).title as { absolute: string }).absolute).match(/LasTresB/g)).toHaveLength(1);
  });

  it("una categoría filtrada por ?localidad= no se indexa y canonicaliza a la ruta limpia", () => {
    const rutaLimpia = "/categorias/hogar";
    const m = meta({ titulo: "Hogar en Bogotá: proveedores verificados", descripcion: base.descripcion, ruta: rutaLimpia, noindex: true });
    expect(m.alternates?.canonical).toBe(rutaLimpia);
    expect(m.robots).toEqual({ index: false, follow: true });
  });
});

describe("schema de la ficha del proveedor", () => {
  const datos = { slug: "ana", ruta: "/ana/plomeria", nombre: "Ana Gómez", servicios: ["Plomería"], localidades: ["Suba"], ofertas: [{ nombre: "Fugas", precioDesde: "50000" }] };
  const resena = { autor: "Luis", estrellas: 5, texto: "Muy bien", fecha: new Date("2026-10-01") };

  it("independiente: ProfilePage con una Person, sin LocalBusiness, sin dirección y sin calificación agregada", () => {
    const j = jsonLdProveedor({ ...datos, esEmpresa: false, calificacion: { promedio: 5, total: 1 }, resenas: [resena] }) as Record<string, any>;
    expect(j["@type"]).toBe("ProfilePage");
    expect(j.mainEntity["@type"]).toBe("Person");
    expect(JSON.stringify(j)).not.toContain("LocalBusiness");
    expect(j.mainEntity.address).toBeUndefined();
    expect(j.mainEntity.aggregateRating).toBeUndefined();
    expect(j.mainEntity.review).toHaveLength(1);
  });

  it("empresa: Organization con zona de cobertura y calificación solo con al menos 3 reseñas reales", () => {
    const con = jsonLdProveedor({ ...datos, esEmpresa: true, calificacion: { promedio: 4.5, total: 3 } }) as Record<string, any>;
    expect(con.mainEntity["@type"]).toBe("Organization");
    expect(con.mainEntity.areaServed).toHaveLength(1);
    expect(con.mainEntity.aggregateRating.reviewCount).toBe(3);
    const pocas = jsonLdProveedor({ ...datos, esEmpresa: true, calificacion: { promedio: 5, total: 2 } }) as Record<string, any>;
    expect(pocas.mainEntity.aggregateRating).toBeUndefined();
    const sin = jsonLdProveedor({ ...datos, esEmpresa: true, calificacion: { promedio: 0, total: 0 } }) as Record<string, any>;
    expect(sin.mainEntity.aggregateRating).toBeUndefined();
    expect(sin.mainEntity.review).toBeUndefined();
  });

  it("no inventa precios ni reseñas: sin precio no hay especificación de precio", () => {
    const j = jsonLdProveedor({ ...datos, ofertas: [{ nombre: "Visita", precioDesde: null }] }) as Record<string, any>;
    expect(JSON.stringify(j)).not.toContain("priceSpecification");
  });
});

describe("schema de la página de un oficio", () => {
  const electricista = TODAS_LAS_SUBCATEGORIAS.find(({ sub }) => sub.slug === "electricista")!.sub;

  it("los problemas detallados y sus descripciones entran al OfferCatalog del Service", () => {
    const detalles = electricista.problemasDetallados!;
    const j = jsonLdServicio({ nombre: "Electricista en Bogotá", descripcion: electricista.seo.intro, ruta: "/servicios/electricista", categoria: "Hogar", problemas: detalles.map((p) => ({ nombre: p.titulo, descripcion: p.descripcion })) }) as Record<string, any>;
    expect(j["@type"]).toBe("Service");
    expect(j.hasOfferCatalog["@type"]).toBe("OfferCatalog");
    const nombres = j.hasOfferCatalog.itemListElement.map((o: any) => o.itemOffered.name);
    for (const esperado of ["Salta el taco de la luz", "Corto circuito y revisión de tomas", "Cambio de interruptores y tacos"]) expect(nombres).toContain(esperado);
    expect(JSON.stringify(j.hasOfferCatalog)).toContain(detalles[0]!.descripcion);
    expect(j.hasOfferCatalog.itemListElement[0].itemOffered["@type"]).toBe("Service");
    expect(j.hasOfferCatalog.itemListElement[0].itemOffered.areaServed.name).toBe("Bogotá");
  });

  it("sin problemas no inventa un catálogo vacío", () => {
    const j = jsonLdServicio({ nombre: "Aseo", descripcion: "x", ruta: "/servicios/aseo", categoria: "Hogar" }) as Record<string, any>;
    expect(j.hasOfferCatalog).toBeUndefined();
  });

  it("los oficios principales traen problemas detallados con títulos y descripciones reales", () => {
    const slugs = ["plomero", "electricista", "cerrajero", "tecnico-de-lavadoras", "tecnico-de-neveras", "profesor-particular", "preicfes", "profesor-de-ingles", "clases-de-matematicas", "trasteos", "fletes"];
    for (const slug of slugs) {
      const detalles = subcategoriaPorSlug(slug)?.sub.problemasDetallados ?? [];
      expect(detalles.length, `${slug} sin problemas detallados`).toBeGreaterThan(0);
      for (const d of detalles) {
        expect(d.titulo.length).toBeGreaterThan(10);
        expect(d.descripcion.length).toBeGreaterThan(60);
        expect(d.descripcion.length).toBeLessThan(220);
        expect(d.descripcion).not.toContain("es uno de los motivos");
      }
    }
  });

  it("los títulos pedidos por oficio están presentes sin perder los problemas existentes", () => {
    const casos: Record<string, string[]> = {
      plomero: ["Destape de cañerías y bajantes", "Reparación de fugas y tuberías", "Cambio de griferías y sanitarios", "Lavado de tanques de agua", "Humedades y filtraciones"],
      electricista: ["Salta el taco de la luz", "Corto circuito y revisión de tomas", "Cambio de interruptores y tacos", "Instalación de lámparas e interruptores", "Cableado y puntos eléctricos"],
      cerrajero: ["Apertura de puertas sin daños", "Cambio de guardas y cerraduras", "Duplicado y ajuste de chapas", "Emergencias de cerrajería 24h"],
      "tecnico-de-lavadoras": ["Lavadora no centrifuga o no desagua", "Ruidos fuertes o fallas de tarjeta"],
      "tecnico-de-neveras": ["Nevera no enfría o bota agua", "Cambio de empaques y recarga"],
      "profesor-particular": ["Refuerzo escolar personalizado"],
      preicfes: ["Preparación Preicfes"],
      "profesor-de-ingles": ["Clases de inglés conversacional y negocios"],
      "clases-de-matematicas": ["Matemáticas y ciencias"],
      trasteos: ["Trasteos y mudanzas en Bogotá", "Transporte con ayudantes de carga"],
      fletes: ["Acareos pequeños y electrodomésticos"],
    };
    for (const [slug, titulos] of Object.entries(casos)) {
      const sub = subcategoriaPorSlug(slug)!.sub;
      expect(sub.seo.problemas.length, `${slug} perdió problemas`).toBeGreaterThan(0);
      expect(sub.problemasDetallados!.map((d) => d.titulo)).toEqual(expect.arrayContaining(titulos));
    }
  });

  it("la descripción de respaldo sigue sirviendo para oficios sin textos propios", () => {
    const texto = descripcionProblema(electricista, "Salta el taco");
    expect(texto).toContain("Salta el taco");
    expect(texto).toContain("electricidad en Bogotá");
    expect(texto).toContain("Pide cotización");
    expect(texto.toLowerCase()).not.toContain("es uno de los motivos");
    expect(texto.toLowerCase()).not.toContain("$");
  });
});

describe("jerga real de Bogotá en búsqueda y SEO", () => {
  it("«breaker» no se publica: solo se acepta como sinónimo oculto del buscador", () => {
    const sub = subcategoriaPorSlug("electricista")!.sub;
    const visible = [
      sub.detalle ?? "",
      sub.seo.principal,
      sub.seo.intro,
      ...sub.seo.relacionadas,
      ...sub.seo.problemas,
      ...(sub.problemasDetallados ?? []).flatMap((p) => [p.titulo, p.descripcion]),
    ].join(" · ");
    expect(visible).not.toMatch(/breakers?/i);
    expect(sub.seo.problemas).toContain("Cambio de interruptores");
    expect(sub.seo.relacionadas).toContain("interruptores y tacos");
  });

  it("los oficios de obra nombran al maestro en subtítulo, descripción, claves y textos del oficio", () => {
    for (const slug of ["maestro-de-obra", "pintor", "impermeabilizacion", "instalador-de-pisos", "todero"]) {
      const sub = subcategoriaPorSlug(slug)!.sub;
      const texto = [
        sub.detalle ?? "",
        sub.seo.principal,
        sub.seo.intro,
        ...sub.seo.relacionadas,
        ...sub.seo.problemas,
        ...(sub.problemasDetallados ?? []).flatMap((p) => [p.titulo, p.descripcion]),
        sub.claves,
      ].join(" · ").toLowerCase();
      expect(texto, `${slug} sin la jerga de «maestro»`).toContain("maestro");
    }
  });

  it("Construcción declara «maestros de obra y construcción en Bogotá» en la descripción y el OfferCatalog", () => {
    const sub = subcategoriaPorSlug("maestro-de-obra")!.sub;
    const frase = "maestros de obra y construcción en Bogotá";
    expect(descripcion(sub, "base")).toContain(frase);
    const j = jsonLdServicio({ nombre: sub.nombre, descripcion: sub.seo.intro, ruta: "/servicios/maestro-de-obra", categoria: "Hogar", problemas: sub.problemasDetallados!.map((p) => ({ nombre: p.titulo, descripcion: p.descripcion })) }) as Record<string, any>;
    expect(JSON.stringify(j.hasOfferCatalog).toLowerCase()).toContain(frase.toLowerCase());
  });

  it("el diccionario compartido cubre la jerga que escribe la gente en Bogotá", () => {
    const terminos: Record<string, string[]> = {
      "maestro-de-obra": ["el maestro", "maestro", "maestro de obra", "maestro constructor", "maestro de construcción", "maestro albañil", "maestro en Bogotá", "albañil", "mampostería", "pañete", "estuco", "drywall", "enchape", "enchapador", "remodelación de baño", "remodelación de cocina", "tumbar muro", "obra blanca", "obra negra", "arreglos locativos"],
      trasteos: ["acarreo", "trasteo", "mudanza", "camioneta para trasteo"],
      fletes: ["flete", "cargue y descargue"],
      "retiro-de-escombros": ["recolección de escombros", "botar escombros", "escombros", "chatarra", "recolección de chatarra", "retiro de muebles viejos", "botar basura gruesa"],
      electricista: ["electricista", "técnico electricista", "se saltó el taco", "salta el taco", "cambio de interruptores", "interruptores y tacos", "arreglar interruptor", "cambiar toma", "tomacorriente", "corto circuito", "sin luz en una parte de la casa", "tablero eléctrico", "tacos de la luz", "instalar lámpara", "bala led", "ducha eléctrica"],
      plomero: ["plomero", "destapar cañería", "cañería tapada", "destapar bajante", "desagüe tapado", "ácido para destapar cañería", "fuga de agua", "gotera en tubo", "arreglar llave", "grifería", "sanitario tapado", "cisterna", "lavamanos", "lavado de tanques", "humedad en pared"],
      cerrajero: ["cerrajero", "me quedé por fuera", "abrir puerta", "llaves dejadas adentro", "cambio de guarda", "cambiar chapa", "cerradura", "duplicado de llaves", "cerrajero 24 horas"],
      todero: ["arreglos en casa", "colgar televisor", "instalar soporte tv", "armar muebles", "colgar cuadros", "instalar cortinas", "mantenimiento hogar"],
      pintor: ["pintor", "pintar apartamento", "estucar y pintar", "resanar paredes", "humedades", "pintura exterior", "fachada"],
      impermeabilizacion: ["goteras", "impermeabilizar terraza", "impermeabilización de techo", "manto asfáltico", "arreglar tejado", "tejas", "canales y bajantes"],
      "instalador-de-pisos": ["piso laminado", "instalar cerámica", "porcelanato", "pulida de pisos", "decapado y brillado", "guardaescobas"],
      carpintero: ["carpintero", "arreglar clóset", "puertas de madera", "cocina integral", "muebles a medida", "bisagras", "lacado"],
      "tecnico-de-gas": ["gasodomésticos", "técnico de gas", "revisión quinquenal", "fuga de gas", "instalar estufa", "calentador a gas"],
      "tecnico-de-neveras": ["técnico de neveras", "nevera no enfría", "nevera bota agua", "recarga de gas nevera"],
      "tecnico-de-lavadoras": ["técnico de lavadoras", "lavadora no centrifuga", "lavadora no bota el agua", "lavadora hace ruido"],
      "mantenimiento-de-calentadores": ["arreglo de calentador", "calentador no prende"],
      vidriero: ["vidriería", "vidrio roto", "ventanas en aluminio", "espejos a medida", "divisiones de baño"],
      ornamentador: ["ornamentación", "soldador", "rejas", "portones"],
      aseo: ["aseo por días", "limpieza profunda", "lavado de muebles", "lavado de colchones", "lavado de tapetes", "quitar grasa de la ropa"],
      fumigador: ["fumigación", "control de plagas", "cucarachas", "roedores"],
      jardinero: ["jardinero", "poda de árboles", "prado"],
      "profesor-particular": ["profesor particular", "refuerzo escolar", "tareas dirigidas"],
      "clases-de-matematicas": ["clases de matemáticas", "clases de química", "clases de física"],
      "profesor-de-ingles": ["clases de inglés"],
      preicfes: ["preicfes", "saber 11"],
      veterinario: ["veterinario a domicilio"],
      "paseador-de-perros": ["paseador de perros"],
      "peluqueria-canina": ["baño de mascotas", "peluquería canina"],
      "mecanico-automotriz": ["mecánico a domicilio", "mecánica de carros", "cambio de aceite", "frenos", "sincronización"],
      "mecanico-de-motos": ["mecánica de motos"],
      "auxilio-vial": ["varado"],
      "electricista-automotriz": ["batería"],
    };
    for (const [slug, esperados] of Object.entries(terminos)) {
      const mapa = SINONIMOS_POR_OFICIO[slug] ?? [];
      for (const termino of esperados) expect(mapa, `${slug} no cubre «${termino}»`).toContain(termino);
    }
  });
});

describe("enlaces internos y URLs inexistentes", () => {
  it("cada tarjeta del Home lleva a una categoría real y sus oficios a landings reales", () => {
    for (const t of construirMosaico(CATEGORIAS)) {
      const [ruta, ancla] = t.href.split("#");
      const categoria = categoriaPorSlug(ruta!.replace("/categorias/", ""));
      expect(categoria, `${t.href} no existe`).toBeDefined();
      if (ancla) expect(categoria!.subcategorias.some((s) => sugerirSlug(s.subgrupo ?? "") === ancla)).toBe(true);
      for (const oficio of t.oficios) expect(subcategoriaPorSlug(oficio.slug), `${oficio.slug} no existe`).toBeDefined();
    }
  });

  it("los slugs inventados no resuelven (así la página responde 404 y no se enlaza)", () => {
    expect(subcategoriaPorSlug("oficio-inventado")).toBeUndefined();
    expect(LOCALIDADES_BOGOTA.map((l) => l.slug as string).includes("localidad-inventada")).toBe(false);
  });

  it("la ruta de cada oficio del proveedor es /nombre/oficio con un segmento válido", () => {
    for (const { sub } of TODAS_LAS_SUBCATEGORIAS.slice(0, 15)) expect(rutaProveedor("ana", sub.nombre)).toMatch(/^\/ana\/[a-z0-9-]+$/);
  });
});

describe("ALT de las fotos de trabajos", () => {
  const sinTexto = { descripcion: null };

  it("usa la descripción del proveedor si la escribió", () => {
    expect(altFotoTrabajo({ descripcion: "Baño remodelado con ducha de lluvia" }, "Plomería", 1, 3)).toBe("Baño remodelado con ducha de lluvia");
  });

  it("sin descripción: dice qué es y cuál es, sin nombre del proveedor y distinto en cada foto", () => {
    const a = altFotoTrabajo(sinTexto, "Plomería", 1, 3);
    const b = altFotoTrabajo(sinTexto, "Plomería", 2, 3);
    expect(a).toBe("Foto de un trabajo de plomería (1 de 3)");
    expect(a).not.toBe(b);
  });

  it("no inventa lo que muestra la imagen ni deja el texto vacío", () => {
    expect(altFotoTrabajo({ descripcion: "   " }, null)).toBe("Foto de un trabajo");
  });
});
