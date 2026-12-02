// =========================================================
// Panel "Día actual en el juego" de la pestaña Progreso.
// Muestra de un vistazo: fecha y luna, avisos, agenda del día, próximos eventos
// y quién está disponible. Al cambiar de día, el contenido se desliza en esa dirección.
// =========================================================
import { useEffect, useRef, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { slideIn, swapDir, swapItem } from "../../../shared/motion/presets";
import { calendar } from "../data/calendar";
import type { CalendarEntry } from "../data/types";
import { FIRST, LAST, WD, addDays, daysBetween, inRange, monthName, shortDate, slug, toDate, toIso } from "../lib/dates";
import { FULL_MOONS, moonLabel } from "../lib/moon";
import { arc, parseSlot } from "../lib/text";
import { classByDate, nextSL, slAvailable } from "../lib/socialLinks";
import { EXAMS } from "../lib/hints";
import { useProgress } from "../state/progress";
import { Moon, Tarot, usePortraitSrc } from "./bits";
import { ord } from "./ClassSlots";
import type { SocialLink } from "../data/types";

const SLOTS: [keyof CalendarEntry, string][] = [
  ["general", "Todo el día"], ["day", "Día"], ["after", "Tarde"], ["evening", "Noche"], ["dark", "Hora Oscura"],
];
const clean = (s: string) => s.replace(/\*\*/g, "").replace(/^⚠️?\s*/, "").replace(/\s+/g, " ").trim();

export function DayPanel() {
  const { progress, update, es } = useProgress();
  const key = progress.current;

  // Dirección del cambio de día (para el deslizamiento), igual que en DayView.
  const prev = useRef(key);
  const dir = Math.sign(daysBetween(prev.current, key));
  useEffect(() => { prev.current = key; }, [key]);

  const move = (n: number) => { const k = addDays(key, n); if (inRange(k)) update(p => { p.current = k; }); };
  const done = !!progress.done[key];
  const e: CalendarEntry = calendar[key] ?? { fullMoon: false };
  const d = toDate(key);
  const cls = classByDate[key];

  // ---------- Avisos ----------
  const chips: { cls: string; text: string }[] = [];
  if (e.fullMoon) chips.push({ cls: "moon", text: "🌕 Luna llena · combate" });
  if (e.exam || cls?.t === "examen") chips.push({ cls: "exam", text: "📝 Examen" });
  else if (cls) chips.push({ cls: "class", text: "❓ Pregunta de clase" });
  const only = (e.alerts ?? []).filter(a => !a.includes("🌕")).length;
  if (only) chips.push({ cls: "alert", text: `⚠ ${only} cosa${only > 1 ? "s" : ""} solo hoy` });
  if (done) chips.push({ cls: "done", text: "✓ Completado" });

  // ---------- Agenda: una línea por franja ----------
  const agenda: { tag: string; text: ReactNode }[] = [];
  // La pregunta de clase/examen viene de la lista de clases, no del calendario
  if (cls) agenda.push({ tag: cls.t === "examen" ? "Examen" : "Clase", text: <>{cls.q} <span className="ag-sl">→ {ord(cls.p)}</span></> });
  for (const [slot, tag] of SLOTS) {
    const lines = (e[slot] as string[] | undefined) ?? [];
    if (!lines.length) continue;
    const parts = lines.flatMap(parseSlot);
    const text = parts.map((p, i) => p.kind === "sl"
      ? <span key={i} className="ag-sl">{clean(p.who) || arc(p.arcana, es)} → R{p.rank}</span>
      : <span key={i}>{clean(p.text)}</span>)
      .reduce<ReactNode[]>((acc, n, i) => (i ? [...acc, " · ", n] : [n]), []);
    agenda.push({ tag: slot === "general" && e.range ? e.range : tag, text });
  }

  // ---------- Próximos eventos ----------
  const daysTo = (k: string) => daysBetween(key, k);
  const nextMoon = [...FULL_MOONS].filter(k => daysTo(k) > 0).sort((a, b) => daysTo(a) - daysTo(b))[0];
  const nextExam = EXAMS.find(k => daysTo(k) > 0);
  const nx = nextSL(key);
  const upcoming: { ic: string; text: ReactNode; n: number }[] = [];
  if (nextMoon) upcoming.push({ ic: "🌕", n: daysTo(nextMoon), text: <>Luna llena · {shortDate(nextMoon)}</> });
  if (nextExam) upcoming.push({ ic: "📝", n: daysTo(nextExam), text: <>Exámenes · {shortDate(nextExam)}</> });
  if (nx) upcoming.push({ ic: "👥", n: daysTo(nx.start!), text: <>Se desbloquea <Link to={`/p3r/sl/${nx.id}`}>{nx.name}</Link></> });
  upcoming.sort((a, b) => a.n - b.n);

  const avail = slAvailable(key);
  const isFirst = key === FIRST, isLast = key === LAST;

  return (
    <motion.div className={`panel day-panel ${e.fullMoon ? "full" : ""}`} variants={slideIn}>
      <h3>Día actual en el juego</h3>

      <div className="dp-head">
        <button className="btn ghost dp-arrow" onClick={() => move(-1)} disabled={isFirst} aria-label="Día anterior"><span>◀</span></button>
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.div key={key} className="dp-date" custom={dir} variants={swapDir} initial="enter" animate="center" exit="exit">
            <div className="dp-big">{shortDate(key)}</div>
            <div className="dp-sub"><b>{WD[d.getDay()]}</b>{monthName(d.getMonth() + 1)} {d.getFullYear()}</div>
          </motion.div>
        </AnimatePresence>
        <div className="dp-moon" title={moonLabel(key)}>
          <Moon dayKey={key} size={52} />
          <small>{moonLabel(key)}</small>
        </div>
        <button className="btn ghost dp-arrow" onClick={() => move(1)} disabled={isLast} aria-label="Día siguiente"><span>▶</span></button>
      </div>

      {/* Todo lo que depende del día entra deslizándose según la dirección */}
      <AnimatePresence mode="wait" initial={false} custom={dir}>
        <motion.div key={key} custom={dir} variants={swapDir} initial="enter" animate="center" exit="exit">
          {chips.length > 0 && (
            <motion.div className="dp-chips" variants={swapItem}>
              {chips.map(c => <span key={c.text} className={`dp-chip ${c.cls}`}>{c.text}</span>)}
            </motion.div>
          )}

          <motion.div className="dp-agenda" variants={swapItem}>
            {agenda.length ? agenda.map(a => (
              <div key={a.tag} className="ag-row"><span className="ag-tag">{a.tag}</span><span className="ag-txt">{a.text}</span></div>
            )) : <div className="ag-row free"><span className="ag-tag">Libre</span><span className="ag-txt">Nada marcado: buen día para un Social Link atrasado o subir estadísticas.</span></div>}
          </motion.div>

          {avail.length > 0 && (
            <motion.div className="dp-avail" variants={swapItem}>
              <span className="dp-k">Disponibles hoy</span>
              <div className="dp-faces">{avail.map(s => <AvailFace key={s.id} sl={s} />)}</div>
            </motion.div>
          )}

          {upcoming.length > 0 && (
            <motion.div className="dp-next" variants={swapItem}>
              <span className="dp-k">Próximamente</span>
              {upcoming.map((u, i) => (
                <div key={i} className="nx-row"><span className="nx-ic">{u.ic}</span><span className="nx-txt">{u.text}</span>
                  <b className="nx-n">{u.n === 1 ? "mañana" : `en ${u.n} días`}</b></div>
              ))}
            </motion.div>
          )}
        </motion.div>
      </AnimatePresence>

      <div className="dp-actions">
        <button className={`btn ${done ? "on" : "ghost"}`} onClick={() => update(p => { if (p.done[key]) delete p.done[key]; else p.done[key] = true; })}>
          <span>{done ? "✓ Completado" : "Marcar completado"}</span>
        </button>
        {!isLast && (
          <button className="btn" onClick={() => update(p => { p.done[key] = true; p.current = addDays(key, 1); })} title="Marca este día como completado y avanza al siguiente">
            <span>Completar y avanzar ▶</span>
          </button>
        )}
      </div>
      <div className="dp-foot">
        <Link to={`/p3r/dia/${slug(key)}`} className="dp-link">Ver el día completo ▶</Link>
        <input type="date" className="date-input dp-input" min={toIso(FIRST)} max={toIso(LAST)} value={toIso(key)} aria-label="Elegir fecha"
          onChange={ev => { const [y, m, dd] = ev.target.value.split("-").map(Number); if (y) update(p => { p.current = `${m}/${dd}`; }); }} />
      </div>
    </motion.div>
  );
}

function AvailFace({ sl }: { sl: SocialLink }) {
  const { es, slRank } = useProgress();
  const src = usePortraitSrc(sl);
  const r = slRank(sl.id);
  return (
    <Link to={`/p3r/sl/${sl.id}`} className={`dp-face ${sl.night ? "night" : ""}`} title={`${sl.name} · ${arc(sl.arcana, es)} · ${sl.night ? "de noche" : "de día"} · rango ${r}`}>
      {src ? <img src={src} alt="" /> : <Tarot sl={sl} />}
      <b>{r >= 10 ? "★" : r}</b>
    </Link>
  );
}
