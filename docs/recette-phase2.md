# Plan de recette — phase 2 (moteur de jet) — version 0.2.2

Statut : **VALIDÉ EN FOUNDRY RÉEL** (29/29, 13/12/2026, système 0.2.2). À dérouler en Foundry v14.371 réel avec un compte MJ et un compte
joueur. Préparer un cops (Coordination 3, Réflexes 3) avec les compétences Conduite (niveau 4,
spécialisation Voiture), Arme d'épaule (niveau 3, spécialisation Fusil à pompe), Pilotage
(niveau 6, spécialisation Hélicoptère) et Arme de poing (niveau 6), glissées depuis le compendium.

## A. Boîte de jet et aperçu

| # | Action | Résultat attendu |
|---|--------|------------------|
| 1 | Cliquer sur « Coordination » dans l'onglet Caractéristiques | Boîte de jet ; « Caractéristique seule (6+) » ; aperçu « 6+/Coordination (1) », 3 dés à 6+ |
| 2 | Cliquer sur l'icône dé de « Conduite [Voiture] 4+ », Réflexes, difficulté 2 | Aperçu « Conduite/Réflexes (2) », 3 dés à 4+, difficulté 2 |
| 3 | Arme d'épaule [Fusil à pompe] 3+, cocher « Hors de la spécialisation » | Seuil 6+ (LdB p. 128) |
| 4 | Pilotage [Hélicoptère] 6+, cocher « Hors de la spécialisation » | Seuil 10, « pas de relance des 10 » |
| 5 | Arme de poing 6+, Coordination, modificateur dés +2 | 5 dés à 6+, difficulté 1 (exemple de tir LdB p. 132) |
| 6 | Choisir « Sans la compétence » | Seuil 10, pas de relance |
| 7 | Modificateur seuil −5 puis +5 | Seuil borné à 2+ puis 10+ |
| 8 | Modificateur dés −3 sur 3 dés | Avertissement « Aucune chance » |
| 9 | Mettre le cops sous la moitié de ses PV, rouvrir la boîte | Case « Moins de la moitié des PV (−1 dé) » cochée ; la décocher rend le dé |
| 10 | Changer la caractéristique dans la boîte (Éducation au lieu de Réflexes) | L'aperçu suit ; la caractéristique associée n'est qu'un défaut (D-013) |
| 11 | Réduire la hauteur de la fenêtre | Le contenu défile (D-028) |

## B. Carte de chat

| # | Action | Résultat attendu |
|---|--------|------------------|
| 12 | Lancer un jet de compétence | Carte : notation, dés (réussites encadrées en vert, échecs pâles), réussites, difficulté, marge, verdict |
| 13 | Relancer jusqu'à obtenir un 10 | Le 10 porte « ↻ » ; la relance apparaît en pointillés et compte si elle atteint le seuil |
| 14 | Ajouter 1 dé bleu | Dé bleu ; s'il réussit il compte 2 réussites ; sa relance ne compte qu'une |
| 15 | Ajouter 2 dés noirs | Dés noirs ; chaque dé noir d'origine raté ajoute 1 « Crash test » |
| 16 | Sans la compétence, obtenir un 10 | Réussite sans relance |
| 17 | Visibilité « Jet privé MJ » côté joueur | Le joueur voit « Jet secret » ; le MJ voit la carte complète |
| 18 | Recharger le monde (F5) | Les cartes existantes se réaffichent à l'identique |

## C. Opposition

| # | Action | Résultat attendu |
|---|--------|------------------|
| 19 | Joueur : son personnage attribué, cliquer « S'opposer » sur une carte du MJ | Boîte « Opposition à … » ; la nouvelle carte indique le vainqueur et la marge |
| 20 | Opposition avec la case « Corps à corps » et égalité ≥ 1 réussite | « Les deux se touchent (marge 0) » |
| 21 | « S'opposer » sans jeton contrôlé ni personnage attribué | Avertissement, aucune boîte |

## D. PNJ et macro

| # | Action | Résultat attendu |
|---|--------|------------------|
| 22 | PNJ : attaque « Couteau » seuil 6, dés 3 ; cliquer l'icône dé de l'attaque | Boîte « Seuil et dés donnés » préremplie ; 3 dés à 6+ |
| 23 | Réglage « Visibilité des jets de PNJ » sur « Réservés au MJ », relancer | La boîte propose d'office le jet privé MJ |
| 24 | Exécuter « C.O.P.S. — Jet » : a) avec un jeton sélectionné ; b) sans jeton (MJ) ; c) joueur avec un seul personnage | a) boîte de l'acteur du jeton ; b) choix de l'acteur puis boîte ; c) boîte de son personnage |
| 25 | Dice So Nice actif (facultatif) | Dés bleus et noirs colorés ; réglage « Couleurs des dés » désactivé : couleurs par défaut |

## E. Correctifs 0.2.1

| # | Action | Résultat attendu |
|---|--------|------------------|
| 26 | Lancer un jet de caractéristique puis de compétence, console ouverte (F12) | Plus d'avertissement « rollMode … deprecated » |
| 27 | Vérifier 5 jets : compter à la main les dés ≥ seuil (bleus d'origine ×2) et comparer à la difficulté | Réussites, marge et verdict conformes |
| 28 | Expérience 50 / 0 / 50 (saisir la totale 50), puis saisir l'actuelle 30 | Dépensée 20, totale 50 ; la dépensée n'est pas modifiable |
| 29 | Puis saisir la totale 60 | Actuelle 40, dépensée 20 |

Critère de sortie de la phase 2 (bible, chap. 19) : exemples du chap. 7.6 rejoués à l'identique
(points 2 à 5 ci-dessus, et tests unitaires).
