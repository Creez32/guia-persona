// Pestaña "Personas": lista con filtros (Arcano, nivel, DLC, afinidad) y orden por columnas.
import { useMemo, useState, type CSSProperties } from "react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { PERSONAS, ARCANA_ORDER, type Persona } from "../../lib/fusion";
import { slByArcana } from "../../lib/socialLinks";
import { arc } from "../../lib/text";
import { useProgress } from "../../state/progress";
import { ELEMENTS } from "../../components/ElementIcon";
import { ElementFilter, type FilterMode } from "../../components/ElementFilter";
import { TarotCard } from "../../components/TarotCard";
import { PersonaThumb } from "../../components/PersonaArt";
import { AffCell, AffHead, Check, DANGER, affOf } from "../../components/sections";

type Mode = "resist" | "weak";
const MODES: FilterMode<Mode>[] = [
  { key: "resist", label: "Resisten / anulan / reflejan", tone: "good", help: "Personas que te protegen de esos elementos (ideal contra un jefe)." },
  { key: "weak", label: "Débiles a esto", tone: "danger", help: "Personas que conviene NO llevar contra esos elementos." },
];
const AFF_SORT: Record<string, number> = { repel: 0, drain: 1, null: 2, res: 3, none: 4, weak: 5 };

export function ListTab({ q, onOpen }: { q: string; onOpen: (list: Persona[], i: number) => void }) {
  const { progress, update, es } = useProgress();
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [mode, setMode] = useState<Mode>("resist");
  const [range, setRange] = useState<[number, number]>([1, 99]);
  const [dlc, setDlc] = useState(true);
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 }>({ key: "", dir: 1 });
  const [onlyMissing, setOnlyMissing] = useState(false);
  // Compendio: las Personas que ya registraste
  const reg = progress.compendium ?? {};
  const regTotal = PERSONAS.filter(p => reg[p.name]).length;
  const toggleReg = (name: string, v: boolean) => update(pr => { pr.compendium ??= {}; if (v) pr.compendium[name] = true; else delete pr.compendium[name]; });
  const arcSel = progress.pArc ? (ARCANA_ORDER.includes(progress.pArc) ? progress.pArc : "") : "";

  const counts = useMemo(() => Object.fromEntries(ARCANA_ORDER.map(a => [a, PERSONAS.filter(p => p.arc === a).length])), []);
  const filtered = PERSONAS.filter(p => {
    if (arcSel && p.arc !== arcSel) return false;
    if (!dlc && p.dlc) return false;
    if (onlyMissing && reg[p.name]) return false;
    if (p.lvl < range[0] || p.lvl > range[1]) return false;
    if (q && !p.name.toLowerCase().includes(q)) return false;
    if (selected.size) {
      const affs = [...selected].map(i => affOf(p.aff[i]));
      if (mode === "resist" && !affs.some(a => a === "res" || (a && DANGER.includes(a)))) return false;
      if (mode === "weak" && !affs.includes("weak")) return false;
    }
    return true;
  });
  const sorted = sort.key ? [...filtered].sort((a, b) => {
    const v = (p: Persona) => sort.key === "name" ? p.name : sort.key === "arc" ? ARCANA_ORDER.indexOf(p.arc) : sort.key === "lvl" ? p.lvl
      : AFF_SORT[affOf(p.aff[Number(sort.key.slice(2))]) ?? "none"];
    const va = v(a), vb = v(b);
    return (typeof va === "number" && typeof vb === "number" ? va - vb : String(va).localeCompare(String(vb))) * sort.dir;
  }) : filtered;
  const sortBy = (key: string) => setSort(s => (s.key !== key ? { key, dir: 1 } : s.dir === 1 ? { key, dir: -1 } : { key: "", dir: 1 }));
  const arrow = (k: string) => (sort.key === k ? (sort.dir === 1 ? " ▲" : " ▼") : "");
  const sortLabel = sort.key === "name" ? "nombre" : sort.key === "arc" ? "Arcano" : sort.key === "lvl" ? "nivel" : ELEMENTS[Number(sort.key.slice(2))]?.es.toLowerCase();
  const sig = `${q}|${arcSel}|${range}|${dlc}|${onlyMissing}|${[...selected]}|${mode}|${sort.key}${sort.dir}`;

  return (
    <>
      {/* Arcanos como cartas de tarot */}
      <LayoutGroup id="arc-cards">
        <div className="arc-cards" role="group" aria-label="Filtrar por Arcano">
          <button className={`arc-card all ${arcSel ? "" : "on"}`} onClick={() => update(p => { p.pArc = ""; })}>
            <b>Todos</b><small>{PERSONAS.length}</small>
          </button>
          {ARCANA_ORDER.map(a => {
            const sl = slByArcana(a);
            const on = arcSel === a;
            return (
              <motion.button key={a} className={`arc-card ${on ? "on" : ""}`} onClick={() => update(p => { p.pArc = on ? "" : a; })}
                whileHover={{ y: -5, rotate: -2 }} whileTap={{ scale: 0.94 }} title={arc(a, es)}>
                {sl && <TarotCard id={sl.id} numeral={sl.num} name={arc(a, es)} night={sl.night} />}
                <small>{PERSONAS.filter(p => p.arc === a && reg[p.name]).length}/{counts[a]}</small>
                {on && <motion.span layoutId="arc-ring" className="arc-ring" transition={{ type: "spring", stiffness: 500, damping: 36 }} />}
              </motion.button>
            );
          })}
        </div>
      </LayoutGroup>

      <ElementFilter selected={selected} setSelected={setSelected} mode={mode} setMode={setMode} modes={MODES} id="p-mode" />

      {/* Progreso del compendio */}
      <div className="comp-bar">
        <span className="dp-k">Mi compendio</span>
        <div className="mini-bar"><motion.i initial={false} animate={{ width: `${(regTotal / PERSONAS.length) * 100}%` }} transition={{ duration: 0.5 }} /></div>
        <b>{regTotal} / {PERSONAS.length}</b>
        <label className="p-toggle"><input type="checkbox" checked={onlyMissing} onChange={e => setOnlyMissing(e.target.checked)} /><span>Solo las que me faltan</span></label>
      </div>

      <div className="p-toolbar">
        <LevelRange value={range} onChange={setRange} />
        <label className="p-toggle"><input type="checkbox" checked={dlc} onChange={e => setDlc(e.target.checked)} /><span>Incluir DLC</span></label>
        <div className="table-count">
          <span><b>{sorted.length}</b> de {PERSONAS.length}{arcSel ? ` · ${arc(arcSel, es)}` : ""}</span>
          <AnimatePresence>
            {sort.key && (
              <motion.span className="sort-info" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }}>
                Ordenado por <b>{sortLabel}</b> {sort.dir === 1 ? "▲" : "▼"}
                <button className="sort-reset" onClick={() => setSort({ key: "", dir: 1 })}>↺ Orden por defecto</button>
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="table-wrap">
        <table className="dt aff-table">
          <thead>
            <tr>
              <th className="th-reg" title="Registrada en tu compendio">✓</th>
              <th className="sortable" onClick={() => sortBy("name")}>Persona{arrow("name")}</th>
              <th className="sortable" onClick={() => sortBy("arc")}>Arcano{arrow("arc")}</th>
              <th className="sortable" onClick={() => sortBy("lvl")}>Nv.{arrow("lvl")}</th>
              <AffHead selected={selected} onSort={i => sortBy(`el${i}`)} sortKey={sort.key} />
            </tr>
          </thead>
          <motion.tbody key={sig} initial={{ opacity: 0.2 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
            {sorted.map((p, idx) => {
              const open = () => onOpen(sorted, idx);
              return (
                <tr key={p.id + p.name} className={`clickable ${reg[p.name] ? "registered" : ""}`} tabIndex={0} onClick={open} onKeyDown={e => { if (e.key === "Enter") open(); }}>
                  {/* stopPropagation: marcar la casilla no abre la ficha */}
                  <td className="td-reg" onClick={e => e.stopPropagation()}><Check checked={!!reg[p.name]} onChange={v => toggleReg(p.name, v)} /></td>
                  <td className="nm"><span className="nm-in"><PersonaThumb name={p.name} />{p.name}{p.dlc && <span className="dlc">DLC</span>}</span></td>
                  <td className="p-arc">{arc(p.arc, es)}</td>
                  <td><b className="p-lvl">{p.lvl}</b></td>
                  {p.aff.map((a, i) => {
                    const af = affOf(a);
                    // en modo "resisten", resaltamos en verde las celdas que protegen
                    const good = selected.has(i) && mode === "resist" && !!af && (af === "res" || DANGER.includes(af));
                    return <AffCell key={i} v={a} selected={selected.has(i)} danger={selected.has(i) && mode === "weak" && af === "weak"} good={good} />;
                  })}
                </tr>
              );
            })}
          </motion.tbody>
        </table>
        {!sorted.length && <p className="muted" style={{ padding: 12 }}>Ninguna Persona coincide con los filtros.</p>}
      </div>
    </>
  );
}

/**
 * Rango de nivel con DOS deslizadores sobre la misma pista.
 * Truco: dos <input type="range"> superpuestos; solo sus "pulgares" reciben el mouse (pointer-events).
 */
function LevelRange({ value: [lo, hi], onChange }: { value: [number, number]; onChange: (v: [number, number]) => void }) {
  const pct = (n: number) => ((n - 1) / 98) * 100;
  return (
    <div className="lvl-range">
      <span className="dp-k">Nivel</span>
      <div className="lr-track" style={{ "--lo": `${pct(lo)}%`, "--hi": `${pct(hi)}%` } as CSSProperties}>
        <input type="range" min={1} max={99} value={lo} aria-label="Nivel mínimo" onChange={e => onChange([Math.min(Number(e.target.value), hi), hi])} />
        <input type="range" min={1} max={99} value={hi} aria-label="Nivel máximo" onChange={e => onChange([lo, Math.max(Number(e.target.value), lo)])} />
      </div>
      <b className="lr-val">{lo}–{hi}</b>
      {(lo !== 1 || hi !== 99) && <button className="sort-reset" onClick={() => onChange([1, 99])}>↺</button>}
    </div>
  );
}
