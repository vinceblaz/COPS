/**
 * PointsService : adrénaline, ancienneté, nuit de repos, dons, partenaires (bible, chap. 8).
 * Toute écriture sur un document que l'utilisateur ne possède pas passe par le relais MJ (4.5).
 * Toute dépense, tout don et toute récupération laisse une trace dans le chat (P8).
 */
import { RelayService, RelayError } from "../relay/relay-service.mjs";
import { COPSPoolRoll } from "../dice/pool-roll.mjs";
import {
  canRescueWithSeniority, recoveryPlan, giftCheck, roundKey, givenInRound, partnerUpdates
} from "../domain/rules/points.mjs";

const label = kind => game.i18n.localize(kind === "adrenaline" ? "COPS.Points.Adrenaline" : "COPS.Points.Seniority");

async function trace(actor, key, data = {}) {
  return ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<p class="cops-points-trace"><i class="fa-solid fa-bolt"></i> ${game.i18n.format(key, data)}</p>`,
    flags: { cops: { trace: true } }
  });
}

/** Le demandeur est-il propriétaire de l'acteur ? (règle de relais ownerOnly) */
function owners(actor) {
  return game.users.filter(u => actor?.testUserPermission(u, "OWNER")).map(u => u.id);
}

export class PointsService {
  /** Points de l'acteur, au format attendu par la logique pure. */
  static snapshot(actor) {
    return {
      id: actor.uuid,
      partnerId: actor.system.partner ?? null,
      teamLeader: !!actor.system.teamLeader,
      points: { adrenaline: { ...actor.system.adrenaline }, seniority: { ...(actor.system.seniority ?? { value: 0, max: 0 }) } }
    };
  }

  /** Points déjà donnés par l'acteur au tour de combat courant (null hors combat). */
  static givenThisRound(actor) {
    return givenInRound(actor.getFlag("cops", "gifts"), roundKey(game.combat));
  }

  /** Adrénaline dépensée avant un jet : débit immédiat (l'utilisateur lance pour un acteur qu'il possède). */
  static async spendAdrenaline(actor, amount) {
    const n = Math.max(0, Math.trunc(amount));
    if (!n) return true;
    if (actor.system.adrenaline.value < n) {
      ui.notifications.warn(game.i18n.localize("COPS.Points.Error.NoPoints"));
      return false;
    }
    await actor.update({ "system.adrenaline.value": actor.system.adrenaline.value - n });
    return true;
  }

  /** Bouton de la carte : dépenser l'ancienneté après un échec (relayé si besoin). */
  static spendSeniority(message) {
    return RelayService.dispatch("spendSeniority", { messageId: message.id });
  }

  /** Nuit de repos : 1 point ; choix si les deux sont entamés. */
  static async rest(actor) {
    let plan = recoveryPlan(PointsService.snapshot(actor).points);
    if (plan.needsChoice) {
      const choice = await foundry.applications.api.DialogV2.wait({
        window: { title: "COPS.Points.RestTitle", icon: "fa-solid fa-bed" },
        classes: ["cops", "cops-roll-dialog"],
        content: `<p>${game.i18n.localize("COPS.Points.RestChoice")}</p>`,
        buttons: [
          { action: "adrenaline", label: "COPS.Points.Adrenaline" },
          { action: "seniority", label: "COPS.Points.Seniority" }
        ],
        rejectClose: false
      });
      if (!choice) return null;
      plan = recoveryPlan(PointsService.snapshot(actor).points, choice);
    }
    if (!plan.kind) {
      ui.notifications.info(game.i18n.localize("COPS.Points.RestNothing"));
      return null;
    }
    const path = `system.${plan.kind}.value`;
    await actor.update({ [path]: foundry.utils.getProperty(actor, path) + 1 });
    return trace(actor, "COPS.Points.Trace.Rest", { name: actor.name, kind: label(plan.kind) });
  }

  /** Donner un point à un autre cops (relayé : le receveur appartient souvent à un autre joueur). */
  static async give(giver, receiver, kind) {
    const check = giftCheck({
      giver: PointsService.snapshot(giver), receiver: PointsService.snapshot(receiver), kind,
      givenThisRound: PointsService.givenThisRound(giver)
    });
    if (!check.ok) {
      ui.notifications.warn(game.i18n.localize(`COPS.Points.Error.${check.errors[0]}`));
      return null;
    }
    if (check.warnings.length) {
      const text = check.warnings.map(w => `<li>${game.i18n.localize(`COPS.Points.Warning.${w}`)}</li>`).join("");
      const ok = await foundry.applications.api.DialogV2.confirm({
        window: { title: "COPS.Points.GiveTitle" },
        content: `<ul class="cops-warnings">${text}</ul><p>${game.i18n.localize("COPS.Points.GiveAnyway")}</p>`,
        rejectClose: false
      });
      if (!ok) return null;
    }
    return RelayService.dispatch("givePoint", { giverUuid: giver.uuid, receiverUuid: receiver.uuid, kind, warnings: check.warnings });
  }

  /** Choisir son partenaire : lien réciproque, anciens liens défaits (relayé). */
  static setPartner(actor, partnerUuid) {
    return RelayService.dispatch("setPartner", { actorUuid: actor.uuid, partnerUuid: partnerUuid || null });
  }

  /** Actions relayées : validées par le MJ actif avant exécution. */
  static registerRelayActions() {
    RelayService.register("spendSeniority", {
      ownerOnly: true,
      canRunLocally: (payload, user) => {
        const message = game.messages.get(payload.messageId);
        const actor = PointsService.#cardActor(message);
        return !!message?.isOwner && !!actor?.isOwner;
      },
      async context(payload) {
        const actor = PointsService.#cardActor(game.messages.get(payload.messageId));
        return { ownerIds: owners(actor) };
      },
      async execute(payload) {
        const message = game.messages.get(payload.messageId);
        const roll = message?.rolls?.[0];
        const actor = PointsService.#cardActor(message);
        if (!(roll instanceof COPSPoolRoll) || !actor) throw new Error("card");
        const outcome = roll.computeOutcome();
        const check = canRescueWithSeniority({
          ...outcome, noChance: roll.cops.prepared.noChance, available: actor.system.seniority?.value ?? 0,
          pointValue: roll.cops.meta?.seniorityPointValue ?? 1
        });
        if (!check.ok) throw new RelayError(check.reason === "NotEnough" ? "NotEnough" : "ForbiddenTransition");
        // Carte mise à jour avant le débit (règle du relais, D-025 de The Troubleshooters).
        roll.options.cops.meta.seniority = { spent: check.cost, rescued: true };
        await message.update({ rolls: [JSON.stringify(roll.toJSON())] });
        await actor.update({ "system.seniority.value": actor.system.seniority.value - check.cost });
        return trace(actor, "COPS.Points.Trace.Seniority", { name: actor.name, n: check.cost });
      }
    });

    RelayService.register("givePoint", {
      ownerOnly: true,
      canRunLocally: payload => !!fromUuidSync(payload.giverUuid)?.isOwner && !!fromUuidSync(payload.receiverUuid)?.isOwner,
      async context(payload) {
        return { ownerIds: owners(await fromUuid(payload.giverUuid)) };
      },
      async execute(payload) {
        const giver = await fromUuid(payload.giverUuid);
        const receiver = await fromUuid(payload.receiverUuid);
        if (!giver || !receiver) throw new Error("actor");
        const given = PointsService.givenThisRound(giver);
        const check = giftCheck({ giver: PointsService.snapshot(giver), receiver: PointsService.snapshot(receiver), kind: payload.kind, givenThisRound: given });
        if (!check.ok) throw new RelayError("NoPoints");
        const path = `system.${payload.kind}.value`;
        await giver.update({ [path]: foundry.utils.getProperty(giver, path) - 1 });
        await receiver.update({ [path]: foundry.utils.getProperty(receiver, path) + 1 });
        const key = roundKey(game.combat);
        if (key) await giver.setFlag("cops", "gifts", { key, count: (given ?? 0) + 1 });
        const leader = giver.system.teamLeader && key ? game.i18n.format("COPS.Points.Trace.LeaderPenalty", { n: (given ?? 0) + 1 }) : "";
        return trace(giver, "COPS.Points.Trace.Give", { giver: giver.name, receiver: receiver.name, kind: label(payload.kind), extra: leader });
      }
    });

    RelayService.register("setPartner", {
      ownerOnly: true,
      canRunLocally: (payload, user) => {
        const actor = fromUuidSync(payload.actorUuid);
        const partner = payload.partnerUuid ? fromUuidSync(payload.partnerUuid) : null;
        return !!actor?.isOwner && (!payload.partnerUuid || !!partner?.isOwner);
      },
      async context(payload) {
        return { ownerIds: owners(await fromUuid(payload.actorUuid)) };
      },
      async execute(payload) {
        const characters = game.actors.filter(a => a.type === "character");
        const current = Object.fromEntries(characters.map(a => [a.uuid, a.system.partner ?? null]));
        const updates = partnerUpdates(current, payload.actorUuid, payload.partnerUuid);
        for (const [uuid, partner] of Object.entries(updates)) {
          const actor = await fromUuid(uuid);
          if (actor && (actor.system.partner ?? null) !== partner) await actor.update({ "system.partner": partner });
        }
        const actor = await fromUuid(payload.actorUuid);
        const partner = payload.partnerUuid ? await fromUuid(payload.partnerUuid) : null;
        return trace(actor, partner ? "COPS.Points.Trace.Partner" : "COPS.Points.Trace.NoPartner", { name: actor.name, partner: partner?.name ?? "" });
      }
    });
  }

  static #cardActor(message) {
    const uuid = message?.rolls?.[0]?.options?.cops?.meta?.actorUuid;
    return uuid ? fromUuidSync(uuid) : null;
  }
}
