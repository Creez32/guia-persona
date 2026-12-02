// "¿Cómo la consigo?": elegís la Persona que querés y lista todas las parejas que la producen.
import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "motion/react";
import { EASE } from "../../../../shared/motion/presets";
import { personaByName, recipesFor, type Persona } from "../../lib/fusion";
import { arc } from "../../lib/text";
import { useProgress } from "../../state/progress";
import { PersonaPicker } from "./FusionTab";

const PAGE = 40;

export function HowTab({ onOpen }: { onOpen: (list: Persona[], i: number) => void }) {
  const { es } = useProgress();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [dlcIng, setDlcIng] = useState(true);
  const [maxLvl, setMaxLvl] = useState(99);
  const [shown, setShown] = useState(PAGE);
  const name = params.get("p") ?? "";
  const target = personaByName.get(name);

  // 194 × 194 combinaciones: se calcula solo cuando cambia la Persona o el filtro de DLC.
  const all = useMemo(() => (target ? recipesFor(target, true, dlcIng) : []), [target, dlcIng]);
  const list = all.filter(r => r.maxLvl <= maxLvl);

  return (
    <div className="how">
      <div className="fu-pickers">
        <PersonaPicker id="how" label="Persona que querés" value={name} onChange={v => { setParams(v ? { p: v } : {}, { replace: true }); setShown(PAGE); }} />
        <label className="p-toggle"><input type="checkbox" checked={dlcIng} onChange={e => setDlcIng(e.target.checked)} /><span>Usar DLC como ingrediente</span></label>
        <label className="how-max"><span className="dp-k">Ingredientes hasta nivel</span>
          <input className="search" type="number" min={1} max={99} value={maxLvl} onChange={e => setMaxLvl(Math.max(1, Math.min(99, Number(e.target.value) || 99)))} />
        </label>
      </div>

      {target ? (
        <>
          <div className="how-target">
            <button className="how-name" onClick={() => onOpen([target], 0)}>{target.name}</button>
            <span>{arc(target.arc, es)} · Nivel {target.lvl}{target.dlc ? " · DLC" : ""}</span>
            <b className="how-count">{list.length} {list.length === 1 ? "receta" : "recetas"}</b>
          </div>
          {list.length ? (
            <div className="how-list">
              {list.slice(0, shown).map((r, i) => (
                <motion.button key={r.a.name + r.b.name} className="how-row" onClick={() => navigate(`/p3r/personas/fusion?a=${encodeURIComponent(r.a.name)}&b=${encodeURIComponent(r.b.name)}`)}
                  initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i, 20) * 0.02, duration: 0.25, ease: EASE }}
                  title="Abrir en la calculadora">
                  <span className="how-p"><b>{r.a.name}</b><small>{arc(r.a.arc, es)} · {r.a.lvl}</small></span>
                  <span className="how-plus">+</span>
                  <span className="how-p"><b>{r.b.name}</b><small>{arc(r.b.arc, es)} · {r.b.lvl}</small></span>
                  <span className="how-lv">máx. Nv {r.maxLvl}</span>
                  <span className="how-go">▶</span>
                </motion.button>
              ))}
              {list.length > shown && <button className="btn ghost how-more" onClick={() => setShown(s => s + PAGE)}><span>Mostrar {Math.min(PAGE, list.length - shown)} más</span></button>}
            </div>
          ) : <p className="muted">No hay recetas de fusión normal con esos filtros. Puede ser una fusión especial o del Social Link al máximo.</p>}
          <p className="muted fu-note">Ordenadas por el nivel del ingrediente más alto (las más fáciles primero). Tocá una para verla en la calculadora.</p>
        </>
      ) : <p className="fu-empty">Escribí el nombre de la Persona que querés conseguir.</p>}
    </div>
  );
}
