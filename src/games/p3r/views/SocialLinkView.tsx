import { useEffect, useRef, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import { EASE, popIn, slideIn, stagger } from "../../../shared/motion/presets";
import { images } from "../data/images";
import type { SLQuestion, SocialLink } from "../data/types";
import { WD, shortDate } from "../lib/dates";
import { arc, arcText, otherSL, tSL } from "../lib/text";
import { slById } from "../lib/socialLinks";
import { shrinkImage } from "../lib/portraits";
import { useProgress } from "../state/progress";
import { Btn, Portrait, Stepper, Tarot } from "../components/bits";

export function SocialLinkView() {
  const { id = "" } = useParams();
  const sl = slById(id);
  if (!sl) return <Navigate to="/p3r/sl" replace />;
  // key={sl.id}: al pasar de un SL a otro, React crea la vista de cero (se resetea la galería, etc.)
  return <SLDetail key={sl.id} sl={sl} />;
}

function SLDetail({ sl }: { sl: SocialLink }) {
  const { es, slRank, update, portraits, setPortrait } = useProgress();
  const cur = slRank(sl.id);
  const [lightbox, setLightbox] = useState<string | null>(null);

  // ---------- Parallax por scroll ----------
  // scrollYProgress va de 0 (hero arriba del todo) a 1 (hero ya salió de la pantalla).
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const numY = useTransform(scrollYProgress, [0, 1], [0, 160]);   // el número gigante baja más lento → profundidad
  const picY = useTransform(scrollYProgress, [0, 1], [0, -40]);   // el retrato sube un poco
  const tarotRot = useTransform(scrollYProgress, [0, 1], [6, -12]);

  const save = async (file: File | null | undefined) => { const url = await shrinkImage(file); if (url) setPortrait(sl.id, url); };

  // Pegar una imagen copiada con Ctrl+V
  useEffect(() => {
    const onPaste = (ev: ClipboardEvent) => {
      const item = [...(ev.clipboardData?.items ?? [])].find(i => i.type.startsWith("image/"));
      if (item) { ev.preventDefault(); save(item.getAsFile()); }
    };
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  });

  const info: [string, string, boolean?][] = [
    ["Cómo empezar", arcText(sl.unlock, es)],
    ...(sl.days.length ? [["Días", sl.days.map(d => WD[d]).join(", ")] as [string, string]] : []),
    ...(sl.time ? [["Horario", sl.time] as [string, string]] : []),
    ...(sl.place ? [["Dónde", sl.place] as [string, string]] : []),
    ...(sl.maxPersona ? [["Persona al rango máximo", sl.maxPersona] as [string, string]] : []),
  ];

  return (
    <>
      <section ref={heroRef} className={`sl-hero ${sl.night ? "night" : ""}`}>
        <motion.div className="num" style={{ y: numY }} variants={popIn} initial="hidden" animate="show">{sl.num}</motion.div>
        <div className="hero-grid">
          <motion.div className="hero-pic" style={{ y: picY }}
            onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); save(e.dataTransfer.files[0]); }}>
            <HeroPicture sl={sl} onOpen={setLightbox} />
            <div className="pic-actions">
              <label className="btn ghost"><span>📷 {portraits[sl.id] ? "Cambiar" : "Poner"} imagen</span>
                <input type="file" accept="image/*" hidden onChange={e => save(e.target.files?.[0])} /></label>
              {portraits[sl.id] && <Btn variant="ghost" onClick={() => setPortrait(sl.id, null)}>Quitar</Btn>}
            </div>
            <p className="muted" style={{ margin: "6px 0 0", fontSize: 11.5 }}>También puedes arrastrar una imagen encima o pegarla con <b>Ctrl+V</b>.</p>
          </motion.div>

          <motion.div variants={stagger(0.05, 0.1)} initial="hidden" animate="show">
            <motion.div className="arc" variants={slideIn}>
              {arc(sl.arcana, es)} {sl.romance && <span className="heart">♥ romance posible</span>}
              {sl.start && <span className="since">desde {shortDate(sl.start)}</span>}
            </motion.div>
            <motion.h1 variants={slideIn}>{sl.name}</motion.h1>
            {!sl.auto && (
              <motion.div variants={slideIn} style={{ display: "flex", gap: 14, alignItems: "center", marginBottom: 16, flexWrap: "wrap" }}>
                <Stepper value={cur} label={cur >= 10 ? "MAX" : `Rango ${cur}`}
                  onStep={d => update(p => { p.sl[sl.id] = Math.max(0, Math.min(10, cur + d)); })} />
                <span className="muted">Marca tu rango actual y te resalto la siguiente conversación.</span>
              </motion.div>
            )}
            <motion.div className="info-grid" variants={slideIn}>
              {info.map(([k, v]) => <div className="info" key={k}><span className="k">{k}</span>{v}</div>)}
              {!sl.auto && <div className="info"><span className="k">Consejo</span>Lleva una Persona del Arcano <b>{arc(sl.arcana, es)}</b>: los puntos de esta guía ya cuentan ese bonus.</div>}
              {sl.romanceHow && <div className="info romance"><span className="k">♥ Cómo elegir romance o amistad</span>{sl.romanceHow.replace(/"([^"]+)"/g, (_, t) => `"${tSL(t, es)}"`)}</div>}
            </motion.div>
          </motion.div>

          <motion.div className="hero-tarot" title={`Carta del Arcano ${arc(sl.arcana, es)}`} style={{ rotate: tarotRot }}
            initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15, duration: 0.5, ease: EASE }}>
            <Tarot sl={sl} /><span>Arcano {sl.num}</span>
          </motion.div>
        </div>
      </section>

      {sl.ranks.length > 0 && <h2 className="section-h">Respuestas por rango</h2>}
      <motion.div variants={stagger(0.04, 0.2)} initial="hidden" animate="show">
        {sl.ranks.map((r, i) => {
          const n = parseInt(r.r, 10);
          const state = n < cur ? "done" : n === cur ? "next" : "";
          return (
            // Cada bloque hereda "hidden"/"show" del contenedor y entra escalonado
            <motion.div key={i} className={`rank-block ${state}`} variants={slideIn}>
              <div className="rank-head">
                <span className="rn">Rango {r.r}</span>
                {/Romance/.test(r.r) && <span className="badge rom">♥ RUTA ROMANCE</span>}
                {/Amistad/.test(r.r) && <span className="badge ami">RUTA AMISTAD</span>}
                {state === "next" && <span className="badge">SIGUIENTE</span>}
                {state === "done" && <span className="badge done">HECHO</span>}
              </div>
              <div className="rank-body">
                {r.q.length
                  ? r.q.map((q, qi) => <div key={qi}>{r.q.length > 1 && <div className="qnum">PREGUNTA {qi + 1}</div>}<Options q={q} /></div>)
                  : <div className="single-note">{r.note ?? "Sin respuestas que afecten."}</div>}
              </div>
            </motion.div>
          );
        })}
      </motion.div>

      {sl.calls?.length ? (
        <>
          <h2 className="section-h">📞 Llamadas por teléfono</h2>
          {sl.calls.map((c, i) => (
            <motion.div key={i} className="rank-block" initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ ease: EASE, duration: 0.4 }}>
              <div className="rank-head"><span className="rn">{c.d}</span>{c.note && <span className="muted">{c.note}</span>}</div>
              <div className="rank-body">{c.q.map((q, qi) => <Options key={qi} q={q} />)}</div>
            </motion.div>
          ))}
        </>
      ) : null}

      <p className="muted" style={{ marginTop: 22 }}>
        ★ = la que más puntos da. Las que no tienen estrella dan menos puntos (o la fuente no indica cuántos: "?").{" "}
        {es ? "Traducción propia aproximada. Pasa el mouse por una opción para ver el original en inglés, o cambia a EN arriba." : "Original text in English. Hover an option to see the Spanish translation."} Fuente: RPG Site.
      </p>
      <p><Btn variant="ghost" to="/p3r/sl">◀ Todos los Social Links</Btn></p>

      <AnimatePresence>
        {lightbox && <Lightbox src={lightbox} title={sl.name} sub={arc(sl.arcana, es)} onClose={() => setLightbox(null)} />}
      </AnimatePresence>
    </>
  );
}

