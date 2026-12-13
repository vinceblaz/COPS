/**
 * Fiche brute commune à tous les types d'items : un gabarit par type, inséré dans un cadre commun.
 */
const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ItemSheetV2 } = foundry.applications.sheets;

export class COPSItemSheet extends HandlebarsApplicationMixin(ItemSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: ["cops", "cops-sheet", "cops-item-sheet"],
    position: { width: 560, height: 640 },
    window: { resizable: true },
    form: { submitOnChange: true }
  };

  static PARTS = {
    main: { template: "systems/cops/templates/sheets/item-sheet.hbs", scrollable: [""] }
  };

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const item = this.document;
    const TextEditor = foundry.applications.ux.TextEditor.implementation;
    Object.assign(context, {
      item,
      system: item.system,
      source: item.system._source,
      config: CONFIG.COPS,
      editable: this.isEditable,
      typePartial: `systems/cops/templates/sheets/items/${item.type}.hbs`,
      enrichedDescription: await TextEditor.enrichHTML(item.system.description ?? "", { relativeTo: item, secrets: item.isOwner }),
      listsText: {
        specializationOptions: (item.system.specializationOptions ?? []).join(", "),
        chosenAbilities: (item.system.chosenAbilities ?? []).join(", ")
      },
      levels: Object.fromEntries([9, 8, 7, 6, 5, 4, 3, 2].map(n => [n, `${n}+`])),
      jsonFields: ["prerequisites", "stackable", "bonus", "contacts", "skillPoints"]
        .filter(k => k in item.system)
        .map(k => ({ key: k, text: JSON.stringify(item.system._source[k] ?? {}, null, 2) }))
    });
    return context;
  }

  /** Listes en texte (« a, b, c ») et champs structurés en JSON, en attendant les éditeurs dédiés. */
  _processFormData(event, form, formData) {
    const data = super._processFormData(event, form, formData);
    for (const key of ["specializationOptions", "chosenAbilities"]) {
      const path = `listsText.${key}`;
      const text = foundry.utils.getProperty(data, path);
      if (text !== undefined) foundry.utils.setProperty(data, `system.${key}`, String(text).split(",").map(s => s.trim()).filter(Boolean));
    }
    delete data.listsText;
    if (data.json) {
      for (const [key, text] of Object.entries(data.json)) {
        try {
          foundry.utils.setProperty(data, `system.${key}`, JSON.parse(text || "{}"));
        } catch (err) {
          ui.notifications.error(game.i18n.format("COPS.Sheet.InvalidJson", { field: key }));
        }
      }
      delete data.json;
    }
    if (foundry.utils.getProperty(data, "system.specializationFrom") === "") foundry.utils.setProperty(data, "system.specializationFrom", null);
    return data;
  }
}
