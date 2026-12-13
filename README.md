# C.O.P.S. (non officiel) — système Foundry VTT

Système Foundry Virtual Tabletop (v14, vérifié en 14.371) pour le jeu de rôle **C.O.P.S.**
(Nicolas Benoist, Croc, Geoffrey Picard — Oriflam) : Californie 2030, une unité d'élite du LAPD.

> Œuvre de fan non officielle, non approuvée par l'éditeur ni par les auteurs. Aucune illustration
> du livre n'est incluse. Le livre de base est nécessaire pour jouer.

## État

Version 0.3.0 — phases 1 et 2 validées ; phase 3 (adrénaline, ancienneté, partenaires) livrée. Modèles de données, fiches en onglets, relais MJ, moteur de jet, initialisation
du compendium des 27 compétences. Statut : **LIVRÉ, NON VALIDÉ** (voir `docs/recette-phase1.md`).
La bible de développement (PDF) fait foi pour toutes les décisions.

## Installation locale

Voir `docs/installation.md`.

## Développement

- `node --test tests/*.test.mjs` : tests unitaires de la logique pure (`src/domain/`).
- `node scripts/check-syntax.mjs <node_modules>` : contrôle de syntaxe des modules, des gabarits
  Handlebars (si le paquet `handlebars` est fourni), des attributs `name` en double et des fichiers
  déclarés dans `system.json`.
