// Afinidades tal como vienen en la hoja de Zirth ("Weak", "Resist", "Null", "Drain", "Repel", con notas).
// Vive en lib/ (sin React) para que la lógica pura —y sus tests con `node --test`— la puedan usar.
// components/sections.tsx la re-exporta, así el resto de la app la sigue importando desde ahí.
export type Aff = "weak" | "res" | "null" | "drain" | "repel";
const AFF_RAW: Record<string, Aff> = { Weak: "weak", Resist: "res", Null: "null", Drain: "drain", Repel: "repel" };

/** Anulan, absorben o reflejan: atacar con eso es contraproducente. */
export const DANGER: Aff[] = ["null", "drain", "repel"];

/** Lee una celda de la hoja: toma el primer valor reconocible (trae notas como "(Aigis EP)", "***" o "*Weak*"). */
export function affOf(v: string | undefined): Aff | null {
  const raw = (String(v ?? "").replace(/\*/g, "").match(/Weak|Resist|Null|Drain|Repel/) ?? [""])[0];
  return AFF_RAW[raw] ?? null;
}
