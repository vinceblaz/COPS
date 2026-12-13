/**
 * Moteur de jet C.O.P.S. — logique pure (bible, chap. 7 ; LdB p. 127-128).
 * Un jet se lance avec autant de d10 que la caractéristique ; chaque dé ≥ seuil est une réussite ;
 * un 10 naturel est une réussite et se relance (sauf sans la compétence) ;
 * la difficulté est le nombre de réussites requises ; la marge = réussites − difficulté.
 */
import { clampSkillLevel } from "../rules/skills.mjs";

export const ATTRIBUTE_ROLL_THRESHOLD = 6;
export const NO_SKILL_THRESHOLD = 10;
export const THRESHOLD_MIN = 2;
export const THRESHOLD_MAX = 10;

const int = v => (Number.isFinite(Number(v)) ? Math.trunc(Number(v)) : 0);

/**
 * Seuil de base et explosion (chap. 7.2, étape 1).
 * input : {
 *   mode: "skill" | "attribute" | "direct",
 *   skill: { level, specializationFrom } | null   (mode skill),
 *   outsideSpecialization: boolean                  (action hors de la spécialisation détenue),
 *   threshold: number                              (mode direct : seuil donné, ex. PNJ « Att. 5+/6 »),
 *   thresholdModifier: number
 * }
 * Renvoie { base, final, explode, reason }.
 */
export function resolveThreshold({ mode = "skill", skill = null, outsideSpecialization = false, threshold = null, thresholdModifier = 0 } = {}) {
  let base;
  let explode = true;
  let reason;
  if (mode === "attribute") {
    base = ATTRIBUTE_ROLL_THRESHOLD;
    reason = "attribute";
  } else if (mode === "direct") {
    base = clampThreshold(threshold ?? NO_SKILL_THRESHOLD);
    reason = "direct";
  } else if (!skill) {
    base = NO_SKILL_THRESHOLD;
    explode = false;
    reason = "noSkill";
  } else {
    const level = clampSkillLevel(skill.level);
    const from = skill.specializationFrom;
    if (outsideSpecialization && from !== null && from !== undefined && level <= from) {
      if (int(from) >= 9) {
        base = NO_SKILL_THRESHOLD;
        explode = false;
        reason = "outsideSpecializationNoSkill";
      } else {
        base = Math.max(level, int(from) + 1);
        reason = "outsideSpecialization";
      }
    } else {
      base = level;
      reason = "skill";
    }
  }
  return { base, final: clampThreshold(base + int(thresholdModifier)), explode, reason };
}

export function clampThreshold(t) {
  return Math.min(THRESHOLD_MAX, Math.max(THRESHOLD_MIN, int(t)));
}

/** Nombre de dés blancs (étape 2). Peut être ≤ 0 : aucune chance. */
export function resolveDiceCount({ attribute = 0, diceModifier = 0, adrenalineSpent = 0 } = {}) {
  return int(attribute) + int(diceModifier) + int(adrenalineSpent);
}

/** Difficulté finale (étape 4) : au moins 1. */
export function resolveDifficulty(difficulty = 1, difficultyModifier = 0) {
  return Math.max(1, int(difficulty) + int(difficultyModifier));
}

/**
 * Compte les réussites (étape 3).
 * dice : { white: [{ result, original }], blue: [...], black: [...] }
 *   original = vrai pour un dé lancé au départ, faux pour une relance due à un 10.
 * - blanc : chaque résultat ≥ seuil = 1 réussite ;
 * - bleu : un dé d'origine réussi compte 2 ; une relance réussie ajoute 1 (D-019) ;
 * - noir : comme un blanc ; un dé d'origine en échec ajoute 1 compteur de crash test.
 */
export function countSuccesses(dice, threshold) {
  const t = clampThreshold(threshold);
  const hit = r => int(r.result) >= t;
  let successes = 0;
  let crash = 0;
  for (const r of dice?.white ?? []) if (hit(r)) successes += 1;
  for (const r of dice?.blue ?? []) if (hit(r)) successes += r.original ? 2 : 1;
  for (const r of dice?.black ?? []) {
    if (hit(r)) successes += 1;
    else if (r.original) crash += 1;
  }
  return { successes, crashTests: crash };
}

/** Marge et verdict (étape 5). */
export function resolveOutcome(successes, difficulty) {
  const margin = int(successes) - int(difficulty);
  return { margin, success: margin >= 0, failureMargin: margin < 0 ? -margin : 0 };
}

/**
 * Opposition (chap. 7.3 ; LdB p. 128).
 * a, b : nombre de réussites de chaque camp. options : { melee, minimum }
 * Renvoie { winner: "a" | "b" | "both" | "none", margin }.
 * - le plus grand nombre de réussites l'emporte, marge = différence ;
 * - minimum exigé par le MJ : un camp en dessous ne peut pas gagner ;
 * - corps à corps : égalité d'au moins une réussite = les deux se touchent, marge 0.
 */
export function resolveOpposition(a, b, { melee = false, minimum = 0 } = {}) {
  const sa = int(a);
  const sb = int(b);
  const okA = sa >= Math.max(1, int(minimum));
  const okB = sb >= Math.max(1, int(minimum));
  if (sa === sb) {
    if (melee && sa >= 1 && okA) return { winner: "both", margin: 0 };
    return { winner: "none", margin: 0 };
  }
  if (sa > sb) return okA ? { winner: "a", margin: sa - sb } : { winner: "none", margin: 0 };
  return okB ? { winner: "b", margin: sb - sa } : { winner: "none", margin: 0 };
}

/** Notation du livre : « Arme de poing/Coordination (3) » ou « 6+/Coordination (3) ». */
export function formatNotation({ skillLabel = null, threshold, attributeLabel, difficulty }) {
  const left = skillLabel ?? `${threshold}+`;
  return `${left}/${attributeLabel} (${difficulty})`;
}

/**
 * Prépare un jet complet à partir de ses entrées (étapes 1, 2 et 4), sans lancer de dés.
 * Sert à l'aperçu de la boîte de jet et à la construction de la formule Foundry.
 */
export function preparePool(input = {}) {
  const mods = input.mods ?? {};
  const threshold = resolveThreshold({ ...input, thresholdModifier: mods.threshold });
  const white = resolveDiceCount({ attribute: input.attribute, diceModifier: mods.dice, adrenalineSpent: input.adrenalineSpent });
  const blue = Math.max(0, int(input.blueDice));
  const black = Math.max(0, int(input.blackDice));
  const difficulty = resolveDifficulty(input.difficulty ?? 1, mods.difficulty);
  return {
    threshold,
    dice: { white: Math.max(0, white), blue, black },
    noChance: white + blue + black <= 0,
    difficulty
  };
}

/** Formule Foundry : un terme par couleur, « {n}d10x10cs>={seuil} » (sans x10 si pas d'explosion). */
export function buildFormula(prepared) {
  const t = prepared.threshold.final;
  const x = prepared.threshold.explode ? "x10" : "";
  const terms = [];
  for (const color of ["white", "blue", "black"]) {
    const n = prepared.dice[color];
    if (n > 0) terms.push(`${n}d10${x}cs>=${t}[${color}]`);
  }
  return terms.length ? terms.join(" + ") : "0";
}
