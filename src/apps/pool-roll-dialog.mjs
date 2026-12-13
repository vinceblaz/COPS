/**
 * Boîte de jet (bible, chap. 7.4 et 7.5) : choix de la caractéristique (D-013), de la compétence,
 * difficulté, modificateurs libres par famille (dés, seuil, difficulté), dés bleus et noirs,
 * modificateurs automatiques décochables (P2), aperçu en direct et visibilité.
 */
import { preparePool, formatNotation } from "../domain/dice/pool.mjs";
import { ATTRIBUTE_KEYS } from "../domain/keys.mjs";

export class COPSPoolRollDialog {
  /**
   * Ouvre la boîte et renvoie les entrées du jet, ou null si annulé.
   * options : { actor, skillId, attribute, mode: "skill"|"attribute"|"direct", threshold, dice,
   *             difficulty, label, opposition: { againstName, melee } }
   */
  static async prompt(options = {}) {
    const actor = options.actor;
    const skills = actor.items.filter(i => i.type === "skill")
      .sort((a, b) => a.name.localeCompare(b.name, game.i18n.lang))
      .map(i => ({
        id: i.id,
        label: i.skillLabel,
        name: i.system.specialization ? `${i.name} [${i.system.specialization}]` : i.name,
        level: i.system.level,
        specializationFrom: i.system.specializationFrom,
        defaultAttribute: i.system.defaultAttribute
      }));
    const direct = options.mode === "direct";
    const selected = direct ? "direct" : (options.mode === "attribute" ? "attribute" : (options.skillId ?? "none"));
    const skill = skills.find(s => s.id === selected);
    const attribute = options.attribute ?? skill?.defaultAttribute ?? "coordination";
    const autoMods = COPSPoolRollDialog.#autoModifiers(actor);
    const defaultRollMode = actor.type === "npc" && game.settings.get("cops", "npcRollVisibility") === "gm"
      ? CONST.DICE_ROLL_MODES.PRIVATE
      : COPSPoolRollDialog.#coreRollMode();

    const context = {
      actor,
      direct,
      directThreshold: options.threshold ?? 7,
      directDice: options.dice ?? 2,
      label: options.label ?? "",
      attributes: ATTRIBUTE_KEYS.map(k => ({
        key: k,
        label: `${game.i18n.localize(CONFIG.COPS.attributes[k])} (${actor.system.attributes[k].value})`,
        selected: k === attribute
      })),
      skills,
      selected,
      difficulty: options.difficulty ?? 1,
      autoMods,
      opposition: options.opposition ?? null,
      rollModes: COPSPoolRollDialog.#rollModes(),
      rollMode: defaultRollMode
    };
    const content = await foundry.applications.handlebars.renderTemplate("systems/cops/templates/dialogs/pool-roll.hbs", context);

    return foundry.applications.api.DialogV2.wait({
      window: { title: game.i18n.format("COPS.Roll.DialogTitle", { name: actor.name }), icon: "fa-solid fa-dice-d10" },
      classes: ["cops", "cops-roll-dialog"],
      position: { width: 480 },
      content,
      rejectClose: false,
      buttons: [
        {
          action: "roll", label: "COPS.Roll.Roll", icon: "fa-solid fa-dice-d10", default: true,
          callback: (event, button) => COPSPoolRollDialog.#readForm(button.form, actor, skills, autoMods, options)
        },
        { action: "cancel", label: "COPS.Roll.Cancel", icon: "fa-solid fa-xmark" }
      ],
      render: (event, dialog) => {
        const form = dialog.element.querySelector("form") ?? dialog.element;
        const update = () => COPSPoolRollDialog.#preview(form, actor, skills, autoMods, options);
        form.addEventListener("change", update);
        form.addEventListener("input", update);
        update();
      }
    });
  }

