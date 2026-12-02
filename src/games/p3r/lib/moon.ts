import { calendar } from "../data/calendar";
import { toDate } from "./dates";

export const FULL_MOONS = new Set(Object.keys(calendar).filter(k => calendar[k].fullMoon));
const REF_FULL = new Date(2009, 3, 9).getTime();

/** 0 = luna nueva, 0.5 = llena. Ciclo sinódico de 29,53 días a partir de una luna llena conocida. */
export function moonAge(key: string) {
  if (FULL_MOONS.has(key)) return 0.5;
  const days = (toDate(key).getTime() - REF_FULL) / 864e5;
  return (((days / 29.53 + 0.5) % 1) + 1) % 1;
}

export function moonLabel(key: string) {
  if (FULL_MOONS.has(key)) return "Luna llena";
  const a = moonAge(key);
  if (a < 0.04 || a > 0.96) return "Luna nueva";
  if (a < 0.22) return "Creciente";
  if (a < 0.29) return "Cuarto creciente";
  if (a < 0.47) return "Gibosa creciente";
  if (a < 0.53) return "Casi llena";
  if (a < 0.71) return "Gibosa menguante";
  if (a < 0.79) return "Cuarto menguante";
  return "Menguante";
}

/** Path SVG de la parte iluminada (círculo de radio 50 en 0..100). */
export function moonPath(key: string) {
  const age = moonAge(key);
  const f = (1 - Math.cos(2 * Math.PI * age)) / 2; // fracción iluminada
  const waxing = age < 0.5;
  const r = 50, rx = Math.abs(1 - 2 * f) * r;
  const outer = waxing ? 1 : 0;
  const term = waxing ? (f < 0.5 ? 0 : 1) : (f < 0.5 ? 1 : 0);
  return `M50,0 A${r},${r} 0 0 ${outer} 50,100 A${rx},${r} 0 0 ${term} 50,0Z`;
}
