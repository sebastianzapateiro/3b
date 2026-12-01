/**
 * Preguntas frecuentes por sección (SEO + ayuda). Cada página pide las suyas.
 * Respuestas alineadas con las reglas del negocio: gratis, sin comisiones, contacto directo por WhatsApp.
 */
import type { CategoriaPadre } from "@las3b/shared";

export type Pregunta = { pregunta: string; respuesta: string };

const GENERALES = {
  costo: {
    pregunta: "¿Cuánto cuesta usar LasTresB?",
    respuesta: "Nada. LasTresB es 100% gratis para clientes y proveedores, sin costo de inscripción ni comisión. Contactas directo al proveedor por WhatsApp y lo que pagas por el servicio va completo a él. LasTresB no recibe dinero por los servicios.",
  },
  contacto: {
    pregunta: "¿Cómo contacto a un proveedor?",
    respuesta: "Desde su perfil pulsas «Contactar por WA» y acuerdas con él el servicio, el precio y la fecha, sin intermediarios.",
  },
  responsabilidad: {
    pregunta: "¿LasTresB garantiza el servicio?",
    respuesta: "No. LasTresB es un directorio de contacto: el servicio, el precio y la garantía se acuerdan directamente con cada proveedor. Por eso conviene dejar lo pactado por escrito en el chat.",
  },
  verificacion: {
    pregunta: "¿Qué significa que un proveedor esté verificado?",
    respuesta: "Que revisamos datos básicos como su documento y su WhatsApp antes de publicarlo. La verificación no es una garantía del trabajo; para eso están las reseñas de clientes reales.",
  },
  resenas: {
    pregunta: "¿Las reseñas son reales?",
    respuesta: "Sí. Solo puede reseñar quien contactó al proveedor desde LasTresB, y se permite una reseña por contacto.",
  },
} satisfies Record<string, Pregunta>;

export const FAQ_HOME: Pregunta[] = [
  { pregunta: "¿Qué es LasTresB?", respuesta: "Un directorio de servicios y oficios en Bogotá: buscas por servicio y localidad, comparas reseñas y escribes directo al proveedor por WhatsApp." },
  GENERALES.costo,
  GENERALES.contacto,
  GENERALES.verificacion,
  GENERALES.resenas,
  { pregunta: "¿Funciona en toda Bogotá?", respuesta: "Está pensado para las 20 localidades de Bogotá. Elige la tuya al buscar para ver proveedores que atienden cerca de ti." },
  { pregunta: "Soy proveedor, ¿cómo me registro?", respuesta: "Entra a «Iniciar sesión», elige «Soy proveedor», crea tu cuenta gratis y completa tu perfil. Tendrás tu propia página con dirección lastresb.com.co/tu-nombre, código QR y reseñas de tus clientes." },
];

export const FAQ_CATEGORIAS: Pregunta[] = [
  { pregunta: "¿Qué categorías de servicios hay?", respuesta: "Hogar, Clases y refuerzo, Cursos y capacitaciones, Acarreos y transporte, Servicios varios, Mascotas y veterinaria, y Servicios profesionales. Dentro de cada una encuentras subcategorías como plomería, electricidad, idiomas, trasteos, veterinarios o contadores." },
  { pregunta: "¿Cómo elijo la categoría correcta?", respuesta: "Entra a la categoría general y escoge la subcategoría más cercana a tu necesidad. Si dudas, usa el buscador del inicio con palabras como «plomero» o «clases de inglés»." },
  { pregunta: "¿Por qué algunos servicios exigen más requisitos?", respuesta: "En servicios de mayor riesgo, como gas o electricidad, solo aparecen proveedores con RUT verificado. En los que trabajan con menores se pide verificación de antecedentes." },
  GENERALES.costo,
];

