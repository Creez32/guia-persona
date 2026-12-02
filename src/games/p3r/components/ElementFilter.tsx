// Filtro por elemento (compartido por Combate y Personas).
// Cada vista define sus propios modos: Combate usa "Débiles / Peligrosos", Personas "Resisten / Débiles".
import type { CSSProperties } from "react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useProgress } from "../state/progress";
import { ELEMENTS, ElementIcon } from "./ElementIcon";
import { AffLegend } from "./sections";

export interface FilterMode<M extends string> { key: M; label: string; tone?: "danger" | "good"; help: string }

export function ElementFilter<M extends string>({ selected, setSelected, mode, setMode, modes, id = "mode" }: {
  selected: Set<number>; setSelected: (s: Set<number>) => void; mode: M; setMode: (m: M) => void; modes: FilterMode<M>[]; id?: string;
}) {
  const { es } = useProgress();
  const toggle = (i: number) => { const n = new Set(selected); if (n.has(i)) n.delete(i); else n.add(i); setSelected(n); };
  const current = modes.find(m => m.key === mode);
  return (
    <div className="el-filter">
      <div className="el-buttons" role="group" aria-label="Filtrar por elemento">
        {ELEMENTS.map((e, i) => {
          const on = selected.has(i);
          return (
            <motion.button key={e.key} className={`el-btn ${on ? "on" : ""}`} style={{ "--el": e.color } as CSSProperties}
              aria-pressed={on} onClick={() => toggle(i)} whileTap={{ scale: 0.88 }} title={es ? e.es : e.en}>
              <ElementIcon el={e.key} size={22} />
              <small>{es ? e.es : e.en}</small>
            </motion.button>
          );
        })}
      </div>
      <div className="el-mode">
        <LayoutGroup id={id}>
          <div className="months">
            {modes.map(m => (
              <button key={m.key} className={`${mode === m.key ? "active" : ""} ${m.tone ?? ""}`} onClick={() => setMode(m.key)}>
                {mode === m.key && <motion.span layoutId="ind" className={`seg-ind ${m.tone ?? ""}`} transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
                <span>{m.label}</span>
              </button>
            ))}
          </div>
        </LayoutGroup>
        <AnimatePresence>
          {selected.size > 0 && (
            <motion.button className="el-clear" onClick={() => setSelected(new Set())} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }}>
              ✕ Limpiar ({selected.size})
            </motion.button>
          )}
        </AnimatePresence>
        <span className="el-help">{selected.size === 0 ? "Elegí uno o más elementos para filtrar." : current?.help}</span>
      </div>
      <AffLegend />
    </div>
  );
}
