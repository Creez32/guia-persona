import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { EASE, slideIn, stagger } from "../../../shared/motion/presets";
import { Tilt } from "../../../shared/motion/Tilt";
import type { SocialLink } from "../data/types";
import { shortDate } from "../lib/dates";
import { arc } from "../lib/text";
import { sortedSL } from "../lib/socialLinks";
import { shrinkImage } from "../lib/portraits";
import { useProgress } from "../state/progress";
import { DayDots, Portrait, RankBar } from "../components/bits";

export function SocialLinksView() {
  const { progress, update } = useProgress();
  const by = progress.slSort ?? "aparicion";
  const list = sortedSL(by);

  return (
    <>
      <motion.div className="view-title" variants={slideIn} initial="hidden" animate="show">
        <h1>Social Links</h1>
        <p>Toca un personaje para ver todas sus respuestas. Arrastra una imagen sobre una tarjeta para ponerle retrato.</p>
      </motion.div>

      <div className="months" style={{ marginBottom: 16 }}>
        {([["aparicion", "Por aparición"], ["arcano", "Por Arcano"]] as const).map(([k, l]) => (
          <button key={k} className={by === k ? "active" : ""} onClick={() => update(p => { p.slSort = k; })}>
            {by === k && <motion.span layoutId="sort-ind" className="seg-ind" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
            <span>{l}</span>
          </button>
        ))}
      </div>

      {/* stagger escalona la entrada; `layout` en cada tarjeta anima el reordenamiento */}
      <motion.div className="sl-grid" variants={stagger(0.03)} initial="hidden" animate="show">
        {list.map(sl => <SLCard key={sl.id} sl={sl} />)}
      </motion.div>
    </>
  );
}

function SLCard({ sl }: { sl: SocialLink }) {
  const { es, slRank, setPortrait } = useProgress();
  const [drop, setDrop] = useState(false);

  return (
    <motion.div
      layout // ← cuando cambia el orden, la tarjeta vuela a su nueva posición (técnica FLIP, automática)
      variants={slideIn}
      transition={{ layout: { duration: 0.5, ease: EASE } }}
      onDragOver={ev => { ev.preventDefault(); setDrop(true); }}
      onDragLeave={() => setDrop(false)}
      onDrop={async ev => {
        ev.preventDefault(); setDrop(false);
        const url = await shrinkImage(ev.dataTransfer.files[0]);
        if (url) setPortrait(sl.id, url);
      }}
    >
      <Tilt className="tilt">
        <Link className={`sl-card ${sl.night ? "night" : ""} ${sl.auto ? "auto" : ""} ${drop ? "drop" : ""}`} to={`/p3r/sl/${sl.id}`}>
          <Portrait sl={sl} />
          <div className="num">{sl.num}</div>
          <div className="arc">{arc(sl.arcana, es)}{sl.start && <span className="since">desde {shortDate(sl.start)}</span>}</div>
          <div className="nm">{sl.name} {sl.romance && <span className="heart">♥</span>}</div>
          {sl.auto
            ? <div className="meta">Automático (historia)</div>
            : <><RankBar n={slRank(sl.id)} /><DayDots days={sl.days} /><div className="meta" style={{ marginTop: 6 }}>{sl.time}</div></>}
        </Link>
      </Tilt>
    </motion.div>
  );
}