export function faqCategoria(c: CategoriaPadre): Pregunta[] {
  const lista = c.subcategorias.map((s) => s.nombre.toLowerCase()).join(", ");
  const preguntas: Pregunta[] = [
    { pregunta: `¿Qué servicios de ${c.nombre} puedo encontrar?`, respuesta: `En ${c.nombre} encuentras: ${lista}.` },
    { pregunta: `¿Cómo contrato un servicio de ${c.nombre} en Bogotá?`, respuesta: "Elige la subcategoría, filtra por tu localidad, revisa reseñas y escribe al proveedor por WhatsApp para acordar precio y fecha." },
  ];
  if (c.subcategorias.some((s) => s.exigeRutDesdeAlta)) {
    preguntas.push({ pregunta: "¿Por qué piden RUT en algunos servicios?", respuesta: "En servicios de mayor riesgo solo aparecen proveedores con RUT verificado, para que contrates a alguien formalizado." });
  }
  if (c.subcategorias.some((s) => s.exigeInsigniaMenores)) {
    preguntas.push({ pregunta: "¿Qué pasa si el servicio es con menores de edad?", respuesta: "Los proveedores que trabajan con menores tienen verificación de antecedentes (Ley 1918), que se muestra con la insignia «Apto para menores»." });
  }
  preguntas.push(GENERALES.responsabilidad);
  return preguntas;
}

export const FAQ_LOCALIDADES: Pregunta[] = [
  { pregunta: "¿Cubren todas las localidades de Bogotá?", respuesta: "Sí, las 20 localidades de Bogotá están disponibles para buscar. La oferta de proveedores varía según la zona." },
  { pregunta: "¿Cómo busco un proveedor cerca de mí?", respuesta: "Entra a tu localidad, elige el servicio y verás los proveedores que atienden esa zona." },
  { pregunta: "¿Un proveedor puede atender varias localidades?", respuesta: "Sí. Cada proveedor indica las localidades que atiende y aparece en todas ellas." },
  GENERALES.costo,
];

export function faqLocalidad(nombre: string): Pregunta[] {
  return [
    { pregunta: `¿Cómo encuentro un plomero, electricista u otro oficio en ${nombre}?`, respuesta: `Elige el servicio en esta página y verás los proveedores que atienden ${nombre}, con sus reseñas.` },
    { pregunta: `¿Los proveedores de ${nombre} cobran comisión a través de LasTresB?`, respuesta: "No. LasTresB no cobra comisiones; acuerdas el precio directamente con el proveedor." },
    { pregunta: `¿Y si no encuentro mi servicio en ${nombre}?`, respuesta: "Prueba con una localidad vecina o con otra palabra clave. Los proveedores nuevos se suman con frecuencia." },
    GENERALES.contacto,
  ];
}

export const FAQ_GUIAS: Pregunta[] = [
  { pregunta: "¿Para qué sirven las guías?", respuesta: "Para ayudarte a elegir bien: cómo reconocer un buen proveedor, qué acordar por escrito y cómo cuidar tu casa." },
  { pregunta: "¿Las guías reemplazan la asesoría de un profesional?", respuesta: "No. Son recomendaciones generales; para decisiones técnicas o legales consulta a un profesional." },
  GENERALES.responsabilidad,
];

