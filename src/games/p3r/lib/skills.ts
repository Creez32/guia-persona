// =========================================================
// Habilidades y herencia en la fusión (lógica pura).
// Recibe los datos como parámetro (no los importa) para poder testearla con `node --test`
// sin bundler: este archivo solo usa `import type`, que se borra al ejecutarse.
//
// Herencia: cada Persona tiene un tipo ("iceA") con una máscara de 12 categorías
// (sla, str, pie, fir, ice, ele, win, lig, dar, ail, rec, sup). "0" = no puede heredarla.
// Las Todopoderosas (alm) y las pasivas (pas) no están en la máscara: siempre se heredan.
// Los ataques de fusión (spe) nunca.
// =========================================================
import type { PersonaSkill, SkillData } from "../data/types";

export function skillsOf(d: SkillData, persona: string): PersonaSkill[] {
  return d.personas[persona] ?? [];
}

export function canInheritElem(d: SkillData, persona: string, el: string): boolean {
  if (el === "spe") return false;
  const i = d.inheritElems.indexOf(el);
  if (i < 0) return true; // alm, pas
  const mask = d.inheritTypes[d.inherits[persona]];
  return mask ? mask[i] === "1" : true;
}

export function inheritTable(d: SkillData, persona: string): { el: string; ok: boolean }[] {
  return d.inheritElems.map(el => ({ el, ok: canInheritElem(d, persona, el) }));
}

/** Habilidades de A y después las de B, sin repetir, marcando si `result` puede heredarlas. */
export function inheritableFrom(d: SkillData, a: string, b: string, result: string): { name: string; ok: boolean }[] {
  const seen = new Set<string>();
  const out: { name: string; ok: boolean }[] = [];
  for (const [name] of [...skillsOf(d, a), ...skillsOf(d, b)]) {
    if (seen.has(name)) continue;
    seen.add(name);
    out.push({ name, ok: canInheritElem(d, result, d.skills[name]?.el ?? "pas") });
  }
  return out;
}
