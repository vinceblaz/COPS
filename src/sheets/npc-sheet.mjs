/**
 * Fiche brute d'un PNJ.
 */
import { COPSBaseActorSheet } from "./base-actor-sheet.mjs";
import { RollService } from "../services/roll-service.mjs";

export class COPSNpcSheet extends COPSBaseActorSheet {
  static DEFAULT_OPTIONS = {
    classes: ["cops-npc"],
    position: { width: 720, height: 780 },
    actions: {
      addRow: COPSNpcSheet.#onAddRow,
      removeRow: COPSNpcSheet.#onRemoveRow,
      rollAttack: COPSNpcSheet.#onRollAttack
    }
  };

  static COPS_TABS = {
    initial: "profile",
    tabs: [
      { id: "profile", icon: "fa-solid fa-dice-d10", label: "COPS.Tab.Profile" },
      { id: "combat", icon: "fa-solid fa-gun", label: "COPS.Tab.Combat" },
      { id: "interrogation", icon: "fa-solid fa-comments", label: "COPS.Tab.Interrogation" },
      { id: "equipment", icon: "fa-solid fa-briefcase", label: "COPS.Tab.Equipment" },
      { id: "description", icon: "fa-solid fa-book", label: "COPS.Tab.Description" }
    ]
  };

  static PARTS = COPSNpcSheet.buildParts("npc");

  static ITEM_TYPES = ["skill", "weapon", "armor", "gear", "drug"];

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    context.enriched = { description: await context.enrich(this.document.system.description) };
    context.armorLocations = { all: "COPS.HitLocation.All", ...CONFIG.COPS.hitLocations };
    return context;
  }

  /** Ajoute une ligne à un tableau intégré (attaques, protections, domaines). */
  static async #onAddRow(event, target) {
    const field = target.dataset.field;
    const rows = foundry.utils.deepClone(foundry.utils.getProperty(this.document.system._source, field) ?? []);
    rows.push({});
    await this.document.update({ [`system.${field}`]: rows });
  }

  /** Attaque du tableau intégré, au format du livre « Att. seuil/dés » : jet direct. */
  static #onRollAttack(event, target) {
    const row = this.document.system.attacks[Number(target.dataset.index)];
    if (!row) return;
    return RollService.rollPool({
      actor: this.document, mode: "direct", threshold: row.threshold, dice: row.dice,
      label: row.name || game.i18n.localize("COPS.Npc.AttackName")
    });
  }

  static async #onRemoveRow(event, target) {
    const field = target.dataset.field;
    const index = Number(target.dataset.index);
    const rows = foundry.utils.deepClone(foundry.utils.getProperty(this.document.system._source, field) ?? []);
    rows.splice(index, 1);
    await this.document.update({ [`system.${field}`]: rows });
  }
}
