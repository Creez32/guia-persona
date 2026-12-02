import { useState } from "react";
import { useParams } from "react-router-dom";
import { motion } from "motion/react";
import { EASE, slideIn, stagger } from "../../../shared/motion/presets";
import { excel } from "../data/excel";
import { guides } from "../data/guides";
import { tipsSource } from "../data/tips";
import { es as ES } from "../data/translations";
import { arc } from "../lib/text";
import { slByArcana } from "../lib/socialLinks";
import { useProgress } from "../state/progress";
import { TarotCard } from "../components/TarotCard";
import { Check, SpoilerLock, SubTabs, TabPanel, ViewTitle } from "../components/sections";

const TABS = ["arcanos", "fragmentos", "cultivos", "secreto"] as const;
type Tab = (typeof TABS)[number];

export function ExtrasView() {
  const params = useParams();
  const tab: Tab = (TABS as readonly string[]).includes(params.tab ?? "") ? (params.tab as Tab) : "arcanos";
  return (
    <>
      <ViewTitle title="Extras">Cartas de Arcano, Fragmentos, cultivos y el jefe secreto.</ViewTitle>
      <SubTabs base="extras" current={tab} tabs={[["arcanos", "Cartas de Arcano"], ["fragmentos", "Fragmentos crepusculares", excel.fragments.length], ["cultivos", "Cultivos"], ["secreto", "Jefe secreto"]]} />
      <TabPanel tabKey={tab}>
        {tab === "arcanos" ? <Arcana /> : tab === "fragmentos" ? <Fragments /> : tab === "cultivos" ? <Crops /> : <SecretBoss />}
      </TabPanel>
    </>
  );
}

// ---------- Cartas de Arcano: flip 3D ----------
function Arcana() {
  const { es } = useProgress();
  return (
    <>
      <p className="muted">Lo que hace cada carta de Arcano mayor cuando la eliges en un Shuffle Time. <b>Pasá el mouse o tocá una carta</b> para darla vuelta.</p>
      <motion.div className="arcana-grid" variants={stagger(0.03)} initial="hidden" animate="show">
        {excel.arcanaEffects.map(a => {
          const key = a.arcana.replace("High Priestess", "Priestess").replace("Strengh", "Strength");
          const sl = slByArcana(key);
          return <FlipCard key={a.arcana} id={sl?.id ?? ""} num={sl?.num ?? ""} name={arc(key, es)} effect={es && ES.arcanaEffects[a.arcana] ? ES.arcanaEffects[a.arcana] : a.effect} />;
        })}
      </motion.div>
    </>
  );
}

function FlipCard({ id, num, name, effect }: { id: string; num: string; name: string; effect: string }) {
  const [flipped, setFlipped] = useState(false);
  return (
    // perspective en el padre + rotateY en el hijo + backface-visibility: hidden en cada cara = flip 3D
    <motion.div className="flip" variants={slideIn} onHoverStart={() => setFlipped(true)} onHoverEnd={() => setFlipped(false)} onTap={() => setFlipped(f => !f)}>
      <motion.div className="flip-inner" animate={{ rotateY: flipped ? 180 : 0 }} transition={{ duration: 0.6, ease: EASE }}>
        <div className="flip-face front"><TarotCard id={id} numeral={num} name={name} /></div>
        <div className="flip-face back"><b>{name}</b><p>{effect}</p></div>
      </motion.div>
    </motion.div>
  );
}

// ---------- Fragmentos ----------
function Fragments() {
  const { progress, update, es } = useProgress();
  const frag = progress.frag ?? {};
  const got = excel.fragments.filter(f => frag[f.n]).length;
  return (
    <>
      <p className="muted">Los Fragmentos crepusculares que aparecen por la ciudad el 21/4 (y en el dormitorio). Marca los que vayas recogiendo: <b>{got} / {excel.fragments.length}</b>.</p>
      <motion.div className="req-list" variants={stagger(0.02)} initial="hidden" animate="show">
        {excel.fragments.map((fr, i) => {
          const done = !!frag[fr.n], tr = ES.fragments[i];
          return (
            <motion.div key={fr.n} className={`req ${done ? "done" : ""}`} variants={slideIn}>
              <Check checked={done} onChange={v => update(p => { p.frag ??= {}; if (v) p.frag[fr.n] = true; else delete p.frag[fr.n]; })} />
              <div className="req-n">{fr.n}</div>
              <div className="req-body">
                <div className="req-t">{es && tr ? tr[0] : `${fr.place} · ${fr.section}`}</div>
                <div className="req-s">{es && tr ? tr[1] : fr.tip}</div>
              </div>
            </motion.div>
          );
        })}
      </motion.div>
    </>
  );
}

