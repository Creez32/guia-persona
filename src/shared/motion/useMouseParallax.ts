import { useEffect, type RefObject } from "react";
import { useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from "motion/react";

/**
 * Parallax con el mouse.
 * Devuelve dos MotionValues (-0.5 … 0.5) con la posición del puntero dentro del elemento,
 * suavizadas con un resorte. Cada capa decide cuánto se mueve con `useLayer`.
 *
 * Por qué MotionValues y no useState: cambian 60 veces por segundo y NO re-renderizan
 * el componente; Motion escribe el transform directo en el DOM. Mucho más eficiente.
 */
export function useMouseParallax(ref: RefObject<HTMLElement | null>) {
  const reduce = useReducedMotion();
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  // El resorte hace que la capa "persiga" al mouse con un poco de inercia.
  const x = useSpring(px, { stiffness: 120, damping: 20, mass: 0.6 });
  const y = useSpring(py, { stiffness: 120, damping: 20, mass: 0.6 });

  useEffect(() => {
    const el = ref.current;
    if (!el || reduce) return;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      px.set((e.clientX - r.left) / r.width - 0.5);
      py.set((e.clientY - r.top) / r.height - 0.5);
    };
    const onLeave = () => { px.set(0); py.set(0); };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => { // limpieza: se ejecuta al desmontar o si cambia el ref
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, [ref, reduce, px, py]);

  return { x, y };
}

/** Convierte la posición del mouse en desplazamiento en px. depth grande = capa más "cercana". */
export function useLayer(v: MotionValue<number>, depth: number) {
  return useTransform(v, n => n * depth);
}
