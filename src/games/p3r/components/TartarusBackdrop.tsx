// =========================================================
// Fondo animado de Combate: TODO el alto de la página es la escena.
// - Degradé de fondo en todo el scroll: celeste arriba → azul → verde oscuro al final.
// - Torre gigante (diseño propio): la aguja arriba de la página, la base al final.
//   Se dibuja en píxeles reales para el alto medido (no se estira ni deforma).
// - Parallax: la torre se desplaza un poco más lento que el contenido.
// - Capa del tamaño de la pantalla (sticky) con las líneas de energía que suben.
// =========================================================
import { useMemo, type CSSProperties, type RefObject } from "react";
import { motion, useScroll, useSpring, useTransform } from "motion/react";
import { useLayer, useMouseParallax } from "../../../shared/motion/useMouseParallax";
import { useMeasure } from "../../../shared/hooks/useMeasure";
import { Particles } from "../../../shared/motion/Particles";
import { BLOCKS, blockIndex } from "../lib/tartarus";

const TOWER_W = 560;          // ancho de la base, en px
const PARALLAX = 0.12;        // la torre recorre un 12% del scroll extra → se mueve más lento que el contenido

const rnd = (n: number) => { const x = Math.sin(n * 7919 + 104729) * 10000; return x - Math.floor(x); };

/** Arma la torre para un alto H (px reales): pisos que se angostan, aguja, cornisas y ventanas. */
function buildTower(H: number) {
  const W = TOWER_W, cx = W / 2;
  const needle = Math.min(420, H * 0.07);                     // la aguja de arriba
  const body = H - needle;
  const n = Math.max(6, Math.min(18, Math.round(body / 520)));  // cantidad de pisos según el alto
  // Pisos: el de abajo más alto; cada uno más angosto que el anterior
  const weights = Array.from({ length: n }, (_, i) => 1.35 - (i / (n - 1)) * 0.6);
  const total = weights.reduce((a, b) => a + b, 0);
  let yBottom = H;
  const tiers = weights.map((w, i) => {
    const h = (w / total) * body;
    const half = (W / 2) * (1 - (i / n) * 0.9);               // de W/2 en la base a ~10% arriba
    const t = { x0: cx - half, x1: cx + half, y0: yBottom - h, y1: yBottom };
    yBottom -= h;
    return t;
  });
  const top = tiers[n - 1];
  const left = tiers.map(t => `L${t.x0} ${t.y1} L${t.x0} ${t.y0}`).join(" ");
  const right = [...tiers].reverse().map(t => `L${t.x1} ${t.y0} L${t.x1} ${t.y1}`).join(" ");
  const spire = `L${cx - 6} ${top.y0} L${cx - 2} ${top.y0 - needle * 0.85} L${cx} 0 L${cx + 2} ${top.y0 - needle * 0.85} L${cx + 6} ${top.y0}`;
  const outline = `M${tiers[0].x0} ${H} ${left} ${spire} ${right} Z`;
  const ledges = tiers.map(t => `M${t.x0 - 8} ${t.y0} L${t.x1 + 8} ${t.y0}`).join(" ");
  // Agujas laterales en cada escalón (adornos)
  const spires = tiers.slice(0, -1).map(t => `M${t.x0 + 6} ${t.y0} L${t.x0 - 2} ${t.y0 - 60} L${t.x0 + 14} ${t.y0} M${t.x1 - 6} ${t.y0} L${t.x1 + 2} ${t.y0 - 60} L${t.x1 - 14} ${t.y0}`).join(" ");

  // Ventanas: grilla por piso, tamaño según el ancho del piso, sin pisar la veta central
  const windows: { x: number; y: number; w: number; h: number; i: number; live: boolean }[] = [];
  let k = 0;
  tiers.forEach((t, ti) => {
    const tw = t.x1 - t.x0;
    const w = Math.max(5, Math.min(11, tw / 26)), h = w * 1.8;
    const gx = w * 3.2, gy = h * 3.4;
    const cols = Math.max(1, Math.floor((tw - 24) / gx)), rows = Math.floor((t.y1 - t.y0 - 30) / gy);
    const sx = t.x0 + (tw - (cols - 1) * gx) / 2 - w / 2, sy = t.y0 + 18;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = sx + c * gx, y = sy + r * gy;
      k++;
      if (Math.abs(x + w / 2 - cx) < w * 1.4) continue;
      if (rnd(k + ti * 17) < 0.45) continue;
      windows.push({ x, y, w, h, i: k, live: rnd(k * 3) < 0.2 }); // 1 de cada 5 titila
    }
  });
  return { W, outline, ledges, spires, windows, cx };
}