export function faqGuia(slug: string): Pregunta[] {
  const porGuia: Record<string, Pregunta[]> = {
    "como-saber-si-un-proveedor-es-confiable": [
      { pregunta: "¿Es seguro pagar un anticipo?", respuesta: "Puede serlo si es para materiales y está acordado por escrito. Desconfía de quien pide el pago completo antes de empezar." },
      GENERALES.verificacion,
    ],
    "que-pedir-por-escrito-antes-de-contratar-un-servicio": [
      { pregunta: "¿Basta con un mensaje de WhatsApp?", respuesta: "Sí, un resumen claro en el chat con trabajo, precio, fecha y garantía sirve como constancia de lo acordado." },
      { pregunta: "¿Qué hago si el precio cambia durante el trabajo?", respuesta: "Pide que te muestren el motivo y confirma el nuevo valor por escrito antes de continuar." },
    ],
    "mantenimiento-basico-del-hogar-cada-cuanto-revisar": [
      { pregunta: "¿Cada cuánto debo revisar las instalaciones de gas?", respuesta: "Al menos una vez al año, o antes si notas olor o fallas, y siempre con un técnico competente." },
      { pregunta: "¿Qué hago si huelo a gas?", respuesta: "Ventila, no uses interruptores ni llamas y llama a un profesional o a la empresa de gas desde un lugar seguro." },
    ],
    "seguridad-al-contratar-clases-con-menores": [
      { pregunta: "¿Qué es la insignia «Apto para menores»?", respuesta: "Indica que el proveedor presentó la verificación de antecedentes exigida para trabajar con menores (Ley 1918). Tiene vigencia limitada." },
      { pregunta: "¿Puedo estar presente durante las clases?", respuesta: "Sí, y es recomendable al inicio. Un proveedor serio lo entiende." },
    ],
    "como-preparar-un-trasteo-en-bogota": [
      { pregunta: "¿Qué debo decirle al proveedor para que me cotice bien?", respuesta: "Inventario aproximado, direcciones de origen y destino, pisos, acceso con ascensor o escaleras y fotos." },
      { pregunta: "¿Quién responde si se daña algo?", respuesta: "Debe quedar acordado antes con el proveedor. Documenta con fotos el estado de tus cosas." },
    ],
    "como-elegir-un-mecanico-de-confianza": [
      { pregunta: "¿Cómo encuentro un mecánico de confianza?", respuesta: "Revisa las reseñas de otros clientes, mira las fotos de sus trabajos y pide un diagnóstico y una cotización por escrito antes de autorizar la reparación." },
      { pregunta: "¿Es normal que cobren la revisión?", respuesta: "Algunos talleres cobran el diagnóstico y lo descuentan si haces la reparación con ellos. Pregúntalo antes de llevar el vehículo." },
    ],
    "que-hacer-si-el-servicio-quedo-mal": [
      { pregunta: "¿Puedo dejar una reseña si tuve un mal servicio?", respuesta: "Sí, si contactaste al proveedor desde LasTresB. Cuenta los hechos sin insultos." },
    ],
    "humedad-en-paredes": [
      { pregunta: "¿Por qué vuelve la mancha de humedad aunque la pinte?", respuesta: "Porque la causa sigue activa: una filtración, condensación o humedad del piso. Hay que repararla y dejar secar el muro antes de pintar." },
      { pregunta: "¿Qué profesional debo llamar por humedad en la pared?", respuesta: "Depende del origen: un plomero si hay una tubería, un impermeabilizador si es techo o fachada y un pintor para el acabado final." },
    ],
    "manchas-de-desodorante-en-la-ropa": [
      { pregunta: "¿Por qué se amarillean las camisas en las axilas?", respuesta: "Por la mezcla de sudor y residuos de algunos desodorantes con la tela. Lavar pronto ayuda a evitar que se fije." },
      { pregunta: "¿Puedo secar la prenda si la mancha no salió?", respuesta: "Mejor no. El calor puede fijar la mancha; repite el tratamiento y deja secar al aire." },
    ],
    "manchas-de-grasa-y-aceite-en-la-ropa": [
      { pregunta: "¿El jabón lavaplatos sirve para quitar aceite de la ropa?", respuesta: "Sí, por ser desengrasante ayuda a disolver la grasa. Pruébalo primero en una zona escondida de la prenda." },
      { pregunta: "¿Qué hago si la mancha de grasa es vieja?", respuesta: "Repite el tratamiento con talco y jabón. Si persiste, una lavandería puede tratarla con productos específicos." },
    ],
    "errores-plantas-de-interior": [
      { pregunta: "¿Cada cuánto debo regar mis plantas de interior?", respuesta: "No hay una frecuencia única. Mete el dedo en la tierra: si está seca, riega; si está húmeda, espera." },
      { pregunta: "¿Por qué se ponen amarillas las hojas?", respuesta: "Suele ser exceso de riego, poca luz o mal drenaje. Revisa esas tres cosas primero." },
    ],
    "destapar-canerias-sin-quimicos": [
      { pregunta: "¿El bicarbonato con vinagre destapa cualquier cañería?", respuesta: "No. Sirve en obstrucciones leves de grasa o residuos. Si el agua se devuelve, necesitas un plomero." },
      { pregunta: "¿Es seguro echar agua hirviendo al desagüe?", respuesta: "No siempre: puede dañar tuberías de plástico. Es mejor agua caliente." },
    ],
    "limpieza-del-bano-sarro-y-azulejos": [
      { pregunta: "¿Puedo usar vinagre en el mármol del baño?", respuesta: "No. El vinagre puede opacar o dañar el mármol y la piedra natural." },
      { pregunta: "¿Cómo evito que vuelva el moho en las juntas?", respuesta: "Ventila, seca y limpia seguido. Si el moho se repite, puede haber humedad en la pared." },
    ],
    "mezclas-de-limpieza-caseras": [
      { pregunta: "¿Se puede mezclar cloro con vinagre para limpiar mejor?", respuesta: "No. Esa mezcla es peligrosa porque libera gases tóxicos. Usa cada producto por separado." },
      { pregunta: "¿Qué hago si respiré una mezcla de productos?", respuesta: "Sal a un lugar con aire fresco y busca atención médica si hay tos, ardor o dificultad para respirar." },
    ],
    "plagas-en-casa": [
      { pregunta: "¿Por qué tengo cucarachas aunque mi casa esté limpia?", respuesta: "Pueden entrar por desagües y grietas buscando agua y refugio. Sellar y ventilar ayuda." },
      { pregunta: "¿Cuándo debo fumigar?", respuesta: "Cuando la plaga crece o hay nidos. Un fumigador puede indicar el tratamiento y los cuidados." },
    ],
    "limpieza-de-cocina-horno-y-microondas": [
      { pregunta: "¿Cómo limpio el microondas sin productos fuertes?", respuesta: "Calienta agua con limón, deja que el vapor ablande la suciedad y limpia con paño suave." },
      { pregunta: "¿Cómo quito el olor a fritura de la casa?", respuesta: "Ventila, usa la campana extractora y limpia las superficies con grasa." },
    ],
    "ropa-blanca-y-de-cama": [
      { pregunta: "¿Cada cuánto debo lavar las sábanas?", respuesta: "Cada una o dos semanas es una pauta común. Aumenta la frecuencia si hay alergias." },
      { pregunta: "¿Cómo blanqueo la ropa blanca sin cloro?", respuesta: "Con lavados frecuentes, separando colores y usando blanqueadores suaves tras probar en una zona escondida." },
    ],
    "precios-plomeria-domicilio-bogota": [
      { pregunta: "¿La visita técnica de plomería se paga aparte en Bogotá?", respuesta: "Depende del proveedor. Muchos cobran una visita de diagnóstico y la descuentan si autorizas el arreglo; otros la incluyen. Confírmalo por WhatsApp antes de agendar." },
      { pregunta: "¿Qué hace que un arreglo de plomería salga más caro?", respuesta: "El acceso al punto dañado, si hay que romper y reponer acabados, la urgencia, el material y si el daño estaba oculto. Pide que te expliquen el alcance antes de empezar." },
      { pregunta: "¿Puedo pedir cotización de plomería por WhatsApp?", respuesta: "Sí. Envía fotos o video del daño, tu localidad en Bogotá y si ya tienes los repuestos. Así el plomero puede darte un rango orientativo más realista." },
    ],
    "precios-trasteos-acarreos-bogota": [
      { pregunta: "¿Qué información necesita un transportador para cotizar un trasteo en Bogotá?", respuesta: "Direcciones de origen y destino, pisos, ascensor, inventario aproximado, objetos frágiles o pesados y la fecha. Con eso evita sobrecostos el día del servicio." },
      { pregunta: "¿Un trasteo dentro de la misma localidad vale lo mismo que cruzar Bogotá?", respuesta: "No siempre. La distancia, el tiempo en tráfico, los peajes internos de acceso y la carga influyen. Un acarreo pequeño en la misma localidad suele ser más económico que una mudanza completa entre localidades." },
      { pregunta: "¿El edificio puede cobrar o restringir el trasteo?", respuesta: "Algunos conjuntos piden reserva de ascensor, franja horaria o depósito. Pregunta en administración antes de agendar para evitar retrasos o costos extra." },
    ],
    "mantenimiento-computadores-domicilio-bogota": [
      { pregunta: "¿Cada cuánto conviene hacer mantenimiento a un computador?", respuesta: "Depende del uso y del ambiente. En equipos que se calientan, acumulan polvo o van lentos, una revisión preventiva ayuda; el técnico puede decirte la frecuencia según el estado del equipo." },
      { pregunta: "¿El formateo borra mis archivos?", respuesta: "Puede borrarlos si no se hace respaldo antes. Antes de formatear, pide que te expliquen qué se va a respaldar, dónde quedará y qué se reinstalará." },
      { pregunta: "¿Es seguro dejar el computador a un técnico a domicilio?", respuesta: "Toma precauciones: respalda lo importante, cierra sesiones sensibles, pide que te expliquen el procedimiento y conserva el acuerdo por WhatsApp. Evita compartir contraseñas innecesarias." },
    ],
    "tarifas-aseo-por-dias-limpieza-bogota": [
      { pregunta: "¿Qué diferencia hay entre aseo por días y limpieza profunda?", respuesta: "El aseo por días cubre rutinas como barrer, trapear, baños y cocina. La limpieza profunda incluye detalles más pesados como grasa acumulada, juntas, vidrios o zonas que no se hacen en cada jornada." },
      { pregunta: "¿Quién pone los productos de aseo?", respuesta: "Depende de lo acordado. Algunos proveedores llevan insumos y otros usan los del hogar. Pídelo por escrito en WhatsApp para evitar malentendidos." },
      { pregunta: "¿Cómo contratar aseo por días con más confianza?", respuesta: "Define tareas, horario, valor, forma de pago y si hay mascotas o zonas delicadas. Empieza con una jornada de prueba y deja todo acordado por WhatsApp." },
    ],
    "saltan-tacos-falla-electrica-apartamento-bogota": [
      { pregunta: "¿Por qué salta el taco solo cuando prendo la ducha?", respuesta: "Puede haber sobrecarga, una falla en la ducha eléctrica o un problema en el circuito. No insistas en subir el breaker repetidamente; si vuelve a saltar, llama a un electricista verificado." },
      { pregunta: "¿Puedo cambiar yo mismo un breaker dañado?", respuesta: "No es recomendable si no tienes formación eléctrica. El tablero maneja riesgo eléctrico; lo seguro es pedir revisión a un técnico electricista." },
      { pregunta: "¿Cuándo es una urgencia eléctrica?", respuesta: "Si hay olor a quemado, chispas, calor en el tablero, humo o corte total que no identificas, corta la energía si es seguro hacerlo y busca un electricista con urgencia." },
    ],
    "arreglos-locativos-entrega-apartamento-bogota": [
      { pregunta: "¿Quién paga la pintura al entregar un apartamento arrendado en Colombia?", respuesta: "Depende del estado del inmueble, lo pactado en el contrato y el desgaste por uso normal. La Ley 820 de 2003 distingue reparaciones locativas del deterioro por uso; revisa el acta de entrega y el contrato." },
      { pregunta: "¿Qué son arreglos locativos en un arriendo?", respuesta: "Son reparaciones menores por el uso cotidiano, como chapas, griferías, vidrios o detalles pequeños. Daños estructurales o por fuerza mayor suelen tener otro tratamiento." },
      { pregunta: "¿Conviene hacer un acta de entrega con fotos?", respuesta: "Sí. Fotos, video y un acta firmada ayudan a comparar el estado al recibir y al entregar el apartamento y reducen discusiones sobre arreglos." },
    ],
  };
  return [...(porGuia[slug] ?? []), GENERALES.contacto];
}

