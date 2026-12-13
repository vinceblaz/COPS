import { test } from "node:test";
import assert from "node:assert/strict";
import { characterMaxHitPoints, npcMaxHitPoints, maxLanguages, isBelowHalfHitPoints, characterWarnings } from "../src/domain/rules/derived.mjs";

test("PV d'un cops : 20 + Carrure × 3 (LdB p. 121)", () => {
  assert.equal(characterMaxHitPoints(3), 29);
  assert.equal(characterMaxHitPoints(5, 3), 38);
});

test("PV d'un PNJ : 10 + Carrure × 3", () => {
  assert.equal(npcMaxHitPoints(2), 16);
});

test("Langues : le plus haut de l'Éducation et du Charme", () => {
  assert.equal(maxLanguages(2, 4), 4);
  assert.equal(maxLanguages(5, 1), 5);
});

test("Moins de la moitié des PV", () => {
  assert.equal(isBelowHalfHitPoints(14, 29), true);
  assert.equal(isBelowHalfHitPoints(15, 29), false);
  assert.equal(isBelowHalfHitPoints(0, 0), false);
});

test("Avertissements : plafond adrénaline + ancienneté et langues", () => {
  assert.deepEqual(characterWarnings({ adrenalineMax: 3, seniorityMax: 2 }), []);
  assert.deepEqual(characterWarnings({ adrenalineMax: 3, seniorityMax: 3 }), ["PointsCap"]);
  assert.deepEqual(characterWarnings({ languagesCount: 4, education: 3, charm: 2 }), ["TooManyLanguages"]);
});
