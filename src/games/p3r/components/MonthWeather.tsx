// =========================================================
// Clima de fondo del calendario: uno por mes, siempre en tonos azules.
// Al cambiar de mes, el clima viejo se desvanece y entra el nuevo (AnimatePresence).
// =========================================================
import type { ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Particles } from "../../../shared/motion/Particles";

type Weather = { kind: string; label: string; layers: ReactNode };

const W: Record<number, Weather> = {
  4: { kind: "petals", label: "Pétalos", layers: <Particles kind="petal" count={18} seed={4} /> },
  5: { kind: "breeze", label: "Brisa", layers: <><Particles kind="sparkle" count={22} seed={5} /><div className="wx-breeze" /></> },
  6: { kind: "rain", label: "Lluvia", layers: <><Particles kind="rain" count={46} seed={6} /><div className="wx-wet" /></> },
  7: { kind: "heat", label: "Calor", layers: <><div className="wx-sun" /><div className="wx-waves a" /><div className="wx-waves b" /></> },
  8: { kind: "sea", label: "Verano", layers: <><div className="wx-sun" /><div className="wx-caustic" /><Particles kind="sparkle" count={14} seed={8} /></> },
  9: { kind: "wind", label: "Viento", layers: <Particles kind="windleaf" count={12} seed={9} /> },
  10: { kind: "leaves", label: "Hojas", layers: <Particles kind="leaf" count={16} seed={10} /> },
  11: { kind: "fog", label: "Niebla", layers: <><div className="wx-fog a" /><div className="wx-fog b" /></> },
  12: { kind: "snow", label: "Nieve", layers: <Particles kind="snow" count={38} seed={12} /> },
  1: { kind: "snow", label: "Nieve y estrellas", layers: <><Particles kind="star" count={20} seed={13} /><Particles kind="snow" count={26} seed={1} /></> },
  2: { kind: "frost", label: "Escarcha", layers: <><div className="wx-frost" /><Particles kind="sparkle" count={26} seed={2} /></> },
  3: { kind: "rays", label: "Luz de primavera", layers: <><div className="wx-rays" /><Particles kind="petal" count={10} seed={3} /></> },
};

export function MonthWeather({ month }: { month: number }) {
  const w = W[month];
  return (
    <div className="weather" aria-hidden>
      <AnimatePresence initial={false}>
        <motion.div key={month} className={`wx wx-${w.kind}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.8 }}>
          {w.layers}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
