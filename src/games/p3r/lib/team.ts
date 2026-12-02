// =========================================================
// Mi equipo: cobertura de ATAQUE y de DEFENSA contra un enemigo o un bloque (lógica pura).
//
// - Ataque: ¿alguna Persona tiene una habilidad ELEGIDA del elemento al que el enemigo es débil?
//   Solo cuentan las habilidades que el jugador eligió (las que de verdad tiene), nunca las que "podría".
// - Defensa: por cada elemento con el que ataca el enemigo, ¿alguna Persona lo resiste/anula/absorbe/refleja?
//   (el protagonista puede cambiar de Persona en la pelea, así que alcanza con que una aguante).
// Ataque y defensa se juzgan por separado.
//
// Sin React ni imports de datos: los tests corren con `node --test`. Por eso importa "./aff.ts" con extensión.
// =========================================================
import type { SkillData } from "../data/types";
import { affOf, DANGER, type Aff } from "./aff.ts";

export const MAX_TEAM = 12;
export const MAX_SKILLS = 8;

export interface TeamMember { name: string; skills: string[] }

/** código de elemento del repo -> índice en los arreglos de afinidad de la hoja */
export const EL_INDEX: Record<string, number> = { sla: 0, str: 1, pie: 2, fir: 3, ice: 4, ele: 5, win: 6, lig: 7, dar: 8 };

const SAFE: Aff[] = ["res", ...DANGER];

/**
 * Afinidad para la historia principal: solo la primera línea de la celda.
 * La hoja agrega abajo notas de otros modos ("-" y, en otra línea, "Weak (Aigis EP)"), que acá no cuentan.
 */
const mainAff = (v: string | undefined) => affOf(String(v ?? "").split(/\r?\n/)[0]);

/** Las que aprende hasta su nivel base (iniciales incluidas), sin ataques de fusión. Máximo 8. */
export function defaultSkills(d: SkillData, persona: string, baseLvl: number): string[] {
  return (d.personas[persona] ?? [])
    .filter(([name, lvl]) => lvl >= 0 && lvl <= baseLvl && d.skills[name]?.el !== "spe")
    .map(([name]) => name)
    .slice(0, MAX_SKILLS);
}

export function addMember(team: TeamMember[], m: TeamMember): TeamMember[] {
  if (team.length >= MAX_TEAM || team.some(t => t.name === m.name)) return team;
  return [...team, { name: m.name, skills: m.skills.slice(0, MAX_SKILLS) }];
}

/** Lo que venga de localStorage: se queda solo con miembros válidos, sin repetir, recortado a 12 y 8. */
export function sanitizeTeam(raw: unknown, valid: (name: string) => boolean): TeamMember[] {
  if (!Array.isArray(raw)) return [];
  let team: TeamMember[] = [];
  for (const x of raw) {
    if (!x || typeof x !== "object") continue;
    const { name, skills } = x as { name?: unknown; skills?: unknown };
    if (typeof name !== "string" || !valid(name)) continue;
    const list = Array.isArray(skills) ? skills.filter((s): s is string => typeof s === "string") : [];
    team = addMember(team, { name, skills: [...new Set(list)] });
  }
  return team;
}

/** Elementos de ataque de las habilidades elegidas: índices 0–8 y si tiene Todopoderoso. */
export function attackEls(d: SkillData, m: TeamMember): { idx: number[]; almighty: boolean } {
  const els = m.skills.map(s => d.skills[s]?.el);
  return {
    idx: [...new Set(els.filter((e): e is string => !!e && e in EL_INDEX).map(e => EL_INDEX[e]))].sort((a, b) => a - b),
    almighty: els.includes("alm"),
  };
}

export interface AttackReport {
  weak: { el: number; by: string[] }[];
  risky: { el: number; by: string[] }[];
  almightyBy: string[];
  status: "covered" | "uncovered" | "noWeak";
}

export function attackReport(d: SkillData, team: TeamMember[], enemyAff: string[]): AttackReport {
  const els = team.map(m => ({ name: m.name, ...attackEls(d, m) }));
  const by = (i: number) => els.filter(e => e.idx.includes(i)).map(e => e.name);
  const affs = enemyAff.map(mainAff);
  const weak = affs.flatMap((a, el) => (a === "weak" ? [{ el, by: by(el) }] : []));
  const risky = affs.flatMap((a, el) => (a && DANGER.includes(a) && by(el).length ? [{ el, by: by(el) }] : []));
  const status = !weak.length ? "noWeak" : weak.some(w => w.by.length) ? "covered" : "uncovered";
  return { weak, risky, almightyBy: els.filter(e => e.almighty).map(e => e.name), status };
}

export interface DefenseReport {
  rows: { el: number; personas: { name: string; aff: Aff | null }[]; safe: boolean }[];
  almighty: boolean;
  /** almightyOnly: solo ataca con Todopoderoso (nadie lo resiste, no hay nada que cubrir). */
  status: "covered" | "exposed" | "noData" | "almightyOnly";
}

export function defenseReport(team: TeamMember[], personaAff: (name: string) => string[], enemyEls: string[] | null): DefenseReport {
  if (!enemyEls) return { rows: [], almighty: false, status: "noData" };
  const rows = enemyEls.filter(e => e in EL_INDEX).map(e => EL_INDEX[e]).sort((a, b) => a - b).map(el => {
    const personas = team.map(m => ({ name: m.name, aff: affOf(personaAff(m.name)[el]) }));
    return { el, personas, safe: personas.some(p => !!p.aff && SAFE.includes(p.aff)) };
  });
  const almighty = enemyEls.includes("alm");
  const status = !rows.length && almighty ? "almightyOnly" : rows.every(r => r.safe) ? "covered" : "exposed";
  return { rows, almighty, status };
}

export interface BlockSummary {
  withWeak: number;
  covered: number;
  uncovered: string[];
  noWeak: string[];
  dangerous: { el: number; weakCount: number }[];
}

export function blockSummary(d: SkillData, team: TeamMember[], personaAff: (name: string) => string[],
  enemies: { name: string; aff: string[]; els: string[] | null }[]): BlockSummary {
  const s: BlockSummary = { withWeak: 0, covered: 0, uncovered: [], noWeak: [], dangerous: [] };
  const attackSet = new Set<string>();
  for (const e of enemies) {
    const r = attackReport(d, team, e.aff);
    if (r.status === "noWeak") s.noWeak.push(e.name);
    else {
      s.withWeak++;
      if (r.status === "covered") s.covered++;
      else s.uncovered.push(e.name);
    }
    for (const el of e.els ?? []) attackSet.add(el);
  }
  s.dangerous = defenseReport(team, personaAff, [...attackSet]).rows.filter(r => !r.safe)
    .map(r => ({ el: r.el, weakCount: r.personas.filter(p => p.aff === "weak").length }));
  return s;
}
