/**
 * RollService : orchestration d'un jet (boîte → COPSPoolRoll → carte de chat).
 */
import { COPSPoolRoll } from "../dice/pool-roll.mjs";
import { COPSPoolRollDialog } from "../apps/pool-roll-dialog.mjs";
import { resolveOpposition } from "../domain/dice/pool.mjs";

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
      against = { messageId: msg.id, name: msg.speaker?.alias ?? msg.alias, label: roll.cops.meta?.label, successes: roll.total };
      options.opposition = { againstName: against.name, againstLabel: against.label };
    }
    const result = await COPSPoolRollDialog.prompt(options);
    if (!result || typeof result !== "object") return null;

    const meta = { ...result.meta, actorUuid: actor.uuid, actorName: actor.name };
    const roll = COPSPoolRoll.fromInput(result.input, meta);
    await roll.evaluate();
    if (against) {
      const opposition = resolveOpposition(against.successes, roll.total, { melee: result.melee });
      roll.options.cops.meta.opposition = { ...against, melee: result.melee, ...opposition };
    }
    Hooks.callAll("cops.poolRoll", roll, actor);
    return roll.toMessage({
      speaker: ChatMessage.getSpeaker({ actor }),
      flavor: meta.label,
      flags: { cops: { card: { kind: "pool", version: 1 } } }
    }, { rollMode: result.rollMode });
  }

  /** Acteur avec lequel l'utilisateur répond à une carte : jeton contrôlé, sinon son personnage. */
  static responderActor() {
    return canvas?.tokens?.controlled?.[0]?.actor ?? game.user.character ?? null;
  }
}
