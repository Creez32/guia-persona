// Cámara lenta para estudiar animaciones (solo en desarrollo).
// Shift + S la activa o desactiva; queda guardada en localStorage.
// Uso: transition: { duration: slow(0.6) }
const KEY = "guia-persona:slowmo";
const FACTOR = 6;

let on = import.meta.env.DEV && localStorage.getItem(KEY) === "1";

if (import.meta.env.DEV) {
  window.addEventListener("keydown", e => {
    if (e.shiftKey && e.key.toLowerCase() === "s" && !(e.target as HTMLElement).matches("input, textarea")) {
      on = !on;
      localStorage.setItem(KEY, on ? "1" : "0");
      console.info(`[slowmo] cámara lenta ${on ? `ACTIVADA (×${FACTOR})` : "desactivada"}`);
    }
  });
}

/** Multiplica una duración si la cámara lenta está activa. */
export const slow = (seconds: number) => (on ? seconds * FACTOR : seconds);
