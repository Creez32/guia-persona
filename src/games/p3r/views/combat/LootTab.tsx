// Pestaña "Botín y yenes": qué sombras dan más plata en cada bloque y quién suelta cada gema.
import { useState, type CSSProperties } from "react";
import { motion } from "motion/react";
import { EASE } from "../../../../shared/motion/presets";
import { excel } from "../../data/excel";
import { BLOCKS, blockIndex } from "../../lib/tartarus";
import type { Enemy } from "../../components/EnemyDrawer";

export const shadowEnemy = (i: number): Enemy => {
  const s = excel.shadows[i];
  return { kind: "sombra", name: s.name, aff: s.aff, blocks: s.where, drops: s.drops, gems: s.gems };
};

export function LootTab({ q, block, onOpen }: { q: string; block: string; onOpen: (list: Enemy[], i: number) => void }) {
  const [gem, setGem] = useState<string | null>(null);
  const inBlock = (where: string[]) => block === "todos" || where.includes(block);

  // Todos los objetos, de mayor a menor valor
  const drops = excel.shadows.flatMap((s, si) => s.drops.map(d => ({ ...d, si, shadow: s.name, where: s.where })))
    .filter(d => typeof d.value === "number" && inBlock(d.where))
    .filter(d => !q || `${d.item} ${d.shadow}`.toLowerCase().includes(q))
    .sort((a, b) => (b.value as number) - (a.value as number));
  const top = drops.slice(0, 15);
  const max = (top[0]?.value as number) || 1;
  // Escala de raíz cuadrada: unas pocas monedas valen decenas de miles y aplastarían las demás barras.

  const gems = [...new Set(excel.shadows.flatMap(s => s.gems))].sort();
  const gemShadows = gem ? excel.shadows.map((s, i) => ({ s, i })).filter(({ s }) => s.gems.includes(gem) && inBlock(s.where)) : [];
  const open = (indexes: number[], at: number) => onOpen(indexes.map(shadowEnemy), at);

  return (
    <div className="loot">
      <section>
        <h2 className="section-h">💰 Mejor botín {block === "todos" ? "de todo Tartarus" : <>en <span style={{ color: BLOCKS[blockIndex(block)]?.color }}>{block}</span></>}</h2>
        <p className="muted">Lo que más yenes da al venderlo en la tienda de antigüedades. Tocá uno para ver la sombra.</p>
        <div className="loot-list">
          {top.map((d, i) => (
            <motion.button key={`${d.si}-${d.item}`} className="loot-row" onClick={() => open(top.map(t => t.si), i)}
              initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.025, duration: 0.3, ease: EASE }}>
              <span className="loot-rank">{i + 1}</span>
              <span className="loot-item"><b>{d.item}</b><small>{d.shadow} · {d.where.join(", ")}</small></span>
              <span className="loot-bar"><motion.i initial={{ width: 0 }} animate={{ width: `${Math.sqrt((d.value as number) / max) * 100}%` }} transition={{ delay: 0.1 + i * 0.025, duration: 0.6, ease: EASE }} /></span>
              <b className="yen">{(d.value as number).toLocaleString("es")} ¥</b>
            </motion.button>
          ))}
          {!top.length && <p className="muted">Nada coincide.</p>}
        </div>
      </section>

      <section>
        <h2 className="section-h">💎 Gemas</h2>
        <p className="muted">Elegí una gema para ver qué sombras la sueltan{block !== "todos" ? ` en ${block}` : ""}.</p>
        <div className="gem-chips">
          {gems.map(g => {
            const n = excel.shadows.filter(s => s.gems.includes(g) && inBlock(s.where)).length;
            return (
              <button key={g} className={`gem-chip ${gem === g ? "on" : ""} ${n ? "" : "none"}`} onClick={() => setGem(gem === g ? null : g)}>
                ◆ {g} <small>{n}</small>
              </button>
            );
          })}
        </div>
        {gem && (
          <div className="gem-list">
            {gemShadows.map(({ s, i }, k) => (
              <button key={i} className="gem-shadow" onClick={() => open(gemShadows.map(x => x.i), k)}>
                <b>{s.name}</b>
                {s.where.map(w => <span key={w} className="bl-tag" style={{ "--bc": BLOCKS[blockIndex(w)]?.color } as CSSProperties}>{w}</span>)}
              </button>
            ))}
            {!gemShadows.length && <p className="muted">Ninguna sombra de este bloque la suelta.</p>}
          </div>
        )}
      </section>
    </div>
  );
}
