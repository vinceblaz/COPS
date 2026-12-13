/**
 * Boîte de jet (bible, chap. 7.4 et 7.5) : choix de la caractéristique (D-013), de la compétence,
 * difficulté, modificateurs libres par famille (dés, seuil, difficulté), dés bleus et noirs,
 * modificateurs automatiques décochables (P2), aperçu en direct et visibilité.
 */
import { preparePool, formatNotation } from "../domain/dice/pool.mjs";
import { ATTRIBUTE_KEYS } from "../domain/keys.mjs";
import { visibilityChoices, defaultVisibility } from "../dice/message-modes.mjs";
import { adrenalineAllowance, leaderDicePenalty, givenInRound, roundKey } from "../domain/rules/points.mjs";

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
        defaultAttribute: i.system.defaultAttribute,
        adrenalineAllowed: i.system.adrenalineAllowed
      }));
    const direct = options.mode === "direct";
    const selected = direct ? "direct" : (options.mode === "attribute" ? "attribute" : (options.skillId ?? "none"));
    const skill = skills.find(s => s.id === selected);
    const attribute = options.attribute ?? skill?.defaultAttribute ?? "coordination";
    const autoMods = COPSPoolRollDialog.#autoModifiers(actor);
    const defaultRollMode = defaultVisibility({
      gmOnly: actor.type === "npc" && game.settings.get("cops", "npcRollVisibility") === "gm"
    });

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
      adrenaline: { available: actor.system.adrenaline?.value ?? 0, perRoll: COPSPoolRollDialog.adrenalinePerRoll(actor) },
      opposition: options.opposition ?? null,
      rollModes: visibilityChoices(),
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

  /** Points d'adrénaline utilisables par jet : 1 (la capacité « Hyper réactif » le relèvera en phase 8). */
  static adrenalinePerRoll(actor) {
    return Math.max(1, Number(actor.getFlag("cops", "adrenalinePerRoll")) || 1);
  }

  /**
   * Modificateurs automatiques (décochables, P2) :
   * - moins de la moitié des PV : −1 dé ;
   * - chef de groupe : −1 dé par point donné pendant le tour de combat courant (LdB p. 145).
   */
  static #autoModifiers(actor) {
    const mods = [];
    if (actor.system.belowHalf) mods.push({ id: "wounded", label: "COPS.Roll.Auto.Wounded", dice: -1, threshold: 0, difficulty: 0 });
    if (actor.system.teamLeader) {
      const given = givenInRound(actor.getFlag("cops", "gifts"), roundKey(game.combat)) ?? 0;
      if (given > 0) mods.push({ id: "leader", label: game.i18n.format("COPS.Roll.Auto.Leader", { n: given }), dice: leaderDicePenalty(given), threshold: 0, difficulty: 0 });
    }
    return mods;
  }

  /** Adrénaline autorisée pour le choix courant de la boîte. */
  static #allowance(data, actor, skills) {
    const skill = skills.find(s => s.id === data.skill);
    const mode = ["attribute", "direct"].includes(data.skill) ? data.skill : "skill";
    return adrenalineAllowance({
      available: actor.system.adrenaline?.value ?? 0,
      perRoll: COPSPoolRollDialog.adrenalinePerRoll(actor),
      mode,
      skillAllowed: skill ? skill.adrenalineAllowed : true
    });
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
    const allowance = COPSPoolRollDialog.#allowance(data, actor, skills);
    const adrenalineSpent = allowance.allowed ? Math.min(allowance.max, Math.max(0, num(data.adrenaline))) : 0;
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
      blackDice: Math.max(0, num(data.blackDice)),
      adrenalineSpent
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
    const adr = form.querySelector("[name=adrenaline]");
    if (adr) {
      const allowance = COPSPoolRollDialog.#allowance(data, actor, skills);
      adr.disabled = !allowance.allowed;
      adr.max = String(allowance.max);
      if (!allowance.allowed) adr.value = "0";
      else if (Number(adr.value) > allowance.max) adr.value = String(allowance.max);
      const why = form.querySelector(".cops-adrenaline-reason");
      if (why) why.textContent = allowance.reason ? game.i18n.localize(`COPS.Roll.Adrenaline.${allowance.reason}`) : "";
    }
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
        adrenalineSpent: built.input.adrenalineSpent,
        reason: prepared.threshold.reason
      }
    };
  }
}
