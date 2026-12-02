import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, animate, motion, useReducedMotion } from "motion/react";
import { swapDir, swapItem } from "../../../shared/motion/presets";
import { useLayer, useMouseParallax } from "../../../shared/motion/useMouseParallax";
import { calendar } from "../data/calendar";
import { tips, tipsSource } from "../data/tips";
import type { CalendarEntry } from "../data/types";
import { WD, addDays, daysBetween, inRange, monthName, shortDate, slug, toDate, unslug } from "../lib/dates";
import { moonLabel } from "../lib/moon";
import { fmt, parseSlot, stat } from "../lib/text";
import { classByDate, nextSL, slAvailable } from "../lib/socialLinks";
import { hintsFor } from "../lib/hints";
import { useProgress } from "../state/progress";
import { Btn, Faces, Moon, Rich, SlChip, SlPiece } from "../components/bits";
import { ClassNote, ClassSlots, ord } from "../components/ClassSlots";
import { Ambience } from "../components/Ambience";
import { dayMood } from "../lib/mood";

export function DayView() {
  const params = useParams();
  const navigate = useNavigate();
  const { progress, update, es } = useProgress();

  let key = params.key ? unslug(params.key) : progress.current;
  if (!inRange(key)) key = progress.current;

  // ---------- Dirección del cambio de día ----------
  // Guardamos el día anterior en un ref (no provoca render) y comparamos.
  const prevKey = useRef(key);
  const dir = Math.sign(daysBetween(prevKey.current, key));
  useEffect(() => { prevKey.current = key; }, [key]);

  // Flechas ← → del teclado
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if ((ev.target as HTMLElement).matches("input, textarea")) return;
      const n = ev.key === "ArrowRight" ? 1 : ev.key === "ArrowLeft" ? -1 : 0;
      if (n && inRange(addDays(key, n))) navigate(`/p3r/dia/${slug(addDays(key, n))}`);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [key, navigate]);

  // "Ver la Hora Oscura": se guarda junto con el día, así al cambiar de día vuelve a cerrarse sola.
  const [dhKey, setDhKey] = useState<string | null>(null);
  const dh = dhKey === key;

  // ---------- Parallax ----------
  const cardRef = useRef<HTMLElement>(null);
  const { x, y } = useMouseParallax(cardRef);
  const farX = useLayer(x, -14), farY = useLayer(y, -10);   // fondo: se mueve poco y al revés
  const nearX = useLayer(x, 26), nearY = useLayer(y, 14);  // frente: se mueve más

  const e: CalendarEntry = calendar[key] ?? { fullMoon: false };
  const mood = dayMood(key);

  // Temblor leve al entrar a un día de pelea (una vez por día, y nunca con "reducir animaciones").
  const reduce = useReducedMotion();
  useEffect(() => {
    if (mood.special !== "battle" || reduce || !cardRef.current) return;
    const controls = animate(cardRef.current, { x: [0, -7, 6, -4, 3, -1, 0] }, { duration: 0.5, delay: 0.2, ease: "easeOut" });
    return () => controls.stop();
  }, [key, mood.special, reduce]);
  const full = e.fullMoon;
  const dt = toDate(key);
  const avail = slAvailable(key);
  const prev = addDays(key, -1), next = addDays(key, 1);
  const isCurrent = progress.current === key;
  const done = !!progress.done[key];

  return (
    <div className="day-layout">
      <section className={`day-card ${full ? "full" : ""} ${dh ? "dh" : ""}`} ref={cardRef}>
        {/* Ambientación según el ánimo del día; al cambiar de ánimo, la vieja se desvanece */}
        <AnimatePresence initial={false}>
          <motion.div key={mood.label} className="amb-wrap" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
            <Ambience mood={mood} />
          </motion.div>
        </AnimatePresence>
        {/* Capas de parallax: un wrapper motion se mueve; adentro la decoración conserva su CSS */}
        {full ? (
          <motion.div className="plx" style={{ x: nearX, y: nearY }}><div className="big-moon"><Moon dayKey={key} size={130} /></div></motion.div>
        ) : (
          <>
            <motion.div className="plx" style={{ x: farX, y: farY }}><div className="deco-cyan" /></motion.div>
            <motion.div className="plx" style={{ x: nearX, y: nearY }}><div className="deco-white" /></motion.div>
          </>
        )}

        {/* mode="wait": primero termina de salir el día viejo, después entra el nuevo */}
        <AnimatePresence mode="wait" custom={dir} initial>
          <motion.div key={key} className="day-top" custom={dir} variants={swapDir} initial="enter" animate="center" exit="exit">
            <div className="day-head">
              <div className="date-big">{key}</div>
              <div className="dow">{WD[dt.getDay()].toUpperCase()}<small>{monthName(dt.getMonth() + 1)} {dt.getFullYear()} · {moonLabel(key)}</small>
                <span className={`mood-tag ${mood.special ?? mood.level}`}>{mood.label}</span></div>
            </div>
            <div className="day-nav">
              <div className="nav-arrows">
                <Btn variant="ghost" to={`/p3r/dia/${slug(prev)}`} title="Día anterior (←)" hidden={!inRange(prev)}>◀ {prev}</Btn>
                <Btn variant="ghost" to={`/p3r/dia/${slug(next)}`} title="Día siguiente (→)" hidden={!inRange(next)}>{next} ▶</Btn>
              </div>
              <div className="nav-actions">
                <Btn on={isCurrent} onClick={() => update(p => { p.current = key; })}>{isCurrent ? "◆ Mi día actual" : "Marcar como mi día"}</Btn>
                <Btn variant="ghost" on={done} onClick={() => update(p => { if (p.done[key]) delete p.done[key]; else p.done[key] = true; })}>
                  {done ? "✓ Completado" : "Marcar completado"}
                </Btn>
              </div>
            </div>
            <Alerts e={e} />
            <div className="rows"><DayRows dayKey={key} e={e} hasAvail={avail.length > 0} /></div>
          </motion.div>
        </AnimatePresence>

        <div className="night-half">
          {!full && <div className="moon-wrap"><Moon dayKey={key} size={54} /></div>}
          <AnimatePresence mode="wait" custom={dir} initial={false}>
            <motion.div key={key} className="rows" custom={dir} variants={swapDir} initial="enter" animate="center" exit="exit">
              <NightRows e={e} />
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      <AnimatePresence mode="wait" custom={dir}>
        <motion.aside key={key} className="side" custom={dir} variants={swapDir} initial="enter" animate="center" exit="exit">
          {!full && (e.evening?.length || e.dark?.length) ? (
            <motion.div variants={swapItem}>
              <Btn variant="b" onClick={() => setDhKey(dh ? null : key)}>{dh ? "◀ Volver al día" : "▶ Ver la Hora Oscura"}</Btn>
            </motion.div>
          ) : null}
          {tips[key] && (
            <motion.div className="panel tips" variants={swapItem}>
              <h3>📘 Consejos para hoy</h3>
              {tips[key].map((t, i) => <div className="hint" key={i}><span className="hi">▸</span><Rich html={fmt(t, es)} /></div>)}
              <p className="src">{tipsSource}</p>
            </motion.div>
          )}
          <HintsPanel dayKey={key} />
          <motion.div className="panel" variants={swapItem}>
            <h3>Social Links disponibles · {WD[dt.getDay()]}</h3>
            {avail.filter(s => !s.night).map(s => <SlChip key={s.id} sl={s} />)}
            {!avail.some(s => !s.night) && <p className="muted">Nadie disponible de día.</p>}
          </motion.div>
          <motion.div className="panel b" variants={swapItem}>
            <h3>De noche</h3>
            {avail.filter(s => s.night).map(s => <SlChip key={s.id} sl={s} />)}
            {!avail.some(s => s.night) && <p className="muted">No hay Social Links nocturnos este día.</p>}
          </motion.div>
          <motion.div variants={swapItem}><Legend /></motion.div>
        </motion.aside>
      </AnimatePresence>
    </div>
  );
}

