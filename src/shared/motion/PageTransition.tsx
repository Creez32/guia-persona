// =========================================================
// Transición entre páginas: "corte diagonal".
// - La página nueva se REVELA con un clip-path diagonal que barre la pantalla.
// - La vieja se queda debajo y se aleja (no hay pantalla en blanco: las dos conviven).
// - Una franja de color acompaña exactamente el borde del corte.
// El header queda afuera de todo esto, así que nunca se tapa.
// =========================================================
import type { ReactNode } from "react";
import { AnimatePresence, motion, type Variants } from "motion/react";
import { EASE } from "./presets";
import { slow } from "./slowmo";

const DURATION = 0.6;
const TAN18 = Math.tan((18 * Math.PI) / 180); // mismo ángulo que todos los skewX(-18deg) del diseño
const PAD = 400;

/**
 * Geometría del corte, en píxeles de la ventana:
 * el borde va de (e, 0) arriba a (e - s, H) abajo de la pantalla, con s = H·tan(18°).
 * Debajo de la pantalla sigue vertical (no se ve). Usamos px y no %, porque si la página es
 * más alta que la ventana, un % haría el borde casi vertical.
 */
const geo = () => {
  const W = window.innerWidth, H = window.innerHeight, s = H * TAN18;
  return { W, H, s, hidden: W + s + 60, shown: -60 };
};

/**
 * Para animar entre dos polígonos Motion interpola número a número:
 * por eso todos los estados tienen los MISMOS 5 puntos, solo cambia `e`.
 */
const rightPart = (e: number, s: number, H: number, W: number) =>
  `polygon(${e}px 0px, ${W + PAD}px 0px, ${W + PAD}px 100%, ${e - s}px 100%, ${e - s}px ${H}px)`;
const leftPart = (e: number, s: number, H: number) =>
  `polygon(${-PAD}px 0px, ${e}px 0px, ${e - s}px ${H}px, ${e - s}px 100%, ${-PAD}px 100%)`;

const page: Variants = {
  // dir +1 (adelante): se revela la parte DERECHA del corte, que va creciendo hacia la izquierda.
  enter: (dir: number) => {
    const { W, H, s, hidden, shown } = geo();
    return { clipPath: dir >= 0 ? rightPart(hidden, s, H, W) : leftPart(shown, s, H), zIndex: 2 };
  },
  center: (dir: number) => {
    const { W, H, s, hidden, shown } = geo();
    return {
      clipPath: dir >= 0 ? rightPart(shown, s, H, W) : leftPart(hidden, s, H),
      zIndex: 2,
      transition: { duration: slow(DURATION), ease: EASE },
      transitionEnd: { clipPath: "none" }, // al terminar, sin recorte (no corta sombras ni tooltips)
    };
  },
  // La vieja se desliza hacia el lado contrario, se oscurece y queda debajo.
  exit: (dir: number) => ({
    x: dir >= 0 ? -90 : 90,
    opacity: 0.2,
    filter: "brightness(.55) saturate(.6)",
    zIndex: 1,
    transition: { duration: slow(DURATION), ease: EASE },
  }),
};

// La franja viaja con el borde: su centro está en el medio de la altura, donde el borde vale e - s/2.
const slash: Variants = {
  enter: (dir: number) => { const { s, hidden, shown } = geo(); return { x: (dir >= 0 ? hidden : shown) - s / 2 }; },
  center: (dir: number) => {
    const { s, hidden, shown } = geo();
    return { x: (dir >= 0 ? shown : hidden) - s / 2, transition: { duration: slow(DURATION), ease: EASE } };
  },
};

interface Props {
  /** Cambia → transición. Mismo valor → no pasa nada (ej. día → día lo maneja la propia vista). */
  routeKey: string;
  /** +1 adelante, -1 atrás. */
  dir: number;
  /** Paleta nocturna para la franja. */
  night?: boolean;
  className?: string;
  children: ReactNode;
}

export function PageTransition({ routeKey, dir, night, className, children }: Props) {
  return (
    <div className="stage">
      {/*
        mode="popLayout": la página que sale pasa a position:absolute en el acto,
        así la nueva ocupa su lugar sin esperar → no hay hueco ni "recarga".
        custom={dir}: AnimatePresence se lo pasa también a la página que SALE
        (que ya no recibe props nuevas), para que sepa hacia dónde irse.
      */}
      <AnimatePresence mode="popLayout" custom={dir} initial={false}>
        {/* .page = capa de ancho completo con fondo opaco (si fuera transparente se verían las dos páginas mezcladas) */}
        <motion.div key={routeKey} className="page" custom={dir} variants={page} initial="enter" animate="center" exit="exit">
          <div className={className}>{children}</div>
        </motion.div>
      </AnimatePresence>

      {/* Franja: se monta de nuevo en cada cambio (key) y cruza una vez. La primera carga no la muestra. */}
      <AnimatePresence initial={false}>
        <motion.div key={routeKey} className={`cut-slash ${night ? "night" : ""}`} custom={dir} variants={slash}
          initial="enter" animate="center" exit={{ opacity: 0, transition: { duration: 0.15 } }} aria-hidden>
          <i /><b />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
