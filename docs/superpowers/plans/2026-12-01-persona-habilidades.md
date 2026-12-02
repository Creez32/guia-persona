# Habilidades de cada Persona — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mostrar en la ficha de cada Persona sus habilidades (nivel, costo, efecto en español, marca "Única") y qué puede heredar, y en la calculadora de fusión qué habilidades de las dos Personas puede heredar el resultado.

**Architecture:** Un script Python (`tools/import-skills.py`) lee los JSON de aqiu384/megaten-fusion-tool + la hoja `12 - Skills` de la planilla de Zirth y genera `src/games/p3r/data/skills.ts`. Una capa de lógica pura (`lib/skills.ts`, sin imports de valores) responde preguntas de herencia. Dos componentes nuevos la muestran en `PersonaDrawer` y `FusionTab`.

**Tech Stack:** React 19, TypeScript, Motion, Vite; Python 3 + openpyxl (ya instalados). Tests: `python -m unittest` y `node --test` (Node 24 corre `.ts` con type stripping).

**Spec:** `docs/superpowers/specs/2026-12-01-persona-habilidades-design.md`

## Global Constraints

- Los datos van dentro del proyecto; nunca se piden a GitHub en tiempo de ejecución (`dist/index.html` debe seguir andando con doble clic, sin internet).
- Archivos generados empiezan con `// Generado por tools/import-skills.py. No editar a mano.`
- Nunca inventar un efecto: sin traducción → texto en inglés; sin efecto → no se muestra efecto.
- Textos de interfaz en español rioplatense (como el resto: "podés", "tenés"); respetar el selector ES/EN existente (`useProgress().es`).
- Nombre distinto conocido: repo `Seiten Taisei A` ↔ guía `Seiten Taisei`.
- Fuente de datos: `https://raw.githubusercontent.com/aqiu384/megaten-fusion-tool/master/src/app/p3r/data/{demon-data,skill-data,comp-config}.json` (Unlicense). Acreditarla en el README.

## Review Focus

1. Persona sin datos de habilidades (nombre que no matchea) → la ficha no se rompe; muestra "Sin datos de habilidades." (test en Task 2: `skillsOf("Inexistente")` → `[]`).
2. Ataques de fusión (nivel ≥ 100 en el repo, elemento `spe`, p. ej. "Jack Brothers") → se muestran como "Fusión especial", nunca como heredables (test en Task 2).
3. Habilidades `alm` (Todopoderoso) y `pas` (pasivas) no están en las 12 categorías de herencia → siempre heredables (test en Task 2).
4. Fusión con la misma habilidad en las dos Personas → aparece una sola vez en la lista de la calculadora (test en Task 2).
5. Efectos con texto que ninguna regla cubre → quedan en inglés, sin texto parcial mezclado (test en Task 1).

---

### Task 1: Script de importación y datos generados

**Files:**
- Create: `tools/import-skills.py`
- Create: `tools/test_import_skills.py`
- Create (generado): `src/games/p3r/data/skills.ts`
- Modify: `src/games/p3r/data/types.ts` (agregar tipos al final)
- Modify: `README.md` (comando en la tabla + crédito a megaten-fusion-tool en "Créditos")

**Interfaces:**
- Produces, en `data/types.ts`:
  ```ts
  export interface SkillInfo { el: string; target: string; cost: string; card: boolean; es: string | null; en: string | null; unique: boolean }
  /** nivel 0 = inicial (se respeta el orden), -1 = fusión especial */
  export type PersonaSkill = [name: string, level: number];
  export interface SkillData {
    skills: Record<string, SkillInfo>;              // por nombre de habilidad
    personas: Record<string, PersonaSkill[]>;       // por nombre de Persona (nombres de la guía)
    inherits: Record<string, string>;               // Persona -> tipo de herencia ("iceA")
    inheritTypes: Record<string, string>;           // tipo -> máscara "011111111111"
    inheritElems: string[];                         // ["sla","str",…,"sup"] (12)
  }
  ```
- Produces, en `data/skills.ts`: `export const skillData: SkillData`.
- Python, en `tools/import-skills.py`: `translate(en: str) -> str | None`, `level_of(raw: float) -> int` (`<1` → 0, `>=100` → -1, si no `int(raw)`), `unique_skills(personas: dict[str, list]) -> set[str]`.

