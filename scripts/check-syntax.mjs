/**
 * Contrôle de syntaxe du code dépendant de Foundry (bible, chap. 4.6) :
 * - node --check sur chaque module de src/ ;
 * - analyse Handlebars de chaque gabarit (si le paquet « handlebars » est disponible) ;
 * - aucun attribut name en double dans un même gabarit ;
 * - fichiers déclarés dans system.json présents.
 * Usage : node scripts/check-syntax.mjs [chemin vers node_modules contenant handlebars]
 */
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative } from "node:path";
import { createRequire } from "node:module";

const root = new URL("..", import.meta.url).pathname;
let failures = 0;
const fail = msg => { failures++; console.error("ÉCHEC", msg); };

function* walk(dir, re) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* walk(p, re);
    else if (re.test(name)) yield p;
  }
}

for (const file of walk(join(root, "src"), /\.mjs$/)) {
  try { execFileSync(process.execPath, ["--check", file], { stdio: "pipe" }); }
  catch (err) { fail(`${relative(root, file)} : ${err.stderr}`); }
}

let Handlebars = null;
try {
  const base = process.argv[2] ? join(process.argv[2], "x.js") : import.meta.url;
  Handlebars = createRequire(base)("handlebars");
} catch { console.warn("handlebars absent : analyse des gabarits ignorée"); }

for (const file of walk(join(root, "templates"), /\.hbs$/)) {
  const text = readFileSync(file, "utf8");
  if (Handlebars) {
    try { Handlebars.precompile(text); } catch (err) { fail(`${relative(root, file)} : ${err.message}`); }
  }
  // Un nom dans une boucle {{#each}} contient {{i}} : il est unique par itération.
  const names = [...text.matchAll(/\bname="([^"]+)"/g)].map(m => m[1]);
  const dup = names.filter((n, i) => names.indexOf(n) !== i);
  if (dup.length) fail(`${relative(root, file)} : attributs name en double ${[...new Set(dup)].join(", ")}`);
}

// Une fiche en onglets est un seul formulaire : aucun name en double entre ses gabarits (D-028).
for (const folder of ["character", "npc", "vehicle"]) {
  const dir = join(root, "templates/sheets", folder);
  if (!existsSync(dir)) continue;
  const names = [];
  for (const file of walk(dir, /\.hbs$/)) names.push(...[...readFileSync(file, "utf8").matchAll(/\bname="([^"]+)"/g)].map(m => m[1]));
  const dup = names.filter((n, i) => names.indexOf(n) !== i);
  if (dup.length) fail(`fiche ${folder} : attributs name en double entre onglets ${[...new Set(dup)].join(", ")}`);
}

const manifest = JSON.parse(readFileSync(join(root, "system.json"), "utf8"));
for (const f of [...manifest.esmodules, ...manifest.styles, ...manifest.languages.map(l => l.path)]) {
  if (!existsSync(join(root, f))) fail(`fichier déclaré absent : ${f}`);
}

console.log(failures ? `${failures} échec(s)` : "Contrôle de syntaxe : tout est correct.");
process.exit(failures ? 1 : 0);
