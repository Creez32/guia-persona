# Guía Persona

Guía interactiva en español para **Persona 3 Reload**, hecha con React + Vite + TypeScript y animada con [Motion](https://motion.dev).
Está pensada para varios juegos: Persona 4 Golden y Persona 5 Royal se suman más adelante.

## Qué trae

- **Calendario día a día**: qué hacer cada día, con fase lunar y pistas.
- **Social Links**: requisitos, respuestas recomendadas y progreso guardado.
- **Clases y exámenes**: todas las respuestas.
- **Personas**: compendio con afinidades, imagen, habilidades (con las únicas marcadas) y qué puede heredar cada una de las 194 Personas.
- **Mi equipo** (Combate): armá tu stock de hasta 12 Personas con sus habilidades reales y mirá tu cobertura de ataque y de defensa contra el próximo jefe, el bloque del Tártaro donde estás o cualquier enemigo.
- **Combate, Elizabeth (peticiones) y extras.**
- **Progreso**: se guarda en el navegador (`localStorage`), sin cuentas ni servidor.

**Abrir online:** https://creez32.github.io/guia-persona/

## Empezar

Necesitás [Node.js](https://nodejs.org) 20 o más nuevo.

```bash
npm install
npm run dev
```

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo con recarga en vivo → http://localhost:5173 |
| `npm run build` | Genera `dist/index.html`, que se abre con **doble clic**, sin servidor |
| `npm run preview` | Sirve la versión compilada |
| `npm run typecheck` | Solo revisa los tipos |
| `python tools/import-persona-images.py` | Convierte las imágenes de `../IMG personas!` a WebP (grande + miniatura) y regenera `data/personaImages.ts`. Necesita Pillow |
| `python tools/import-skills.py` | Descarga las habilidades de cada Persona (megaten-fusion-tool) y los efectos de la planilla, y regenera `data/skills.ts`. Necesita openpyxl |
| `python tools/import-enemies.py` | Descarga con qué elementos ataca cada enemigo (megaten-fusion-tool) y regenera `data/enemyAttacks.ts` |
| `npm test` | Tests de la lógica de habilidades y de los scripts |
| `npm run convert` | Regenera `src/games/p3r/data/*.ts` a partir de la app vieja (`../app/`, que no está en este repo) |

> El build usa `vite-plugin-singlefile` y `HashRouter`: todo el JS y el CSS quedan dentro de `index.html`, así que funciona abierto desde `file://`.

## Estructura

```
src/
  main.tsx, App.tsx          entrada + router (HashRouter: funciona con file://)
  home/                      portada para elegir juego
  shared/
    motion/presets.ts        ★ variants reutilizables (slideIn, stagger, swapDir…)
    motion/useMouseParallax  ★ parallax con el mouse (MotionValues + resortes)
    motion/Tilt.tsx          ★ inclinación 3D
    hooks/usePersistentState useState + localStorage
  games/
    registry.ts              lista de juegos (P4/P5 se suman acá)
    p3r/
      data/types.ts          ★ el contrato de todos los datos
      data/*.ts              datos generados (no editar a mano)
      lib/                   lógica pura: fechas, luna, texto, pistas
      state/progress.tsx     Context con el progreso del jugador
      components/            piezas chicas (TarotCard, SlChip, Stepper…)
      views/                 una pantalla por archivo
      P3RLayout.tsx          ★ header + cortina de transición entre secciones
public/games/p3r/img/        imágenes de la guía
tools/convert-legacy.mjs     conversor de datos desde la app vieja
tools/import-persona-images.py  importa las imágenes de Personas
```

## Para aprender animaciones, en este orden

Este proyecto también sirve para aprender animaciones en frontend. Los archivos marcados con ★ tienen comentarios que explican cada técnica.

1. **`shared/motion/presets.ts`**: qué es un *variant* y cómo `staggerChildren` escalona los hijos.
2. **`views/SocialLinksView.tsx`**: `layout` (reordenar con animación) y `layoutId` (un indicador que viaja entre pestañas).
3. **`views/DayView.tsx`**: `AnimatePresence` + `custom` para animar según la dirección (día anterior o siguiente) y parallax de mouse en capas.
4. **`views/SocialLinkView.tsx`**: parallax por scroll (`useScroll` + `useTransform`), animaciones de salida (visor) y `whileInView`.
5. **`shared/motion/PageTransition.tsx`**: transición entre páginas con corte diagonal: `clip-path` animado, `AnimatePresence mode="popLayout"` (la página vieja y la nueva conviven) y dirección según el orden del menú.
6. **`components/DesktopNav.tsx`**: un solo panel desplegable que viaja y cambia de tamaño entre pestañas (`useMeasure` + `width/height` animados), con el contenido deslizándose según la dirección.
7. **`components/MobileMenu.tsx`**: hamburguesa que se vuelve X (variants por raya), franjas con `clip-path`, escalonado inverso al cerrar (`staggerDirection: -1`), acordeón con `height: "auto"` y portal a `<body>`.

**Cámara lenta:** con `npm run dev`, apretá **Shift + S** para ver la transición de páginas 6 veces más lenta (otra vez para desactivarla).

**Regla de oro:** si Motion mueve un elemento (`x`, `y`, `rotate`…), ese elemento no puede tener un `transform` ni una animación CSS propia, porque se pisan. La solución es envolverlo en un wrapper (ver `.plx` en DayView o `.g-clip` en la galería).

## Estado

- Todas las secciones de la guía original están migradas.
- Episode Aigis todavía no tiene contenido.

## Créditos y aviso legal

- Parte de los datos viene de la planilla *Persona 3 Reload* de **Zirth**.
- Las habilidades de cada Persona y las reglas de herencia vienen de [megaten-fusion-tool](https://github.com/aqiu384/megaten-fusion-tool) de **aqiu384** (dominio público, Unlicense).
- *Persona 3 Reload*, sus personajes, imágenes y nombres pertenecen a **ATLUS / SEGA**. Esta es una guía hecha por un fan, sin fines de lucro y sin relación oficial con ellos.
