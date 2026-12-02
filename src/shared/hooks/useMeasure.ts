import { useCallback, useRef, useState } from "react";

/**
 * Mide el tamaño de un elemento y se actualiza si cambia (ResizeObserver).
 * Devuelve un "callback ref": se pasa como ref={ref} y React lo llama al montar/desmontar el nodo.
 * Útil para animar width/height hacia el tamaño real del contenido (CSS no puede animar a "auto").
 */
export function useMeasure<T extends HTMLElement>() {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const observer = useRef<ResizeObserver | null>(null);

  const ref = useCallback((node: T | null) => {
    // Ignoramos el null: con AnimatePresence, el nodo VIEJO se desmonta después de que el nuevo
    // ya está montado; si desconectáramos acá, dejaríamos de medir el nuevo.
    if (!node) return;
    observer.current?.disconnect();
    observer.current = new ResizeObserver(([entry]) => {
      const box = entry.borderBoxSize?.[0];
      setSize(box ? { width: box.inlineSize, height: box.blockSize } : { width: node.offsetWidth, height: node.offsetHeight });
    });
    observer.current.observe(node);
  }, []);

  return [ref, size] as const;
}
