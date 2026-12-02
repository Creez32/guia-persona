# Mi equipo de Personas — diseño

Fecha: 2026-12-02 · Estado: borrador (pendiente de aprobación, con las habilidades elegidas por el usuario)

## Intención

El jugador quiere **armar su equipo de Personas (el stock del protagonista) para pelear** y saber, contra el **próximo jefe de luna llena** o contra el **bloque del Tártaro donde está**, qué tan cubierto está:

- **Ataque:** ¿alguna de mis Personas pega al elemento al que el enemigo es débil? ¿Alguna usaría un elemento que el enemigo anula / absorbe / refleja?
- **Defensa:** ¿con qué elementos me ataca el enemigo, y cuáles de mis Personas son débiles, resisten o anulan cada uno?

Se usa durante la partida, justo antes de una pelea o al entrar a un bloque.

## Objetivos

1. **Un solo equipo** (el stock actual), guardado en el progreso del navegador. Máximo **12** Personas, cada una con **sus habilidades elegidas** (hasta 8).
2. Agregar / quitar Personas: desde la ficha de Persona (botón "+ A mi equipo" / "✓ En mi equipo") y desde la pestaña nueva (buscador + quitar).
3. Pestaña nueva **Combate → Mi equipo** con selector de objetivo:
   - **Próximo jefe** (por defecto): los jefes de la próxima luna llena según el día actual (`nextMoonFight`).
   - **Bloque actual del Tártaro**: el bloque donde está la ruta según el día (el mismo `here` que ya usa Combate), con todas sus sombras + guardianes.
   - **Cualquier enemigo**: buscador sobre sombras, guardianes, jefes de historia y puertas Monad.
4. **Análisis de ataque** para un enemigo: por cada elemento al que es débil, qué Personas del equipo tienen una habilidad de ese elemento; y avisos de habilidades del equipo de elementos que el enemigo anula / absorbe / refleja.
5. **Análisis de defensa** para un enemigo: los elementos con los que ataca (sacados de sus habilidades) y, por cada uno, la afinidad de cada Persona del equipo (débil / normal / resiste / anula / absorbe / refleja).
6. **Resumen de bloque**: cuántos enemigos del bloque tienen una debilidad que el equipo cubre ("cubrís 14 de 18"), qué elementos de ataque del bloque son peligrosos para el equipo, y la lista de enemigos que nadie cubre.

## No objetivos

- Varios equipos guardados (decidido: uno solo).
- Simular daño, niveles, estadísticas o el resultado de la pelea.
- Recomendar automáticamente qué Personas fusionar para tapar huecos (podría venir después).
- Incluir a los compañeros (Yukari, Junpei…): eso ya lo hace "Equipo sugerido".

## Anti-objetivos

- Romper el uso offline / doble clic: los ataques de los enemigos van **dentro** del proyecto (script de importación), nunca se piden en tiempo de ejecución.
- Afirmar cobertura falsa: si no hay datos de ataques de un enemigo, se dice "Sin datos de sus ataques", no se asume que no ataca.

## Datos

- **Afinidades de enemigos:** ya están en `data/excel.ts` (`shadows`, `guardians`, `storyBosses`, `monad`; arreglo de 9: Corte, Golpe, Perforante, Fuego, Hielo, Rayo, Viento, Luz, Oscuridad).
- **Ataques de enemigos (nuevo):** `aqiu384/megaten-fusion-tool` `src/app/p3r/data/enemy-data.json` (Unlicense): por enemigo, `skills: string[]`. El elemento de cada habilidad sale de `skill-data.json` (`a[1]`). Se genera `data/enemyAttacks.ts`.
  - Nombres: coinciden 153/156 sombras, 57/65 guardianes, 53/53 Monad; los jefes de historia y algunos guardianes necesitan una **tabla de equivalencias** en el script (typos de la planilla como "Slaugther Twins", "Juton", sufijos " A/B" del repo, "Empress (changes weaknesses in combat)" → entrada del repo).
- **Personas:** afinidades en `excel.personas`; habilidades y nivel en `data/skills.ts` (feature de habilidades).

## Enfoques considerados

