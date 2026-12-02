// =========================================================
// "Ánimo" de un día: qué tan movido es y si tiene una ambientación especial.
// Se calcula solo con los datos del calendario; lo usan la tarjeta del día y el calendario.
// =========================================================
import { calendar } from "../data/calendar";
import { classByDate } from "./socialLinks";
import { toDate } from "./dates";

export type MoodLevel = "calm" | "normal" | "busy" | "intense";
export type MoodSpecial = "battle" | "exam" | "vacation" | null;
export interface Mood { level: MoodLevel; score: number; special: MoodSpecial; label: string }

const RK = /\b(?:Hanged Man|Temperance|Hierophant|Judgement|Magician|Priestess|Strength|Chariot|Empress|Emperor|Fortune|Justice|Lovers|Hermit|Death|Devil|Tower|Star|Moon|Fool|Aeon|Sun)\s+RK\d+/g;

// Semanas de exámenes (coinciden con los "rangos" del calendario) y vacaciones del año escolar.
const EXAM_WEEKS: [string, string][] = [["5/19", "5/22"], ["7/14", "7/17"], ["10/13", "10/16"], ["12/14", "12/18"]];
const VACATIONS: [string, string][] = [["7/21", "8/31"], ["12/24", "1/7"]];
const within = (k: string, [a, b]: [string, string]) => { const t = toDate(k).getTime(); return t >= toDate(a).getTime() && t <= toDate(b).getTime(); };

const LEVEL_LABEL: Record<MoodLevel, string> = { calm: "Día tranquilo", normal: "Día normal", busy: "Día movido", intense: "Día intenso" };
const SPECIAL_LABEL = { battle: "⚔ Combate", exam: "📝 Exámenes", vacation: "🏖 Vacaciones" } as const;

const cache = new Map<string, Mood>();

export function dayMood(key: string): Mood {
  const hit = cache.get(key);
  if (hit) return hit;
  const e = calendar[key] ?? { fullMoon: false };
  const text = Object.values(e).filter(Array.isArray).flat().join(" ");

  // Puntaje: cuánto hay para hacer ese día
  const rows = (["day", "after", "general", "evening", "dark"] as const).reduce((n, s) => n + (e[s]?.length ?? 0), 0);
  const rankUps = (text.match(RK) ?? []).length;
  const onlyToday = (e.alerts ?? []).filter(a => !a.includes("🌕")).length;
  const tartarus = /Tartarus|desaparecid/i.test((e.dark ?? []).join(" ")) ? 2 : 0;
  const score = rows + rankUps + onlyToday * 2 + (classByDate[key] ? 1 : 0) + tartarus;
  const level: MoodLevel = score <= 1 ? "calm" : score <= 3 ? "normal" : score === 4 ? "busy" : "intense";

  // Especiales (tienen prioridad visual sobre el nivel)
  const special: MoodSpecial = e.fullMoon ? "battle"
    : EXAM_WEEKS.some(w => within(key, w)) || classByDate[key]?.t === "examen" ? "exam"
    : VACATIONS.some(w => within(key, w)) ? "vacation" : null;

  const mood: Mood = { level, score, special, label: special ? SPECIAL_LABEL[special] : LEVEL_LABEL[level] };
  cache.set(key, mood);
  return mood;
}
