// =========================================================
// Fusión de Personas (fusión normal de 2).
// Regla estándar de la saga, validada contra las 145 recetas de la guía DLC:
//   · Arcanos distintos: Arcano = tabla de fusión; nivel = ⌊(A + B) / 2⌋ + 1;
//     resultado = la primera Persona de ese Arcano con nivel base ≥ ese valor.
//   · Mismo Arcano: la Persona de ese Arcano con mayor nivel ≤ ese valor, sin contar a las dos ingredientes.
// Con las DLC incluidas acierta 132/145; las diferencias son fusiones especiales (Shiva, Messiah,
// Satan, Chi You…) o huecos de la tabla. Por eso la app avisa que es un cálculo "de fusión normal".
// =========================================================
import { excel } from "../data/excel";
import type { PersonaEntry } from "../data/types";

const SHORT: Record<string, string> = {
  Fool: "Fool", Magi: "Magician", Prie: "Priestess", Empr: "Empress", Empe: "Emperor", Hier: "Hierophant", Love: "Lovers",
  Char: "Chariot", Just: "Justice", Herm: "Hermit", Fort: "Fortune", Stre: "Strength", Hang: "Hanged Man", Deat: "Death",
  Temp: "Temperance", Devi: "Devil", Towe: "Tower", Star: "Star", Moon: "Moon", Sun: "Sun", Judg: "Judgement", Aeon: "Aeon",
};
/** "Magi", "Hanged"… → nombre completo del Arcano. */
export const arcLong = (s: string) => SHORT[String(s).slice(0, 4)] ?? s;

export interface Persona extends PersonaEntry { arc: string }
export const PERSONAS: Persona[] = excel.personas.map(p => ({ ...p, arc: arcLong(p.arcana) })).sort((a, b) => a.lvl - b.lvl);
export const personaByName = new Map(PERSONAS.map(p => [p.name, p]));
/** Arcanos en el orden del tarot (el de la tabla de fusión). */
export const ARCANA_ORDER = excel.fusionCols.map(arcLong);

const COLS = ARCANA_ORDER;
const CHART: Record<string, string[]> = Object.fromEntries(Object.entries(excel.fusionChart).map(([k, row]) => [arcLong(k), row.map(arcLong)]));

/** Arcano que sale de fusionar dos Arcanos ("" si la tabla no tiene resultado). */
export const fuseArcana = (a: string, b: string) => (a === b ? a : CHART[a]?.[COLS.indexOf(b)] ?? "");

/** Pares de Arcanos que dan como resultado `arc` (sin repetir A+B / B+A). */
export function arcanaPairsFor(arc: string) {
  const out: [string, string][] = [];
  COLS.forEach((a, i) => COLS.slice(i + 1).forEach(b => { if (fuseArcana(a, b) === arc) out.push([a, b]); }));
  return out;
}

export interface FusionResult {
  result: Persona | null;
  arcana: string;
  level: number;      // nivel objetivo: ⌊(A+B)/2⌋ + 1
  same: boolean;      // mismo Arcano
  reason?: string;
}

export function fuse(a: Persona, b: Persona, includeDlc = true): FusionResult {
  const same = a.arc === b.arc;
  const arcana = fuseArcana(a.arc, b.arc);
  const level = Math.floor((a.lvl + b.lvl) / 2) + 1;
  if (!arcana) return { result: null, arcana: "", level, same, reason: "La tabla de fusión no tiene resultado para estos Arcanos." };
  const pool = PERSONAS.filter(p => p.arc === arcana && (includeDlc || !p.dlc));
  if (same) {
    const c = pool.filter(p => p.name !== a.name && p.name !== b.name && p.lvl <= level);
    return { result: c[c.length - 1] ?? null, arcana, level, same, reason: c.length ? undefined : "No hay una Persona de este Arcano por debajo de ese nivel." };
  }
  const r = pool.find(p => p.lvl >= level) ?? null;
  return { result: r, arcana, level, same, reason: r ? undefined : "Ninguna Persona de ese Arcano llega a ese nivel." };
}

export interface Recipe { a: Persona; b: Persona; maxLvl: number }

/** Todas las parejas que dan `target` (prueba las 194 × 194 combinaciones; tarda milisegundos). */
export function recipesFor(target: Persona, includeDlc = true, ingredientDlc = true): Recipe[] {
  const out: Recipe[] = [];
  const list = PERSONAS.filter(p => p.name !== target.name && (ingredientDlc || !p.dlc));
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j];
    if (fuse(a, b, includeDlc).result?.name === target.name) out.push({ a, b, maxLvl: Math.max(a.lvl, b.lvl) });
  }
  return out.sort((x, y) => x.maxLvl - y.maxLvl || x.a.lvl + x.b.lvl - (y.a.lvl + y.b.lvl));
}
