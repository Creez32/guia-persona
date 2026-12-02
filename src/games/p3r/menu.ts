// Estructura del menú: la usan el header de escritorio (desplegables) y el menú de celular.
import { excel } from "./data/excel";

export interface MenuChild { to: string; label: string; count?: number; hint?: string }
export interface MenuItem {
  path: string;
  label: string;
  /** Tipo de desplegable: lista simple, grilla de meses o grilla de Social Links. */
  kind?: "list" | "months" | "sl";
  children?: MenuChild[];
}

export const MENU: MenuItem[] = [
  { path: "hoy", label: "Hoy" },
  { path: "calendario", label: "Calendario", kind: "months" },
  { path: "sl", label: "Social Links", kind: "sl" },
  { path: "clases", label: "Clases" },
  {
    path: "combate", label: "Combate", kind: "list", children: [
      { to: "combate/sombras", label: "Sombras", count: excel.shadows.length, hint: "Debilidades y botín" },
      { to: "combate/guardianes", label: "Guardianes", count: excel.guardians.length, hint: "Jefes de cada bloque" },
      { to: "combate/monad", label: "Puertas Monad", count: excel.monad.length, hint: "Enemigos opcionales" },
      { to: "combate/historia", label: "Jefes de historia", count: excel.storyBosses.length, hint: "Nombres tapados (spoilers)" },
      { to: "combate/desaparecidos", label: "Desaparecidos", count: excel.lost.length, hint: "Rescates con fecha límite" },
    ],
  },
  {
    path: "personas", label: "Personas", kind: "list", children: [
      { to: "personas/lista", label: "Personas", count: excel.personas.length, hint: "Todas, con afinidades" },
      { to: "personas/fusion", label: "Fusión de Arcanos", hint: "Qué Arcano sale de cada par" },
      { to: "personas/dlc", label: "Guía de fusiones (DLC)", hint: "Recetas en orden" },
    ],
  },
  {
    path: "elizabeth", label: "Elizabeth", kind: "list", children: [
      { to: "elizabeth/todas", label: "Todas", count: excel.requests.length },
      { to: "elizabeth/pendientes", label: "Pendientes" },
      { to: "elizabeth/hechas", label: "Hechas" },
    ],
  },
  {
    path: "extras", label: "Extras", kind: "list", children: [
      { to: "extras/arcanos", label: "Cartas de Arcano", hint: "Efectos del Shuffle Time" },
      { to: "extras/fragmentos", label: "Fragmentos crepusculares", count: excel.fragments.length },
      { to: "extras/cultivos", label: "Cultivos", hint: "Huerto del dormitorio" },
      { to: "extras/secreto", label: "Jefe secreto", hint: "Con spoilers" },
    ],
  },
  { path: "aigis", label: "Aigis 🔒" },
  { path: "progreso", label: "Progreso" },
];

export const hasDropdown = (m: MenuItem) => !!m.kind;
