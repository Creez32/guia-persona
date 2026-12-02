// =========================================================
// Ficha de Persona: panel lateral (mismo patrón que la ficha de enemigo).
// Muestra afinidades, su Arcano y Social Link, si es la Persona del rango máximo,
// de qué pares de Arcanos sale y atajos a la calculadora / "¿Cómo la consigo?".
// =========================================================
import { useEffect, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion, type Variants } from "motion/react";
import { EASE } from "../../../shared/motion/presets";
import { arcanaPairsFor, type Persona } from "../lib/fusion";
import { slByArcana } from "../lib/socialLinks";
import { arc } from "../lib/text";
import { useProgress } from "../state/progress";
import { ELEMENTS, ElementIcon } from "./ElementIcon";
import { AFF_LABEL, DANGER, affOf } from "./sections";
import { TarotCard } from "./TarotCard";
import { PersonaArt } from "./PersonaArt";
import { InheritChips, SkillList } from "./SkillList";
import { useTeam } from "../state/team";

const swap: Variants = {
  enter: (d: number) => ({ opacity: 0, x: d * 50 }),
  center: { opacity: 1, x: 0, transition: { duration: 0.28, ease: EASE } },
  exit: (d: number) => ({ opacity: 0, x: d * -50, transition: { duration: 0.18 } }),
};

export function PersonaDrawer({ list, index, onClose, onIndex }: { list: Persona[] | null; index: number; onClose: () => void; onIndex: (i: number) => void }) {
  const open = !!list && list.length > 0;
  const [dir, setDir] = useState(0);
  const go = (d: number) => { if (!list) return; setDir(d); onIndex((index + d + list.length) % list.length); };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).matches("input, textarea")) return;
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <motion.div key="bg" className="drawer-bg" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.aside key="panel" className="drawer" role="dialog" aria-modal="true" aria-label="Ficha de Persona"
            initial={{ x: "105%" }} animate={{ x: 0 }} exit={{ x: "105%" }} transition={{ type: "spring", stiffness: 320, damping: 34 }}>
            <div className="dr-top">
              <span className="dr-pos">{index + 1} / {list!.length}</span>
              {list!.length > 1 && <>
                <button className="btn ghost dr-nav" onClick={() => go(-1)} aria-label="Anterior"><span>◀</span></button>
                <button className="btn ghost dr-nav" onClick={() => go(1)} aria-label="Siguiente"><span>▶</span></button>
              </>}
              <button className="dr-x" onClick={onClose} aria-label="Cerrar">✕</button>
            </div>
            <AnimatePresence mode="wait" custom={dir} initial={false}>
              <motion.div key={list![index].name} custom={dir} variants={swap} initial="enter" animate="center" exit="exit">
                <PersonaBody p={list![index]} onClose={onClose} />
              </motion.div>
            </AnimatePresence>
          </motion.aside>
        </>
      )}
    </AnimatePresence>,
    document.body,
  );
}

