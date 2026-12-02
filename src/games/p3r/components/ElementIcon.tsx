// Íconos de los 9 elementos (diseño propio en SVG, trazos simples).
// El orden coincide con las columnas de afinidad de la hoja de Zirth.
import type { CSSProperties } from "react";

export interface ElementMeta { key: string; es: string; en: string; color: string }

export const ELEMENTS: ElementMeta[] = [
  { key: "slash", es: "Corte", en: "Slash", color: "#d7e2f0" },
  { key: "strike", es: "Golpe", en: "Strike", color: "#f0b46a" },
  { key: "pierce", es: "Perforante", en: "Pierce", color: "#b9c9e8" },
  { key: "fire", es: "Fuego", en: "Fire", color: "#ff6b3d" },
  { key: "ice", es: "Hielo", en: "Ice", color: "#7fd8ff" },
  { key: "elec", es: "Rayo", en: "Elec", color: "#ffe14d" },
  { key: "wind", es: "Viento", en: "Wind", color: "#7dffb0" },
  { key: "light", es: "Luz", en: "Light", color: "#fff3b0" },
  { key: "dark", es: "Oscuridad", en: "Dark", color: "#c38bff" },
];

const PATHS: Record<string, string> = {
  // hoja en diagonal
  slash: "M5 19 L19 5 M8 19 L19 8",
  // impacto: estrella de rayos cortos
  strike: "M12 3 L12 7 M12 17 L12 21 M3 12 L7 12 M17 12 L21 12 M6 6 L8.5 8.5 M15.5 15.5 L18 18 M18 6 L15.5 8.5 M8.5 15.5 L6 18",
  // flecha
  pierce: "M4 20 L19 5 M12 5 L19 5 L19 12",
  // llama
  fire: "M12 3 C15 8 18 10 18 14 A6 6 0 0 1 6 14 C6 11 8 10 9 7 C10 10 11 11 12 11 C12 8 11 6 12 3 Z",
  // copo
  ice: "M12 3 L12 21 M4.2 7.5 L19.8 16.5 M4.2 16.5 L19.8 7.5 M9.5 4.5 L12 7 L14.5 4.5 M9.5 19.5 L12 17 L14.5 19.5",
  // rayo
  elec: "M13 2 L5 13 L11 13 L10 22 L19 10 L13 10 Z",
  // remolino
  wind: "M3 9 L14 9 A3 3 0 1 0 11 6 M3 14 L18 14 A3 3 0 1 1 15 17 M3 19 L10 19",
  // sol
  light: "M12 8 A4 4 0 1 1 11.99 8 Z M12 2 L12 4.5 M12 19.5 L12 22 M2 12 L4.5 12 M19.5 12 L22 12 M5 5 L6.8 6.8 M17.2 17.2 L19 19 M19 5 L17.2 6.8 M6.8 17.2 L5 19",
  // luna oscura con ojo
  dark: "M15 3 A9 9 0 1 0 21 15 A7 7 0 0 1 15 3 Z",
};
const FILLED = new Set(["fire", "elec", "dark"]);

export function ElementIcon({ el, size = 18, title }: { el: string; size?: number; title?: string }) {
  const meta = ELEMENTS.find(e => e.key === el);
  return (
    <svg className={`el-icon el-${el}`} width={size} height={size} viewBox="0 0 24 24" role="img" aria-label={title ?? meta?.es}
      style={{ "--el": meta?.color } as CSSProperties}>
      {title && <title>{title}</title>}
      <path d={PATHS[el]} fill={FILLED.has(el) ? "currentColor" : "none"} stroke="currentColor" strokeWidth={FILLED.has(el) ? 1 : 2.2}
        strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
