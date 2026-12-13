/**
 * Points d'adrénaline et d'ancienneté, partenaires et chef de groupe (bible, chap. 8 ; LdB p. 144-145).
 * Module pur.
 */
const int = v => (Number.isFinite(Number(v)) ? Math.trunc(Number(v)) : 0);

export const POINT_KINDS = Object.freeze(["adrenaline", "seniority"]);
export const PARTNER_GIFTS_PER_ROUND = 1;
export const LEADER_GIFTS_PER_ROUND = 2;

/**
 * Adrénaline avant un jet : 1 point par jet au plus (Hyper réactif : perRoll plus grand, phase 8),
 * uniquement si la compétence l'autorise ; jets de caractéristique et seuils donnés autorisés.
 * Renvoie { allowed, max, reason }.
 */
export function adrenalineAllowance({ available = 0, perRoll = 1, mode = "skill", skillAllowed = true } = {}) {
  if (mode === "skill" && skillAllowed === false) return { allowed: false, max: 0, reason: "SkillForbids" };
  const max = Math.max(0, Math.min(int(available), int(perRoll)));
  if (max === 0) return { allowed: false, max: 0, reason: "NoPoints" };
  return { allowed: true, max, reason: null };
}

/**
 * Ancienneté après un échec : 1 point par réussite manquante (D-020) ; pointValue = 2 pour un point
 * qui compte double (Commando niveau 2, phase 8). Renvoie le nombre de points à dépenser.
 */
export function seniorityCost(failureMargin, pointValue = 1) {
  const missing = Math.max(0, int(failureMargin));
  if (missing === 0) return 0;
  return Math.ceil(missing / Math.max(1, int(pointValue)));
}

/** Peut-on sauver ce jet avec l'ancienneté disponible ? */
export function canRescueWithSeniority({ success, noChance = false, rescued = false, failureMargin, available, pointValue = 1 }) {
  if (success || rescued || noChance) return { ok: false, cost: 0, reason: "NotFailed" };
  const cost = seniorityCost(failureMargin, pointValue);
  if (cost > int(available)) return { ok: false, cost, reason: "NotEnough" };
  return { ok: true, cost, reason: null };
}

/** Issue d'un jet sauvé par l'ancienneté : réussites = difficulté, marge 0, jamais plus. */
export function rescuedOutcome(outcome, difficulty) {
  return { ...outcome, successes: Math.max(int(outcome.successes), int(difficulty)), margin: 0, success: true, failureMargin: 0, rescued: true };
}

/**
 * Nuit de repos : 1 point récupéré. S'il a perdu des deux, le joueur choisit (choice requis).
 * points : { adrenaline: { value, max }, seniority: { value, max } }
 * Renvoie { kind, needsChoice } ; kind null si rien à récupérer.
 */
export function recoveryPlan(points, choice = null) {
  const lostA = int(points?.adrenaline?.value) < int(points?.adrenaline?.max);
  const lostS = int(points?.seniority?.value) < int(points?.seniority?.max);
  if (lostA && lostS) {
    if (POINT_KINDS.includes(choice)) return { kind: choice, needsChoice: false };
    return { kind: null, needsChoice: true };
  }
  if (lostA) return { kind: "adrenaline", needsChoice: false };
  if (lostS) return { kind: "seniority", needsChoice: false };
  return { kind: null, needsChoice: false };
}

/**
 * Don d'un point entre cops (LdB p. 145).
 * giver / receiver : { id, partnerId, teamLeader, points: { adrenaline: {value}, seniority: {value} } }
 * givenThisRound : points déjà donnés par le donneur ce tour (null hors combat : pas de décompte).
 * Renvoie { ok, errors: [], warnings: [] } :
 * - bloquant (borne chiffrée, D-014) : type inconnu, donneur sans point, don à soi-même ;
 * - avertissements (fait de contexte, P6) : pas partenaire réciproque ni chef de groupe,
 *   receveur chef de groupe, limite par tour dépassée.
 */
export function giftCheck({ giver, receiver, kind, givenThisRound = null }) {
  const errors = [];
  const warnings = [];
  if (!POINT_KINDS.includes(kind)) errors.push("UnknownKind");
  if (!giver || !receiver || giver.id === receiver.id) errors.push("SameActor");
  if (int(giver?.points?.[kind]?.value) < 1) errors.push("NoPoints");
  if (errors.length) return { ok: false, errors, warnings };
  const partners = giver.partnerId === receiver.id && receiver.partnerId === giver.id;
  if (!partners && !giver.teamLeader) warnings.push("NotPartners");
  if (receiver.teamLeader) warnings.push("LeaderCannotReceive");
  const limit = giver.teamLeader ? LEADER_GIFTS_PER_ROUND : PARTNER_GIFTS_PER_ROUND;
  if (givenThisRound !== null && int(givenThisRound) >= limit) warnings.push("RoundLimit");
  return { ok: true, errors, warnings, limit };
}

/** Malus du chef de groupe : −1 dé à toutes ses actions du tour par point donné. */
export function leaderDicePenalty(givenThisRound) {
  return -Math.max(0, int(givenThisRound));
}

/** Clé du tour courant, pour décompter les dons (« combatId:round ») ; null hors combat. */
export function roundKey(combat) {
  if (!combat?.id || !combat.started) return null;
  return `${combat.id}:${int(combat.round)}`;
}

/** Nombre de points déjà donnés ce tour, d'après le compteur mémorisé { key, count }. */
export function givenInRound(counter, key) {
  if (!key || !counter || counter.key !== key) return key ? 0 : null;
  return int(counter.count);
}

/**
 * Liens de partenaires réciproques. Choisir B pour A défait les anciens liens de A et de B.
 * current : { [actorId]: partnerId | null }. Renvoie les mises à jour { [actorId]: partnerId | null }.
 */
export function partnerUpdates(current, actorId, partnerId) {
  const updates = {};
  const oldOfA = current[actorId] ?? null;
  if (oldOfA && oldOfA !== partnerId) updates[oldOfA] = null;
  if (partnerId) {
    const oldOfB = current[partnerId] ?? null;
    if (oldOfB && oldOfB !== actorId) updates[oldOfB] = null;
    updates[partnerId] = actorId;
  }
  updates[actorId] = partnerId ?? null;
  return updates;
}
