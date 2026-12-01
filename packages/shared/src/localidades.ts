/** Las 20 localidades oficiales de Bogotá (MVP, CU-73). */
export const LOCALIDADES_BOGOTA = [
  { numero: 1, nombre: "Usaquén", slug: "usaquen" },
  { numero: 2, nombre: "Chapinero", slug: "chapinero" },
  { numero: 3, nombre: "Santa Fe", slug: "santa-fe" },
  { numero: 4, nombre: "San Cristóbal", slug: "san-cristobal" },
  { numero: 5, nombre: "Usme", slug: "usme" },
  { numero: 6, nombre: "Tunjuelito", slug: "tunjuelito" },
  { numero: 7, nombre: "Bosa", slug: "bosa" },
  { numero: 8, nombre: "Kennedy", slug: "kennedy" },
  { numero: 9, nombre: "Fontibón", slug: "fontibon" },
  { numero: 10, nombre: "Engativá", slug: "engativa" },
  { numero: 11, nombre: "Suba", slug: "suba" },
  { numero: 12, nombre: "Barrios Unidos", slug: "barrios-unidos" },
  { numero: 13, nombre: "Teusaquillo", slug: "teusaquillo" },
  { numero: 14, nombre: "Los Mártires", slug: "los-martires" },
  { numero: 15, nombre: "Antonio Nariño", slug: "antonio-narino" },
  { numero: 16, nombre: "Puente Aranda", slug: "puente-aranda" },
  { numero: 17, nombre: "La Candelaria", slug: "la-candelaria" },
  { numero: 18, nombre: "Rafael Uribe Uribe", slug: "rafael-uribe-uribe" },
  { numero: 19, nombre: "Ciudad Bolívar", slug: "ciudad-bolivar" },
  { numero: 20, nombre: "Sumapaz", slug: "sumapaz" },
] as const;

export type LocalidadSlug = (typeof LOCALIDADES_BOGOTA)[number]["slug"];

/** Localidades que limitan entre sí (aproximado), para el filtro «También en localidades vecinas». */
export const LOCALIDADES_VECINAS: Record<LocalidadSlug, LocalidadSlug[]> = {
  usaquen: ["chapinero", "suba"],
  chapinero: ["usaquen", "santa-fe", "teusaquillo", "barrios-unidos"],
  "santa-fe": ["chapinero", "la-candelaria", "los-martires", "san-cristobal", "teusaquillo"],
  "san-cristobal": ["santa-fe", "la-candelaria", "rafael-uribe-uribe", "usme"],
  usme: ["san-cristobal", "rafael-uribe-uribe", "ciudad-bolivar", "tunjuelito", "sumapaz"],
  tunjuelito: ["rafael-uribe-uribe", "usme", "ciudad-bolivar", "kennedy"],
  bosa: ["kennedy", "ciudad-bolivar"],
  kennedy: ["bosa", "fontibon", "puente-aranda", "tunjuelito"],
  fontibon: ["engativa", "kennedy", "puente-aranda"],
  engativa: ["suba", "barrios-unidos", "teusaquillo", "fontibon"],
  suba: ["usaquen", "engativa", "barrios-unidos"],
  "barrios-unidos": ["suba", "engativa", "teusaquillo", "chapinero"],
  teusaquillo: ["chapinero", "barrios-unidos", "engativa", "santa-fe", "los-martires", "puente-aranda"],
  "los-martires": ["santa-fe", "teusaquillo", "antonio-narino", "puente-aranda", "la-candelaria"],
  "antonio-narino": ["los-martires", "puente-aranda", "rafael-uribe-uribe", "tunjuelito"],
  "puente-aranda": ["teusaquillo", "los-martires", "antonio-narino", "kennedy", "fontibon"],
  "la-candelaria": ["santa-fe", "los-martires"],
  "rafael-uribe-uribe": ["antonio-narino", "san-cristobal", "usme", "tunjuelito"],
  "ciudad-bolivar": ["bosa", "tunjuelito", "usme", "sumapaz"],
  sumapaz: ["usme", "ciudad-bolivar"],
};

/** Barrios principales por localidad: se mencionan en el texto de las páginas SEO por oficio y localidad. */
export const BARRIOS_PRINCIPALES: Record<LocalidadSlug, string[]> = {
  usaquen: ["Cedritos", "Usaquén centro", "Santa Bárbara", "Toberín"],
  chapinero: ["Chapinero Alto", "El Chicó", "El Retiro", "Quinta Camacho"],
  "santa-fe": ["La Macarena", "Las Nieves", "Las Cruces", "Germania"],
  "san-cristobal": ["San Blas", "Los Libertadores", "Sosiego", "20 de Julio"],
  usme: ["Usme centro", "Danubio", "La Fiscala", "Santa Librada"],
  tunjuelito: ["Tunjuelito", "Venecia", "San Carlos", "Isla del Sol"],
  bosa: ["Bosa Centro", "El Porvenir", "Bosa Nova", "San Bernardino"],
  kennedy: ["Castilla", "Timiza", "Patio Bonito", "Carvajal"],
  fontibon: ["Fontibón centro", "Modelia", "Hayuelos", "Capellanía"],
  engativa: ["Engativá centro", "Santa Cecilia", "Boyacá Real", "Garcés Navas"],
  suba: ["Suba centro", "Niza", "La Gaitana", "Prado Veraniego"],
  "barrios-unidos": ["Siete de Agosto", "Los Alcázares", "Río Negro", "Doce de Octubre"],
  teusaquillo: ["La Soledad", "Teusaquillo", "Galerías", "Park Way"],
  "los-martires": ["Santa Fe", "La Favorita", "Ricaurte", "Eduardo Santos"],
  "antonio-narino": ["Restrepo", "Ciudad Jardín", "Santander", "Villa Mayor"],
  "puente-aranda": ["Puente Aranda", "Zona Industrial", "Pensilvania", "Salazar Gómez"],
  "la-candelaria": ["La Candelaria centro", "Egipto", "Belén", "Las Aguas"],
  "rafael-uribe-uribe": ["Quiroga", "Marruecos", "San José", "Molinos"],
  "ciudad-bolivar": ["Lucero", "Ismael Perdomo", "San Francisco", "Arborizadora"],
  sumapaz: ["San Juan de Sumapaz", "Nazareth", "Betania", "La Unión"],
};