export function TartarusBackdrop({ block, containerRef }: { block: string; containerRef: RefObject<HTMLElement | null> }) {
  const b = BLOCKS[blockIndex(block)] ?? BLOCKS[0];
  const level = Math.max(0, blockIndex(block));
  const [measureRef, size] = useMeasure<HTMLDivElement>();

  // Alto de la escena = alto real de la página. Redondeado para no redibujar por cada píxel.
  const H = Math.max(900, Math.round(size.height / 50) * 50);
  const vh = typeof window !== "undefined" ? window.innerHeight : 900;
  const maxScroll = Math.max(0, H - vh);
  const towerH = Math.max(800, H - PARALLAX * maxScroll); // queda espacio para el desplazamiento
  const tower = useMemo(() => buildTower(towerH), [towerH]);

  const { x } = useMouseParallax(containerRef);
  const towerX = useLayer(x, -14), nearX = useLayer(x, 26);

  // Parallax por scroll: a medida que bajás, la torre baja un poco → en pantalla se mueve más lento que el contenido.
  const { scrollYProgress } = useScroll();
  const p = useSpring(scrollYProgress, { stiffness: 90, damping: 22, mass: 0.4 });
  const towerY = useTransform(p, v => v * PARALLAX * maxScroll);

  const style = { "--tt-c": b.color, "--tt-spd": (1.25 - level * 0.13).toFixed(2) } as CSSProperties;

  return (
    <div className="tt-bg" style={style} ref={measureRef} aria-hidden>
      {/* 1. Degradé en TODO el alto: celeste → azul → verde oscuro */}
      <div className="tt-gradient" />
      <div className="tt-floors" />
      <div className="tt-moon" />

      {/* 2. Torre gigante, del alto de toda la página */}
      <motion.div className="tt-tower-wrap" style={{ x: towerX, y: towerY, height: towerH, width: tower.W }}>
        <svg className="tt-tower" width={tower.W} height={towerH} viewBox={`0 0 ${tower.W} ${towerH}`}>
          <defs>
            <linearGradient id="tt-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#8fe6ff" stopOpacity=".7" />
              <stop offset=".4" stopColor="#3fa6d9" stopOpacity=".45" />
              <stop offset=".75" stopColor="#1d6b52" stopOpacity=".6" />
              <stop offset="1" stopColor="#0b3b26" stopOpacity=".95" />
            </linearGradient>
            <linearGradient id="tt-edge" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#c8f4ff" />
              <stop offset="1" stopColor="var(--tt-c)" />
            </linearGradient>
          </defs>
          <path d={tower.outline} fill="url(#tt-grad)" stroke="url(#tt-edge)" strokeOpacity=".7" strokeWidth="2" />
          <path d={tower.spires} fill="none" stroke="url(#tt-edge)" strokeOpacity=".5" strokeWidth="1.5" />
          <path d={tower.ledges} fill="none" stroke="#c8f4ff" strokeOpacity=".35" strokeWidth="3" />
          <path className="tt-seams" d={`M${tower.cx} 0 L${tower.cx} ${towerH}`} fill="none" stroke="#e9ffd9" strokeWidth="1.6" />
          {tower.windows.map(w => (
            <rect key={w.i} className={w.live ? "tt-win live" : "tt-win"} x={w.x} y={w.y} width={w.w} height={w.h} rx="1"
              style={w.live ? ({ "--i": w.i } as CSSProperties) : undefined} />
          ))}
        </svg>
      </motion.div>

      <div className="tt-fade" />

      {/* 3. Capa del tamaño de la pantalla: líneas de energía visibles en cualquier parte del scroll */}
      <div className="tt-stick">
        <motion.div className="tt-energy" style={{ x: nearX }}>
          <Particles kind="ttline" count={16} seed={7} />
        </motion.div>
      </div>
    </div>
  );
}
