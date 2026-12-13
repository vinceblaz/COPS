/**
 * CONFIG.COPS : clés de référence et libellés i18n (bible, chap. 4.4 et 5).
 * Les valeurs sont des clés i18n, traduites au rendu.
 */
import * as K from "./domain/keys.mjs";

const labels = (prefix, keys) => Object.fromEntries(keys.map(k => [k, `COPS.${prefix}.${cap(k)}`]));
function cap(k) { return k.charAt(0).toUpperCase() + k.slice(1); }

export const COPS = {
  id: "cops",
  attributes: labels("Attribute", K.ATTRIBUTE_KEYS),
  attributeAbbreviations: Object.fromEntries(K.ATTRIBUTE_KEYS.map(k => [k, `COPS.AttributeAbbr.${cap(k)}`])),
  skills: labels("Skill", K.SKILL_KEYS),
  stances: labels("Stance", K.STANCES),
  hitLocations: labels("HitLocation", K.HIT_LOCATIONS),
  approaches: labels("Approach", K.INTERROGATION_APPROACHES),
  npcTemplates: labels("NpcTemplate", K.NPC_TEMPLATES),
  vehicleCategories: labels("VehicleCategory", K.VEHICLE_CATEGORIES),
  weaponCategories: labels("WeaponCategory", K.WEAPON_CATEGORIES),
  reloadTypes: labels("ReloadType", K.RELOAD_TYPES),
  ammoTypes: labels("AmmoType", K.AMMO_TYPES),
  contactKinds: labels("ContactKind", K.CONTACT_KINDS),
  originSteps: labels("OriginStep", K.ORIGIN_STEPS),
  restrictions: labels("Restriction", K.RESTRICTIONS),
  penaltyScopes: { none: "COPS.Common.None", physical: "COPS.Armor.ScopePhysical", perception: "COPS.Armor.ScopePerception" },
  limits: {
    attributeMin: K.ATTRIBUTE_MIN,
    attributeMax: K.ATTRIBUTE_MAX,
    skillBest: K.SKILL_LEVEL_BEST,
    skillWorst: K.SKILL_LEVEL_WORST
  },
  /** Catalogues sources lus par l'initialisation (data/catalogs). */
  catalogs: {
    skills: { file: "skills.json", pack: "cops-skills", documentName: "Item", type: "skill", label: "COPS.Pack.Skills" }
  },
  socket: "system.cops"
};
