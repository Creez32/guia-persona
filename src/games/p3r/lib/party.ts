// =========================================================
// Miembros del equipo y con qué elementos atacan (arma + magia principal).
// Índices de elementos: 0 Corte · 1 Golpe · 2 Perforante · 3 Fuego · 4 Hielo · 5 Rayo · 6 Viento · 7 Luz · 8 Oscuridad
// El protagonista no está: puede llevar cualquier Persona, así que cubre lo que falte.
// =========================================================
import { affOf } from "../components/sections";

export interface Member { id: string; name: string; elements: number[]; role: string; img?: string }

export const PARTY: Member[] = [
  { id: "yukari", name: "Yukari", elements: [2, 6], role: "Viento · arco · curación", img: "games/p3r/img/chars/lovers-card.png" },
  { id: "junpei", name: "Junpei", elements: [0, 3], role: "Fuego · espada", img: "games/p3r/img/chars/judgement-junpei.png" },
  { id: "akihiko", name: "Akihiko", elements: [1, 5], role: "Rayo · puños", img: "games/p3r/img/chars/judgement-akihiko.png" },
  { id: "mitsuru", name: "Mitsuru", elements: [2, 4], role: "Hielo · estoque", img: "games/p3r/img/chars/empress-card.png" },
  { id: "aigis", name: "Aigis", elements: [2], role: "Perforante · armas de fuego", img: "games/p3r/img/chars/aeon-card.png" },
  { id: "ken", name: "Ken", elements: [2, 5, 7], role: "Luz y rayo · lanza", img: "games/p3r/img/chars/judgement-ken.png" },
  { id: "koromaru", name: "Koromaru", elements: [0, 3, 8], role: "Oscuridad y fuego · cuchillo", img: "games/p3r/img/chars/judgement-koromaru.png" },
  { id: "shinjiro", name: "Shinjiro", elements: [1], role: "Golpe · hacha", img: "games/p3r/img/chars/judgement-shinjiro.png" },
];

/** ¿Este miembro explota alguna debilidad del enemigo? Devuelve los elementos que sirven. */
export function hits(m: Member, aff: string[]) {
  return m.elements.filter(i => affOf(aff[i]) === "weak");
}
/** ¿Algún elemento del miembro es anulado / absorbido / reflejado? */
export function blocked(m: Member, aff: string[]) {
  return m.elements.filter(i => { const a = affOf(aff[i]); return a === "null" || a === "drain" || a === "repel"; });
}