export const FAQ_BUSCAR: Pregunta[] = [
  { pregunta: "¿Cómo busco un servicio?", respuesta: "Escribe lo que necesitas, como «plomero» o «clases de inglés», y elige tu localidad. También entiende sinónimos." },
  { pregunta: "¿Por qué no veo resultados?", respuesta: "Prueba otra palabra, quita el filtro de localidad o elige una categoría. Solo se muestran proveedores activos." },
  GENERALES.contacto,
  GENERALES.costo,
];

export const FAQ_PORTAFOLIO: Pregunta[] = [
  GENERALES.contacto,
  GENERALES.verificacion,
  GENERALES.resenas,
  GENERALES.responsabilidad,
];

export const FAQ_TERMINOS: Pregunta[] = [
  { pregunta: "¿Quién puede usar LasTresB?", respuesta: "Personas mayores de 18 años con capacidad legal para contratar." },
  GENERALES.responsabilidad,
  GENERALES.costo,
];

export const FAQ_PRIVACIDAD: Pregunta[] = [
  { pregunta: "¿Qué datos míos son públicos?", respuesta: "Solo lo que aparece en el portafolio del proveedor, incluida tu foto de perfil si decides subirla. Documento, la foto del documento, dirección de notificaciones, RUT y fecha de nacimiento nunca se muestran." },
  { pregunta: "¿Cómo ejerzo mis derechos sobre mis datos?", respuesta: "Puedes consultar, rectificar o pedir la supresión de tus datos conforme a la Ley 1581 de 2012, desde los canales indicados en esta política." },
  { pregunta: "¿Qué se guarda al aceptar los términos?", respuesta: "La versión de la política aceptada, la fecha y la dirección IP, como constancia de tu consentimiento." },
];

