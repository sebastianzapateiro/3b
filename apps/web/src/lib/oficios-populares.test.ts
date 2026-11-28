import { describe, expect, it } from "vitest";
import { TODAS_LAS_SUBCATEGORIAS } from "@las3b/shared";
import { oficiosPorPopularidad } from "@/lib/oficios-populares";

describe("Orden de oficios del Home", () => {
  it("incluye todos los oficios del catálogo una sola vez", () => {
    const oficios = oficiosPorPopularidad(new Map());
    expect(oficios).toHaveLength(TODAS_LAS_SUBCATEGORIAS.length);
    expect(new Set(oficios.map((o) => o.sub.slug)).size).toBe(oficios.length);
  });

  it("pone primero al que más proveedores tiene, aunque el otro sea popular", () => {
    const oficios = oficiosPorPopularidad(new Map([["cerrajero", 5], ["electricista", 12]]));
    expect(oficios[0]?.sub.slug).toBe("electricista");
    expect(oficios[1]?.sub.slug).toBe("cerrajero");
  });

  it("sin base prioriza la demanda de Bogotá y luego el alfabeto", () => {
    const oficios = oficiosPorPopularidad(new Map());
    const primerosPopulares = oficios.slice(0, TODAS_LAS_SUBCATEGORIAS.filter((o) => o.sub.popular).length);
    expect(primerosPopulares.every((o) => o.sub.popular)).toBe(true);
    const nombresPopulares = primerosPopulares.map((o) => o.sub.nombre);
    expect(nombresPopulares).toEqual([...nombresPopulares].sort((a, b) => a.localeCompare(b, "es")));
  });
});
