// =========================================================
// Ficha de enemigo: panel lateral que entra desde la derecha.
// - Portal a <body> (así un transform de la página no lo "encierra").
// - ← → recorren la lista filtrada; el contenido se desliza según la dirección.
// - Esc o tocar el fondo lo cierra.
// =========================================================
import { useEffect, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, type Variants } from "motion/react";
import { EASE } from "../../../shared/motion/presets";
import { shortDate, slug } from "../lib/dates";
import { BLOCKS, EVERYWHERE, blockIndex, routeReachesFloor, towerBlocks } from "../lib/tartarus";
import { TowerMap } from "./TowerMap";
import { PARTY, blocked, hits } from "../lib/party";
import { useProgress } from "../state/progress";
import { ELEMENTS, ElementIcon } from "./ElementIcon";
import { AFF_LABEL, DANGER, affOf } from "./sections";

export interface Enemy {
  kind: "sombra" | "guardian" | "monad" | "jefe";
  name: string;
  aff: string[];
  blocks: string[];
  floor?: number;
  drops?: { item: string; value: number | string }[];
  gems?: string[];
  lvl?: number | string;
  moon?: string | null;
}
const KIND_LABEL = { sombra: "Sombra", guardian: "Guardián", monad: "Puerta Monad", jefe: "Jefe de historia" };

const swap: Variants = {
  enter: (d: number) => ({ opacity: 0, x: d * 50 }),
  center: { opacity: 1, x: 0, transition: { duration: 0.28, ease: EASE } },
  exit: (d: number) => ({ opacity: 0, x: d * -50, transition: { duration: 0.18 } }),
};

export function EnemyDrawer({ list, index, onClose, onIndex }: { list: Enemy[] | null; index: number; onClose: () => void; onIndex: (i: number) => void }) {
  const open = !!list && list.length > 0;
  const [dir, setDir] = useState(0);
  const go = (d: number) => { if (!list) return; setDir(d); onIndex((index + d + list.length) % list.length); };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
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
          <motion.aside key="panel" className="drawer" role="dialog" aria-modal="true" aria-label="Ficha de enemigo"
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
              <motion.div key={list![index].name + index} custom={dir} variants={swap} initial="enter" animate="center" exit="exit">
                <EnemyBody e={list![index]} />
              </motion.div>
            </AnimatePresence>
          </motion.aside>
        </>
      )}
    </AnimatePresence>,
    document.body,
  );
}