export const FAQ_RECLAMOS: Pregunta[] = [
  { pregunta: "¿Cuándo debo presentar un reclamo?", respuesta: "Cuando el proveedor no responde, hay una conducta grave o información falsa en su perfil. Antes, intenta resolverlo con él por escrito." },
  { pregunta: "¿LasTresB resuelve disputas de dinero?", respuesta: "No. LasTresB no interviene en pagos ni garantiza el servicio; revisa los reportes sobre los perfiles publicados." },
  GENERALES.resenas,
];

export const FAQ_COMO_FUNCIONA: Pregunta[] = [
  GENERALES.costo,
  GENERALES.contacto,
  GENERALES.verificacion,
  GENERALES.resenas,
  GENERALES.responsabilidad,
  { pregunta: "¿Necesito cuenta para buscar?", respuesta: "No. Puedes buscar y ver perfiles sin registrarte. La cuenta se usa, por ejemplo, para dejar reseñas o para ofrecer tus servicios." },
];

/** Preguntas de las páginas /servicios/[sub] y /servicios/[sub]/[localidad]. */
export function faqServicio(o: { nombre: string; localidad?: string; menores: boolean; rut: boolean }): Pregunta[] {
  const donde = o.localidad ? `${o.localidad}, Bogotá` : "Bogotá";
  const minus = o.nombre.toLowerCase();
  const preguntas: Pregunta[] = [
    { pregunta: `¿Cómo encuentro ${minus} en ${donde}?`, respuesta: `Revisa los proveedores de esta página, compara sus reseñas y escríbeles por WhatsApp. También puedes afinar con el buscador por localidad y filtros de confianza.` },
    { pregunta: `¿Cuánto cuesta ${minus} en ${donde}?`, respuesta: "Depende del trabajo. Cada proveedor muestra en su página un «precio desde» orientativo; el valor final lo acuerdas con él antes de empezar. Pide la cotización por escrito." },
    { pregunta: `¿Cómo sé si un proveedor de ${minus} es confiable?`, respuesta: "Mira sus reseñas de clientes reales, las insignias de verificación y las fotos de trabajos. Nuestra guía «Cómo saber si un proveedor es confiable» te da más señales." },
  ];
  if (o.rut) preguntas.push({ pregunta: "¿Por qué piden RUT para este servicio?", respuesta: "Es un servicio de mayor riesgo: solo aparecen proveedores con RUT verificado, para que contrates a alguien formalizado." });
  if (o.menores) preguntas.push({ pregunta: "¿Qué verificaciones hay si el servicio es con menores?", respuesta: "Los proveedores que trabajan con menores presentan verificación de antecedentes (Ley 1918) y se identifican con la insignia «Apto para menores», que tiene vigencia limitada." });
  preguntas.push(GENERALES.costo, GENERALES.contacto);
  return preguntas;
}

