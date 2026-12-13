/**
 * Document Actor du système.
 */
import { characterMaxHitPoints, npcMaxHitPoints } from "../domain/rules/derived.mjs";
import { reconcileExperience } from "../domain/rules/experience.mjs";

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
      const progression = foundry.utils.getProperty(data, "system.progression") ?? {};
      const xp = reconcileExperience(progression, {});
      updates["system.progression.xpTotal"] = xp.xpTotal;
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

  /** Expérience : totale = actuelle + dépensée ; actuelle saisie → dépensée recalculée, totale saisie → actuelle recalculée. */
  async _preUpdate(changes, options, user) {
    const allowed = await super._preUpdate(changes, options, user);
    if (allowed === false) return false;
    if (this.type !== "character") return;
    const changed = foundry.utils.getProperty(changes, "system.progression");
    if (!changed || !("xp" in changed || "xpTotal" in changed)) return;
    const current = this.system._source.progression;
    const input = {};
    if ("xp" in changed && changed.xp !== current.xp) input.xp = changed.xp;
    else if ("xpTotal" in changed && changed.xpTotal !== current.xpTotal) input.xpTotal = changed.xpTotal;
    else return;
    const result = reconcileExperience(current, input);
    foundry.utils.setProperty(changes, "system.progression.xp", result.xp);
    foundry.utils.setProperty(changes, "system.progression.xpSpent", result.xpSpent);
    foundry.utils.setProperty(changes, "system.progression.xpTotal", result.xpTotal);
  }

  /** Compétences possédées (Items skill), triées par nom. */
  get skills() {
    return this.items.filter(i => i.type === "skill").sort((a, b) => a.name.localeCompare(b.name, game.i18n.lang));
  }
}
