import { test } from "node:test";
import assert from "node:assert/strict";
import { clampSkillLevel, isSpecializationRequired, formatSkillLabel } from "../src/domain/rules/skills.mjs";

test("Niveaux bornés de 2+ à 9+", () => {
  assert.equal(clampSkillLevel(1), 2);
  assert.equal(clampSkillLevel(12), 9);
  assert.equal(clampSkillLevel("7"), 7);
  assert.equal(clampSkillLevel("x"), 9);
});

test("Spécialisation obligatoire dès le niveau indiqué", () => {
  assert.equal(isSpecializationRequired(6, 5), false);
  assert.equal(isSpecializationRequired(5, 5), true);
  assert.equal(isSpecializationRequired(3, 5), true);
  assert.equal(isSpecializationRequired(9, 9), true);
  assert.equal(isSpecializationRequired(2, null), false);
});

test("Notation d'une compétence", () => {
  assert.equal(formatSkillLabel("Conduite", "Voiture", 7), "Conduite [Voiture] 7+");
  assert.equal(formatSkillLabel("Athlétisme", "", 7), "Athlétisme 7+");
});