/** Localidades con más demanda: se priorizan en enlaces y en el pie. */
export const LOCALIDADES_PRIORITARIAS: LocalidadSlug[] = ["suba", "kennedy", "engativa", "bosa", "usaquen", "ciudad-bolivar", "fontibon", "chapinero", "teusaquillo", "barrios-unidos"];

/** Centro aproximado de cada localidad (lat, lng): sirve para sugerir «los más cercanos» con la ubicación del navegador. */
export const CENTROS_LOCALIDADES: Record<LocalidadSlug, [number, number]> = {
  usaquen: [4.7, -74.03], chapinero: [4.653, -74.062], "santa-fe": [4.6, -74.06], "san-cristobal": [4.56, -74.09], usme: [4.48, -74.12],
  tunjuelito: [4.57, -74.13], bosa: [4.6, -74.19], kennedy: [4.63, -74.15], fontibon: [4.68, -74.145], engativa: [4.7, -74.11],
  suba: [4.74, -74.09], "barrios-unidos": [4.67, -74.08], teusaquillo: [4.64, -74.08], "los-martires": [4.61, -74.09], "antonio-narino": [4.59, -74.1],
  "puente-aranda": [4.62, -74.12], "la-candelaria": [4.597, -74.073], "rafael-uribe-uribe": [4.57, -74.11], "ciudad-bolivar": [4.51, -74.15], sumapaz: [4.0, -74.2],
};

/** Ciudades donde se inscriben proveedores. Bogotá es la principal (Home, SEO); Cartagena solo inscribe y se busca (1 dic 2026). */
export const CIUDADES = {
  bogota: { nombre: "Bogotá", todo: "Todo Bogotá" },
  cartagena: { nombre: "Cartagena", todo: "Toda Cartagena" },
} as const;

export type Ciudad = keyof typeof CIUDADES;

/** Zonas de Cartagena por barrios conocidos (no por sus 3 localidades oficiales). Números desde 101 para ordenarlas después de Bogotá. */
export const ZONAS_CARTAGENA = [
  { numero: 101, nombre: "Centro Histórico, San Diego y Getsemaní", slug: "cartagena-centro-historico" },
  { numero: 102, nombre: "Bocagrande, Castillogrande y El Laguito", slug: "cartagena-bocagrande" },
  { numero: 103, nombre: "Manga", slug: "cartagena-manga" },
  { numero: 104, nombre: "Pie de la Popa, Torices y Lo Amador", slug: "cartagena-pie-de-la-popa" },
  { numero: 105, nombre: "Crespo", slug: "cartagena-crespo" },
  { numero: 106, nombre: "Marbella y Cabrero", slug: "cartagena-marbella" },
  { numero: 107, nombre: "Zona Norte (La Boquilla, Serena del Mar, Barcelona de Indias)", slug: "cartagena-zona-norte" },
  { numero: 108, nombre: "El Bosque y Alto Bosque", slug: "cartagena-el-bosque" },
  { numero: 109, nombre: "Los Alpes, Amberes y España", slug: "cartagena-los-alpes" },
  { numero: 110, nombre: "Olaya Herrera y La Esperanza", slug: "cartagena-olaya-herrera" },
  { numero: 111, nombre: "El Recreo, San Fernando y Los Corales", slug: "cartagena-el-recreo" },
  { numero: 112, nombre: "Blas de Lezo, El Socorro y Ternera", slug: "cartagena-blas-de-lezo" },
  { numero: 113, nombre: "Mamonal y Pasacaballos", slug: "cartagena-mamonal" },
  { numero: 114, nombre: "Turbaco", slug: "cartagena-turbaco" },
] as const;

/** Ciudad de una localidad o zona por su slug (las de Cartagena empiezan por «cartagena-»). */
export function ciudadDeLocalidad(slug: string): Ciudad {
  return slug.startsWith("cartagena-") ? "cartagena" : "bogota";
}

/** Ciudad principal de un proveedor según sus zonas: la que más zonas tiene (Bogotá si no tiene ninguna o empatan). */
export function ciudadPrincipal(ciudades: readonly Ciudad[]): Ciudad {
  const cartagena = ciudades.filter((c) => c === "cartagena").length;
  return cartagena > ciudades.length - cartagena ? "cartagena" : "bogota";
}
