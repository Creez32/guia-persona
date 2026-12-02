// =========================================================
// Menú para celular: botón hamburguesa → menú a pantalla completa.
// - Las 3 rayas se transforman en una X (variants en cada raya).
// - Dos franjas diagonales barren el fondo (clip-path).
// - Las secciones entran escalonadas; al cerrar salen en orden inverso.
// - Las que tienen subsecciones se despliegan como acordeón (height: "auto").
// =========================================================
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion, type Variants } from "motion/react";
import { EASE } from "../../../shared/motion/presets";
import { MENU, hasDropdown, type MenuItem } from "../menu";
import { WD, toDate } from "../lib/dates";
import { useProgress } from "../state/progress";
import { MenuContent } from "./MenuContent";

// ---------- Botón ----------
// Cada raya tiene su propio par de estados. Arriba y abajo giran hacia el centro; la del medio se va.
const bar = (i: number): Variants => ({
  closed: { rotate: -18, y: 0, opacity: 1, scaleX: i === 1 ? 0.7 : 1 },
  open: i === 1 ? { opacity: 0, scaleX: 0 } : { rotate: i === 0 ? 45 : -45, y: i === 0 ? 8 : -8, scaleX: 1 },
});

export function MobileMenu({ section }: { section: string }) {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => { setOpen(false); }, [location.pathname]);

  // Mientras el menú está abierto, la página de atrás no scrollea.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; document.removeEventListener("keydown", onKey); };
  }, [open]);

  return (
    <>
      <motion.button className="burger" aria-label={open ? "Cerrar menú" : "Abrir menú"} aria-expanded={open} aria-controls="mobile-menu"
        onClick={() => setOpen(o => !o)} animate={open ? "open" : "closed"} initial={false} whileTap={{ scale: 0.9 }}>
        {[0, 1, 2].map(i => <motion.i key={i} variants={bar(i)} transition={{ duration: 0.3, ease: EASE }} />)}
      </motion.button>

      {/* Portal: el header tiene backdrop-filter, y eso hace que un position:fixed adentro
          quede atrapado en el header. Montándolo en <body> ocupa la pantalla de verdad. */}
      {createPortal(
        <AnimatePresence>{open && <Overlay section={section} close={() => setOpen(false)} />}</AnimatePresence>,
        document.body,
      )}
    </>
  );
}

// ---------- Pantalla del menú ----------
const overlay: Variants = {
  closed: { transition: { staggerChildren: 0.03, staggerDirection: -1, when: "afterChildren" } },
  open: { transition: { staggerChildren: 0.04, delayChildren: 0.12 } },
};
// Franjas: polígonos de 4 puntos que pasan de una línea finita a cubrir su zona.
const slabA: Variants = {
  closed: { clipPath: "polygon(0% 0%, 0% 0%, 0% 100%, 0% 100%)", transition: { duration: 0.35, ease: EASE, delay: 0.15 } },
  open: { clipPath: "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)", transition: { duration: 0.45, ease: EASE } },
};
const slabB: Variants = {
  closed: { clipPath: "polygon(110% 0%, 130% 0%, 100% 100%, 80% 100%)", transition: { duration: 0.3, ease: EASE, delay: 0.1 } },
  open: { clipPath: "polygon(62% 0%, 92% 0%, 62% 100%, 32% 100%)", transition: { duration: 0.55, ease: EASE, delay: 0.05 } },
};
const row: Variants = {
  closed: { opacity: 0, x: -40, skewX: -8, transition: { duration: 0.15 } },
  open: { opacity: 1, x: 0, skewX: 0, transition: { duration: 0.35, ease: EASE } },
};

function Overlay({ section, close }: { section: string; close: () => void }) {
  const { progress, es, update } = useProgress();
  const [expanded, setExpanded] = useState<string | null>(MENU.find(m => m.path === section && hasDropdown(m))?.path ?? null);
  const today = toDate(progress.current);

  return (
    <motion.div id="mobile-menu" className="mm" role="dialog" aria-modal="true" aria-label="Menú" variants={overlay} initial="closed" animate="open" exit="closed">
      <motion.div className="mm-slab a" variants={slabA} aria-hidden />
      <motion.div className="mm-slab b" variants={slabB} aria-hidden />

      <nav className="mm-list">
        {MENU.map((m, i) => (
          <motion.div key={m.path} className={`mm-row ${section === m.path ? "active" : ""}`} variants={row}>
            <div className="mm-head">
              <span className="mm-num">{String(i + 1).padStart(2, "0")}</span>
              <Link to={`/p3r/${m.path}`} className="mm-link" onClick={close}>{m.label}</Link>
              {hasDropdown(m) && (
                <button className="mm-toggle" aria-label={`Ver subsecciones de ${m.label}`} aria-expanded={expanded === m.path}
                  onClick={() => setExpanded(e => (e === m.path ? null : m.path))}>
                  {/* Gira solo la cruz (no el borde): + → × */}
                  <motion.span className="mm-plus" animate={{ rotate: expanded === m.path ? 135 : 0 }} transition={{ duration: 0.35, ease: EASE }}><i /><i /></motion.span>
                </button>
              )}
            </div>
            <Accordion open={expanded === m.path} m={m} close={close} />
          </motion.div>
        ))}
      </nav>

      <motion.div className="mm-foot" variants={row}>
        <button className="lang" onClick={() => update(p => { p.lang = es ? "en" : "es"; })}>
          <span className={es ? "on" : ""}>ES</span><span className={es ? "" : "on"}>EN</span>
        </button>
        <Link className="today-pill" to="/p3r/hoy" onClick={close}>
          <span>HOY · {WD[today.getDay()].slice(0, 3).toUpperCase()} {progress.current}</span>
        </Link>
      </motion.div>
    </motion.div>
  );
}

/** height: "auto" → Motion mide el contenido y anima hasta su alto real (con CSS puro no se puede). */
function Accordion({ open, m, close }: { open: boolean; m: MenuItem; close: () => void }) {
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div className="mm-sub" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.35, ease: EASE }}>
          <div className="mm-sub-inner"><MenuContent m={m} onPick={close} compact /></div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
