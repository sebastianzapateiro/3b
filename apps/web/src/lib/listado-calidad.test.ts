import { describe, expect, it } from "vitest";
import {
  compararServiciosPorCalidad,
  deduplicarPorProveedor,
  nivelConfianza,
  coincideContexto,
  conTarifaClara,
  ordenarProveedoresPorCalidad,
  ordenarServiciosPorCalidad,
  prepararListadoServicios,
  puntuacionReputacion,
  type CalidadProveedor,
  type ServicioCalidad,
} from "@/lib/listado-calidad";

/**
 * Guardias del ranking por calidad (P2, CU-01): la calidad del perfil manda sobre el volumen de
 * servicios; una sola tarjeta por proveedor; la tarifa clara y la coincidencia contextual desempatan.
 */

const calidad = (parcial: Partial<CalidadProveedor> = {}): CalidadProveedor => ({
  verificado: false,
  conFotoReal: false,
  promedio: 0,
  totalResenas: 0,
  descripcion: null,
  completitud: 0,
  ...parcial,
});

const PERFIL_ALTO = calidad({ verificado: true, conFotoReal: true, promedio: 4.9, totalResenas: 20, descripcion: "Perfil completo", completitud: 100 });
const PERFIL_BAJO = calidad({ verificado: false, conFotoReal: false, promedio: 0, totalResenas: 0, descripcion: null, completitud: 20 });

type ServicioPrueba = ServicioCalidad & { serviciosMas?: number };
type EntradaServicio = {
  id?: number;
  nombre?: string;
  descripcion?: string | null;
  oficio?: string | null;
  precioDesde?: number | null;
  proveedor?: Partial<CalidadProveedor> & { slug?: string };
};

let secuencia = 0;
function servicio(parcial: EntradaServicio = {}): ServicioPrueba {
  const { proveedor, ...resto } = parcial;
  secuencia += 1;
  return {
    id: resto.id ?? secuencia,
    nombre: resto.nombre ?? "Servicio de ejemplo",
    descripcion: resto.descripcion ?? null,
    oficio: resto.oficio ?? "Plomería",
    precioDesde: resto.precioDesde ?? null,
    proveedor: { slug: proveedor?.slug ?? `p-${secuencia}`, ...calidad(proveedor) },
  };
}

describe("señales de calidad del proveedor", () => {
  it("nivelConfianza suma 2 por verificado y 1 por foto real", () => {
    expect(nivelConfianza(calidad({ verificado: true, conFotoReal: true }))).toBe(3);
    expect(nivelConfianza(calidad({ verificado: true }))).toBe(2);
    expect(nivelConfianza(calidad({ conFotoReal: true }))).toBe(1);
    expect(nivelConfianza(calidad())).toBe(0);
  });

  it("conTarifaClara solo acepta números positivos y finitos", () => {
    expect(conTarifaClara(80_000)).toBe(true);
    expect(conTarifaClara(0)).toBe(false);
    expect(conTarifaClara(-1)).toBe(false);
    expect(conTarifaClara(null)).toBe(false);
    expect(conTarifaClara(undefined)).toBe(false);
    expect(conTarifaClara(Number.NaN)).toBe(false);
  });

  it("puntuacionReputacion crece con calificación, reseñas y textos", () => {
    const base = puntuacionReputacion(PERFIL_BAJO);
    const conResenas = puntuacionReputacion(calidad({ promedio: 5, totalResenas: 20 }));
    const conTextos = puntuacionReputacion(calidad({ promedio: 5, totalResenas: 20, descripcion: "Hola" }), "Detalle del servicio");
    expect(conResenas).toBeGreaterThan(base);
    expect(conTextos).toBeGreaterThan(conResenas);
    // Las reseñas se topan en 20 (40 puntos): más reseñas no sigue sumando.
    const muchas = puntuacionReputacion(calidad({ promedio: 5, totalResenas: 99 }));
    const veinte = puntuacionReputacion(calidad({ promedio: 5, totalResenas: 20 }));
    expect(muchas).toBe(veinte);
  });
});

