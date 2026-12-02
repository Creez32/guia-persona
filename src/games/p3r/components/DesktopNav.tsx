// =========================================================
// Navegación de escritorio con UN panel desplegable que se transforma.
// Al pasar de una pestaña a otra, el panel no se cierra: viaja (x), cambia de tamaño
// (width/height medidos) y el contenido se desliza en la dirección del movimiento.
// =========================================================
import { useEffect, useRef, useState, type RefObject } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { AnimatePresence, motion, type Variants } from "motion/react";
import { EASE } from "../../../shared/motion/presets";
import { useMeasure } from "../../../shared/hooks/useMeasure";
import { MENU, hasDropdown, type MenuItem } from "../menu";
import { MenuContent } from "./MenuContent";

const OPEN_DELAY = 90;   // "intención": no abrir si el mouse solo pasa de largo
const CLOSE_DELAY = 180; // margen para cruzar el hueco entre la pestaña y el panel

// El contenido viejo sale hacia un lado y el nuevo entra desde el otro (custom = dirección).
const content: Variants = {
  enter: (dir: number) => ({ opacity: 0, x: dir * 40 }),
  center: { opacity: 1, x: 0, transition: { duration: 0.28, ease: EASE } },
  exit: (dir: number) => ({ opacity: 0, x: dir * -40, transition: { duration: 0.2, ease: EASE } }),
};
const spring = { type: "spring", stiffness: 380, damping: 34, mass: 0.8 } as const;

export function DesktopNav({ section, headerRef }: { section: string; headerRef: RefObject<HTMLElement | null> }) {
  const [open, setOpen] = useState<string | null>(null);
  const [anchorX, setAnchorX] = useState(0);
  const [dir, setDir] = useState(0);
  const lastIdx = useRef(0);
  const openTimer = useRef<number>(undefined);
  const closeTimer = useRef<number>(undefined);
  const [measureRef, size] = useMeasure<HTMLDivElement>();
  const location = useLocation();

  // Al navegar, el panel se cierra.
  useEffect(() => { setOpen(null); }, [location.pathname]);

  // Esc cierra.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(null); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  // Limpieza de timers al desmontar.
  useEffect(() => () => { clearTimeout(openTimer.current); clearTimeout(closeTimer.current); }, []);

  const cancelClose = () => clearTimeout(closeTimer.current);
  const scheduleClose = () => {
    clearTimeout(openTimer.current);
    clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setOpen(null), CLOSE_DELAY);
  };

  const requestOpen = (m: MenuItem, idx: number, el: HTMLElement) => {
    cancelClose();
    clearTimeout(openTimer.current);
    if (!hasDropdown(m)) { scheduleClose(); return; }
    const go = () => {
      const header = headerRef.current?.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      setAnchorX(r.left - (header?.left ?? 0));
      setDir(Math.sign(idx - lastIdx.current));
      lastIdx.current = idx;
      setOpen(m.path);
    };
    // Si ya hay un panel abierto, cambiamos al instante (se siente más ágil al recorrer el menú).
    if (open) go(); else openTimer.current = window.setTimeout(go, OPEN_DELAY);
  };

  // Que el panel no se salga por la derecha de la ventana.
  const headerW = headerRef.current?.offsetWidth ?? window.innerWidth;
  const x = Math.max(12, Math.min(anchorX - 12, headerW - size.width - 16));
  const current = MENU.find(m => m.path === open);

  return (
    <div className="nav-wrap" onPointerLeave={scheduleClose}>
      <nav className="nav" aria-label="Secciones">
        {MENU.map((m, idx) => {
          const active = section === m.path;
          const isOpen = open === m.path;
          return (
            <NavLink key={m.path} to={`/p3r/${m.path}`} className={`${active ? "active" : ""} ${isOpen ? "open" : ""}`}
              onPointerEnter={e => requestOpen(m, idx, e.currentTarget)}
              onFocus={e => requestOpen(m, idx, e.currentTarget)}
              aria-haspopup={hasDropdown(m) || undefined} aria-expanded={hasDropdown(m) ? isOpen : undefined}>
              {/* layoutId: el indicador de la sección activa viaja entre pestañas */}
              {active && <motion.span layoutId="nav-ind" className="nav-ind" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
              <span className="nav-txt">
                {m.label}
                {hasDropdown(m) && <motion.i className="nav-chev" animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.25 }}>▾</motion.i>}
              </span>
            </NavLink>
          );
        })}
      </nav>

      {/* El panel vive FUERA de <nav> porque nav tiene overflow-x:auto y lo recortaría. */}
      <AnimatePresence>
        {current && (
          <motion.div
            className="dd"
            style={{ transformPerspective: 900 }} // da profundidad al rotateX de la apertura
            onPointerEnter={cancelClose}
            initial={{ opacity: 0, y: -12, x, rotateX: -12 }}
            // width/height se animan hacia el tamaño medido del contenido ("auto" mientras no hay medida)
            animate={{ opacity: 1, y: 0, x, rotateX: 0, width: size.width || "auto", height: size.height || "auto" }}
            exit={{ opacity: 0, y: -10, transition: { duration: 0.16 } }}
            transition={{ ...spring, opacity: { duration: 0.18 } }}
          >
            <div className="dd-bg" aria-hidden />
            <AnimatePresence custom={dir} initial={false}>
              {/* El contenido es absoluto y de ancho natural (max-content): así lo podemos medir
                  sin que el ancho animado del panel lo deforme. */}
              <motion.div key={current.path} ref={measureRef} className="dd-content" custom={dir} variants={content} initial="enter" animate="center" exit="exit">
                <div className="dd-title">{current.label}</div>
                <MenuContent m={current} onPick={() => setOpen(null)} />
              </motion.div>
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
