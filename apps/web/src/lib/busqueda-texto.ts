/**
 * P2 · Búsqueda en lenguaje natural (es-CO) para /proveedores.
 * Normaliza (minúsculas, sin tildes), quita stop words, tokeniza, expande sinónimos locales + `SINONIMOS_POR_OFICIO`.
 * Sin backend nuevo ni FULLTEXT: `LIKE %token%` OR por token con scoring por campo.
 */
import { SINONIMOS_POR_OFICIO } from "@las3b/shared";

export const STOP_WORDS_ES = new Set([
  "de", "del", "la", "las", "el", "los", "para", "por", "en", "un", "una", "y", "con", "a",
  // Conectores cotidianos extra; requisito mínimo cubierto arriba.
  "al", "lo", "que", "o", "u", "me", "mi", "tu", "su", "sus", "mi", "necesito", "quiero", "busco", "buscar",
]);

export function normalizarTexto(texto: string): string {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

export function tokensBase(q: string): string[] {
  return normalizarTexto(q)
    .replace(/[^a-z0-9\s]+/g, " ")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOP_WORDS_ES.has(t));
}

const gruposSinonimos: string[][] = [
  ["aseo", "limpieza", "domestica", "domestico", "desinfeccion", "limpiadora", "limpiador", "aseadora", "aseador"],
  ["apartamento", "casa", "hogar", "oficina", "apartaestudio", "local"],
  ["plomero", "plomeria", "tuberia", "tuberias", "fuga", "fugas", "caneria", "canerias", "canieria", "cañeria"],
  ["persianas", "persiana", "cortinas", "cortina", "cortinas-y-persianas"],
  ["electrico", "electrica", "electricista", "electricidad", "electrisista", "luz", "toma", "tomas", "interruptor", "interruptores"],
  ["masaje", "masajes", "fisioterapia", "fisioterapeuta", "terapia", "rehabilitacion"],
  ["pintor", "pintura", "pintar", "acabados", "estuco", "resanes", "fachada", "fachadas", "drywall"],
  ["mensajeria", "mensajero", "encomienda", "encomiendas", "paquete", "paquetes", "documentos", "domicilio", "domicilios"],
];

const SINONIMOS_TOKEN = new Map<string, Set<string>>();
function conectar(a: string, b: string) {
  const na = normalizarTexto(a);
  const nb = normalizarTexto(b);
  if (!na || !nb || na === nb) return;
  if (!SINONIMOS_TOKEN.has(na)) SINONIMOS_TOKEN.set(na, new Set());
  if (!SINONIMOS_TOKEN.has(nb)) SINONIMOS_TOKEN.set(nb, new Set());
  SINONIMOS_TOKEN.get(na)!.add(nb);
  SINONIMOS_TOKEN.get(nb)!.add(na);
}

for (const grupo of gruposSinonimos) {
  for (const a of grupo) for (const b of grupo) conectar(a, b);
}

for (const [slug, terminos] of Object.entries(SINONIMOS_POR_OFICIO)) {
  const oficio = normalizarTexto(slug.replace(/-/g, " "));
  const nombreOficio = oficio.split(" ")[0] ?? "";
  for (const t of terminos) {
    const termino = normalizarTexto(t);
    if (!termino || termino.includes(" ")) continue;
    conectar(nombreOficio, termino);
  }
}

export function sinonimosToken(token: string): string[] { return [...(SINONIMOS_TOKEN.get(normalizarTexto(token)) ?? new Set<string>())]; }

/** Consulta original → tokens base + sinónimos equivalentes. Sin stop words. Conserva orden, quita duplicados. */
export function expandirTokens(q: string): string[] {
  const base = tokensBase(q);
  const out: string[] = [];
  for (const t of base) {
    out.push(t);
    out.push(...sinonimosToken(t));
  }
  return [...new Set(out.filter(Boolean))];
}

/** Tokens base para highlighting/match-first, sin expandir. */
export function queryTokens(q: string): string[] { return tokensBase(q); }

/** `%token%`. */
export function patronLike(token: string): string { return `%${normalizarTexto(token).replace(/[%_]/g, "")}%`; }
