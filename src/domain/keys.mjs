/**
 * Clés de référence du système (bible, chap. 5.1). Module pur, sans Foundry.
 * Les libellés sont fournis par l'i18n (COPS.Attribute.*, COPS.Skill.*).
 */

/** Les 7 caractéristiques, dans l'ordre de la feuille de personnage. */
export const ATTRIBUTE_KEYS = Object.freeze([
  "build", "charm", "coordination", "education", "perception", "reflexes", "cool"
]);

/** Les 27 compétences, dans l'ordre alphabétique du livre. */
export const SKILL_KEYS = Object.freeze([
  "longArms", "meleeWeapons", "handguns", "heavyWeapons", "athletics", "bureaucracy",
  "driving", "knowledge", "closeCombat", "disguise", "stealth", "electronics",
  "eloquence", "forgery", "computers", "copInstinct", "intimidation", "gambling",
  "throwing", "mechanics", "medicine", "piloting", "firstAid", "psychology",
  "rhetoric", "crimeScene", "burstFire"
]);

/** Bornes chiffrées (LdB p. 121). */
export const ATTRIBUTE_MIN = 1;
export const ATTRIBUTE_MAX = 5;
export const SKILL_LEVEL_BEST = 2;
export const SKILL_LEVEL_WORST = 9;

export const STANCES = Object.freeze(["hidden", "cautious", "normal", "aggressive", "ultraViolent"]);
export const HIT_LOCATIONS = Object.freeze(["legs", "abdomen", "torso", "arms", "head"]);
export const INTERROGATION_APPROACHES = Object.freeze(["aggressive", "inquisitive", "detached", "polite", "friendly"]);
export const NPC_TEMPLATES = Object.freeze(["citizen", "thug", "gangster", "cop", "informant", "animal", "custom"]);
export const VEHICLE_CATEGORIES = Object.freeze(["bike", "motorbike", "car", "van", "truck", "other"]);
export const WEAPON_CATEGORIES = Object.freeze(["handgun", "longArm", "heavy", "melee", "thrown"]);
export const RELOAD_TYPES = Object.freeze(["magazine", "single", "cylinder", "other"]);
export const AMMO_TYPES = Object.freeze(["normal", "antipersonnel", "armorPiercing", "shock"]);
export const CONTACT_KINDS = Object.freeze(["ally", "informant"]);
export const ORIGIN_STEPS = Object.freeze(["social", "schooling", "enlistment"]);
export const RESTRICTIONS = Object.freeze(["none", "policeArmy", "copsIssue"]);
