/**
 * C.O.P.S. (non officiel) — point d'entrée du système Foundry VTT.
 * Œuvre de fan non officielle, non approuvée par l'éditeur ni par les auteurs.
 */
import { COPS } from "./config.mjs";
import { registerSettings } from "./settings.mjs";
import { COPSActor } from "./documents/actor.mjs";
import { COPSItem } from "./documents/item.mjs";
import { COPSCharacterData } from "./data/actor-character.mjs";
import { COPSNpcData } from "./data/actor-npc.mjs";
import { COPSVehicleData } from "./data/actor-vehicle.mjs";
import { ITEM_MODELS } from "./data/items.mjs";
import { COPSCharacterSheet } from "./sheets/character-sheet.mjs";
import { COPSNpcSheet } from "./sheets/npc-sheet.mjs";
import { COPSVehicleSheet } from "./sheets/vehicle-sheet.mjs";
import { COPSItemSheet } from "./sheets/item-sheet.mjs";
import { RelayService, registerCoreRelayActions } from "./relay/relay-service.mjs";
import { COPSInitializer } from "./init/initializer.mjs";
import { COPSPoolRoll } from "./dice/pool-roll.mjs";
import { RollService } from "./services/roll-service.mjs";
import { registerChatListeners } from "./chat/chat-listeners.mjs";
import { PointsService } from "./services/points-service.mjs";

const TEMPLATES = [
  "systems/cops/templates/partials/item-list.hbs",
  "systems/cops/templates/partials/attributes.hbs",
  "systems/cops/templates/partials/tabs.hbs",
  "systems/cops/templates/sheets/items/skill.hbs",
  "systems/cops/templates/sheets/items/weapon.hbs",
  "systems/cops/templates/sheets/items/armor.hbs",
  "systems/cops/templates/sheets/items/training.hbs",
  "systems/cops/templates/sheets/items/contact.hbs",
  "systems/cops/templates/sheets/items/origin.hbs",
  "systems/cops/templates/sheets/items/gear.hbs",
  "systems/cops/templates/sheets/items/drug.hbs",
  "systems/cops/templates/chat/init-report.hbs",
  "systems/cops/templates/chat/pool-roll.hbs",
  "systems/cops/templates/dialogs/pool-roll.hbs"
];

Hooks.once("init", () => {
  console.log("COPS | Initialisation du système C.O.P.S. (non officiel)");
  CONFIG.COPS = COPS;

  CONFIG.Actor.documentClass = COPSActor;
  CONFIG.Item.documentClass = COPSItem;
  CONFIG.Actor.dataModels = {
    character: COPSCharacterData,
    npc: COPSNpcData,
    vehicle: COPSVehicleData
  };
  CONFIG.Item.dataModels = { ...ITEM_MODELS };
  CONFIG.Actor.trackableAttributes = {
    character: { bar: ["hitPoints", "adrenaline", "seniority"], value: [] },
    npc: { bar: ["hitPoints", "adrenaline"], value: [] },
    vehicle: { bar: ["structure"], value: [] }
  };

  registerSettings();

  CONFIG.Dice.rolls.push(COPSPoolRoll);
  registerChatListeners();

  const { DocumentSheetConfig } = foundry.applications.apps;
  DocumentSheetConfig.registerSheet(Actor, "cops", COPSCharacterSheet, { types: ["character"], makeDefault: true, label: "COPS.Sheet.Character" });
  DocumentSheetConfig.registerSheet(Actor, "cops", COPSNpcSheet, { types: ["npc"], makeDefault: true, label: "COPS.Sheet.Npc" });
  DocumentSheetConfig.registerSheet(Actor, "cops", COPSVehicleSheet, { types: ["vehicle"], makeDefault: true, label: "COPS.Sheet.Vehicle" });
  DocumentSheetConfig.registerSheet(Item, "cops", COPSItemSheet, { makeDefault: true, label: "COPS.Sheet.Item" });

  foundry.applications.handlebars.loadTemplates(TEMPLATES);

  game.cops = {
    config: COPS,
    relay: RelayService,
    initialize: () => COPSInitializer.run(),
    /**
     * Jet de réserve depuis une macro : game.cops.roll({ actor, skillId, attribute, difficulty, mode }).
     * Sans acteur : jeton contrôlé, personnage de l'utilisateur, ou choix parmi ses acteurs.
     */
    roll: async (options = {}) => {
      const actor = options.actor ?? await RollService.pickActor();
      if (!actor) return null;
      return RollService.rollPool({ ...options, actor });
    },
    points: PointsService,
    /** Recette du relais : un joueur demande au MJ un message de contrôle. */
    ping: () => RelayService.dispatch("ping", {})
  };
});

Hooks.once("setup", () => {
  registerCoreRelayActions();
  PointsService.registerRelayActions();
});

Hooks.once("ready", async () => {
  RelayService.init();
  await COPSInitializer.onReady();
});
