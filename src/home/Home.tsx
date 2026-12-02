import { useRef, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { EASE, stagger } from "../shared/motion/presets";
import { useLayer, useMouseParallax } from "../shared/motion/useMouseParallax";
import { Tilt } from "../shared/motion/Tilt";
import { GAMES, type GameInfo } from "../games/registry";
import "./home.css";

const card = {
  hidden: { opacity: 0, y: 60, rotate: -4 },
  show: { opacity: 1, y: 0, rotate: 0, transition: { duration: 0.6, ease: EASE } },
};

export function Home() {
  const ref = useRef<HTMLDivElement>(null);
  const { x, y } = useMouseParallax(ref);
  // Tres profundidades: cuanto mayor el número, más "cerca" y más se mueve.
  const l1x = useLayer(x, -20), l1y = useLayer(y, -12);
  const l2x = useLayer(x, 40), l2y = useLayer(y, 22);
  const l3x = useLayer(x, 80), l3y = useLayer(y, 40);

  return (
    <div className="home" ref={ref}>
      <motion.div className="home-bg stripes" style={{ x: l1x, y: l1y }} />
      {/* Ojo: `x` ya lo controla el parallax (style), así que la entrada anima otra propiedad (clipPath)
          para no pelear por el mismo valor. */}
      <motion.div className="home-bg slash-a" style={{ x: l2x, y: l2y }}
        initial={{ clipPath: "polygon(30% 0, 30% 0, 0 100%, 0 100%)" }}
        animate={{ clipPath: "polygon(30% 0, 100% 0, 70% 100%, 0 100%)" }} transition={{ duration: 0.8, ease: EASE }} />
      <motion.div className="home-bg slash-b" style={{ x: l3x, y: l3y }} />

      <header className="home-head">
        <motion.h1 initial={{ opacity: 0, x: -50, skewX: -10 }} animate={{ opacity: 1, x: 0, skewX: 0 }} transition={{ duration: 0.6, ease: EASE }}>
          GUÍA <span>PERSONA</span>
        </motion.h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>Elegí tu juego</motion.p>
      </header>

      <motion.div className="home-games" variants={stagger(0.12, 0.25)} initial="hidden" animate="show">
        {GAMES.map(g => <GameCard key={g.id} g={g} />)}
      </motion.div>
    </div>
  );
}

function GameCard({ g }: { g: GameInfo }) {
  const style = { "--acc": g.accent, "--ink": g.ink } as CSSProperties;
  const inner = (
    <>
      <div className="gc-band" />
      {g.cover && <img className="gc-cover" src={g.cover} alt="" />}
      <div className="gc-text">
        <b>{g.title}</b>
        <span>{g.subtitle}</span>
        <em>{g.status === "ready" ? "Entrar ▶" : "Próximamente"}</em>
      </div>
    </>
  );
  return (
    <motion.div variants={card} whileHover={{ y: -8 }} whileTap={{ scale: 0.97 }}>
      <Tilt max={10} className="gc-tilt">
        {g.status === "ready"
          ? <Link className="game-card" style={style} to={`/${g.id}/hoy`}>{inner}</Link>
          : <div className="game-card soon" style={style} aria-disabled>{inner}</div>}
      </Tilt>
    </motion.div>
  );
}
