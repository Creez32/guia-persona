import { useMemo, type CSSProperties } from "react";

/**
 * Partículas en bucle, 100% CSS (keyframes): ideales para efectos que se repiten siempre,
 * porque el navegador las anima en el compositor sin tocar JavaScript en cada cuadro.
 * - Cada partícula recibe variables CSS (--x, --t, --d, --s, --dx) con valores "aleatorios".
 * - Son pseudoaleatorios a partir del índice: así no cambian en cada render (no titilan).
 * - El contenedor es absoluto y con overflow hidden: nunca afecta el layout de la tarjeta.
 */
const rnd = (n: number) => { const x = Math.sin(n * 9301 + 49297) * 233280; return x - Math.floor(x); };

export function Particles({ kind, count = 10, seed = 0 }: { kind: string; count?: number; seed?: number }) {
  const items = useMemo(() => Array.from({ length: count }, (_, i) => {
    const k = i + seed * 31;
    const t = 2.6 + rnd(k + 1) * 2.4; // duración 2,6–5 s
    return {
      "--x": `${4 + rnd(k) * 92}%`,       // posición horizontal
      "--t": `${t.toFixed(2)}s`,
      "--d": `${(-rnd(k + 2) * t).toFixed(2)}s`, // retraso NEGATIVO: arrancan ya repartidas, no todas juntas
      "--s": (0.6 + rnd(k + 3) * 0.8).toFixed(2), // escala
      "--dx": `${((rnd(k + 4) - 0.5) * 40).toFixed(0)}px`, // deriva lateral
      "--y": `${4 + rnd(k + 5) * 92}%`,      // posición vertical (para destellos que no se desplazan)
      "--r": `${(rnd(k + 6) * 360).toFixed(0)}deg`, // rotación inicial (pétalos, hojas)
    } as CSSProperties;
  }), [count, seed]);

  return (
    <div className={`particles ${kind}`} aria-hidden>
      {items.map((style, i) => <i key={i} style={style} />)}
    </div>
  );
}
