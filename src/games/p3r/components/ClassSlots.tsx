import type { ClassQuestion } from "../data/types";
import { es as ES } from "../data/translations";
import { useProgress } from "../state/progress";

/** Opciones de una pregunta de clase en el orden del juego, con la correcta resaltada (★). */
export function ClassSlots({ c }: { c: ClassQuestion }) {
  const { es } = useProgress();
  const tr = ES.classes[c.d];
  let items: { n: string | number; text: string; alt?: string; ok: boolean }[];

  if (c.o) {
    const shown = es && tr ? tr : c.o;
    const alt = es && tr ? c.o : tr ?? [];
    items = shown.map((t, k) => ({ n: k + 1, text: t, alt: alt[k], ok: k + 1 === c.p }));
  } else {
    const ans = es && c.d === "12/22" ? "Euforia" : c.a;
    items = !c.p
      ? [{ n: "?", text: ans, ok: true }]
      : Array.from({ length: Math.max(3, c.p) }, (_, k) => ({ n: k + 1, text: k + 1 === c.p ? ans : "otra opción", ok: k + 1 === c.p }));
  }

  return (
    <div className="slots">
      {items.map(it => (
        <div key={String(it.n)} className={`slot ${it.ok ? "ok" : ""}`} title={it.alt ?? ""}>
          <span className="sn">{it.n}</span><span>{it.text}</span>{it.ok && <span className="chk">★</span>}
        </div>
      ))}
    </div>
  );
}

export function ClassNote({ c }: { c: ClassQuestion }) {
  const { es } = useProgress();
  return es && ES.classNotes[c.d] ? <small className="tr-note">{ES.classNotes[c.d]}</small> : null;
}

export const ord = (n: number | null) => (n ? `${n}ª opción` : "posición no indicada");
