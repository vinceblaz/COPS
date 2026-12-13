/**
 * Valeurs dérivées des acteurs (bible, chap. 6.2 à 6.4 ; LdB p. 121). Module pur.
 */

/** PV max d'un cops : 20 + Carrure × 3 + bonus. */
export function characterMaxHitPoints(build, bonus = 0) {
  return 20 + toInt(build) * 3 + toInt(bonus);
}

/** PV max par défaut d'un PNJ : 10 + Carrure × 3. */
export function npcMaxHitPoints(build) {
  return 10 + toInt(build) * 3;
}

/** Nombre de langues parlées : le plus haut de l'Éducation et du Charme (dont l'anglais). */
export function maxLanguages(education, charm) {
  return Math.max(toInt(education), toInt(charm));
}

/** Vrai quand le personnage a moins de la moitié de ses PV (malus de −1 dé, phase 4). */
export function isBelowHalfHitPoints(value, max) {
  return toInt(max) > 0 && toInt(value) < toInt(max) / 2;
}

/**
 * Avertissements de la fiche de cops (jamais bloquants, D-014).
 * Renvoie une liste de clés i18n sous COPS.Warning.
 */
export function characterWarnings({ adrenalineMax = 0, seniorityMax = 0, languagesCount = 0, education = 0, charm = 0 } = {}) {
  const warnings = [];
  if (toInt(adrenalineMax) + toInt(seniorityMax) > 5) warnings.push("PointsCap");
  if (toInt(languagesCount) > maxLanguages(education, charm)) warnings.push("TooManyLanguages");
  return warnings;
}

function toInt(v) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : 0;
}
