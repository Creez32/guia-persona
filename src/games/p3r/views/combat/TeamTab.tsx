// =========================================================
// Pestaña "Mi equipo": armás tu stock de Personas (con las habilidades que de verdad tienen)
// y ves la cobertura de ATAQUE y de DEFENSA contra el próximo jefe, el bloque actual o un enemigo.
// Lógica: lib/team.ts · Estado: state/team.ts · Ataques de enemigos: data/enemyAttacks.ts
//
// Animación de las tarjetas del equipo: `layout` + AnimatePresence.
//  - `layout`: cuando quitás una Persona, las demás se deslizan a su nuevo lugar (Motion mide
//    la posición antes y después del cambio y anima la diferencia con transform).
//  - AnimatePresence deja que la tarjeta quitada haga su animación de salida antes de desaparecer.
// =========================================================
import { useMemo, useState, type CSSProperties } from "react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { EASE, slideIn, stagger } from "../../../../shared/motion/presets";
import { Counter } from "../../../../shared/motion/Counter";
import { excel } from "../../data/excel";
import { enemyAttacks } from "../../data/enemyAttacks";
import { skillData } from "../../data/skills";
import { nextMoonFight } from "../../lib/bosses";
import { personaByName } from "../../lib/fusion";
import { canInheritElem, skillsOf } from "../../lib/skills";
import { MAX_SKILLS, MAX_TEAM, attackReport, blockSummary, defenseReport, type TeamMember } from "../../lib/team";
import { arc } from "../../lib/text";
import { useProgress } from "../../state/progress";
import { useTeam } from "../../state/team";
import { ELEMENTS, ElementIcon } from "../../components/ElementIcon";
import { PersonaThumb } from "../../components/PersonaArt";
import { SkillIcon } from "../../components/SkillList";
import { SkillPicker } from "../../components/SkillPicker";
import { AFF_LABEL, affOf } from "../../components/sections";
import type { Enemy } from "../../components/EnemyDrawer";
import { PersonaPicker } from "../personas/FusionTab";

type Target = "jefe" | "bloque" | "enemigo";
const personaAff = (n: string) => personaByName.get(n)?.aff ?? [];
const EL_CODES = ["sla", "str", "pie", "fir", "ice", "ele", "win", "lig", "dar"];
const attacksOf = (name: string) => enemyAttacks[name]?.els ?? null;

/** Todos los enemigos de la hoja como `Enemy` (para el buscador y los bloques). */
const ALL_ENEMIES: Enemy[] = [
  ...excel.shadows.map(s => ({ kind: "sombra" as const, name: s.name, aff: s.aff, blocks: s.where, drops: s.drops, gems: s.gems })),
  ...excel.guardians.map(g => ({ kind: "guardian" as const, name: g.name, aff: g.aff, blocks: [g.where], floor: g.floor })),
  ...excel.monad.map(m => ({ kind: "monad" as const, name: m.name, aff: m.aff, blocks: [m.where] })),
  ...excel.storyBosses.map(b => ({ kind: "jefe" as const, name: b.name, aff: b.aff, blocks: [], lvl: b.lvl })),
];
const KIND_LABEL: Record<Enemy["kind"], string> = { sombra: "Sombra", guardian: "Guardián", monad: "Monad", jefe: "Jefe" };
/** Nombres que aparecen en más de un tipo (p. ej. "Devious Maya" sombra y Monad, con afinidades distintas). */
const SHARED = new Set(ALL_ENEMIES.map(e => e.name).filter((n, i, a) => a.indexOf(n) !== i));
/** Etiqueta única por enemigo: el nombre, y el tipo entre paréntesis si hay homónimos. */
const labelOf = (e: Enemy) => (SHARED.has(e.name) ? `${e.name} (${KIND_LABEL[e.kind]})` : e.name);
/** Sin repetir el mismo enemigo (la hoja repite algunas sombras en un mismo bloque). */
const uniqueEnemies = (list: Enemy[]) => list.filter((e, i) => list.findIndex(x => x.kind === e.kind && x.name === e.name) === i);
const PICKABLE = uniqueEnemies(ALL_ENEMIES).map(e => ({ label: labelOf(e), enemy: e })).sort((a, b) => a.label.localeCompare(b.label));
/** Una debilidad marcada con * en la hoja cambia durante la pelea. */
const changing = (v: string | undefined) => String(v ?? "").split(/\r?\n/)[0].includes("*");

