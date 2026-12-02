import { useEffect, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import { AnimatePresence, motion, type Variants } from "motion/react";
import { EASE } from "../../../shared/motion/presets";
import { calendar } from "../data/calendar";
import { tips } from "../data/tips";
import { MONTHS, inRange, monthName, slug, toDate, yearOf } from "../lib/dates";
import { cellLines, entryText } from "../lib/text";
import { classByDate } from "../lib/socialLinks";
import { useProgress } from "../state/progress";
import { Faces } from "../components/bits";
import { Ambience } from "../components/Ambience";
import { MonthWeather } from "../components/MonthWeather";
import { dayMood } from "../lib/mood";

// Orden del mes dentro del año del juego (abril = 0 … marzo = 11), para saber la dirección.
const monthIndex = (m: number) => MONTHS.findIndex(x => x[0] === m);

// Grilla: entra deslizándose según la dirección; las celdas aparecen en "ola" diagonal.
const grid: Variants = {
  enter: (dir: number) => ({ opacity: 0, x: dir * 60 }),
  center: { opacity: 1, x: 0, transition: { duration: 0.35, ease: EASE, staggerChildren: 0.012 } },
  exit: (dir: number) => ({ opacity: 0, x: dir * -60, transition: { duration: 0.18 } }),
};
const cellV: Variants = {
  enter: { opacity: 0, y: 14, scale: 0.96 },
  center: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.28, ease: EASE } },
};

export function CalendarView() {
  const { progress, es } = useProgress();
  const params = useParams();
  const month = params.month ? Number(params.month) : toDate(progress.current).getMonth() + 1;
  const year = yearOf(month);

  const prevMonth = useRef(month);
  const dir = Math.sign(monthIndex(month) - monthIndex(prevMonth.current));
  useEffect(() => { prevMonth.current = month; }, [month]); // se actualiza después de dibujar

  const first = new Date(year, month - 1, 1);
  const daysIn = new Date(year, month, 0).getDate();
  const lead = (first.getDay() + 6) % 7; // la semana empieza en lunes

  return (
    <>
      {/* Clima del mes: capa absoluta detrás de todo el calendario */}
      <MonthWeather month={month} />
      <motion.div className="view-title" initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ ease: EASE, duration: 0.4 }}>
        <h1>{monthName(month)} <span style={{ color: "var(--a-cyan)" }}>{year}</span></h1>
        <p>Toca un día para ver qué hacer.</p>
      </motion.div>

      <div className="months">
        {MONTHS.map(([m, n]) => (
          <Link key={m} to={`/p3r/calendario/${m}`} className={m === month ? "active" : ""}>
            {m === month && <motion.span layoutId="month-ind" className="seg-ind" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
            <span>{n.slice(0, 3)}</span>
          </Link>
        ))}
      </div>

      <div className="cal">
        {["LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB", "DOM"].map(w => <div key={w} className={`wd ${w === "DOM" ? "sun" : ""}`}>{w}</div>)}
      </div>

      <AnimatePresence mode="wait" custom={dir} initial={false}>
        <motion.div key={month} className="cal cal-days" style={{ marginTop: 6 }} custom={dir} variants={grid} initial="enter" animate="center" exit="exit">
          {Array.from({ length: lead }, (_, i) => <div key={"b" + i} className="cell blank" />)}
          {Array.from({ length: daysIn }, (_, i) => {
            const d = i + 1, key = `${month}/${d}`;
            const e = calendar[key] ?? { fullMoon: false };
            const cls = classByDate[key];
            const wd = new Date(year, month - 1, d).getDay();
            const icons = [
              e.fullMoon && "🌕",
              e.exam || cls?.t === "examen" ? "📝" : cls ? "❓" : "",
              tips[key] && "📘",
              progress.done[key] && "✓",
            ].filter(Boolean).join("");
            const mood = dayMood(key);
            const isCurrent = progress.current === key;
            const classes = ["cell", `heat-${mood.level}`, wd === 0 && "sun", e.fullMoon && "full",
              (e.alerts ?? []).some(a => !a.includes("🌕")) && "alert-day",
              progress.current === key && "current", progress.done[key] && "done", !inRange(key) && "off"].filter(Boolean).join(" ");
            return (
              <motion.div key={key} variants={cellV} className="cell-wrap">
                <Link className={classes} to={`/p3r/dia/${slug(key)}`} title={mood.label}>
                  {/* Tu día actual: mini-ambientación + borde que late */}
                  {isCurrent && <><Ambience mood={mood} compact /><span className="cell-pulse" aria-hidden /></>}
                  <span className="num">{d}</span>
                  <Faces text={entryText(e)} tiny />
                  <span className="lbl">{cellLines(e, es).map((l, j) => <span key={j} className={`ln ${l.kind}`}>{l.text}</span>)}</span>
                  <span className="ic">{icons}</span>
                </Link>
              </motion.div>
            );
          })}
        </motion.div>
      </AnimatePresence>

      <div className="legend">
        <span>🌕 Luna llena</span><span>📝 Examen</span><span>❓ Pregunta de clase</span>
        <span><b style={{ color: "var(--alert)" }}>▌</b> Algo que solo pasa ese día</span>
        <span><b style={{ color: "var(--gold)" }}>◆</b> Tu día actual</span><span>✓ Completado</span>
      </div>
    </>
  );
}
