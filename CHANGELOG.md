# Journal des modifications

## 0.2.0 — 12/12/2026 — Phase 2 : moteur de jet (LIVRÉ, NON VALIDÉ)

- Logique pure `src/domain/dice/pool.mjs` : seuil (compétence, caractéristique 6+, sans la compétence
  10 sans relance, hors spécialisation, seuil donné), nombre de dés, difficulté, réussites avec
  relance des 10, dés bleus (2 réussites, relance 1 : D-019), dés noirs (compteur de crash test),
  marge, opposition (corps à corps : les deux se touchent), notation du livre.
- Tests d'acceptation du chap. 7.6 de la bible rejoués à l'identique (14 nouveaux tests, 39 au total).
- `COPSPoolRoll` (enregistré dans `CONFIG.Dice.rolls`) : un terme par couleur, total = réussites ;
  couleurs Dice So Nice facultatives (Q-005, réglage « Couleurs des dés »).
- Boîte de jet : compétence ou caractéristique seule ou sans compétence, caractéristique au choix
  (D-013), hors spécialisation, difficulté, modificateurs dés / seuil / difficulté, dés bleus et
  noirs, malus automatique « moins de la moitié des PV » décochable, visibilité, aperçu en direct.
- Carte de chat : notation, dés colorés (réussites, relances), réussites, difficulté, marge, verdict,
  crash tests ; bouton « S'opposer » (jeton contrôlé ou personnage de l'utilisateur), résultat de
  l'opposition sur la nouvelle carte.
- Lancers depuis les fiches : caractéristiques (6+), compétences (icône dé), attaques de PNJ au
  format « Att. seuil/dés » ; macro `game.cops.roll({ actor, skillId, attribute, difficulty })`.
- Visibilité par défaut des jets de PNJ selon le réglage du monde.
- Bible : coquille corrigée au chap. 7.2 (hors spécialisation : specializationFrom + 1).

## 0.1.2 — 12/12/2026 — Correctif des attaques de PNJ (phase 1 VALIDÉE EN FOUNDRY RÉEL : 27/27)

- Recette 0.1.1 : tous les points validés sauf le 20.
- Correctif (point 20) : le tableau des attaques du PNJ, trop large, masquait la colonne de
  suppression. Chaque attaque est désormais une carte sur deux lignes (nom, compétence, seuil, dés,
  bouton de suppression ; puis PR, PU, FA, portée, munitions, notes), sans débordement horizontal.

## 0.1.1 — 12/12/2026 — Fiches en onglets (LIVRÉ, NON VALIDÉ)

- Recette 0.1.0 : points 1 à 14 validés en Foundry réel par le porteur.
- Correctif : la fiche de cops était trop haute pour l'écran. Les fiches d'acteurs sont désormais
  structurées en onglets par domaine, avec en-tête fixe et contenu défilant (D-028).
  - Cops : Caractéristiques et compétences, Combat, Relations, Stages et expérience,
    Matériel et argent, Identité, Notes ; PV, adrénaline et ancienneté restent dans l'en-tête.
  - PNJ : Profil, Combat, Interrogatoire, Matériel, Description.
  - Véhicule : Profil, Occupants et équipement, Description.
- Fiches d'items : contenu défilant.
- Contrôle de syntaxe : aucun attribut name en double entre les onglets d'une même fiche.

## 0.1.0 — 12/12/2026 — Phase 1 : squelette (LIVRÉ, NON VALIDÉ)

- Manifeste `system.json` (id `cops`, Foundry 14 / 14.371, socket activé).
- `CONFIG.COPS` : 7 caractéristiques, 27 compétences, attitudes, localisations, modèles de PNJ,
  catégories de véhicules et d'armes, types de relations, étapes de création.
- Paramètres du monde : combat simplifié, options (dommages massifs, collatéraux, balles
  traversantes) désactivées par défaut (Q-001), visibilité des jets de PNJ, couleurs des dés,
  version initialisée.
- DataModels : acteurs `character`, `npc`, `vehicle` ; items `skill`, `weapon`, `armor`, `training`,
  `contact`, `origin`, `gear`, `drug`. PV dérivés (20 + Carrure × 3 + bonus pour un cops ;
  10 + Carrure × 3 proposés à la création d'un PNJ), langues, avertissements non bloquants.
- Fiches brutes V2 (cops, PNJ, véhicule, items) sans jQuery ; saisie directe du niveau des
  compétences ; tableaux intégrés des attaques, protections et domaines du PNJ.
- Relais MJ par socket (`RelayService.dispatch`) validé par des règles pures ; action de recette
  `game.cops.ping()`.
- Initialisation idempotente : macro « C.O.P.S. — Initialiser le système », compendium de monde
  « C.O.P.S. — Compétences » (27 entrées) à partir de `data/catalogs/skills.json`, rapport privé au MJ.
- Catalogues sources : compétences, armes à feu, tables, création.
- Banc de tests : 25 tests unitaires ; contrôle de syntaxe et de gabarits.