export function TeamTab({ here, isHere, onOpen }: { here?: string; isHere: boolean; onOpen: (list: Enemy[], i: number) => void }) {
  const { progress } = useProgress();
  const { team, full } = useTeam();
  const [target, setTarget] = useState<Target>("jefe");
  const [enemyName, setEnemyName] = useState("");
  const [withBosses, setWithBosses] = useState(false);
  const picked = PICKABLE.find(p => p.label === enemyName)?.enemy;
  const mode: Target = target === "bloque" && !here ? "jefe" : target;
  const fight = nextMoonFight(progress.current);

  return (
    <div className="team">
      <TeamEditor />

      <div className="team-target">
        <span className="dp-k">Analizar contra</span>
        <LayoutGroup id="team-target">
          <div className="months">
            {([["jefe", "Próximo jefe"], ["bloque", here ? `${isHere ? "Bloque actual" : "Bloque"}: ${here}` : "Bloque actual"], ["enemigo", "Elegir enemigo"]] as [Target, string][]).map(([k, label]) => (
              <button key={k} className={mode === k ? "active" : ""} onClick={() => setTarget(k)} disabled={k === "bloque" && !here}>
                {mode === k && <motion.span layoutId="ind" className="seg-ind" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
                <span>{label}</span>
              </button>
            ))}
          </div>
        </LayoutGroup>
      </div>

      {!team.length ? (
        <p className="team-empty">Agregá Personas arriba o desde su ficha (<b>+ A mi equipo</b>) para ver tu cobertura.</p>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div key={mode + (mode === "bloque" ? here : "")} variants={stagger(0.06)} initial="hidden" animate="show" exit={{ opacity: 0, transition: { duration: 0.12 } }}>
            {mode === "jefe" && (fight?.bosses.length
              ? <BossCards bosses={fight.bosses.map(b => ({ kind: "jefe", name: b.name, aff: b.aff, blocks: [], moon: fight.day }) as Enemy)} team={team} onOpen={onOpen} />
              : <p className="muted">No hay datos del próximo combate de luna llena.</p>)}
            {mode === "bloque" && here && <BlockView block={here} team={team} onOpen={onOpen} />}
            {mode === "enemigo" && (
              <>
                <div className="team-enemy-row">
                  <label className="pp team-enemy-pick">
                    <span className="dp-k">Enemigo</span>
                    <input className="search" list="team-enemies" value={enemyName} placeholder="Escribí un nombre…" onChange={e => setEnemyName(e.target.value)} />
                    {/* Los jefes de historia quedan fuera de las sugerencias salvo que el jugador lo pida (spoilers). */}
                    <datalist id="team-enemies">{PICKABLE.filter(p => withBosses || p.enemy.kind !== "jefe").map(p => <option key={p.label} value={p.label} />)}</datalist>
                  </label>
                  <label className="p-toggle"><input type="checkbox" checked={withBosses} onChange={e => setWithBosses(e.target.checked)} /><span>Incluir jefes de historia (spoiler)</span></label>
                </div>
                {picked && <EnemyCard enemy={picked} team={team} reveal onOpen={() => onOpen([picked], 0)} />}
              </>
            )}
          </motion.div>
        </AnimatePresence>
      )}
      {full && <p className="muted team-note">Tu equipo tiene {MAX_TEAM} Personas, el máximo.</p>}
    </div>
  );
}

// ---------------------------------------------------------------- editor del equipo
function TeamEditor() {
  const { es } = useProgress();
  const { team, add, remove, setSkills, full } = useTeam();
  const [pick, setPick] = useState("");
  // Se agrega solo al confirmar (Enter o elegir de la lista), no al tipear: "Mot" es prefijo de "Mothman".
  const commit = (v: string) => { if (personaByName.has(v)) { add(v); setPick(""); } };
  return (
    <section className="team-editor">
      <div className="team-head">
        <h3>Mi equipo <small>{team.length}/{MAX_TEAM}</small></h3>
        {!full && (
          <div onKeyDown={e => { if (e.key === "Enter") commit(pick); }}>
            <PersonaPicker id="team-add" label="Agregar Persona (Enter)" value={pick}
              onChange={(v, picked) => { setPick(v); if (picked) commit(v); }} />
          </div>
        )}
      </div>
      <motion.div className="team-grid" layout>
        <AnimatePresence initial={false}>
          {team.map(m => <MemberCard key={m.name} m={m} es={es} onRemove={() => remove(m.name)} onSkills={s => setSkills(m.name, s)} />)}
        </AnimatePresence>
      </motion.div>
    </section>
  );
}

function MemberCard({ m, es, onRemove, onSkills }: { m: TeamMember; es: boolean; onRemove: () => void; onSkills: (s: string[]) => void }) {
  const p = personaByName.get(m.name)!;
  const own = new Set(skillsOf(skillData, m.name).map(([n]) => n));
  // Aviso suave: habilidades que no aprende sola y que, por su tipo, tampoco podría heredar.
  const odd = m.skills.filter(s => !own.has(s) && !canInheritElem(skillData, m.name, skillData.skills[s]?.el ?? "pas"));
  return (
    <motion.article className="team-card" layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.85, transition: { duration: 0.18 } }} transition={{ duration: 0.3, ease: EASE }}>
      <header>
        <PersonaThumb name={m.name} />
        <div><b>{m.name}</b><small>{arc(p.arc, es)} · Nv {p.lvl}</small></div>
        <button className="team-x" onClick={onRemove} aria-label={`Quitar a ${m.name}`} title="Quitar del equipo">✕</button>
      </header>
      <div className="team-skills">
        {m.skills.map(s => {
          const el = skillData.skills[s]?.el ?? "pas";
          return (
            <span key={s} className="team-skill" style={{ "--el": ELEMENTS.find(e => e.key === elKey(el))?.color ?? "#ffd36b" } as CSSProperties}>
              <SkillIcon el={el} size={14} /> {s}
              <button onClick={() => onSkills(m.skills.filter(x => x !== s))} aria-label={`Quitar ${s}`}>✕</button>
            </span>
          );
        })}
        {!m.skills.length && <small className="muted">Sin habilidades: agregá las que tiene.</small>}
      </div>
      <SkillPicker persona={m.name} current={m.skills} disabled={m.skills.length >= MAX_SKILLS} onAdd={s => onSkills([...m.skills, s])} />
      {odd.length > 0 && <p className="team-warn">¿Seguro? {m.name} no aprende ni puede heredar: {odd.join(", ")}.</p>}
    </motion.article>
  );
}

