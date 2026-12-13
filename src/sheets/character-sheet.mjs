/**
 * Fiche brute d'un cops.
 */
import { COPSBaseActorSheet } from "./base-actor-sheet.mjs";
import { PointsService } from "../services/points-service.mjs";

export class COPSCharacterSheet extends COPSBaseActorSheet {
  static DEFAULT_OPTIONS = {
    classes: ["cops-character"],
    actions: {
      rest: COPSCharacterSheet.#onRest,
      givePoint: COPSCharacterSheet.#onGivePoint
    }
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
    const partner = system.partner ? fromUuidSync(system.partner) : null;
    context.partner = partner ? {
      uuid: partner.uuid, name: partner.name,
      adrenaline: partner.system.adrenaline.value, seniority: partner.system.seniority.value,
      reciprocal: partner.system.partner === this.document.uuid
    } : null;
    context.givenThisRound = PointsService.givenThisRound(this.document);
    return context;
  }

  /** Le partenaire est choisi hors formulaire : lien réciproque posé par le relais MJ. */
  _onRender(context, options) {
    super._onRender(context, options);
    this.element.querySelector("[data-cops-change=partner]")?.addEventListener("change", event => {
      PointsService.setPartner(this.document, event.currentTarget.value);
    });
  }

  static #onRest() {
    return PointsService.rest(this.document);
  }

  static async #onGivePoint(event, target) {
    const uuid = this.element.querySelector(".cops-gift-target")?.value;
    const receiver = uuid ? await fromUuid(uuid) : null;
    if (!receiver) return ui.notifications.warn(game.i18n.localize("COPS.Points.NoPartner"));
    return PointsService.give(this.document, receiver, target.dataset.kind);
  }

  /** Les langues sont saisies en une ligne séparée par des virgules. */
  _processFormData(event, form, formData) {
    const data = super._processFormData(event, form, formData);
    if ("languagesText" in data) {
      const text = data.languagesText ?? "";
      delete data.languagesText;
      foundry.utils.setProperty(data, "system.languages", text.split(",").map(s => s.trim()).filter(Boolean));
    }
    return data;
  }
}
