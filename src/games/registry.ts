// Juegos de la guía. Para sumar uno nuevo: agregarlo acá y crear su carpeta en src/games/<id>/.
export interface GameInfo {
  id: string;
  title: string;
  subtitle: string;
  /** Color principal de la tarjeta en la portada. */
  accent: string;
  ink: string;
  status: "ready" | "soon";
  cover?: string;
}

export const GAMES: GameInfo[] = [
  { id: "p3r", title: "Persona 3", subtitle: "Reload", accent: "#3fd0ff", ink: "#050f33", status: "ready", cover: "games/p3r/img/chars/fool-art.png" },
  { id: "p4g", title: "Persona 4", subtitle: "Golden", accent: "#ffd84d", ink: "#2a1f00", status: "soon" },
  { id: "p5r", title: "Persona 5", subtitle: "Royal", accent: "#ff3d4f", ink: "#1a0004", status: "soon" },
];
