import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, LayoutGroup, motion, type Variants } from "motion/react";
import { EASE, slideIn, stagger } from "../../../shared/motion/presets";
import { Counter } from "../../../shared/motion/Counter";
import { Particles } from "../../../shared/motion/Particles";
import { socialLinks } from "../data/socialLinks";
import { excel } from "../data/excel";
import type { SocialLink } from "../data/types";
import { FIRST, LAST, MONTHS, daysBetween, shortDate, toDate } from "../lib/dates";
import { arc, stat } from "../lib/text";
import { slAvailable, slById } from "../lib/socialLinks";
import { routeInfo, type RouteInfo, type RouteStatus } from "../lib/route";
import { GOALS, STAT_KEY, STAT_KEYS, STAT_RANKS, STAT_WHERE } from "../lib/stats";
import { useProgress, type StatKey } from "../state/progress";
import { Btn, Portrait } from "../components/bits";
import { SegmentBar } from "../components/SegmentBar";
import { DayPanel } from "../components/DayPanel";

// Pegar esto en la consola (F12) de la app VIEJA copia su progreso y retratos al portapapeles.
const LEGACY_SNIPPET = `copy(JSON.stringify({progress:JSON.parse(localStorage["p3r-guia-progreso"]||"{}"),portraits:JSON.parse(localStorage["p3r-guia-retratos"]||"{}")}))`;

const TOTAL_DAYS = daysBetween(FIRST, LAST) + 1;
const MANUAL_SL = socialLinks.filter(s => !s.auto);

export function ProgressView() {
  const { progress, slRank } = useProgress();
  // useMemo: recalcula la comparación con la ruta solo si cambia tu día o tus rangos.
  const infos = useMemo(
    () => new Map(socialLinks.map(s => [s.id, routeInfo(s, slRank(s.id), progress.current)])),
    [progress.current, slRank], // slRank cambia cuando cambian tus rangos
  );

  return (
    <>
      <motion.div className="view-title" variants={slideIn} initial="hidden" animate="show">
        <h1>Mi progreso</h1><p>Se guarda solo en este navegador.</p>
      </motion.div>

      <Summary infos={infos} />

      <motion.div className="prog-top" variants={stagger(0.08, 0.15)} initial="hidden" animate="show">
        <DayPanel />
        <Stats />
      </motion.div>

      <SocialLinksBoard infos={infos} />

      <DataPanel />
    </>
  );
}

// =========================================================
// 1. RESUMEN
// =========================================================
function Summary({ infos }: { infos: Map<string, RouteInfo> }) {
  const { progress } = useProgress();
  const dayN = Math.min(TOTAL_DAYS, Math.max(1, daysBetween(FIRST, progress.current) + 1));
  const pct = (dayN / TOTAL_DAYS) * 100;
  const maxed = MANUAL_SL.filter(s => infos.get(s.id)!.status === "max").length;
  const behind = MANUAL_SL.filter(s => infos.get(s.id)!.status === "behind").length;
  const req = Object.keys(progress.req ?? {}).length;
  const frag = Object.keys(progress.frag ?? {}).length;
  const done = Object.keys(progress.done).length;

  // Posición de cada mes en la barra del año
  const ticks = MONTHS.map(([m, name]) => {
    const first = `${m}/1`;
    const at = Math.max(0, daysBetween(FIRST, first));
    return { name: name.slice(0, 3), left: (at / TOTAL_DAYS) * 100 };
  }).filter(t => t.left < 100);

  return (
    <motion.section className="summary" variants={stagger(0.06, 0.05)} initial="hidden" animate="show">
      <motion.div className="sum-year" variants={slideIn}>
        <div className="sum-k">Año escolar</div>
        <div className="sum-v"><Counter value={pct} decimals={0} />%<small>día {dayN} de {TOTAL_DAYS}</small></div>
        <div className="year-bar">
          <motion.div className="year-fill" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 1, ease: EASE }} />
          {ticks.map(t => <span key={t.name} className="year-tick" style={{ left: `${t.left}%` }}><i>{t.name}</i></span>)}
          <motion.span className="year-now" initial={{ left: 0 }} animate={{ left: `${pct}%` }} transition={{ duration: 1, ease: EASE }} />
        </div>
      </motion.div>
      <Tile k="Social Links al máximo" v={maxed} of={MANUAL_SL.length} />
      <Tile k="Atrasados vs. la ruta" v={behind} tone={behind ? "alert" : "ok"} note={behind ? "Mirá la lista de abajo" : "¡Al día!"} />
      <Tile k="Peticiones de Elizabeth" v={req} of={excel.requests.length} to="/p3r/elizabeth/pendientes" />
      <Tile k="Fragmentos" v={frag} of={excel.fragments.length} to="/p3r/extras/fragmentos" />
      <Tile k="Días completados" v={done} of={dayN} note="hasta tu día actual" />
    </motion.section>
  );
}

