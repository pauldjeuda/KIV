# Avancement

## Fait
- Étape 1 (pipeline) : projet Ionic React (Vite, TypeScript), Capacitor 8.7 + Android committé, clé de test `android/debug.keystore`, `versionCode` lu depuis `-PversionCode`, icône et écran de démarrage générés depuis `design/ecrans/Icons.html`, workflow `.github/workflows/apk.yml`.
  - Vérifié par la pipeline : tests, build, APK construit, release `v0.1.2` avec l'APK et son `.sha256`.
  - Premier essai en échec (lecture de `versionCode` dans build.gradle), corrigé.

## Reste à faire
2. Socle (thème, composants, SVG dans src/assets)
3. Navigation complète + /demo
4. Écrans par lots
5. Animations et finitions

## Décisions
- Zip déjà présent à la racine (identique) : rien à écraser. Aucun code Flutter dans le dépôt.
- Page d'accueil minimale pour valider la pipeline ; sera remplacée à l'étape 2/3.
- À vérifier sur le téléphone : installation de l'APK, icône, écran de démarrage orange.
