// =========================================================
// Calculadora de fusión: dos Personas concretas → qué Persona sale.
// Animación: las dos cartas entran, se juntan, destellan y se da vuelta la carta del resultado.
// Las Personas elegidas viven en la URL (?a=…&b=…): así "Usar en la calculadora" funciona desde cualquier lado.
// =========================================================
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { EASE } from "../../../../shared/motion/presets";
import { ARCANA_ORDER, fuse, fuseArcana, personaByName, PERSONAS, type Persona } from "../../lib/fusion";
import { slByArcana } from "../../lib/socialLinks";
import { arc } from "../../lib/text";
import { useProgress } from "../../state/progress";
import { TarotCard } from "../../components/TarotCard";
import { PersonaArt, PersonaThumb } from "../../components/PersonaArt";
import { InheritFromParents } from "../../components/SkillList";

/** true si el cambio vino de elegir una opción del <datalist> (o de pegar), no de tipear letra por letra. */
export const pickedFromList = (e: { nativeEvent: Event }) => {
  const t = (e.nativeEvent as InputEvent).inputType;
  return t === undefined || t === "insertReplacementText" || t === "insertFromPaste";
};

export function PersonaPicker({ value, onChange, label, id }: { value: string; onChange: (v: string, picked: boolean) => void; label: string; id: string }) {
  const valid = personaByName.has(value);
  return (
    <label className={`pp ${value && !valid ? "invalid" : ""}`}>
      <span className="dp-k">{label}</span>
      {/* <datalist>: autocompletado nativo del navegador, sin librerías */}
      <input className="search" list={`${id}-list`} value={value} placeholder="Escribí un nombre…" onChange={e => onChange(e.target.value, pickedFromList(e))} />
      <datalist id={`${id}-list`}>{PERSONAS.map(p => <option key={p.name} value={p.name}>{p.arc} · Nv {p.lvl}</option>)}</datalist>
      {value && <button type="button" className="pp-x" onClick={() => onChange("", false)} aria-label="Borrar">✕</button>}
    </label>
  );
}

function ArcCard({ name }: { name: string }) {
  const { es } = useProgress();
  const sl = slByArcana(name);
  return sl ? <TarotCard id={sl.id} numeral={sl.num} name={arc(name, es)} night={sl.night} /> : null;
}

