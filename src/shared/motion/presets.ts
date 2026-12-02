// =========================================================
// Presets de animación (Motion, ex Framer Motion).
// Idea clave: definimos las animaciones UNA vez acá como "variants"
// y los componentes solo dicen en qué estado están ("hidden" / "show").
// =========================================================
import type { Transition, Variants } from "motion/react";

/** La misma curva que usaba la app vieja: cubic-bezier(.7, 0, .2, 1). Arranca lento, frena suave. */
export const EASE = [0.7, 0, 0.2, 1] as const;

export const fast: Transition = { duration: 0.3, ease: EASE };
export const spring: Transition = { type: "spring", stiffness: 420, damping: 32 };

/**
 * Contenedor que escalona a sus hijos.
 * Los hijos NO necesitan saber su índice: Motion propaga "hidden"/"show"
 * hacia abajo y `staggerChildren` agrega el retraso automáticamente.
 */
export const stagger = (each = 0.035, delay = 0): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: each, delayChildren: delay } },
});

/** Entrada típica estilo Persona: viene desde la izquierda, inclinada. */
export const slideIn: Variants = {
  hidden: { opacity: 0, x: -34, skewX: -6 },
  show: { opacity: 1, x: 0, skewX: 0, transition: { duration: 0.42, ease: EASE } },
};

/** Entrada "pop" desde la derecha con un leve zoom (fechas grandes, números). */
export const popIn: Variants = {
  hidden: { opacity: 0, x: 40, scale: 1.08 },
  show: { opacity: 1, x: 0, scale: 1, transition: { duration: 0.5, ease: EASE } },
};

/**
 * Cambio de día con dirección. `custom` = +1 (siguiente) o -1 (anterior).
 * Lo viejo sale hacia un lado y lo nuevo entra desde el otro.
 */
export const swapDir: Variants = {
  // dir 0 = primera vez que se muestra: entrada inclinada estilo slideIn
  enter: (dir: number) => (dir ? { opacity: 0, x: dir * 34 } : { opacity: 0, x: -34, skewX: -4 }),
  center: { opacity: 1, x: 0, skewX: 0, transition: { duration: 0.32, ease: EASE, staggerChildren: 0.03 } },
  exit: (dir: number) => ({ opacity: 0, x: dir * -26, transition: { duration: 0.14 } }),
};

/** Hijo de un contenedor swapDir: usa los mismos nombres de estado ("enter" / "center"). */
export const swapItem: Variants = {
  enter: { opacity: 0, x: -18 },
  center: { opacity: 1, x: 0, transition: { duration: 0.3, ease: EASE } },
};
