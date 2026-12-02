// Cartas de tarot originales en SVG para cada Arcano (portadas de la app vieja).
// El marco es JSX; los símbolos se generan como string SVG porque son muchas formas calculadas.
import { memo, type CSSProperties } from "react";

const CX = 100, CY = 165;
const pt = (r: number, deg: number, cx = CX, cy = CY): [number, number] => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [+(cx + r * Math.cos(a)).toFixed(1), +(cy + r * Math.sin(a)).toFixed(1)];
};
const star = (cx: number, cy: number, rOut: number, rIn: number, n = 5, rot = 0) => {
  let d = "";
  for (let i = 0; i < n * 2; i++) {
    const [x, y] = pt(i % 2 ? rIn : rOut, rot + (i * 180) / n, cx, cy);
    d += (i ? "L" : "M") + x + " " + y;
  }
  return d + "Z";
};
const rays = (cx: number, cy: number, r1: number, r2: number, n: number, rot = 0) =>
  Array.from({ length: n }, (_, i) => {
    const [a, b] = pt(r1, rot + (i * 360) / n, cx, cy), [c, d] = pt(r2, rot + (i * 360) / n, cx, cy);
    return `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}"/>`;
  }).join("");
const heart = (cx: number, cy: number, s: number) =>
  `M${cx} ${cy + s * 0.9}C${cx - s * 1.4} ${cy + s * 0.1} ${cx - s * 0.8} ${cy - s * 0.9} ${cx} ${cy - s * 0.3}` +
  `C${cx + s * 0.8} ${cy - s * 0.9} ${cx + s * 1.4} ${cy + s * 0.1} ${cx} ${cy + s * 0.9}Z`;
const crescent = (cx: number, cy: number, r: number) => {
  const x = +(cx + r * 0.5).toFixed(1), yT = +(cy - r * 0.866).toFixed(1), yB = +(cy + r * 0.866).toFixed(1), ri = +(r * 0.95).toFixed(1);
  return `M${x} ${yT}A${r} ${r} 0 1 0 ${x} ${yB}A${ri} ${ri} 0 0 1 ${x} ${yT}Z`;
};
const A = 'fill="var(--acc)" stroke="none"';

