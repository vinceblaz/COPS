# Installation locale (développement)

1. Fermer Foundry VTT.
2. Copier le dossier `cops` (contenant `system.json`) dans le dossier de données de Foundry :
   `{Données utilisateur}/Data/systems/cops/`. Le nom du dossier doit être exactement `cops`.
3. Relancer Foundry, créer un monde avec le système « C.O.P.S. (non officiel) ».
4. Au premier lancement, en tant que MJ, exécuter la macro « C.O.P.S. — Initialiser le système »
   (créée automatiquement dans le répertoire des macros). Un rapport arrive en message privé.

Pour une mise à jour : remplacer le contenu du dossier `systems/cops/`, relancer, puis relancer la
macro d'initialisation si Foundry le rappelle. L'initialisation est idempotente : la relancer ne
crée pas de doublons.