export function FusionTab({ onOpen }: { onOpen: (list: Persona[], i: number) => void }) {
  const { es, progress } = useProgress();
  const [params, setParams] = useSearchParams();
  const [dlc, setDlc] = useState(true);
  const [replay, setReplay] = useState(0);
  const aName = params.get("a") ?? "", bName = params.get("b") ?? "";
  const set = (k: "a" | "b", v: string) => { const n = new URLSearchParams(params); if (v) n.set(k, v); else n.delete(k); setParams(n, { replace: true }); };
  const A = personaByName.get(aName), B = personaByName.get(bName);
  const res = A && B && A.name !== B.name ? fuse(A, B, dlc) : null;

  return (
    <div className="fusion">
      <div className="fu-pickers">
        <PersonaPicker id="fa" label="Persona 1" value={aName} onChange={v => set("a", v)} />
        <button className="fu-swap" onClick={() => { const n = new URLSearchParams(params); n.set("a", bName); n.set("b", aName); setParams(n, { replace: true }); }} title="Intercambiar">⇄</button>
        <PersonaPicker id="fb" label="Persona 2" value={bName} onChange={v => set("b", v)} />
        <label className="p-toggle"><input type="checkbox" checked={dlc} onChange={e => setDlc(e.target.checked)} /><span>DLC como resultado</span></label>
      </div>

      {/* Escenario de la animación. key = la pareja: cambiar una Persona la vuelve a reproducir. */}
      <div className="fu-stage">
        {A && B && A.name !== B.name ? (
          <AnimatePresence mode="wait">
            <motion.div key={`${A.name}|${B.name}|${dlc}|${replay}`} className="fu-scene" initial={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.15 } }}>
              <motion.div className="fu-card left" initial={{ x: -220, opacity: 0, rotate: -12 }}
                animate={{ x: [-220, -90, -90, 0], opacity: [0, 1, 1, 0], rotate: [-12, -4, -4, 0] }} transition={{ duration: 1.2, times: [0, 0.35, 0.6, 0.78], ease: EASE }}>
                <ArcCard name={A.arc} /><b><PersonaThumb name={A.name} />{A.name}</b>
              </motion.div>
              <motion.div className="fu-card right" initial={{ x: 220, opacity: 0, rotate: 12 }}
                animate={{ x: [220, 90, 90, 0], opacity: [0, 1, 1, 0], rotate: [12, 4, 4, 0] }} transition={{ duration: 1.2, times: [0, 0.35, 0.6, 0.78], ease: EASE }}>
                <ArcCard name={B.arc} /><b><PersonaThumb name={B.name} />{B.name}</b>
              </motion.div>
              {/* destello en el momento en que las cartas se tocan */}
              <motion.span className="fu-flash" initial={{ scale: 0, opacity: 0 }} animate={{ scale: [0, 0, 2.2], opacity: [0, 1, 0] }} transition={{ duration: 1.25, times: [0, 0.72, 1] }} />
              {/* la carta del resultado se da vuelta (rotateY) */}
              <motion.button className={`fu-result ${res?.result ? "" : "none"}`} initial={{ rotateY: 180, opacity: 0, scale: 0.8 }}
                animate={{ rotateY: 0, opacity: 1, scale: 1 }} transition={{ delay: 0.85, duration: 0.6, ease: EASE }}
                onClick={() => res?.result && onOpen([res.result], 0)} disabled={!res?.result}>
                {res?.result ? <><PersonaArt name={res.result.name} className="fu-art" /><ArcCard name={res.result.arc} /><b>{res.result.name}</b><small>{arc(res.result.arc, es)} · Nivel {res.result.lvl}{res.result.dlc ? " · DLC" : ""}</small>
                  {progress.compendium?.[res.result.name] && <em className="fu-have">✓ Ya la tenés registrada</em>}</>
                  : <><span className="fu-q">?</span><small>Sin resultado</small></>}
              </motion.button>
            </motion.div>
          </AnimatePresence>
        ) : (
          <p className="fu-empty">{A && B ? "Elegí dos Personas distintas." : "Elegí dos Personas para fusionarlas."}</p>
        )}
      </div>

      {res && A && B && (
        <motion.div className="fu-explain" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2 }}>
          <p><b>{A.name}</b> ({arc(A.arc, es)} {A.lvl}) + <b>{B.name}</b> ({arc(B.arc, es)} {B.lvl})</p>
          <p>
            {res.same ? <>Mismo Arcano → la Persona de <b>{arc(res.arcana, es)}</b> con mayor nivel ≤ <b>{res.level}</b> (sin contar a las dos).</>
              : res.arcana ? <>Arcano: <b>{arc(A.arc, es)} + {arc(B.arc, es)} = {arc(res.arcana, es)}</b> · Nivel: ⌊({A.lvl} + {B.lvl}) / 2⌋ + 1 = <b>{res.level}</b> → la primera Persona de {arc(res.arcana, es)} con nivel ≥ {res.level}.</>
              : null}
          </p>
          {res.reason && <p className="fu-warn">⚠ {res.reason}</p>}
          {res.result && <InheritFromParents a={A.name} b={B.name} result={res.result.name} />}
          <button className="sort-reset" onClick={() => setReplay(r => r + 1)}>↻ Repetir animación</button>
        </motion.div>
      )}
      <p className="muted fu-note">Cálculo de <b>fusión normal</b> de 2 Personas, verificado contra las recetas de la guía DLC (coincide en el 91%). Las fusiones especiales (Shiva, Messiah, Satan, Chi You…) y las de 3 o más Personas no entran.</p>

      <ArcanaTable />
    </div>
  );
}

/** La tabla de Arcanos de antes (Arcano + Arcano), ahora como sección plegable. */
function ArcanaTable() {
  const { es } = useProgress();
  const [a, setA] = useState("Fool"), [b, setB] = useState("Magician");
  const r = fuseArcana(a, b);
  return (
    <details className="panel fu-arcana">
      <summary><h3>Tabla de Arcanos (Arcano + Arcano)</h3></summary>
      <div className="toolbar fusion-row">
        <select className="search select" value={a} onChange={e => setA(e.target.value)}>{ARCANA_ORDER.map(x => <option key={x} value={x}>{arc(x, es)}</option>)}</select>
        <b className="fus-op">+</b>
        <select className="search select" value={b} onChange={e => setB(e.target.value)}>{ARCANA_ORDER.map(x => <option key={x} value={x}>{arc(x, es)}</option>)}</select>
        <b className="fus-op">=</b>
        <AnimatePresence mode="wait">
          <motion.span key={r} className="fus-res" initial={{ opacity: 0, rotateX: -90 }} animate={{ opacity: 1, rotateX: 0 }} exit={{ opacity: 0, rotateX: 90 }} transition={{ duration: 0.25 }}>
            {r ? arc(r, es) : "—"}
          </motion.span>
        </AnimatePresence>
      </div>
    </details>
  );
}