const SYMBOLS: Record<string, string> = {
  fool: `<circle cx="140" cy="112" r="15" ${A}/>${rays(140, 112, 21, 29, 8)}<line x1="62" y1="222" x2="118" y2="132"/><circle cx="121" cy="128" r="12" fill="#fff" stroke="none"/><path d="M38 236H118L134 258"/>`,
  magician: `<path d="M58 140C58 118 94 118 100 140C106 162 142 162 142 140C142 118 106 118 100 140C94 162 58 162 58 140Z"/><line x1="72" y1="232" x2="128" y2="186"/><circle cx="128" cy="186" r="7" ${A}/><circle cx="72" cy="232" r="5" fill="#fff" stroke="none"/>`,
  priestess: `<rect x="56" y="112" width="16" height="118" rx="2"/><rect x="128" y="112" width="16" height="118" rx="2"/><path d="${crescent(98, 170, 26)}" ${A}/><line x1="50" y1="236" x2="150" y2="236"/>`,
  empress: `<circle cx="100" cy="142" r="28"/><line x1="100" y1="170" x2="100" y2="232"/><line x1="78" y1="204" x2="122" y2="204"/><path d="${star(60, 118, 8, 3.5)}" ${A}/><path d="${star(142, 116, 8, 3.5)}" ${A}/><path d="${star(100, 100, 7, 3)}" ${A}/>`,
  emperor: `<path d="M58 202V142L80 170L100 128L120 170L142 142V202Z"/><line x1="54" y1="220" x2="146" y2="220"/><circle cx="100" cy="116" r="8" ${A}/><circle cx="80" cy="188" r="5" ${A}/><circle cx="120" cy="188" r="5" ${A}/>`,
  hierophant: `<line x1="100" y1="104" x2="100" y2="236"/><line x1="84" y1="132" x2="116" y2="132"/><line x1="76" y1="154" x2="124" y2="154"/><line x1="68" y1="176" x2="132" y2="176"/><circle cx="100" cy="104" r="7" ${A}/>`,
  lovers: `<path d="${heart(86, 170, 30)}"/><path d="${heart(116, 156, 30)}" ${A} opacity=".9"/><path d="${star(100, 108, 9, 4)}" fill="#fff" stroke="none"/>`,
  chariot: `<path d="M64 132H136V182H64Z"/><path d="M58 132L100 112L142 132"/><circle cx="76" cy="204" r="17"/><circle cx="124" cy="204" r="17"/><circle cx="76" cy="204" r="4" ${A}/><circle cx="124" cy="204" r="4" ${A}/><path d="${star(100, 156, 13, 5.5)}" ${A}/>`,
  justice: `<line x1="100" y1="108" x2="100" y2="230"/><line x1="54" y1="130" x2="146" y2="130"/><circle cx="100" cy="108" r="7" ${A}/><path d="M54 130L36 176M54 130L72 176M146 130L128 176M146 130L164 176"/><path d="M34 176Q54 198 74 176Z" ${A}/><path d="M126 176Q146 198 166 176Z" ${A}/><line x1="76" y1="232" x2="124" y2="232"/>`,
  hermit: `<line x1="66" y1="108" x2="66" y2="240"/><path d="M100 104V120"/><rect x="80" y="120" width="40" height="62" rx="6"/><path d="${star(100, 151, 13, 5.5, 6)}" ${A}/><path d="M86 182H114V192H86Z"/>`,
  fortune: `<circle cx="100" cy="166" r="48"/><circle cx="100" cy="166" r="30"/>${rays(100, 166, 10, 48, 8)}<circle cx="100" cy="166" r="9" ${A}/>${[0, 90, 180, 270].map(d => { const [x, y] = pt(48, d, 100, 166); return `<circle cx="${x}" cy="${y}" r="6" ${A}/>`; }).join("")}`,
  strength: `<path d="M78 112C78 101 96 101 100 112C104 123 122 123 122 112C122 101 104 101 100 112C96 123 78 123 78 112Z"/><ellipse cx="100" cy="200" rx="28" ry="22" ${A}/><ellipse cx="66" cy="166" rx="9" ry="12" fill="#fff" stroke="none"/><ellipse cx="88" cy="150" rx="9" ry="12" fill="#fff" stroke="none"/><ellipse cx="112" cy="150" rx="9" ry="12" fill="#fff" stroke="none"/><ellipse cx="134" cy="166" rx="9" ry="12" fill="#fff" stroke="none"/>`,
  hanged: `<line x1="58" y1="108" x2="142" y2="108"/><line x1="62" y1="108" x2="62" y2="240"/><line x1="138" y1="108" x2="138" y2="240"/><line x1="100" y1="108" x2="100" y2="138"/><path d="M80 140H120L100 190Z" ${A}/><circle cx="100" cy="206" r="12"/>`,
  death: `<line x1="68" y1="114" x2="132" y2="114"/><line x1="68" y1="226" x2="132" y2="226"/><path d="M76 114L124 114L100 170L124 226L76 226L100 170Z"/><path d="M86 220L114 220L100 192Z" ${A}/><path d="M90 126H110L100 146Z" ${A}/>`,
  temperance: `<path d="M54 118H92L85 150H61Z"/><path d="M73 150V166M62 166H84"/><path d="M108 178H146L139 210H115Z"/><path d="M127 210V226M116 226H138"/><path d="M90 138C116 148 108 166 122 180" stroke="var(--acc)" stroke-width="7"/>`,
  devil: `<circle cx="100" cy="166" r="46"/><path d="${star(100, 166, 44, 17, 5, 180)}" ${A}/><path d="M70 116C60 100 64 92 72 90M130 116C140 100 136 92 128 90"/>`,
  tower: `<path d="M80 234L84 142H116L120 234Z"/><path d="M76 142H124L118 124H82Z"/><rect x="94" y="170" width="12" height="18" rx="2"/><path d="M144 92L120 134H134L112 172L150 124H135Z" ${A}/>`,
  star: `<path d="${star(100, 160, 44, 15, 8)}" ${A}/><path d="${star(58, 114, 9, 4)}" fill="#fff" stroke="none"/><path d="${star(146, 118, 9, 4)}" fill="#fff" stroke="none"/><path d="${star(62, 220, 9, 4)}" fill="#fff" stroke="none"/><path d="${star(140, 218, 9, 4)}" fill="#fff" stroke="none"/>`,
  moon: `<path d="${crescent(96, 150, 40)}" ${A}/>${[[78, 214], [100, 226], [122, 214]].map(([x, y]) => `<path d="M${x} ${y - 12}C${x + 8} ${y} ${x + 6} ${y + 6} ${x} ${y + 6}C${x - 6} ${y + 6} ${x - 8} ${y} ${x} ${y - 12}Z" fill="#fff" stroke="none"/>`).join("")}`,
  sun: `<circle cx="100" cy="164" r="28" ${A}/>${rays(100, 164, 38, 54, 12)}${rays(100, 164, 38, 46, 12, 15)}`,
  judgement: `<path d="M56 166L116 152L140 128V204L116 180L56 172Z"/><rect x="44" y="160" width="14" height="18" rx="3" ${A}/>${rays(140, 166, 18, 34, 5, 45).replace(/<line/g, '<line stroke="var(--acc)"')}`,
  aeon: `<circle cx="100" cy="166" r="20" ${A}/><ellipse cx="100" cy="166" rx="58" ry="18" transform="rotate(-22 100 166)"/><path d="${star(60, 116, 8, 3.5)}" fill="#fff" stroke="none"/><path d="${star(146, 214, 8, 3.5)}" fill="#fff" stroke="none"/><circle cx="148" cy="138" r="5" fill="#fff" stroke="none"/>`,
};

