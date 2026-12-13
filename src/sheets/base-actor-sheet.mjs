/**
 * Socle des fiches d'acteur (ActorSheetV2 + HandlebarsApplicationMixin, sans jQuery).
 * Fiches « brutes » de la phase 1 : saisie complète, sans charte graphique.
 */
import { RollService } from "../services/roll-service.mjs";

const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ActorSheetV2 } = foundry.applications.sheets;

export const ITEM_GROUPS = ["skill", "weapon", "armor", "training", "contact", "origin", "gear", "drug"];

export class COPSBaseActorSheet extends HandlebarsApplicationMixin(ActorSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: ["cops", "cops-sheet", "cops-actor-sheet"],
    position: { width: 780, height: 760 },
    window: { resizable: true },
    form: { submitOnChange: true },
    actions: {
      createItem: COPSBaseActorSheet.#onCreateItem,
      editItem: COPSBaseActorSheet.#onEditItem,
      deleteItem: COPSBaseActorSheet.#onDeleteItem,
      rollAttribute: COPSBaseActorSheet.#onRollAttribute,
      rollSkill: COPSBaseActorSheet.#onRollSkill
    }
  };

  /** Types d'items montrés sur cette fiche. */
  static ITEM_TYPES = ITEM_GROUPS;

  /**
   * Onglets de la fiche : { initial, tabs: [{ id, icon, label }] }.
   * Chaque onglet est une PART de même identifiant, défilante (scrollable).
   * Nom volontairement distinct de TABS pour ne pas dépendre du format interne de Foundry.
   */
  static COPS_TABS = null;

  /** Construit les PARTS « header, tabs, puis un gabarit par onglet ». */
  static buildParts(folder) {
    const parts = {
      header: { template: `systems/cops/templates/sheets/${folder}/header.hbs` },
      tabs: { template: "systems/cops/templates/partials/tabs.hbs" }
    };
    for (const tab of this.COPS_TABS.tabs) {
      parts[tab.id] = { template: `systems/cops/templates/sheets/${folder}/${tab.id}.hbs`, scrollable: [""] };
    }
    return parts;
  }

  /** Descripteurs d'onglets pour le rendu ; l'onglet actif est mémorisé dans tabGroups. */
  _getCopsTabs() {
    const def = this.constructor.COPS_TABS;
    if (!def) return {};
    const group = "primary";
    if (!def.tabs.some(t => t.id === this.tabGroups[group])) this.tabGroups[group] = def.initial;
    const active = this.tabGroups[group];
    return Object.fromEntries(def.tabs.map(t => [t.id, {
      ...t, group, active: t.id === active, cssClass: t.id === active ? "active" : ""
    }]));
  }

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const actor = this.document;
    const TextEditor = foundry.applications.ux.TextEditor.implementation;
    const enrich = value => TextEditor.enrichHTML(value ?? "", { relativeTo: actor, secrets: actor.isOwner });
    const groups = {};
    for (const type of this.constructor.ITEM_TYPES) groups[type] = [];
    for (const item of actor.items) if (groups[item.type]) groups[item.type].push(item);
    for (const list of Object.values(groups)) list.sort((a, b) => a.name.localeCompare(b.name, game.i18n.lang));
    const tabs = this._getCopsTabs();
    Object.assign(context, {
      tabs,
      tabList: Object.values(tabs),
      groups: Object.fromEntries(this.constructor.ITEM_TYPES.map(type => [type, { type, label: `TYPES.Item.${type}`, list: groups[type] }])),
      actor,
      system: actor.system,
      source: actor.system._source,
      config: CONFIG.COPS,
      editable: this.isEditable,
      owner: actor.isOwner,
      isGM: game.user.isGM,
      items: groups,
      enrich
    });
    return context;
  }

  /** Chaque PART d'onglet reçoit son descripteur sous « tab ». */
  async _preparePartContext(partId, context, options) {
    const partContext = await super._preparePartContext(partId, context, options);
    partContext.tab = context.tabs?.[partId] ?? null;
    return partContext;
  }

  /** Branche les saisies directes dans les listes d'items (niveau de compétence, quantité…). */
  _onRender(context, options) {
    super._onRender(context, options);
    for (const input of this.element.querySelectorAll("[data-item-field]")) {
      input.addEventListener("change", this.#onItemFieldChange.bind(this));
    }
  }

  async #onItemFieldChange(event) {
    event.stopPropagation();
    const input = event.currentTarget;
    const item = this.document.items.get(input.closest("[data-item-id]")?.dataset.itemId);
    if (!item) return;
    const value = input.type === "checkbox" ? input.checked : (input.dataset.dtype === "Number" ? Number(input.value) : input.value);
    await item.update({ [input.dataset.itemField]: value });
  }

  static async #onCreateItem(event, target) {
    const type = target.dataset.type;
    const name = game.i18n.format("COPS.Sheet.NewItem", { type: game.i18n.localize(`TYPES.Item.${type}`) });
    const [item] = await this.document.createEmbeddedDocuments("Item", [{ name, type }]);
    item?.sheet.render(true);
  }

  static #onEditItem(event, target) {
    this.document.items.get(target.closest("[data-item-id]")?.dataset.itemId)?.sheet.render(true);
  }

  /** Jet de caractéristique pure : seuil 6+ (LdB p. 127). */
  static #onRollAttribute(event, target) {
    return RollService.rollPool({ actor: this.document, mode: "attribute", attribute: target.dataset.attribute });
  }

  /** Jet de compétence : la caractéristique associée n'est qu'une valeur par défaut (D-013). */
  static #onRollSkill(event, target) {
    const item = this.document.items.get(target.closest("[data-item-id]")?.dataset.itemId);
    if (!item) return;
    return RollService.rollPool({ actor: this.document, skillId: item.id, attribute: item.system.defaultAttribute });
  }

  static async #onDeleteItem(event, target) {
    const item = this.document.items.get(target.closest("[data-item-id]")?.dataset.itemId);
    if (!item) return;
    const ok = await foundry.applications.api.DialogV2.confirm({
      window: { title: "COPS.Sheet.DeleteItemTitle" },
      content: `<p>${game.i18n.format("COPS.Sheet.DeleteItemConfirm", { name: foundry.utils.escapeHTML(item.name) })}</p>`
    });
    if (ok) await item.delete();
  }
}
