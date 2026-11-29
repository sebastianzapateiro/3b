import { describe, expect, it } from "vitest";
import { CADA_PROMOCION, intercalarPromocion } from "@/lib/promocion-listado";

/** Guardia de la promoción del listado: cada 9 fichas, nunca con menos de 9 resultados. */
describe("promoción del listado de proveedores", () => {
  const promo = (i: number) => `promo-${i}`;

  it("no aparece con menos de 9 fichas", () => {
    const fichas = Array.from({ length: CADA_PROMOCION - 1 }, (_, i) => `ficha-${i}`);
    expect(intercalarPromocion(fichas, promo)).toEqual(fichas);
  });

  it("aparece una vez al completar el primer bloque de 9", () => {
    const fichas = Array.from({ length: CADA_PROMOCION }, (_, i) => `ficha-${i}`);
    const salida = intercalarPromocion(fichas, promo);
    expect(salida).toHaveLength(10);
    expect(salida[9]).toBe("promo-8");
  });

  it("repite la promoción después de cada bloque de 9", () => {
    const fichas = Array.from({ length: CADA_PROMOCION * 2 }, (_, i) => `ficha-${i}`);
    const salida = intercalarPromocion(fichas, promo);
    expect(salida.filter((x) => x.startsWith("promo-"))).toEqual(["promo-8", "promo-17"]);
  });

  it("no agrega una promoción al final si el último bloque está incompleto", () => {
    const fichas = Array.from({ length: CADA_PROMOCION + 1 }, (_, i) => `ficha-${i}`);
    const salida = intercalarPromocion(fichas, promo);
    expect(salida).toHaveLength(CADA_PROMOCION + 2);
    expect(salida.at(-1)).toBe(`ficha-${CADA_PROMOCION}`);
  });
});
