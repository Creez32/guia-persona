import { useDeferredValue, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { motion } from "motion/react";
import { EASE } from "../../../shared/motion/presets";
import { guides } from "../data/guides";
import { shortDate, toDate } from "../lib/dates";
import { PERSONAS, personaByName, type Persona } from "../lib/fusion";
import { useProgress } from "../state/progress";
import { SearchBox, SubTabs, TabPanel, ViewTitle } from "../components/sections";
import { PersonaDrawer } from "../components/PersonaDrawer";
import { ListTab } from "./personas/ListTab";
import { FusionTab } from "./personas/FusionTab";
import { HowTab } from "./personas/HowTab";
import { CardsBackdrop } from "../components/CardsBackdrop";

const TABS = ["lista", "fusion", "como", "dlc"] as const;
type Tab = (typeof TABS)[number];

export function PersonasView() {
  const params = useParams();
  const tab: Tab = (TABS as readonly string[]).includes(params.tab ?? "") ? (params.tab as Tab) : "lista";
  const [query, setQuery] = useState("");
  const q = useDeferredValue(query).trim().toLowerCase();
  // Ficha de Persona: lista recorrible con ← → y posición actual
  const [drawer, setDrawer] = useState<{ list: Persona[]; index: number } | null>(null);
  const openDrawer = (list: Persona[], index: number) => setDrawer({ list, index });
  const pageRef = useRef<HTMLDivElement>(null);

  return (
    <div className="personas-page" ref={pageRef}>
      <CardsBackdrop containerRef={pageRef} />
      <ViewTitle title="Personas">Las {PERSONAS.length} Personas, la calculadora de fusión y las recetas recomendadas con DLC.</ViewTitle>
      <SubTabs base="personas" current={tab} tabs={[
        ["lista", "Personas", PERSONAS.length], ["fusion", "Calculadora de fusión"], ["como", "¿Cómo la consigo?"], ["dlc", "Guía de fusiones (DLC)"],
      ]} />
      {(tab === "lista" || tab === "dlc") && <SearchBox value={query} onChange={setQuery} placeholder={tab === "dlc" ? "Buscar una Persona en las recetas…" : "Buscar Persona…"} />}
      <TabPanel tabKey={tab}>
        {tab === "lista" ? <ListTab q={q} onOpen={openDrawer} />
          : tab === "fusion" ? <FusionTab onOpen={openDrawer} />
          : tab === "como" ? <HowTab onOpen={openDrawer} />
          : <Dlc q={q} onOpen={openDrawer} />}
      </TabPanel>
      <PersonaDrawer list={drawer?.list ?? null} index={drawer?.index ?? 0} onClose={() => setDrawer(null)}
        onIndex={i => setDrawer(d => (d ? { ...d, index: i } : d))} />
    </div>
  );
}

function Dlc({ q, onOpen }: { q: string; onOpen: (list: Persona[], i: number) => void }) {
  const { progress } = useProgress();
  const cur = toDate(progress.current);
  const next = guides.dlcFusion.find(s => toDate(s.when) >= cur);
  const openName = (n: string) => { const p = personaByName.get(n); if (p) onOpen([p], 0); };
  return (
    <>
      <p className="muted">Recetas que usa la guía de TenSquare3 con las Personas DLC, en el orden en que las hace. Marcado: el próximo bloque según tu día actual. Tocá un nombre para ver su ficha.</p>
      {guides.dlcFusion.map(s => (
        <motion.div key={s.when} className={`rank-block ${next === s ? "next" : ""}`}
          initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, margin: "-30px" }} transition={{ duration: 0.4, ease: EASE }}>
          <div className="rank-head">
            <span className="rn">{s.label}</span><span className="muted">noche de Tartarus del {shortDate(s.when)}</span>
            {next === s && <span className="badge">PRÓXIMO</span>}
          </div>
          <div className="rank-body">
            <div className="recipes">
              {s.list.filter(r => !q || r.join(" ").toLowerCase().includes(q)).map((r, i) => (
                <div className="recipe" key={i}>
                  <b className="recipe-link" onClick={() => openName(r[0])}>{r[0]}</b>
                  {/* Unión de tuplas: TypeScript sabe que si r[1] es "ESPECIAL" no hay ingrediente B */}
                  <span>{r[1] === "ESPECIAL" ? <i>Fusión especial</i> : `${r[1]} + ${r[2]}`}</span>
                  {r[1] !== "ESPECIAL" && r[3] && <small className="muted">{r[3]}</small>}
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      ))}
    </>
  );
}
