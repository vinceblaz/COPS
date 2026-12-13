# Plan de recette — phase 1 (squelette) — version 0.1.2

Statut : **VALIDÉ EN FOUNDRY RÉEL** (27/27, 12/12/2026, système 0.1.2). À dérouler en Foundry v14.371 réel, avec un compte MJ et un
compte joueur (second navigateur ou fenêtre privée). Noter OK / KO et le message de console en cas
d'erreur (F12).

## A. Chargement

| # | Action | Résultat attendu |
|---|--------|------------------|
| 1 | Créer un monde « C.O.P.S. (non officiel) » et l'ouvrir en MJ | Aucune erreur rouge en console ; « COPS \| Initialisation du système » dans la console |
| 2 | Ouvrir le répertoire des macros | La macro « C.O.P.S. — Initialiser le système » existe |
| 3 | Observer les notifications au chargement | Rappel permanent d'initialisation de la version 0.1.0 |
| 4 | Paramètres du monde > Configurer les paramètres > C.O.P.S. | 6 réglages libellés en français ; options désactivées par défaut |

## B. Initialisation

| # | Action | Résultat attendu |
|---|--------|------------------|
| 5 | Exécuter la macro d'initialisation | Rapport privé : « C.O.P.S. — Compétences », 27 créés |
| 6 | Ouvrir le compendium « C.O.P.S. — Compétences » | 27 compétences, de « Arme d'épaule » à « Tir en rafales » |
| 7 | Relancer la macro | Rapport : 0 créé, 0 mis à jour, 27 inchangés ; pas de doublon |
| 8 | Recharger le monde (F5) | Plus de rappel d'initialisation |

## C. Fiche de cops

| # | Action | Résultat attendu |
|---|--------|------------------|
| 9 | Créer un acteur de type « Cops » | Fiche brute ouverte ; PV 26 / 26 (Carrure 2) |
| 10 | Passer la Carrure à 4 | PV max 32 ; la valeur actuelle reste modifiable à la main |
| 11 | Saisir PV à 10 | Avertissement « Moins de la moitié des PV » |
| 12 | Adrénaline max 3 et ancienneté max 3 | Avertissement orange « dépasse 5 », sans blocage |
| 13 | Saisir 4 langues avec Éducation 2 et Charme 3 | Avertissement « Plus de langues… » |
| 14 | Glisser « Conduite » du compendium sur la fiche, régler le niveau à 7 dans la liste | Ligne « Conduite 7+ » ; à 8 et mieux sans spécialisation : icône d'avertissement |
| 14 bis | Réduire la hauteur de la fenêtre de cops | En-tête (nom, PV, adrénaline, ancienneté) et onglets restent visibles ; le contenu de l'onglet défile avec un ascenseur |
| 14 ter | Parcourir les 7 onglets, modifier un champ dans chacun, changer d'onglet puis fermer et rouvrir | Les valeurs sont conservées ; la fiche se rouvre sur le dernier onglet utilisé pendant la session |
| 15 | Ouvrir la compétence, saisir la spécialisation « Voiture » | La liste affiche « Conduite [Voiture] » et l'avertissement disparaît |
| 16 | Créer une arme, une protection, un stage, une relation, un équipement, une drogue avec les boutons « + » | Chaque objet est créé, s'ouvre et s'édite ; suppression avec confirmation |
| 17 | Biographie et notes : éditer puis fermer et rouvrir | Texte conservé |
| 18 | Choisir un partenaire (second cops) | Le choix est conservé ; « — » le retire |

## D. PNJ et véhicule

| # | Action | Résultat attendu |
|---|--------|------------------|
| 19 | Créer un PNJ avec Carrure 2 | PV 16 / 16 proposés ; modifiables ; 5 onglets avec défilement |
| 20 | Ajouter deux attaques, une protection, un domaine ; en supprimer une | Les tableaux se mettent à jour sans erreur |
| 21 | Régler les réactions aux attitudes (−2 à +2, « Immunisé ») | Valeurs conservées |
| 22 | Créer un véhicule, saisir Points de structure, avaries | Valeurs conservées ; barre de jeton « structure » disponible ; 3 onglets avec défilement |

## E. Relais MJ

| # | Action | Résultat attendu |
|---|--------|------------------|
| 23 | Côté joueur connecté, MJ connecté : console `game.cops.ping()` | Le MJ reçoit le message privé « Relais MJ opérationnel : demande reçue de … » |
| 24 | MJ déconnecté : `game.cops.ping()` côté joueur | Avertissement « Aucun MJ connecté… » ; aucune action |
| 25 | Côté joueur : ouvrir son cops (propriétaire) | Fiche éditable ; une fiche non possédée est en lecture seule |

Critère de sortie de la phase 1 (bible, chap. 19) : monde v14.371 qui se charge sans erreur ; cops,
PNJ et véhicule créés et édités.
