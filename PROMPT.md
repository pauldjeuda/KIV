Construis le front complet de Kiva en Ionic. Lis d'abord CLAUDE.md et docs/ECRANS.md en entier : ils font foi. Les maquettes sont dans design/ecrans.

OBJECTIF
Que j'installe l'APK sur mon téléphone et que je parcoure toute l'application : tous les écrans, une navigation fluide, les animations. C'est un prototype de front : données d'exemple, aucun serveur, aucune vraie authentification, pas de chiffrement, aucun secret GitHub. N'ajoute rien qui complique sans servir cet objectif.

Si ce dépôt contient déjà du code Flutter, ne le modifie pas sans me prévenir : explique-moi la situation et attends ma réponse. Si le dossier est dans un zip, décompresse-le à la racine du dépôt, fichiers cachés compris (.github).

ORDRE DE TRAVAIL
1. PIPELINE D'ABORD. Crée le projet Ionic React (Vite, TypeScript) à la racine, ajoute Capacitor et la plateforme Android, committe le dossier android/. Utilise le workflow .github/workflows/apk.yml fourni (il n'a pas encore été essayé : corrige-le si besoin).
   - Scripts npm : `test` (Vitest, sans mode surveillance) et `build`.
   - Signature : une clé de test dédiée dans android/debug.keystore, committée et utilisée par le build debug, pour qu'une nouvelle version s'installe par-dessus l'ancienne. Elle ne servira jamais à une vraie publication.
   - build.gradle lit la propriété versionCode.
   - Icône et écran de démarrage à partir de design/ecrans/Icons.html.
   Pousse une page d'accueil minimale, attends que la pipeline soit verte et vérifie que la release contient l'APK. Donne-moi le lien.
2. SOCLE. Thème (couleurs, polices embarquées), composants réutilisables (bouton, carte-ligne, puce, feuille, en-tête illustré, barre du bas, toast, squelette, page d'état), SVG extraits dans src/assets.
3. NAVIGATION COMPLÈTE avec toutes les routes de docs/ECRANS.md, même vides, et la page /demo.
4. ÉCRANS par lots : lancement et compte ; accueil et saisie ; calendrier ; grossesse ; après la naissance et perte ; aide ; explorer et moi ; états et pop-ups.
5. ANIMATIONS et finitions.

COMMENT GÉRER LES ÉCRANS
- Un composant par écran dans src/pages/<zone>/, les éléments communs dans src/components/.
- Un même écran avec plusieurs états (grossesse par semaine, erreur de code, calendrier vide) = un seul composant.
- Les données d'exemple et les textes dans src/data/, pas dans les composants.
- Les choix de l'utilisatrice (mode, saisies, réglages) sont gardés avec @capacitor/preferences : ce que je saisis doit apparaître dans le calendrier et l'accueil. « Supprimer » efface tout.

QUALITÉ
- Fidélité aux maquettes. Compare avec des captures du navigateur en 390 x 844 et vérifie aussi à 360 x 640. Signale les écarts.
- Aucun bouton mort, aucun débordement, retour Android correct.
- Des tests pour les routes (chaque route affiche son écran) et pour la saisie.

FAÇON DE FAIRE
- Avance sans me demander de valider chaque détail. Arrête-toi seulement si une décision me revient, avant de supprimer quelque chose, ou si tu es bloqué.
- Un commit et un push à la fin de chaque étape ou lot : chaque push vert produit une release. Vérifie son résultat avant de passer à la suite.
- Tiens AVANCEMENT.md à jour : fait, reste à faire, décisions.
- Ne dis pas qu'une chose marche sans l'avoir vérifiée. Sépare « vérifié dans le navigateur », « vérifié par la pipeline » et « à vérifier sur mon téléphone ».