// ---------- Piezas ----------
function Alerts({ e }: { e: CalendarEntry }) {
  const { es } = useProgress();
  const list: ReactNode[] = [];
  if (e.fullMoon) list.push(<div className="alert red" key="moon"><span><span className="k">🌕 LUNA LLENA</span>Combate obligatorio esta noche. Prepárate antes.</span></div>);
  (e.alerts ?? []).filter(a => !a.includes("🌕")).forEach((a, i) =>
    list.push(<div className="alert" key={i}><span><span className="k">⚠ SOLO HOY</span><Rich html={fmt(a, es)} /></span></div>));
  if (e.exam) list.push(<div className="alert green" key="exam"><span><span className="k">📝 EXAMEN</span>Hoy hay examen. Respuesta abajo.</span></div>);
  if (!list.length) return null;
  // Cada alerta es un hijo con variants: hereda "enter"/"center" del contenedor y se escalona sola.
  return <div className="alerts">{list.map((n, i) => <motion.div key={i} variants={swapItem}>{n}</motion.div>)}</div>;
}

function Row({ tag, children, facesText }: { tag: string; children: ReactNode; facesText?: string }) {
  return (
    <motion.div className="row" variants={swapItem}>
      <span className="tag">{tag}</span>
      <div>{children}</div>
      {facesText ? <Faces text={facesText} /> : null}
    </motion.div>
  );
}

/** Texto de una franja: si menciona Social Links, se arma un bloque por cada uno. */
function SlotRow({ tag, t }: { tag: string; t: string }) {
  const { es } = useProgress();
  const parts = parseSlot(t);
  const hasSL = parts.some(p => p.kind === "sl");
  if (!hasSL && parts.length === 1) return <Row tag={tag} facesText={t}><Rich html={fmt(t, es)} /></Row>;
  return (
    <Row tag={tag} facesText={hasSL ? undefined : t}>
      <div className="sp-list">
        {parts.map((p, i) => p.kind === "sl"
          ? <SlPiece key={i} {...p} />
          : <Rich key={i} as="div" className="sp-plain" html={fmt(p.text, es)} />)}
      </div>
    </Row>
  );
}

