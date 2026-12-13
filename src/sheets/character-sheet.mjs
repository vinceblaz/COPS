/**
 * Fiche brute d'un cops.
 */
import { COPSBaseActorSheet } from "./base-actor-sheet.mjs";

export class COPSCharacterSheet extends COPSBaseActorSheet {
  static DEFAULT_OPTIONS = {
    classes: ["cops-character"]
  };

  static COPS_TABS = {
    initial: "attributes",
    tabs: [
      { id: "attributes", icon: "fa-solid fa-dice-d10", label: "COPS.Tab.Attributes" },
      { id: "combat", icon: "fa-solid fa-gun", label: "COPS.Tab.Combat" },
      { id: "relations", icon: "fa-solid fa-address-book", label: "COPS.Tab.Relations" },
      { id: "progression", icon: "fa-solid fa-graduation-cap", label: "COPS.Tab.Progression" },
      { id: "equipment", icon: "fa-solid fa-briefcase", label: "COPS.Tab.Equipment" },
      { id: "identity", icon: "fa-solid fa-id-card", label: "COPS.Tab.Identity" },
      { id: "notes", icon: "fa-solid fa-book", label: "COPS.Tab.Notes" }
    ]
  };

  static PARTS = COPSCharacterSheet.buildParts("character");

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const system = this.document.system;
    context.enriched = {
      biography: await context.enrich(system.identity.biography),
      notes: await context.enrich(system.notes)
    };
    context.languagesText = system.languages.join(", ");
    context.partners = game.actors
      .filter(a => a.type === "character" && a.id !== this.document.id)
      .map(a => ({ value: a.uuid, label: a.name }));
    context.warnings = (system.warnings ?? []).map(k => `COPS.Warning.${k}`);
    return context;
  }

  /** Les langues sont saisies en une ligne séparée par des virgules. */
  _processFormData(event, form, formData) {
    const data = super._processFormData(event, form, formData);
    if ("languagesText" in data) {
      const text = data.languagesText ?? "";
      delete data.languagesText;
      foundry.utils.setProperty(data, "system.languages", text.split(",").map(s => s.trim()).filter(Boolean));
    }
    if (foundry.utils.getProperty(data, "system.partner") === "") foundry.utils.setProperty(data, "system.partner", null);
    return data;
  }
}
