// =========================================================
// Mini torre de Tartarus: los 6 bloques apilados (Thebel abajo → Adamah arriba).
// - Cada piso muestra cuántos enemigos del filtro actual aparecen ahí.
// - `highlight`: bloques a encender (ej. el enemigo bajo el mouse); los demás se apagan.
// - `onPick`: tocar un piso filtra por ese bloque.
// =========================================================
import type { CSSProperties } from "react";
import { motion } from "motion/react";
import { BLOCKS } from "../lib/tartarus";
import { Counter } from "../../../shared/motion/Counter";

interface Props {
  counts?: Record<string, number>;
  highlight?: string[] | null;
  active?: string;
  here?: string;
  onPick?: (block: string) => void;
  compact?: boolean;
}

export function TowerMap({ counts, highlight, active = "todos", here, onPick, compact = false }: Props) {
  const max = Math.max(1, ...Object.values(counts ?? {}));
  const tiers = [...BLOCKS].reverse(); // arriba Adamah, abajo Thebel
  return (
    <div className={`tmap ${compact ? "compact" : ""} ${highlight ? "hovering" : ""}`}>
      <div className="tmap-spire" aria-hidden><i /></div>
      {tiers.map((b, idx) => {
        const n = counts?.[b.name] ?? 0;
        const lit = highlight ? highlight.includes(b.name) : false;
        const dim = highlight ? !lit : false;
        // Los pisos se ensanchan hacia abajo (como la torre del fondo)
        const width = 58 + (idx / (tiers.length - 1)) * 42;
        const cls = ["tmap-tier", lit && "lit", dim && "dim", active === b.name && "active", counts && n === 0 && "empty"].filter(Boolean).join(" ");
        const Tag = onPick ? motion.button : motion.div;
        return (
          <Tag key={b.name} className={cls} style={{ "--bc": b.color, width: `${width}%` } as CSSProperties}
            onClick={onPick ? () => onPick(active === b.name ? "todos" : b.name) : undefined}
            whileHover={onPick ? { x: 4 } : undefined} layout
            title={`${b.name} · pisos ${b.from}–${b.to}${counts ? ` · ${n} enemigos` : ""}`}>
            {/* barra de fondo: proporción de enemigos del filtro en este bloque */}
            {counts && <motion.span className="tmap-fill" initial={false} animate={{ width: `${(n / max) * 100}%` }} transition={{ duration: 0.5, ease: [0.7, 0, 0.2, 1] }} />}
            <span className="tmap-name">{b.name}{here === b.name && <em title="La ruta está acá"> 📍</em>}</span>
            {!compact && <small className="tmap-floors">{b.from}–{b.to}</small>}
            {counts && <b className="tmap-n"><Counter value={n} duration={0.4} /></b>}
          </Tag>
        );
      })}
      <div className="tmap-base" aria-hidden />
    </div>
  );
}
