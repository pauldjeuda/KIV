# Avancement

## Méthode
Les maquettes (`design/ecrans/*.html`) sont converties automatiquement en composants React par `scripts/convert.mjs` (`node scripts/convert.mjs`) : styles, SVG, textes identiques. Les gros SVG sont extraits dans `src/assets/`. Les liens des maquettes deviennent de vraies routes (`src/data/routes.ts`) ; un lien vers soi-même affiche le toast « Bientôt disponible ». La barre du bas est un composant à part (`src/components/TabBar.tsx`). Captures comparatives : `node scripts/shots.mjs <dossier> <largeur> <hauteur> <Noms...>` (serveur `npx vite` lancé).

## Fait
- Étape 1 : pipeline (projet Ionic, Capacitor Android, clé de test, icône, workflow, releases). Vérifié par la pipeline.
- Étape 2 (socle) : thème et polices embarquées, `Screen`, `A`, `TabBar`, toast, transitions, retour Android, stockage `@capacitor/preferences`.
- Étape 3 (navigation) : toutes les routes de `docs/ECRANS.md`, `/demo` et `/demo/<Nom>`.
- Étape 4 (comportements) :
  - Lancement et compte : introduction, Objectif (choix du mode enregistré), Compte (numéro), code SMS (4921 accepté, autre code = état d'erreur), notifications, connexion.
  - Saisie : Saisie, Règles, Symptômes, Humeur (choix, jours, curseur, énergie, sommeil), confirmation avec « Annuler la saisie », alerte « Quitter sans enregistrer ? ».
  - Calendrier (mois navigable, règles notées, prévisions, fertilité, jour choisi, saisies) et Accueil (semaine, jours avant les règles, phase, dernière saisie). Vide si tout est effacé.
  - Moi : mode, Rappels et Confidentialité (interrupteurs mémorisés), verrouillage (code 1234), Supprimer (efface tout), page /demo, mise à jour.
- 53 écrans sur 53 + 4 animations : tous accessibles (maquette fidèle, convertie automatiquement).

- Étape 5 (animations) : ouverture du logo (0,8 s, une fois), saisie réussie (rond 0,3 s puis coche 0,4 s + vibration légère), attente (trois points après 0,5 s : code SMS, connexion), bébé qui flotte (4 s), toast qui monte (0,35 s), squelette (1,4 s, dans la maquette Chargement), enfoncement des boutons et cartes, `prefers-reduced-motion` respecté.

## Vérifié
- Navigateur (Chromium) : comparaison pixel à pixel des 53 écrans à 390 x 844 (écart < 1 % partout sauf Toast, voir ci-dessous) ; absence de débordement ou de contenu inaccessible à 320 x 568, 360 x 640 et 430 x 932 (`scripts/overflow.mjs`) ; parcours lancement -> compte -> accueil, saisie -> confirmation -> accueil -> calendrier.
- Tests : 51 (routes, saisie).

## Reste à faire
- Rien de bloquant. Voir « Écarts connus ».
- Écrans de pregnancy : le texte « 22 semaines » ne suit pas encore la semaine choisie (seul l'écran 8, 22 ou 36 change).

## Écarts connus
- Barre du bas : les onglets Explorer et Moi sont orange quand ils sont actifs (la maquette les laisse bleu-gris, incohérent avec Accueil et Calendrier).
- Écran Toast : montré en /demo sans la barre du bas (le toast réel s'affiche par-dessus).
- Verrouillage : désactivé par défaut (la maquette le montre activé), pour ne pas vous bloquer.
- Sur petits écrans (hauteur < 760 px) la page entière défile ; les maquettes supposent 844 px de haut.
- Accueil : la bande « Pour vous aujourd'hui » et les articles sont statiques (textes d'exemple).

## Décisions
- Écrans générés plutôt que réécrits à la main : fidélité maximale aux maquettes (`scripts/convert.mjs`).
- Le « + » de la barre du bas est posé par-dessus la barre.
- Dates : le calendrier part d'un cycle d'exemple de 28 jours (jour 21 aujourd'hui).

## Dernière release vérifiée
https://github.com/pauldjeuda/KIV/releases/tag/v0.1.8 (APK 5,5 Mo, pipeline verte). Chaque push produit une nouvelle release : prenez la plus récente (« Latest »).

## À vérifier sur votre téléphone
Installation par-dessus l'ancienne version, bouton retour Android, vibration, encoche et barre de gestes, appel des numéros 118/117/113, SMS à un proche, rendu des polices.

## Données réelles (BACKEND.md) : étape 1 sur 8

Fait dans le code (tests : 57 verts, build OK) :
- B1/B2 : « Aide et urgence » ouvre /aide, la cloche ouvre les rappels, les 5 raccourcis (Humeur, Douleur, Sommeil, Énergie, Autre) sont reliés.
- B3 : plus de faux cycle au premier lancement ; l'ancien cycle d'exemple est effacé au chargement. L'accueil affiche « notez vos règles » tant qu'il n'y a pas de règles. Les données d'exemple ne servent plus qu'à /demo.
- B14 : sauvegarde Android désactivée (allowBackup=false, règles d'extraction vides).
- Début du moteur : `src/domain/periods.ts` (règles = jours séparés de 3 jours au plus, « traces » seules ignorées) + tests.

À vérifier sur le téléphone : boutons de l'accueil, absence de cycle au premier lancement.
Autres défauts trouvés en plus : date lue une seule fois (pas de mise à jour à minuit), code verrou fixe 1234, texte de grossesse statique, tuile « Eau et repas » menant à Symptômes, « Après une perte » sans parcours.

### Étape 2 : base de données
- `src/data/db/` : une interface (ajout, liste, modification, suppression, réglages, effacement) avec deux réalisations : SQLite chiffré (`@capacitor-community/sqlite` 8.1.1, phrase secrète aléatoire rangée par le plugin dans le coffre Android, migrations par `user_version`) et une version en mémoire (navigateur, tests).
- L'ancien état (Preferences) est repris au premier lancement, sans le faux cycle, puis supprimé.
- « Supprimer mes données » efface le fichier de la base.
- Tests : 61 verts. À vérifier sur le téléphone : ouverture de la base chiffrée, données conservées après fermeture de l'app, migration depuis v0.1.11. Limite connue : le plugin n'a pas de fonction pour effacer la phrase secrète (traité à l'étape 4).
