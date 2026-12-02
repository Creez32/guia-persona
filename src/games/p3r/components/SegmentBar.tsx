import { useState, type CSSProperties } from "react";
import { motion } from "motion/react";

interface Props {
  value: number;
  max: number;
  /** Mínimo permitido (estadísticas empiezan en 1, Social Links en 0). */
  min?: number;
  onChange: (v: number) => void;
  /** Marca dónde "debería" estar (ruta). */
  marker?: number;
  label: string;
  tone?: "gold" | "green" | "cyan" | "pink";
}

/**
 * Barra de segmentos clickeable: tocar el segmento 7 deja el valor en 7.
 * Tocar el último segmento encendido lo apaga (baja uno). Al pasar el mouse se ve una vista previa.
 * El "encendido" en cascada es CSS puro: cada segmento tiene un transition-delay según su posición.
 */
export function SegmentBar({ value, max, min = 0, onChange, marker, label, tone = "gold" }: Props) {
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? value;

  return (
    <div className={`segbar ${tone}`} role="group" aria-label={label} onPointerLeave={() => setHover(null)}>
      {Array.from({ length: max }, (_, i) => {
        const n = i + 1;
        const on = n <= shown;
        return (
          <button key={n} type="button" className={`seg ${on ? "on" : ""} ${hover !== null ? "preview" : ""}`}
            aria-label={`${label}: ${n}`} aria-pressed={n <= value}
            style={{ "--d": `${Math.abs(n - value) * 22}ms` } as CSSProperties}
            onPointerEnter={() => setHover(n)}
            onClick={() => onChange(Math.max(min, n === value ? n - 1 : n))}>
            <i />
          </button>
        );
      })}
      {/* Marcador de la ruta: un triangulito que se desliza (layout) hasta su segmento */}
      {marker !== undefined && marker > 0 && (
        <motion.span className="seg-marker" layout transition={{ type: "spring", stiffness: 400, damping: 30 }}
          style={{ left: `calc(${((marker - 0.5) / max) * 100}% - 5px)` }} title={`La ruta espera rango ${marker}`} />
      )}
    </div>
  );
}
