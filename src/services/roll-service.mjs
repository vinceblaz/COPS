/**
 * RollService : orchestration d'un jet (boîte → COPSPoolRoll → carte de chat).
 */
import { COPSPoolRoll } from "../dice/pool-roll.mjs";
import { COPSPoolRollDialog } from "../apps/pool-roll-dialog.mjs";
import { resolveOpposition } from "../domain/dice/pool.mjs";
import { toMessageOptions } from "../dice/message-modes.mjs";
import { PointsService } from "./points-service.mjs";

export class RollService {
  /**
   * Ouvre la boîte de jet puis lance.
   * options : voir COPSPoolRollDialog.prompt ; options.opposition = { messageId } pour s'opposer à une carte.
   */
  static async rollPool(options = {}) {
    const actor = options.actor;
    if (!actor) return null;
    let against = null;
    if (options.opposition?.messageId) {
      const msg = game.messages.get(options.opposition.messageId);
      const roll = msg?.rolls?.[0];
      if (!(roll instanceof COPSPoolRoll)) return null;
      against = { messageId: msg.id, name: msg.speaker?.alias ?? msg.alias, label: roll.cops.meta?.label, successes: roll.outcome?.successes ?? roll.total };
      options.opposition = { againstName: against.name, againstLabel: against.label };
    }
    const result = await COPSPoolRollDialog.prompt(options);
    if (!result || typeof result !== "object") return null;

    // Adrénaline : dépensée avant le jet (LdB p. 144) ; débit refusé si les points ont disparu entre-temps.
    if (result.input.adrenalineSpent > 0 && !(await PointsService.spendAdrenaline(actor, result.input.adrenalineSpent))) return null;
    const meta = { ...result.meta, actorUuid: actor.uuid, actorName: actor.name };
    const roll = COPSPoolRoll.fromInput(result.input, meta);
    await roll.evaluate();
    const outcome = roll.computeOutcome();
    if (against) {
      const opposition = resolveOpposition(against.successes, outcome.successes, { melee: result.melee });
      roll.options.cops.meta.opposition = { ...against, melee: result.melee, ...opposition };
    }
    Hooks.callAll("cops.poolRoll", roll, actor);
    return roll.toMessage({
      speaker: ChatMessage.getSpeaker({ actor }),
      flavor: meta.label,
      flags: { cops: { card: { kind: "pool", version: 1 } } }
    }, toMessageOptions(result.rollMode));
  }

  /**
   * Acteur pour un jet lancé hors fiche (macro) : jeton contrôlé, sinon personnage attribué,
   * sinon choix parmi les acteurs dont l'utilisateur est propriétaire ; avertissement si aucun.
   */
  static async pickActor() {
    const actor = RollService.responderActor();
    if (actor) return actor;
    const owned = game.actors.filter(a => a.isOwner && a.type !== "vehicle")
      .sort((a, b) => a.name.localeCompare(b.name, game.i18n.lang));
    if (!owned.length) {
      ui.notifications.warn(game.i18n.localize("COPS.Roll.NoActor"));
      return null;
    }
    if (owned.length === 1) return owned[0];
    const options = owned.map(a => `<option value="${a.id}">${foundry.utils.escapeHTML(a.name)}</option>`).join("");
    const id = await foundry.applications.api.DialogV2.prompt({
      window: { title: "COPS.Roll.ChooseActor", icon: "fa-solid fa-user" },
      classes: ["cops", "cops-roll-dialog"],
      content: `<label>${game.i18n.localize("COPS.Roll.Actor")} <select name="actorId">${options}</select></label>`,
      ok: { label: "COPS.Roll.Roll", callback: (event, button) => button.form.elements.actorId.value },
      rejectClose: false
    });
    return game.actors.get(id) ?? null;
  }

  /** Acteur avec lequel l'utilisateur répond à une carte : jeton contrôlé, sinon son personnage. */
  static responderActor() {
    return canvas?.tokens?.controlled?.[0]?.actor ?? game.user.character ?? null;
  }
}
