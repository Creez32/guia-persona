// =========================================================
// Ambientación animada según el "ánimo" del día.
// Son capas absolutas detrás del contenido (nunca mueven el layout).
// La velocidad sale de una variable CSS (--spd) que depende del nivel:
// el mismo CSS sirve para todos los niveles, solo cambia el ritmo.
// =========================================================
import { memo, type CSSProperties } from "react";
import { Particles } from "../../../shared/motion/Particles";
import type { Mood } from "../lib/mood";

const SPEED = { calm: 1.8, normal: 1, busy: 0.6, intense: 0.38 }; // multiplica las duraciones
const STREAKS = { calm: 0, normal: 0, busy: 5, intense: 9 };

export const Ambience = memo(function Ambience({ mood, compact = false }: { mood: Mood; compact?: boolean }) {
  const { level, special } = mood;
  const style = { "--spd": SPEED[level] } as CSSProperties;
  return (
    <div className={`amb amb-${level} ${special ? `amb-${special}` : ""} ${compact ? "compact" : ""}`} style={style} aria-hidden>
      {/* Base: franjas diagonales que se desplazan (dos capas a distinta velocidad = profundidad) */}
      <div className="amb-stripes a" />
      {level !== "calm" && <div className="amb-stripes b" />}

      {/* Movido / intenso: líneas de velocidad y destellos de energía */}
      {!special && STREAKS[level] > 0 && <Particles kind="streak" count={compact ? 3 : STREAKS[level]} seed={2} />}
      {!special && level === "intense" && <div className="amb-flare" />}

      {/* Especiales */}
      {special === "battle" && (<><div className="amb-mist a" /><div className="amb-mist b" /><Particles kind="dust" count={compact ? 5 : 14} seed={5} /></>)}
      {special === "exam" && (<><div className="amb-grid" /><div className="amb-spot" /></>)}
      {special === "vacation" && (<><div className="amb-caustic a" /><div className="amb-caustic b" /></>)}
    </div>
  );
});
