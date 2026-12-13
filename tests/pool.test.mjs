import { test } from "node:test";
import assert from "node:assert/strict";
import {
  resolveThreshold, resolveDiceCount, resolveDifficulty, countSuccesses, resolveOutcome,
  resolveOpposition, formatNotation, preparePool, buildFormula
} from "../src/domain/dice/pool.mjs";

const W = (...r) => r.map(result => ({ result, original: true }));

test("7.6 — Conduite 4+ / Réflexes 3 (2), dés 3, 4, 6 : 2 réussites, réussi, marge 0 (LdB p. 127)", () => {
  const p = preparePool({ mode: "skill", skill: { level: 4, specializationFrom: 8 }, attribute: 3, difficulty: 2 });
  assert.equal(p.threshold.final, 4);
  assert.equal(p.dice.white, 3);
  const { successes } = countSuccesses({ white: W(3, 4, 6) }, p.threshold.final);
  assert.equal(successes, 2);
  assert.deepEqual(resolveOutcome(successes, p.difficulty), { margin: 0, success: true, failureMargin: 0 });
});

test("7.6 — Spécialisation fusil à pompe 3+, tir au fusil à lunette : seuil 6+ (LdB p. 128)", () => {
  const t = resolveThreshold({ skill: { level: 3, specializationFrom: 5 }, outsideSpecialization: true });
  assert.equal(t.final, 6);
  assert.equal(t.explode, true);
});

test("7.6 — Spécialisation hélicoptère 6+, pilotage d'un avion : comme sans la compétence", () => {
  const t = resolveThreshold({ skill: { level: 6, specializationFrom: 9 }, outsideSpecialization: true });
  assert.deepEqual([t.final, t.explode], [10, false]);
});

test("7.6 — Tir : Coordination 3, Agressif, PR 1 → 5 dés, seuil 6+, difficulté 1 (LdB p. 132)", () => {
  // Arme de poing 6+ ; +1 dé pour l'attitude Agressive, +1 dé pour la Précision ; cible Agressive à 15 m : difficulté 1.
  const p = preparePool({ skill: { level: 6, specializationFrom: null }, attribute: 3, difficulty: 1, mods: { dice: 2 } });
  assert.deepEqual([p.dice.white, p.threshold.final, p.difficulty], [5, 6, 1]);
});

test("7.6 — Corps à corps : cops Réflexes 4 à 5+, pilier de bar Réflexes 3 à 6+ (LdB p. 135)", () => {
  // Le livre applique la première valeur d'attitude aux deux : Prudent −1 et Ultra-violent +2, soit +1 dé pour chacun
  // (cops 4 − 1 + 2 = 5 dés ; pilier de bar 3 − 1 + 2 = 4 dés).
  const cops = preparePool({ skill: { level: 5, specializationFrom: 7 }, attribute: 4, mods: { dice: 1 } });
  const bar = preparePool({ skill: { level: 6, specializationFrom: 7 }, attribute: 3, mods: { dice: 1 } });
  assert.deepEqual([cops.dice.white, cops.threshold.final], [5, 5]);
  assert.deepEqual([bar.dice.white, bar.threshold.final], [4, 6]);
});

test("Seuils : sans compétence 10 sans explosion ; caractéristique 6+ ; bornes 2 à 10", () => {
  assert.deepEqual(resolveThreshold({ skill: null }), { base: 10, final: 10, explode: false, reason: "noSkill" });
  assert.equal(resolveThreshold({ mode: "attribute" }).final, 6);
  assert.equal(resolveThreshold({ skill: { level: 2 }, thresholdModifier: -3 }).final, 2);
  assert.equal(resolveThreshold({ skill: { level: 9 }, thresholdModifier: 4 }).final, 10);
  assert.equal(resolveThreshold({ mode: "direct", threshold: 5 }).final, 5);
});

test("Hors spécialisation : sans effet si le niveau n'exige pas encore de spécialisation", () => {
  assert.equal(resolveThreshold({ skill: { level: 7, specializationFrom: 5 }, outsideSpecialization: true }).final, 7);
  assert.equal(resolveThreshold({ skill: { level: 4, specializationFrom: 7 }, outsideSpecialization: true }).final, 8);
});

test("Dés : caractéristique + modificateurs + adrénaline ; difficulté au moins 1", () => {
  assert.equal(resolveDiceCount({ attribute: 3, diceModifier: -1, adrenalineSpent: 1 }), 3);
  assert.equal(resolveDifficulty(1, -2), 1);
  assert.equal(resolveDifficulty(2, 1), 3);
  assert.equal(preparePool({ attribute: 1, mods: { dice: -2 } }).noChance, true);
});

test("Explosion : les relances réussies comptent", () => {
  const dice = { white: [{ result: 10, original: true }, { result: 3, original: true }, { result: 10, original: false }, { result: 7, original: false }] };
  assert.equal(countSuccesses(dice, 7).successes, 3);
});

test("Dé bleu : 2 réussites ; sa relance n'ajoute qu'une réussite (D-019)", () => {
  const dice = { blue: [{ result: 10, original: true }, { result: 8, original: false }] };
  assert.equal(countSuccesses(dice, 6).successes, 3);
  assert.equal(countSuccesses({ blue: W(5) }, 6).successes, 0);
});

test("Dé noir : réussite normale ; échec d'origine = compteur de crash test", () => {
  const r = countSuccesses({ black: [{ result: 2, original: true }, { result: 9, original: true }, { result: 1, original: true }] }, 6);
  assert.deepEqual(r, { successes: 1, crashTests: 2 });
});

test("Opposition", () => {
  assert.deepEqual(resolveOpposition(3, 1), { winner: "a", margin: 2 });
  assert.deepEqual(resolveOpposition(0, 2), { winner: "b", margin: 2 });
  assert.deepEqual(resolveOpposition(2, 2), { winner: "none", margin: 0 });
  assert.deepEqual(resolveOpposition(2, 2, { melee: true }), { winner: "both", margin: 0 });
  assert.deepEqual(resolveOpposition(0, 0, { melee: true }), { winner: "none", margin: 0 });
  assert.deepEqual(resolveOpposition(2, 1, { minimum: 3 }), { winner: "none", margin: 0 });
});

test("Notation du livre", () => {
  assert.equal(formatNotation({ skillLabel: "Arme de poing", attributeLabel: "Coordination", difficulty: 3 }), "Arme de poing/Coordination (3)");
  assert.equal(formatNotation({ threshold: 6, attributeLabel: "Coordination", difficulty: 3 }), "6+/Coordination (3)");
});

test("Formule Foundry : un terme par couleur", () => {
  const p = preparePool({ skill: { level: 6 }, attribute: 3, blueDice: 1, blackDice: 2 });
  assert.equal(buildFormula(p), "3d10x10cs>=6[white] + 1d10x10cs>=6[blue] + 2d10x10cs>=6[black]");
  assert.equal(buildFormula(preparePool({ skill: null, attribute: 2 })), "2d10cs>=10[white]");
  assert.equal(buildFormula(preparePool({ attribute: 0 })), "0");
});
