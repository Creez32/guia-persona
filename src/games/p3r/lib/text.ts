// Traducciones de nombres y formato del texto del calendario.
// Todo es lógica pura: recibe `es` (true = español) y devuelve strings o estructuras.
import type { Arcana, CalendarEntry } from "../data/types";
import { es as ES } from "../data/translations";

export const ARC_ES: Record<Arcana, string> = {
  Fool: "Loco", Magician: "Mago", Priestess: "Sacerdotisa", Empress: "Emperatriz", Emperor: "Emperador",
  Hierophant: "Hierofante", Lovers: "Amantes", Chariot: "Carro", Justice: "Justicia", Hermit: "Ermitaño",
  Fortune: "Fortuna", Strength: "Fuerza", "Hanged Man": "Colgado", Death: "Muerte", Temperance: "Templanza",
  Devil: "Diablo", Tower: "Torre", Star: "Estrella", Moon: "Luna", Sun: "Sol", Judgement: "Juicio", Aeon: "Eón",
};
const STAT_ES: Record<string, string> = { Academics: "Académico", Charm: "Encanto", Courage: "Coraje" };

export const arc = (name: string, es: boolean) => (es && name in ARC_ES ? ARC_ES[name as Arcana] : name);
export const stat = (name: string, es: boolean) => (es && STAT_ES[name] ? STAT_ES[name] : name);

const ARC_KEYS = Object.keys(ARC_ES);
const ARC_ANY = new RegExp(`\\b(${ARC_KEYS.join("|")})\\b`, "g");
// En el calendario solo se traduce el Arcano antes de "RKn" ("Emperor RK7"), para no tocar "Christmas Star".
const ARC_BEFORE_RK = new RegExp(`\\b(${ARC_KEYS.join("|")})(?=\\s+RK\\d)`, "g");
const STAT_RE = /\b(Academics|Charm|Courage)\b/g;

/** Textos escritos a mano (desbloqueos): se traducen todos los Arcanos y estadísticas. */
export const arcText = (s: string, es: boolean) =>
  es ? s.replace(ARC_ANY, a => ARC_ES[a as Arcana]).replace(STAT_RE, m => STAT_ES[m]) : s;

/** Opción de Social Link en el idioma elegido, y su versión en el otro idioma (para el tooltip). */
export const tSL = (txt: string, es: boolean) => (es && ES.sl[txt] ? ES.sl[txt] : txt);
export const otherSL = (txt: string, es: boolean) => (es ? txt : ES.sl[txt] ?? "");

// ---------- HTML seguro ----------
// Escapamos SIEMPRE primero y después agregamos solo las etiquetas que conocemos.
// Por eso es seguro usarlo con dangerouslySetInnerHTML (ver components/Rich.tsx).
export const esc = (s: unknown) =>
  String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** **negrita**, (2,1) → chip de respuestas, RK3 → etiqueta de rango, Arcanos/estadísticas traducidos. */
export function fmt(s: string, es: boolean) {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
    .replace(/\(((?:\d|Any)(?:,\s?(?:\d|Any))+|\d|Any)\)/g, '<span class="pick">$1</span>')
    .replace(ARC_BEFORE_RK, a => arc(a, es))
    .replace(STAT_RE, m => stat(m, es))
    .replace(/\bRK(\d+)\b/g, '<span class="rk">RK$1</span>')
    .replace(/^⚠️?\s*/, "");
}
/** Versión liviana: solo negrita. */
export const lite = (s: string) => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/^⚠️?\s*/, "");

// ---------- Texto del calendario → bloques por Social Link ----------
// "Kazushi (2,Any,Any) Chariot RK2; Yuko (1,1,Any) Strength RK1" → un bloque por vínculo.
const ARC_NAMES = [...ARC_KEYS].sort((a, b) => b.length - a.length).join("|");
const RE_FULL = new RegExp(`^(.*?)\\s*\\(((?:\\d|Any)(?:,\\s?(?:\\d|Any))*)\\)\\s*(?:(${ARC_NAMES})\\s+)?RK(\\d+)\\s*(.*)$`);
const RE_TAG = new RegExp(`^(.*?)\\s*\\((${ARC_NAMES})\\s+RK(\\d+)\\)\\s*(.*)$`);
const RE_END = new RegExp(`^(.*?)\\s*(?:\\()?(${ARC_NAMES})\\s+RK(\\d+)\\)?\\s*$`);

export type SlotPart =
  | { kind: "sl"; who: string; arcana: Arcana; rank: string; answers: string; extra: string }
  | { kind: "plain"; text: string };

export function parseSlot(t: string): SlotPart[] {
  return t.split(/;\s+/).map((p): SlotPart => {
    let m = p.match(RE_FULL);
    if (m && m[3]) return { kind: "sl", who: m[1], arcana: m[3] as Arcana, rank: m[4], answers: m[2], extra: m[5] };
    m = p.match(RE_TAG);
    if (m) return { kind: "sl", who: m[1] || "", arcana: m[2] as Arcana, rank: m[3], answers: "", extra: m[4] };
    m = p.match(RE_END);
    if (m && m[1].length < 60) return { kind: "sl", who: m[1], arcana: m[2] as Arcana, rank: m[3], answers: "", extra: "" };
    return { kind: "plain", text: p };
  });
}

/** Resumen corto de un día para la celda del calendario. */
export type CellLine = { kind: "" | "moon" | "warn" | "sl"; text: string };
export function cellLines(e: CalendarEntry, es: boolean): CellLine[] {
  const out: CellLine[] = [];
  const clean = (s: string) => s.replace(/\*\*/g, "").replace(/^⚠️?\s*/, "").replace(/\s+/g, " ").trim();
  if (e.fullMoon) out.push({ kind: "moon", text: "🌕 Luna llena · combate" });
  (e.alerts ?? []).filter(a => !a.includes("🌕")).forEach(a => out.push({ kind: "warn", text: clean(a) }));
  (["day", "after", "general", "evening", "dark"] as const).forEach(slot =>
    (e[slot] ?? []).forEach(t => parseSlot(t).forEach(part => {
      if (part.kind === "sl") {
        const who = clean(part.who).slice(0, 40) || arc(part.arcana, es);
        out.push({ kind: "sl", text: `${who} · ${arc(part.arcana, es)} R${part.rank}` });
        return;
      }
      const c = clean(part.text);
      if (c && !out.some(o => o.text === c) && !c.startsWith("🌕")) out.push({ kind: "", text: c });
    })));
  return out.slice(0, 6);
}

/** Todo el texto de un día en un solo string (para buscar personas mencionadas). */
export const entryText = (e: CalendarEntry) =>
  Object.values(e).filter(Array.isArray).flat().join(" ");