export const FAQ_COOKIES: Pregunta[] = [
  { pregunta: "¿Puedo usar LasTresB sin aceptar cookies de analítica?", respuesta: "Sí. Las cookies necesarias bastan para buscar, ver perfiles y contactar. Las cookies de analítica son opcionales y solo se guardan si las aceptas; sin ellas solo medimos visitas de forma anónima, sin cookies." },
  { pregunta: "¿Cómo cambio mi decisión?", respuesta: "Usa el enlace «Configurar cookies» en el pie de cualquier página y elige de nuevo." },
  { pregunta: "¿Usan cookies de publicidad?", respuesta: "No. Hoy solo usamos cookies necesarias y, con tu permiso, cookies de analítica agregada." },
];

export const FAQ_RESENAS: Pregunta[] = [
  GENERALES.resenas,
  { pregunta: "¿Puede un proveedor borrar o editar una reseña?", respuesta: "No. Solo puede responderla una vez. Si cree que infringe esta política, la reporta y el equipo la revisa." },
  { pregunta: "¿Se pueden comprar reseñas?", respuesta: "No. Ofrecer o pedir pagos, descuentos o favores a cambio de reseñas está prohibido y puede llevar a la suspensión del perfil." },
  { pregunta: "¿Cómo se calcula la calificación?", respuesta: "Cada reseña promedia cuatro criterios (puntualidad, calidad, calidad-precio y cumplimiento). La calificación del proveedor es el promedio de sus reseñas visibles." },
];

