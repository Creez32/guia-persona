// Tests de la cobertura del equipo (lib/team.ts). Correr: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import type { SkillData } from "../src/games/p3r/data/types.ts";
import {
  MAX_SKILLS, MAX_TEAM, addMember, attackReport, blockSummary, defaultSkills, defenseReport, sanitizeTeam, type TeamMember,
} from "../src/games/p3r/lib/team.ts";

const info = (el: string) => ({ el, target: "1 foe", cost: "3 SP", card: false, es: null, en: null, unique: false });
const d: SkillData = {
  skills: { Bufu: info("ice"), Garu: info("win"), Agi: info("fir"), Megido: info("alm"), Tarukaja: info("sup"), "Jack Brothers": info("spe") },
  personas: { Frosty: [["Bufu", 0], ["Tarukaja", 0], ["Garu", 5], ["Agi", 12], ["Jack Brothers", -1]] },
  inherits: {}, inheritTypes: {}, inheritElems: [],
};
// afinidades: [Corte, Golpe, Perforante, Fuego, Hielo, Rayo, Viento, Luz, Oscuridad]
const AFF: Record<string, string[]> = {
  "Jack Frost": ["-", "-", "-", "Weak", "Null", "-", "-", "-", "-"],
  Pixie: ["-", "-", "-", "-", "Weak", "Resist", "-", "-", "-"],
};
const personaAff = (n: string) => AFF[n] ?? Array(9).fill("-");
const N = (...over: [number, string][]) => { const a = Array(9).fill("-"); for (const [i, v] of over) a[i] = v; return a; };

test("defaultSkills: iniciales + nivel ≤ base, sin ataques de fusión", () => {
  assert.deepEqual(defaultSkills(d, "Frosty", 8), ["Bufu", "Tarukaja", "Garu"]);
  assert.deepEqual(defaultSkills(d, "Nadie", 8), []);
});

test("addMember no duplica y respeta el máximo de 12", () => {
  const one = addMember([], { name: "Pixie", skills: [] });
  assert.equal(addMember(one, { name: "Pixie", skills: ["Zio"] }).length, 1);
  const full: TeamMember[] = Array.from({ length: MAX_TEAM }, (_, i) => ({ name: `P${i}`, skills: [] }));
  assert.equal(addMember(full, { name: "Otra", skills: [] }).length, MAX_TEAM);
});

test("sanitizeTeam tolera datos viejos o rotos", () => {
  const valid = (n: string) => n !== "Borrada";
  assert.deepEqual(sanitizeTeam(undefined, valid), []);
  assert.deepEqual(sanitizeTeam("basura", valid), []);
  const t = sanitizeTeam([{ name: "Pixie", skills: Array.from({ length: 10 }, (_, i) => `S${i}`) }, { name: "Borrada", skills: [] }, { skills: [] }, { name: "Pixie", skills: [] }], valid);
  assert.equal(t.length, 1);
  assert.equal(t[0].skills.length, MAX_SKILLS);
});

test("ejemplo del usuario: ataca con Hielo y es débil a Viento → defensa ✓, ataque ✗", () => {
  const team = [{ name: "Jack Frost", skills: ["Bufu"] }];
  const enemyAff = N([6, "Weak"]);
  assert.equal(attackReport(d, team, enemyAff).status, "uncovered");
  assert.equal(defenseReport(team, personaAff, ["ice"]).status, "covered");
  // con Garu, el ataque queda cubierto
  const r = attackReport(d, [{ name: "Jack Frost", skills: ["Bufu", "Garu"] }], enemyAff);
  assert.equal(r.status, "covered");
  assert.deepEqual(r.weak, [{ el: 6, by: ["Jack Frost"] }]);
});

test("avisa de habilidades que el enemigo anula", () => {
  const r = attackReport(d, [{ name: "Jack Frost", skills: ["Bufu"] }], N([4, "Null"], [3, "Weak"]));
  assert.deepEqual(r.risky, [{ el: 4, by: ["Jack Frost"] }]);
});

test("enemigo sin debilidad → noWeak", () => {
  assert.equal(attackReport(d, [{ name: "Pixie", skills: ["Agi"] }], Array(9).fill("Null")).status, "noWeak");
});

test("equipo vacío", () => {
  assert.equal(attackReport(d, [], N([6, "Weak"])).status, "uncovered");
  assert.equal(defenseReport([], personaAff, ["ice"]).status, "exposed");
  assert.equal(defenseReport([], personaAff, null).status, "noData");
});

test("Todopoderoso va aparte", () => {
  const r = attackReport(d, [{ name: "Pixie", skills: ["Megido"] }], N([6, "Weak"]));
  assert.deepEqual(r.almightyBy, ["Pixie"]);
  assert.equal(r.status, "uncovered");
  const def = defenseReport([{ name: "Pixie", skills: [] }], personaAff, ["alm"]);
  assert.equal(def.almighty, true);
  assert.equal(def.rows.length, 0);
  assert.equal(def.status, "almightyOnly");
});

test("defensa: expuesto si nadie aguanta un elemento", () => {
  const team = [{ name: "Jack Frost", skills: [] }, { name: "Pixie", skills: [] }];
  const r = defenseReport(team, personaAff, ["ice", "fir"]);
  assert.equal(r.status, "exposed");
  assert.deepEqual(r.rows.map(x => [x.el, x.safe]), [[3, false], [4, true]]);
});

test("blockSummary separa cubiertos, no cubiertos y sin debilidad", () => {
  const team = [{ name: "Jack Frost", skills: ["Garu"] }];
  const s = blockSummary(d, team, personaAff, [
    { name: "Sin debilidad", aff: Array(9).fill("-"), els: ["fir"] },
    { name: "Cubierto", aff: N([6, "Weak"]), els: ["ice"] },
    { name: "Nadie", aff: N([5, "Weak"]), els: null },
  ]);
  assert.equal(s.withWeak, 2);
  assert.equal(s.covered, 1);
  assert.deepEqual(s.uncovered, ["Nadie"]);
  assert.deepEqual(s.noWeak, ["Sin debilidad"]);
  assert.deepEqual(s.dangerous, [{ el: 3, weakCount: 1 }]);
});

test("las notas '(Aigis EP)' de la hoja no cuentan como debilidad de la historia principal", () => {
  const aff = N([6, "-\nWeak (Aigis EP)"], [3, "Weak"]);
  const r = attackReport(d, [{ name: "Jack Frost", skills: ["Garu"] }], aff);
  assert.deepEqual(r.weak.map(w => w.el), [3]);
  assert.equal(r.status, "uncovered");
  // "*Weak*" (debilidad cambiante) sí cuenta
  assert.deepEqual(attackReport(d, [], N([2, "*Weak*"])).weak.map(w => w.el), [2]);
});

test("enemigo que solo ataca con Todopoderoso → almightyOnly, no 'cubierta'", () => {
  const r = defenseReport([{ name: "Pixie", skills: [] }], personaAff, ["alm"]);
  assert.equal(r.status, "almightyOnly");
  // enemigo que solo usa estados/apoyo: sin ataques elementales → cubierta
  assert.equal(defenseReport([{ name: "Pixie", skills: [] }], personaAff, []).status, "covered");
});
