/**
 * Document Actor du système.
 */
import { characterMaxHitPoints, npcMaxHitPoints } from "../domain/rules/derived.mjs";

export class COPSActor extends Actor {
  /** Valeurs de départ cohérentes à la création (PV pleins, jeton lié pour un cops). */
  async _preCreate(data, options, user) {
    const allowed = await super._preCreate(data, options, user);
    if (allowed === false) return false;
    const build = foundry.utils.getProperty(data, "system.attributes.build.value") ?? 2;
    const updates = {};
    if (this.type === "character") {
      const max = characterMaxHitPoints(build, foundry.utils.getProperty(data, "system.hitPoints.bonus") ?? 0);
      if (foundry.utils.getProperty(data, "system.hitPoints.value") === undefined) updates["system.hitPoints.value"] = max;
      updates["prototypeToken.actorLink"] = true;
      updates["prototypeToken.disposition"] = CONST.TOKEN_DISPOSITIONS.FRIENDLY;
    } else if (this.type === "npc") {
      if (foundry.utils.getProperty(data, "system.hitPoints.max") === undefined) {
        const max = npcMaxHitPoints(build);
        updates["system.hitPoints.max"] = max;
        updates["system.hitPoints.value"] = max;
      }
    } else if (this.type === "vehicle") {
      updates["prototypeToken.actorLink"] = false;
    }
    if (Object.keys(updates).length) this.updateSource(updates);
  }

  /** Compétences possédées (Items skill), triées par nom. */
  get skills() {
    return this.items.filter(i => i.type === "skill").sort((a, b) => a.name.localeCompare(b.name, game.i18n.lang));
  }
}
