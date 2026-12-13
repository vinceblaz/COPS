import { test } from "node:test";
import assert from "node:assert/strict";
import { reconcileExperience } from "../src/domain/rules/experience.mjs";

test("Exemple du porteur : 50/0/50, actuelle 30 → dépensée 20, totale 50", () => {
  assert.deepEqual(reconcileExperience({ xp: 50, xpSpent: 0, xpTotal: 50 }, { xp: 30 }), { xp: 30, xpSpent: 20, xpTotal: 50 });
});

test("Modifier la totale (gain) recalcule l'actuelle, la dépensée reste", () => {
  assert.deepEqual(reconcileExperience({ xp: 30, xpSpent: 20, xpTotal: 50 }, { xpTotal: 60 }), { xp: 40, xpSpent: 20, xpTotal: 60 });
});

test("Actuelle au-delà de la totale : la totale suit, dépensée 0", () => {
  assert.deepEqual(reconcileExperience({ xp: 10, xpSpent: 0, xpTotal: 10 }, { xp: 15 }), { xp: 15, xpSpent: 0, xpTotal: 15 });
});

test("Totale sous la dépensée : ramenée à la dépensée ; jamais de valeur négative", () => {
  assert.deepEqual(reconcileExperience({ xp: 2, xpSpent: 5, xpTotal: 7 }, { xpTotal: 3 }), { xp: 0, xpSpent: 5, xpTotal: 5 });
  assert.deepEqual(reconcileExperience({ xpTotal: 0 }, { xp: -3 }), { xp: 0, xpSpent: 0, xpTotal: 0 });
});

test("Sans saisie : remise en cohérence", () => {
  assert.deepEqual(reconcileExperience({ xp: 3, xpSpent: 2, xpTotal: 0 }), { xp: 3, xpSpent: 2, xpTotal: 5 });
});
