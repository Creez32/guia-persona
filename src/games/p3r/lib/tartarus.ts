// =========================================================
// Tartarus: bloques, en qué piso va la ruta cada día y estado de los desaparecidos.
// =========================================================
import { calendar } from "../data/calendar";
import type { LostPerson } from "../data/types";
import { daysBetween, toDate } from "./dates";

export interface Block { name: string; from: number; to: number; color: string }

// Rangos de pisos (coinciden con los pisos de los guardianes de la hoja de Zirth).
export const BLOCKS: Block[] = [
  { name: "Thebel", from: 1, to: 22, color: "#7fb7ff" },
  { name: "Arqa", from: 23, to: 64, color: "#9d8bff" },
  { name: "Yabbashah", from: 65, to: 113, color: "#5fd4c8" },
  { name: "Tziah", from: 114, to: 172, color: "#ffc35c" },
  { name: "Harabah", from: 173, to: 226, color: "#ff7f9e" },
  { name: "Adamah", from: 227, to: 264, color: "#c9d6ff" },
];
export const blockIndex = (name: string) => BLOCKS.findIndex(b => b.name === name);
export const blockOfFloor = (floor: number) => BLOCKS.find(b => floor >= b.from && floor <= b.to) ?? null;

/** Hitos "piso N" de la Hora Oscura, ordenados por fecha. Se calcula una vez. */
const FLOOR_MILESTONES: { day: string; floor: number }[] = Object.entries(calendar)
  .flatMap(([day, e]) => [...(e.dark ?? []).join(" ").matchAll(/piso\s+(\d+)/gi)].map(m => ({ day, floor: Number(m[1]) })))
  .sort((a, b) => toDate(a.day).getTime() - toDate(b.day).getTime());

const TARTARUS_OPENS = "4/20"; // tutorial

/**
 * Piso al que llegó la ruta ANTES de tu día actual (el máximo alcanzado hasta ahí).
 * Algunos hitos son rescates en pisos más bajos, por eso usamos el máximo y no el último.
 */
export function routeFloor(current: string): { floor: number; block: Block } | null {
  const cur = toDate(current).getTime();
  if (cur < toDate(TARTARUS_OPENS).getTime()) return null;
  const reached = FLOOR_MILESTONES.filter(m => toDate(m.day).getTime() < cur).map(m => m.floor);
  const floor = reached.length ? Math.max(...reached) : 2;
  return { floor, block: blockOfFloor(floor) ?? BLOCKS[0] };
}

// ---------- Desaparecidos ----------
export type LostStatus = "rescued" | "urgent" | "active" | "future" | "expired";
export interface LostInfo { status: LostStatus; daysLeft: number; daysUntil: number; routeDay: string | null }

/** Día en que la ruta hace el rescate: dentro de la ventana, una Hora Oscura que hable de desaparecidos (mejor si nombra su piso). */
function routeRescueDay(p: LostPerson): string | null {
  const from = toDate(p.from).getTime(), until = toDate(p.until).getTime();
  const floor = String(p.floor).replace(/\D/g, "");
  const days = Object.entries(calendar).filter(([k]) => { const t = toDate(k).getTime(); return t >= from && t <= until; })
    .filter(([, e]) => /desaparecid|rescat/i.test((e.dark ?? []).join(" ")))
    .sort((a, b) => toDate(a[0]).getTime() - toDate(b[0]).getTime());
  return (days.find(([, e]) => (e.dark ?? []).join(" ").includes(floor)) ?? days[0])?.[0] ?? null;
}

export function lostInfo(p: LostPerson, current: string, rescued: boolean): LostInfo {
  const daysLeft = daysBetween(current, p.until);
  const daysUntil = daysBetween(current, p.from);
  const status: LostStatus = rescued ? "rescued"
    : daysUntil > 0 ? "future"
    : daysLeft < 0 ? "expired"
    : daysLeft <= 5 ? "urgent" : "active";
  return { status, daysLeft, daysUntil, routeDay: routeRescueDay(p) };
}

/** Primer día en que la ruta llega (o supera) a un piso. Útil para "la ruta llega al guardián el…". */
export function routeReachesFloor(floor: number): string | null {
  return FLOOR_MILESTONES.find(m => m.floor >= floor)?.day ?? null;
}

/** Enemigos que aparecen en TODOS los bloques: no cuentan en la mini torre (no aportan información). */
export const EVERYWHERE = new Set(["Reaper"]);
/** Bloques que una fila "enciende" en la mini torre (vacío para Reaper). */
export const towerBlocks = (name: string, blocks: string[]) => (EVERYWHERE.has(name) ? [] : blocks);
