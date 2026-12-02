// Piezas compartidas por las secciones de datos (Combate, Personas, Elizabeth, Extras).
import { useId, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { EASE, slideIn } from "../../../shared/motion/presets";
import { useProgress } from "../state/progress";
import { ELEMENTS, ElementIcon } from "./ElementIcon";

/** Título de sección con entrada inclinada. */
export function ViewTitle({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <motion.div className="view-title" variants={slideIn} initial="hidden" animate="show">
      <h1>{title}</h1>{children && <p>{children}</p>}
    </motion.div>
  );
}

/**
 * Submenú de pestañas. Cada pestaña es una ruta (#/p3r/combate/guardianes), así el botón
 * "atrás" del navegador funciona y se puede compartir el enlace.
 * useId(): un id único por instancia, para que dos submenús en pantalla no compartan el layoutId.
 */
export function SubTabs({ tabs, current, base }: { tabs: [key: string, label: string, count?: number][]; current: string; base: string }) {
  const id = useId();
  return (
    <nav className="months subtabs">
      {tabs.map(([k, label, count]) => (
        <Link key={k} to={`/p3r/${base}/${k}`} className={k === current ? "active" : ""}>
          {k === current && <motion.span layoutId={`tab-${id}`} className="seg-ind" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
          <span>{label}{count != null && <small className="tab-count">{count}</small>}</span>
        </Link>
      ))}
    </nav>
  );
}

/**
 * Contenido de la pestaña: al cambiar `tabKey`, lo viejo sale hacia arriba y lo nuevo entra desde abajo.
 * mode="wait" + key distinto = React lo trata como un elemento nuevo.
 */
export function TabPanel({ tabKey, children }: { tabKey: string; children: ReactNode }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={tabKey} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.25, ease: EASE }}>
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="toolbar">
      <div className="search-wrap">
        <input className="search" placeholder={placeholder} value={value} onChange={e => onChange(e.target.value)} />
        {/* El botón de limpiar aparece y desaparece con su propia animación */}
        <AnimatePresence>
          {value && (
            <motion.button className="search-x" aria-label="Limpiar" onClick={() => onChange("")}
              initial={{ opacity: 0, scale: 0.6, rotate: -90 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} exit={{ opacity: 0, scale: 0.6, rotate: 90 }}>✕</motion.button>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ---------- Afinidades ----------
export type Aff = "weak" | "res" | "null" | "drain" | "repel";
const AFF_RAW: Record<string, Aff> = { Weak: "weak", Resist: "res", Null: "null", Drain: "drain", Repel: "repel" };
/** Etiqueta corta (cabe en la celda) y nombre completo (tooltip). */
export const AFF_LABEL: Record<Aff, { short: string; es: string; en: string }> = {
  weak: { short: "DÉB", es: "Débil", en: "Weak" },
  res: { short: "RES", es: "Resiste", en: "Resist" },
  null: { short: "NUL", es: "Anula", en: "Null" },
  drain: { short: "ABS", es: "Absorbe", en: "Drain" },
  repel: { short: "REF", es: "Refleja", en: "Repel" },
};
/** Las que te "castigan" si atacás con ese elemento. */
export const DANGER: Aff[] = ["null", "drain", "repel"];

/** Lee una celda de la hoja: toma el primer valor reconocible (trae notas como "(Aigis EP)", "***" o "*Weak*"). */
export function affOf(v: string | undefined): Aff | null {
  const raw = (String(v ?? "").replace(/\*/g, "").match(/Weak|Resist|Null|Drain|Repel/) ?? [""])[0];
  return AFF_RAW[raw] ?? null;
}

/** Encabezados con el ícono de cada elemento. `onSort` los vuelve clickeables. */
export function AffHead({ selected, onSort, sortKey }: { selected?: Set<number>; onSort?: (i: number) => void; sortKey?: string } = {}) {
  const { es } = useProgress();
  return (
    <>
      {ELEMENTS.map((e, i) => (
        <th key={e.key} className={`aff ${selected?.has(i) ? "sel" : ""} ${onSort ? "sortable" : ""} ${sortKey === `el${i}` ? "sorted" : ""}`}
          title={es ? e.es : e.en} onClick={onSort ? () => onSort(i) : undefined}>
          <ElementIcon el={e.key} size={17} />
        </th>
      ))}
    </>
  );
}

export function AffCell({ v, selected, danger, good }: { v: string; selected?: boolean; danger?: boolean; good?: boolean }) {
  const { es } = useProgress();
  const a = affOf(v);
  const cls = `aff ${a ?? ""} ${selected ? "sel" : ""} ${danger ? "danger" : ""} ${good ? "good" : ""}`;
  if (!a) return <td className={cls} />;
  return <td className={cls} title={`${es ? AFF_LABEL[a].es : AFF_LABEL[a].en}${v.includes("*") ? " (cambia durante el combate)" : ""}`}>{AFF_LABEL[a].short}</td>;
}

export function AffLegend() {
  const { es } = useProgress();
  return (
    <div className="legend aff-legend">
      {(Object.keys(AFF_LABEL) as Aff[]).map(a => <span key={a} className={`aff-chip ${a}`}><b>{AFF_LABEL[a].short}</b> {es ? AFF_LABEL[a].es : AFF_LABEL[a].en}</span>)}
    </div>
  );
}

/** Casilla inclinada estilo Persona (peticiones, fragmentos). */
export function Check({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="req-check">
      <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} />
      <span>
        <AnimatePresence>
          {checked && <motion.b initial={{ scale: 0, rotate: -45 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }} transition={{ type: "spring", stiffness: 600, damping: 20 }}>✓</motion.b>}
        </AnimatePresence>
      </span>
    </label>
  );
}

/** Pantalla de bloqueo por spoilers con confirmación en dos pasos (sin confirm() del navegador). */
export function SpoilerLock({ title, text, button, onOpen, confirmText }: { title: string; text: string; button: string; onOpen: () => void; confirmText?: string }) {
  return (
    <motion.div className="lock" variants={slideIn} initial="hidden" animate="show">
      <div className="lock-ic">🔒</div>
      <h2>{title}</h2>
      <p>{text}</p>
      <TwoStep label={button} confirm={confirmText} onConfirm={onOpen} />
    </motion.div>
  );
}

function TwoStep({ label, confirm, onConfirm }: { label: string; confirm?: string; onConfirm: () => void }) {
  const [asking, setAsking] = useState(false);
  if (!confirm) return <button className="btn" onClick={onConfirm}><span>{label}</span></button>;
  return (
    <AnimatePresence mode="wait">
      {!asking ? (
        <motion.button key="a" className="btn" onClick={() => setAsking(true)} exit={{ opacity: 0, x: -20 }}><span>{label}</span></motion.button>
      ) : (
        <motion.div key="b" className="two-step" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
          <span className="muted">{confirm}</span>
          <button className="btn on" onClick={onConfirm}><span>Sí, mostrar</span></button>
          <button className="btn ghost" onClick={() => setAsking(false)}><span>Cancelar</span></button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
