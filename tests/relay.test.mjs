import { test } from "node:test";
import assert from "node:assert/strict";
import { changedImmutableFields, isTransitionAllowed, validateRelayRequest, pickActiveGM } from "../src/domain/relay/rules.mjs";

const spec = {
  actions: {
    ping: {},
    spendSeniority: {
      ownerOnly: true,
      immutable: ["roll.successes", "actorUuid"],
      stateField: "status",
      transitions: { failed: ["rescued"] }
    }
  }
};

test("Champs immuables", () => {
  assert.deepEqual(changedImmutableFields({ a: { b: 1 }, c: 2 }, { a: { b: 2 }, c: 2 }, ["a.b", "c"]), ["a.b"]);
});

test("Transitions", () => {
  assert.equal(isTransitionAllowed({ failed: ["rescued"] }, "failed", "rescued"), true);
  assert.equal(isTransitionAllowed({ failed: ["rescued"] }, "rescued", "failed"), false);
});

test("Action inconnue ou utilisateur manquant refusés", () => {
  assert.deepEqual(validateRelayRequest({ action: "hack", userId: "u" }, spec), { ok: false, reason: "UnknownAction" });
  assert.deepEqual(validateRelayRequest({ action: "ping" }, spec), { ok: false, reason: "UnknownUser" });
  assert.deepEqual(validateRelayRequest({ action: "ping", userId: "u" }, spec), { ok: true });
});

test("Demande légitime acceptée, fraude refusée", () => {
  const before = { status: "failed", actorUuid: "A", roll: { successes: 1 } };
  const ok = validateRelayRequest({ action: "spendSeniority", userId: "p1" }, spec,
    { before, after: { ...before, status: "rescued" }, ownerIds: ["p1"] });
  assert.deepEqual(ok, { ok: true });
  assert.equal(validateRelayRequest({ action: "spendSeniority", userId: "p2" }, spec,
    { before, after: { ...before, status: "rescued" }, ownerIds: ["p1"] }).reason, "NotOwner");
  assert.equal(validateRelayRequest({ action: "spendSeniority", userId: "p1" }, spec,
    { before, after: { ...before, status: "rescued", roll: { successes: 3 } }, ownerIds: ["p1"] }).reason, "ImmutableField");
  assert.equal(validateRelayRequest({ action: "spendSeniority", userId: "p1" }, spec,
    { before: { ...before, status: "rescued" }, after: { ...before, status: "failed" }, ownerIds: ["p1"] }).reason, "ForbiddenTransition");
});

test("MJ actif : premier MJ connecté", () => {
  assert.equal(pickActiveGM([{ id: "b", isGM: true, active: true }, { id: "a", isGM: true, active: false }, { id: "c", isGM: false, active: true }]), "b");
  assert.equal(pickActiveGM([]), null);
});
