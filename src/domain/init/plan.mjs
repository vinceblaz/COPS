/**
 * Plan d'initialisation idempotent (bible, chap. 4.5). Module pur.
 * Compare les entrées d'un catalogue à celles déjà présentes dans un compendium,
 * identifiées par leur seedKey, et décide quoi créer, mettre à jour ou laisser.
 *
 * existing : [{ id, seedKey, seedVersion }]   (lu dans flags.cops)
 * catalog  : [{ seedKey, ... }]
 * version  : version du catalogue (chaîne SemVer du système)
 */
export function planSeed(existing, catalog, version) {
  const byKey = new Map();
  const duplicates = [];
  for (const e of existing ?? []) {
    if (!e?.seedKey) continue;
    if (byKey.has(e.seedKey)) duplicates.push(e.id);
    else byKey.set(e.seedKey, e);
  }
  const create = [];
  const update = [];
  const unchanged = [];
  for (const entry of catalog ?? []) {
    const found = byKey.get(entry.seedKey);
    if (!found) create.push(entry);
    else if (found.seedVersion !== version) update.push({ id: found.id, entry });
    else unchanged.push(found.id);
  }
  const catalogKeys = new Set((catalog ?? []).map(e => e.seedKey));
  const orphans = [...byKey.values()].filter(e => !catalogKeys.has(e.seedKey)).map(e => e.id);
  return { create, update, unchanged, orphans, duplicates };
}

/** Faut-il rappeler l'initialisation au MJ ? */
export function needsInitialization(initializedVersion, systemVersion) {
  return !initializedVersion || initializedVersion !== systemVersion;
}