describe("compararServiciosPorCalidad", () => {
  it("un perfil verificado y con foto gana aunque el otro tenga precio y más servicios", () => {
    const alto = servicio({ id: 1, precioDesde: null, proveedor: { slug: "alto", ...PERFIL_ALTO } });
    const bajo = servicio({ id: 2, precioDesde: 50_000, proveedor: { slug: "bajo", ...PERFIL_BAJO } });
    expect(compararServiciosPorCalidad(alto, bajo)).toBeLessThan(0);
    expect(compararServiciosPorCalidad(bajo, alto)).toBeGreaterThan(0);
  });

  it("con igual confianza, la tarifa numérica publicada va antes que «a convenir»", () => {
    const conPrecio = servicio({ id: 1, precioDesde: 80_000, proveedor: { slug: "a", ...PERFIL_ALTO } });
    const sinPrecio = servicio({ id: 2, precioDesde: null, proveedor: { slug: "b", ...PERFIL_ALTO } });
    expect(compararServiciosPorCalidad(conPrecio, sinPrecio)).toBeLessThan(0);
  });

  it("con igual calidad y precio, gana el servicio que coincide con la búsqueda", () => {
    const ctx = { q: "grifos" };
    const match = servicio({ id: 1, nombre: "Cambio de grifos", precioDesde: 80_000, proveedor: { slug: "a", ...PERFIL_ALTO } });
    const otro = servicio({ id: 2, nombre: "Pintura de muros", oficio: "Pintura", precioDesde: 80_000, proveedor: { slug: "b", ...PERFIL_ALTO } });
    expect(compararServiciosPorCalidad(match, otro, ctx)).toBeLessThan(0);
    expect(coincideContexto(match, ctx)).toBe(true);
    expect(coincideContexto(otro, ctx)).toBe(false);
  });

  it("sin contexto no hay coincidencia que cuente", () => {
    expect(coincideContexto(servicio(), undefined)).toBe(false);
    expect(coincideContexto(servicio(), {})).toBe(false);
  });

  it("ordena sin mutar la lista original", () => {
    const bajo = servicio({ id: 1, proveedor: { slug: "bajo", ...PERFIL_BAJO } });
    const alto = servicio({ id: 2, proveedor: { slug: "alto", ...PERFIL_ALTO } });
    const entrada = [bajo, alto];
    const ordenada = ordenarServiciosPorCalidad(entrada);
    expect(ordenada[0]!.id).toBe(2);
    expect(entrada[0]!.id).toBe(1);
  });
});

describe("ordenarProveedoresPorCalidad", () => {
  it("usa la función de calidad provista y deja arriba al mejor perfil", () => {
    const proveedores = [
      { slug: "nuevo", completitud: 10 },
      { slug: "top", completitud: 100 },
    ];
    const calidadDe = (p: { slug: string; completitud: number }): CalidadProveedor =>
      p.slug === "top" ? PERFIL_ALTO : PERFIL_BAJO;
    const ordenados = ordenarProveedoresPorCalidad(proveedores, calidadDe);
    expect(ordenados.map((p) => p.slug)).toEqual(["top", "nuevo"]);
  });
});

describe("deduplicarPorProveedor", () => {
  it("deja una tarjeta por proveedor y cuenta sus otros servicios", () => {
    const x1 = servicio({ id: 1, proveedor: { slug: "x" } });
    const y1 = servicio({ id: 2, proveedor: { slug: "y" } });
    const x2 = servicio({ id: 3, proveedor: { slug: "x" } });
    const x3 = servicio({ id: 4, proveedor: { slug: "x" } });
    const salida = deduplicarPorProveedor([x1, y1, x2, x3]);
    expect(salida.map((s) => s.proveedor.slug)).toEqual(["x", "y"]);
    expect(salida[0]!.serviciosMas).toBe(2);
    expect(salida[1]!.serviciosMas).toBe(0);
    // No muta el objeto original.
    expect(x1.serviciosMas).toBeUndefined();
  });

  it("prepararListadoServicios ordena por calidad y luego agrupa", () => {
    // El proveedor débil aparece primero en el arreglo original con dos servicios.
    const debil1 = servicio({ id: 1, precioDesde: 10_000, proveedor: { slug: "debil", ...PERFIL_BAJO } });
    const debil2 = servicio({ id: 2, precioDesde: 12_000, proveedor: { slug: "debil", ...PERFIL_BAJO } });
    const fuerte = servicio({ id: 3, precioDesde: null, proveedor: { slug: "fuerte", ...PERFIL_ALTO } });
    const salida = prepararListadoServicios([debil1, debil2, fuerte]);
    expect(salida).toHaveLength(2);
    expect(salida[0]!.proveedor.slug).toBe("fuerte");
    expect(salida[1]!.proveedor.slug).toBe("debil");
    expect(salida[1]!.serviciosMas).toBe(1);
  });
});
