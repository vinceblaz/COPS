/**
 * Séquence d'initialisation (bible, chap. 4.5 et 18 ; D-017 de The Troubleshooters).
 * Le dossier packs/ reste vide : les compendiums sont créés dans le monde à partir de data/catalogs,
 * de façon idempotente (flags.cops.seedKey / seedVersion).
 */
import { planSeed, needsInitialization } from "../domain/init/plan.mjs";
import { COPS } from "../config.mjs";

export const INIT_MACRO_FLAG = "initMacro";

/**
 * Macros du système créées dans le monde (une seule fois, repérées par flags.cops.macro).
 * La macro de jet est visible des joueurs (droit « Observateur ») pour qu'ils puissent l'exécuter.
 */
export const SYSTEM_MACROS = [
  { key: "initialize", name: "COPS.Init.MacroName", img: "icons/svg/book.svg", command: "game.cops.initialize();", playerVisible: false },
  { key: "roll", name: "COPS.Macro.Roll", img: "icons/svg/d10-grey.svg", command: "// Jet de réserve : jeton sélectionné ou personnage de l'utilisateur.\n// Options : { skillId, attribute, difficulty, mode: \"attribute\" }\ngame.cops.roll({ difficulty: 1 });", playerVisible: true }
];

export class COPSInitializer {
  static get systemVersion() {
    return game.system.version;
  }

  /** Au chargement : crée la macro si besoin et rappelle l'initialisation au MJ. */
  static async onReady() {
    if (!game.user.isGM || game.user !== game.users.activeGM) return;
    await COPSInitializer.ensureMacro();
    const done = game.settings.get("cops", "initializedVersion");
    if (needsInitialization(done, COPSInitializer.systemVersion)) {
      ui.notifications.info(game.i18n.format("COPS.Init.Reminder", { version: COPSInitializer.systemVersion }), { permanent: true });
    }
  }

  /** Crée les macros du système absentes du monde (idempotent). */
  static async ensureMacro() {
    const created = [];
    for (const def of SYSTEM_MACROS) {
      const exists = game.macros.find(m => m.getFlag("cops", "macro") === def.key
        || (def.key === "initialize" && m.getFlag("cops", INIT_MACRO_FLAG)));
      if (exists) continue;
      const ownership = { default: def.playerVisible ? CONST.DOCUMENT_OWNERSHIP_LEVELS.OBSERVER : CONST.DOCUMENT_OWNERSHIP_LEVELS.NONE };
      created.push(await Macro.create({
        name: game.i18n.localize(def.name),
        type: "script",
        img: def.img,
        command: def.command,
        ownership,
        flags: { cops: { macro: def.key, [INIT_MACRO_FLAG]: def.key === "initialize" } }
      }));
    }
    return created;
  }

  /** Lance l'initialisation complète et envoie le rapport en message privé au MJ. */
  static async run() {
    if (!game.user.isGM) {
      ui.notifications.warn(game.i18n.localize("COPS.Init.GMOnly"));
      return null;
    }
    const version = COPSInitializer.systemVersion;
    await COPSInitializer.ensureMacro();
    const report = [];
    for (const [id, def] of Object.entries(COPS.catalogs)) {
      try {
        report.push(await COPSInitializer.#seedCatalog(id, def, version));
      } catch (err) {
        console.error(`COPS | initialisation ${id}`, err);
        report.push({ id, label: game.i18n.localize(def.label), error: err.message });
      }
    }
    const failed = report.some(r => r.error);
    if (!failed) await game.settings.set("cops", "initializedVersion", version);
    await ChatMessage.create({
      content: await foundry.applications.handlebars.renderTemplate("systems/cops/templates/chat/init-report.hbs", { version, report, failed }),
      whisper: ChatMessage.getWhisperRecipients("GM").map(u => u.id),
      speaker: { alias: "C.O.P.S." }
    });
    ui.notifications[failed ? "error" : "info"](game.i18n.localize(failed ? "COPS.Init.Failed" : "COPS.Init.Done"));
    return report;
  }

  static async #loadCatalog(file) {
    const response = await fetch(`systems/cops/data/catalogs/${file}`);
    if (!response.ok) throw new Error(`${file} : ${response.status}`);
    return response.json();
  }

  static async #ensurePack(def) {
    const id = `world.${def.pack}`;
    let pack = game.packs.get(id);
    if (!pack) {
      pack = await foundry.documents.collections.CompendiumCollection.createCompendium({
        type: def.documentName,
        label: game.i18n.localize(def.label),
        name: def.pack,
        package: "world"
      });
    }
    return pack;
  }

  static async #seedCatalog(id, def, version) {
    const catalog = await COPSInitializer.#loadCatalog(def.file);
    const pack = await COPSInitializer.#ensurePack(def);
    const wasLocked = pack.locked;
    if (wasLocked) await pack.configure({ locked: false });

    const index = await pack.getIndex({ fields: ["flags.cops.seedKey", "flags.cops.seedVersion"] });
    const existing = index.map(e => ({
      id: e._id,
      seedKey: foundry.utils.getProperty(e, "flags.cops.seedKey"),
      seedVersion: foundry.utils.getProperty(e, "flags.cops.seedVersion")
    }));
    const plan = planSeed(existing, catalog.items, version);
    const toData = entry => COPSInitializer.#toDocumentData(def, entry, version);

    const DocumentClass = getDocumentClass(def.documentName);
    if (plan.create.length) await DocumentClass.createDocuments(plan.create.map(toData), { pack: pack.collection });
    if (plan.update.length) {
      await DocumentClass.updateDocuments(plan.update.map(u => ({ _id: u.id, ...toData(u.entry) })), { pack: pack.collection });
    }
    if (wasLocked) await pack.configure({ locked: true });
    return {
      id,
      label: pack.metadata.label,
      created: plan.create.length,
      updated: plan.update.length,
      unchanged: plan.unchanged.length,
      orphans: plan.orphans.length,
      duplicates: plan.duplicates.length
    };
  }

  /** Transforme une entrée de catalogue en données de document. */
  static #toDocumentData(def, entry, version) {
    const flags = { cops: { seedKey: entry.seedKey, seedVersion: version } };
    if (def.type === "skill") {
      return {
        name: entry.name,
        type: "skill",
        img: "icons/svg/book.svg",
        flags,
        system: {
          key: entry.key,
          level: 9,
          defaultAttribute: entry.defaultAttribute,
          specializationFrom: entry.specializationFrom,
          specializationOptions: entry.specializationOptions ?? [],
          adrenalineAllowed: entry.adrenalineAllowed,
          capKey: entry.capKey ?? "",
          description: entry.description ?? "",
          source: entry.source ?? ""
        }
      };
    }
    throw new Error(`Type de catalogue non pris en charge : ${def.type}`);
  }
}