function PersonaBody({ p, onClose }: { p: Persona; onClose: () => void }) {
  const { es, slRank, progress, update } = useProgress();
  const navigate = useNavigate();
  const registered = !!progress.compendium?.[p.name];
  const { has, add, remove, full } = useTeam();
  const inTeam = has(p.name);
  const toggleReg = () => update(pr => { pr.compendium ??= {}; if (registered) delete pr.compendium[p.name]; else pr.compendium[p.name] = true; });
  const sl = slByArcana(p.arc);
  const rank = sl ? slRank(sl.id) : 0;
  const isMax = !!sl?.maxPersona && sl.maxPersona.toLowerCase() === p.name.toLowerCase();
  const resists = ELEMENTS.map((el, i) => ({ el, i, a: affOf(p.aff[i]) })).filter(x => x.a && (x.a === "res" || DANGER.includes(x.a)));
  const weak = ELEMENTS.map((el, i) => ({ el, i, a: affOf(p.aff[i]) })).filter(x => x.a === "weak");
  const pairs = arcanaPairsFor(p.arc);
  const goto = (path: string) => { onClose(); navigate(path); };

  return (
    <div className="dr-body">
      <PersonaArt name={p.name} className="pd-art" />
      <div className="pd-head">
        {sl && <div className="pd-card"><TarotCard id={sl.id} numeral={sl.num} name={arc(p.arc, es)} night={sl.night} /></div>}
        <div>
          <div className="dr-kind">Persona · {arc(p.arc, es)}</div>
          <h2 className="dr-name">{p.name}</h2>
          <div className="dr-meta">
            <span>Nivel base <b>{p.lvl}</b></span>
            {p.dlc && <span className="dlc">DLC</span>}
            {isMax && <span className="pd-max">★ Rango máximo</span>}
            <motion.button className={`pd-reg ${registered ? "on" : ""}`} onClick={toggleReg} whileTap={{ scale: 0.9 }}>
              {registered ? "✓ En tu compendio" : "+ Marcar registrada"}
            </motion.button>
            {/* El sesgo va en `style` (skewX de Motion) y no en el CSS: así convive con whileTap sin pisarse. */}
            <motion.button className={`pd-team ${inTeam ? "on" : ""}`} style={{ skewX: -10 }} whileTap={{ scale: 0.9 }}
              onClick={() => (inTeam ? remove(p.name) : add(p.name))} disabled={!inTeam && full}
              title={!inTeam && full ? "Tu equipo ya tiene 12 Personas" : undefined}>
              {inTeam ? "✓ En mi equipo" : "+ A mi equipo"}
            </motion.button>
          </div>
        </div>
      </div>

      <div className="dr-grid">
        {ELEMENTS.map((el, i) => {
          const a = affOf(p.aff[i]);
          return (
            <motion.div key={el.key} className={`dr-cell ${a ?? "none"}`} style={{ "--el": el.color } as CSSProperties}
              initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.04 * i, duration: 0.25 }}>
              <ElementIcon el={el.key} size={26} />
              <small>{es ? el.es : el.en}</small>
              <b>{a ? (es ? AFF_LABEL[a].es : AFF_LABEL[a].en) : "—"}</b>
            </motion.div>
          );
        })}
      </div>

      <div className="dr-keys">
        <div className="dr-key good">
          <span className="dr-k">Te protege de</span>
          {resists.length ? resists.map(r => <span key={r.i} className="dr-pill" style={{ "--el": r.el.color } as CSSProperties}><ElementIcon el={r.el.key} size={16} />{es ? r.el.es : r.el.en} <small>({AFF_LABEL[r.a!].short})</small></span>)
            : <span className="muted">Nada en especial.</span>}
        </div>
        {weak.length > 0 && (
          <div className="dr-key bad">
            <span className="dr-k">Débil a</span>
            {weak.map(w => <span key={w.i} className="dr-pill bad" style={{ "--el": w.el.color } as CSSProperties}><ElementIcon el={w.el.key} size={16} />{es ? w.el.es : w.el.en}</span>)}
          </div>
        )}
      </div>

      <SkillList persona={p.name} />
      <InheritChips persona={p.name} />

      {sl && (
        <>
          <h3 className="dr-h">Social Link de su Arcano</h3>
          <Link to={`/p3r/sl/${sl.id}`} className={`pd-sl ${isMax && rank < 10 ? "locked" : ""}`} onClick={onClose}>
            <b>{sl.name}</b>
            <span>Tu rango: <b>{rank >= 10 ? "MAX" : rank}</b></span>
            <small>{isMax
              ? rank >= 10 ? "✓ Ya podés fusionarla: tenés el Social Link al máximo." : "🔒 Se desbloquea al llevar este Social Link al rango 10."
              : "Al fusionarla con este Social Link alto, gana EXP extra."}</small>
          </Link>
        </>
      )}

      <h3 className="dr-h">De qué Arcanos sale</h3>
      <div className="pd-pairs">
        {pairs.length ? pairs.map(([a, b]) => <span key={a + b} className="pchip">{arc(a, es)} + {arc(b, es)}</span>) : <span className="muted">Ningún par de Arcanos distintos (solo fusión del mismo Arcano o especial).</span>}
      </div>

      <div className="pd-actions">
        <button className="btn" onClick={() => goto(`/p3r/personas/como?p=${encodeURIComponent(p.name)}`)}><span>¿Cómo la consigo? ▶</span></button>
        <button className="btn ghost" onClick={() => goto(`/p3r/personas/fusion?a=${encodeURIComponent(p.name)}`)}><span>Usar en la calculadora</span></button>
      </div>
    </div>
  );
}
