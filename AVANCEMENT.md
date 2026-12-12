# Avancement

## Méthode
Les maquettes (`design/ecrans/*.html`) sont converties automatiquement en composants React par `scripts/convert.mjs` (`node scripts/convert.mjs`) : styles, SVG, textes identiques. Les gros SVG sont extraits dans `src/assets/`. Les liens des maquettes deviennent de vraies routes (`src/data/routes.ts`) ; un lien vers soi-même affiche le toast « Bientôt disponible ». La barre du bas est un composant à part (`src/components/TabBar.tsx`). Captures comparatives : `node scripts/shots.mjs <dossier> <largeur> <hauteur> <Noms...>` (serveur `npx vite` lancé).

## Fait
- Étape 1 : pipeline (projet Ionic, Capacitor Android, clé de test, icône, workflow, releases). Vérifié par la pipeline.
- Étape 2 (socle) : thème et polices embarquées (Baloo 2, Nunito), `Screen`, `A` (lien), `TabBar`, toast, transitions (glissement, montée des feuilles, fondu des onglets), retour Android, stockage `@capacitor/preferences` (`src/data/store.ts`).
- Étape 3 (navigation) : toutes les routes de `docs/ECRANS.md`, page `/demo` (liste de tous les écrans) et `/demo/<Nom>` pour ouvrir n'importe quelle maquette.
- 55 écrans convertis (sur 55 écrans + 4 animations) et accessibles. Vérifié dans le navigateur (390 x 844) : Accueil, Saisie, Profil, navigation par onglets ; tests de routes (47) verts.

## Reste à faire
- Comportements : saisie qui alimente calendrier et accueil, code SMS (4921) et erreur, verrouillage (1234), « Supprimer », choix du mode et de la semaine, feuilles Quitter / Toast.
- Captures 390 x 844 et 360 x 640 de chaque écran, liste des écarts.
- Animations (ouverture, succès, attente, bébé), finitions.

## Écarts connus
- (à compléter après les captures)

## Décisions
- Écrans générés plutôt que réécrits à la main : fidélité maximale aux maquettes.
- Le « + » de la barre du bas est posé par-dessus la barre (la barre Ionic n'accepte que des onglets).
- Dernière release : voir ci-dessous.
