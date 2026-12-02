// Hook del equipo: lee/escribe Progress.team pasando siempre por las reglas de lib/team.ts
// (sin duplicados, máximo 12 Personas y 8 habilidades, tolerante a datos viejos de localStorage).
import { useMemo } from "react";
import { skillData } from "../data/skills";
import { personaByName } from "../lib/fusion";
import { MAX_SKILLS, MAX_TEAM, addMember, defaultSkills, sanitizeTeam, type TeamMember } from "../lib/team";
import { useProgress } from "./progress";

const valid = (n: string) => personaByName.has(n);

export function useTeam() {
  const { progress, update } = useProgress();
  const team = useMemo(() => sanitizeTeam(progress.team, valid), [progress.team]);
  const save = (fn: (t: TeamMember[]) => TeamMember[]) => update(pr => { pr.team = fn(sanitizeTeam(pr.team, valid)); });
  return {
    team,
    full: team.length >= MAX_TEAM,
    has: (name: string) => team.some(m => m.name === name),
    add: (name: string) => {
      const p = personaByName.get(name);
      if (p) save(t => addMember(t, { name, skills: defaultSkills(skillData, name, p.lvl) }));
    },
    remove: (name: string) => save(t => t.filter(m => m.name !== name)),
    setSkills: (name: string, skills: string[]) =>
      save(t => t.map(m => (m.name === name ? { name, skills: [...new Set(skills)].slice(0, MAX_SKILLS) } : m))),
  };
}
