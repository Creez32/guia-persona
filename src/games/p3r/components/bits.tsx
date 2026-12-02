// Componentes chicos y reutilizables de la guía de P3R.
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { Arcana, SocialLink, Weekday } from "../data/types";
import { WD_SHORT } from "../lib/dates";
import { moonLabel, moonPath } from "../lib/moon";
import { arc, lite } from "../lib/text";
import { slByArcana, slById } from "../lib/socialLinks";
import { people, images } from "../data/images";
import { useProgress } from "../state/progress";
import { TarotCard } from "./TarotCard";

/** Muestra HTML ya escapado por lib/text (fmt, lite). Nunca pasarle texto sin escapar. */
export function Rich({ html, as: Tag = "span", className }: { html: string; as?: "span" | "div"; className?: string }) {
  return <Tag className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function Moon({ dayKey, size = 64 }: { dayKey: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="-4 -4 108 108" aria-label={moonLabel(dayKey)}>
      <circle cx="50" cy="50" r="50" fill="#0c1f14" stroke="#2c6b44" strokeWidth="2" />
      <path d={moonPath(dayKey)} fill="#e9ffd9" />
    </svg>
  );
}

/** Botón inclinado. Con `to` es un link de React Router. */
export function Btn({ children, to, variant, on, onClick, title, hidden }: {
  children: ReactNode; to?: string; variant?: "ghost" | "b"; on?: boolean; onClick?: () => void; title?: string; hidden?: boolean;
}) {
  const cls = ["btn", variant, on && "on"].filter(Boolean).join(" ");
  if (hidden) return null;
  return to
    ? <Link className={cls} to={to} title={title}><span>{children}</span></Link>
    : <button className={cls} onClick={onClick} title={title}><span>{children}</span></button>;
}

export function RankBar({ n }: { n: number }) {
  return <div className="rankbar">{Array.from({ length: 10 }, (_, i) => <i key={i} className={i < n ? "on" : ""} />)}</div>;
}

export function DayDots({ days }: { days: Weekday[] }) {
  return (
    <div className="daydots">
      {([1, 2, 3, 4, 5, 6, 0] as Weekday[]).map(d => <span key={d} className={days.includes(d) ? "on" : ""}>{WD_SHORT[d]}</span>)}
    </div>
  );
}

export function Stepper({ value, onStep, label }: { value: number; onStep: (d: number) => void; label?: ReactNode }) {
  return (
    <span className="stepper">
      <button onClick={() => onStep(-1)} aria-label="Bajar">−</button>
      <span className="val">{label ?? value}</span>
      <button onClick={() => onStep(1)} aria-label="Subir">+</button>
    </span>
  );
}

// ---------- Retratos ----------
/** Imagen del SL: retrato subido por el usuario > imagen de la carpeta > null (se usa la carta). */
export function usePortraitSrc(sl: SocialLink | undefined) {
  const { portraits } = useProgress();
  if (!sl) return null;
  return portraits[sl.id] ?? images[sl.id]?.card ?? null;
}

export function Tarot({ sl }: { sl: SocialLink }) {
  const { es } = useProgress();
  return <TarotCard id={sl.id} numeral={sl.num} name={arc(sl.arcana, es)} night={sl.night} />;
}

export function Portrait({ sl, size = "" }: { sl: SocialLink; size?: "" | "mini" | "big" }) {
  const src = usePortraitSrc(sl);
  return (
    <div className={`pic ${size} ${sl.night ? "night" : ""} ${src ? "has-img" : ""}`}>
      <div className="emblem"><Tarot sl={sl} /></div>
      {src && <img src={src} alt={sl.name} loading="lazy" />}
      {src && !size && <div className="mini-tarot"><Tarot sl={sl} /></div>}
    </div>
  );
}

/** Cara chica de un SL, enlaza a su ficha. */
export function SlFace({ arcana }: { arcana: Arcana }) {
  const sl = slByArcana(arcana);
  const src = usePortraitSrc(sl);
  if (!sl) return null;
  return <Link className="face" to={`/p3r/sl/${sl.id}`} title={sl.name}>{src ? <img src={src} alt="" /> : <Tarot sl={sl} />}</Link>;
}

/** Caras de las personas mencionadas en un texto. */
export function Faces({ text, max = 4, tiny = false }: { text: string; max?: number; tiny?: boolean }) {
  const { portraits } = useProgress();
  const found = people.filter(p => p.re.test(text)).slice(0, max);
  if (!found.length) return null;
  return (
    <span className={`faces ${tiny ? "tiny" : ""}`}>
      {found.map(p => {
        const sl = p.sl ? slById(p.sl) : undefined;
        const src = (p.sl && portraits[p.sl]) || p.img || (p.sl && images[p.sl]?.card) || null;
        const inner = src ? <img src={src} alt="" /> : sl ? <Tarot sl={sl} /> : null;
        return sl && !tiny
          ? <Link key={p.key} className={`face ${src ? "" : "card"}`} title={p.name} to={`/p3r/sl/${sl.id}`}>{inner}</Link>
          : <span key={p.key} className={`face ${src ? "" : "card"}`} title={p.name}>{inner}</span>;
      })}
    </span>
  );
}

/** Chip de SL para el panel lateral del día. */
export function SlChip({ sl }: { sl: SocialLink }) {
  const { es, slRank } = useProgress();
  const r = slRank(sl.id);
  return (
    <Link className={`sl-chip ${sl.night ? "night" : ""}`} to={`/p3r/sl/${sl.id}`}>
      <Portrait sl={sl} size="mini" />
      <span className="nm">{sl.name}{sl.romance && <> <span className="heart">♥</span></>}<small>{arc(sl.arcana, es)} · {sl.time}</small></span>
      <span className="r">{r >= 10 ? "MAX" : "R" + r}</span>
    </Link>
  );
}

/** Bloque de "sube un rango" dentro de una fila del día. */
export function SlPiece({ who, arcana, rank, answers, extra }: { who: string; arcana: Arcana; rank: string; answers: string; extra: string }) {
  const { es } = useProgress();
  const sl = slByArcana(arcana);
  const name = who.trim() ? lite(who.trim()) : sl?.name ?? "";
  return (
    <div className="sl-piece">
      <SlFace arcana={arcana} />
      <div className="sp-body">
        <div className="sp-top">
          <Rich as="span" html={`<b>${name}</b>`} /> <span className="sp-arc">{arc(arcana, es)}</span>{" "}
          <span className="sp-rk">→ {es ? "sube a Rango" : "Rank"} {rank}</span>
        </div>
        {answers && (
          <div className="sp-ans">{es ? "Respuestas" : "Answers"}:{" "}
            {answers.split(/,\s?/).map((x, i) => <span key={i} className="pick">{x === "Any" ? (es ? "cualquiera" : "any") : x + "ª"}</span>)}
          </div>
        )}
        {extra && <Rich as="div" className="sp-extra" html={lite(extra)} />}
      </div>
    </div>
  );
}