function Options({ q }: { q: SLQuestion }) {
  const { es } = useProgress();
  const pts = q.map(o => o[1]).filter((p): p is number => typeof p === "number");
  const max = pts.length ? Math.max(...pts) : null;
  const allSame = q.length > 1 && pts.length === q.length && pts.every(p => p === max);
  return (
    <>
      <div className="opts">
        {q.map(([txt, p, tag], i) => {
          const isBest = q.length > 1 && !allSame && max !== null && p === max && max > 0;
          const cls = isBest ? "best" : allSame ? "tie" : q.length === 1 ? "best" : "";
          return (
            <div key={i} className={`opt ${cls}`} title={otherSL(txt, es)}>
              <span className="star">{isBest || q.length === 1 ? "★" : allSame ? "=" : "·"}</span>
              <span className="txt">{tSL(txt, es)}</span>
              {tag && <span className={`tg ${tag}`}>{tag === "R" ? "♥ ROMANCE" : "AMISTAD"}</span>}
              <span className="pts">{p == null ? "?" : `+${p}`}</span>
            </div>
          );
        })}
      </div>
      {allSame && <div className="single-note">Todas dan lo mismo: elige la que quieras.</div>}
    </>
  );
}

/** Retrato grande: galería con miniaturas si hay imágenes y no subiste una propia. */
function HeroPicture({ sl, onOpen }: { sl: SocialLink; onOpen: (src: string) => void }) {
  const { portraits } = useProgress();
  const [gi, setGi] = useState(0);
  const set = images[sl.id];
  if (portraits[sl.id] || !set?.gallery.length) {
    const src = portraits[sl.id] ?? set?.card;
    return <div className="hero-big" onClick={() => src && onOpen(src)}><Portrait sl={sl} size="big" /></div>;
  }
  const g = set.gallery, cur = g[gi];
  return (
    <>
      <div className={`pic big gallery has-img ${sl.night ? "night" : ""}`} onClick={() => onOpen(cur.src)}>
        <div className="emblem"><Tarot sl={sl} /></div>
        {/* La imagen vieja se desvanece y entra la nueva; mientras, una franja diagonal cruza (key = gi la re-dispara) */}
        <AnimatePresence mode="wait">
          <motion.img key={cur.src} id="heroImg" src={cur.src} alt={sl.name}
            initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0, transition: { delay: 0.12, duration: 0.3, ease: EASE } }}
            exit={{ opacity: 0, x: 20, transition: { duration: 0.15 } }} />
        </AnimatePresence>
        {/* .g-clip recorta la franja: el retrato tiene overflow visible (para que asome la carta) */}
        <div className="g-clip">
          <motion.div key={"slash" + gi} className="g-slash" initial={{ x: "-120%", skewX: -18 }} animate={{ x: "520%", skewX: -18 }} transition={{ duration: 0.45, ease: EASE }} />
        </div>
        <span className="g-label">{cur.label}</span>
      </div>
      {g.length > 1 && (
        <div className="thumbs">
          {g.map((x, i) => (
            <button key={x.src} className={`thumb ${i === gi ? "on" : ""}`} title={x.label} onClick={() => setGi(i)}><img src={x.src} alt="" /></button>
          ))}
        </div>
      )}
    </>
  );
}

function Lightbox({ src, title, sub, onClose }: { src: string; title: string; sub: string; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  // exit: AnimatePresence espera a que termine esta animación antes de quitar el visor del DOM
  return (
    <motion.div className="lightbox" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
      <motion.div className="lb-slash" initial={{ x: "120vw", skewX: -18 }} animate={{ x: 0, skewX: -18 }} exit={{ x: "-120vw", skewX: -18 }} transition={{ duration: 0.45, ease: EASE }} />
      <motion.figure initial={{ opacity: 0, x: -60, scale: 0.94 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.45, delay: 0.05, ease: EASE }}>
        <img src={src} alt="" />
        <figcaption><b>{title}</b><span>{sub}</span></figcaption>
      </motion.figure>
      <button className="lb-x" aria-label="Cerrar">✕</button>
    </motion.div>
  );
}
