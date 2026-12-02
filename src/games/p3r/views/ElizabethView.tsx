import { useDeferredValue, useState } from "react";
import { useParams } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { EASE } from "../../../shared/motion/presets";
import { excel } from "../data/excel";
import { es as ES } from "../data/translations";
import type { ElizabethRequest } from "../data/types";
import { shortDate } from "../lib/dates";
import { useProgress } from "../state/progress";
import { Check, SearchBox, SubTabs, ViewTitle } from "../components/sections";

const FILTERS = ["todas", "pendientes", "hechas"] as const;
type Filter = (typeof FILTERS)[number];

export function ElizabethView() {
  const params = useParams();
  const filter: Filter = (FILTERS as readonly string[]).includes(params.tab ?? "") ? (params.tab as Filter) : "todas";
  const { progress, es } = useProgress();
  const [query, setQuery] = useState("");
  const q = useDeferredValue(query).trim().toLowerCase();

  const req = progress.req ?? {};
  const all = excel.requests;
  const doneCount = all.filter(r => req[r.n]).length;
  const list = all.filter(r => {
    const done = !!req[r.n];
    if (filter === "pendientes" && done) return false;
    if (filter === "hechas" && !done) return false;
    const text = `${(ES.requests[r.n] ?? []).join(" ")} ${r.name} ${r.solution} ${r.reward}`.toLowerCase();
    return !q || text.includes(q) || String(r.n) === q;
  });

  return (
    <>
      <ViewTitle title="Peticiones de Elizabeth">{doneCount} de {all.length} completadas. Marca las que vayas terminando.</ViewTitle>

      {/* Barra de progreso: Motion anima el ancho cada vez que cambia doneCount */}
      <div className="progress-bar">
        <motion.div className="progress-fill" initial={{ width: 0 }} animate={{ width: `${(doneCount / all.length) * 100}%` }} transition={{ duration: 0.6, ease: EASE }} />
        <span>{Math.round((doneCount / all.length) * 100)}%</span>
      </div>

      <SubTabs base="elizabeth" current={filter} tabs={[["todas", "Todas", all.length], ["pendientes", "Pendientes", all.length - doneCount], ["hechas", "Hechas", doneCount]]} />
      <SearchBox value={query} onChange={setQuery} placeholder="Buscar por número, nombre, objeto…" />

      <div className="req-list">
        {/* popLayout: el que sale deja de ocupar lugar al instante y los de abajo suben animados (gracias a `layout`) */}
        <AnimatePresence mode="popLayout" initial={false}>
          {list.map(r => <RequestRow key={r.n} r={r} es={es} />)}
        </AnimatePresence>
      </div>
      {!list.length && <p className="muted">Nada por acá.</p>}
    </>
  );
}

function RequestRow({ r, es }: { r: ElizabethRequest; es: boolean }) {
  const { progress, update } = useProgress();
  const done = !!progress.req?.[r.n];
  const tr = ES.requests[r.n];
  return (
    <motion.div layout className={`req ${done ? "done" : ""}`}
      initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 60, transition: { duration: 0.25 } }}
      transition={{ duration: 0.3, ease: EASE }}>
      <Check checked={done} onChange={v => update(p => { p.req ??= {}; if (v) p.req[r.n] = true; else delete p.req[r.n]; })} />
      <div className="req-n">{r.n}</div>
      <div className="req-body">
        <div className="req-t">{es && tr ? tr[0] : r.name}{r.deadline && <span className="badge-d">hasta el {shortDate(r.deadline)}</span>}</div>
        <div className="req-s">{es && tr ? tr[1] : r.solution}</div>
        <div className="req-r">🎁 {String(r.reward).replace(/^x/, "×")}</div>
      </div>
    </motion.div>
  );
}