| Enfoque | Veredicto |
|---|---|
| **A. Pestaña "Mi equipo" con ataque + defensa, importando los ataques de enemigos** | **Elegido por el usuario.** Responde las dos preguntas. |
| B. Solo ataque + debilidades generales del equipo | Descartado: pierde la defensa (con qué te pegan), que el usuario pidió. |
| C. Mezclar Personas en "Equipo sugerido" (compañeros) | Descartado: mezcla elementos fijos de compañeros con un stock que cambia; vista confusa. |

## Decisiones

- **Límite 12** Personas (el stock máximo del protagonista). Al llegar al límite, el botón de agregar se deshabilita con explicación.
- **Habilidades elegidas por el jugador (decidido por el usuario):** cada Persona del equipo tiene **su propia lista de hasta 8 habilidades** (el máximo del juego), que el jugador edita: las que aprendió, heredó o le enseñó con cartas. La cobertura se calcula **solo con esas habilidades**, nunca con las que "podría" tener.
  - Al agregar una Persona, la lista arranca precargada con las que aprende hasta su **nivel base** (iniciales + nivel ≤ base, sin ataques de fusión, máximo 8), y el jugador la ajusta.
  - El selector ofrece todas las habilidades de `data/skills.ts` (las que aprende alguna Persona), con buscador; las naturales de esa Persona aparecen primero con su nivel.
  - Sin restricciones de herencia al elegir (si la tiene en el juego, la tiene); solo se muestra un aviso suave si la habilidad es de un tipo que esa Persona no puede heredar y no la aprende sola.
- **Ataque y defensa se juzgan por separado** (ejemplo del usuario): jefe que ataca con Hielo y es débil a Viento + Persona que resiste Hielo pero sin habilidades de Viento → **defensa cubierta, ataque no cubierto**.
- **Elementos de ataque de una habilidad:** los 9 elementos (sla…dar → índices 0–8). Las Todopoderosas (`alm`) se muestran aparte: pegan a todos, nadie las resiste. Las de estados / curación / apoyo / pasivas no cuentan como ataque.
- **Ataques del enemigo:** elementos de sus habilidades de ataque (mismos 9; "Strike Attack"/"Slash Attack"… cuentan por su elemento físico). Todopoderoso se informa como "te puede pegar con Todopoderoso (nadie lo resiste)".
- **Dónde vive:** `views/combat/TeamTab.tsx` (pestaña nueva en `CombatView`), lógica pura en `lib/team.ts` (testeada con `node --test`, mismo patrón que `lib/skills.ts`), estado en `Progress.team?: { name: string; skills: string[] }[]`.
- Estilo y animación coherentes con Combate (variants `slideIn`/`stagger`, chips con `--el`, `ElementIcon`).

- **Bloque actual = sombras + guardianes + puertas Monad del bloque** (decisión de Claude, igual que "Equipo sugerido", para que las dos pestañas cuenten lo mismo).
- **"Cubrís X de Y" (decisión de Claude):** Y = enemigos del bloque **con al menos una debilidad**. Los que no tienen ninguna van en un grupo aparte "Sin debilidad: usá Todopoderoso o golpes normales", no en "nadie los cubre". Las debilidades marcadas como cambiantes en la planilla (`*`) cuentan como debilidad, con aviso.
- **Elemento "peligroso" para el equipo (decisión de Claude):** un elemento con el que ataca el enemigo/bloque es peligroso si **ninguna** Persona del equipo lo resiste, anula, absorbe o refleja (el protagonista puede cambiar de Persona, así que lo que importa es tener al menos una que aguante). Además se muestra cuántas son débiles a ese elemento.
- **Sin datos:** enemigos sin datos de ataques → "Sin datos de sus ataques" y no entran en el cálculo de peligros; Personas sin datos de habilidades → no aportan ataque y se avisa en su chip.
- **Nombres de jefes:** se respeta el patrón de spoilers que ya usan NextBoss / EnemyDrawer.
- **Ruta de la pestaña:** `combate/mi-equipo` (`equipo` ya lo usa "Equipo sugerido").

## Queda a criterio de quien lo construya

- Diseño visual exacto de las tarjetas de ataque / defensa y del resumen de bloque.
- Formato de `enemyAttacks.ts`.
- Cómo se ve el selector de objetivo (botones segmentados como el resto de la guía).