function Tile({ k, v, of, note, tone, to }: { k: string; v: number; of?: number; note?: string; tone?: "alert" | "ok"; to?: string }) {
  const body = (
    <>
      <div className="sum-k">{k}</div>
      <div className="sum-v"><Counter value={v} />{of != null && <small>/ {of}</small>}</div>
      {/* El pie va pegado al fondo (margin-top: auto): barras y notas quedan alineadas entre recuadros */}
      <div className="sum-foot">
        {note && <div className="sum-note">{note}</div>}
        {/* La barra siempre es lo último del recuadro */}
        {of != null && (
          <div className="mini-bar"><motion.i initial={{ width: 0 }} animate={{ width: `${Math.min(100, (v / Math.max(1, of)) * 100)}%` }} transition={{ duration: 0.9, ease: EASE }} /></div>
        )}
      </div>
    </>
  );
  return (
    <motion.div className={`sum-tile ${tone ?? ""}`} variants={slideIn} whileHover={to ? { y: -3 } : undefined}>
      {to ? <Link to={to} className="sum-link">{body}</Link> : body}
    </motion.div>
  );
}

// =========================================================
// 3. ESTADÍSTICAS
// =========================================================
function Stats() {
  return (
    <motion.div className="panel" variants={slideIn}>
      <h3>Estadísticas sociales</h3>
      {STAT_KEYS.map(k => <StatGauge key={k} k={k} />)}
    </motion.div>
  );
}

function StatGauge({ k }: { k: StatKey }) {
  const { progress, update, es } = useProgress();
  const v = progress.stats[k];
  const names = es ? STAT_RANKS[k].es : STAT_RANKS[k].en;
  // Próximo desbloqueo que depende de esta estadística y todavía no cumplís
  const goal = GOALS.filter(g => g.stat === k && g.need > v).sort((a, b) => toDate(a.by).getTime() - toDate(b.by).getTime())[0];
  const sl = goal && slById(goal.sl);
  const daysLeft = goal ? daysBetween(progress.current, goal.by) : 0;
  const urgency = !goal ? "" : daysLeft < 0 ? "late" : daysLeft <= 14 ? "soon" : "";

  return (
    <div className="stat-gauge">
      <div className="sg-head">
        <b>{stat(STAT_KEY[k], es)}</b>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={v} className="sg-rank" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} transition={{ duration: 0.18 }}>
            Rango {v} · {names[v - 1]}{v === 6 && " · MAX"}
          </motion.span>
        </AnimatePresence>
      </div>
      <SegmentBar value={v} max={6} min={1} label={stat(STAT_KEY[k], es)} tone="cyan" marker={goal?.need}
        onChange={n => update(p => { p.stats[k] = n; })} />
      {goal && sl ? (
        <div className={`sg-goal ${urgency}`}>
          <span className="sg-ic">{urgency === "late" ? "⚠" : "→"}</span>
          <span>
            Rango <b>{goal.need}</b> habilita a <Link to={`/p3r/sl/${sl.id}`}>{sl.name}</Link> ({arc(sl.arcana, es)})
            {daysLeft > 0 ? <> · la ruta lo empieza el <b>{shortDate(goal.by)}</b> ({daysLeft} días)</> : <> · <b>la ruta ya lo empezó el {shortDate(goal.by)}</b></>}
            <small>Dónde subir: {STAT_WHERE[k]}</small>
          </span>
        </div>
      ) : (
        <div className="sg-goal done"><span className="sg-ic">✓</span><span>Nada pendiente que dependa de esta estadística.</span></div>
      )}
    </div>
  );
}

