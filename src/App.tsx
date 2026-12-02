import { HashRouter, Route, Routes } from "react-router-dom";
import { MotionConfig } from "motion/react";
import { Home } from "./home/Home";
import { P3RApp } from "./games/p3r/P3RApp";

// HashRouter (#/p3r/hoy) en vez de BrowserRouter: funciona abriendo el index.html con doble clic,
// sin servidor, porque el navegador nunca pide al disco la ruta que va después del "#".
export function App() {
  return (
    // reducedMotion="user": si Windows tiene "reducir animaciones" activado, Motion las desactiva solo.
    <MotionConfig reducedMotion="user">
      <HashRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/p3r/*" element={<P3RApp />} />
        </Routes>
      </HashRouter>
    </MotionConfig>
  );
}