- [ ] **Step 1: Escribir tests que fallan** en `tools/test_import_skills.py` (unittest; importa el script con `importlib.util.spec_from_file_location` porque el nombre tiene guión):
  ```python
  def test_translate_damage(self):
      self.assertEqual(m.translate("Deals heavy Fire damage to 1 foe"), "Daño fuerte de Fuego a 1 enemigo")
      self.assertEqual(m.translate("Deals weak Light damage to all foes (4-8 hits)"), "Daño leve de Luz a todos los enemigos (4-8 golpes)")
  def test_translate_passive(self):
      self.assertEqual(m.translate("Automatically strengthen Ice skills by 25%. Can stack."), "Potencia automáticamente las habilidades de Hielo un 25%. Se acumula.")
      self.assertEqual(m.translate("Nullify Dark damage"), "Anula el daño de Oscuridad")
  def test_translate_unknown_stays_none(self):
      self.assertIsNone(m.translate("Some brand new effect nobody wrote a rule for"))
  def test_level_of(self):
      self.assertEqual([m.level_of(x) for x in (0.1, 0.3, 10, 5217)], [0, 0, 10, -1])
  def test_unique(self):
      p = {"A": [["Bufu", 0], ["Odd", 5]], "B": [["Bufu", 0]]}
      self.assertEqual(m.unique_skills(p), {"Odd"})
  ```
- [ ] **Step 2:** `python -m unittest tools/test_import_skills.py -v` → FAIL (módulo/funciones no existen).
- [ ] **Step 3: Implementar `tools/import-skills.py`.**
  - `translate`: lista de reglas `(regex, plantilla)` probadas en orden, con diccionarios de elementos (`Fire→Fuego, Ice→Hielo, Electric→Rayo, Wind→Viento, Light→Luz, Dark→Oscuridad, Slash→Corte, Strike→Golpe, Pierce→Perforante, Almighty→Todopoderoso`), intensidades (`weak→leve, medium→medio, heavy→fuerte, severe→grave, colossal→colosal`) y objetivos (`1 foe→1 enemigo, all foes→todos los enemigos, 1 ally→1 aliado, party→el grupo`). Cubrir como mínimo los 25 patrones más frecuentes de la hoja (daño, Boost/Amp, Absorb/Nullify/Reflect/Resist, evasión, instakill, Regenerate/Invigorate, EXP). Devuelve `None` si ninguna regla matchea **el texto entero** (anclar con `^…$`, tolerar punto final opcional).
  - `main()`: descarga los 3 JSON con `urllib.request` (o los lee de `--src DIR`), lee la planilla con openpyxl (`read_only=True`), columnas `Name, Type, Card, …, Effect, …, Cost` por encabezado. Arma `SkillData` solo para las Personas de la guía (nombres sacados de `excel.ts` como hace `import-persona-images.py`), aplicando el alias `Seiten Taisei A → Seiten Taisei`. `card = Card == "✔️"`. Ordena las habilidades de cada Persona por nivel crudo del repo.
  - Imprime: Personas con habilidades `N/194`, habilidades usadas, cuántas con `es` traducido y cuántas sin efecto.
- [ ] **Step 4:** `python -m unittest tools/test_import_skills.py -v` → PASS.
- [ ] **Step 5:** `python tools/import-skills.py` → imprime `194/194 Personas con habilidades`; anotar la cobertura de traducción (objetivo ≥ 70 % de las habilidades usadas; si queda por debajo, agregar reglas para los patrones que más faltan y repetir).
- [ ] **Step 6:** `npx tsc -b` → sin errores.

### Task 2: Lógica de herencia

**Files:**
- Create: `src/games/p3r/lib/skills.ts`
- Create: `tests/skills.test.ts`

**Interfaces:**
- Consumes: tipos `SkillData`, `SkillInfo`, `PersonaSkill` (Task 1). `lib/skills.ts` solo usa `import type`, para que `node --test` lo cargue sin bundler; los componentes le pasan `skillData`.
- Produces:
  ```ts
  export function skillsOf(d: SkillData, persona: string): PersonaSkill[]      // [] si no hay datos
  export function canInheritElem(d: SkillData, persona: string, el: string): boolean   // spe → false; alm/pas → true; resto según máscara
  export function inheritTable(d: SkillData, persona: string): { el: string; ok: boolean }[]  // las 12 inheritElems
  export function inheritableFrom(d: SkillData, a: string, b: string, result: string): { name: string; ok: boolean }[]  // unión sin repetidos, orden: las de A y después las de B
  ```

- [ ] **Step 1: Tests que fallan** en `tests/skills.test.ts` (`node:test` + `node:assert/strict`), con un `SkillData` chico armado en el test:
  - `skillsOf(d, "Inexistente")` → `[]`.
  - Persona con `inherits: "iceA"` (máscara `111011111111`): `canInheritElem(…, "fir")` → `false`, `"ice"` → `true`, `"pas"` → `true`, `"alm"` → `true`, `"spe"` → `false`.
  - `inheritTable` devuelve 12 filas y exactamente una con `ok: false` para `iceA`.
  - `inheritableFrom` con "Bufu" en A y en B → aparece una vez; una habilidad `spe` → `ok: false`; una de Fuego con resultado `iceA` → `ok: false`.
