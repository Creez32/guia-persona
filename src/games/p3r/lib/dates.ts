import type { DayKey } from "../data/types";

// El año del juego va de abril 2009 a marzo 2010.
export const WD = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"] as const;
export const WD_SHORT = ["D", "L", "M", "X", "J", "V", "S"] as const;
export const MONTHS: [number, string][] = [
  [4, "Abril"], [5, "Mayo"], [6, "Junio"], [7, "Julio"], [8, "Agosto"], [9, "Septiembre"],
  [10, "Octubre"], [11, "Noviembre"], [12, "Diciembre"], [1, "Enero"], [2, "Febrero"], [3, "Marzo"],
];
export const FIRST: DayKey = "4/7";
export const LAST: DayKey = "3/5";

export const monthName = (m: number) => MONTHS.find(x => x[0] === m)?.[1] ?? "";
export const yearOf = (month: number) => (month >= 4 ? 2009 : 2010);

export function toDate(key: string): Date {
  const [m, d] = key.split("/").map(Number);
  return new Date(yearOf(m), m - 1, d);
}
export const keyOf = (dt: Date) => `${dt.getMonth() + 1}/${dt.getDate()}` as DayKey;
export const inRange = (key: string) => toDate(key) >= toDate(FIRST) && toDate(key) <= toDate(LAST);
export function addDays(key: string, n: number): DayKey {
  const d = toDate(key);
  d.setDate(d.getDate() + n);
  return keyOf(d);
}
/** Diferencia en días (b - a). */
export const daysBetween = (a: string, b: string) => Math.round((toDate(b).getTime() - toDate(a).getTime()) / 864e5);

// En la URL "4/8" se escribe "4-8" (la barra rompería la ruta).
export const slug = (key: string) => key.replace("/", "-");
export const unslug = (s: string) => s.replace("-", "/") as DayKey;
/** "4/8" → "8/4" (formato día/mes para leer en español). */
export const shortDate = (k: string) => { const [m, d] = k.split("/"); return `${d}/${m}`; };
/** Para <input type="date">. */
export function toIso(k: string) {
  const d = toDate(k);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
