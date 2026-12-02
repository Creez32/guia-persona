// Tests de la lógica de habilidades. Correr: npm test  (Node 24 ejecuta .ts directamente)
import { test } from "node:test";
import assert from "node:assert/strict";
import type { SkillData } from "../src/games/p3r/data/types.ts";
import { canInheritElem, inheritableFrom, inheritTable, skillsOf } from "../src/games/p3r/lib/skills.ts";

const info = (el: string) => ({ el, target: "1 foe", cost: "3 SP", card: false, es: null, en: null, unique: false });
const d: SkillData = {
  skills: { Bufu: info("ice"), Agi: info("fir"), "Ice Boost": info("pas"), Megido: info("alm"), "Jack Brothers": info("spe"), Zio: info("ele") },
  personas: {
    "Jack Frost": [["Bufu", 0], ["Ice Boost", 13], ["Jack Brothers", -1]],
    Pixie: [["Zio", 0], ["Bufu", 3], ["Agi", 5], ["Megido", 9]],
    Frosty: [["Bufu", 0]],
  },
  inherits: { "Jack Frost": "iceA", Pixie: "elecA", Frosty: "iceA" },
  inheritTypes: { iceA: "111011111111", elecA: "111111011111" },
  inheritElems: ["sla", "str", "pie", "fir", "ice", "ele", "win", "lig", "dar", "ail", "rec", "sup"],
};

test("skillsOf devuelve [] para una Persona sin datos", () => {
  assert.deepEqual(skillsOf(d, "Inexistente"), []);
  assert.equal(skillsOf(d, "Jack Frost").length, 3);
});

test("canInheritElem respeta la máscara y las reglas alm/pas/spe", () => {
  assert.equal(canInheritElem(d, "Jack Frost", "fir"), false);
  assert.equal(canInheritElem(d, "Jack Frost", "ice"), true);
  assert.equal(canInheritElem(d, "Jack Frost", "pas"), true);
  assert.equal(canInheritElem(d, "Jack Frost", "alm"), true);
  assert.equal(canInheritElem(d, "Jack Frost", "spe"), false);
});

test("inheritTable da las 12 categorías y una sola prohibida para iceA", () => {
  const t = inheritTable(d, "Jack Frost");
  assert.equal(t.length, 12);
  assert.deepEqual(t.filter(x => !x.ok).map(x => x.el), ["fir"]);
});

test("inheritableFrom une sin repetir y marca lo que no se puede heredar", () => {
  const r = inheritableFrom(d, "Jack Frost", "Pixie", "Frosty");
  assert.deepEqual(r.map(x => x.name), ["Bufu", "Ice Boost", "Jack Brothers", "Zio", "Agi", "Megido"]);
  const ok = Object.fromEntries(r.map(x => [x.name, x.ok]));
  assert.equal(ok["Jack Brothers"], false);
  assert.equal(ok["Agi"], false);
  assert.equal(ok["Megido"], true);
  assert.equal(ok["Zio"], true);
});
