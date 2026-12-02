// =========================================================
// Pestaña "Equipo sugerido".
// Para los enemigos del bloque elegido, calcula a cuántos les pega cada miembro
// y busca el TRÍO que cubre más enemigos entre los tres (prueba todas las combinaciones).
// =========================================================
import { useMemo, type CSSProperties } from "react";
import { AnimatePresence, motion } from "motion/react";
import { EASE } from "../../../../shared/motion/presets";
import { Counter } from "../../../../shared/motion/Counter";
import { excel } from "../../data/excel";
import { PARTY, blocked, hits, type Member } from "../../lib/party";
import { useProgress } from "../../state/progress";
import { ELEMENTS, ElementIcon } from "../../components/ElementIcon";
import { affOf, type Aff } from "../../components/sections";
import type { Enemy } from "../../components/EnemyDrawer";

interface Target { enemy: Enemy }

export function PartyTab({ block, fallbackBlock, onOpen }: { block: string; fallbackBlock?: string; onOpen: (list: Enemy[], i: number) => void }) {
  const { progress, update, es } = useProgress();
  const scope = block !== "todos" ? block : fallbackBlock ?? "todos";
  const available = PARTY.filter(m => !progress.party || progress.party.includes(m.id));

  // Enemigos del bloque: sombras + guardianes + monad
  const targets: Target[] = useMemo(() => {
    const inScope = (w: string[]) => scope === "todos" || w.includes(scope);
    return [
      ...excel.shadows.filter(s => inScope(s.where)).map(s => ({ enemy: { kind: "sombra", name: s.name, aff: s.aff, blocks: s.where, drops: s.drops, gems: s.gems } as Enemy })),
      ...excel.guardians.filter(g => inScope([g.where])).map(g => ({ enemy: { kind: "guardian", name: g.name, aff: g.aff, blocks: [g.where], floor: g.floor } as Enemy })),
      ...excel.monad.filter(m => inScope([m.where])).map(m => ({ enemy: { kind: "monad", name: m.name, aff: m.aff, blocks: [m.where] } as Enemy })),
    ];
  }, [scope]);

  const stats = available.map(m => ({
    m,
    hit: targets.filter(t => hits(m, t.enemy.aff).length),
    risk: targets.filter(t => blocked(m, t.enemy.aff).length),
  })).sort((a, b) => b.hit.length - a.hit.length || a.risk.length - b.risk.length);

  // Mejor trío: el que más enemigos distintos cubre; si empatan, el que menos riesgos tiene.
  const trio = useMemo(() => {
    let best: { ids: Member[]; covered: Set<number>; risk: number } | null = null;
    const n = available.length;
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) {
      const ms = [available[a], available[b], available[c]];
      const covered = new Set<number>();
      let risk = 0;
      targets.forEach((t, i) => { if (ms.some(m => hits(m, t.enemy.aff).length)) covered.add(i); risk += ms.filter(m => blocked(m, t.enemy.aff).length).length; });
      if (!best || covered.size > best.covered.size || (covered.size === best.covered.size && risk < best.risk)) best = { ids: ms, covered, risk };
    }
    return best;
  }, [available, targets]);

  // Lo que el trío no cubre: qué elementos tendría que llevar el protagonista
  const uncovered = targets.filter((_, i) => !trio?.covered.has(i));
  const needed = ELEMENTS.map((el, i) => ({ el, i, n: uncovered.filter(t => affOf(t.enemy.aff[i]) === ("weak" as Aff)).length }))
    .filter(x => x.n).sort((a, b) => b.n - a.n).slice(0, 4);
  const pct = trio && targets.length ? (trio.covered.size / targets.length) * 100 : 0;

  const toggle = (id: string) => update(p => {
    const cur = p.party ?? PARTY.map(m => m.id);
    p.party = cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id];
  });

  return (
    <div className="party">
      <div className="party-pick">
        <span className="dp-k">¿Quiénes están en tu equipo?</span>
        <div className="party-chips">
          {PARTY.map(m => {
            const on = !progress.party || progress.party.includes(m.id);
            return (
              <motion.button key={m.id} className={`pc ${on ? "on" : ""}`} onClick={() => toggle(m.id)} whileTap={{ scale: 0.92 }} aria-pressed={on}>
                <span className="pc-face">{m.img && <img src={m.img} alt="" />}</span>
                <b>{m.name}</b>
                <span className="pc-els">{m.elements.map(i => <ElementIcon key={i} el={ELEMENTS[i].key} size={13} />)}</span>
              </motion.button>
            );
          })}
        </div>
        <p className="muted">Calculado para <b>{scope === "todos" ? "todo Tartarus" : scope}</b> ({targets.length} enemigos). Elegí un bloque arriba para cambiarlo.</p>
      </div>

      {trio && available.length >= 3 ? (
        <section className="trio">
          <div className="trio-ring" style={{ "--p": pct } as CSSProperties}>
            <svg viewBox="0 0 120 120" aria-hidden>
              <circle cx="60" cy="60" r="52" className="ring-bg" />
              {/* pathLength=100: así el trazo se anima de 0 a pct sin calcular la circunferencia */}
              <motion.circle cx="60" cy="60" r="52" className="ring-fg" pathLength={100} strokeDasharray="100"
                initial={{ strokeDashoffset: 100 }} animate={{ strokeDashoffset: 100 - pct }} transition={{ duration: 1, ease: EASE }} />
            </svg>
            <div className="ring-txt"><b><Counter value={pct} />%</b><small>cubiertos</small></div>
          </div>
          <div className="trio-main">
            <span className="dp-k">Equipo sugerido (protagonista + 3)</span>
            <div className="trio-members">
              <AnimatePresence mode="popLayout">
                {trio.ids.map((m, i) => (
                  <motion.div key={m.id} layout className="trio-m" initial={{ opacity: 0, y: 20, rotate: -4 }} animate={{ opacity: 1, y: 0, rotate: 0 }} exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ delay: i * 0.08, duration: 0.35, ease: EASE }}>
                    <span className="tm-face">{m.img && <img src={m.img} alt="" />}</span>
                    <b>{m.name}</b>
                    <small>{m.role}</small>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
            <p className="trio-sum">
              Entre los tres le pegan a la debilidad de <b>{trio.covered.size}</b> de {targets.length} enemigos.
              {needed.length > 0 && <> Para el resto, que el protagonista lleve: {needed.map(x => <span key={x.i} className="dr-pill" style={{ "--el": x.el.color } as CSSProperties}><ElementIcon el={x.el.key} size={15} />{es ? x.el.es : x.el.en} <small>×{x.n}</small></span>)}</>}
            </p>
          </div>
        </section>
      ) : <p className="muted">Elegí al menos 3 miembros para sugerir un equipo.</p>}

      <h2 className="section-h">Por miembro</h2>
      <div className="member-list">
        {stats.map(({ m, hit, risk }) => (
          <motion.div layout key={m.id} className="ml-row" transition={{ duration: 0.4, ease: EASE }}>
            <span className="tm-face">{m.img && <img src={m.img} alt="" />}</span>
            <div className="ml-main">
              <div className="ml-top"><b>{m.name}</b><span className="pc-els">{m.elements.map(i => <ElementIcon key={i} el={ELEMENTS[i].key} size={14} />)}</span>
                <span className="ml-n"><b>{hit.length}</b> débiles{risk.length > 0 && <em> · ⚠ {risk.length} lo bloquean</em>}</span></div>
              <div className="ml-bar"><motion.i initial={{ width: 0 }} animate={{ width: `${targets.length ? (hit.length / targets.length) * 100 : 0}%` }} transition={{ duration: 0.7, ease: EASE }} /></div>
              <div className="ml-enemies">
                {hit.slice(0, 14).map((t, i) => <button key={t.enemy.name + i} className="ml-enemy" onClick={() => onOpen(hit.map(h => h.enemy), i)}>{t.enemy.name}</button>)}
                {hit.length > 14 && <span className="muted">+{hit.length - 14} más</span>}
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