// ---------- Cultivos ----------
function Crops() {
  const who = ["solo", "junpei", "fuuka", "aigis", "shinjiro"] as const;
  return (
    <>
      <p className="muted">Semillas de la floristería Rafflesia (estación de Port Island). El resultado cambia según con quién cuides el jardín.</p>
      <div className="table-wrap">
        <table className="dt">
          <thead><tr><th>Semilla</th><th>Desde (precio)</th><th>Días</th><th>Solo</th><th>Junpei</th><th>Fuuka</th><th>Aigis</th><th>Shinjiro</th></tr></thead>
          <tbody>{excel.crops.map(c => (
            <tr key={c.seed}>
              <td className="nm">{c.seed}</td><td>{c.shop}</td><td>{c.days}</td>
              {who.map(k => <td key={k} className="small pre">{c[k]}</td>)}
            </tr>))}
          </tbody>
        </table>
      </div>
    </>
  );
}

// ---------- Jefe secreto ----------
function SecretBoss() {
  const { progress, update } = useProgress();
  const s = guides.secretBoss;
  if (!progress.secretOpen) return (
    <SpoilerLock title="Contiene spoilers" button="Mostrar la estrategia"
      text="La estrategia revela quién es el jefe secreto del último día. Solo ábrela si ya llegaste al final o no te importa."
      onOpen={() => update(p => { p.secretOpen = true; })} />
  );
  return (
    <motion.div variants={stagger(0.05)} initial="hidden" animate="show">
      <motion.div className="sl-hero" variants={slideIn}>
        <div className="arc">Petición 101 · jefe secreto</div><h1>{s.who}</h1><p className="muted">{s.where}</p>
      </motion.div>
      <motion.h2 className="section-h" variants={slideIn}>Reglas del combate</motion.h2>
      <motion.div className="panel" variants={slideIn}>{s.rules.map((r, i) => <div className="hint" key={i}><span className="hi">⚠</span><span>{r}</span></div>)}</motion.div>
      <motion.h2 className="section-h" variants={slideIn}>Fases</motion.h2>
      {s.phases.map(([t, d]) => <motion.div key={t} className="rank-block" variants={slideIn}><div className="rank-head"><span className="rn">{t}</span></div><div className="rank-body"><div>{d}</div></div></motion.div>)}
      <motion.h2 className="section-h" variants={slideIn}>Equipo</motion.h2>
      <motion.div className="info-grid" variants={slideIn}>{s.gear.map(([k, v]) => <div className="info" key={k}><span className="k">{k}</span>{v}</div>)}</motion.div>
      <motion.h2 className="section-h" variants={slideIn}>Personas</motion.h2>
      {s.personas.map(([n, d, sk]) => (
        <motion.div key={n} className="rank-block" variants={slideIn}>
          <div className="rank-head"><span className="rn">{n}</span></div>
          <div className="rank-body"><div>{d}</div><div className="chips">{sk.split(" · ").map(x => <span key={x} className="pchip">{x}</span>)}</div></div>
        </motion.div>
      ))}
      <p className="muted">{s.items}</p>
      <motion.h2 className="section-h" variants={slideIn}>Paso a paso</motion.h2>
      <motion.div className="panel" variants={slideIn}>{s.plan.map((p, i) => <div className="hint" key={i}><span className="hi">{i + 1}</span><span>{p}</span></div>)}</motion.div>
      <p className="muted" style={{ marginTop: 14 }}>{s.note}</p>
      <p className="src">{tipsSource}</p>
    </motion.div>
  );
}
