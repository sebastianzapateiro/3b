import { sugerirSlug } from "./slug";

/**
 * Taxonomía de categorías y oficios (P2, CU-03). Fuente única: la leen la semilla de la base, el Home,
 * /categorias y las páginas SEO /servicios/[oficio]. Fuente de negocio: casos de uso, sección 5.7.
 *
 * REGLA DE NEGOCIO (CU-30, CU-71): LasTresB NO ofrece transporte de personas, cuidado de personas, enfermería ni otros servicios de salud.
 * Excepciones decididas el 4 de noviembre de 2026: Veterinaria y Fisioterapia (con aviso reforzado y casilla de aceptación en el alta).
 * Ningún otro oficio, palabra clave o sinónimo de ese tipo puede existir aquí (ver `contieneServicioProhibido`).
 * «Fletes» y «Trasteos» transportan solo carga.
 */

export type Seo = {
  /** Palabra principal de búsqueda (lleva «en Bogotá»). */
  principal: string;
  /** Búsquedas relacionadas y sinónimos: alimentan `terminos_busqueda`. */
  relacionadas: string[];
  /** Problemas típicos: chips de la página y preguntas frecuentes. */
  problemas: string[];
  /** Introducción propia del oficio (2 o 3 frases). */
  intro: string;
};

/** Problema o necesidad con texto propio para la ficha del oficio y el schema (sin diagnósticos ni precios inventados). */
export type ProblemaDetallado = { titulo: string; descripcion: string };

export type Subcategoria = {
  nombre: string;
  /** Slug del oficio: /servicios/[slug]. */
  slug: string;
  /** Aclaración corta para tarjetas y listas. */
  detalle?: string;
  /** Subgrupo (solo Hogar). */
  subgrupo?: string;
  popular: boolean;
  atiendeUrgencias: boolean;
  exigeInsigniaMenores: boolean;
  exigeRutDesdeAlta: boolean;
  /** Pide matrícula, tarjeta profesional o certificación del oficio antes de aprobar. */
  exigeMatricula: boolean;
  seo: Seo;
  /** Textos propios para la sección «Problemas frecuentes…»; si falta, la página usa `seo.problemas` como píldoras. */
  problemasDetallados?: ProblemaDetallado[];
  /** Palabras clave y sinónimos para la búsqueda (terminos_busqueda). */
  claves: string;
  /** Servicio de salud exceptuado (Veterinaria, Fisioterapia): exige el aviso reforzado y su casilla en el alta y en el perfil. */
  avisoSalud: boolean;
  /** «Pendiente de revisión» en el backoffice (B5), sin bloquear el oficio. */
  pendienteRevision: boolean;
  /** Opción abierta: el servicio se escribe a mano (p. ej. «Otro curso o capacitación»); sin sugerencias propias. */
  abierto?: boolean;
};

export type CategoriaPadre = {
  nombre: string;
  slug: string;
  icono: "casa" | "libro" | "camion" | "herramienta" | "huella" | "maletin" | "carro";
  corto: string;
  descripcion: string;
  subcategorias: Subcategoria[];
};

type Fuente = {
  nombre: string;
  slug: string;
  detalle?: string;
  subgrupo?: string;
  popular?: boolean;
  urgencias?: boolean;
  menores?: boolean;
  rut?: boolean;
  matricula?: boolean;
  salud?: boolean;
  revision?: boolean;
  /** Opción abierta: el servicio se escribe a mano (p. ej. «Otro curso o capacitación»); sin sugerencias propias. */
  abierto?: boolean;
  principal: string;
  relacionadas: string[];
  problemas?: string[];
  problemasDetallados?: ProblemaDetallado[];
  intro: string;
};

const CLAVES_MAESTRO = [
  "el maestro", "maestro", "maestro de obra", "maestro constructor", "maestro de construcción",
  "maestro albañil", "maestro en Bogotá",
];

/**
 * Jerga real de Bogotá por oficio (CU-01, CU-03). Se suma a `relacionadas` —y por eso al SEO, al
 * OfferCatalog y a `claves`— y al diccionario del buscador predictivo. «breaker» queda fuera:
 * es solo un sinónimo oculto del buscador para quien escribe esa palabra.
 */
