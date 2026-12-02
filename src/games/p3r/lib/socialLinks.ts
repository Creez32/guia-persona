import { socialLinks } from "../data/socialLinks";
import { classes } from "../data/classes";
import type { Arcana, SocialLink } from "../data/types";
import { toDate } from "./dates";

export const slById = (id: string) => socialLinks.find(s => s.id === id);
export const slByArcana = (a: Arcana | string) => socialLinks.find(s => s.arcana === a);

export const classByDate = Object.fromEntries(classes.map(c => [c.d, c]));

const startOk = (sl: SocialLink, key: string) => !sl.start || toDate(key) >= toDate(sl.start);
export { startOk };

/** Social Links (no automáticos) disponibles ese día de la semana y ya desbloqueados. */
export function slAvailable(key: string) {
  const wd = toDate(key).getDay();
  return socialLinks.filter(sl => !sl.auto && sl.days.includes(wd as SocialLink["days"][number]) && startOk(sl, key));
}

/** Próximo Social Link que todavía no empezó en esa fecha. */
export function nextSL(key: string) {
  return socialLinks
    .filter(s => !s.auto && s.start && toDate(s.start) > toDate(key))
    .sort((a, b) => toDate(a.start!).getTime() - toDate(b.start!).getTime())[0];
}

export function sortedSL(by: "aparicion" | "arcano" = "aparicion") {
  const list = socialLinks.map((s, i) => ({ s, i }));
  if (by !== "arcano") {
    const t = (s: SocialLink) => (s.start ? toDate(s.start).getTime() : Infinity);
    list.sort((a, b) => t(a.s) - t(b.s) || a.i - b.i);
  }
  return list.map(x => x.s);
}
