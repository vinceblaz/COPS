/**
 * Fiche brute d'un véhicule.
 */
import { COPSBaseActorSheet } from "./base-actor-sheet.mjs";

export class COPSVehicleSheet extends COPSBaseActorSheet {
  static DEFAULT_OPTIONS = {
    classes: ["cops-vehicle"],
    position: { width: 640, height: 700 }
  };

  static COPS_TABS = {
    initial: "profile",
    tabs: [
      { id: "profile", icon: "fa-solid fa-car", label: "COPS.Tab.Profile" },
      { id: "cargo", icon: "fa-solid fa-people-group", label: "COPS.Tab.Cargo" },
      { id: "description", icon: "fa-solid fa-book", label: "COPS.Tab.Description" }
    ]
  };

  static PARTS = COPSVehicleSheet.buildParts("vehicle");

  static ITEM_TYPES = ["weapon", "gear"];

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    context.enriched = { description: await context.enrich(this.document.system.description) };
    context.occupants = this.document.system.occupants.map(o => ({
      ...o, name: fromUuidSync(o.actorUuid)?.name ?? o.actorUuid
    }));
    return context;
  }
}
