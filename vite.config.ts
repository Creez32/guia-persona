import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

// base "./" = rutas relativas, así dist/index.html funciona abierto con doble clic (file://).
// viteSingleFile mete todo el JS y CSS dentro del index.html; las imágenes quedan en dist/games/...
export default defineConfig({
  base: "./",
  plugins: [react(), viteSingleFile()],
  // En este disco (I:) el vigilante de archivos de Windows a veces no detecta cambios
  // (sobre todo cuando un programa reemplaza el archivo en vez de editarlo). Polling = revisar cada 300 ms.
  server: { watch: { usePolling: true, interval: 300 } },
});
