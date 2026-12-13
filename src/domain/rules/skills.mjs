/**
 * Règles de compétence indépendantes du jet (bible, chap. 6.5 et 7.2). Module pur.
 * Un niveau est un seuil : 9+ (débutant) à 2+ (expert) ; plus il est bas, meilleur il est.
 */
import { SKILL_LEVEL_BEST, SKILL_LEVEL_WORST } from "../keys.mjs";

/** Ramène un niveau dans les bornes 2..9. */
export function clampSkillLevel(level) {
  const n = Math.trunc(Number(level));
  if (!Number.isFinite(n)) return SKILL_LEVEL_WORST;
  return Math.min(SKILL_LEVEL_WORST, Math.max(SKILL_LEVEL_BEST, n));
}

/**
 * La spécialisation est-elle obligatoire à ce niveau ?
 * « Obligatoire dès le niveau 5+ » : exigée pour 5+, 4+, 3+ et 2+.
 */
export function isSpecializationRequired(level, specializationFrom) {
  if (specializationFrom === null || specializationFrom === undefined) return false;
  return clampSkillLevel(level) <= Number(specializationFrom);
}

/** Libellé de notation « Compétence [spécialisation] 7+ ». */
export function formatSkillLabel(name, specialization, level) {
  const spec = specialization ? ` [${specialization}]` : "";
  return `${name}${spec} ${clampSkillLevel(level)}+`;
}
