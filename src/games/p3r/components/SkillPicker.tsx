// Buscador para agregar una habilidad a una Persona del equipo.
// <datalist>: autocompletado nativo del navegador. Las habilidades propias de la Persona van primero.
import { useState } from "react";
import { skillData } from "../data/skills";
import { skillsOf } from "../lib/skills";
import { pickedFromList } from "../views/personas/FusionTab";

const ALL = Object.keys(skillData.skills).sort((a, b) => a.localeCompare(b));

export function SkillPicker({ persona, current, onAdd, disabled }: { persona: string; current: string[]; onAdd: (skill: string) => void; disabled: boolean }) {
  const [value, setValue] = useState("");
  const own = skillsOf(skillData, persona);
  const ownNames = new Set(own.map(([n]) => n));
  const id = `sk-${persona.replace(/\W+/g, "-")}`;
  // Se agrega solo al confirmar (Enter o elegir de la lista), no al tipear: "Agi" es prefijo de "Agilao".
  const commit = (v: string) => { if (skillData.skills[v] && !current.includes(v)) { onAdd(v); setValue(""); } };
  const repeated = current.includes(value);
  return (
    <>
      <input className="search team-skill-in" list={id} value={value} disabled={disabled}
        placeholder={disabled ? "Ya tiene 8 habilidades" : "+ Agregar habilidad (Enter)…"}
        onChange={e => { setValue(e.target.value); if (pickedFromList(e)) commit(e.target.value); }}
        onKeyDown={e => { if (e.key === "Enter") commit(value); }} />
      {repeated && <small className="team-warn">Ya la tiene.</small>}
      <datalist id={id}>
        {own.filter(([n]) => !current.includes(n)).map(([n, lvl]) => (
          <option key={n} value={n}>{lvl === 0 ? "Inicial" : lvl < 0 ? "Fusión especial" : `Nv ${lvl}`} · propia</option>
        ))}
        {ALL.filter(n => !ownNames.has(n) && !current.includes(n)).map(n => <option key={n} value={n} />)}
      </datalist>
    </>
  );
}