  /** Modes de visibilité proposés (CONFIG.Dice.rollModes, avec repli sur les constantes). */
  static #rollModes() {
    const modes = CONFIG.Dice.rollModes;
    if (modes && Object.keys(modes).length) return Object.fromEntries(Object.entries(modes).map(([k, v]) => [k, v?.label ?? v]));
    return Object.fromEntries(Object.values(CONST.DICE_ROLL_MODES).map(k => [k, k]));
  }

  static #coreRollMode() {
    try { return game.settings.get("core", "rollMode"); } catch { return CONST.DICE_ROLL_MODES.PUBLIC; }
  }

  /** Modificateurs automatiques connus à ce stade : blessure grave (moins de la moitié des PV, −1 dé). */
  static #autoModifiers(actor) {
    const mods = [];
    if (actor.system.belowHalf) mods.push({ id: "wounded", label: "COPS.Roll.Auto.Wounded", dice: -1, threshold: 0, difficulty: 0 });
    return mods;
  }

  static #values(form) {
    return new foundry.applications.ux.FormDataExtended(form).object;
  }

  /** Construit les entrées du moteur à partir du formulaire. */
  static #buildInput(data, actor, skills, autoMods, options) {
    const num = v => (Number.isFinite(Number(v)) ? Math.trunc(Number(v)) : 0);
    const mods = { dice: num(data.modDice), threshold: num(data.modThreshold), difficulty: num(data.modDifficulty) };
    const applied = [];
    for (const m of autoMods) {
      if (!data[`auto.${m.id}`] && !foundry.utils.getProperty(data, `auto.${m.id}`)) continue;
      mods.dice += m.dice; mods.threshold += m.threshold; mods.difficulty += m.difficulty;
      applied.push(m);
    }
    const choice = data.skill;
    const skill = skills.find(s => s.id === choice) ?? null;
    let input;
    if (choice === "direct") {
      input = { mode: "direct", threshold: num(data.directThreshold), attribute: num(data.directDice) };
    } else if (choice === "attribute") {
      input = { mode: "attribute", attribute: actor.system.attributes[data.attribute]?.value ?? 0 };
    } else {
      input = {
        mode: "skill",
        skill: skill ? { level: skill.level, specializationFrom: skill.specializationFrom } : null,
        outsideSpecialization: !!data.outsideSpecialization,
        attribute: actor.system.attributes[data.attribute]?.value ?? 0
      };
    }
    Object.assign(input, {
      difficulty: Math.max(1, num(data.difficulty) || 1),
      mods,
      blueDice: Math.max(0, num(data.blueDice)),
      blackDice: Math.max(0, num(data.blackDice))
    });
    const attributeLabel = choice === "direct"
      ? game.i18n.localize("COPS.Roll.DirectDice")
      : game.i18n.localize(CONFIG.COPS.attributes[data.attribute]);
    return { input, skill, applied, attributeLabel };
  }

  static #notation(built, prepared) {
    const { input, skill, attributeLabel } = built;
    const skillLabel = input.mode === "skill" && skill && prepared.threshold.reason === "skill" ? skill.name : null;
    return formatNotation({ skillLabel, threshold: prepared.threshold.final, attributeLabel, difficulty: prepared.difficulty });
  }

  static #preview(form, actor, skills, autoMods, options) {
    const data = COPSPoolRollDialog.#values(form);
    const skill = skills.find(s => s.id === data.skill);
    const spec = form.querySelector("[name=outsideSpecialization]");
    if (spec) {
      const relevant = !!skill && skill.specializationFrom !== null && skill.level <= skill.specializationFrom;
      spec.disabled = !relevant;
      if (!relevant) spec.checked = false;
    }
    const attr = form.querySelector("[name=attribute]");
    if (attr) attr.disabled = data.skill === "direct";
    const built = COPSPoolRollDialog.#buildInput(COPSPoolRollDialog.#values(form), actor, skills, autoMods, options);
    const prepared = preparePool(built.input);
    const out = form.querySelector(".cops-roll-preview");
    if (!out) return;
    const reason = game.i18n.localize(`COPS.Roll.Reason.${prepared.threshold.reason}`);
    out.innerHTML = `<strong>${foundry.utils.escapeHTML(COPSPoolRollDialog.#notation(built, prepared))}</strong><br>`
      + game.i18n.format("COPS.Roll.PreviewLine", {
        white: prepared.dice.white, blue: prepared.dice.blue, black: prepared.dice.black,
        threshold: prepared.threshold.final, difficulty: prepared.difficulty
      })
      + ` <span class="cops-muted">(${reason}${prepared.threshold.explode ? "" : ", " + game.i18n.localize("COPS.Roll.NoExplosion")})</span>`
      + (prepared.noChance ? `<br><span class="cops-warning">${game.i18n.localize("COPS.Roll.NoChance")}</span>` : "");
  }

  static #readForm(form, actor, skills, autoMods, options) {
    const data = COPSPoolRollDialog.#values(form);
    const built = COPSPoolRollDialog.#buildInput(data, actor, skills, autoMods, options);
    const prepared = preparePool(built.input);
    return {
      input: built.input,
      rollMode: data.rollMode,
      melee: !!data.melee,
      meta: {
        notation: COPSPoolRollDialog.#notation(built, prepared),
        label: options.label || (built.skill?.name ?? (data.skill === "attribute" ? built.attributeLabel : game.i18n.localize("COPS.Roll.NoSkill"))),
        attribute: data.skill === "direct" ? null : data.attribute,
        skillId: built.skill?.id ?? null,
        autoMods: built.applied.map(m => m.label),
        reason: prepared.threshold.reason
      }
    };
  }
}