- [ ] **Step 2:** `node --test tests/` → FAIL.
- [ ] **Step 3:** Implementar `lib/skills.ts`. Índice de máscara = `d.inheritElems.indexOf(el)`; si es `-1`, aplicar la regla alm/pas/spe de arriba. Tipo de herencia desconocido → todo heredable salvo `spe`.
- [ ] **Step 4:** `node --test tests/` → PASS. Agregar `"test": "node --test tests/ && python -m unittest discover -s tools -p \"test_*.py\""` a `package.json` y correr `npm test` → PASS.

### Task 3: Habilidades en la ficha de Persona

**Files:**
- Create: `src/games/p3r/components/SkillList.tsx` (exporta `SkillList` e `InheritChips`)
- Modify: `src/games/p3r/components/PersonaDrawer.tsx` (en `PersonaBody`, después de `.dr-keys` y antes de "Social Link de su Arcano")
- Modify: `src/games/p3r/p3r.css` (sección nueva `/* ---------- Habilidades ---------- */`)

**Interfaces:**
- Consumes: `skillData` (Task 1), `skillsOf`, `inheritTable` (Task 2), `ElementIcon`/`ELEMENTS` (`components/ElementIcon.tsx`, keys `slash…dark`).
- Produces: `<SkillList persona={string} />`, `<InheritChips persona={string} />`.

- [ ] **Step 1:** `SkillList`: título `<h3 className="dr-h">Habilidades</h3>`; una fila por habilidad con icono (mapear `sla→slash, str→strike, pie→pierce, fir→fire, ice→ice, ele→elec, win→wind, lig→light, dar→dark`; el resto con un glifo propio: `alm ✦, rec ✚, sup ▲, ail ☠, pas ◆, spe ★`), nombre, nivel (`"Inicial"`, `"Nv 10"`, `"Fusión especial"`), costo, efecto (`es ? info.es ?? info.en : info.en`), chip **Única** si `info.unique`, chip **Carta** si `info.card`. Sin datos → `<p className="muted">Sin datos de habilidades.</p>`. Entrada escalonada con un variant de `staggerChildren` (comentario explicando la técnica, como el resto del proyecto).
- [ ] **Step 2:** `InheritChips`: título "Al fusionarla puede heredar"; 12 chips (`✓` verdes / `✗` rojos tachados), etiquetas en español (`Corte, Golpe, Perforante, Fuego, Hielo, Rayo, Viento, Luz, Oscuridad, Estados, Curación, Apoyo`); una línea `muted`: "Las pasivas y las Todopoderosas siempre se pueden heredar."
- [ ] **Step 3:** Montar ambos en `PersonaBody`. `npx tsc -b` → sin errores.
- [ ] **Step 4: Verificar en el navegador** (`http://localhost:5179/#/p3r/personas`): abrir Jack Frost → Bufu y Pulinpa "Inicial", Mabufu Nv 10, Sonic Punch Nv 11, Freeze Boost Nv 12, Ice Boost Nv 13, Jack Brothers "Fusión especial"; herencia con ✗ solo en Fuego. Abrir Messiah → Megidolaon / God's Hand / Salvation iniciales. Consola sin errores. Probar con EN: los efectos pasan a inglés.

### Task 4: Herencia en la calculadora de fusión

**Files:**
- Modify: `src/games/p3r/views/personas/FusionTab.tsx` (dentro de `.fu-explain`, después del párrafo del cálculo)
- Modify: `src/games/p3r/components/SkillList.tsx` (exportar `InheritFromParents`)
- Modify: `src/games/p3r/p3r.css`

**Interfaces:**
- Consumes: `inheritableFrom` (Task 2), glifos/iconos de Task 3.
- Produces: `<InheritFromParents a={string} b={string} result={string} />`.

- [ ] **Step 1:** `InheritFromParents`: título "Qué le podés pasar a {result}"; chips de habilidades con icono; las `ok: false` tachadas y atenuadas, con `title` explicando el motivo ("{result} no puede heredar Fuego" / "Fusión especial: no se hereda"). Nota `muted`: "Lo que no aparece acá se puede enseñar con cartas de habilidad."
- [ ] **Step 2:** Montarlo solo cuando `res?.result` existe. `npx tsc -b` y `npm test` → OK.
- [ ] **Step 3: Verificar en el navegador:** `#/p3r/personas/fusion?a=Pixie&b=Jack%20Frost` → resultado Neko Shogun; aparecen las habilidades de Pixie y Jack Frost sin repetir; "Jack Brothers" tachada. Consola sin errores.
- [ ] **Step 4:** `npm run build` → OK; abrir `dist/index.html` con `file://` y confirmar que la ficha muestra habilidades (datos embebidos, sin red).
