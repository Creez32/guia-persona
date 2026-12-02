// Contenido de cada desplegable. Lo usan el panel de escritorio y el acordeón del celular.
import { Link } from "react-router-dom";
import { motion, type Variants } from "motion/react";
import { EASE } from "../../../shared/motion/presets";
import type { MenuItem } from "../menu";
import { MONTHS, toDate } from "../lib/dates";
import { arc } from "../lib/text";
import { sortedSL } from "../lib/socialLinks";
import { excel } from "../data/excel";
import { useProgress } from "../state/progress";
import { usePortraitSrc, Tarot } from "./bits";
import type { SocialLink } from "../data/types";

// Los ítems entran escalonados. El contenedor solo define el ritmo; cada hijo, el movimiento.
const list: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.025, delayChildren: 0.04 } } };
const item: Variants = {
  hidden: { opacity: 0, x: -14 },
  show: { opacity: 1, x: 0, transition: { duration: 0.25, ease: EASE } },
};

export function MenuContent({ m, onPick, compact = false }: { m: MenuItem; onPick?: () => void; compact?: boolean }) {
  if (m.kind === "months") return <Months onPick={onPick} compact={compact} />;
  if (m.kind === "sl") return <SLGrid onPick={onPick} compact={compact} />;
  return <List m={m} onPick={onPick} />;
}

function List({ m, onPick }: { m: MenuItem; onPick?: () => void }) {
  const { progress } = useProgress();
  // Contadores que dependen de tu progreso (los fijos vienen en menu.ts)
  const done = Object.keys(progress.req ?? {}).length;
  const live: Record<string, number> = { "elizabeth/pendientes": excel.requests.length - done, "elizabeth/hechas": done };
  return (
    <motion.ul className="dd-list" variants={list} initial="hidden" animate="show">
      {m.children!.map(c => (
        <motion.li key={c.to} variants={item}>
          <Link to={`/p3r/${c.to}`} onClick={onPick} className="dd-link">
            <span className="dd-label">{c.label}</span>
            {(live[c.to] ?? c.count) != null && <small className="dd-count">{live[c.to] ?? c.count}</small>}
            {c.hint && <span className="dd-hint">{c.hint}</span>}
          </Link>
        </motion.li>
      ))}
    </motion.ul>
  );
}

function Months({ onPick, compact }: { onPick?: () => void; compact: boolean }) {
  const { progress } = useProgress();
  const cur = toDate(progress.current).getMonth() + 1;
  return (
    <motion.div className={`dd-months ${compact ? "compact" : ""}`} variants={list} initial="hidden" animate="show">
      {MONTHS.map(([m, name]) => (
        <motion.div key={m} variants={item}>
          <Link to={`/p3r/calendario/${m}`} onClick={onPick} className={`dd-month ${m === cur ? "on" : ""}`}>
            <b>{name.slice(0, 3)}</b><small>{m >= 4 ? 2009 : 2010}</small>
          </Link>
        </motion.div>
      ))}
    </motion.div>
  );
}

function SLGrid({ onPick, compact }: { onPick?: () => void; compact: boolean }) {
  const list2 = sortedSL("arcano");
  return (
    <div className="dd-sl-wrap">
      <motion.div className={`dd-sl ${compact ? "compact" : ""}`} variants={{ hidden: {}, show: { transition: { staggerChildren: 0.012 } } }} initial="hidden" animate="show">
        {list2.map(sl => <SLFace key={sl.id} sl={sl} onPick={onPick} />)}
      </motion.div>
      <Link to="/p3r/sl" onClick={onPick} className="dd-all">Ver todos los Social Links ▶</Link>
    </div>
  );
}

function SLFace({ sl, onPick }: { sl: SocialLink; onPick?: () => void }) {
  const { es, slRank } = useProgress();
  const src = usePortraitSrc(sl);
  const r = slRank(sl.id);
  return (
    <motion.div variants={{ hidden: { opacity: 0, scale: 0.7 }, show: { opacity: 1, scale: 1, transition: { duration: 0.2 } } }}>
      <Link to={`/p3r/sl/${sl.id}`} onClick={onPick} className={`dd-face ${sl.night ? "night" : ""}`} title={`${sl.name} · ${arc(sl.arcana, es)}`}>
        <span className="dd-face-pic">{src ? <img src={src} alt="" /> : <Tarot sl={sl} />}</span>
        <span className="dd-face-txt"><b>{sl.num}</b>{arc(sl.arcana, es)}</span>
        {!sl.auto && <i className="dd-face-rank" style={{ width: `${r * 10}%` }} />}
      </Link>
    </motion.div>
  );
}