function EnemyBody({ e }: { e: Enemy }) {
  const { es } = useProgress();
  const [reveal, setReveal] = useState(e.kind !== "jefe");
  const weak = ELEMENTS.map((el, i) => ({ el, i, a: affOf(e.aff[i]) })).filter(x => x.a === "weak");
  const avoid = ELEMENTS.map((el, i) => ({ el, i, a: affOf(e.aff[i]) })).filter(x => x.a && DANGER.includes(x.a));
  const helpers = PARTY.map(m => ({ m, h: hits(m, e.aff), b: blocked(m, e.aff) })).filter(x => x.h.length).sort((a, b) => b.h.length - a.h.length);
  const careful = PARTY.map(m => ({ m, b: blocked(m, e.aff) })).filter(x => x.b.length);
  const reach = e.kind === "guardian" && e.floor ? routeReachesFloor(e.floor) : null;
  const changes = e.aff.some(a => String(a).includes("*"));

  return (
    <div className="dr-body">
      <div className="dr-kind">{KIND_LABEL[e.kind]}</div>
      <h2 className={`dr-name ${reveal ? "" : "spoiler"}`} onClick={() => setReveal(true)} title={reveal ? undefined : "Tocá para revelar"}>{e.name}</h2>

      <div className="dr-meta">
        {e.blocks.map(b => { const bl = BLOCKS[blockIndex(b)]; return <span key={b} className="bl-tag" style={{ "--bc": bl?.color } as CSSProperties}>{b}</span>; })}
        {e.floor != null && <span>Piso <b>{e.floor}</b></span>}
        {e.lvl ? <span>Nivel <b>{e.lvl}</b></span> : null}
        {reach && <span>La ruta llega el <Link to={`/p3r/dia/${slug(reach)}`}>{shortDate(reach)}</Link></span>}
        {e.moon && <span>🌕 Luna llena del <Link to={`/p3r/dia/${slug(e.moon)}`}>{shortDate(e.moon)}</Link></span>}
      </div>

      {/* Dónde aparece: mini torre con sus bloques encendidos (si aparece en 2 zonas, se encienden 2 pisos) */}
      {e.blocks.length > 0 && (
        <div className="dr-where">
          <TowerMap compact highlight={towerBlocks(e.name, e.blocks)} />
          <div className="dr-where-txt">
            <span className="dr-k">Aparece en</span>
            {EVERYWHERE.has(e.name)
              ? <p>Todos los bloques: puede aparecer en cualquier piso si te quedás mucho tiempo.</p>
              : e.blocks.map(bn => { const bl = BLOCKS[blockIndex(bn)]; return <p key={bn}><b style={{ color: bl?.color }}>{bn}</b> · pisos {bl?.from}–{bl?.to}</p>; })}
          </div>
        </div>
      )}

      {/* Afinidades en grande: 3×3, cada celda entra con un pequeño retraso */}
      <div className="dr-grid">
        {ELEMENTS.map((el, i) => {
          const a = affOf(e.aff[i]);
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
      {changes && <p className="muted dr-note">⚠ Algunas afinidades cambian durante el combate (marcadas con * en la hoja).</p>}

      <div className="dr-keys">
        <div className="dr-key good">
          <span className="dr-k">Pegale con</span>
          {weak.length ? weak.map(w => <span key={w.i} className="dr-pill" style={{ "--el": w.el.color } as CSSProperties}><ElementIcon el={w.el.key} size={18} />{es ? w.el.es : w.el.en}</span>)
            : <span className="muted">No tiene debilidades: usá ataques fuertes o Almighty.</span>}
        </div>
        {avoid.length > 0 && (
          <div className="dr-key bad">
            <span className="dr-k">Evitá</span>
            {avoid.map(w => <span key={w.i} className="dr-pill bad" style={{ "--el": w.el.color } as CSSProperties}><ElementIcon el={w.el.key} size={18} />{es ? w.el.es : w.el.en} <small>({AFF_LABEL[w.a!].short})</small></span>)}
          </div>
        )}
      </div>

      <h3 className="dr-h">Quién le pega</h3>
      {helpers.length ? (
        <div className="dr-party">
          {helpers.map(({ m, h }) => (
            <div key={m.id} className="dr-member">
              <span className="dr-face">{m.img && <img src={m.img} alt="" />}</span>
              <b>{m.name}</b>
              <span className="dr-els">{h.map(i => <ElementIcon key={i} el={ELEMENTS[i].key} size={15} />)}</span>
            </div>
          ))}
        </div>
      ) : <p className="muted">Nadie del equipo explota una debilidad: queda en manos del protagonista.</p>}
      {careful.length > 0 && (
        <p className="dr-warn">⚠ Cuidado con: {careful.map(({ m, b }) => <span key={m.id}><b>{m.name}</b> ({b.map(i => (es ? ELEMENTS[i].es : ELEMENTS[i].en)).join(", ")}) </span>)}</p>
      )}

      {e.drops && e.drops.length > 0 && (
        <>
          <h3 className="dr-h">Botín</h3>
          <div className="dr-drops">
            {e.drops.map((d, i) => <div key={i} className="dr-drop"><span>{d.item}</span><b className="yen">{typeof d.value === "number" ? `${d.value.toLocaleString("es")} ¥` : d.value}</b></div>)}
            {e.gems && e.gems.length > 0 && <div className="dr-gems">Gemas: {e.gems.map(g => <span key={g} className="pchip">{g}</span>)}</div>}
          </div>
        </>
      )}
    </div>
  );
}
