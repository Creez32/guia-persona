import { motion } from "motion/react";
import { slideIn, stagger } from "../../../shared/motion/presets";
import { guides } from "../data/guides";
import { fmt } from "../lib/text";
import { useProgress } from "../state/progress";
import { Rich } from "../components/bits";
import { SpoilerLock, ViewTitle } from "../components/sections";

export function AigisView() {
  const { progress, update, es } = useProgress();
  const A = guides.aigis;
  return (
    <>
      <ViewTitle title="Episode Aigis">El epílogo que se juega después de terminar la historia principal.</ViewTitle>
      {!progress.aigisOpen ? (
        <SpoilerLock title="Bloqueado hasta que termines el juego" button="Ya terminé el juego, mostrar"
          text="Esta sección destripa cómo termina la historia principal. Ábrela solo cuando hayas visto el final."
          confirmText="¿Seguro? Vas a ver spoilers del final del juego."
          onOpen={() => update(p => { p.aigisOpen = true; })} />
      ) : A?.length ? (
        <motion.div variants={stagger(0.04)} initial="hidden" animate="show">
          {A.map(part => (
            <section key={part.title}>
              <motion.h2 className="section-h" variants={slideIn}>{part.title}</motion.h2>
              {part.tips.map((t, i) => <motion.div className="hint" key={i} variants={slideIn}><span className="hi">▸</span><Rich html={fmt(t, es)} /></motion.div>)}
            </section>
          ))}
        </motion.div>
      ) : (
        <motion.div className="panel" variants={slideIn} initial="hidden" animate="show">
          <p>Todavía no está lista: la guía de Episode Aigis no estaba cargada en la app vieja. Cuando tengas las fuentes, la armamos.</p>
          <button className="btn ghost" onClick={() => update(p => { p.aigisOpen = false; })}><span>Volver a bloquear</span></button>
        </motion.div>
      )}
    </>
  );
}
