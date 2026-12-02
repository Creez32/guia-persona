// =========================================================
// Jefes de historia por luna llena.
// La hoja de Zirth los lista en orden cronológico; acá los agrupamos por fecha.
// OJO: la asignación sale del orden de la historia (no de la hoja). Si algo no coincide,
// se corrige solo en BOSS_MOON.
// =========================================================
import { excel } from "../data/excel";
import { daysBetween, toDate } from "./dates";
import { FULL_MOONS } from "./moon";

/** índice en excel.storyBosses → luna llena en la que se pelea */
const BOSS_MOON: Record<number, string> = {
  0: "5/9",
  1: "6/8", 2: "6/8",
  3: "7/7", 4: "7/7",
  5: "8/6", 6: "8/6", 7: "8/6",
  8: "9/5",
  9: "10/4", 10: "10/4",
  11: "11/3", 12: "11/3", 13: "11/3", 14: "11/3", 15: "11/3", 16: "11/3", 17: "11/3", 18: "11/3", 19: "11/3", 20: "11/3",
  // 21 (Chidori): no es una luna llena; queda sin fecha.
};

export const bossMoon = (i: number) => BOSS_MOON[i] ?? null;

export interface MoonFight { day: string; daysLeft: number; bosses: { index: number; name: string; aff: string[] }[] }

/** Próxima luna llena (incluye hoy) y sus jefes. */
export function nextMoonFight(current: string): MoonFight | null {
  const day = [...FULL_MOONS].filter(k => daysBetween(current, k) >= 0)
    .sort((a, b) => toDate(a).getTime() - toDate(b).getTime())[0];
  if (!day) return null;
  const bosses = excel.storyBosses.map((b, index) => ({ index, name: b.name, aff: b.aff })).filter(b => BOSS_MOON[b.index] === day);
  return { day, daysLeft: daysBetween(current, day), bosses };
}
