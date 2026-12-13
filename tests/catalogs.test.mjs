import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { validateSkillCatalog } from "../src/domain/catalogs/validate.mjs";
import { SKILL_KEYS, ATTRIBUTE_KEYS } from "../src/domain/keys.mjs";

const read = name => JSON.parse(readFileSync(new URL(`../data/catalogs/${name}`, import.meta.url), "utf8"));

test("7 caractéristiques et 27 compétences", () => {
  assert.equal(ATTRIBUTE_KEYS.length, 7);
  assert.equal(SKILL_KEYS.length, 27);
  assert.equal(new Set(SKILL_KEYS).size, 27);
});

test("Le catalogue des compétences est complet et cohérent", () => {
  assert.deepEqual(validateSkillCatalog(read("skills.json")), []);
});

test("Le contrôle détecte un catalogue incomplet ou fautif", () => {
  const cat = read("skills.json");
  cat.items.pop();
  cat.items[0].defaultAttribute = "strength";
  const errors = validateSkillCatalog(cat);
  assert.ok(errors.some(e => e.includes("manquante")));
  assert.ok(errors.some(e => e.includes("caractéristique")));
});

test("Les compétences de départ utilisent des clés connues", () => {
  const creation = read("creation.json");
  for (const s of creation.startingSkills) {
    for (const k of s.key ? [s.key] : s.choiceOf) assert.ok(SKILL_KEYS.includes(k), k);
  }
});

test("Errata : Free Snake et S&W Defender à 6 c", () => {
  const w = read("weapons_firearms.json").items;
  for (const key of ["weapon.free-snake-s131", "weapon.sw-defender-d021"]) {
    const it = w.find(x => x.seedKey === key);
    assert.equal(it.ammo.capacity, 6);
    assert.equal(it.ammo.reload, "magazine");
  }
});
