/**
 * Règles pures du relais MJ (bible, chap. 4.5). Module pur.
 * Le MJ actif valide une demande avant de l'exécuter : action connue,
 * demandeur légitime, champs immuables intacts, transition d'état autorisée.
 */

/** Lit une valeur par chemin pointé (« card.state »). */
export function getPath(obj, path) {
  return String(path).split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

/** Liste les champs immuables modifiés entre deux états. */
export function changedImmutableFields(before, after, paths) {
  return (paths ?? []).filter(p => JSON.stringify(getPath(before, p)) !== JSON.stringify(getPath(after, p)));
}

/** La transition from → to est-elle permise par la table { from: [to, ...] } ? */
export function isTransitionAllowed(table, from, to) {
  return Array.isArray(table?.[from]) && table[from].includes(to);
}

/**
 * Valide une demande de relais.
 * request : { action, userId, payload }
 * spec    : { actions: { [name]: { immutable?: string[], transitions?: object, stateField?: string,
 *                                   ownerOnly?: boolean } } }
 * context : { before, after, ownerIds?: string[] }
 * Renvoie { ok: true } ou { ok: false, reason: clé i18n sous COPS.Relay.Error }.
 */
export function validateRelayRequest(request, spec, context = {}) {
  const def = spec?.actions?.[request?.action];
  if (!def) return { ok: false, reason: "UnknownAction" };
  if (!request?.userId) return { ok: false, reason: "UnknownUser" };
  if (def.ownerOnly && !(context.ownerIds ?? []).includes(request.userId)) return { ok: false, reason: "NotOwner" };
  if (changedImmutableFields(context.before, context.after, def.immutable).length) return { ok: false, reason: "ImmutableField" };
  if (def.transitions) {
    const field = def.stateField ?? "status";
    const from = getPath(context.before, field);
    const to = getPath(context.after, field);
    if (from !== to && !isTransitionAllowed(def.transitions, from, to)) return { ok: false, reason: "ForbiddenTransition" };
  }
  return { ok: true };
}

/** Choisit le MJ actif chargé d'exécuter les demandes : le premier MJ connecté par identifiant. */
export function pickActiveGM(users) {
  const gms = (users ?? []).filter(u => u?.isGM && u?.active).map(u => u.id).sort();
  return gms[0] ?? null;
}
