/**
 * Visibilité des messages de jet.
 * Foundry v14 remplace l'option « rollMode » de Roll#toMessage par « messageMode »
 * (clés de CONFIG.ChatMessage.modes). L'ancien mécanisme n'est utilisé qu'en repli.
 */

function modernModes() {
  const modes = CONFIG.ChatMessage?.modes;
  return modes && Object.keys(modes).length ? modes : null;
}

function readSetting(key) {
  try { return game.settings.get("core", key); } catch { return undefined; }
}

/** Choix proposés dans la boîte de jet : { clé: libellé }. */
export function visibilityChoices() {
  const modes = modernModes();
  if (modes) return Object.fromEntries(Object.entries(modes).map(([k, v]) => [k, v?.label ?? k]));
  const legacy = CONFIG.Dice.rollModes ?? {};
  return Object.fromEntries(Object.entries(legacy).map(([k, v]) => [k, v?.label ?? v]));
}

/** Visibilité par défaut ; gmOnly : jet réservé au MJ (PNJ selon le réglage du monde). */
export function defaultVisibility({ gmOnly = false } = {}) {
  const choices = Object.keys(visibilityChoices());
  if (gmOnly) {
    return choices.find(k => /^gm/i.test(k)) ?? choices.find(k => /private|gm/i.test(k)) ?? choices[0];
  }
  const current = modernModes() ? readSetting("messageMode") : readSetting("rollMode");
  return choices.includes(current) ? current : choices[0];
}

/** Options à passer à Roll#toMessage pour la visibilité choisie. */
export function toMessageOptions(mode) {
  return modernModes() ? { messageMode: mode } : { rollMode: mode };
}
