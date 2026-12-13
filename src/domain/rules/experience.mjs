/**
 * Points d'expérience : Expérience totale = Expérience actuelle + Expérience dépensée.
 * La totale est la référence (tout ce qui a été gagné) ; la dépensée n'est jamais saisie à la main.
 * Module pur.
 */
const int = v => (Number.isFinite(Number(v)) ? Math.trunc(Number(v)) : 0);

/**
 * Recalcule les champs non saisis.
 * current : { xp, xpSpent, xpTotal } (valeurs avant modification)
 * changes : { xp?, xpTotal? } (valeur saisie)
 * - l'actuelle est modifiée : dépensée = totale − actuelle (ex. 50/0/50, actuelle 30 → dépensée 20) ;
 *   si l'actuelle dépasse la totale, la totale monte à l'actuelle et la dépensée est conservée à 0 au minimum ;
 * - la totale est modifiée : actuelle = totale − dépensée (gain d'expérience) ; une totale
 *   inférieure à la dépensée est ramenée à la dépensée ;
 * - sans saisie : remise en cohérence, totale = actuelle + dépensée.
 */
export function reconcileExperience(current = {}, changes = {}) {
  const spent = Math.max(0, int(current.xpSpent));
  const total = Math.max(0, int(current.xpTotal));
  if ("xp" in changes) {
    const xp = Math.max(0, int(changes.xp));
    const xpSpent = Math.max(0, total - xp);
    return { xp, xpSpent, xpTotal: xp + xpSpent };
  }
  if ("xpTotal" in changes) {
    const xpTotal = Math.max(spent, int(changes.xpTotal));
    return { xp: xpTotal - spent, xpSpent: spent, xpTotal };
  }
  const xp = Math.max(0, int(current.xp));
  return { xp, xpSpent: spent, xpTotal: xp + spent };
}
