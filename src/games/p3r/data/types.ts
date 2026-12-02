// =========================================================
// Tipos de datos de Persona 3 Reload.
// Los archivos de datos (calendar.ts, socialLinks.ts…) los genera
// tools/convert-legacy.mjs a partir de la app vieja y se tipan con esto.
// =========================================================

/** Fecha del juego como "mes/día", ej. "4/8". Abril–diciembre = 2009, enero–marzo = 2010. */
export type DayKey = `${number}/${number}`;

/** 0 = domingo … 6 = sábado (igual que Date.getDay()). */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

// ---------- Calendario ----------
export interface CalendarEntry {
  fullMoon: boolean;
  /** Respuesta de clase resumida (cuando no hay pregunta detallada en classes). */
  class?: string[];
  exam?: string[];
  /** Mañana / durante el día. */
  day?: string[];
  /** Después de clases. */
  after?: string[];
  /** Todo el día (fines de semana, vacaciones). */
  general?: string[];
  /** Etiqueta para "general", ej. "Vacaciones". */
  range?: string;
  evening?: string[];
  /** Hora Oscura. */
  dark?: string[];
  /** Cosas que solo se pueden hacer ese día. */
  alerts?: string[];
}
export type Calendar = Record<string, CalendarEntry>;

// ---------- Social Links ----------
/** [texto, puntos (null = desconocido), etiqueta R = romance / A = amistad] */
export type SLOption = [text: string, points: number | null, tag?: "R" | "A"];
/** Una pregunta = lista de opciones posibles. */
export type SLQuestion = SLOption[];

export interface SLRank {
  /** "3→4", "9→10 · Romance"… */
  r: string;
  q: SLQuestion[];
  note?: string;
}

export interface SLCall {
  d: string;
  note?: string;
  q: SLQuestion[];
}

export type Arcana =
  | "Fool" | "Magician" | "Priestess" | "Empress" | "Emperor" | "Hierophant" | "Lovers"
  | "Chariot" | "Justice" | "Hermit" | "Fortune" | "Strength" | "Hanged Man" | "Death"
  | "Temperance" | "Devil" | "Tower" | "Star" | "Moon" | "Sun" | "Judgement" | "Aeon";

export interface SocialLink {
  id: string;
  /** Numeral romano del Arcano. */
  num: string;
  arcana: Arcana;
  name: string;
  /** Sube solo con la historia. */
  auto?: boolean;
  /** Primer día en que se puede empezar. */
  start?: DayKey;
  unlock: string;
  days: Weekday[];
  ranks: SLRank[];
  romance?: boolean;
  romanceHow?: string;
  /** Disponible de noche (paleta verde). */
  night?: boolean;
  time?: string;
  place?: string;
  maxPersona?: string;
  calls?: SLCall[];
}

// ---------- Clases ----------
export interface ClassQuestion {
  d: DayKey;
  t: "clase" | "examen";
  q: string;
  /** Respuesta correcta (inglés). */
  a: string;
  /** Posición de la correcta (1 = primera). null = la fuente no la indica. */
  p: number | null;
  /** Todas las opciones en orden del juego. */
  o?: string[];
  note?: string;
}

// ---------- Traducciones ----------
export interface Translations {
  classes: Record<string, string[]>;
  classNotes: Record<string, string>;
  /** Texto de opción de SL en inglés → español. */
  sl: Record<string, string>;
  arcanaEffects: Record<string, string>;
  /** [lugar, pista] por índice. */
  fragments: [string, string][];
  /** n.º de petición → [título, solución]. */
  requests: Record<string, [string, string]>;
}

// ---------- Imágenes y personas del calendario ----------
export interface GalleryImage { src: string; label: string }
export interface CharacterImages { card: string; gallery: GalleryImage[] }

export interface Person {
  key: string;
  name: string;
  /** Social Link al que enlaza. */
  sl?: string;
  /** Retrato propio (si no, se usa el del SL). */
  img?: string;
  /** Palabras del calendario que indican que aparece ese día. */
  re: RegExp;
}

// ---------- Hoja de Zirth (Excel) ----------
/** Afinidades en orden: Corte, Golpe, Perforante, Fuego, Hielo, Rayo, Viento, Luz, Oscuridad. */
export type Affinities = string[];

export interface PersonaEntry { id: number; name: string; arcana: string; lvl: number; dlc: boolean; aff: Affinities }
/** n puede venir vacío ("") y value como "???" cuando la hoja no lo sabe. */
export interface Shadow { n: number | ""; name: string; aff: Affinities; where: string[]; drops: { item: string; value: number | string }[]; gems: string[] }
export interface Guardian { name: string; aff: Affinities; where: string; floor: number }
export interface StoryBoss { name: string; aff: Affinities; lvl: number | string; note: string }
export interface MonadEnemy { name: string; aff: Affinities; where: string }
export interface LostPerson { name: string; from: DayKey; until: DayKey; where: string; floor: string; reward: string | number }
export interface Crop { seed: string; shop: string; days: number | string; solo: string; junpei: string; fuuka: string; aigis: string; shinjiro: string }
export interface Fragment { n: number; place: string; section: string; tip: string }
export interface ElizabethRequest { n: number; name: string; deadline: string; solution: string; reward: string }

export interface ExcelData {
  personas: PersonaEntry[];
  fusionCols: string[];
  fusionChart: Record<string, string[]>;
  shadows: Shadow[];
  guardians: Guardian[];
  storyBosses: StoryBoss[];
  monad: MonadEnemy[];
  arcanaEffects: { arcana: string; effect: string }[];
  lost: LostPerson[];
  crops: Crop[];
  fragments: Fragment[];
  requests: ElizabethRequest[];
}

// ---------- Guías extra ----------
/** [resultado, ingrediente A, ingrediente B, nota?] */
/** Fusión especial de Igor: [resultado, "ESPECIAL"]. */
export type FusionRecipe = [result: string, a: string, b: string, note?: string] | [result: string, special: "ESPECIAL"];
export interface DlcFusionStep { when: DayKey; label: string; list: FusionRecipe[] }
export interface SecretBoss {
  who: string; where: string; rules: string[];
  phases: [string, string][]; gear: [string, string][];
  personas: [string, string, string][];
  items: string; plan: string[]; note: string;
}
export interface Guides { dlcFusion: DlcFusionStep[]; secretBoss: SecretBoss; aigis?: { title: string; tips: string[] }[] }

// ---------- Habilidades (generado por tools/import-skills.py) ----------
/** el: elemento del repo (sla, str, pie, fir, ice, ele, win, lig, dar, alm, ail, rec, sup, pas, spe). es/en: efecto. */
export interface SkillInfo { el: string; target: string; cost: string; card: boolean; es: string | null; en: string | null; unique: boolean }
/** nivel 0 = inicial (se respeta el orden), -1 = fusión especial */
export type PersonaSkill = [name: string, level: number];
export interface SkillData {
  skills: Record<string, SkillInfo>;
  personas: Record<string, PersonaSkill[]>;
  /** Persona -> tipo de herencia ("iceA") */
  inherits: Record<string, string>;
  /** tipo -> máscara de 12 caracteres, "1" = puede heredar esa categoría (en el orden de inheritElems) */
  inheritTypes: Record<string, string>;
  inheritElems: string[];
}

// ---------- Ataques de enemigos (generado por tools/import-enemies.py) ----------
/** els: elementos con los que ataca, en códigos del repo (sla, str, pie, fir, ice, ele, win, lig, dar, alm). */
export interface EnemyAttacks { els: string[]; skills: string[] }
