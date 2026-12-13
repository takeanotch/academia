// Génère server/routes.gen.ts à partir de server/api/**/route.ts (convention Next.js : [id] = paramètre).
// Relancer après avoir ajouté / déplacé un fichier route.ts :  npm run gen:routes
import { readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const root = new URL("../server/api", import.meta.url).pathname;
const files = [];
(function walk(d) {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) walk(p);
    else if (n === "route.ts") files.push(p);
  }
})(root);

const routes = files.map((f) => {
  const segs = relative(root, f).split(sep).slice(0, -1);
  return { segs, spec: "./api/" + segs.join("/") + "/route" };
});

// Les segments statiques passent avant les paramètres (/groups/students avant /groups/:id)
const key = (r) => r.segs.map((s) => (s.startsWith("[") ? "~" + s : s)).join("/");
routes.sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));

let out = `// FICHIER GÉNÉRÉ par scripts/gen-routes.mjs : ne pas modifier à la main.\n`;
out += `import type { Hono } from "hono";\nimport { mount } from "./adapter";\n\n`;
routes.forEach((r, i) => (out += `import * as r${i} from "${r.spec}";\n`));
out += `\nexport function registerRoutes(app: Hono) {\n`;
routes.forEach((r, i) => {
  const path = "/api/" + r.segs.map((s) => (s.startsWith("[") ? ":" + s.slice(1, -1) : s)).join("/");
  out += `  mount(app, "${path}", r${i});\n`;
});
out += `}\n`;
writeFileSync(new URL("../server/routes.gen.ts", import.meta.url), out);
console.log(`${routes.length} routes API enregistrées`);