function DayRows({ dayKey, e, hasAvail }: { dayKey: string; e: CalendarEntry; hasAvail: boolean }) {
  const { es } = useProgress();
  const cls = classByDate[dayKey];
  const rows: ReactNode[] = [];
  if (cls) rows.push(
    <Row key="cls" tag={cls.t === "examen" ? "EXAMEN" : "CLASE"}>
      ❓ {cls.q} <span className="pick">{ord(cls.p)}</span>
      <div style={{ marginTop: 8 }}><ClassSlots c={cls} /></div>
      {cls.note && <small className="muted">{cls.note}</small>}
      <ClassNote c={cls} />
    </Row>);
  else if (e.class) rows.push(<Row key="cls" tag="CLASE"><Rich html={e.class.map(t => fmt(t, es)).join("<br>")} /></Row>);
  if (e.exam && !cls) rows.push(<Row key="exam" tag="EXAMEN"><Rich html={e.exam.map(t => fmt(t, es)).join("<br>")} /></Row>);
  e.general?.forEach((t, i) => rows.push(<SlotRow key={"g" + i} tag={e.range ?? "TODO EL DÍA"} t={t} />));
  e.day?.forEach((t, i) => rows.push(<SlotRow key={"d" + i} tag="DÍA" t={t} />));
  e.after?.forEach((t, i) => rows.push(<SlotRow key={"a" + i} tag="DESPUÉS DE CLASES" t={t} />));
  if (rows.length) return <>{rows}</>;

  const nightEmpty = !e.evening?.length && !e.dark?.length;
  if (!nightEmpty) return null;
  const nx = nextSL(dayKey);
  return (
    <Row tag="LIBRE">
      <div className="free-day">
        No hay nada marcado para hoy.{" "}
        {hasAvail
          ? <>Buen momento para <b>subir un Social Link</b> atrasado (mira la lista de la derecha) o <b>subir estadísticas</b>:</>
          : <>Todavía no hay Social Links disponibles hoy{nx && <> (el próximo es <b>{nx.name}</b>, desde el {shortDate(nx.start!)})</>}, así que aprovecha para <b>subir estadísticas</b>:</>}
        {" "}Seafood Full Course ({stat("Academics", es)}), Arcade High School of Youth ({stat("Charm", es)}), Wild Duck Burger ({stat("Courage", es)}).
      </div>
    </Row>
  );
}

function NightRows({ e }: { e: CalendarEntry }) {
  const rows = [
    ...(e.evening ?? []).map((t, i) => <SlotRow key={"e" + i} tag="NOCHE" t={t} />),
    ...(e.dark ?? []).map((t, i) => <SlotRow key={"k" + i} tag="HORA OSCURA" t={t} />),
  ];
  return rows.length ? <>{rows}</> : <div className="empty">Noche libre: estudia, trabaja o pasa tiempo con alguien del dormitorio.</div>;
}

function HintsPanel({ dayKey }: { dayKey: string }) {
  const { progress, es } = useProgress();
  const hints = hintsFor(dayKey, progress, es);
  if (!hints.length) return null;
  return (
    <motion.div className="panel hints" variants={swapItem}>
      <h3>💡 Pistas del día</h3>
      {hints.map((h, i) => <div className="hint" key={i}><span className="hi">{h.icon}</span><span>{h.node}</span></div>)}
    </motion.div>
  );
}

function Legend() {
  return (
    <details className="panel legend-panel">
      <summary><h3>Cómo leer esta página</h3></summary>
      <div className="legend-ex"><SlPiece who="Kazushi" arcana="Chariot" rank="2" answers="2,Any,Any" extra="" /></div>
      <div className="hint"><span className="hi">①</span><span>La <b>cara</b> lleva a todas las respuestas de ese Social Link.</span></div>
      <div className="hint"><span className="hi">②</span><span><b>→ sube a Rango 2</b>: con esta conversación el vínculo pasa al rango 2.</span></div>
      <div className="hint"><span className="hi">③</span><span><b>Respuestas</b>, en orden: en la primera pregunta elige la <span className="pick">2ª</span> opción; en las demás, <span className="pick">cualquiera</span>.</span></div>
      <div className="hint"><span className="hi">⚠</span><span><b>SOLO HOY</b>: algo que se pierde si no lo haces ese día.</span></div>
      <div className="hint"><span className="hi">❓</span><span>Pregunta de clase: la opción con <b>★</b> es la correcta.</span></div>
      <div className="hint"><span className="hi">🌕</span><span>Luna llena: combate obligatorio esa noche.</span></div>
      <p className="muted" style={{ margin: "8px 0 0" }}>Tip: usá las flechas <b>←</b> <b>→</b> del teclado para cambiar de día. <Link to="/p3r/calendario">Ver calendario</Link></p>
    </details>
  );
}
