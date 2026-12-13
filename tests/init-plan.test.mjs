import { test } from "node:test";
import assert from "node:assert/strict";
import { planSeed, needsInitialization } from "../src/domain/init/plan.mjs";

const catalog = [{ seedKey: "skill.a" }, { seedKey: "skill.b" }, { seedKey: "skill.c" }];

test("Premier passage : tout est créé", () => {
  const p = planSeed([], catalog, "0.1.0");
  assert.equal(p.create.length, 3);
  assert.equal(p.update.length + p.unchanged.length, 0);
});

test("Second passage à version égale : rien ne change (idempotence)", () => {
  const existing = catalog.map((e, i) => ({ id: `id${i}`, seedKey: e.seedKey, seedVersion: "0.1.0" }));
  const p = planSeed(existing, catalog, "0.1.0");
  assert.equal(p.create.length, 0);
  assert.equal(p.update.length, 0);
  assert.deepEqual(p.unchanged, ["id0", "id1", "id2"]);
});

test("Nouvelle version : mise à jour ; entrée retirée : orpheline ; doublon signalé", () => {
  const existing = [
    { id: "x1", seedKey: "skill.a", seedVersion: "0.1.0" },
    { id: "x2", seedKey: "skill.a", seedVersion: "0.1.0" },
    { id: "x3", seedKey: "skill.z", seedVersion: "0.1.0" },
    { id: "x4" }
  ];
  const p = planSeed(existing, catalog, "0.2.0");
  assert.deepEqual(p.update.map(u => u.id), ["x1"]);
  assert.deepEqual(p.create.map(e => e.seedKey), ["skill.b", "skill.c"]);
  assert.deepEqual(p.orphans, ["x3"]);
  assert.deepEqual(p.duplicates, ["x2"]);
});

test("Rappel d'initialisation", () => {
  assert.equal(needsInitialization("", "0.1.0"), true);
  assert.equal(needsInitialization("0.1.0", "0.1.0"), false);
  assert.equal(needsInitialization("0.1.0", "0.1.1"), true);
});
