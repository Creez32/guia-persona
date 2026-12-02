import { useDeferredValue, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { EASE, slideIn } from "../../../shared/motion/presets";
import { classes } from "../data/classes";
import type { ClassQuestion } from "../data/types";
import { MONTHS, monthName, slug, toDate } from "../lib/dates";
import { useProgress } from "../state/progress";
import { ClassNote, ClassSlots } from "../components/ClassSlots";

export function ClassesView() {
  const { progress, es } = useProgress();
  // Input "controlado": el texto vive en el estado de React, no en el DOM.
  const [query, setQuery] = useState("");
  // useDeferredValue: el input responde al instante y el filtrado (más pesado) se hace con prioridad baja.
  const q = useDeferredValue(query).trim().toLowerCase();

  const curD = toDate(progress.current);
  const next = classes.find(c => toDate(c.d) >= curD);
  const list = classes.filter(c => !q || `${c.q} ${c.a} ${c.d}`.toLowerCase().includes(q));
  const byMonth = new Map<number, ClassQuestion[]>();
  list.forEach(c => { const m = Number(c.d.split("/")[0]); byMonth.set(m, [...(byMonth.get(m) ?? []), c]); });

  return (
    <>
      <motion.div className="view-title" variants={slideIn} initial="hidden" animate="show">
        <h1>Clases y exámenes</h1>
        <p>{classes.length} preguntas. La próxima según tu día actual ({progress.current}) está marcada.</p>
      </motion.div>
      <div className="info-banner">
        Todas las opciones aparecen en el mismo orden que en el juego y la correcta está resaltada con ★.{" "}
        {es ? <>La <b>respuesta correcta</b> usa el texto oficial de la versión en español (3DJuegos); las demás son traducción aproximada. Pasa el mouse por una opción para ver el inglés.</>
            : "Textos originales en inglés (Game8). Pasa el mouse por una opción para ver la traducción."}
      </div>
      <div className="toolbar">
        <input className="search" placeholder="Buscar por fecha, pregunta o respuesta…" value={query} onChange={e => setQuery(e.target.value)} />
      </div>

      {MONTHS.filter(([m]) => byMonth.has(m)).map(([m]) => (
        <section key={m}>
          <div className="month-h">{monthName(m)}</div>
          <div className="q-grid">
            {byMonth.get(m)!.map(c => (
              // whileInView: cada tarjeta se anima cuando aparece en pantalla al hacer scroll (once = solo la primera vez)
              <motion.div key={c.d + c.q} className={`q-card ${c.t === "examen" ? "exam" : ""} ${next?.d === c.d ? "next" : ""}`}
                initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-30px" }} transition={{ duration: 0.4, ease: EASE }}>
                <div className="top-line">
                  <Link className="dt" to={`/p3r/dia/${slug(c.d)}`} style={{ textDecoration: "none" }}>{c.d}</Link>
                  <span className="ty">{c.t}</span>
                  {next?.d === c.d && <span className="nx">◆ PRÓXIMA</span>}
                </div>
                <div className="qq">{c.q}</div>
                <ClassSlots c={c} />
                {c.note && <div className="nt">⚠ {c.note}</div>}
                <ClassNote c={c} />
              </motion.div>
            ))}
          </div>
        </section>
      ))}
      {!list.length && <p className="muted">Nada coincide con la búsqueda.</p>}
    </>
  );
}
