import { useDeferredValue, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { EASE, slideIn, stagger } from "../../../shared/motion/presets";
import { excel } from "../data/excel";
import type { LostPerson } from "../data/types";
import { FIRST, LAST, MONTHS, daysBetween, shortDate, slug } from "../lib/dates";
import { BLOCKS, blockIndex, lostInfo, routeFloor, towerBlocks, type LostStatus } from "../lib/tartarus";
import { TowerMap } from "../components/TowerMap";
import { ElementFilter, type FilterMode } from "../components/ElementFilter";
import { useProgress } from "../state/progress";
import { ELEMENTS } from "../components/ElementIcon";
import { AffCell, AffHead, Check, DANGER, SearchBox, SubTabs, TabPanel, ViewTitle, affOf, type Aff } from "../components/sections";
import { EnemyDrawer, type Enemy } from "../components/EnemyDrawer";
import { bossMoon } from "../lib/bosses";
import { LootTab, shadowEnemy } from "./combat/LootTab";
import { PartyTab } from "./combat/PartyTab";
import { TeamTab } from "./combat/TeamTab";
import { useTeam } from "../state/team";
import { NextBoss } from "./combat/NextBoss";
import { TartarusBackdrop } from "../components/TartarusBackdrop";

const TABS = ["sombras", "guardianes", "monad", "historia", "desaparecidos", "botin", "equipo", "mi-equipo"] as const;
type Tab = (typeof TABS)[number];
type Mode = "weak" | "danger";
type EnemyTabKey = "sombras" | "guardianes" | "monad" | "historia";
const isEnemyTab = (t: Tab): t is EnemyTabKey => ["sombras", "guardianes", "monad", "historia"].includes(t);

/** Fila genérica de enemigo: así las 4 tablas comparten filtros y orden. */
interface Row {
  id: string;
  name: string;
  nameNode?: ReactNode;
  aff: string[];
  blocks: string[];
  /** Datos completos para la ficha (panel lateral). */
  enemy: Enemy;
  /** Columnas extra: valor para ordenar + lo que se muestra. */
  extra: Record<string, { sort: number | string; node: ReactNode }>;
}
interface Col { key: string; label: string }

export function CombatView() {
  const params = useParams();
  const tab: Tab = (TABS as readonly string[]).includes(params.tab ?? "") ? (params.tab as Tab) : "sombras";
  const { progress } = useProgress();
  const [query, setQuery] = useState("");
  const q = useDeferredValue(query).trim().toLowerCase();
  // Estos filtros viven acá (no en cada tabla): se conservan al cambiar de pestaña.
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [mode, setMode] = useState<Mode>("weak");
  const [block, setBlock] = useState<string>("todos");
  const here = routeFloor(progress.current);
  const { team } = useTeam();
  // Ficha de enemigo: la lista que se puede recorrer con ← → y la posición actual.
  const [drawer, setDrawer] = useState<{ list: Enemy[]; index: number } | null>(null);
  const openDrawer = (list: Enemy[], index: number) => setDrawer({ list, index });
  const pageRef = useRef<HTMLDivElement>(null);

  return (
    <div className="combat-page" ref={pageRef}>
      {/* Fondo: la torre se tiñe con el bloque elegido (o el de la ruta si estás viendo "todos") */}
      <TartarusBackdrop block={block !== "todos" ? block : here?.block.name ?? "Thebel"} containerRef={pageRef} />
      <ViewTitle title="Combate">Debilidades y resistencias de todo lo que hay en Tartarus. Datos: hoja de Zirth.</ViewTitle>

      <NextBoss onOpen={openDrawer} />
      <Location here={here} block={block} setBlock={setBlock} />

      <SubTabs base="combate" current={tab} tabs={[
        ["sombras", "Sombras", excel.shadows.length], ["guardianes", "Guardianes", excel.guardians.length],
        ["monad", "Puertas Monad", excel.monad.length], ["historia", "Jefes de historia", excel.storyBosses.length],
        ["desaparecidos", "Desaparecidos", excel.lost.length], ["botin", "Botín y yenes"], ["equipo", "Equipo sugerido"], ["mi-equipo", "Mi equipo", team.length],
      ]} />

      {isEnemyTab(tab) && <ElementFilter selected={selected} setSelected={setSelected} mode={mode} setMode={setMode} modes={COMBAT_MODES} />}
      {tab !== "historia" && <BlockChips block={block} setBlock={setBlock} here={here?.block.name} only={tab === "monad" ? ["Yabbashah", "Tziah", "Harabah", "Adamah"] : undefined} />}
      {tab !== "equipo" && tab !== "mi-equipo" && <SearchBox value={query} onChange={setQuery} placeholder={tab === "sombras" || tab === "botin" ? "Buscar por nombre, objeto o gema…" : "Buscar por nombre…"} />}

      <TabPanel tabKey={tab}>
        {tab === "desaparecidos" ? <Lost q={q} block={block} />
          : tab === "botin" ? <LootTab q={q} block={block} onOpen={openDrawer} />
          : tab === "equipo" ? <PartyTab block={block} fallbackBlock={here?.block.name} onOpen={openDrawer} />
          : tab === "mi-equipo" ? <TeamTab here={block !== "todos" ? block : here?.block.name} isHere={block === "todos" || block === here?.block.name} onOpen={openDrawer} />
          : <EnemyTab tab={tab} q={q} selected={selected} mode={mode} block={block} setBlock={setBlock} here={here?.block.name} onOpen={openDrawer} />}
      </TabPanel>

      <EnemyDrawer list={drawer?.list ?? null} index={drawer?.index ?? 0} onClose={() => setDrawer(null)}
        onIndex={i => setDrawer(d => (d ? { ...d, index: i } : d))} />
    </div>
  );
}

// =========================================================
// 2. Dónde está la ruta en Tartarus
// =========================================================
function Location({ here, block, setBlock }: { here: ReturnType<typeof routeFloor>; block: string; setBlock: (b: string) => void }) {
  if (!here) return <div className="tt-loc off"><span className="tt-pin">📍</span>Todavía no entraste a Tartarus: el tutorial es el 20/4.</div>;
  const b = here.block;
  const pct = ((here.floor - b.from) / (b.to - b.from)) * 100;
  return (
    <motion.div className="tt-loc" style={{ "--bc": b.color } as CSSProperties} variants={slideIn} initial="hidden" animate="show">
      <span className="tt-pin">📍</span>
      <div className="tt-txt">
        <b>La ruta va por el piso {here.floor}</b> · bloque <b className="tt-block">{b.name}</b>
        <small>Pisos {b.from}–{b.to} · según tu día actual</small>
      </div>
      {/* Mini barra con la posición dentro del bloque */}
      <div className="tt-bar"><motion.i initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8, ease: EASE }} /></div>
      {block !== b.name
        ? <button className="btn" onClick={() => setBlock(b.name)}><span>Ver solo {b.name}</span></button>
        : <button className="btn ghost" onClick={() => setBlock("todos")}><span>Ver todos</span></button>}
    </motion.div>
  );
}

