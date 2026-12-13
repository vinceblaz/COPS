/**
 * Paramètres du monde (bible, chap. 4.8).
 * Q-001 : les règles optionnelles sont désactivées par défaut (proposition), activables par le MJ.
 */
export function registerSettings() {
  const ns = "cops";
  const world = (key, data) => game.settings.register(ns, key, {
    name: `COPS.Setting.${key}.Name`,
    hint: `COPS.Setting.${key}.Hint`,
    scope: "world",
    config: true,
    ...data
  });

  world("simplifiedCombat", { type: Boolean, default: false });
  world("massiveDamage", { type: Boolean, default: false });
  world("collateralDamage", { type: Boolean, default: false });
  world("overpenetration", { type: Boolean, default: false });
  world("npcRollVisibility", {
    type: String,
    default: "public",
    choices: {
      public: "COPS.Setting.npcRollVisibility.Public",
      gm: "COPS.Setting.npcRollVisibility.Gm"
    }
  });
  world("diceColors", { type: Boolean, default: true });

  game.settings.register(ns, "initializedVersion", {
    scope: "world",
    config: false,
    type: String,
    default: ""
  });
}
