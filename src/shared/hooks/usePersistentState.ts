import { useEffect, useState } from "react";

/**
 * Como useState, pero guarda el valor en localStorage y lo recupera al recargar.
 * `fallback` se usa la primera vez o si lo guardado está roto.
 * `merge` permite completar datos viejos con campos nuevos (migraciones simples).
 */
export function usePersistentState<T>(key: string, fallback: () => T, merge?: (saved: unknown) => T) {
  // Inicialización perezosa: la función solo corre en el primer render.
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw == null) return fallback();
      const saved = JSON.parse(raw);
      return merge ? merge(saved) : (saved as T);
    } catch {
      return fallback();
    }
  });

  // Cada vez que cambia, se guarda. (Efecto = "sincronizar React con algo externo").
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* sin espacio: ignoramos */ }
  }, [key, value]);

  return [value, setValue] as const;
}
