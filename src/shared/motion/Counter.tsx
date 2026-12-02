import { useEffect } from "react";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { EASE } from "./presets";

/**
 * Número que "cuenta" hasta su valor (y vuelve a contar si el valor cambia).
 * Truco: Motion puede mostrar un MotionValue directamente como hijo de un motion.span,
 * y lo actualiza en el DOM sin re-renderizar el componente en cada cuadro.
 */
export function Counter({ value, duration = 0.9, decimals = 0 }: { value: number; duration?: number; decimals?: number }) {
  const mv = useMotionValue(0);
  const text = useTransform(mv, v => v.toFixed(decimals));
  useEffect(() => {
    const controls = animate(mv, value, { duration, ease: EASE });
    return () => controls.stop(); // si el valor cambia a mitad de camino, se corta y arranca la nueva
  }, [mv, value, duration]);
  return <motion.span>{text}</motion.span>;
}