export const SINONIMOS_POR_OFICIO: Record<string, string[]> = {
  "maestro-de-obra": [...CLAVES_MAESTRO, "albañil", "mampostería", "pañete", "estuco", "drywall", "enchape", "enchapador", "remodelación de baño", "remodelación de cocina", "tumbar muro", "obra blanca", "obra negra", "arreglos locativos"],
  pintor: [...CLAVES_MAESTRO, "pintor", "pintar apartamento", "estucar y pintar", "resanar paredes", "humedades", "pintura exterior", "fachada"],
  impermeabilizacion: [...CLAVES_MAESTRO, "goteras", "impermeabilizar terraza", "impermeabilización de techo", "manto asfáltico", "arreglar tejado", "tejas", "canales y bajantes"],
  "instalador-de-pisos": [...CLAVES_MAESTRO, "piso laminado", "instalar cerámica", "porcelanato", "pulida de pisos", "decapado y brillado", "guardaescobas"],
  todero: [...CLAVES_MAESTRO, "todero", "arreglos en casa", "arreglos locativos", "colgar televisor", "instalar soporte tv", "armar muebles", "colgar cuadros", "instalar cortinas", "mantenimiento hogar"],
  trasteos: ["acarreo", "trasteo", "mudanza", "camioneta para trasteo", "cargue y descargue"],
  fletes: ["flete", "acarreo", "carry", "camioneta", "cargue y descargue"],
  mensajeria: ["mensajero", "mensajería", "encomienda", "encomiendas", "paquete", "paquetes", "domicilio", "domicilios", "envío", "envíos", "moto mensajero", "diligencia", "diligencias"],
  fisioterapia: ["fisioterapia", "fisioterapeuta", "masajes", "masaje a domicilio", "masajes a domicilio", "terapia física", "rehabilitación", "terapia manual", "masaje relajante", "masaje descontracturante", "masaje deportivo", "dolor de espalda", "masaje terapéutico"],
  "retiro-de-escombros": ["recolección de escombros", "botar escombros", "escombros", "chatarra", "recolección de chatarra", "retiro de muebles viejos", "botar basura gruesa"],
  electricista: ["electricista", "técnico electricista", "se saltó el taco", "salta el taco", "cambio de interruptores", "interruptores y tacos", "arreglar interruptor", "cambiar toma", "tomacorriente", "corto circuito", "sin luz en una parte de la casa", "tablero eléctrico", "tacos de la luz", "instalar lámpara", "bala led", "ducha eléctrica"],
  plomero: ["plomero", "destapar cañería", "cañería tapada", "destapar bajante", "desagüe tapado", "ácido para destapar cañería", "fuga de agua", "gotera en tubo", "arreglar llave", "grifería", "sanitario tapado", "cisterna", "lavamanos", "lavaplatos", "lavado de tanques", "humedad en pared"],
  cerrajero: ["cerrajero", "me quedé por fuera", "abrir puerta", "llaves dejadas adentro", "cambio de guarda", "cambiar chapa", "cerradura", "duplicado de llaves", "cerrajero 24 horas"],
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

function oficio(f: Fuente): Subcategoria {
  const base = f.principal.replace(/ en Bogotá$/i, "");
  const sinonimos = SINONIMOS_POR_OFICIO[f.slug] ?? [];
  const relacionadas = [...new Set([...f.relacionadas, ...sinonimos])];
  const seo: Seo = { principal: f.principal, relacionadas, problemas: f.problemas ?? [], intro: f.intro };
  return {
    nombre: f.nombre,
    slug: f.slug,
    detalle: f.detalle,
    subgrupo: f.subgrupo,
    popular: f.popular ?? false,
    atiendeUrgencias: f.urgencias ?? false,
    exigeInsigniaMenores: f.menores ?? false,
    exigeRutDesdeAlta: f.rut ?? false,
    exigeMatricula: f.matricula ?? false,
    seo,
    problemasDetallados: f.problemasDetallados,
    claves: [...new Set([f.nombre, base, ...relacionadas])].join(", "),
    avisoSalud: f.salud ?? false,
    pendienteRevision: f.revision ?? false,
    abierto: f.abierto ?? false,
  };
}

/** Todo lo de educación se busca también con estas palabras (maestro, profe, docente, taller…). */
export const CLAVES_EDUCACION = ["maestro", "maestra", "profesor", "profesora", "profe", "prof", "docente", "tutor", "tutora", "instructor", "instructora", "clases", "clase", "taller", "talleres", "curso", "cursos", "enseñanza", "educación"];

function padre(p: Omit<CategoriaPadre, "slug" | "subcategorias"> & { oficios: Fuente[] }): CategoriaPadre {
  const { oficios, ...resto } = p;
  const subcategorias = oficios.map(oficio);
  // «Clases y refuerzo» es la categoría de educación: cada oficio hereda las palabras clave del sector.
  if (p.nombre === "Clases y refuerzo") for (const s of subcategorias) s.claves = [s.claves, ...CLAVES_EDUCACION].join(", ");
  return { ...resto, slug: sugerirSlug(p.nombre), subcategorias };
}

const REPARACIONES = "Reparaciones";
const OBRA = "Obra y acabados";
const INSTALACIONES = "Instalaciones";
const LIMPIEZA = "Limpieza y jardín";

export const CATEGORIAS: CategoriaPadre[] = [
  padre({
    nombre: "Hogar",
    icono: "casa",
    corto: "Plomería, luz, pintura",
    descripcion: "Plomería, electricidad, pintura, cerrajería",
    oficios: [
      { nombre: "Plomería", slug: "plomero", subgrupo: REPARACIONES, popular: true, urgencias: true, principal: "plomero en Bogotá", relacionadas: ["fontanero", "destapar cañería", "destape de lavaplatos", "sanitario tapado", "fuga de agua", "cambio de grifería", "tubería", "goteo", "inodoro"], problemas: ["Destape de cañería", "Lavaplatos tapado", "Sanitario tapado", "Fuga de agua", "Cambio de grifería"], problemasDetallados: [{ titulo: "Destape de cañerías y bajantes", descripcion: "Si el lavaplatos, el sanitario o la bajante no baja, el plomero ubica el tapón y lo retira con herramientas adecuadas. Cuéntale qué no baja y desde cuándo." }, { titulo: "Reparación de fugas y tuberías", descripcion: "Ante goteras o humedad en una pared, el plomero busca el punto de la fuga y repara la tubería o la unión afectada. Ten lista la zona donde aparece." }, { titulo: "Cambio de griferías y sanitarios", descripcion: "Cambio de grifos, duchas, lavamanos e inodoros con conexiones revisadas. Indica el modelo y si ya tienes la pieza nueva antes de pedir cotización." }, { titulo: "Lavado de tanques de agua", descripcion: "Lavado y desinfección de tanques elevados o subterráneos. Pregunta qué producto usan y si entregan constancia del servicio." }, { titulo: "Humedades y filtraciones", descripcion: "Cuando aparecen manchas o filtraciones, el plomero revisa tuberías y uniones para hallar el origen. Menciona si la humedad aparece al usar agua." }], intro: "Un plomero resuelve fugas, tapones y daños en tuberías, sanitarios y griferías. Aquí encuentras plomeros de Bogotá, con reseñas de clientes reales, y acuerdas el precio directo por WhatsApp antes de que empiece el trabajo." },
      { nombre: "Electricidad", slug: "electricista", subgrupo: REPARACIONES, popular: true, urgencias: true, rut: true, principal: "electricista en Bogotá", relacionadas: ["arreglo de luces", "se fue la luz", "corto circuito", "salta el taco", "instalación de lámparas", "tomas e interruptores", "cableado"], problemas: ["Se fue la luz", "Salta el taco", "Corto circuito", "Lámparas e interruptores", "Cambio de interruptores"], problemasDetallados: [{ titulo: "Salta el taco de la luz", descripcion: "Si el taco salta al conectar un electrodoméstico, el electricista revisa la carga y la causa del disparo antes de dar luz otra vez. Evita seguir conectando equipos." }, { titulo: "Corto circuito y revisión de tomas", descripcion: "Revisión de tomas, interruptores y cableado cuando hay chispas, olor a quemado o luz intermitente. Pide la cotización por escrito antes de autorizar." }, { titulo: "Cambio de interruptores y tacos", descripcion: "Cambio de interruptores y tacos y acondicionamiento del tablero eléctrico cuando la protección falla o faltan espacios para nuevos circuitos. Cuéntale cuántos puntos tiene." }, { titulo: "Instalación de lámparas e interruptores", descripcion: "Instalación de lámparas, tomacorrientes e interruptores en casa u oficina. Ten listas las piezas y di si necesitas canalización nueva." }, { titulo: "Cableado y puntos eléctricos", descripcion: "Para nuevos puntos de luz, tomadas o cableado de electrodomésticos, el electricista define la ruta y el tipo de cable. Acuerda el alcance antes de empezar." }], intro: "El trabajo eléctrico es de mayor riesgo: revisa tacos, tomacorrientes y tablero eléctrico. Aquí solo aparecen electricistas con RUT verificado. Pide la cotización por escrito y pregunta por la garantía antes de contratar." },
      { nombre: "Gas", slug: "tecnico-de-gas", subgrupo: REPARACIONES, urgencias: true, rut: true, principal: "técnico de gas en Bogotá", relacionadas: ["instalación de estufa a gas", "calentador a gas", "revisión de gasodomésticos", "fuga de gas"], problemas: ["Instalar estufa a gas", "Revisión de gasodomésticos", "Calentador a gas"], intro: "Instalación y revisión de estufas, hornos y calentadores a gas. Es un servicio de mayor riesgo: solo se muestran técnicos con RUT verificado." },
      { nombre: "Técnico de neveras", slug: "tecnico-de-neveras", subgrupo: REPARACIONES, principal: "técnico de neveras en Bogotá", relacionadas: ["nevera no enfría", "nevecón", "congelador", "arreglo de neveras", "refrigeración"], problemas: ["La nevera no enfría", "Hace ruido", "Bota agua", "Congelador dañado"], problemasDetallados: [{ titulo: "Nevera no enfría o bota agua", descripcion: "Si la nevera deja de enfriar o acumula agua, el técnico revisa el sistema y el drenaje. Indica marca, modelo y si el congelador funciona." }, { titulo: "Cambio de empaques y recarga", descripcion: "Cambio de empaques de puerta cuando cierra flojo y recarga de gas cuando no enfría como antes. Pregunta si la recarga incluye prueba de fugas." }], intro: "Diagnóstico y reparación de neveras, nevecones y congeladores a domicilio. Cuéntale al técnico la marca y el síntoma para que te dé un estimado." },
      { nombre: "Técnico de lavadoras", slug: "tecnico-de-lavadoras", subgrupo: REPARACIONES, principal: "técnico de lavadoras en Bogotá", relacionadas: ["lavadora no centrifuga", "secadora", "centro de lavado", "arreglo de lavadoras"], problemas: ["No centrifuga", "No desagua", "Hace ruido", "Secadora que no seca"], problemasDetallados: [{ titulo: "Lavadora no centrifuga o no desagua", descripcion: "Si la lavadora no escurre o deja agua, el técnico revisa mangueras, filtros y bomba de desagüe. Cuéntale la marca y desde cuándo falla." }, { titulo: "Ruidos fuertes o fallas de tarjeta", descripcion: "Cuando hace ruido, no enciende o marca error, el técnico revisa motor, rodamientos y tarjeta. Describe el código del panel si aparece." }], intro: "Reparación de lavadoras, secadoras y centros de lavado en tu casa. Pregunta si el diagnóstico tiene costo y si la reparación incluye garantía." },
      { nombre: "Cerrajería", slug: "cerrajero", subgrupo: REPARACIONES, popular: true, urgencias: true, principal: "cerrajero en Bogotá", relacionadas: ["cerrajero 24 horas", "abrir puerta", "me quedé por fuera", "cambio de guarda", "cerraduras", "llaves"], problemas: ["Me quedé por fuera", "Cambio de guarda", "Abrir puerta", "Copia de llaves", "Cerradura dañada"], problemasDetallados: [{ titulo: "Apertura de puertas sin daños", descripcion: "Cuando te quedas por fuera, el cerrajero abre la puerta sin dañar la hoja ni el marco. Ten a la mano un documento que acredite la vivienda o el vehículo." }, { titulo: "Cambio de guardas y cerraduras", descripcion: "Cambio de guardas, cerraduras y cilindros por desgaste, pérdida de llaves o mudanza. Lleva la cerradura actual para que cotice el reemplazo." }, { titulo: "Duplicado y ajuste de chapas", descripcion: "Copia de llaves y ajuste de chapas que cierran flojo o no aseguran bien. Llevar la llave original evita una segunda visita." }, { titulo: "Emergencias de cerrajería 24h", descripcion: "Atención cuando la puerta no abre, la llave se rompió o quedaste encerrado. Algunos cerrajeros declaran servicio 24 horas: confirma disponibilidad y tiempo de llegada." }], intro: "Apertura de puertas, cambio de guardas y cerraduras. Algunos cerrajeros declaran atender urgencias y 24 horas: míralo en sus etiquetas y confirma disponibilidad por WhatsApp." },
      { nombre: "Vidrios y ventanería", slug: "vidriero", subgrupo: REPARACIONES, urgencias: true, principal: "vidriero en Bogotá", relacionadas: ["vidrio roto", "ventanas", "espejos", "división de baño", "ventanal"], problemas: ["Vidrio roto", "Ventana que no cierra", "Espejos a medida", "División de baño"], intro: "Cambio de vidrios rotos, ventanas, espejos y divisiones de baño. Algunos vidrieros atienden urgencias; confirma por WhatsApp." },
      { nombre: "Mantenimiento de calentadores", slug: "mantenimiento-de-calentadores", subgrupo: REPARACIONES, rut: true, principal: "arreglo de calentadores en Bogotá", relacionadas: ["calentador no calienta el agua", "calentador de paso", "calentador de acumulación", "mantenimiento de calentador"], problemas: ["No calienta el agua", "Se apaga la llama", "Mantenimiento anual"], intro: "Mantenimiento y reparación de calentadores de paso y de acumulación. Por el riesgo del gas, solo aparecen técnicos con RUT verificado." },
      { nombre: "Lavado de tanques", slug: "lavado-de-tanques", subgrupo: REPARACIONES, principal: "lavado de tanques de agua en Bogotá", relacionadas: ["tanque elevado", "tanque subterráneo", "desinfección de tanques"], problemas: ["Tanque elevado", "Tanque subterráneo", "Desinfección"], intro: "Lavado y desinfección de tanques de agua de casas y edificios. Pregunta qué productos usan y si entregan constancia del servicio." },

      { nombre: "Construcción y remodelación", slug: "maestro-de-obra", subgrupo: OBRA, rut: true, detalle: "El maestro de obra para tu remodelación", principal: "maestro de obra en Bogotá", relacionadas: ["maestros de obra y construcción en Bogotá", "remodelación", "albañil", "enchape", "baldosa", "remodelar cocina", "remodelar baño"], problemas: ["Remodelación de cocina", "Remodelación de baño", "Tumbar muro", "Enchape y pañete", "Obra negra y blanca"], problemasDetallados: [{ titulo: "Maestros de obra y construcción en Bogotá", descripcion: "Maestros de obra y construcción en Bogotá para tumbar muro, pañete, estuco, drywall y enchape. Pide la obra negra y la obra blanca cotizadas por separado." }], intro: "Maestros de obra y construcción en Bogotá para remodelar cocinas, baños y espacios. Trabajan mampostería, pañete, estuco, drywall y enchape. Aparecen con RUT verificado: pide cotización detallada por escrito." },
      { nombre: "Pintura y acabados", slug: "pintor", subgrupo: OBRA, detalle: "Maestro de obra en acabados", principal: "pintor de apartamentos en Bogotá", relacionadas: ["pintar apartamento", "pintor de casas", "estuco", "resanes", "fachadas", "drywall"], problemas: ["Pintar apartamento", "Estuco y resanes", "Fachadas", "Drywall", "Estucar y pintar", "Resanar paredes", "Pintura exterior"], intro: "Maestros de obra y pintores de apartamentos en Bogotá: estucar y pintar, resanar paredes, fachadas y drywall. Cuéntale los metros cuadrados para que te cotice con precisión." },
      { nombre: "Techos e impermeabilización", slug: "impermeabilizacion", subgrupo: OBRA, urgencias: true, rut: true, detalle: "Maestro de obra para goteras", principal: "arreglo de goteras en Bogotá", relacionadas: ["impermeabilización", "goteras", "tejas", "canales", "humedad en paredes", "filtraciones"], problemas: ["Goteras", "Humedad en paredes", "Tejas rotas", "Canales tapadas", "Impermeabilizar terraza", "Manto asfáltico", "Canales y bajantes"], intro: "Maestros de obra para goteras e impermeabilización de terrazas en Bogotá: manto asfáltico, tejas y canales y bajantes. Algunos proveedores declaran urgencias en época de lluvias." },
      { nombre: "Pisos", slug: "instalador-de-pisos", subgrupo: OBRA, detalle: "Maestro de obra en pisos", principal: "instalación de pisos en Bogotá", relacionadas: ["piso laminado", "piso de madera", "pulido de pisos", "vinilo", "guardaescobas"], problemas: ["Piso laminado", "Piso de madera", "Pulido de pisos", "Guardaescobas", "Instalar cerámica", "Porcelanato", "Decapado y brillado"], intro: "Maestros de obra e instaladores de pisos laminados, madera, cerámica y porcelanato en Bogotá. Pide que midan el espacio antes de cotizar." },
      { nombre: "Soldadura y ornamentación", slug: "ornamentador", subgrupo: OBRA, rut: true, principal: "ornamentador en Bogotá", relacionadas: ["soldador", "rejas", "puertas metálicas", "pasamanos", "estructuras"], problemas: ["Rejas", "Puertas metálicas", "Pasamanos", "Soldadura en casa"], intro: "Rejas, puertas metálicas, pasamanos y trabajos de soldadura a medida. Aparecen con RUT verificado." },
      { nombre: "Carpintería", slug: "carpintero", subgrupo: OBRA, principal: "carpintero en Bogotá", relacionadas: ["muebles a medida", "clósets", "puertas de madera", "cocinas integrales", "ebanista"], problemas: ["Muebles a medida", "Clósets", "Puertas de madera", "Cocinas integrales"], intro: "Carpinteros para muebles a medida, clósets, puertas y cocinas integrales. Revisa las fotos de trabajos anteriores en cada perfil." },
      { nombre: "Tapicería y retapizado", slug: "tapicero", subgrupo: OBRA, principal: "tapicero en Bogotá", relacionadas: ["retapizar sofá", "sillas de comedor", "cabeceros", "tapicería"], problemas: ["Retapizar sofá", "Sillas de comedor", "Cabeceros"], intro: "Retapizado de sofás, sillas y cabeceros. Cuando pidas la cotización, ten a la mano fotos y medidas del mueble." },

      { nombre: "Todero", slug: "todero", subgrupo: INSTALACIONES, popular: true, detalle: "Maestro todero, instalaciones y montajes", principal: "todero en Bogotá", relacionadas: ["maestro todero", "instalar soporte de TV", "colgar cuadros", "repisas", "armar muebles", "perforar con taladro", "arreglos varios"], problemas: ["Colgar cuadros y repisas", "Soporte de TV", "Armar muebles", "Arreglos en casa", "Colgar televisor", "Instalar cortinas", "Mantenimiento hogar"], intro: "El maestro todero resuelve arreglos en casa en Bogotá: colgar televisor, instalar soporte TV, armar muebles, colgar cuadros e instalar cortinas. Ideal cuando no sabes qué oficio necesitas." },
      { nombre: "Instalación de cortinas", slug: "cortinas-y-persianas", subgrupo: INSTALACIONES, detalle: "Cuartos, salas y comedores", principal: "instalación de cortinas en Bogotá", relacionadas: ["cortinas para cuartos", "cortinas para sala", "cortinas para comedor", "instalar cortinas", "instalación de rieles", "barras para cortinas", "persianas enrollables", "persianas", "blackout", "toldos", "cortinas para ventanas"], problemas: ["Cortinas para cuartos", "Cortinas para sala y comedor", "Rieles y barras", "Persianas enrollables y blackout", "Toldos"], intro: "Instalación de cortinas para cuartos, salas y comedores: rieles, barras, persianas enrollables, blackout y toldos. Ten a la mano las medidas de las ventanas y, si ya compraste la cortina, el riel o la barra, para agilizar la cotización." },
      { nombre: "Instalación de TV y antenas", slug: "instalador-de-tv-y-antenas", subgrupo: INSTALACIONES, principal: "instalación de TV y antenas en Bogotá", relacionadas: ["soporte de TV", "antena parabólica", "TV por cable", "barra de sonido"], problemas: ["Soporte de TV", "Antena parabólica", "Barra de sonido"], intro: "Montaje de televisores en pared, antenas y barras de sonido. Pregunta si llevan el soporte o debes tenerlo listo." },
      { nombre: "Seguridad", slug: "instalador-de-camaras", subgrupo: INSTALACIONES, detalle: "Cámaras, citófonos, alarmas", principal: "instalación de cámaras de seguridad en Bogotá", relacionadas: ["cámaras", "citófonos", "alarmas", "CCTV", "cerca eléctrica"], problemas: ["Cámaras de seguridad", "Citófonos", "Alarmas"], intro: "Instalación de cámaras, citófonos y alarmas para casas y apartamentos. Compara las propuestas y pregunta por el soporte posterior." },
      { nombre: "Instalación de mallas para balcón", slug: "mallas-de-seguridad", subgrupo: INSTALACIONES, detalle: "Balcones y ventanas", principal: "instalación de mallas para balcón en Bogotá", relacionadas: ["mallas para balcón", "instalar malla en el balcón", "mallas de seguridad", "malla de protección", "red para gatos", "red de protección para balcón", "protección de ventanas", "mallas para niños", "malla antigatos"], problemas: ["Mallas para balcón", "Ventanas", "Protección para gatos", "Protección para niños"], intro: "Instalación de mallas de protección en balcones y ventanas, para gatos y para niños. Pide que te expliquen el material y cómo se ancla, ten a la mano las medidas del balcón y revisa la instalación antes de pagar el saldo." },
      { nombre: "Purificadores y filtros de agua", slug: "purificadores-y-filtros-de-agua", subgrupo: INSTALACIONES, principal: "instalación de filtros de agua en Bogotá", relacionadas: ["purificador de agua", "filtro de agua", "ósmosis inversa", "cambio de filtros", "instalación de filtros"], problemas: ["Instalación de purificador", "Cambio de filtros", "Ósmosis inversa"], intro: "Instalación y mantenimiento de purificadores y filtros de agua, y cambio periódico de filtros. Pregunta cada cuánto se cambian y qué incluye el precio de los repuestos." },
      { nombre: "Domótica y automatización", slug: "domotica", subgrupo: INSTALACIONES, rut: true, principal: "domótica y casa inteligente en Bogotá", relacionadas: ["domótica", "casa inteligente", "automatización del hogar", "cerradura inteligente", "sensores", "control por voz"], problemas: ["Cerradura inteligente", "Sensores", "Control por voz", "Automatizar luces"], intro: "Instalación de domótica y automatización del hogar: cerraduras inteligentes, sensores, luces y control por voz. Aparecen con RUT verificado." },

      { nombre: "Aseo y limpieza", slug: "aseo", subgrupo: LIMPIEZA, principal: "aseo y limpieza de hogar en Bogotá", relacionadas: ["aseo", "limpieza", "aseadora", "señora del aseo", "limpieza de hogar", "lavado de muebles", "alfombras", "colchones"], problemas: ["Aseo de apartamento", "Limpieza profunda", "Lavado de muebles", "Alfombras y colchones"], intro: "Aseo y limpieza de casas y apartamentos, y lavado de muebles, alfombras y colchones. Acuerda con la persona las tareas y el valor, y déjalo por escrito en el chat." },
      { nombre: "Fumigación", slug: "fumigador", subgrupo: LIMPIEZA, rut: true, principal: "fumigación en Bogotá", relacionadas: ["cucarachas", "ratones", "chinches", "control de plagas"], problemas: ["Cucarachas", "Ratones", "Chinches", "Control de plagas"], intro: "Control de plagas en casas, apartamentos y locales. Por el manejo de productos, aparecen fumigadores con RUT verificado." },
      { nombre: "Jardinería", slug: "jardinero", subgrupo: LIMPIEZA, principal: "jardinero en Bogotá", relacionadas: ["poda", "mantenimiento de jardín", "corte de césped"], problemas: ["Poda", "Corte de césped", "Mantenimiento de jardín"], intro: "Poda, corte de césped y mantenimiento de jardines y antejardines. Define la frecuencia del servicio al cotizar." },
    ],
  }),
  padre({
    nombre: "Clases y refuerzo",
    icono: "libro",
    corto: "Inglés, mate, música",
    descripcion: "Matemáticas, inglés, música, tareas",
    oficios: [
      { nombre: "Refuerzo escolar", slug: "profesor-particular", menores: true, principal: "profesor particular en Bogotá", relacionadas: ["refuerzo escolar", "tareas", "nivelación", "tutor de primaria y bachillerato"], problemas: ["Tareas", "Nivelación", "Primaria", "Bachillerato"], problemasDetallados: [{ titulo: "Refuerzo escolar personalizado", descripcion: "Clases de tareas y nivelación de primaria o bachillerato, en casa o virtuales. Cuéntale el grado y los temas donde el estudiante se traba." }], intro: "Profesores particulares para tareas y nivelación de primaria y bachillerato. Quienes trabajan con menores tienen verificación de antecedentes." },
      { nombre: "Matemáticas y ciencias", slug: "clases-de-matematicas", menores: true, principal: "clases de matemáticas en Bogotá", relacionadas: ["profesor de matemáticas", "física", "química", "cálculo", "álgebra"], problemas: ["Álgebra", "Cálculo", "Física", "Química"], problemasDetallados: [{ titulo: "Matemáticas y ciencias", descripcion: "Refuerzo de álgebra, cálculo, física y química con ejercicios del curso. Lleva los temas y ejemplos que no te quedan claros." }], intro: "Clases de matemáticas, física, química y cálculo a domicilio. Cuéntale al profesor el curso y el tema que necesitas reforzar." },
      { nombre: "Idiomas", slug: "profesor-de-ingles", menores: true, detalle: "Inglés y más", principal: "clases de inglés a domicilio en Bogotá", relacionadas: ["profesor de inglés", "conversación", "TOEFL", "IELTS", "francés"], problemas: ["Conversación", "TOEFL", "IELTS", "Inglés para niños"], problemasDetallados: [{ titulo: "Clases de inglés conversacional y negocios", descripcion: "Práctica de conversación, vocabulario para el trabajo y preparación para TOEFL o IELTS. Define tu nivel y si las clases serán presenciales o virtuales." }], intro: "Profesores de inglés y otros idiomas, presenciales o virtuales. Define tu nivel y objetivo para que el profesor te proponga un plan." },
      { nombre: "Preicfes", slug: "preicfes", menores: true, principal: "preicfes en Bogotá", relacionadas: ["clases preicfes", "Saber 11", "preuniversitario", "ICFES"], problemas: ["Simulacros", "Saber 11", "Preuniversitario"], problemasDetallados: [{ titulo: "Preparación Preicfes", descripcion: "Preparación para Saber 11 con módulos, simulacros y repaso de los temas más difíciles. Di en qué mes tienes la prueba y tu puntaje anterior si lo tienes." }], intro: "Preparación para la prueba Saber 11 con profesores que dictan clases individuales o en grupo." },
      { nombre: "Música", slug: "clases-de-musica", menores: true, principal: "clases de guitarra en Bogotá", relacionadas: ["clases de piano", "canto", "música a domicilio", "violín", "batería"], problemas: ["Guitarra", "Piano", "Canto"], intro: "Clases de guitarra, piano, canto y otros instrumentos en tu casa o en la del profesor." },
      { nombre: "Lectura y escritura", slug: "clases-de-lectura-y-escritura", menores: true, principal: "clases de lectura y escritura en Bogotá", relacionadas: ["comprensión de lectura", "ortografía", "redacción", "refuerzo de lectoescritura"], problemas: ["Comprensión de lectura", "Ortografía", "Redacción"], intro: "Refuerzo de lectura, ortografía y redacción para niños y jóvenes, con profesores que acompañan el ritmo de cada estudiante." },
      { nombre: "Programación y tecnología", slug: "clases-de-programacion", menores: true, principal: "clases de programación para niños en Bogotá", relacionadas: ["Scratch", "Python", "robótica", "informática"], problemas: ["Scratch", "Python", "Robótica"], intro: "Clases de programación, robótica e informática para niños y jóvenes, desde juegos con Scratch hasta Python." },
      { nombre: "Arte y dibujo", slug: "clases-de-dibujo", menores: true, principal: "clases de dibujo en Bogotá", relacionadas: ["pintura", "acuarela", "manualidades", "arte para niños"], problemas: ["Dibujo", "Acuarela", "Manualidades"], intro: "Clases de dibujo, pintura y manualidades para niños y adultos." },
      { nombre: "Baile", slug: "clases-de-baile", menores: true, principal: "clases de baile en Bogotá", relacionadas: ["salsa", "bachata", "danza", "baile para niños"], problemas: ["Salsa", "Bachata", "Danza"], intro: "Clases de salsa, bachata y otros ritmos, individuales o en grupo." },
      { nombre: "Computador y celular para adultos", slug: "clases-de-computador", principal: "clases de computador y celular para adultos en Bogotá", relacionadas: ["aprender a usar el celular", "WhatsApp", "correo", "ofimática"], problemas: ["Usar el celular", "WhatsApp", "Correo electrónico", "Ofimática"], intro: "Clases pacientes para aprender a usar el computador y el celular: WhatsApp, correo, trámites en línea y ofimática." },
      { nombre: "Natación y patinaje", slug: "clases-de-natacion-y-patinaje", menores: true, principal: "clases de natación y patinaje en Bogotá", relacionadas: ["natación", "patinaje", "piscina", "patines", "clases de natación"], problemas: ["Natación para niños", "Natación para adultos", "Patinaje"], intro: "Clases de natación y patinaje para niños y adultos. Quienes trabajan con menores tienen verificación de antecedentes. Pregunta dónde se dan las clases y qué implementos necesitas." },
      { nombre: "Educación inicial", slug: "educacion-inicial", menores: true, revision: true, principal: "educación inicial en Bogotá", relacionadas: ["preescolar", "estimulación", "Montessori", "niños pequeños", "jardín infantil"], problemas: ["Preescolar", "Estimulación", "Montessori"], intro: "Docentes de educación inicial para niños pequeños: preescolar, estimulación y método Montessori. Quienes trabajan con menores tienen verificación de antecedentes." },
    ],
  }),
  padre({
    nombre: "Cursos y capacitaciones",
    icono: "libro",
    corto: "Marketing, oficina, programación, diseño, finanzas",
    descripcion: "Marketing digital, ofimática, programación, diseño, finanzas, música y manualidades",
    oficios: [
      { nombre: "Marketing digital y redes sociales", slug: "marketing-digital", detalle: "Redes, contenido y publicidad", principal: "marketing digital en Bogotá", relacionadas: ["community manager", "gestión de redes", "publicidad en redes", "creación de contenido"], problemas: ["Gestión de contenido", "Publicidad pagada", "Creación de contenido"], intro: "Especialistas en marketing digital y gestión de redes sociales: crean contenido, gestionan anuncios y publican para que un negocio sea visible online y llegue a su cliente ideal." },
      { nombre: "Excel y herramientas de oficina", slug: "excel-y-herramientas-de-oficina", detalle: "Ofimática y análisis", principal: "excel y ofimática en Bogotá", relacionadas: ["ofimática", "tablas dinámicas", "análisis de datos", "presentaciones"], problemas: ["Tablas dinámicas", "Análisis de datos", "Automatización"], intro: "Cursos de Excel, ofimática y manejo de herramientas de oficina para llevar procesos de datos y reportes al siguiente nivel." },
      { nombre: "Programación y desarrollo", slug: "programacion-y-desarrollo", detalle: "Web, apps, datos, automatización", principal: "programación y desarrollo en Bogotá", relacionadas: ["programación web", "python", "desarrollo de software", "análisis de datos"], problemas: ["Desarrollo web", "Aplicaciones", "Automatización"], intro: "Clases y acompañamiento de programación: desarrollo web, aplicaciones, análisis de datos y automatización de procesos, desde cero o para equipos." },
      { nombre: "Diseño gráfico y edición", slug: "diseno-grafico-y-edicion", detalle: "Logotipos, branding, edición", principal: "diseño gráfico y edición en Bogotá", relacionadas: ["logotipo", "branding", "edición de fotos", "edición de video"], problemas: ["Logotipos", "Branding", "Edición de fotos"], intro: "Diseño gráfico y edición creativa: logotipos, identidad de marca, piezas para redes y edición de imágenes o video para un negocio." },
      { nombre: "Finanzas personales y contabilidad", slug: "finanzas-personales-y-contabilidad", detalle: "Presupuestos, ahorro", principal: "finanzas personales y contabilidad en Bogotá", relacionadas: ["presupuesto", "ahorro", "declaración de renta", "contabilidad personal"], problemas: ["Presupuesto", "Ahorro", "Declaración de renta"], intro: "Cursos de finanzas personales y contabilidad básica para organizar presupuestos, ahorros y decisiones financieras con orden y claridad." },
      { nombre: "Refuerzo escolar y matemáticas", slug: "refuerzo-escolar-y-matematicas", menores: true, detalle: "Matemáticas, tareas", principal: "refuerzo escolar y matemáticas en Bogotá", relacionadas: ["profesor de matemáticas", "tutorías escolares", "nivelación"], problemas: ["Matemáticas", "Tareas", "Nivelación"], intro: "Refuerzo escolar y matemáticas para estudiantes que necesitan apoyo extra: explicación de conceptos, tareas dirigidas y preparación para avanzar de grado." },
      { nombre: "Música e instrumentos", slug: "musica-e-instrumentos", detalle: "Guitarra, piano, canto", principal: "música e instrumentos en Bogotá", relacionadas: ["clases de guitarra", "clases de piano", "canto", "violín"], problemas: ["Guitarra", "Piano", "Canto"], intro: "Clases de música e instrumentos: guitarra, piano, canto, batería y otros, individuales o en grupo, desde el primer acorde." },
      { nombre: "Cocina y repostería", slug: "cocina-y-reposteria", detalle: "Cocina casera, repostería", principal: "cocina y repostería en Bogotá", relacionadas: ["chef a domicilio", "repostería", "almuerzos", "postres"], problemas: ["Almuerzos", "Postres", "Repostería"], intro: "Cocina casera y repostería: clases y preparaciones para aprender a cocinar o preparar platillos especiales." },
      { nombre: "Manualidades y arte", slug: "manualidades-y-arte", detalle: "Manualidades, pintura, cerámica", principal: "manualidades y arte en Bogotá", relacionadas: ["manualidades", "pintura", "arte para niños", "cerámica"], problemas: ["Manualidades", "Pintura", "Arte"], intro: "Manualidades y arte para aprender a crear: pintura, cerámica, tejidos y manualidades, individuales o en grupo." },
      { nombre: "Otro curso o capacitación", slug: "otro-curso-o-capacitacion", abierto: true, detalle: "Escribe el curso que buscas u ofreces", principal: "capacitación en Bogotá", relacionadas: ["fotografía", "crochet", "oratoria", "barbería", "cerámica"], problemas: [], intro: "Cuéntanos el curso o capacitación que buscas u ofreces: desde fotografía hasta repostería, lo resolvemos con el profesional que corresponda." },
    ],
  }),
  padre({
    nombre: "Acarreos y transporte",
    icono: "camion",
    corto: "Trasteos, fletes y mensajería",
    descripcion: "Trasteos, fletes, mensajería y acarreos de carga",
    oficios: [
      { nombre: "Trasteos y mudanzas", slug: "trasteos", popular: true, detalle: "Mudanzas de barrio, objetos pesados", principal: "trasteos en Bogotá", relacionadas: ["trasteos baratos", "mudanzas", "acarreos", "camión para trasteo", "furgón"], problemas: ["Trasteo de apartamento", "Mudanza de barrio", "Objetos pesados"], problemasDetallados: [{ titulo: "Trasteos y mudanzas en Bogotá", descripcion: "Trasteo de apartamento o casa con camión, furgón y ayudantes. Haz un inventario de muebles y cajas para recibir una cotización realista." }, { titulo: "Transporte con ayudantes de carga", descripcion: "Cuando necesitas ayuda para subir o bajar objetos pesados, el equipo incluye ayudantes de carga. Indica pisos, ascensor y si hay que desarmar muebles." }], intro: "Trasteos y mudanzas de barrio con camión, furgón y ayudantes. Haz un inventario simple y compártelo para que la cotización sea realista." },
      { nombre: "Fletes y acarreos pequeños", slug: "fletes", principal: "fletes en Bogotá", relacionadas: ["fletes baratos", "acarreos pequeños", "carry", "camioneta", "moto carga", "llevar un mueble", "transporte de electrodomésticos"], problemas: ["Llevar un mueble", "Electrodomésticos", "Carga pequeña"], problemasDetallados: [{ titulo: "Acareos pequeños y electrodomésticos", descripcion: "Traslado de un mueble, electrodoméstico o paquete grande en carry, camioneta o moto de carga. Da las direcciones y el tamaño del objeto al cotizar." }], intro: "Fletes y acarreos pequeños de carga: muebles, electrodomésticos y paquetes grandes, en carry, camioneta o moto de carga. Solo transportan carga." },
      { nombre: "Mensajería", slug: "mensajeria", detalle: "Solo documentos, encomiendas y paquetes", principal: "mensajería y domicilios en Bogotá", relacionadas: ["mensajero", "mensajería", "domicilios", "envíos", "documentos", "encomiendas", "paquetes", "diligencias", "moto mensajero"], problemas: ["Documentos", "Encomiendas", "Paquetes", "Diligencias", "Envíos"], problemasDetallados: [{ titulo: "Envío de documentos y sobres", descripcion: "Recogida y entrega de documentos, cartas y sobres en Bogotá. Di el origen, el destino y el horario, y aclara si necesitas constancia de entrega." }, { titulo: "Encomiendas y paquetes", descripcion: "Transporte de encomiendas y paquetes pequeños o medianos en moto o a pie. Indica el tamaño, el peso y si algo es frágil." }, { titulo: "Diligencias y domicilios", descripcion: "Diligencias puntuales, como radicar un documento o recoger una encomienda. Acuerda el alcance y el valor antes de que salga el mensajero." }], intro: "Mensajeros para llevar documentos, encomiendas y paquetes, hacer diligencias y domicilios, en moto o a pie. Solo transportan carga: nunca personas." },
      { nombre: "Retiro de escombros y trastos viejos", slug: "retiro-de-escombros", rut: true, principal: "retiro de escombros en Bogotá", relacionadas: ["botar colchón", "sacar muebles viejos", "trastos", "volqueta", "recolección de voluminosos"], problemas: ["Botar un colchón", "Sacar muebles viejos", "Escombros de obra"], intro: "Retiro de escombros, colchones y muebles viejos con disposición adecuada. Aparecen con RUT verificado." },
      { nombre: "Embalaje y guardamuebles", slug: "embalaje-y-guardamuebles", principal: "embalaje y guardamuebles en Bogotá", relacionadas: ["empacar", "cajas de trasteo", "bodega", "almacenamiento temporal"], problemas: ["Empacar para un trasteo", "Cajas", "Bodega temporal"], intro: "Embalaje de menaje y almacenamiento temporal en bodegas para tu mudanza." },
    ],
  }),
  padre({
    nombre: "Servicios varios",
    icono: "herramienta",
    corto: "Costura, mascotas, belleza",
    descripcion: "Tecnología, belleza, mascotas, costura y más",
    oficios: [
      { nombre: "Tecnología", slug: "tecnico-de-computadores", detalle: "Computadores, wifi, celulares", principal: "técnico de computadores en Bogotá", relacionadas: ["arreglo de computadores", "formatear", "wifi", "celulares"], problemas: ["Formatear", "Wifi lento", "Computador lento", "Celular dañado"], intro: "Técnicos para arreglar computadores, redes wifi y celulares en tu casa u oficina." },
      { nombre: "Belleza a domicilio", slug: "belleza-a-domicilio", principal: "manicurista a domicilio en Bogotá", relacionadas: ["uñas", "peluquero a domicilio", "barbero a domicilio", "maquillaje"], problemas: ["Manicure y pedicure", "Peluquería", "Barbero", "Maquillaje"], intro: "Manicure, peluquería, barbería y maquillaje a domicilio, sin salir de casa." },
      { nombre: "Costura", slug: "costurera", principal: "arreglos de ropa en Bogotá", relacionadas: ["costurera", "modista", "sastre", "ruedos", "cremalleras"], problemas: ["Ruedos", "Cremalleras", "Ajustes de talla"], intro: "Arreglos de ropa: ruedos, cremalleras y ajustes de talla con costureras y modistas." },
      { nombre: "Fotografía", slug: "fotografo", principal: "fotógrafo a domicilio en Bogotá", relacionadas: ["sesión de fotos", "retratos", "fotografía de eventos"], problemas: ["Sesión de fotos", "Retratos", "Eventos"], intro: "Fotógrafos para sesiones, retratos y eventos. Revisa los portafolios antes de escribirles." },
      { nombre: "Planchado", slug: "planchado", principal: "planchado de ropa a domicilio en Bogotá", relacionadas: ["planchadora", "planchar ropa", "ropa por docenas", "planchado de camisas", "servicio de planchado"], problemas: ["Ropa por docenas", "Camisas", "Ropa de cama"], intro: "Planchado de ropa por docenas, con recogida y entrega según el proveedor." },
      { nombre: "Reparación de calzado", slug: "zapatero", principal: "reparación de calzado en Bogotá", relacionadas: ["zapatero", "suelas", "tacones", "marroquinería"], problemas: ["Suelas", "Tacones", "Marroquinería"], intro: "Zapateros para cambio de suelas, tacones y arreglos de marroquinería." },
      { nombre: "Lavado de carros a domicilio", slug: "lavado-de-carros", principal: "lavado de carros a domicilio en Bogotá", relacionadas: ["lavado de motos", "brillado", "polichado"], problemas: ["Lavado de carro", "Lavado de moto", "Polichado"], intro: "Lavado y brillado de carros y motos en tu parqueadero o en la puerta de tu casa." },
      { nombre: "Cocina a domicilio", slug: "cocina-a-domicilio", principal: "cocinera a domicilio en Bogotá", relacionadas: ["chef a domicilio", "almuerzos", "comida para eventos", "repostería"], problemas: ["Almuerzos", "Comida para eventos", "Repostería"], intro: "Cocineras y chefs que preparan almuerzos, comida para eventos y repostería." },
      { nombre: "Eventos", slug: "eventos", detalle: "Meseros, decoración", principal: "meseros y decoración para eventos en Bogotá", relacionadas: ["globos", "mesa de dulces", "montaje de eventos", "fiestas"], problemas: ["Meseros", "Decoración con globos", "Mesa de dulces"], intro: "Meseros, decoración y montaje para fiestas y eventos en casa." },
      { nombre: "Entrenador personal", slug: "entrenador-personal", detalle: "Yoga, pilates, rutinas", principal: "entrenador personal a domicilio en Bogotá", relacionadas: ["gimnasio en casa", "yoga a domicilio", "yoga", "pilates", "rutinas de ejercicio", "acondicionamiento físico"], problemas: ["Yoga", "Pilates", "Rutinas de ejercicio", "Acondicionamiento físico"], intro: "Entrenadores para yoga, pilates, rutinas y acondicionamiento físico en tu casa. Son clases de ejercicio, no atención de salud." },
      { nombre: "Recreacionistas", slug: "recreacionistas", menores: true, principal: "recreacionistas para fiestas infantiles en Bogotá", relacionadas: ["show infantil", "payasos", "magos", "juegos"], problemas: ["Show infantil", "Payasos", "Juegos y dinámicas"], intro: "Recreacionistas para fiestas infantiles: shows, juegos y dinámicas. Quienes trabajan con menores tienen verificación de antecedentes." },
      { nombre: "Letreros y publicidad", slug: "letreros-y-publicidad", principal: "letreros y avisos en Bogotá", relacionadas: ["letrero", "aviso", "luminoso", "valla", "pendón", "stand", "publicidad gran formato"], problemas: ["Letrero para local", "Aviso luminoso", "Pendones", "Stands"], intro: "Letreros, avisos luminosos, vallas, pendones, stands y publicidad de gran formato. Pide la cotización con medidas y material, y acuerda quién tramita los permisos del aviso." },
      { nombre: "Trámites de pasaporte y visa", slug: "tramites-de-pasaporte-y-visa", principal: "trámite de pasaporte y visa en Bogotá", relacionadas: ["pasaporte", "visa", "cita consular", "formularios", "trámite de pasaporte"], problemas: ["Pasaporte", "Visa", "Cita consular", "Formularios"], intro: "Ayuda para tramitar el pasaporte y la visa: formularios, citas consulares y documentos. Los trámites ante las entidades los hace el solicitante; confirma siempre los requisitos en la página oficial." },
      {
        nombre: "Fisioterapia",
        slug: "fisioterapia",
        rut: true,
        matricula: true,
        salud: true,
        detalle: "Terapia física, rehabilitación, masajes a domicilio",
        principal: "fisioterapeuta en Bogotá",
        relacionadas: [
          "fisioterapia", "fisioterapeuta", "fisioterapia a domicilio", "masajes a domicilio",
          "terapia física", "rehabilitación", "terapia manual", "masaje relajante",
          "masaje descontracturante", "masaje deportivo", "dolor de espalda", "masaje terapéutico",
        ],
        problemas: [
          "Fisioterapia a domicilio",
          "Masajes a domicilio",
          "Terapia manual",
          "Masaje relajante",
          "Masaje descontracturante / deportivo",
        ],
        problemasDetallados: [
          { titulo: "Fisioterapia a domicilio", descripcion: "Sesión de fisioterapia en tu casa u oficina para evaluar dolor o movilidad y acordar un plan con el fisioterapeuta. Cuenta si es una lesión, dolor crónico o rehabilitación." },
          { titulo: "Masajes a domicilio", descripcion: "Masajes a domicilio en Bogotá: relajante, descontracturante o deportivo, en tu casa u oficina. Acuerda duración y zonas a tratar. Son servicios de bienestar, no diagnóstico médico." },
          { titulo: "Terapia manual", descripcion: "Terapia manual para trabajar tensión, contracturas y movilidad con técnicas manuales. Revisa qué técnicas usa el profesional y confirma contraindicaciones con tu médico." },
          { titulo: "Masaje relajante", descripcion: "Masaje relajante para reducir tensión y mejorar la sensación de bienestar, a domicilio. Indica el tiempo que quieres y si prefieres presión suave o profunda." },
          { titulo: "Masaje descontracturante / deportivo", descripcion: "Masaje descontracturante o deportivo para contracturas, dolor muscular o recuperación. Cuenta si hubo lesión o entrenamiento reciente y acuerda la zona a trabajar." },
        ],
        intro: "Fisioterapeutas para fisioterapia a domicilio, masajes, terapia manual y rehabilitación. LasTresB solo conecta a clientes y proveedores: no presta ni supervisa este servicio ni responde por su resultado, que se acuerda directamente con el cliente. Aparecen con RUT verificado.",
      },
    ],
  }),
  padre({
    nombre: "Mascotas y veterinaria",
    icono: "huella",
    corto: "Veterinarios, paseos, peluquería",
    descripcion: "Veterinarios, paseadores, peluquería canina y guardería",
    oficios: [
      { nombre: "Veterinarios", slug: "veterinario", popular: true, urgencias: true, matricula: true, rut: true, salud: true, detalle: "Consulta, vacunas, urgencias 24 horas", principal: "veterinario en Bogotá", relacionadas: ["veterinaria", "veterinaria a domicilio", "vacunación", "dermatología veterinaria", "veterinario a domicilio", "veterinario 24 horas", "urgencias veterinarias", "clínica veterinaria", "vacunas para perros", "vacunas para gatos", "desparasitación", "esterilización", "consulta veterinaria", "médico veterinario"], problemas: ["Vacunas", "Consulta a domicilio", "Urgencia veterinaria", "Desparasitación", "Esterilización"], intro: "Médicos veterinarios para consulta, vacunas y urgencias de perros, gatos y otras mascotas. Algunos declaran atender urgencias o las 24 horas: míralo en sus etiquetas y confirma la disponibilidad por WhatsApp. Pedimos la tarjeta profesional o matrícula antes de aprobar el perfil. LasTresB no presta el servicio ni garantiza tiempos de llegada." },
      { nombre: "Paseo de perros", slug: "paseador-de-perros", popular: true, principal: "paseador de perros en Bogotá", relacionadas: ["paseo de perros", "paseador", "caminata para perros"], problemas: ["Paseo diario", "Paseo ocasional", "Perros grandes"], intro: "Paseadores de perros para el día a día o para cuando no estás. Antes de empezar, conoce a la persona y acuerda horarios, rutas y qué hacer ante cualquier imprevisto." },
      { nombre: "Peluquería canina", slug: "peluqueria-canina", principal: "peluquería canina en Bogotá", relacionadas: ["baño de perros", "corte de pelo para perros", "estética canina", "peluquería de mascotas a domicilio", "grooming"], problemas: ["Baño y corte", "Estética canina", "A domicilio"], intro: "Baño, corte y estética para perros y gatos, en el local o en tu casa. Cuéntale al peluquero la raza, el tamaño y si tu mascota es nerviosa." },
      { nombre: "Adiestramiento canino", slug: "adiestrador-canino", principal: "adiestrador de perros en Bogotá", relacionadas: ["entrenador de perros", "educación canina", "cachorros", "obediencia", "corrección de conducta"], problemas: ["Cachorros", "Obediencia", "Conducta"], intro: "Adiestradores para enseñar obediencia a cachorros y perros adultos. Pregunta por el método que usan y pide ver su trabajo con otros perros." },
      { nombre: "Guardería y hotel para mascotas", slug: "guarderia-de-mascotas", principal: "guardería de perros en Bogotá", relacionadas: ["hotel para perros", "hospedaje de mascotas", "pensión para mascotas", "cuidado de mascotas en vacaciones"], problemas: ["Vacaciones", "Fines de semana", "Guardería por días"], intro: "Guardería y hospedaje para tu mascota cuando viajas o trabajas todo el día. Visita el lugar, pregunta por las vacunas que exigen y cómo te avisan cómo va tu mascota." },
    ],
  }),
  padre({
    nombre: "Servicios profesionales",
    icono: "maletin",
    corto: "Contadores, arquitectos, diseño",
    descripcion: "Contadores, arquitectos, diseño gráfico y traducciones",
    oficios: [
      { nombre: "Contadores y administradores de empresas", slug: "contador", detalle: "Contabilidad, impuestos, trámites", matricula: true, principal: "contador en Bogotá", relacionadas: ["contador público", "contabilidad", "declaración de renta", "RUT", "facturación electrónica", "impuestos", "administrador de empresas", "asesoría contable", "balances", "contador para independientes"], problemas: ["Declaración de renta", "Contabilidad de mi negocio", "RUT y facturación electrónica", "Asesoría para independientes"], intro: "Contadores y administradores de empresas para trabajos puntuales: declaración de renta, contabilidad de tu negocio, RUT y facturación electrónica. Es un oficio de recomendación de voz a voz: revisa las reseñas, pide la cotización por escrito y acuerda el alcance del trabajo antes de empezar. Pedimos la tarjeta profesional o matrícula del oficio antes de aprobar el perfil." },
      { nombre: "Arquitectos y diseño de interiores", slug: "arquitecto", matricula: true, detalle: "Planos, diseño, licencias", principal: "arquitecto en Bogotá", relacionadas: ["diseño de interiores", "planos", "remodelación de apartamento", "licencia de construcción", "decoración", "renders"], problemas: ["Planos", "Diseño de interiores", "Remodelación", "Licencias de construcción"], intro: "Arquitectos y diseñadores de interiores para planos, remodelaciones y decoración. Pedimos la matrícula profesional antes de aprobar el perfil. Pide una propuesta por escrito con el alcance, los entregables y los tiempos." },
      { nombre: "Diseño gráfico y marketing", slug: "diseno-grafico", principal: "diseñador gráfico en Bogotá", relacionadas: ["logos", "diseño de logo", "redes sociales", "community manager", "flyers", "páginas web", "marketing digital", "branding"], problemas: ["Logo", "Redes sociales", "Página web", "Piezas para tu negocio"], intro: "Diseñadores y creadores de contenido para tu logo, tus redes sociales, tu página web y las piezas de tu negocio. Revisa sus portafolios y acuerda por escrito qué entrega y cuántos ajustes incluye." },
      { nombre: "Traducciones", slug: "traductor", principal: "traductor en Bogotá", relacionadas: ["traducción de documentos", "traductor de inglés", "traducción oficial", "intérprete", "subtítulos"], problemas: ["Documentos", "Inglés", "Traducción oficial", "Subtítulos"], intro: "Traductores de documentos, textos y subtítulos. Si necesitas una traducción oficial para un trámite, confirma con el traductor y con la entidad que la pide qué requisitos debe cumplir." },
    ],
  }),
  padre({
    nombre: "Mecánica y talleres",
    icono: "carro",
    corto: "Mecánico, motos, latonería",
    descripcion: "Mecánicos de carros y motos, latonería y pintura, llantas y auxilio vial",
    oficios: [
      { nombre: "Mecánica de carros", slug: "mecanico-automotriz", popular: true, detalle: "Frenos, aceite, suspensión, diagnóstico", principal: "mecánico de carros en Bogotá", relacionadas: ["mecánico de confianza", "taller mecánico", "taller de carros", "mecánico a domicilio", "mecánico automotriz", "cambio de aceite", "frenos", "suspensión", "scanner", "diagnóstico del carro", "revisión antes de viajar", "sincronización", "mantenimiento del carro", "se me dañó el carro"], problemas: ["Cambio de aceite", "Frenos", "Suspensión", "Luz de motor encendida", "Revisión antes de viajar"], intro: "Mecánicos y talleres de carros para mantenimiento, frenos, suspensión y diagnóstico con scanner, en tu casa o en el taller. Pide un diagnóstico por escrito, que te cotice los repuestos por separado y que te devuelva las piezas cambiadas. Lee las reseñas: en mecánica pesa mucho la recomendación de otros clientes." },
      { nombre: "Mecánica de motos", slug: "mecanico-de-motos", popular: true, detalle: "Mantenimiento, frenos, kit de arrastre", principal: "mecánico de motos en Bogotá", relacionadas: ["taller de motos", "mecánico de moto a domicilio", "mantenimiento de moto", "cambio de aceite de moto", "kit de arrastre", "frenos de moto", "sincronización de moto", "revisión tecnomecánica de moto"], problemas: ["Mantenimiento general", "Kit de arrastre", "Frenos", "Moto que no enciende"], intro: "Mecánicos y talleres de motos para el mantenimiento, el kit de arrastre, los frenos y las fallas de arranque. Cuéntale la marca, el modelo y el síntoma para que te dé un estimado antes de abrir la moto." },
      { nombre: "Latonería y pintura", slug: "latoneria-y-pintura", principal: "latonería y pintura de carros en Bogotá", relacionadas: ["latonero", "pintura de carros", "reparar un golpe", "abolladuras", "rayones", "polichado", "pintura automotriz", "taller de latonería"], problemas: ["Golpes y abolladuras", "Rayones", "Pintura de una pieza", "Pintura completa"], intro: "Latonería y pintura para golpes, abolladuras y rayones. Pide la cotización con fotos, acuerda cuántos días tomará y revisa el trabajo con buena luz antes de pagar el saldo." },
      { nombre: "Llantas y alineación", slug: "llantas-y-alineacion", principal: "alineación y balanceo en Bogotá", relacionadas: ["montallantas", "cambio de llantas", "balanceo", "alineación de carro", "parchar llanta", "llanta pinchada", "rines"], problemas: ["Alineación y balanceo", "Llanta pinchada", "Cambio de llantas", "Rines"], intro: "Montallantas para alineación, balanceo, cambio y parches de llantas de carros y motos. Pregunta si el precio incluye válvulas y balanceo." },
      { nombre: "Electricidad y diagnóstico automotriz", slug: "electricista-automotriz", principal: "electricista automotriz en Bogotá", relacionadas: ["electricidad del carro", "scanner automotriz", "batería del carro", "alternador", "motor de arranque", "luces del carro", "alarma de carro", "instalación de radio"], problemas: ["Batería", "Alternador", "Luces", "Alarma y radio"], intro: "Electricistas automotrices para baterías, alternadores, luces, alarmas y diagnóstico con scanner. Pide que te muestren la falla y el repuesto que cambiaron." },
      { nombre: "Auxilio vial", slug: "auxilio-vial", urgencias: true, detalle: "Pasar corriente, cambio de llanta", principal: "auxilio vial en Bogotá", relacionadas: ["pasar corriente", "se quedó sin batería", "cambio de llanta en la vía", "carro varado", "moto varada", "mecánico de emergencia"], problemas: ["Pasar corriente", "Cambio de llanta", "Carro que no enciende", "Moto varada"], intro: "Auxilio vial para pasar corriente, cambiar una llanta o diagnosticar por qué no enciende tu vehículo. Algunos declaran atender urgencias: míralo en sus etiquetas y confirma la disponibilidad y el tiempo de llegada por WhatsApp. LasTresB no presta el servicio ni garantiza tiempos de llegada." },
      { nombre: "Bicicletas", slug: "mecanico-de-bicicletas", principal: "mecánico de bicicletas en Bogotá", relacionadas: ["taller de bicicletas", "arreglo de bicicleta", "ajuste de frenos de bicicleta", "cambios de bicicleta", "mantenimiento de bicicleta", "parchar llanta de bicicleta"], problemas: ["Ajuste de frenos y cambios", "Mantenimiento general", "Llanta pinchada"], intro: "Mecánicos de bicicletas para ajustes, frenos, cambios y mantenimiento general, en el taller o a domicilio." },
    ],
  }),
];

export const categoriaPorSlug = (slug: string) => CATEGORIAS.find((c) => c.slug === slug);

/** Oficio (subcategoría) con su categoría padre, por slug de oficio. */
export function subcategoriaPorSlug(slug: string) {
  for (const padre of CATEGORIAS) {
    const sub = padre.subcategorias.find((s) => s.slug === slug);
    if (sub) return { sub, padre };
  }
  return undefined;
}

/**
 * Servicios que aplican a un oficio, para el menú al crear los servicios de un proveedor (CU-35): los problemas típicos del oficio
 * (los mismos chips de su página /servicios/[oficio]). Siempre queda «Otro servicio» para escribirlo.
 */
export function serviciosSugeridos(slugOficio: string): string[] {
  return subcategoriaPorSlug(slugOficio)?.sub.seo.problemas ?? [];
}

export const TODAS_LAS_SUBCATEGORIAS = CATEGORIAS.flatMap((padre) => padre.subcategorias.map((sub) => ({ sub, padre })));

/** Oficios de los que más se busca: «Lo más buscado» en /categorias. */
export const OFICIOS_POPULARES = TODAS_LAS_SUBCATEGORIAS.filter(({ sub }) => sub.popular);

/** Slugs anteriores que hoy se redirigen (301) al oficio vigente. */
export const OFICIOS_RENOMBRADOS: Record<string, string> = {
  plomeria: "plomero",
  electricidad: "electricista",
  gas: "tecnico-de-gas",
  electrodomesticos: "tecnico-de-neveras",
  "instalaciones-y-montajes": "todero",
  "pintura-y-acabados": "pintor",
  "construccion-y-remodelacion": "maestro-de-obra",
  "techos-e-impermeabilizacion": "impermeabilizacion",
  "vidrios-y-venteneria": "vidriero",
  "vidrios-y-ventaneria": "vidriero",
  "soldadura-y-ornamentacion": "ornamentador",
  carpinteria: "carpintero",
  cerrajeria: "cerrajero",
  seguridad: "instalador-de-camaras",
  "aseo-y-limpieza": "aseo",
  fumigacion: "fumigador",
  jardineria: "jardinero",
  "refuerzo-escolar": "profesor-particular",
  "matematicas-y-ciencias": "clases-de-matematicas",
  idiomas: "profesor-de-ingles",
  musica: "clases-de-musica",
  "trasteos-y-mudanzas": "trasteos",
  tecnologia: "tecnico-de-computadores",
  costura: "costurera",
  mascotas: "paseador-de-perros",
};

/** Oficios eliminados por la regla de negocio: sus URLs se redirigen a /categorias. */
export const OFICIOS_ELIMINADOS = ["cuidado-de-personas"];

/**
 * Regla de negocio: transporte de personas y servicios de salud o cuidado de personas no se ofrecen.
 * Sirve para filtrar solicitudes de usuarios y para vigilar que nunca existan en los datos.
 */
const PROHIBIDOS = /(conductor|chofer|chófer|taxi|mototaxi|pasajer|ni[ñn]er[oa]|cuidador|cuidado de personas|enfermer|adultos? mayor|terap(ia|eut)|masaje terap|fisioterap|dislexia)/i;
/** Frases de las excepciones (Fisioterapia): no cuentan como servicio no permitido. Veterinaria nunca estuvo en la lista. */
const EXCEPCIONES = /(fisioterap\w*|terapia f[ií]sica|terapia manual|masaje terap[eé]utico|masaje relajante|masaje descontracturante|masaje deportivo|masajes? a domicilio|rehabilitaci[oó]n)/gi;
export const contieneServicioProhibido = (texto: string) => PROHIBIDOS.test(texto.replace(EXCEPCIONES, " "));

/** Oficios exceptuados con aviso reforzado (veterinaria y fisioterapia). */
export const OFICIOS_CON_AVISO_SALUD: string[] = TODAS_LAS_SUBCATEGORIAS.filter(({ sub }) => sub.avisoSalud).map(({ sub }) => sub.slug);
export const esOficioConAvisoSalud = (slug: string) => OFICIOS_CON_AVISO_SALUD.includes(slug);

/** Oficios «pendientes de revisión» en el backoffice (B5): visibles, sin bloqueo. */
export const OFICIOS_PENDIENTES_REVISION: string[] = TODAS_LAS_SUBCATEGORIAS.filter(({ sub }) => sub.pendienteRevision).map(({ sub }) => sub.slug);

/** Aviso reforzado que se acepta con casilla en el alta (CU-30) y se muestra en el perfil de estos oficios. */
export const AVISO_SERVICIOS_SALUD = "LasTresB solo conecta a clientes y proveedores. No presta ni supervisa este servicio ni responde por su resultado, que se acuerda directamente con el cliente.";
