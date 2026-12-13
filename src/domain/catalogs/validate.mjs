/**
 * Contrôle des catalogues sources (data/catalogs). Module pur.
 * Renvoie une liste d'erreurs lisibles ; une liste vide signifie « catalogue valide ».
 */
import { ATTRIBUTE_KEYS, SKILL_KEYS } from "../keys.mjs";

export function validateSkillCatalog(catalog) {
  const errors = [];
  const items = Array.isArray(catalog?.items) ? catalog.items : [];
  const seen = new Set();
  for (const [i, s] of items.entries()) {
    const where = `items[${i}] (${s?.key ?? "?"})`;
    if (!SKILL_KEYS.includes(s?.key)) errors.push(`${where} : clé inconnue`);
    if (s?.seedKey !== `skill.${s?.key}`) errors.push(`${where} : seedKey attendu skill.${s?.key}`);
    if (seen.has(s?.key)) errors.push(`${where} : clé en double`);
    seen.add(s?.key);
    if (!ATTRIBUTE_KEYS.includes(s?.defaultAttribute)) errors.push(`${where} : caractéristique associée inconnue`);
    const from = s?.specializationFrom;
    if (from !== null && !(Number.isInteger(from) && from >= 2 && from <= 9)) errors.push(`${where} : specializationFrom hors bornes`);
    if (from !== null && (!Array.isArray(s?.specializationOptions) || s.specializationOptions.length === 0)) {
      errors.push(`${where} : spécialisations attendues`);
    }
    if (typeof s?.adrenalineAllowed !== "boolean") errors.push(`${where} : adrenalineAllowed doit être un booléen`);
    if (typeof s?.name !== "string" || !s.name) errors.push(`${where} : nom manquant`);
  }
  for (const key of SKILL_KEYS) if (!seen.has(key)) errors.push(`compétence manquante : ${key}`);
  return errors;
}
