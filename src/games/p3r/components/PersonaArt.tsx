// =========================================================
// Imagen de una Persona (las de la carpeta "IMG personas!", convertidas por
// tools/import-persona-images.py). Si la Persona no tiene imagen, no dibuja nada.
//
// Truco de animación: la imagen arranca invisible y se muestra recién en onLoad.
// Así nunca se ve la imagen "cargando a pedazos": aparece entera, con un fundido.
// =========================================================
import { useState } from "react";
import { motion } from "motion/react";
import { personaImages } from "../data/personaImages";

const DIR = "games/p3r/img/personas/";

export const personaImg = (name: string, thumb = false) => {
  const s = personaImages[name];
  return s ? `${DIR}${s}${thumb ? "-t" : ""}.webp` : null;
};

export function PersonaThumb({ name }: { name: string }) {
  const src = personaImg(name, true);
  // loading="lazy": el navegador baja la imagen recién cuando la fila está por entrar en pantalla.
  return src ? <img className="p-thumb" src={src} alt="" loading="lazy" decoding="async" /> : <span className="p-thumb empty" />;
}

/**
 * Imagen grande con "flotación" en reposo: un keyframe de `y` [0, -6, 0] que se repite para siempre.
 * Va en un wrapper aparte del fundido de entrada (la regla de oro: una sola animación por elemento
 * para cada propiedad, si no se pisan).
 */
export function PersonaArt({ name, className = "" }: { name: string; className?: string }) {
  const [loaded, setLoaded] = useState(false);
  const src = personaImg(name);
  if (!src) return null;
  return (
    <motion.div className={`p-art ${className}`} animate={{ y: [0, -6, 0] }} transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}>
      <motion.img src={src} alt={name} decoding="async" onLoad={() => setLoaded(true)}
        initial={{ opacity: 0, scale: 0.9, filter: "blur(6px)" }}
        animate={loaded ? { opacity: 1, scale: 1, filter: "blur(0px)" } : undefined}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }} />
    </motion.div>
  );
}
