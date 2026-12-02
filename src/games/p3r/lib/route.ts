// =========================================================
// La ruta al 100%: qué rango tendría que tener cada Social Link en cada fecha.
// Se extrae del calendario: cada "Chariot RK4" significa "ese día el Carro sube a rango 4".
// =========================================================
import { calendar } from "../data/calendar";
import type { Arcana, SocialLink } from "../data/types";
import { ARC_ES } from "./text";
import { toDate } from "./dates";

export interface Milestone { day: string; rank: number }

const ARC_RE = new RegExp(
  `\\b(${Object.keys(ARC_ES).sort((a, b) => b.length - a.length).join("|")})\\s+RK(\\d+)`, "g",
);

/** Arcano → hitos ordenados por fecha. Se calcula una sola vez al cargar el módulo. */
export const ROUTE: Map<Arcana, Milestone[]> = (() => {
  const map = new Map<Arcana, Milestone[]>();
  for (const [day, e] of Object.entries(calendar)) {
    const text = Object.values(e).filter(Array.isArray).flat().join(" ");
    for (const m of text.matchAll(ARC_RE)) {
      const list = map.get(m[1] as Arcana) ?? [];
      // el calendario a veces repite un hito en el mismo día (ej. dos menciones): lo guardamos una vez
      if (!list.some(x => x.day === day && x.rank === Number(m[2]))) list.push({ day, rank: Number(m[2]) });
      map.set(m[1] as Arcana, list);
    }
  }
  for (const list of map.values()) list.sort((a, b) => toDate(a.day).getTime() - toDate(b.day).getTime() || a.rank - b.rank);
  return map;
})();

export type RouteStatus = "max" | "ahead" | "ok" | "behind" | "notyet" | "auto";

export interface RouteInfo {
  /** Rango que la ruta ya alcanzó ANTES de tu día actual. */
  expected: number;
  /** Si hoy la ruta sube este vínculo, a qué rango. */
  today: number | null;
  /** Próximo hito después de hoy. */
  next: Milestone | null;
  /** tu rango - esperado */
  diff: number;
  status: RouteStatus;
}

/** Compara tu rango con la ruta para la fecha `current`. */
export function routeInfo(sl: SocialLink, mine: number, current: string): RouteInfo {
  const list = ROUTE.get(sl.arcana) ?? [];
  const cur = toDate(current).getTime();
  const before = list.filter(m => toDate(m.day).getTime() < cur);
  const expected = before.length ? Math.max(...before.map(m => m.rank)) : 0;
  const todayM = list.filter(m => toDate(m.day).getTime() === cur);
  const today = todayM.length ? Math.max(...todayM.map(m => m.rank)) : null;
  const next = list.find(m => toDate(m.day).getTime() > cur) ?? null;
  const diff = mine - expected;

  let status: RouteStatus;
  if (sl.auto) status = "auto";
  else if (mine >= 10) status = "max";
  else if (expected === 0 && mine === 0) status = "notyet";
  else if (diff > 0) status = "ahead";
  else if (diff < 0) status = "behind";
  else status = "ok";

  return { expected, today, next, diff, status };
}
