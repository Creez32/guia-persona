import { useRef, type ReactNode } from "react";
import { motion, useTransform } from "motion/react";
import { useMouseParallax } from "./useMouseParallax";

/**
 * Inclina su contenido en 3D siguiendo el mouse.
 * Reutiliza useMouseParallax: la misma posición del puntero (-0.5…0.5) se convierte en grados.
 * `perspective` en el padre es lo que hace que la rotación se vea con profundidad.
 */
export function Tilt({ children, max = 8, className }: { children: ReactNode; max?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { x, y } = useMouseParallax(ref);
  const rotateY = useTransform(x, v => v * max * 2);
  const rotateX = useTransform(y, v => v * -max * 2);
  return (
    <div ref={ref} className={className} style={{ perspective: 900 }}>
      <motion.div style={{ rotateX, rotateY, transformStyle: "preserve-3d", height: "100%" }}>{children}</motion.div>
    </div>
  );
}
