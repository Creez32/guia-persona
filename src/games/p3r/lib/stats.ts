// Estadísticas sociales: nombres de rango, dónde subirlas y qué desbloquean.
import type { StatKey } from "../state/progress";

export const STAT_KEYS: StatKey[] = ["academics", "charm", "courage"];
export const STAT_KEY: Record<StatKey, string> = { academics: "Academics", charm: "Charm", courage: "Courage" };

/** Nombres de los 6 rangos [inglés, español]. */
export const STAT_RANKS: Record<StatKey, { en: string[]; es: string[] }> = {
  academics: { en: ["Slacker", "Average", "Above Average", "Smart", "Intelligent", "Genius"], es: ["Holgazán", "Normal", "Sobre el promedio", "Listo", "Inteligente", "Genio"] },
  charm: { en: ["Plain", "Unpolished", "Confident", "Smooth", "Popular", "Charismatic"], es: ["Simple", "Sin pulir", "Seguro", "Encantador", "Popular", "Carismático"] },
  courage: { en: ["Timid", "Ordinary", "Determined", "Tough", "Fearless", "Badass"], es: ["Tímido", "Común", "Decidido", "Duro", "Intrépido", "Imparable"] },
};

export const STAT_WHERE: Record<StatKey, string> = {
  academics: "Seafood Full Course o estudiar de noche",
  charm: "Arcade High School of Youth o Hagakure Ramen",
  courage: "Wild Duck Burger o Arcade House of the Deceased",
};

/** Rango mínimo de una estadística que hace falta para desbloquear un Social Link a tiempo (fecha de la ruta). */
export const GOALS: { stat: StatKey; need: number; by: string; sl: string }[] = [
  { stat: "academics", need: 2, by: "5/29", sl: "temperance" },
  { stat: "courage", need: 6, by: "6/22", sl: "priestess" },
  { stat: "charm", need: 4, by: "6/23", sl: "devil" },
  { stat: "charm", need: 6, by: "7/24", sl: "lovers" },
  { stat: "courage", need: 4, by: "8/3", sl: "star" },
  { stat: "academics", need: 4, by: "8/9", sl: "sun" },
  { stat: "academics", need: 6, by: "11/21", sl: "empress" },
];