const elKey = (code: string) => ({ sla: "slash", str: "strike", pie: "pierce", fir: "fire", ice: "ice", ele: "elec", win: "wind", lig: "light", dar: "dark" } as Record<string, string>)[code] ?? "";

// ---------------------------------------------------------------- análisis
function BossCards({ bosses, team, onOpen }: { bosses: Enemy[]; team: TeamMember[]; onOpen: (l: Enemy[], i: number) => void }) {
  const [reveal, setReveal] = useState(false);
  return (
    <>
      {bosses.map((b, i) => <EnemyCard key={b.name} enemy={b} team={team} reveal={reveal} label={`Jefe ${i + 1}`} onOpen={() => onOpen(bosses, i)} />)}
      {!reveal && <button className="nb-reveal" onClick={() => setReveal(true)}>Mostrar nombres (spoiler)</button>}
    </>
  );
}

function EnemyCard({ enemy, team, reveal, label, onOpen }: { enemy: Enemy; team: TeamMember[]; reveal: boolean; label?: string; onOpen: () => void }) {
  const { es } = useProgress();
  const atk = attackReport(skillData, team, enemy.aff);
  const def = defenseReport(team, personaAff, attacksOf(enemy.name));
  const weakEls = ELEMENTS.filter((_, k) => affOf(enemy.aff[k]) === "weak");
  const usedEls = (attacksOf(enemy.name) ?? []).filter(c => EL_CODES.includes(c));
  const elName = (i: number) => (es ? ELEMENTS[i].es : ELEMENTS[i].en);
  const skillFor = (persona: string, el: number) =>
    team.find(m => m.name === persona)?.skills.find(s => skillData.skills[s]?.el === EL_CODES[el]);

  return (
    <motion.section className="team-enemy" variants={slideIn}>
      <button className="te-head" onClick={onOpen} title="Ver ficha del enemigo">
        <b className={reveal ? "" : "spoiler"}>{reveal ? enemy.name : label}</b>
        <span className="te-tags">
          <span className="dp-k">Débil a</span>
          {weakEls.length ? weakEls.map(w => <Chip key={w.key} el={w.key} text={es ? w.es : w.en} />) : <small>nada</small>}
          {enemy.aff.some(changing) && <small className="te-changing" title="Las marcadas con * en la hoja rotan durante el combate">⟳ sus debilidades cambian en la pelea</small>}
          <span className="dp-k">Ataca con</span>
          {attacksOf(enemy.name) === null ? <small>sin datos</small>
            : <>{usedEls.map(c => <Chip key={c} el={elKey(c)} text={elName(EL_CODES.indexOf(c))} />)}
              {attacksOf(enemy.name)!.includes("alm") && <span className="te-alm">✦ Todopoderoso</span>}</>}
        </span>
      </button>

      <div className="te-cols">
        <div className={`te-box ${atk.status}`}>
          <h4>Ataque <Badge kind={atk.status === "covered" ? "ok" : atk.status === "noWeak" ? "info" : "bad"}
            text={atk.status === "covered" ? "✓ Cubierto" : atk.status === "noWeak" ? "Sin debilidad" : "✗ Sin cubrir"} /></h4>
          {atk.status === "noWeak" && <p className="muted">No tiene debilidades fijas: pegale con Todopoderoso o con lo que no resista.</p>}
          {atk.weak.map(w => (
            <p key={w.el} className="te-line">
              <Chip el={ELEMENTS[w.el].key} text={elName(w.el)} />
              {changing(enemy.aff[w.el]) && <small className="te-changing">(cambia)</small>}
              {w.by.length ? w.by.map(n => <span key={n} className="te-who">{n} <small>({skillFor(n, w.el)})</small></span>)
                : <span className="te-none">nadie tiene habilidades de {elName(w.el)}</span>}
            </p>
          ))}
          {atk.risky.map(r => (
            <p key={r.el} className="te-line warn">⚠ {r.by.join(", ")}: {elName(r.el)} — el enemigo lo {AFF_LABEL[affOf(enemy.aff[r.el])!].es.toLowerCase()}.</p>
          ))}
          {atk.almightyBy.length > 0 && <p className="te-line muted">✦ Todopoderoso: {atk.almightyBy.join(", ")} (le pega siempre, sin debilidad).</p>}
        </div>

        <div className={`te-box ${def.status}`}>
          <h4>Defensa <Badge kind={def.status === "covered" ? "ok" : def.status === "exposed" ? "bad" : "info"}
            text={{ covered: "✓ Cubierta", exposed: "⚠ Expuesta", noData: "Sin datos", almightyOnly: "Solo Todopoderoso" }[def.status]} /></h4>
          {def.status === "noData" && <p className="muted">Sin datos de sus ataques.</p>}
          {def.rows.length > 0 && (
            <table className="te-def">
              <thead><tr><th />{team.map(m => <th key={m.name} title={m.name}><PersonaThumb name={m.name} /></th>)}</tr></thead>
              <tbody>
                {def.rows.map(r => (
                  <tr key={r.el} className={r.safe ? "" : "exposed"}>
                    <th><ElementIcon el={ELEMENTS[r.el].key} size={16} /> {elName(r.el)}</th>
                    {r.personas.map(p => <td key={p.name} className={p.aff ?? "none"}>{p.aff ? AFF_LABEL[p.aff].short : "—"}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {def.status === "almightyOnly" && <p className="te-line muted">✦ Solo ataca con Todopoderoso: nadie lo resiste, llevá curación y defensa.</p>}
          {def.almighty && def.status !== "almightyOnly" && <p className="te-line muted">✦ También usa Todopoderoso: nadie lo resiste.</p>}
          {def.status === "exposed" && <p className="te-line warn">⚠ Ninguna Persona aguanta: {def.rows.filter(r => !r.safe).map(r => elName(r.el)).join(", ")}.</p>}
        </div>
      </div>
    </motion.section>
  );
}

function BlockView({ block, team, onOpen }: { block: string; team: TeamMember[]; onOpen: (l: Enemy[], i: number) => void }) {
  const { es } = useProgress();
  const enemies = useMemo(() => uniqueEnemies(ALL_ENEMIES.filter(e => e.kind !== "jefe" && e.blocks.includes(block))), [block]);
  const s = blockSummary(skillData, team, personaAff, enemies.map(e => ({ name: labelOf(e), aff: e.aff, els: attacksOf(e.name) })));
  const open = (label: string) => { const i = enemies.findIndex(e => labelOf(e) === label); if (i >= 0) onOpen(enemies, i); };
  return (
    <motion.section className="team-enemy team-block" variants={slideIn}>
      <h4 className="tb-title">{block}: <b><Counter value={s.covered} /></b> de <b>{s.withWeak}</b> enemigos con debilidad cubiertos</h4>
      <div className="mini-bar"><motion.i initial={false} animate={{ width: `${s.withWeak ? (s.covered / s.withWeak) * 100 : 0}%` }} transition={{ duration: 0.5 }} /></div>
      <div className="te-cols">
        <div className="te-box">
          <h4>Nadie los cubre <small>({s.uncovered.length})</small></h4>
          <div className="tb-list">{s.uncovered.length ? s.uncovered.map(n => <button key={n} className="pchip" onClick={() => open(n)}>{n}</button>) : <span className="muted">¡Cubrís a todos!</span>}</div>
          {s.noWeak.length > 0 && <>
            <h4>Sin debilidad <small>({s.noWeak.length})</small></h4>
            <p className="muted">Usá Todopoderoso o golpes normales.</p>
            <div className="tb-list">{s.noWeak.map(n => <button key={n} className="pchip" onClick={() => open(n)}>{n}</button>)}</div>
          </>}
        </div>
        <div className="te-box">
          <h4>Ataques peligrosos <Badge kind={s.dangerous.length ? "bad" : "ok"} text={s.dangerous.length ? `⚠ ${s.dangerous.length}` : "✓ Ninguno"} /></h4>
          {s.dangerous.length ? s.dangerous.map(d => (
            <p key={d.el} className="te-line"><Chip el={ELEMENTS[d.el].key} text={es ? ELEMENTS[d.el].es : ELEMENTS[d.el].en} />
              ninguna Persona lo aguanta{d.weakCount ? ` · ${d.weakCount} débil${d.weakCount > 1 ? "es" : ""}` : ""}</p>
          )) : <p className="muted">Para cada elemento con el que atacan en este bloque, tenés al menos una Persona que lo aguanta.</p>}
        </div>
      </div>
    </motion.section>
  );
}

function Chip({ el, text }: { el: string; text: string }) {
  const color = ELEMENTS.find(e => e.key === el)?.color;
  return <span className="te-chip" style={{ "--el": color } as CSSProperties}><ElementIcon el={el} size={14} />{text}</span>;
}

function Badge({ kind, text }: { kind: "ok" | "bad" | "info"; text: string }) {
  return <span className={`te-badge ${kind}`}>{text}</span>;
}
