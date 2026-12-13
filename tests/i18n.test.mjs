import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { COPS } from "../src/config.mjs";

const root = new URL("..", import.meta.url).pathname;
const fr = JSON.parse(readFileSync(join(root, "lang/fr.json"), "utf8"));
const has = key => key.split(".").reduce((d, p) => (d && typeof d === "object" ? d[p] : undefined), fr) !== undefined;

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* walk(p);
    else if (/\.(mjs|hbs)$/.test(name)) yield p;
  }
}

test("Tous les libellés de CONFIG.COPS existent dans fr.json", () => {
  const missing = [];
  const visit = v => {
    if (typeof v === "string" && v.startsWith("COPS.") && v.split(".").length > 2 && !has(v)) missing.push(v);
    else if (v && typeof v === "object") Object.values(v).forEach(visit);
  };
  visit(COPS);
  assert.deepEqual(missing, []);
});

test("Toutes les clés i18n littérales du code et des gabarits existent", () => {
  const missing = new Set();
  for (const file of [...walk(join(root, "src")), ...walk(join(root, "templates"))]) {
    for (const [key] of readFileSync(file, "utf8").matchAll(/(?:COPS|TYPES)\.[A-Za-z]+(?:\.[A-Za-z]+)+/g)) {
      if (/^COPS\.(catalogs|hitLocations|socket|Relay\.Error)$/.test(key)) continue;
      if (/^TYPES\.Item$/.test(key)) continue;
      if (!has(key)) missing.add(key);
    }
  }
  assert.deepEqual([...missing], []);
});

test("Les 8 types d'items et 3 types d'acteurs sont libellés", () => {
  const manifest = JSON.parse(readFileSync(join(root, "system.json"), "utf8"));
  for (const t of Object.keys(manifest.documentTypes.Actor)) assert.ok(has(`TYPES.Actor.${t}`), t);
  for (const t of Object.keys(manifest.documentTypes.Item)) assert.ok(has(`TYPES.Item.${t}`), t);
});
