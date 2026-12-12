# Avancement

## Fait
- Étape 1 (pipeline) : projet Ionic React (Vite, TypeScript), Capacitor 8.7 + Android committé, clé de test `android/debug.keystore`, `versionCode` lu depuis `-PversionCode`, icône et écran de démarrage générés depuis `design/ecrans/Icons.html`, workflow `.github/workflows/apk.yml`.
  - Vérifié par la pipeline : tests, build, APK construit, releases avec l'APK et son `.sha256` (dernière vérifiée : v0.1.4, « Latest »).
  - Premier essai en échec (lecture de `versionCode` dans build.gradle), corrigé.
  - Les releases v0.1.2 et v0.1.3 étaient en « pré-version » (invisibles comme « Latest ») : workflow corrigé (`--latest`), v0.1.2/v0.1.3 restent en pré-version (modification impossible depuis la session).
  - Audit : APK = somme sha256 correcte, signé avec la clé de test (même certificat que v0.1.2), package cm.kiva.app, minSdk 24, versionCode croissant, icône et écran de démarrage contrôlés visuellement. `npm audit` : alertes modérées dans des outils de développement seulement.

## Reste à faire
2. Socle (thème, composants, SVG dans src/assets)
3. Navigation complète + /demo
4. Écrans par lots
5. Animations et finitions

## Décisions
- Zip déjà présent à la racine (identique) : rien à écraser. Aucun code Flutter dans le dépôt.
- Page d'accueil minimale pour valider la pipeline ; sera remplacée à l'étape 2/3.
- À vérifier sur le téléphone : installation de l'APK, icône, écran de démarrage orange.
