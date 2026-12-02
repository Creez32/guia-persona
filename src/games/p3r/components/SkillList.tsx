// =========================================================
// Habilidades de una Persona + qué puede heredar en la fusión.
// Datos: data/skills.ts (tools/import-skills.py). Lógica: lib/skills.ts.
//
// Animación: la lista usa el preset `stagger` (contenedor) + un variant por fila.
// El contenedor no anima nada propio: solo le pasa "hidden"→"show" a sus hijos
// con un retraso creciente (staggerChildren), y cada fila hace su entrada.
// =========================================================
import { motion, type Variants } from "motion/react";
import type { CSSProperties } from "react";
import { EASE, stagger } from "../../../shared/motion/presets";
import { skillData } from "../data/skills";
import { inheritableFrom, inheritTable, skillsOf } from "../lib/skills";
import { useProgress } from "../state/progress";
import { ELEMENTS, ElementIcon } from "./ElementIcon";

/** elemento del repo -> clave de ElementIcon */
const EL_KEY: Record<string, string> = { sla: "slash", str: "strike", pie: "pierce", fir: "fire", ice: "ice", ele: "elec", win: "wind", lig: "light", dar: "dark" };
/** categorías sin icono de elemento: un glifo y un color propios */
const GLYPH: Record<string, { g: string; color: string; es: string; en: string }> = {
  alm: { g: "✦", color: "#e9e9ff", es: "Todopoderoso", en: "Almighty" },
  ail: { g: "☠", color: "#d58bff", es: "Estados", en: "Ailment" },
  rec: { g: "✚", color: "#8dffb0", es: "Curación", en: "Recovery" },
  sup: { g: "▲", color: "#7fd0ff", es: "Apoyo", en: "Support" },
  pas: { g: "◆", color: "#ffd36b", es: "Pasiva", en: "Passive" },
  spe: { g: "★", color: "#ff9ad1", es: "Fusión especial", en: "Fusion spell" },
};

export function elLabel(el: string, es: boolean) {
  const meta = ELEMENTS.find(e => e.key === EL_KEY[el]);
  if (meta) return es ? meta.es : meta.en;
  const g = GLYPH[el];
  return g ? (es ? g.es : g.en) : el;
}

export function SkillIcon({ el, size = 18 }: { el: string; size?: number }) {
  if (EL_KEY[el]) return <ElementIcon el={EL_KEY[el]} size={size} />;
  const g = GLYPH[el] ?? GLYPH.pas;
  return <span className="sk-glyph" style={{ "--el": g.color, fontSize: size * 0.8 } as CSSProperties} aria-hidden>{g.g}</span>;
}

const elColor = (el: string) => ELEMENTS.find(e => e.key === EL_KEY[el])?.color ?? GLYPH[el]?.color ?? "#ffd36b";

const row: Variants = {
  hidden: { opacity: 0, x: -18 },
  show: { opacity: 1, x: 0, transition: { duration: 0.3, ease: EASE } },
};

export function SkillList({ persona }: { persona: string }) {
  const { es } = useProgress();
  const list = skillsOf(skillData, persona);
  return (
    <>
      <h3 className="dr-h">Habilidades</h3>
      {!list.length ? <p className="muted">Sin datos de habilidades.</p> : (
        <motion.ul className="sk-list" variants={stagger(0.04, 0.15)} initial="hidden" animate="show">
          {list.map(([name, lvl]) => {
            const s = skillData.skills[name];
            const effect = s ? (es ? s.es ?? s.en : s.en) : null;
            return (
              <motion.li key={name} className={`sk-row ${s?.unique ? "unique" : ""}`} variants={row} style={{ "--el": elColor(s?.el ?? "pas") } as CSSProperties}>
                <span className="sk-ic" title={elLabel(s?.el ?? "pas", es)}><SkillIcon el={s?.el ?? "pas"} /></span>
                <div className="sk-main">
                  <div className="sk-top">
                    <b className="sk-name">{name}</b>
                    {s?.unique && <span className="sk-tag uniq" title="Ninguna otra Persona la aprende sola">Única</span>}
                    {s?.card && <span className="sk-tag card" title="Existe como carta de habilidad">Carta</span>}
                  </div>
                  {effect && <p className="sk-eff">{effect}</p>}
                </div>
                <div className="sk-side">
                  <span className="sk-lvl">{lvl === 0 ? "Inicial" : lvl < 0 ? "Fusión especial" : `Nv ${lvl}`}</span>
                  {s && s.cost !== "-" && <small>{s.cost.replace("SP", "PE").replace("HP", "PV")}</small>}
                </div>
              </motion.li>
            );
          })}
        </motion.ul>
      )}
    </>
  );
}

export function InheritChips({ persona }: { persona: string }) {
  const { es } = useProgress();
  if (!skillData.inherits[persona]) return null;
  return (
    <>
      <h3 className="dr-h">Al fusionarla puede heredar</h3>
      <div className="inh-chips">
        {inheritTable(skillData, persona).map(({ el, ok }) => (
          <span key={el} className={`inh-chip ${ok ? "ok" : "no"}`} style={{ "--el": elColor(el) } as CSSProperties}
            title={ok ? "Puede heredarla" : "No puede heredarla"}>
            <SkillIcon el={el} size={15} /> <span className="inh-name">{ok ? "✓" : "✗"} {elLabel(el, es)}</span>
          </span>
        ))}
      </div>
      <p className="muted sk-note">Las pasivas y las Todopoderosas siempre se pueden heredar.</p>
    </>
  );
}

export function InheritFromParents({ a, b, result }: { a: string; b: string; result: string }) {
  const { es } = useProgress();
  const list = inheritableFrom(skillData, a, b, result);
  if (!list.length) return null;
  return (
    <div className="inh-parents">
      <h4>Qué le podés pasar a {result}</h4>
      <motion.div className="inh-chips" variants={stagger(0.025)} initial="hidden" animate="show">
        {list.map(({ name, ok }) => {
          const el = skillData.skills[name]?.el ?? "pas";
          const why = ok ? elLabel(el, es) : el === "spe" ? "Fusión especial: no se hereda" : `${result} no puede heredar ${elLabel(el, es)}`;
          return (
            <motion.span key={name} variants={row} className={`inh-chip skill ${ok ? "ok" : "no"}`} style={{ "--el": elColor(el) } as CSSProperties} title={why}>
              <SkillIcon el={el} size={15} /> <span className="inh-name">{name}</span>
            </motion.span>
          );
        })}
      </motion.div>
      <p className="muted sk-note">Lo que no aparece acá se puede enseñar con cartas de habilidad.</p>
    </div>
  );
}
