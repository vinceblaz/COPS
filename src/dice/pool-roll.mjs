/**
 * COPSPoolRoll : jet de réserve de d10 (bible, chap. 7 ; D-011).
 * Formule : un terme par couleur, « {n}d10x10cs>={seuil}[white|blue|black] ».
 * Le total du jet est le nombre de réussites calculé par la logique pure (dés bleus comptés double).
 * Les entrées et l'issue sont stockées dans options.cops, pour sérialiser et réhydrater les cartes.
 */
import { preparePool, buildFormula, countSuccesses, resolveOutcome } from "../domain/dice/pool.mjs";

const COLORS = ["white", "blue", "black"];
const APPEARANCE = {
  blue: { colorset: "custom", background: "#1f4fa0", foreground: "#ffffff", edge: "#1f4fa0", outline: "#0b2550" },
  black: { colorset: "custom", background: "#111111", foreground: "#ffffff", edge: "#111111", outline: "#000000" }
};

export class COPSPoolRoll extends Roll {
  static CHAT_TEMPLATE = "systems/cops/templates/chat/pool-roll.hbs";

  /**
   * Crée un jet à partir des entrées du moteur (voir preparePool).
   * @param {object} input  { mode, skill, outsideSpecialization, threshold, attribute, difficulty, mods, blueDice, blackDice, ... }
   * @param {object} meta   données d'affichage (notation, libellés, acteur…)
   */
  static fromInput(input, meta = {}) {
    const prepared = preparePool(input);
    const roll = new this(buildFormula(prepared), {}, { cops: { input, prepared, meta } });
    roll.#applyAppearance();
    return roll;
  }

  get cops() {
    return this.options.cops ?? {};
  }

  /** Couleurs Dice So Nice (facultatif, Q-005) : dés bleus et noirs distingués. */
  #applyAppearance() {
    const enabled = game.settings.get("cops", "diceColors") && game.modules.get("dice-so-nice")?.active;
    if (!enabled) return;
    for (const term of this.terms) {
      const color = term.flavor;
      if (APPEARANCE[color]) term.options.appearance = { ...APPEARANCE[color] };
    }
  }

  /** Résultats par couleur, chaque dé marqué « original » (lancé au départ) ou relance d'un 10. */
  get diceByColor() {
    const out = { white: [], blue: [], black: [] };
    for (const term of this.dice) {
      const color = COLORS.includes(term.flavor) ? term.flavor : "white";
      term.results.forEach((r, i) => {
        if (r.discarded || r.active === false) return;
        out[color].push({ result: r.result, original: i < term.number });
      });
    }
    return out;
  }

  /** Le total est le nombre de réussites selon les règles du livre. */
  _evaluateTotal() {
    const prepared = this.cops.prepared;
    if (!prepared) return super._evaluateTotal();
    const { successes, crashTests } = countSuccesses(this.diceByColor, prepared.threshold.final);
    const outcome = resolveOutcome(successes, prepared.difficulty);
    this.options.cops.outcome = { successes, crashTests, ...outcome };
    return successes;
  }

  get outcome() {
    return this.cops.outcome ?? null;
  }

  /** Contexte d'affichage de la carte. */
  async _prepareChatContext() {
    const { prepared, meta, outcome } = this.cops;
    const threshold = prepared.threshold.final;
    const dice = [];
    for (const [color, list] of Object.entries(this.diceByColor)) {
      for (const d of list) {
        const success = d.result >= threshold;
        dice.push({
          color, result: d.result, reroll: !d.original,
          success, value: success ? (color === "blue" && d.original ? 2 : 1) : 0,
          exploded: d.result === 10 && prepared.threshold.explode
        });
      }
    }
    return { prepared, meta, outcome, dice, formula: this.formula, threshold };
  }

  async render({ template, isPrivate = false } = {}) {
    if (!this._evaluated) await this.evaluate();
    const context = isPrivate ? { isPrivate: true, meta: this.cops.meta } : await this._prepareChatContext();
    return foundry.applications.handlebars.renderTemplate(template ?? this.constructor.CHAT_TEMPLATE, context);
  }
}
