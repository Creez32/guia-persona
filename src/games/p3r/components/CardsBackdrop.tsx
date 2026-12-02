// =========================================================
// Fondo animado de Personas: cartas de tarot flotando en una sala azul.
// - Ocupa TODO el alto de la página (como la torre de Combate).
// - Cada carta tiene una "profundidad": las cercanas son más grandes, más nítidas
//   y se desplazan más con el scroll y el mouse (parallax por capas).
// - El vaivén (flotar y girar) es CSS; el parallax es Motion.
// =========================================================
import { useMemo, type CSSProperties, type RefObject } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useLayer, useMouseParallax } from "../../../shared/motion/useMouseParallax";
import { useMeasure } from "../../../shared/hooks/useMeasure";
import { socialLinks } from "../data/socialLinks";
import { TarotCard } from "./TarotCard";

const rnd = (n: number) => { const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };

export function CardsBackdrop({ containerRef }: { containerRef: RefObject<HTMLElement | null> }) {
  const [ref, size] = useMeasure<HTMLDivElement>();
  const H = Math.max(900, Math.round(size.height / 100) * 100);
  const { x } = useMouseParallax(containerRef);
  const { scrollY } = useScroll();

  // Una carta cada ~420px de alto, entre 8 y 26
  const cards = useMemo(() => {
    const n = Math.max(8, Math.min(26, Math.round(H / 420)));
    const pool = socialLinks;
    return Array.from({ length: n }, (_, i) => {
      const depth = 0.25 + rnd(i * 3) * 0.75;          // 0.25 (lejos) … 1 (cerca)
      const sl = pool[Math.floor(rnd(i * 7 + 1) * pool.length)];
      return {
        i, sl, depth,
        top: (i + rnd(i * 5)) / n * H,                   // repartidas en todo el alto
        left: rnd(i * 11) < 0.5 ? 2 + rnd(i * 13) * 22 : 74 + rnd(i * 17) * 22, // a los costados del contenido
        w: 60 + depth * 90,
        rot: (rnd(i * 19) - 0.5) * 40,
        dur: 7 + rnd(i * 23) * 6,
      };
    });
  }, [H]);

  return (
    <div className="cb-bg" ref={ref} aria-hidden>
      <div className="cb-gradient" />
      <div className="cb-glow" />
      {cards.map(c => <FloatingCard key={c.i} c={c} scrollY={scrollY} mouseX={x} />)}
    </div>
  );
}

function FloatingCard({ c, scrollY, mouseX }: {
  c: { i: number; sl: (typeof socialLinks)[number]; depth: number; top: number; left: number; w: number; rot: number; dur: number };
  scrollY: MotionValue<number>; mouseX: MotionValue<number>;
}) {
  // Parallax: al bajar, las cartas lejanas casi no se mueven y las cercanas suben más rápido
  const y = useTransform(scrollY, v => v * (c.depth - 0.5) * -0.35);
  const x = useLayer(mouseX, c.depth * 40);
  return (
    // El motion.div lleva el parallax (MotionValues); el div interno, las variables CSS del vaivén.
    <motion.div className="cb-card" style={{ top: c.top, left: `${c.left}%`, width: c.w, x, y, zIndex: Math.round(c.depth * 10) }}>
      <div className="cb-float" style={{ "--rot": `${c.rot}deg`, "--dur": `${c.dur}s`, "--o": (0.12 + c.depth * 0.22).toFixed(2), "--blur": `${((1 - c.depth) * 2.2).toFixed(1)}px` } as CSSProperties}>
        <TarotCard id={c.sl.id} numeral={c.sl.num} name={c.sl.arcana} night={c.sl.night} />
      </div>
    </motion.div>
  );
}