function BlockChips({ block, setBlock, here, only }: { block: string; setBlock: (b: string) => void; here?: string; only?: string[] }) {
  const list = BLOCKS.filter(b => !only || only.includes(b.name));
  return (
    <LayoutGroup id="blocks">
      <div className="months block-chips">
        {[{ name: "todos", color: "#fff", from: 0, to: 0 }, ...list].map(b => (
          <button key={b.name} className={block === b.name ? "active" : ""} onClick={() => setBlock(b.name)} style={{ "--bc": b.color } as CSSProperties}>
            {block === b.name && <motion.span layoutId="ind" className="seg-ind" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
            <span>
              {b.name === "todos" ? "Todos los bloques" : <><i className="bc-dot" />{b.name}{here === b.name && <em className="bc-here" title="La ruta está acá">📍</em>}</>}
            </span>
          </button>
        ))}
      </div>
    </LayoutGroup>
  );
}

// Modos del filtro por elemento en Combate
const COMBAT_MODES: FilterMode<Mode>[] = [
  { key: "weak", label: "Débiles a esto", help: "Mostrando los débiles a cualquiera de los elegidos." },
  { key: "danger", label: "Peligrosos (anulan / absorben / reflejan)", tone: "danger", help: "Mostrando a quién NO atacar con esos elementos." },
];

// =========================================================
// Tablas de enemigos
// =========================================================
const AFF_SORT: Record<Aff | "none", number> = { weak: 0, none: 1, res: 2, null: 3, drain: 4, repel: 5 };

function EnemyTab({ tab, q, selected, mode, block, setBlock, here, onOpen }: {
  tab: EnemyTabKey; q: string; selected: Set<number>; mode: Mode; block: string; setBlock: (b: string) => void; here?: string; onOpen: (list: Enemy[], i: number) => void;
}) {
  const { rows, cols, blockLabel } = useMemo(() => buildRows(tab), [tab]);
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 }>({ key: "", dir: 1 });
  const spoil = tab === "historia";

  // Bloques encendidos en la mini torre por el enemigo que está bajo el mouse
  const [hovered, setHovered] = useState<string[] | null>(null);

  // Primero todos los filtros MENOS el de bloque: así la mini torre muestra cuántos hay en cada bloque.
  const matchesFilters = (r: Row) => {
    if (q && !`${r.name} ${(r.extra.loot?.sort ?? "")}`.toLowerCase().includes(q)) return false;
    if (selected.size) {
      const affs = [...selected].map(i => affOf(r.aff[i]));
      if (mode === "weak" && !affs.includes("weak")) return false;
      if (mode === "danger" && !affs.some(a => a && DANGER.includes(a))) return false;
    }
    return true;
  };
  const preBlock = rows.filter(matchesFilters);
  const filtered = preBlock.filter(r => block === "todos" || !r.blocks.length || r.blocks.includes(block));
  // Conteo por bloque (Reaper no cuenta: aparece en todos)
  const counts: Record<string, number> = {};
  preBlock.forEach(r => towerBlocks(r.name, r.blocks).forEach(b => { counts[b] = (counts[b] ?? 0) + 1; }));
  const showTower = tab !== "historia";

  const sorted = sort.key ? [...filtered].sort((a, b) => {
    const val = (r: Row) => sort.key === "name" ? r.name
      : sort.key.startsWith("el") ? AFF_SORT[affOf(r.aff[Number(sort.key.slice(2))]) ?? "none"]
      : r.extra[sort.key]?.sort ?? "";
    const va = val(a), vb = val(b);
    return (typeof va === "number" && typeof vb === "number" ? va - vb : String(va).localeCompare(String(vb))) * sort.dir;
  }) : filtered;

  // Cada clic en la misma columna recorre: ▲ ascendente → ▼ descendente → orden por defecto.
  const sortBy = (key: string) => setSort(s =>
    s.key !== key ? { key, dir: 1 } : s.dir === 1 ? { key, dir: -1 } : { key: "", dir: 1 });
  const resetSort = () => setSort({ key: "", dir: 1 });
  const sortLabel = sort.key === "name" ? "nombre" : sort.key.startsWith("el") ? ELEMENTS[Number(sort.key.slice(2))]?.es.toLowerCase()
    : cols.find(c => c.key === sort.key)?.label.toLowerCase();
  const arrow = (key: string) => (sort.key === key ? (sort.dir === 1 ? " ▲" : " ▼") : "");
  // Clave de los filtros: cuando cambian, el cuerpo de la tabla hace un fundido rápido.
  const sig = `${q}|${block}|${[...selected].join(",")}|${mode}|${sort.key}${sort.dir}`;

  return (
    <>
      {spoil && <div className="info-banner">⚠ Los nombres de los jefes de historia pueden destripar la trama: están tapados. Tocá un nombre para revelarlo. Las afinidades con <b>*</b> cambian durante el combate.</div>}
      <div className="table-count">
        <span><b>{sorted.length}</b> de {rows.length}{blockLabel && block !== "todos" ? ` · ${block}` : ""}</span>
        <AnimatePresence>
          {sort.key && (
            <motion.span className="sort-info" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }}>
              Ordenado por <b>{sortLabel}</b> {sort.dir === 1 ? "▲" : "▼"}
              <button className="sort-reset" onClick={resetSort} title="Volver al orden original de la hoja">↺ Orden por defecto</button>
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      <div className={showTower ? "enemy-layout" : ""}>
      {showTower && (
        <aside className="tmap-side">
          <span className="dp-k">Pisos de Tartarus</span>
          <TowerMap counts={counts} highlight={hovered} active={block} here={here} onPick={setBlock} />
          <p className="tmap-help">{hovered ? (hovered.length ? `Aparece en ${hovered.join(" y ")}` : "Aparece en todos los bloques") : "Pasá el mouse por un enemigo para ver en qué pisos aparece. Tocá un bloque para filtrar."}</p>
        </aside>
      )}
      <div className="table-wrap">
        <table className="dt aff-table">
          <thead>
            <tr>
              <th className="sortable" onClick={() => sortBy("name")}>{spoil ? "Jefe" : "Nombre"}{arrow("name")}</th>
              <AffHead selected={selected} onSort={i => sortBy(`el${i}`)} sortKey={sort.key} />
              {cols.map(c => <th key={c.key} className="sortable" onClick={() => sortBy(c.key)}>{c.label}{arrow(c.key)}</th>)}
            </tr>
          </thead>
          <motion.tbody key={sig} initial={{ opacity: 0.2 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
            {sorted.map((r, idx) => {
              const danger = selected.size > 0 && [...selected].some(i => { const a = affOf(r.aff[i]); return a && DANGER.includes(a); });
              return (
                // Toda la fila abre la ficha (también con Enter, para el teclado)
                <tr key={r.id} className={`clickable ${danger && mode === "weak" ? "has-danger" : ""}`} tabIndex={0}
                  onMouseEnter={() => setHovered(towerBlocks(r.name, r.blocks))} onMouseLeave={() => setHovered(null)}
                  onFocus={() => setHovered(towerBlocks(r.name, r.blocks))} onBlur={() => setHovered(null)}
                  onClick={() => onOpen(sorted.map(x => x.enemy), idx)} onKeyDown={ev => { if (ev.key === "Enter") onOpen(sorted.map(x => x.enemy), idx); }}>
                  <td className="nm">{r.nameNode ?? r.name}</td>
                  {r.aff.map((a, i) => {
                    const af = affOf(a);
                    return <AffCell key={i} v={a} selected={selected.has(i)} danger={selected.has(i) && !!af && DANGER.includes(af)} />;
                  })}
                  {cols.map(c => <td key={c.key} className={c.key === "loot" ? "small" : ""}>{r.extra[c.key]?.node}</td>)}
                </tr>
              );
            })}
          </motion.tbody>
        </table>
        {!sorted.length && <p className="muted" style={{ padding: 12 }}>Ningún enemigo coincide con los filtros.</p>}
      </div>
      </div>
    </>
  );
}

/** Convierte cada hoja de la planilla en filas genéricas. */
function buildRows(tab: EnemyTabKey): { rows: Row[]; cols: Col[]; blockLabel: boolean } {
  const blockNode = (b: string) => { const bl = BLOCKS[blockIndex(b)]; return <span className="bl-tag" style={{ "--bc": bl?.color } as CSSProperties}>{b}</span>; };
  if (tab === "sombras") return {
    blockLabel: true,
    cols: [{ key: "block", label: "Bloque" }, { key: "loot", label: "Botín" }, { key: "value", label: "Valor" }],
    rows: excel.shadows.map((s, i) => {
      const best = Math.max(0, ...s.drops.map(d => (typeof d.value === "number" ? d.value : 0)));
      const lootText = [...s.drops.map(d => d.item), ...s.gems].join(" ");
      return {
        id: `s${i}`, name: s.name, aff: s.aff, blocks: s.where, enemy: shadowEnemy(i),
        extra: {
          // Bloques en una sola línea; si aparece en los 6 (Reaper), una única etiqueta "Todos"
          block: { sort: Math.min(...s.where.map(blockIndex)), node: s.where.length >= BLOCKS.length
            ? <span className="bl-tag all">Todos</span>
            : <span className="bl-line">{s.where.map(w => <span key={w}>{blockNode(w)}</span>)}</span> },
          // Botín SIEMPRE en 2 líneas: objetos / gemas (con "…" si no entra; el texto completo va en el tooltip)
          loot: { sort: lootText, node: (
            <div className="loot-cell" title={`${s.drops.map(d => d.item).join(" · ")}${s.gems.length ? `
Gemas: ${s.gems.join(", ")}` : ""}`}>
              <span className="lc-items">{s.drops.map(d => d.item).join(" · ") || "—"}</span>
              <span className="lc-gems">{s.gems.length ? <>◆ {s.gems.join(", ")}</> : <>&nbsp;</>}</span>
            </div>) },
          value: { sort: best, node: best ? <b className="yen">{best.toLocaleString("es")} ¥</b> : <span className="muted">?</span> },
        },
      };
    }),
  };
  if (tab === "guardianes") return {
    blockLabel: true,
    cols: [{ key: "block", label: "Bloque" }, { key: "floor", label: "Piso" }],
    rows: excel.guardians.map((g, i) => ({
      id: `g${i}`, name: g.name, aff: g.aff, blocks: [g.where], enemy: { kind: "guardian", name: g.name, aff: g.aff, blocks: [g.where], floor: g.floor },
      extra: { block: { sort: blockIndex(g.where), node: blockNode(g.where) }, floor: { sort: g.floor, node: <b>{g.floor}</b> } },
    })),
  };
  if (tab === "monad") return {
    blockLabel: true,
    cols: [{ key: "block", label: "Bloque" }],
    rows: excel.monad.map((m, i) => ({ id: `m${i}`, name: m.name, aff: m.aff, blocks: [m.where], enemy: { kind: "monad", name: m.name, aff: m.aff, blocks: [m.where] }, extra: { block: { sort: blockIndex(m.where), node: blockNode(m.where) } } })),
  };
  return {
    blockLabel: false,
    cols: [{ key: "lvl", label: "Nivel" }],
    rows: excel.storyBosses.map((s, i) => ({
      id: `h${i}`, name: s.name, nameNode: <Spoiler text={s.name} />, aff: s.aff, blocks: [],
      enemy: { kind: "jefe", name: s.name, aff: s.aff, blocks: [], lvl: s.lvl, moon: bossMoon(i) },
      extra: { lvl: { sort: typeof s.lvl === "number" ? s.lvl : 999, node: s.lvl || "—" } },
    })),
  };
}

/** Texto borroso que se revela al tocarlo (cada uno recuerda su propio estado). */
function Spoiler({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  // stopPropagation: el primer toque solo revela el nombre, sin abrir la ficha de la fila
  return <span className={`spoiler ${open ? "open" : ""}`} onClick={e => { if (!open) { e.stopPropagation(); setOpen(true); } }}>{text}</span>;
}

// =========================================================
// 3. Desaparecidos: cuenta regresiva + línea de tiempo
// =========================================================
const STATUS_ORDER: Record<LostStatus, number> = { urgent: 0, active: 1, future: 2, expired: 3, rescued: 4 };

function Lost({ q, block }: { q: string; block: string }) {
  const { progress, update } = useProgress();
  const [view, setView] = useState<"pendientes" | "todos">("pendientes");
  const cur = progress.current;

  const items = excel.lost.map(p => ({ p, info: lostInfo(p, cur, !!progress.lost?.[p.name]) }))
    .filter(({ p }) => (!q || p.name.toLowerCase().includes(q)) && (block === "todos" || p.where === block));
  const shown = items.filter(({ info }) => view === "todos" || info.status === "urgent" || info.status === "active" || info.status === "future")
    .sort((a, b) => STATUS_ORDER[a.info.status] - STATUS_ORDER[b.info.status] || daysBetween(b.p.until, a.p.until));

  const count = (s: LostStatus) => items.filter(i => i.info.status === s).length;

  // Escala de la línea de tiempo: desde la primera aparición hasta el último vencimiento (con margen)
  const start = excel.lost.reduce((m, p) => (daysBetween(FIRST, p.from) < daysBetween(FIRST, m) ? p.from : m), LAST);
  const end = excel.lost.reduce((m, p) => (daysBetween(FIRST, p.until) > daysBetween(FIRST, m) ? p.until : m), FIRST);
  const span = daysBetween(start, end) + 6;
  const pos = (k: string) => Math.max(0, Math.min(100, ((daysBetween(start, k) + 3) / span) * 100));
  const nowPos = pos(cur);
  const nowVisible = daysBetween(start, cur) >= -3 && daysBetween(cur, end) >= -3;
  const ticks = MONTHS.filter(([m]) => { const k = `${m}/1`; return daysBetween(start, k) >= -3 && daysBetween(k, end) >= -3; });

  return (
    <>
      <motion.div className="lost-summary" variants={stagger(0.06)} initial="hidden" animate="show">
        <motion.div className={`ls-tile urgent ${count("urgent") ? "" : "zero"}`} variants={slideIn}><b>{count("urgent")}</b><span>urgentes (≤ 5 días)</span></motion.div>
        <motion.div className="ls-tile active" variants={slideIn}><b>{count("active")}</b><span>en curso</span></motion.div>
        <motion.div className="ls-tile future" variants={slideIn}><b>{count("future")}</b><span>por aparecer</span></motion.div>
        <motion.div className="ls-tile rescued" variants={slideIn}><b>{count("rescued")}</b><span>rescatados de {items.length}</span></motion.div>
        {count("expired") > 0 && <motion.div className="ls-tile expired" variants={slideIn}><b>{count("expired")}</b><span>vencidos sin marcar</span></motion.div>}
      </motion.div>

      <div className="lost-head">
        <LayoutGroup id="lost-view">
          <div className="months">
            {([["pendientes", "Pendientes"], ["todos", "Todos"]] as const).map(([k, l]) => (
              <button key={k} className={view === k ? "active" : ""} onClick={() => setView(k)}>
                {view === k && <motion.span layoutId="ind" className="seg-ind" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
                <span>{l}</span>
              </button>
            ))}
          </div>
        </LayoutGroup>
        <span className="muted">Marcá la casilla cuando rescates a alguien. La línea dorada es tu día actual.</span>
      </div>

      <div className="lost-timeline">
        {/* Escala de meses y marcador de "hoy" sobre la columna de barras */}
        <div className="lt-scale">
          <span />
          <div className="lt-axis">
            {ticks.map(([m, n]) => <i key={m} style={{ left: `${pos(`${m}/1`)}%` }}>{n.slice(0, 3)}</i>)}
            {nowVisible && <motion.b className="lt-now-label" initial={{ opacity: 0 }} animate={{ opacity: 1, left: `${nowPos}%` }}>HOY</motion.b>}
          </div>
        </div>
        <div className="lt-rows">
          {nowVisible && <motion.div className="lt-now" initial={{ opacity: 0 }} animate={{ opacity: 1, left: `calc(var(--lt-info) + (100% - var(--lt-info)) * ${nowPos / 100})` }} transition={{ duration: 0.5, ease: EASE }} />}
          <AnimatePresence mode="popLayout" initial={false}>
            {shown.map(({ p, info }) => (
              <LostRow key={p.name} p={p} status={info.status} daysLeft={info.daysLeft} daysUntil={info.daysUntil} routeDay={info.routeDay}
                left={pos(p.from)} width={Math.max(1.5, pos(p.until) - pos(p.from))}
                onToggle={v => update(pr => { pr.lost ??= {}; if (v) pr.lost[p.name] = true; else delete pr.lost[p.name]; })} />
            ))}
          </AnimatePresence>
          {!shown.length && <p className="muted" style={{ padding: 12 }}>{view === "pendientes" ? "No hay nadie para rescatar por ahora. 🎉" : "Nada coincide."}</p>}
        </div>
      </div>
    </>
  );
}

function LostRow({ p, status, daysLeft, daysUntil, routeDay, left, width, onToggle }: {
  p: LostPerson; status: LostStatus; daysLeft: number; daysUntil: number; routeDay: string | null; left: number; width: number; onToggle: (v: boolean) => void;
}) {
  const bl = BLOCKS[blockIndex(p.where)];
  const label = status === "rescued" ? "✓ Rescatado"
    : status === "urgent" ? (daysLeft === 0 ? "¡Último día!" : `¡Quedan ${daysLeft} día${daysLeft > 1 ? "s" : ""}!`)
    : status === "active" ? `Quedan ${daysLeft} días`
    : status === "future" ? `Aparece en ${daysUntil} día${daysUntil > 1 ? "s" : ""}`
    : "Vencido";
  return (
    <motion.div layout className={`lt-row ${status}`} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 30, transition: { duration: 0.2 } }} transition={{ duration: 0.3, ease: EASE }}>
      <div className="lt-info">
        <Check checked={status === "rescued"} onChange={onToggle} />
        <div className="lt-who">
          <b>{p.name}</b>
          <small><span className="bl-tag" style={{ "--bc": bl?.color } as CSSProperties}>{p.where}</span> piso {String(p.floor).replace("F", "")} · 🎁 {typeof p.reward === "number" ? `${p.reward}.000 ¥` : p.reward}</small>
        </div>
        <span className={`lt-status ${status}`}>{label}</span>
      </div>
      <div className="lt-track">
        <div className="lt-bar" style={{ left: `${left}%`, width: `${width}%`, "--bc": bl?.color } as CSSProperties}
          title={`${shortDate(p.from)} → ${shortDate(p.until)}`}>
          <span>{shortDate(p.from)} → {shortDate(p.until)}</span>
        </div>
        {routeDay && <Link to={`/p3r/dia/${slug(routeDay)}`} className="lt-route" style={{ left: `${left}%` }} title="Día en que la ruta hace el rescate">ruta: {shortDate(routeDay)} ▶</Link>}
      </div>
    </motion.div>
  );
}
