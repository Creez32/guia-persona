# Habilidades de cada Persona — diseño

Fecha: 2026-12-01 · Estado: aprobado

## Intención

Al abrir la ficha de una Persona (el panel lateral `PersonaDrawer`), el jugador quiere ver **qué habilidades tiene y en qué nivel las aprende**, y al fusionar quiere saber **qué habilidades conviene pasar** a la Persona nueva. Además quiere saber cuáles son **únicas** de esa Persona, "como para saber".

## Objetivos

1. Ficha de Persona → sección **Habilidades**: lista ordenada por nivel (las iniciales primero), con icono de elemento, nombre, nivel ("Inicial" / "Nv 10"), costo y efecto en español.
2. Ficha de Persona → sección **Al fusionarla puede heredar**: qué tipos de habilidad puede recibir (✓) y cuáles no (✗), según su tipo de herencia.
3. Marca **Única** en las habilidades que, entre las 194 Personas del compendio, aprende de forma natural una sola.
4. Calculadora de fusión → debajo del resultado, las habilidades de las dos Personas de origen, separadas entre las que el resultado **puede** heredar y las que **no** (tachadas).

## No objetivos

- No decir cuál habilidad es "la mejor" (sin recomendaciones subjetivas).
- No reemplazar la calculadora de fusión actual ni sus resultados con los del repo externo.
- No simular cuántas habilidades se heredan ni con qué probabilidad.

## Anti-objetivos

- Romper que `dist/index.html` funcione con doble clic y sin internet → los datos van **dentro** del proyecto, nunca se piden a GitHub en tiempo de ejecución.
- Inventar datos: si a una habilidad le falta el efecto, se muestra sin efecto o en inglés, nunca un texto supuesto.

## Fuentes de datos

- **aqiu384/megaten-fusion-tool** (Unlicense, dominio público), `src/app/p3r/data/`:
  - `demon-data.json`: por Persona, `skills` (nombre → nivel; `0.1, 0.2…` = inicial, en orden; valores ≥ 100 = ataques de fusión u otros casos especiales), `inherits` (tipo de herencia), `stats`.
  - `skill-data.json`: por habilidad, `a = [nombre, elemento, objetivo]`.
  - `comp-config.json`: `inheritElems` (12 categorías: sla, str, pie, fir, ice, ele, win, lig, dar, ail, rec, sup) e `inheritTypes` (tipo → máscara de 12 bits, 1 = puede heredar).
- **Planilla de Zirth** (`../Persona 3 Reload - By Zirth.xlsx`, hoja `12 - Skills`): efecto en inglés, costo ("3 SP"), si existe como carta.
- Diferencia de nombres conocida: el repo usa `Seiten Taisei A` y nuestra planilla `Seiten Taisei`.

## Enfoques considerados

| Enfoque | Qué implica | Veredicto |
|---|---|---|
| **A. Script de importación → datos TS generados** | Como `import-persona-images.py`: lee los JSON del repo + la planilla y genera `src/games/p3r/data/skills.ts`. | **Elegido.** Mantiene el modo offline/doble clic y es reproducible. |
| B. Pedir los JSON a GitHub al abrir la guía | Datos siempre al día. | Descartado: rompe el uso offline y `file://`. |
| C. Cargar habilidades a mano | Control total. | Descartado: 194 Personas × ~8 habilidades, propenso a errores. |

## Decisiones

- **Script** `tools/import-skills.py` (Python + openpyxl, ya disponibles). Descarga los JSON del repo con `urllib` a una carpeta temporal o los lee de una ruta dada por argumento; genera `src/games/p3r/data/skills.ts` con `// Generado… No editar a mano.`
- **Traducción de efectos (decisión de Claude):** reglas por patrones para las frases repetidas ("Deals heavy Fire damage to 1 foe" → "Daño fuerte de Fuego a 1 enemigo"); lo que no matchee queda en inglés. Con el selector ES/EN existente se muestra el original en EN.
- **Única:** se calcula en el script: aprendida de forma natural (en `skills` del repo) por exactamente 1 Persona del compendio.
- **Herencia:** los ataques de fusión y las habilidades sin categoría heredable no se listan como heredables.
- Componentes nuevos chicos en `components/` (p. ej. `SkillList`, `InheritChips`), con estilos en `p3r.css`, siguiendo el estilo de la ficha (pills con `--el`, `ElementIcon`).
- Animación: entrada escalonada de la lista (`staggerChildren`), coherente con la grilla de afinidades.

## Queda a criterio de quien lo construya

- Formato exacto de `skills.ts` (tablas normalizadas Persona → [skillId, nivel] + diccionario de habilidades).
- Iconos para categorías sin elemento (ailment, recuperación, apoyo, pasivas).
- Cobertura de las reglas de traducción (apuntar a la mayoría de los efectos; reportar cuántos quedan en inglés).
