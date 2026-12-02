// Pistas automáticas para un día según tu progreso (luna llena cerca, exámenes, estadísticas…).
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { calendar } from "../data/calendar";
import { excel } from "../data/excel";
import { socialLinks } from "../data/socialLinks";
import type { SocialLink } from "../data/types";
import type { Progress } from "../state/progress";
import { addDays, daysBetween, shortDate, toDate } from "./dates";
import { FULL_MOONS } from "./moon";
import { arc, stat } from "./text";
import { GOALS, STAT_KEY, STAT_WHERE } from "./stats";
import { nextSL, slAvailable, slById, startOk } from "./socialLinks";

export type Hint = { icon: string; node: ReactNode };

export const EXAMS = ["5/19", "7/14", "10/13", "12/14"];

export function hintsFor(key: string, prog: Progress, es: boolean): Hint[] {
  const out: Hint[] = [];
  const rank = (id: string) => prog.sl[id] ?? 0;
  const d = toDate(key), wd = d.getDay(), e = calendar[key] ?? { fullMoon: false };
  const daysTo = (k: string) => daysBetween(key, k);
  const SLLink = ({ s }: { s: SocialLink }) => <Link to={`/p3r/sl/${s.id}`}>{s.name}</Link>;

  const nextFull = [...FULL_MOONS].map(k => [k, daysTo(k)] as const).filter(x => x[1] >= 0).sort((a, b) => a[1] - b[1])[0];
  if (nextFull?.[1] === 0) out.push({ icon: "🌕", node: "Hoy hay luna llena: cura al equipo y compra objetos antes de la noche." });
  else if (nextFull && nextFull[1] <= 4)
    out.push({ icon: "🌕", node: <>Luna llena en <b>{nextFull[1]} día{nextFull[1] > 1 ? "s" : ""}</b> ({nextFull[0]}): sube de nivel en Tartarus antes.</> });

  const exam = EXAMS.map(k => [k, daysTo(k)] as const).find(x => x[1] > 0 && x[1] <= 8);
  if (exam) out.push({ icon: "📝", node: <>Exámenes en <b>{exam[1]} días</b> ({exam[0]}): estudia de noche y sube {stat("Academics", es)}.</> });

  const lostNow = excel.lost.filter(p => toDate(p.from) <= d && d <= toDate(p.until));
  if (lostNow.length) out.push({
    icon: "🧭", node: <>Hay {lostNow.length === 1 ? "una persona perdida" : `${lostNow.length} personas perdidas`} en Tartarus:{" "}
      {lostNow.map((p, i) => <span key={p.name}>{i > 0 && ", "}<b>{p.name}</b> (piso {String(p.floor).replace("F", "")}, hasta el {shortDate(p.until)})</span>)}.</>,
  });

  const tart = [1, 2, 3].map(n => addDays(key, n)).find(k => /desaparecid/i.test(Object.values(calendar[k] ?? {}).filter(Array.isArray).flat().join(" ")));
  if (tart) out.push({ icon: "🌑", node: <>El <b>{tart}</b> toca rescatar desaparecidos en Tartarus: llega con el equipo en forma.</> });

  GOALS.filter(g => prog.stats[g.stat] < g.need && daysTo(g.by) >= -30 && daysTo(g.by) <= 21 && rank(g.sl) < 10)
    .sort((a, b) => daysTo(a.by) - daysTo(b.by)).slice(0, 2)
    .forEach(g => {
      const s = slById(g.sl)!;
      out.push({ icon: "📈", node: <>Sube <b>{stat(STAT_KEY[g.stat], es)}</b> a rango {g.need} (tienes {prog.stats[g.stat]}): lo necesita <SLLink s={s} /> ({arc(s.arcana, es)}){daysTo(g.by) > 0 ? ` desde el ${g.by}` : ""}. Dónde: {STAT_WHERE[g.stat]}.</> });
    });

  const sundayOnly = wd === 0 ? socialLinks.filter(s => ["hermit", "sun"].includes(s.id) && startOk(s, key) && rank(s.id) < 10) : [];
  if (sundayOnly.length) out.push({
    icon: "☀️", node: <>Domingo: {sundayOnly.map((s, i) => <span key={s.id}>{i > 0 && " y "}<SLLink s={s} /> ({s.id === "hermit" ? "MMORPG" : "santuario"})</span>)} solo {sundayOnly.length > 1 ? "están" : "está"} los domingos.</>,
  });

  const avail = slAvailable(key).filter(s => rank(s.id) < 10);
  const pick = (list: SocialLink[]) => list.slice().sort((a, b) => rank(a.id) - rank(b.id) || a.days.length - b.days.length)[0];
  const dayPick = pick(avail.filter(s => !s.night)), nightPick = pick(avail.filter(s => s.night));
  const busyAfter = (e.after ?? []).length || (e.general ?? []).length;
  const nx = nextSL(key);
  if (!avail.length && nx) out.push({ icon: "👥", node: <>Aún no hay Social Links este día. El próximo es <SLLink s={nx} /> ({arc(nx.arcana, es)}), desde el {shortDate(nx.start!)}.</> });
  if (dayPick) out.push({ icon: "👥", node: <>{busyAfter ? "Si te queda la tarde libre" : "Tarde libre"}: el más atrasado disponible es <SLLink s={dayPick} /> ({arc(dayPick.arcana, es)}, rango {rank(dayPick.id)}).</> });
  if (nightPick && !(e.evening ?? []).length) out.push({ icon: "🌙", node: <>Noche libre: <SLLink s={nightPick} /> ({arc(nightPick.arcana, es)}, rango {rank(nightPick.id)}) está disponible.</> });
  return out;
}
