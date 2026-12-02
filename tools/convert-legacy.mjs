// Convierte los datos de la app vieja (../app/js/data/*.js, que usan window.P3R)
// en módulos TypeScript tipados dentro de src/games/p3r/data/.
// Uso: npm run convert
import vm from "node:vm";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const LEGACY = path.resolve(here, "../../app/js/data");
const OUT = path.resolve(here, "../src/games/p3r/data");

// 1) Ejecutar los scripts viejos en un "navegador falso" para obtener window.P3R
const ctx = { window: {} };
ctx.window = ctx;
vm.createContext(ctx);
for (const f of ["calendar", "social-links", "classes", "es", "images", "tips", "excel", "es-requests", "guides"]) {
  vm.runInContext(fs.readFileSync(path.join(LEGACY, f + ".js"), "utf8"), ctx);
  ctx.P3R = ctx.window.P3R; // algunos archivos usan P3R sin window.
}
const P = ctx.window.P3R;

// 2) Las rutas de imágenes pasan de "img/..." a "games/p3r/img/..." (carpeta public/)
const fixImg = s => s.replace(/^img\//, "games/p3r/img/");
const json = v => JSON.stringify(v, (_, x) => (typeof x === "string" && x.startsWith("img/") ? fixImg(x) : x), 1);

const header = src => `// Generado por tools/convert-legacy.mjs desde app/js/data/${src}. No editar a mano.\n`;
const write = (file, src, body) => {
  fs.writeFileSync(path.join(OUT, file), header(src) + body);
  console.log("✓", file);
};

write("calendar.ts", "calendar.js", `import type { Calendar } from "./types";\n\nexport const calendar: Calendar = ${json(P.calendar)};\n`);
write("socialLinks.ts", "social-links.js", `import type { SocialLink } from "./types";\n\nexport const socialLinks: SocialLink[] = ${json(P.socialLinks)};\n`);
write("classes.ts", "classes.js", `import type { ClassQuestion } from "./types";\n\nexport const classes: ClassQuestion[] = ${json(P.classes)};\n`);
write("translations.ts", "es.js + es-requests.js", `import type { Translations } from "./types";\n\nexport const es: Translations = ${json(P.es)};\n`);
write("tips.ts", "tips.js", `export const tipsSource = ${JSON.stringify(P.tipsSource)};\n\nexport const tips: Record<string, string[]> = ${json(P.tips)};\n`);
write("excel.ts", "excel.js", `import type { ExcelData } from "./types";\n\nexport const excel: ExcelData = ${JSON.stringify(P.excel)};\n`);
write("guides.ts", "guides.js", `import type { Guides } from "./types";\n\nexport const guides: Guides = ${json(P.guides)};\n`);

// Las personas tienen expresiones regulares: JSON no las soporta, así que se escriben como literales /.../
const people = P.people.map(p => {
  const { re, ...rest } = p;
  const obj = json(rest).replace(/\n/g, " ").replace(/\s*}$/, "");
  return `  ${obj}, "re": ${re.toString()} }`;
}).join(",\n");
write("images.ts", "images.js", `import type { CharacterImages, Person } from "./types";\n\nexport const images: Record<string, CharacterImages> = ${json(P.images)};\n\nexport const people: Person[] = [\n${people}\n];\n`);
