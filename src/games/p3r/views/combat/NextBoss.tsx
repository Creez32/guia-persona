// Recuadro "Próximo combate de luna llena" (arriba de Combate).
import { useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { slideIn } from "../../../../shared/motion/presets";
import { nextMoonFight } from "../../lib/bosses";
import { shortDate, slug } from "../../lib/dates";
import { useProgress } from "../../state/progress";
import { ELEMENTS, ElementIcon } from "../../components/ElementIcon";
import { affOf } from "../../components/sections";
import type { Enemy } from "../../components/EnemyDrawer";

export function NextBoss({ onOpen }: { onOpen: (list: Enemy[], i: number) => void }) {
  const { progress, es } = useProgress();
  const [reveal, setReveal] = useState(false);
  const fight = nextMoonFight(progress.current);
  if (!fight) return null;
  const list: Enemy[] = fight.bosses.map(b => ({ kind: "jefe", name: b.name, aff: b.aff, blocks: [], moon: fight.day }));
  const when = fight.daysLeft === 0 ? "¡HOY!" : fight.daysLeft === 1 ? "mañana" : `en ${fight.daysLeft} días`;

  return (
    <motion.section className={`next-boss ${fight.daysLeft <= 3 ? "soon" : ""}`} variants={slideIn} initial="hidden" animate="show">
      <div className="nb-moon" aria-hidden>🌕</div>
      <div className="nb-head">
        <span className="dp-k">Próximo combate de luna llena</span>
        <b className="nb-when">{when}</b>
        <Link to={`/p3r/dia/${slug(fight.day)}`} className="nb-day">{shortDate(fight.day)} ▶</Link>
      </div>
      <div className="nb-bosses">
        {list.length ? list.map((b, i) => {
          const weak = ELEMENTS.filter((_, k) => affOf(b.aff[k]) === "weak");
          return (
            <button key={b.name} className="nb-boss" onClick={() => onOpen(list, i)} title="Ver ficha">
              <span className={`nb-name ${reveal ? "" : "spoiler"}`}>{reveal ? b.name : `Jefe ${i + 1}`}</span>
              <span className="nb-weak">
                {weak.length ? weak.map(w => <span key={w.key} style={{ "--el": w.color } as CSSProperties} title={es ? w.es : w.en}><ElementIcon el={w.key} size={16} /></span>)
                  : <small>sin debilidad fija</small>}
              </span>
            </button>
          );
        }) : <span className="muted">La hoja no tiene datos de este combate.</span>}
      </div>
      {list.length > 0 && !reveal && <button className="nb-reveal" onClick={() => setReveal(true)}>Mostrar nombres (spoiler)</button>}
    </motion.section>
  );
}
