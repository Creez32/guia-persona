import { useEffect, useLayoutEffect, useRef } from "react";
import { Link, Route, Routes, Navigate, useLocation } from "react-router-dom";
import { motion } from "motion/react";
import { EASE } from "../../shared/motion/presets";
import { PageTransition } from "../../shared/motion/PageTransition";
import { useProgress } from "./state/progress";
import { MENU } from "./menu";
import { DesktopNav } from "./components/DesktopNav";
import { MobileMenu } from "./components/MobileMenu";
import { calendar } from "./data/calendar";
import { WD, toDate, unslug } from "./lib/dates";
import { slById } from "./lib/socialLinks";
import { DayView } from "./views/DayView";
import { CalendarView } from "./views/CalendarView";
import { SocialLinksView } from "./views/SocialLinksView";
import { SocialLinkView } from "./views/SocialLinkView";
import { ClassesView } from "./views/ClassesView";
import { ProgressView } from "./views/ProgressView";
import { CombatView } from "./views/CombatView";
import { PersonasView } from "./views/PersonasView";
import { ElizabethView } from "./views/ElizabethView";
import { ExtrasView } from "./views/ExtrasView";
import { AigisView } from "./views/AigisView";


/** "/p3r/dia/4-8" → { section: "dia", arg: "4-8" } */
const parse = (pathname: string) => {
  const [, , section = "hoy", arg] = pathname.split("/");
  return { section, arg };
};
/** "hoy" y "dia" son la misma sección: entre días no hay transición de página (DayView anima lo suyo). */
const sectionOf = (pathname: string) => { const s = parse(pathname).section; return s === "dia" ? "hoy" : s; };

/** Clave de la página: la sección, salvo la ficha de un Social Link, que es una página propia. */
const routeKeyOf = (pathname: string) => {
  const section = sectionOf(pathname);
  const { arg } = parse(pathname);
  return section === "sl" && arg ? `sl/${arg}` : section;
};
/** Posición en el menú (×10, +1 si es una ficha de detalle) para saber si vamos adelante o atrás. */
const orderOf = (key: string) => {
  const [section, detail] = key.split("/");
  return MENU.findIndex(n => n.path === section) * 10 + (detail ? 1 : 0);
};

export function P3RLayout() {
  const location = useLocation();
  const { progress, es, update } = useProgress();

  // ---------- Transición entre páginas ----------
  // Cada página tiene una clave. Si cambia, PageTransition anima el corte diagonal.
  // La dirección sale del orden del menú: ir a una pestaña más a la derecha = +1.
  const routeKey = routeKeyOf(location.pathname);
  const prevKey = useRef(routeKey);
  const dir = routeKey === prevKey.current ? 0 : Math.sign(orderOf(routeKey) - orderOf(prevKey.current)) || 1;
  useEffect(() => { prevKey.current = routeKey; }, [routeKey]);

  // Al cambiar de página volvemos arriba ANTES de pintar (useLayoutEffect), así no se ve el salto.
  useLayoutEffect(() => { window.scrollTo(0, 0); }, [routeKey]);

  // Paleta de la franja: verde (noche) si vamos a una luna llena o a un SL nocturno.
  const night = (() => {
    const { section, arg } = parse(location.pathname);
    if (section === "hoy") return calendar[progress.current]?.fullMoon;
    if (section === "dia" && arg) return calendar[unslug(arg)]?.fullMoon;
    if (section === "sl" && arg) return slById(arg)?.night;
    return false;
  })();

  // Alto real del header → variable CSS, para que el calendario ocupe justo el resto de la pantalla.
  const headerRef = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty("--hdr", el.offsetHeight + "px"));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const today = toDate(progress.current);
  const section = sectionOf(location.pathname);

  return (
    <div className="theme-p3r">
      <header className="top" ref={headerRef}>
        <Link className="logo" to="/"><span className="logo-a">P3R</span><span className="logo-slash" /><span className="logo-b">GUÍA</span></Link>
        <DesktopNav section={section} headerRef={headerRef} />
        <button className="lang" title="Cambiar idioma de las respuestas" onClick={() => update(p => { p.lang = es ? "en" : "es"; })}>
          <span className={es ? "on" : ""}>ES</span><span className={es ? "" : "on"}>EN</span>
        </button>
        <Link className="today-pill" to="/p3r/hoy" title="Tu día actual">
          <span>HOY · {WD[today.getDay()].slice(0, 3).toUpperCase()} {progress.current}</span>
        </Link>

        <MobileMenu section={section} />

        {/* La línea inferior del header "se carga" en la dirección del cambio.
            key={routeKey}: se vuelve a montar en cada cambio de página → la animación arranca de nuevo. */}
        <motion.span key={routeKey} className={`hdr-charge ${night ? "night" : ""}`} aria-hidden
          style={{ originX: dir < 0 ? 1 : 0 }}
          initial={{ scaleX: 0, opacity: 1 }} animate={{ scaleX: 1, opacity: [1, 1, 0] }}
          transition={{ scaleX: { duration: 0.55, ease: EASE }, opacity: { duration: 0.9, times: [0, 0.65, 1] } }} />
      </header>

      {/* El header queda afuera: la transición solo afecta al contenido */}
      <main>
        <PageTransition routeKey={routeKey} dir={dir} night={night} className={`view ${section === "calendario" ? "wide-cal" : ""}`}>
          {/* location explícita: la página que SALE conserva la suya (su JSX quedó congelado) y sigue mostrando lo viejo */}
          <Routes location={location}>
            <Route index element={<Navigate to="hoy" replace />} />
            <Route path="hoy" element={<DayView />} />
            <Route path="dia/:key" element={<DayView />} />
            <Route path="calendario/:month?" element={<CalendarView />} />
            <Route path="sl" element={<SocialLinksView />} />
            <Route path="sl/:id" element={<SocialLinkView />} />
            <Route path="clases" element={<ClassesView />} />
            <Route path="progreso" element={<ProgressView />} />
            <Route path="combate/:tab?" element={<CombatView />} />
            <Route path="personas/:tab?" element={<PersonasView />} />
            <Route path="elizabeth/:tab?" element={<ElizabethView />} />
            <Route path="extras/:tab?" element={<ExtrasView />} />
            <Route path="aigis" element={<AigisView />} />
            <Route path="*" element={<Navigate to="hoy" replace />} />
          </Routes>
        </PageTransition>
      </main>
    </div>
  );
}
