import { ProgressProvider } from "./state/progress";
import { P3RLayout } from "./P3RLayout";
import "./p3r.css";

/** Punto de entrada del juego: el estado (progreso) envuelve todo el layout. */
export function P3RApp() {
  return (
    <ProgressProvider>
      <P3RLayout />
    </ProgressProvider>
  );
}