// =========================================================
// 2. SOCIAL LINKS VS. LA RUTA
// =========================================================
type Filter = "todos" | "atrasados" | "hoy" | "max";
// Orden: primero lo que necesita atención
const ORDER: Record<RouteStatus, number> = { behind: 0, ok: 1, ahead: 2, notyet: 3, max: 4, auto: 5 };

const card: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: EASE } },
  exit: { opacity: 0, scale: 0.94, transition: { duration: 0.18 } },
};

function SocialLinksBoard({ infos }: { infos: Map<string, RouteInfo> }) {
  const { progress } = useProgress();
  const [filter, setFilter] = useState<Filter>("todos");
  const availToday = new Set(slAvailable(progress.current).map(s => s.id));

  // Orden CONGELADO: se recalcula al entrar, al cambiar de filtro o de día, pero NO al tocar un rango.
  // Si se reordenara en el acto, la tarjeta que estás editando se escaparía de debajo del mouse
  // (y no verías su animación). `infos` queda fuera de las dependencias a propósito.
  const order = useMemo(() => [...socialLinks].sort((a, b) => {
    const ia = infos.get(a.id)!, ib = infos.get(b.id)!;
    return ORDER[ia.status] - ORDER[ib.status] || ia.diff - ib.diff;
  }).map(s => s.id), [filter, progress.current]); // eslint-disable-line react-hooks/exhaustive-deps
  const sorted = order.map(id => slById(id)!);
  const lists: Record<Filter, SocialLink[]> = {
    todos: sorted,
    atrasados: sorted.filter(s => infos.get(s.id)!.status === "behind"),
    hoy: sorted.filter(s => availToday.has(s.id) && infos.get(s.id)!.status !== "max"),
    max: sorted.filter(s => infos.get(s.id)!.status === "max"),
  };
  const tabs: [Filter, string][] = [["todos", "Todos"], ["atrasados", "Atrasados"], ["hoy", "Disponibles hoy"], ["max", "Al máximo"]];

  return (
    <section className="sl-board">
      <div className="board-head">
        <h2 className="section-h">Social Links <small>comparados con la ruta al 100% al {shortDate(progress.current)}</small></h2>
        {/* LayoutGroup + layoutId propio: el indicador viaja entre filtros sin chocar con otros indicadores de la página */}
        <LayoutGroup id="sl-filter">
          <div className="months">
            {tabs.map(([k, l]) => (
              <button key={k} className={filter === k ? "active" : ""} onClick={() => setFilter(k)}>
                {filter === k && <motion.span layoutId="ind" className="seg-ind" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
                <span>{l}<small className="tab-count">{lists[k].length}</small></span>
              </button>
            ))}
          </div>
        </LayoutGroup>
      </div>

      {/* layout en cada tarjeta + popLayout: al filtrar, las que quedan se reacomodan volando a su lugar */}
      <motion.div className="sl-cards" layout>
        <AnimatePresence mode="popLayout" initial={false}>
          {lists[filter].map(sl => (
            <SLProgressCard key={sl.id} sl={sl} info={infos.get(sl.id)!} today={availToday.has(sl.id)} />
          ))}
        </AnimatePresence>
      </motion.div>
      {!lists[filter].length && (
        <p className="muted">{filter === "atrasados" ? "Ninguno atrasado. ¡Vas al día con la ruta! 🎉" : "Nada por acá."}</p>
      )}
    </section>
  );
}

const STATUS_LABEL: Record<RouteStatus, (d: number) => ReactNode> = {
  behind: d => <>{Math.abs(d)} atrás</>,
  ok: () => "Al día",
  ahead: d => <>+{d} adelantado</>,
  notyet: () => "Todavía no empieza",
  max: () => "MAX",
  auto: () => "Automático",
};

function SLProgressCard({ sl, info, today }: { sl: SocialLink; info: RouteInfo; today: boolean }) {
  const { es, slRank, update, progress } = useProgress();
  const r = slRank(sl.id);
  const love = !!progress.romance?.[sl.id];
  const maxed = !sl.auto && r >= 10;

  // ---------- Efectos de una sola vez ----------
  // Guardamos el rango anterior: si pasa de <10 a 10, dispara el "despertar".
  // (Al montar, prev = r: una tarjeta que YA estaba al máximo no lo dispara.)
  const prevRank = useRef(r);
  const [awaken, setAwaken] = useState(0);
  const [hearts, setHearts] = useState(0);
  useEffect(() => {
    if (r >= 10 && prevRank.current < 10) setAwaken(Date.now());
    prevRank.current = r;
  }, [r]);
  // Cada efecto se apaga solo; la limpieza cancela el timer si se dispara de nuevo antes.
  useEffect(() => { if (!awaken) return; const t = setTimeout(() => setAwaken(0), 1700); return () => clearTimeout(t); }, [awaken]);
  useEffect(() => { if (!hearts) return; const t = setTimeout(() => setHearts(0), 1200); return () => clearTimeout(t); }, [hearts]);

  const toggleLove = () => {
    update(p => { p.romance ??= {}; if (p.romance[sl.id]) delete p.romance[sl.id]; else p.romance[sl.id] = true; });
    if (!love) setHearts(Date.now());
  };

  return (
    <motion.div layout className={`slp ${info.status} ${sl.night ? "night" : ""} ${love ? "love" : ""} ${maxed ? "awake" : ""}`}
      variants={card} initial="hidden" animate="show" exit="exit">
      {/* Efectos en bucle: capas absolutas con overflow hidden, no tocan el layout */}
      {maxed && <Particles kind="awaken" count={14} seed={sl.num.length} />}
      {love && <Particles kind="hearts" count={7} seed={sl.id.length} />}

      <Link to={`/p3r/sl/${sl.id}`} className="slp-pic" title={`Ver respuestas de ${sl.name}`}><Portrait sl={sl} size="mini" /></Link>
      <div className="slp-main">
        <div className="slp-top">
          <Link to={`/p3r/sl/${sl.id}`} className="slp-name">{sl.name}</Link>
          {today && <span className="slp-today" title="Disponible en tu día actual">HOY</span>}
          {sl.romance && (
            <motion.button className={`slp-love ${love ? "on" : ""}`} onClick={toggleLove} whileTap={{ scale: 0.8 }}
              aria-pressed={love} title={love ? "En una relación (tocar para quitar)" : "Marcar que tenés una relación"}>
              {/* El corazón "late" cuando la relación está activa */}
              <motion.span animate={love ? { scale: [1, 1.25, 1, 1.15, 1] } : { scale: 1 }}
                transition={love ? { duration: 1.2, repeat: Infinity, repeatDelay: 0.6 } : { duration: 0.2 }}>♥</motion.span>
            </motion.button>
          )}
          <span className={`slp-status ${info.status}`}>{STATUS_LABEL[info.status](info.diff)}</span>
        </div>
        <div className="slp-arc">{arc(sl.arcana, es)} · {sl.num}{love && <span className="slp-rel"> · ♥ En relación</span>}</div>
        {sl.auto ? (
          <div className="slp-auto">Sube solo con la historia{info.next ? <> · próximo: R{info.next.rank} el {shortDate(info.next.day)}</> : null}</div>
        ) : (
          <>
            <SegmentBar value={r} max={10} label={`Rango de ${sl.name}`} marker={info.expected} tone={love ? "pink" : sl.night ? "green" : "gold"}
              onChange={n => update(p => { p.sl[sl.id] = n; })} />
            <div className="slp-route">
              <span>Tu rango <b>{r >= 10 ? "MAX" : r}</b></span>
              <span>Ruta <b>{info.expected}</b></span>
              {info.today && <span className="slp-hoy">hoy → R{info.today}</span>}
              {!info.today && info.next && info.status !== "max" && <span>próximo: R{info.next.rank} el {shortDate(info.next.day)}</span>}
            </div>
          </>
        )}
      </div>

      {/* Ráfaga de corazones al activar la relación: salen desde el botón en abanico */}
      <AnimatePresence>
        {hearts > 0 && (
          <div key={hearts} className="heart-burst" aria-hidden>
            {Array.from({ length: 9 }, (_, i) => {
              const ang = (-160 + i * 17.5) * (Math.PI / 180);
              return (
                <motion.i key={i} initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }}
                  animate={{ x: Math.cos(ang) * (40 + (i % 3) * 14), y: Math.sin(ang) * (30 + (i % 2) * 16) - 8, scale: 1, opacity: 0 }}
                  transition={{ duration: 0.9, ease: [0.2, 0.8, 0.3, 1] }}>♥</motion.i>
              );
            })}
          </div>
        )}
      </AnimatePresence>

      {/* Despertar al llegar al rango 10: columna de luz azul que sube + destello + cartel */}
      <AnimatePresence>
        {awaken > 0 && (
          <motion.div key={awaken} className="awaken-burst" aria-hidden initial={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.3 } }}>
            <motion.span className="aw-flash" initial={{ opacity: 0.9 }} animate={{ opacity: 0 }} transition={{ duration: 0.7 }} />
            <motion.span className="aw-pillar" initial={{ scaleY: 0, opacity: 1 }} animate={{ scaleY: [0, 1, 1], opacity: [1, 1, 0] }} transition={{ duration: 1.3, times: [0, 0.35, 1], ease: EASE }} />
            <motion.b className="aw-text" initial={{ opacity: 0, scale: 1.6, skewX: -12 }} animate={{ opacity: [0, 1, 1, 0], scale: [1.6, 1, 1, 0.95], skewX: -12 }}
              transition={{ duration: 1.6, times: [0, 0.2, 0.75, 1] }}>RANGO MÁXIMO</motion.b>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// =========================================================
// Copia de seguridad y borrado
// =========================================================
function DataPanel() {
  const { progress, reset, replace, portraits, setPortrait } = useProgress();
  const [paste, setPaste] = useState("");
  const [msg, setMsg] = useState("");

  const doExport = () => {
    // Blob + enlace temporal = forma estándar de descargar un archivo generado en el navegador.
    const blob = new Blob([JSON.stringify({ progress, portraits }, null, 1)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `p3r-progreso-${progress.current.replace("/", "-")}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const doImport = (text: string) => {
    try {
      const data = JSON.parse(text);
      // Acepta { progress, portraits } o directamente el objeto de progreso de la app vieja.
      const prog = data.progress ?? data;
      if (typeof prog !== "object" || !prog.current) throw new Error("sin progreso");
      replace(prog);
      Object.entries((data.portraits ?? {}) as Record<string, string>).forEach(([id, url]) => setPortrait(id, url));
      setMsg(`✓ Importado: día ${prog.current}, ${Object.keys(prog.done ?? {}).length} días completados.`);
      setPaste("");
    } catch {
      setMsg("✗ No pude leer eso. Asegurate de pegar el texto completo.");
    }
  };

  return (
    <motion.section className="panel data-panel" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.4, ease: EASE }}>
      <h3>Copia de seguridad</h3>
      <p className="muted">Descargá tu progreso (incluye retratos) o traelo desde otro navegador o desde la app vieja.</p>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <Btn onClick={doExport}>⬇ Exportar</Btn>
        <label className="btn ghost"><span>⬆ Importar archivo</span>
          <input type="file" accept="application/json,.json" hidden onChange={async e => { const f = e.target.files?.[0]; if (f) doImport(await f.text()); }} /></label>
        <Btn variant="ghost" onClick={() => { if (confirm("¿Borrar todo tu progreso guardado? No se puede deshacer.")) reset(); }}>Borrar todo el progreso</Btn>
      </div>
      <details style={{ marginTop: 12 }}>
        <summary className="muted" style={{ cursor: "pointer" }}>Traer el progreso de la app vieja (app/index.html)</summary>
        <ol className="muted" style={{ paddingLeft: 18, lineHeight: 1.6 }}>
          <li>Abrí la app vieja y presioná <b>F12</b> → pestaña <b>Console</b>.</li>
          <li>Pegá esto y Enter (copia todo al portapapeles):</li>
        </ol>
        <code className="snippet">{LEGACY_SNIPPET}</code>
        <textarea className="search paste" placeholder="3. Pegá acá con Ctrl+V…" value={paste} onChange={e => setPaste(e.target.value)} />
        <Btn onClick={() => doImport(paste)}>Importar texto pegado</Btn>
      </details>
      {msg && <p className="muted" style={{ marginTop: 10 }}><b>{msg}</b></p>}
    </motion.section>
  );
}
