import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";
import type { DayKey } from "../data/types";
import { usePersistentState } from "../../../shared/hooks/usePersistentState";

// ---------- Forma del progreso guardado ----------
// Es la misma que usaba la app vieja (clave "p3r-guia-progreso"), así se puede importar tal cual.
export type StatKey = "academics" | "charm" | "courage";
export interface Progress {
  current: DayKey;
  sl: Record<string, number>;
  stats: Record<StatKey, number>;
  done: Record<string, true>;
  lang?: "es" | "en";
  slSort?: "aparicion" | "arcano";
  req?: Record<string, true>;
  frag?: Record<string, true>;
  /** Personas registradas en tu compendio (por nombre). */
  compendium?: Record<string, true>;
  /** Miembros del equipo que tenés disponibles (para el equipo sugerido). Sin definir = todos. */
  party?: string[];
  /** Mi equipo de Personas (stock del protagonista) con las habilidades que eligió el jugador. Ver lib/team.ts. */
  team?: { name: string; skills: string[] }[];
  /** Desaparecidos de Tartarus ya rescatados (por nombre). */
  lost?: Record<string, true>;
  /** Social Links con los que tenés una relación (romance). */
  romance?: Record<string, true>;
  fusA?: string;
  fusB?: string;
  pArc?: string;
  secretOpen?: boolean;
  aigisOpen?: boolean;
}

export const STORE_KEY = "guia-persona:p3r:progreso";
export const PORTRAITS_KEY = "guia-persona:p3r:retratos";

const defaults = (): Progress => ({
  current: "4/8", sl: {}, stats: { academics: 1, charm: 1, courage: 1 }, done: {},
});
/** Completa un progreso guardado (o importado) con los campos que falten. */
export const normalize = (saved: unknown): Progress => {
  const s = (saved && typeof saved === "object" ? saved : {}) as Partial<Progress>;
  const d = defaults();
  return { ...d, ...s, stats: { ...d.stats, ...s.stats }, sl: { ...s.sl }, done: { ...s.done } };
};

// ---------- Context ----------
// Un Context evita pasar `progress` por props a cada componente ("prop drilling").
interface ProgressApi {
  progress: Progress;
  /** Actualiza con una función que recibe una copia y la modifica. */
  update: (fn: (draft: Progress) => void) => void;
  reset: () => void;
  replace: (p: unknown) => void;
  /** true = respuestas en español. */
  es: boolean;
  slRank: (id: string) => number;
  portraits: Record<string, string>;
  setPortrait: (id: string, dataUrl: string | null) => void;
}
const Ctx = createContext<ProgressApi | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = usePersistentState<Progress>(STORE_KEY, defaults, normalize);
  const [portraits, setPortraits] = usePersistentState<Record<string, string>>(PORTRAITS_KEY, () => ({}));

  // useCallback: la función no cambia de identidad entre renders (útil para memo y efectos).
  const update = useCallback((fn: (d: Progress) => void) => {
    setProgress(prev => {
      const draft = structuredClone(prev); // copia profunda: nunca mutamos el estado original
      fn(draft);
      return draft;
    });
  }, [setProgress]);

  const setPortrait = useCallback((id: string, url: string | null) => {
    setPortraits(prev => {
      const next = { ...prev };
      if (url) next[id] = url; else delete next[id];
      return next;
    });
  }, [setPortraits]);

  // useMemo: el objeto del contexto solo se recrea si cambian sus partes.
  const api = useMemo<ProgressApi>(() => ({
    progress,
    update,
    reset: () => setProgress(defaults()),
    replace: p => setProgress(normalize(p)),
    es: progress.lang !== "en",
    slRank: id => progress.sl[id] ?? 0,
    portraits,
    setPortrait,
  }), [progress, update, setProgress, portraits, setPortrait]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useProgress() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useProgress debe usarse dentro de <ProgressProvider>");
  return v;
}