interface Props { id: string; numeral: string; name: string; night?: boolean; className?: string }

// memo: si las props no cambian, React no vuelve a dibujar la carta (son SVG pesados y se repiten mucho).
export const TarotCard = memo(function TarotCard({ id, numeral, name, night, className = "" }: Props) {
  const acc = night ? "#9dffb6" : "#3fd0ff";
  const bg1 = night ? "#0f2a1a" : "#0d2f7a", bg2 = night ? "#050907" : "#050f33";
  const g = `tg-${id}-${night ? "n" : "d"}`;
  const label = name.toUpperCase();
  const fs = label.length > 11 ? 14 : label.length > 8 ? 16 : 19;
  return (
    <svg className={`tarot ${className}`} viewBox="0 0 200 320" style={{ "--acc": acc } as CSSProperties} role="img" aria-label={`Carta ${name}`}>
      <defs>
        <linearGradient id={g} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={bg1} /><stop offset="1" stopColor={bg2} /></linearGradient>
      </defs>
      <rect x="4" y="4" width="192" height="312" rx="12" fill={`url(#${g})`} stroke={acc} strokeWidth="4" />
      <rect x="15" y="15" width="170" height="290" rx="6" fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="1.5" />
      <path d="M128 15H150L74 305H52Z" fill={acc} opacity=".12" />
      <text x="100" y="54" textAnchor="middle" fontFamily="Segoe UI, Arial" fontWeight="900" fontStyle="italic" fontSize="30" fill="#fff">{numeral}</text>
      <line x1="60" y1="66" x2="140" y2="66" stroke={acc} strokeWidth="2" />
      <g className="sym" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"
        dangerouslySetInnerHTML={{ __html: SYMBOLS[id] ?? "" }} />
      <path d="M26 262H182L174 294H18Z" fill={acc} />
      <text x="100" y={284 - (19 - fs) / 2} textAnchor="middle" fontFamily="Segoe UI, Arial" fontWeight="900" fontStyle="italic" fontSize={fs} fill={bg2} letterSpacing="1">{label}</text>
    </svg>
  );
});
