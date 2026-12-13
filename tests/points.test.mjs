import { test } from "node:test";
import assert from "node:assert/strict";
import {
  adrenalineAllowance, seniorityCost, canRescueWithSeniority, rescuedOutcome, recoveryPlan,
  giftCheck, leaderDicePenalty, roundKey, givenInRound, partnerUpdates
} from "../src/domain/rules/points.mjs";

test("Adrénaline : 1 par jet, compétence autorisée, points disponibles", () => {
  assert.deepEqual(adrenalineAllowance({ available: 3 }), { allowed: true, max: 1, reason: null });
  assert.deepEqual(adrenalineAllowance({ available: 0 }), { allowed: false, max: 0, reason: "NoPoints" });
  assert.equal(adrenalineAllowance({ available: 3, skillAllowed: false }).reason, "SkillForbids");
  assert.equal(adrenalineAllowance({ available: 2, mode: "attribute", skillAllowed: false }).allowed, true);
  assert.equal(adrenalineAllowance({ available: 3, perRoll: 2 }).max, 2);
});

test("Ancienneté : 1 point par réussite manquante (D-020), point double possible", () => {
  assert.equal(seniorityCost(1), 1);
  assert.equal(seniorityCost(3), 3);
  assert.equal(seniorityCost(3, 2), 2);
  assert.equal(seniorityCost(0), 0);
});

test("Ancienneté : seulement après un échec, assez de points", () => {
  assert.deepEqual(canRescueWithSeniority({ success: false, failureMargin: 2, available: 2 }), { ok: true, cost: 2, reason: null });
  assert.equal(canRescueWithSeniority({ success: false, failureMargin: 2, available: 1 }).reason, "NotEnough");
  assert.equal(canRescueWithSeniority({ success: true, failureMargin: 0, available: 3 }).reason, "NotFailed");
  assert.equal(canRescueWithSeniority({ success: false, rescued: true, failureMargin: 1, available: 3 }).ok, false);
  assert.equal(canRescueWithSeniority({ success: false, noChance: true, failureMargin: 1, available: 3 }).ok, false);
});

test("Jet sauvé : marge finale 0, jamais plus (LdB p. 144)", () => {
  assert.deepEqual(rescuedOutcome({ successes: 1, crashTests: 0, margin: -2, success: false, failureMargin: 2 }, 3),
    { successes: 3, crashTests: 0, margin: 0, success: true, failureMargin: 0, rescued: true });
});

test("Nuit de repos : 1 point ; choix si les deux sont entamés", () => {
  const p = (a, am, s, sm) => ({ adrenaline: { value: a, max: am }, seniority: { value: s, max: sm } });
  assert.deepEqual(recoveryPlan(p(1, 2, 2, 2)), { kind: "adrenaline", needsChoice: false });
  assert.deepEqual(recoveryPlan(p(2, 2, 0, 2)), { kind: "seniority", needsChoice: false });
  assert.deepEqual(recoveryPlan(p(0, 2, 0, 2)), { kind: null, needsChoice: true });
  assert.deepEqual(recoveryPlan(p(0, 2, 0, 2), "seniority"), { kind: "seniority", needsChoice: false });
  assert.deepEqual(recoveryPlan(p(2, 2, 2, 2)), { kind: null, needsChoice: false });
});

const cop = (id, partnerId, a = 1, s = 1, teamLeader = false) => ({ id, partnerId, teamLeader, points: { adrenaline: { value: a }, seniority: { value: s } } });

test("Don entre partenaires réciproques", () => {
  const r = giftCheck({ giver: cop("A", "B"), receiver: cop("B", "A"), kind: "adrenaline", givenThisRound: 0 });
  assert.deepEqual([r.ok, r.warnings], [true, []]);
});

test("Don : erreurs bloquantes", () => {
  assert.deepEqual(giftCheck({ giver: cop("A", "B", 0), receiver: cop("B", "A"), kind: "adrenaline" }).errors, ["NoPoints"]);
  assert.ok(giftCheck({ giver: cop("A", "A"), receiver: cop("A", "A"), kind: "seniority" }).errors.includes("SameActor"));
  assert.ok(giftCheck({ giver: cop("A", "B"), receiver: cop("B", "A"), kind: "xp" }).errors.includes("UnknownKind"));
});

test("Don : avertissements (non bloquants)", () => {
  assert.deepEqual(giftCheck({ giver: cop("A", "C"), receiver: cop("B", "A"), kind: "seniority" }).warnings, ["NotPartners"]);
  assert.deepEqual(giftCheck({ giver: cop("A", "B"), receiver: cop("B", "A"), kind: "seniority", givenThisRound: 1 }).warnings, ["RoundLimit"]);
  const leader = cop("L", null, 2, 2, true);
  assert.deepEqual(giftCheck({ giver: leader, receiver: cop("B", "A"), kind: "adrenaline", givenThisRound: 1 }).warnings, []);
  assert.deepEqual(giftCheck({ giver: leader, receiver: cop("B", "A"), kind: "adrenaline", givenThisRound: 2 }).warnings, ["RoundLimit"]);
  assert.ok(giftCheck({ giver: cop("A", "B"), receiver: cop("B", "A", 1, 1, true), kind: "adrenaline" }).warnings.includes("LeaderCannotReceive"));
});

test("Chef de groupe : −1 dé par point donné ce tour ; décompte par tour de combat", () => {
  assert.equal(leaderDicePenalty(2), -2);
  assert.equal(roundKey({ id: "c1", started: true, round: 3 }), "c1:3");
  assert.equal(roundKey({ id: "c1", started: false, round: 0 }), null);
  assert.equal(givenInRound({ key: "c1:3", count: 2 }, "c1:3"), 2);
  assert.equal(givenInRound({ key: "c1:2", count: 2 }, "c1:3"), 0);
  assert.equal(givenInRound(null, null), null);
});

test("Partenaires réciproques : nouveaux liens, anciens défaits", () => {
  assert.deepEqual(partnerUpdates({ A: null, B: null }, "A", "B"), { B: "A", A: "B" });
  assert.deepEqual(partnerUpdates({ A: "C", C: "A", B: "D", D: "B" }, "A", "B"), { C: null, D: null, B: "A", A: "B" });
  assert.deepEqual(partnerUpdates({ A: "B", B: "A" }, "A", null), { B: null, A: null });
});