export const FAQ_TERMINOS_PROVEEDORES: Pregunta[] = [
  { pregunta: "¿LasTresB es mi empleador?", respuesta: "No. LasTresB es una plataforma de contacto: no es empleador, contratista ni agencia de empleo, y no define horarios, jornadas ni condiciones del trabajo. La relación es independiente y la acuerdas directamente con tu cliente." },
  { pregunta: "¿Quién es dueño de mis fotos?", respuesta: "Tú. Nos das una licencia no exclusiva y gratuita, mientras tengas perfil, para mostrarlas en el portal y compartirlas para promocionar tu perfil." },
  { pregunta: "¿Pueden suspender mi perfil?", respuesta: "Sí, si incumples los términos. Normalmente te avisamos el motivo y tienes 5 días hábiles para dar tu versión; en casos de fraude o riesgo para personas puede ser inmediato y provisional." },
  { pregunta: "¿Puedo borrar una reseña que no me gusta?", respuesta: "No. Puedes responderla una vez y reportarla si incumple la política de reseñas." },
];

export const FAQ_RETIRO: Pregunta[] = [
  { pregunta: "¿Qué pasa cuando reporto un contenido?", respuesta: "Lo revisamos, y si incumple lo ocultamos y avisamos al proveedor, que puede responder y aportar pruebas." },
  { pregunta: "¿Necesito cuenta para reportar?", respuesta: "No. Solo necesitas un correo para que podamos contactarte." },
  { pregunta: "¿Puedo reportar una reseña o un perfil?", respuesta: "Sí, con el botón «Reportar este perfil» o desde la página de reclamos." },
];

export const FAQ_NOSOTROS: Pregunta[] = [
  { pregunta: "¿LasTresB presta los servicios?", respuesta: "No. Es un portal de contacto: muestra proveedores verificados y te deja escribirles por WhatsApp. El servicio, el precio y la garantía se acuerdan directamente con cada proveedor." },
  GENERALES.costo,
  { pregunta: "¿En qué ciudades funciona?", respuesta: "Por ahora solo en Bogotá, en sus 20 localidades." },
  { pregunta: "¿Qué servicios no ofrece LasTresB?", respuesta: "Por su nivel de riesgo, LasTresB no ofrece transporte de personas, cuidado de personas, enfermería ni otros servicios de salud, salvo veterinaria y fisioterapia (con aviso reforzado). Los fletes y trasteos transportan solo carga." },
];

export const FAQ_CONTACTO: Pregunta[] = [
  { pregunta: "¿Cuánto tardan en responder?", respuesta: "Revisamos los mensajes en orden de llegada y te respondemos al correo que dejes. Para reclamos y solicitudes sobre tus datos existen canales con plazos legales: úsalos si es tu caso." },
  { pregunta: "¿Dónde presento un reclamo sobre un proveedor?", respuesta: "En la página de reclamos. Allí queda radicado y tiene un plazo de respuesta en días hábiles." },
  { pregunta: "¿Cómo consulto, corrijo o elimino mis datos?", respuesta: "Desde Mi cuenta, en la sección Privacidad. Allí haces la solicitud y ves su estado." },
  { pregunta: "¿Puedo escribir si soy proveedor?", respuesta: "Sí. Elige el motivo «Soy proveedor» y cuéntanos tu duda sobre el registro o la verificación." },
];
