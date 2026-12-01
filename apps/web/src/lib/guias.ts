/**
 * Guías (P2, SEO): artículos para quien contrata servicios en Bogotá.
 * Contenido editorial propio; sin cifras ni precios inventados. Lo leen /guias y /guias/[slug].
 */
export type Guia = {
  slug: string;
  titulo: string;
  resumen: string;
  /** Fecha ISO de publicación (también para JSON-LD). */
  fecha: string;
  minutos: number;
  /** Categoría padre relacionada (slug), para enlazar a /categorias/[slug]. */
  categoria?: string;
  /** Enlaces internos contextuales a landings limpias de servicios (SEO). */
  serviciosRelacionados?: { slug: string; localidad?: string }[];
  secciones: { titulo: string; parrafos?: string[]; lista?: string[]; tabla?: { encabezados: string[]; filas: string[][] } }[];
};

export const GUIAS: Guia[] = [
  {
    slug: "como-saber-si-un-proveedor-es-confiable",
    titulo: "Cómo saber si un proveedor es confiable (y señales de alerta)",
    resumen: "Seis cosas que puedes revisar antes de contratar a alguien que no conoces, y las señales que piden frenar.",
    fecha: "2026-10-28",
    minutos: 4,
    secciones: [
      {
        titulo: "Qué revisar antes de escribirle",
        lista: [
          "Reseñas de clientes reales: lee las más recientes y fíjate si cuentan qué trabajo se hizo, no solo «excelente».",
          "Fotos de trabajos anteriores que se vean propias, no de catálogo.",
          "Insignias de verificación: indican qué datos revisó el directorio, no que el trabajo esté garantizado.",
          "Que atienda tu localidad. Alguien que ofrece «toda Bogotá» sin dar detalles merece una pregunta más.",
        ],
      },
      {
        titulo: "Preguntas que conviene hacer",
        lista: [
          "¿Qué incluye exactamente el precio: mano de obra, materiales, desplazamiento?",
          "¿Cuánto tardaría y desde qué fecha puede empezar?",
          "¿Da garantía del trabajo y por cuánto tiempo?",
          "¿Puede mostrarme un trabajo parecido al mío?",
        ],
      },
      {
        titulo: "Señales de alerta",
        lista: [
          "Pide el pago completo por adelantado, sobre todo si no tiene materiales ni visita previa.",
          "Presiona para decidir «hoy» con un descuento que desaparece.",
          "No quiere dar su nombre completo ni mostrar trabajos anteriores.",
          "Cotiza sin ver el problema, en un trabajo que claramente necesita revisión.",
        ],
      },
      {
        titulo: "Recuerda",
        parrafos: [
          "LasTresB es un directorio de contacto: el servicio, el precio y la garantía se acuerdan directamente con el proveedor. Por eso conviene dejar por escrito lo pactado en el chat de WhatsApp.",
        ],
      },
    ],
  },
  {
    slug: "que-pedir-por-escrito-antes-de-contratar-un-servicio",
    titulo: "Qué dejar por escrito antes de contratar un servicio en casa",
    resumen: "Un mensaje de WhatsApp bien redactado te ahorra malentendidos. Esto es lo mínimo que debe quedar acordado.",
    fecha: "2026-10-28",
    minutos: 3,
    secciones: [
      {
        titulo: "Los cinco puntos mínimos",
        lista: [
          "Qué trabajo se hará, descrito con tus palabras.",
          "Precio total y qué incluye (materiales, transporte, mano de obra).",
          "Fecha y hora de llegada, y cuánto tiempo se estima.",
          "Garantía: qué cubre y por cuánto tiempo.",
          "Forma de pago y cuándo se paga (por ejemplo, un anticipo para materiales y el resto al terminar).",
        ],
      },
      {
        titulo: "Cómo hacerlo sin que parezca desconfianza",
        parrafos: [
          "Basta con cerrar la conversación con un resumen: «Entonces quedamos el jueves a las 9, cambio de llave del lavaplatos, $X con materiales incluidos. ¿Confirmas?». Cualquier proveedor serio lo agradece.",
        ],
      },
      {
        titulo: "Si algo cambia en el camino",
        parrafos: [
          "Si aparece un daño adicional, pide que te lo muestre y que te diga el costo extra antes de continuar. Vuelve a confirmarlo por escrito.",
        ],
      },
    ],
  },
  {
    slug: "mantenimiento-basico-del-hogar-cada-cuanto-revisar",
    titulo: "Mantenimiento básico del hogar: qué revisar y cada cuánto",
    resumen: "Una lista sencilla para anticiparte a las fallas más comunes en apartamentos y casas de Bogotá.",
    fecha: "2026-10-28",
    minutos: 4,
    categoria: "hogar",
        serviciosRelacionados: [{slug:"plomero"},{slug:"electricista"},{slug:"pintor"}],
secciones: [
      {
        titulo: "Cada mes",
        lista: [
          "Revisa llaves, sifones y desagües: goteos pequeños suelen ser el aviso de algo mayor.",
          "Mira esquinas de techos y paredes en busca de manchas de humedad.",
          "Prueba el funcionamiento de los interruptores del tablero.",
        ],
      },
      {
        titulo: "Cada seis meses",
        lista: [
          "Limpia canales y bajantes antes de las temporadas de lluvia.",
          "Revisa el estado de sellos y silicona en baños y cocina.",
          "Pide una revisión de cerraduras y bisagras si alguna se siente floja.",
        ],
      },
      {
        titulo: "Cada año",
        lista: [
          "Lavado de tanques de agua, si tu edificio o casa los tiene.",
          "Revisión de las instalaciones de gas por un técnico competente.",
          "Mantenimiento de neveras, lavadoras y aire acondicionado según indique el fabricante.",
        ],
      },
      {
        titulo: "Cuándo no improvisar",
        parrafos: [
          "Gas y electricidad son trabajos de mayor riesgo. Si huele a gas, ventila y llama a un profesional; no uses interruptores ni llamas. En LasTresB estos servicios exigen RUT verificado desde el alta.",
        ],
      },
    ],
  },
  {
    slug: "seguridad-al-contratar-clases-con-menores",
    titulo: "Seguridad al contratar clases y actividades con menores",
    resumen: "Qué verificar si la persona va a estar a solas con niños o adolescentes en tu casa.",
    fecha: "2026-10-28",
    minutos: 3,
    categoria: "clases-y-refuerzo",
        serviciosRelacionados: [{slug:"refuerzo-escolar-y-matematicas"},{slug:"clases-de-musica"},{slug:"clases-de-natacion-y-patinaje"}],
secciones: [
      {
        titulo: "Verificación de antecedentes",
        parrafos: [
          "Cuando un proveedor trabaja con menores, es razonable pedir una verificación de antecedentes vigente. En LasTresB la insignia «Apto para menores» indica que se revisó ese requisito (Ley 1918) y tiene vigencia limitada, por eso conviene mirar que siga activa.",
        ],
      },
      {
        titulo: "Buenas prácticas en casa",
        lista: [
          "Haz la primera clase con un adulto presente.",
          "Prefiere un espacio común de la casa, con la puerta abierta.",
          "Habla con el menor después de las primeras sesiones y pregúntale cómo se sintió.",
          "Si es online, conoce la plataforma y deja la sesión en un lugar visible.",
        ],
      },
      {
        titulo: "Si algo no se siente bien",
        parrafos: [
          "Suspende las clases y reporta lo ocurrido por el canal de reclamos de LasTresB. Ante una situación de riesgo para un menor, acude también a las autoridades.",
        ],
      },
    ],
  },
  {
    slug: "como-preparar-un-trasteo-en-bogota",
    titulo: "Cómo preparar un trasteo o mudanza de barrio en Bogotá",
    resumen: "Pasos para coordinar el acarreo, evitar sorpresas con el precio y proteger tus cosas.",
    fecha: "2026-10-28",
    minutos: 4,
    categoria: "acarreos-y-transporte",
        serviciosRelacionados: [{slug:"trasteos"}],
secciones: [
      {
        titulo: "Antes de cotizar",
        lista: [
          "Haz un inventario simple: muebles grandes, electrodomésticos y número aproximado de cajas.",
          "Anota si hay escaleras, ascensor o calles de difícil acceso en origen y destino.",
          "Comparte fotos al escribir al proveedor para que la cotización sea realista.",
        ],
      },
      {
        titulo: "Qué acordar",
        lista: [
          "Precio total y qué pasa si el trabajo dura más de lo previsto.",
          "Cuántas personas irán a cargar y qué tipo de vehículo llevan.",
          "Si empacan ellos o lo haces tú, y si incluyen materiales de embalaje.",
          "Quién responde si algo se daña y cómo se reporta.",
        ],
      },
      {
        titulo: "El día del trasteo",
        lista: [
          "Ten a la mano los objetos de valor y documentos; llévalos contigo.",
          "Revisa las cajas frágiles y rotúlalas.",
          "Confirma el estado de los muebles al subir y al bajar, de preferencia con fotos.",
        ],
      },
    ],
  },
  {
    slug: "como-elegir-un-mecanico-de-confianza",
    titulo: "Cómo elegir un mecánico o taller de confianza en Bogotá",
    resumen: "Qué preguntar, qué pedir por escrito y qué señales de alerta revisar antes de dejar tu carro o tu moto en un taller.",
    fecha: "2026-11-04",
    minutos: 4,
    categoria: "mecanica-y-talleres",
        serviciosRelacionados: [{slug:"mecanico-automotriz"},{slug:"electricista-automotriz"}],
secciones: [
      {
        titulo: "Antes de dejar el vehículo",
        lista: [
          "Describe el síntoma con detalle: cuándo falla, qué ruido hace, si se enciende alguna luz del tablero.",
          "Pide un diagnóstico antes de la reparación y que te diga qué es urgente y qué puede esperar.",
          "Lee las reseñas: en mecánica pesa mucho que otros clientes cuenten qué se hizo y si el precio final coincidió con el estimado.",
        ],
      },
      {
        titulo: "Qué acordar por escrito",
        lista: [
          "Valor de la mano de obra y de los repuestos por separado.",
          "Que te llamen y esperen tu aprobación si aparece un daño adicional.",
          "Fecha de entrega y garantía del trabajo y de los repuestos.",
          "Que te devuelvan las piezas cambiadas si las quieres ver.",
        ],
      },
      {
        titulo: "Señales de alerta",
        lista: [
          "No quiere dar ningún estimado antes de empezar.",
          "Pide el pago completo por adelantado, más allá de los repuestos.",
          "Cambia piezas que no te explicó o no puede mostrarte el daño.",
          "Se niega a dar garantía por escrito, aunque sea en un mensaje de WhatsApp.",
        ],
      },
    ],
  },
  {
    slug: "que-hacer-si-el-servicio-quedo-mal",
    titulo: "¿Qué hacer si el servicio quedó mal?",
    resumen: "Pasos para reclamar con calma, dejar evidencia y buscar una solución con el proveedor.",
    fecha: "2026-10-28",
    minutos: 3,
    secciones: [
      {
        titulo: "1. Documenta",
        parrafos: [
          "Toma fotos o video del problema y guarda la conversación de WhatsApp con lo que se acordó: precio, fecha y garantía.",
        ],
      },
      {
        titulo: "2. Escríbele al proveedor",
        parrafos: [
          "Cuéntale qué ocurrió, qué esperabas y qué solución propones: repetir el trabajo, corregirlo o ajustar el pago. La mayoría de problemas se arreglan en esta etapa si el mensaje es claro y respetuoso.",
        ],
      },
      {
        titulo: "3. Deja tu reseña con hechos",
        parrafos: [
          "Una reseña útil cuenta qué se contrató y qué pasó, sin insultos. Así ayuda a otros vecinos y le da al proveedor la oportunidad de responder.",
        ],
      },
      {
        titulo: "4. Presenta un reclamo en LasTresB",
        parrafos: [
          "Si el proveedor no responde o hay una conducta grave, puedes presentar un reclamo desde la página de reclamos. LasTresB es un directorio de contacto y no garantiza el servicio, pero sí revisa los reportes sobre los perfiles publicados.",
        ],
      },
    ],
  },
  {
    slug: "humedad-en-paredes",
    titulo: "Humedad y moho en las paredes: causas y qué hacer",
    resumen: "Antes de pintar, descubre de dónde viene la humedad. Cómo distinguir filtración, condensación y humedad del piso, y cuándo llamar a un maestro.",
    fecha: "2026-11-04",
    minutos: 4,
    categoria: "hogar",
        serviciosRelacionados: [{slug:"plomero"},{slug:"pintor"},{slug:"maestro-de-obra"}],
secciones: [
      {
        titulo: "1. Busca la causa, no solo la mancha",
        parrafos: [
          "La pintura tapa, pero no cura. Si la mancha vuelve, el origen sigue ahí. Mira si está cerca de baños, techos, tuberías o en la parte baja del muro.",
        ],
      },
      {
        titulo: "2. Identifica el tipo de humedad",
        lista: [
          "Filtración: mancha que crece tras lluvia o junto a una tubería.",
          "Condensación: gotas en vidrios y esquinas por falta de ventilación.",
          "Humedad del piso: pintura que se ampolla en la base del muro.",
        ],
      },
      {
        titulo: "3. Seca y ventila antes de limpiar el moho",
        parrafos: [
          "Abre ventanas y deja secar la zona. Limpia el moho con un paño y jabón, usando guantes y tapabocas. No mezcles productos de limpieza.",
        ],
      },
      {
        titulo: "4. No pintes sobre pared húmeda",
        parrafos: [
          "La pintura se suelta y el problema reaparece. Espera a que el muro esté completamente seco y, si hay filtración, repárala primero.",
        ],
      },
      {
        titulo: "5. Cuándo llamar a un maestro",
        parrafos: [
          "Si la mancha vuelve, crece o hay desprendimiento de pañete, pide que la revisen un impermeabilizador, un plomero o un pintor, según el origen. Acuerda por escrito qué se arreglará.",
        ],
      },
    ],
  },
  {
    slug: "manchas-de-desodorante-en-la-ropa",
    titulo: "Manchas de desodorante y sudor en la ropa",
    resumen: "Cómo quitar las manchas amarillas de la axila sin dañar la prenda: actúa pronto, prueba en una zona escondida y revisa la etiqueta.",
    fecha: "2026-11-04",
    minutos: 3,
    categoria: "hogar",
    secciones: [
      {
        titulo: "1. Actúa pronto",
        parrafos: [
          "La mancha reciente sale con más facilidad que la vieja. Enjuaga con agua fría antes de lavar.",
        ],
      },
      {
        titulo: "2. Prueba vinagre blanco",
        parrafos: [
          "Aplica un poco de vinagre blanco con un cepillo suave, primero en una zona escondida de la prenda para confirmar que no destiñe.",
        ],
      },
      {
        titulo: "3. Deja actuar, enjuaga y lava",
        parrafos: [
          "Espera unos minutos, enjuaga y lava como siempre. Revisa la mancha antes de secar: el calor de la secadora puede fijarla.",
        ],
      },
      {
        titulo: "4. Con tela delicada, ve con cuidado",
        parrafos: [
          "En seda, lana o prendas con etiqueta de lavado en seco, sigue la etiqueta. Si es una prenda valiosa, consulta a una lavandería.",
        ],
      },
    ],
  },
  {
    slug: "manchas-de-grasa-y-aceite-en-la-ropa",
    titulo: "Manchas de grasa y aceite en la ropa: qué hacer",
    resumen: "Paso a paso para quitar aceite de la ropa: absorber, cubrir con talco, lavar con desengrasante y no usar la secadora hasta confirmar.",
    fecha: "2026-11-04",
    minutos: 3,
    categoria: "hogar",
    secciones: [
      {
        titulo: "1. Absorbe el exceso",
        parrafos: [
          "Apoya papel de cocina sobre la mancha sin frotar, para no extenderla.",
        ],
      },
      {
        titulo: "2. Cubre con talco",
        parrafos: [
          "Pon talco o maicena y déjalo actuar un rato. Retira el polvo con un cepillo suave.",
        ],
      },
      {
        titulo: "3. Lava con jabón desengrasante",
        parrafos: [
          "Aplica un poco de jabón lavaplatos desengrasante, frota con suavidad y lava con el programa que indique la etiqueta.",
        ],
      },
      {
        titulo: "4. Revisa antes de secar",
        parrafos: [
          "El calor de la secadora fija la mancha. Si quedó una sombra, repite el proceso y deja secar al aire.",
        ],
      },
    ],
  },
  {
    slug: "errores-plantas-de-interior",
    titulo: "Errores que matan las plantas de interior",
    resumen: "Los tres errores más comunes con las plantas de la casa: regar por rutina, poca luz y macetas sin drenaje. Cómo corregirlos.",
    fecha: "2026-11-04",
    minutos: 3,
    categoria: "hogar",
        serviciosRelacionados: [{slug:"jardinero"}],
secciones: [
      {
        titulo: "1. Regar por rutina",
        parrafos: [
          "Riega cuando la tierra esté seca al tacto, no según el calendario. El exceso de agua pudre las raíces.",
        ],
      },
      {
        titulo: "2. Luz equivocada",
        parrafos: [
          "Cada planta tiene su necesidad: unas piden luz directa y otras sombra. Observa si se estiran, se queman o pierden color y cámbiala de sitio.",
        ],
      },
      {
        titulo: "3. Maceta sin drenaje",
        parrafos: [
          "Sin huecos en el fondo el agua se estanca. Usa maceta con drenaje y vacía el plato después de regar.",
        ],
      },
      {
        titulo: "4. Observa antes de actuar",
        parrafos: [
          "Las hojas amarillas o caídas avisan. Revisa tierra, luz y plagas antes de añadir abono. Si necesitas apoyo, un jardinero puede orientarte.",
        ],
      },
    ],
  },
  {
    slug: "destapar-canerias-sin-quimicos",
    titulo: "Destapar cañerías y desagües sin químicos",
    resumen: "Qué probar antes de llamar al plomero: destapador de caucho, bicarbonato con vinagre y agua caliente. Y señales de que necesitas un profesional.",
    fecha: "2026-11-04",
    minutos: 3,
    categoria: "hogar",
        serviciosRelacionados: [{slug:"plomero"}],
secciones: [
      {
        titulo: "1. Retira residuos y usa el destapador",
        parrafos: [
          "Quita lo que veas en el desagüe y usa un destapador de caucho con movimientos firmes.",
        ],
      },
      {
        titulo: "2. Bicarbonato y vinagre",
        parrafos: [
          "Para obstrucciones leves, echa bicarbonato y luego vinagre. Espera un rato y enjuaga.",
        ],
      },
      {
        titulo: "3. Agua caliente, no hirviendo",
        parrafos: [
          "Ayuda a arrastrar la grasa. El agua hirviendo puede dañar tuberías plásticas.",
        ],
      },
      {
        titulo: "4. Evita mezclar químicos",
        parrafos: [
          "No combines destapadores comerciales entre sí ni con otros productos. Si usas uno, sigue la etiqueta y ventila.",
        ],
      },
      {
        titulo: "5. Cuándo llamar a un plomero",
        parrafos: [
          "Si el agua se devuelve, huele mal o la obstrucción vuelve, llama a un plomero. Pide el alcance del trabajo por escrito.",
        ],
      },
    ],
  },
  {
    slug: "limpieza-del-bano-sarro-y-azulejos",
    titulo: "Limpieza del baño: sarro del inodoro y azulejos",
    resumen: "Cómo quitar el sarro del baño sin dañar superficies: vinagre blanco en loza, cepillo suave, ventilación y constancia.",
    fecha: "2026-11-04",
    minutos: 3,
    categoria: "hogar",
        serviciosRelacionados: [{slug:"aseo"}],
secciones: [
      {
        titulo: "1. Vinagre blanco en loza y grifería",
        parrafos: [
          "Aplícalo y déjalo actuar. No lo uses en mármol ni piedra natural, porque los daña.",
        ],
      },
      {
        titulo: "2. Frota con cepillo, no con metal",
        parrafos: [
          "Una esponja metálica raya la loza y los azulejos. Usa cepillo o fibra suave.",
        ],
      },
      {
        titulo: "3. Ventila y seca",
        parrafos: [
          "La humedad atrae moho. Abre ventana o usa extractor y seca superficies después de bañarte.",
        ],
      },
      {
        titulo: "4. Poco y constante",
        parrafos: [
          "Una limpieza corta y frecuente rinde más que una brutal. No mezcles cloro con vinagre ni con otros productos.",
        ],
      },
    ],
  },
  {
    slug: "mezclas-de-limpieza-caseras",
    titulo: "Mezclas de limpieza caseras: lo que sí y lo que nunca",
    resumen: "Antes de copiar un truco viral, conoce la regla de seguridad: nunca mezcles cloro con vinagre, amoníaco o agua oxigenada.",
    fecha: "2026-11-04",
    minutos: 3,
    categoria: "hogar",
        serviciosRelacionados: [{slug:"aseo"}],
secciones: [
      {
        titulo: "1. Lo que nunca debes mezclar",
        parrafos: [
          "Nunca mezcles cloro con vinagre, amoníaco o agua oxigenada. Pueden liberar gases irritantes o tóxicos.",
        ],
      },
      {
        titulo: "2. Un producto a la vez",
        parrafos: [
          "Si usas dos productos, enjuaga bien la superficie entre uno y otro.",
        ],
      },
      {
        titulo: "3. Ventila y guarda bien",
        parrafos: [
          "Abre ventanas al limpiar. Guarda los productos en su envase original, rotulados y fuera del alcance de niños y mascotas.",
        ],
      },
      {
        titulo: "4. Ante la duda, no mezcles",
        parrafos: [
          "Si un truco no indica con claridad qué es seguro, mejor no lo hagas. Si inhalaste gas y hay malestar, sal al aire libre y busca atención médica.",
        ],
      },
    ],
  },
  {
    slug: "plagas-en-casa",
    titulo: "Plagas en casa: cucarachas, hormigas y polillas",
    resumen: "Empieza por lo básico: comida tapada, basura a diario, grietas selladas. Y cuándo llamar a un fumigador.",
    fecha: "2026-11-04",
    minutos: 4,
    categoria: "hogar",
        serviciosRelacionados: [{slug:"fumigador"}],
secciones: [
      {
        titulo: "1. Quita lo que las atrae",
        parrafos: [
          "Las plagas buscan comida, agua y rincones. Guarda la comida tapada y saca la basura a diario.",
        ],
      },
      {
        titulo: "2. Sella y revisa",
        parrafos: [
          "Cierra grietas, revisa desagües, rendijas y detrás de los electrodomésticos.",
        ],
      },
      {
        titulo: "3. Cuida la ropa guardada",
        parrafos: [
          "Para polillas, guarda la ropa limpia y seca, con el armario ventilado.",
        ],
      },
      {
        titulo: "4. Cuándo llamar a un fumigador",
        parrafos: [
          "Si ves nidos o la plaga crece, llama a un fumigador. Pregunta qué productos usará y qué precauciones tomar con niños y mascotas.",
        ],
      },
    ],
  },
  {
    slug: "limpieza-de-cocina-horno-y-microondas",
    titulo: "Limpieza de cocina: horno, microondas y olor a fritura",
    resumen: "Trucos simples para limpiar el microondas, el horno y quitar el olor a fritura sin dañar los electrodomésticos.",
    fecha: "2026-11-04",
    minutos: 4,
    categoria: "hogar",
        serviciosRelacionados: [{slug:"aseo"}],
secciones: [
      {
        titulo: "1. Microondas con vapor",
        parrafos: [
          "Calienta un recipiente con agua y limón para soltar la suciedad y limpia con paño suave.",
        ],
      },
      {
        titulo: "2. Horno apagado y frío",
        parrafos: [
          "Desengrasa con esponja suave. Nunca limpies un horno caliente.",
        ],
      },
      {
        titulo: "3. Olor a fritura",
        parrafos: [
          "Ventila y usa la campana extractora. Limpia sus filtros con frecuencia.",
        ],
      },
      {
        titulo: "4. Limpia a tiempo",
        parrafos: [
          "La grasa vieja cuesta más. Una pasada corta tras cocinar evita limpiezas largas.",
        ],
      },
    ],
  },
  {
    slug: "ropa-blanca-y-de-cama",
    titulo: "Ropa blanca y de cama: cada cuánto lavar y cómo blanquear",
    resumen: "Cada cuánto lavar sábanas y cómo mantener la ropa blanca sin cloro: separa colores, prueba antes y sigue la etiqueta.",
    fecha: "2026-11-04",
    minutos: 3,
    categoria: "hogar",
    secciones: [
      {
        titulo: "1. Lava la ropa de cama con frecuencia",
        parrafos: [
          "Sábanas cada una o dos semanas. Con alergias o calor, un poco más seguido.",
        ],
      },
      {
        titulo: "2. Separa blancos de colores",
        parrafos: [
          "Así evitas que se manchen. Lava aparte las prendas nuevas que destiñen.",
        ],
      },
      {
        titulo: "3. Blanquea sin cloro",
        parrafos: [
          "Prueba antes en una zona escondida. No mezcles blanqueadores con otros productos.",
        ],
      },
      {
        titulo: "4. Sigue la etiqueta",
        parrafos: [
          "En telas delicadas, respeta temperatura y programa. Una lavandería puede ayudar con prendas valiosas.",
        ],
      },
    ],
  },
  {
    slug: "mallas-de-seguridad-para-balcon-que-revisar-antes-de-contratar",
    titulo: "Mallas de seguridad para el balcón: qué revisar antes de contratar la instalación",
    resumen: "Qué medir, qué preguntarle a quien instala y cómo revisar el trabajo cuando termina, si quieres proteger el balcón o las ventanas para gatos o niños.",
    fecha: "2026-11-06",
    minutos: 4,
    categoria: "hogar",
        serviciosRelacionados: [{slug:"mallas-de-seguridad"}],
secciones: [
      {
        titulo: "Antes de pedir la cotización",
        lista: [
          "Define para qué la quieres: gatos, niños o ambos. De eso depende el material y qué tan cerrada debe ser la malla.",
          "Ten a la mano las medidas del balcón o de la ventana (ancho y alto) y fotos de cómo está hoy.",
          "Si vives en propiedad horizontal, pregunta en la administración si hay reglas para la fachada antes de instalar.",
        ],
      },
      {
        titulo: "Qué preguntarle a quien instala",
        lista: [
          "¿Hace una visita para medir o cotiza solo con las fotos?",
          "¿De qué material es la malla y por qué sirve para tu caso?",
          "¿Cómo se ancla y a qué superficie (pared, marco, reja)? Que te lo explique con palabras sencillas.",
          "¿Qué incluye el precio: materiales, mano de obra, desplazamiento?",
          "¿Da garantía del trabajo y por cuánto tiempo?",
        ],
      },
      {
        titulo: "Cuando termine, revisa",
        lista: [
          "Que la malla quede tensa y firme en todo el borde, sin huecos por donde pueda pasar una mascota o un niño.",
          "Que los anclajes estén bien apretados y las esquinas rematadas.",
          "Que te digan cada cuánto conviene revisarla y cómo limpiarla.",
        ],
      },
      {
        titulo: "Recuerda",
        parrafos: [
          "Una malla ayuda, pero no reemplaza la supervisión de una persona adulta. Deja por escrito en el chat de WhatsApp lo que acordaron: medidas, material, precio y fecha. LasTresB es un directorio de contacto: el servicio, el precio y la garantía se acuerdan directamente con el proveedor.",
        ],
      },
    ],
  },
  {
    slug: "instalacion-de-cortinas-que-medir-y-que-preguntar",
    titulo: "Instalación de cortinas: qué medir y qué preguntar antes de contratar",
    resumen: "Cómo tomar las medidas de tus ventanas, qué diferencia hay entre cortina, persiana y blackout, y qué preguntarle a quien las instala en cuartos y salas.",
    fecha: "2026-11-06",
    minutos: 4,
    categoria: "hogar",
        serviciosRelacionados: [{slug:"cortinas-y-persianas"}],
secciones: [
      {
        titulo: "Qué medir",
        lista: [
          "El ancho de la ventana y también el de la pared: una cortina se ve mejor cuando el riel o la barra sobrepasa un poco la ventana a cada lado.",
          "El alto: hasta el borde de la ventana, hasta el piso o hasta donde prefieras que llegue la cortina.",
          "La altura a la que quedará el riel o la barra, y si hay algo que estorbe (aire acondicionado, muebles, tomacorrientes).",
        ],
      },
      {
        titulo: "Cortina, persiana o blackout",
        lista: [
          "Cortinas de tela con riel o barra: dan calidez y se combinan con visillos.",
          "Persianas enrollables: se ven más limpias y son prácticas en cocinas y estudios.",
          "Blackout: bloquea la luz y suele elegirse para los cuartos. Pregunta si va en cortina o en persiana.",
        ],
      },
      {
        titulo: "Qué preguntarle a quien instala",
        lista: [
          "¿Instala lo que ya compraste o también consigue el riel, la barra y los accesorios?",
          "¿En qué tipo de pared va a perforar (ladrillo, drywall, madera) y qué anclajes usa?",
          "¿Lleva su propio taladro y herramientas? ¿Deja limpio al terminar?",
          "¿Cuánto cobra por ventana o por el trabajo completo, y qué incluye?",
        ],
      },
      {
        titulo: "Antes de pagar el saldo",
        lista: [
          "Corre la cortina de lado a lado: debe deslizarse sin trabarse.",
          "Mira que el riel o la barra queden nivelados y firmes.",
          "Pregunta cómo lavarla o limpiarla para que dure.",
        ],
      },
      {
        titulo: "Recuerda",
        parrafos: [
          "LasTresB es un directorio de contacto: el servicio, el precio y la garantía se acuerdan directamente con el proveedor. Deja por escrito en el chat de WhatsApp las medidas, el material y el valor que acordaron.",
        ],
      },
    ],
  },
  {
    slug: "precios-plomeria-domicilio-bogota",
    titulo: "Precios de plomería a domicilio en Bogotá (2026): tarifas por arreglo y visita técnica",
    resumen: "Rangos orientativos en COP para arreglos comunes de plomería en Bogotá, cómo funciona la visita técnica y qué acordar por WhatsApp antes de autorizar el trabajo.",
    fecha: "2026-11-20",
    minutos: 5,
    categoria: "hogar",
    serviciosRelacionados: [{ slug: "plomero" }, { slug: "mantenimiento-de-calentadores" }],
    secciones: [
      {
        titulo: "Cuánto cuesta un plomero a domicilio en Bogotá",
        parrafos: [
          "En Bogotá, el precio de un servicio de plomería a domicilio en 2026 depende del tipo de arreglo, los materiales y la complejidad. Los rangos orientativos van desde una visita técnica abonable hasta reparaciones mayores, y se acuerdan directo con el especialista por WhatsApp, sin comisiones ni intermediarios de LasTresB.",
        ],
      },
      {
        titulo: "Tarifas orientativas por servicio (COP)",
        parrafos: [
          "Estos valores son referencia y pueden cambiar según localidad, acceso, urgencia y repuestos. Confirma siempre el alcance y el total antes de iniciar.",
        ],
        tabla: {
          encabezados: ["Servicio", "Rango orientativo (COP)", "Qué suele incluir"],
          filas: [
            ["Visita técnica / diagnóstico", "$30.000 – $60.000", "Revisión del daño y estimado; a veces se abona si autorizas el arreglo"],
            ["Destape de lavaplatos o sifón", "$80.000 – $180.000", "Mano de obra y destape local; sube si hay que intervenir la tubería"],
            ["Destape de sanitario o bajante", "$120.000 – $280.000", "Depende del punto de obstrucción y el equipo necesario"],
            ["Reparación de fuga visible", "$90.000 – $220.000", "Revisión y ajuste de unión o tramo accesible; materiales aparte si aplica"],
            ["Cambio de grifería o llave", "$70.000 – $160.000", "Mano de obra; la grifería suele cotizarse aparte"],
            ["Cambio de sanitario", "$150.000 – $350.000", "Desmonte e instalación; no incluye el sanitario salvo acuerdo"],
            ["Instalación de calentador o ducha", "$120.000 – $300.000", "Instalación básica; revisiones eléctricas o de gas se cotizan por separado"],
          ],
        },
      },
      {
        titulo: "Cómo evitar sobrecostos",
        lista: [
          "Envía fotos o video del daño, tu localidad y el piso donde queda el punto por WhatsApp.",
          "Pregunta si la visita se abona, si incluye materiales y qué pasa si aparece un daño oculto.",
          "Pide que te avisen antes de hacer trabajos adicionales y que te confirmen el valor extra por escrito.",
          "Evita pagar el total por adelantado; para materiales, acuerda un anticipo razonable y el saldo al terminar.",
        ],
      },
      {
        titulo: "Recuerda",
        parrafos: [
          "LasTresB es un directorio de contacto: el servicio, el precio y la garantía se acuerdan directamente con el proveedor. Deja por escrito en WhatsApp el alcance, los materiales y el valor final.",
        ],
      },
    ],
  },
  {
    slug: "precios-trasteos-acarreos-bogota",
    titulo: "Cuánto cuesta un trasteo o acarreo en Bogotá en 2026: precios por tamaño y localidad",
    resumen: "Rangos orientativos en COP para acarreos pequeños y trasteos completos en Bogotá, con tips para cotizar por WhatsApp y evitar sorpresas el día de la mudanza.",
    fecha: "2026-11-20",
    minutos: 5,
    categoria: "acarreos-y-transporte",
    serviciosRelacionados: [{ slug: "trasteos" }, { slug: "fletes" }, { slug: "embalaje-y-guardamuebles" }],
    secciones: [
      {
        titulo: "Precios orientativos de trasteos y acarreos en Bogotá",
        parrafos: [
          "En Bogotá, el costo de un trasteo o acarreo en 2026 varía por volumen, distancia entre localidades, pisos, ascensor y ayudantes. Un acarreo pequeño en la misma zona suele ser más económico que una mudanza completa, y el valor final se acuerda directo por WhatsApp con el transportador, sin comisiones de LasTresB.",
        ],
      },
      {
        titulo: "Rangos de referencia por tipo de servicio (COP)",
        parrafos: [
          "Los siguientes rangos son orientativos. La cotización real depende del inventario, el tráfico, el acceso y la fecha acordada.",
        ],
        tabla: {
          encabezados: ["Tipo de servicio", "Rango orientativo (COP)", "Cuándo aplica"],
          filas: [
            ["Acarreo pequeño en la misma localidad", "$80.000 – $180.000", "Un mueble, electrodoméstico o pocas cajas dentro de Suba, Usaquén u otra localidad"],
            ["Acarreo entre localidades cercanas", "$120.000 – $250.000", "Carga pequeña o mediana cruzando pocas localidades"],
            ["Trasteo de apartaestudio / 1 habitación", "$250.000 – $550.000", "Pocas piezas grandes, cajas y un trayecto dentro de Bogotá"],
            ["Trasteo de apartamento completo", "$500.000 – $1.500.000", "2+ habitaciones, varios muebles y más ayudantes; sube si cruza la ciudad"],
            ["Ayudante adicional / hora extra", "$25.000 – $60.000", "Cuando hay más carga, escaleras o el servicio se extiende"],
          ],
        },
      },
      {
        titulo: "Checklist para cotizar sin sorpresas",
        lista: [
          "Comparte origen, destino, piso, ascensor y fotos o inventario de lo que se va a mover.",
          "Pregunta si el precio incluye vehículo, ayudantes, embalaje, seguros y tiempo de espera.",
          "Confirma en la administración del conjunto si hay que reservar ascensor, horario o pagar depósito.",
          "Avisa sobre objetos frágiles, pesados o que deban desarmarse, como neveras, camas o bibliotecas.",
        ],
      },
      {
        titulo: "Recuerda",
        parrafos: [
          "LasTresB conecta clientes y transportadores de carga; no presta el servicio de mudanza ni cobra comisión. Deja por escrito en WhatsApp el inventario, horario, recorrido y valor total.",
        ],
      },
    ],
  },
  {
    slug: "mantenimiento-computadores-domicilio-bogota",
    titulo: "Mantenimiento de computadores a domicilio en Bogotá: precios y qué debe incluir el servicio",
    resumen: "Qué incluye un mantenimiento de computador a domicilio en Bogotá, rangos orientativos en COP y recomendaciones de seguridad para proteger tu información.",
    fecha: "2026-11-20",
    minutos: 5,
    categoria: "servicios-varios",
    serviciosRelacionados: [{ slug: "tecnico-de-computadores" }],
    secciones: [
      {
        titulo: "Qué esperar de un mantenimiento a domicilio en Bogotá",
        parrafos: [
          "En Bogotá, un mantenimiento de computadores a domicilio en 2026 puede incluir limpieza, revisión de rendimiento, respaldo y configuración básica, según el equipo. Los precios son orientativos y se acuerdan directo con el técnico por WhatsApp, sin comisiones de LasTresB; antes de agendar, confirma alcance, tiempo y cuidados de tus datos.",
        ],
      },
      {
        titulo: "Tarifas orientativas por servicio (COP)",
        parrafos: [
          "Los rangos varían por tipo de equipo, marca, estado y si se requieren repuestos como disco SSD o memoria RAM. Pide siempre un diagnóstico previo.",
        ],
        tabla: {
          encabezados: ["Servicio", "Rango orientativo (COP)", "Qué debe incluir"],
          filas: [
            ["Mantenimiento preventivo / limpieza interna", "$80.000 – $160.000", "Limpieza, revisión de temperatura y prueba básica de funcionamiento"],
            ["Cambio de pasta térmica", "$60.000 – $120.000", "Desarme básico, aplicación de pasta y verificación de temperatura"],
            ["Formateo con respaldo", "$100.000 – $220.000", "Respaldo acordado, instalación del sistema y drivers básicos"],
            ["Instalación de disco SSD", "$70.000 – $150.000", "Mano de obra; el SSD se cotiza aparte según capacidad"],
            ["Configuración de red / Wi-Fi en casa", "$60.000 – $140.000", "Revisión de router, conexión, impresora o dispositivos según alcance"],
          ],
        },
      },
      {
        titulo: "Seguridad de tu información personal",
        lista: [
          "Haz copia de seguridad de archivos importantes antes de entregar el equipo o autorizar un formateo.",
          "Cierra sesiones bancarias y sensibles; comparte solo las contraseñas necesarias y cámbialas después si fue preciso.",
          "Pide que te expliquen qué se va a instalar, qué se va a borrar y dónde quedará el respaldo.",
          "Deja por WhatsApp el acuerdo: servicio, valor, tiempo estimado y si incluye repuestos o garantía del trabajo.",
        ],
      },
      {
        titulo: "Recuerda",
        parrafos: [
          "LasTresB no presta soporte técnico ni garantiza el resultado del servicio; te conecta con técnicos independientes. Compara perfiles, revisa reseñas y acuerda todo por escrito antes de empezar.",
        ],
      },
    ],
  },
  {
    slug: "tarifas-aseo-por-dias-limpieza-bogota",
    titulo: "Tarifas de aseo por días y limpieza profunda en apartamentos de Bogotá (2026)",
    resumen: "Rangos orientativos en COP para aseo por jornada, limpieza profunda y post-remodelación en Bogotá, con recomendaciones para contratar con confianza.",
    fecha: "2026-11-20",
    minutos: 5,
    categoria: "hogar",
    serviciosRelacionados: [{ slug: "aseo" }],
    secciones: [
      {
        titulo: "Cuánto cuesta el aseo por días en Bogotá",
        parrafos: [
          "En Bogotá, las tarifas de aseo por días y limpieza profunda en 2026 dependen del tamaño del inmueble, las tareas y la frecuencia. Los valores son orientativos y se acuerdan directo con la persona prestadora por WhatsApp, sin comisiones de LasTresB, definiendo horario, labores y quién aporta los implementos.",
        ],
      },
      {
        titulo: "Rangos orientativos por tipo de servicio (COP)",
        parrafos: [
          "Usa esta tabla como referencia inicial. El valor final cambia por metros, estado del lugar, mascotas, desplazamiento y frecuencia semanal.",
        ],
        tabla: {
          encabezados: ["Tipo de servicio", "Rango orientativo (COP)", "Suele incluir"],
          filas: [
            ["Aseo doméstico por jornada (medio día)", "$50.000 – $90.000", "Rutina básica: barrer, trapear, baños y cocina"],
            ["Aseo doméstico por jornada (día completo)", "$80.000 – $140.000", "Rutina completa y apoyo en organización ligera"],
            ["Limpieza profunda apartamento", "$150.000 – $350.000", "Grasa, juntas, vidrios, rincones y detalles fuera de la rutina"],
            ["Aseo post-remodelación / entrega", "$200.000 – $500.000", "Polvo fino, residuos visibles, vidrios y alistamiento del inmueble"],
          ],
        },
      },
      {
        titulo: "Qué acordar antes de la jornada",
        lista: [
          "Define si el servicio es por horas, por jornada o por trabajo completo y qué zonas cubre.",
          "Aclara quién pone productos e implementos: escoba, trapero, aspiradora, detergentes o guantes.",
          "Indica si hay mascotas, niños, objetos delicados o zonas que no se deben tocar.",
          "Empieza con una jornada de prueba y deja por WhatsApp tareas, horario, valor y forma de pago.",
        ],
      },
      {
        titulo: "Recuerda",
        parrafos: [
          "LasTresB es un directorio de contacto entre clientes y personas que prestan servicios de aseo. La relación laboral, el precio y las condiciones se acuerdan directamente entre las partes.",
        ],
      },
    ],
  },
  {
    slug: "saltan-tacos-falla-electrica-apartamento-bogota",
    titulo: "Se saltan los tacos o se fue la luz en medio apartamento: guía rápida antes de llamar a un electricista en Bogotá",
    resumen: "Qué revisar con seguridad cuando se saltan los tacos o se va la luz en parte del apartamento en Bogotá, y cuándo contactar a un electricista verificado.",
    fecha: "2026-11-20",
    minutos: 5,
    categoria: "hogar",
    serviciosRelacionados: [{ slug: "electricista" }],
    secciones: [
      {
        titulo: "Qué hacer primero cuando salta un taco en Bogotá",
        parrafos: [
          "Si en tu apartamento en Bogotá se saltan los tacos o se va la luz en una zona, primero identifica si fue por un electrodoméstico, la ducha o una sobrecarga. Haz solo revisiones seguras, sin tocar cableado, y si la falla sigue, contacta un electricista verificado por WhatsApp, sin comisiones de LasTresB.",
        ],
      },
      {
        titulo: "Diagnóstico seguro paso a paso",
        lista: [
          "Desconecta el último electrodoméstico que usaste, especialmente ducha eléctrica, horno, microondas o lavadora.",
          "Ve al tablero y observa qué breaker bajó; súbelo una sola vez. Si vuelve a bajar, no insistas.",
          "Revisa si la falla afecta solo un circuito (tomas de una zona) o varios; eso ayuda al técnico a ubicar el problema.",
          "Si hay olor a quemado, chispas, zumbido o calor en el tablero, corta la energía general si es seguro y busca ayuda profesional.",
        ],
      },
      {
        titulo: "Posibles causas y cuándo llamar al técnico",
        parrafos: [
          "Esta tabla es orientativa para explicar el síntoma al electricista; no reemplaza una revisión profesional.",
        ],
        tabla: {
          encabezados: ["Síntoma", "Posible causa", "Qué hacer"],
          filas: [
            ["Salta al prender la ducha", "Sobrecarga del circuito o falla en la ducha/cableado", "No volver a subir el taco repetidamente; pedir revisión eléctrica"],
            ["Salta al conectar un electrodoméstico", "Consumo alto, corto interno o toma dañada", "Probar otro toma solo si es seguro; si persiste, llamar técnico"],
            ["Se fue la luz en medio apartamento", "Breaker disparado, conexión floja o falla puntual", "Revisar tablero sin tocar cables; contactar electricista"],
            ["Olor a quemado o chispas", "Falla seria en tablero, toma o cableado", "Cortar energía si es seguro y solicitar atención prioritaria"],
          ],
        },
      },
      {
        titulo: "Qué NO hacer por seguridad",
        lista: [
          "No abras el tablero ni toques cables, barras o bornes internos.",
          "No puentes breakers con alambre, cinta o cualquier objeto.",
          "No uses equipos mojados ni revises tomas con las manos húmedas.",
          "No ignores un taco que se dispara varias veces: es una señal de riesgo.",
        ],
      },
      {
        titulo: "Recuerda",
        parrafos: [
          "LasTresB te conecta con electricistas independientes en Bogotá; no presta el servicio ni supervisa la reparación. Describe el síntoma por WhatsApp y acuerda visita, alcance y precio antes de autorizar.",
        ],
      },
    ],
  },
  {
    slug: "arreglos-locativos-entrega-apartamento-bogota",
    titulo: "Arreglos locativos al entregar o recibir apartamento en Bogotá: qué paga el propietario y qué paga el inquilino",
    resumen: "Guía práctica para entender arreglos locativos en Bogotá al entregar o recibir un apartamento arrendado, con base en la Ley 820 de 2003 y consejos para dejarlo a punto.",
    fecha: "2026-11-20",
    minutos: 6,
    categoria: "hogar",
    serviciosRelacionados: [{ slug: "pintor" }, { slug: "maestro-de-obra" }, { slug: "plomero" }, { slug: "cerrajero" }, { slug: "aseo" }],
    secciones: [
      {
        titulo: "Quién responde por los arreglos al entregar un apartamento",
        parrafos: [
          "En Bogotá, al entregar o recibir un apartamento arrendado, los arreglos locativos suelen depender del desgaste por uso y lo pactado en el contrato, con base en la Ley 820 de 2003. Para cotizar pintura, grifería o aseo de entrega, puedes contactar especialistas por WhatsApp en LasTresB, sin comisiones.",
        ],
      },
      {
        titulo: "Guía orientativa: propietario vs. inquilino",
        parrafos: [
          "Esta tabla es una guía práctica y no reemplaza asesoría legal. El contrato, el acta de entrega y el estado real del inmueble son claves para definir responsabilidades.",
        ],
        tabla: {
          encabezados: ["Caso común", "Quién suele responder", "Qué revisar"],
          filas: [
            ["Pintura por desgaste normal", "Depende del contrato y del estado", "Comparar acta de entrega, fotos y tiempo de uso"],
            ["Resanes o golpes por uso", "Suele ser inquilino si hubo mal uso", "Verificar si es daño puntual o deterioro normal"],
            ["Humedad por filtración o estructura", "Suele ser propietario", "Determinar origen: tubería común, cubierta o falla estructural"],
            ["Grifería o cerradura dañada por uso cotidiano", "Puede ser locativo", "Revisar si es mantenimiento menor o daño mayor"],
            ["Aseo general de entrega", "Suele ser inquilino", "Dejar el inmueble en condiciones similares a la entrega, salvo pacto distinto"],
          ],
        },
      },
      {
        titulo: "Pasos prácticos antes de entregar o recibir",
        lista: [
          "Compara el estado actual con el acta de entrega y las fotos o videos iniciales.",
          "Haz un recorrido por pintura, baños, cocina, cerraduras, vidrios y electrodomésticos incluidos.",
          "Define por escrito qué arreglos se harán, quién los paga y la fecha límite antes de la entrega.",
          "Para trabajos pendientes, cotiza por WhatsApp con fotos y medidas para evitar discusiones de último momento.",
        ],
      },
      {
        titulo: "Especialistas que pueden ayudarte a dejarlo a punto",
        parrafos: [
          "Según el caso, puedes necesitar pintura y resanes, plomería para griferías, cerrajería para chapas o aseo de entrega. En LasTresB contactas directo al especialista, acuerdas alcance y precio por WhatsApp, y conservas el soporte de lo pactado.",
        ],
      },
      {
        titulo: "Recuerda",
        parrafos: [
          "Esta guía es informativa y no constituye asesoría jurídica. Ante dudas contractuales, revisa tu contrato y la Ley 820 de 2003 o consulta a un profesional del derecho.",
        ],
      },
    ],
  },];
export const guiaPorSlug = (slug: string) => GUIAS.find((g) => g.slug === slug);
