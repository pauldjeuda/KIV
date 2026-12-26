# Avancement

## Méthode
Les maquettes (`design/ecrans/*.html`) ont été converties en composants React (le script `convert.mjs` est supprimé : les écrans se modifient maintenant à la main) (`node scripts/convert.mjs`) : styles, SVG, textes identiques. Les gros SVG sont extraits dans `src/assets/`. Les liens des maquettes deviennent de vraies routes (`src/data/routes.ts`) ; un lien vers soi-même affiche le toast « Bientôt disponible ». La barre du bas est un composant à part (`src/components/TabBar.tsx`). Captures comparatives : `node scripts/shots.mjs <dossier> <largeur> <hauteur> <Noms...>` (serveur `npx vite` lancé).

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
- Rien de bloquant : les 8 étapes de BACKEND.md (section G) et les 4 points de la section E sont faits.
- Non demandé, à décider : réécrire en vrais composants React les écrans encore pilotés par `src/behaviors/*.ts` (ils cherchent des textes dans la page). Cela rendrait le code plus solide mais risque de changer l'apparence ; l'ensemble marche et est testé tel quel.
- À vérifier sur le téléphone (je ne peux pas le faire ici) : base chiffrée, notifications, GPS, SMS, PDF partagé, fenêtre d'empreinte, changement d'icône.
- Contenus médicaux : textes d'exemple, en attente de relecture par une sage-femme ou un médecin.

## Écarts connus
- Barre du bas : les onglets Explorer et Moi sont orange quand ils sont actifs (la maquette les laisse bleu-gris, incohérent avec Accueil et Calendrier).
- Écran Toast : montré en /demo sans la barre du bas (le toast réel s'affiche par-dessus).
- Verrouillage : désactivé par défaut (la maquette le montre activé), pour ne pas vous bloquer.
- Sur petits écrans (hauteur < 760 px) la page entière défile ; les maquettes supposent 844 px de haut.
- « Rendez-vous médicaux » (Rappels) ne programme rien : voir étape 5.

## Décisions
- Écrans générés plutôt que réécrits à la main : fidélité maximale aux maquettes (script supprimé depuis).
- Le « + » de la barre du bas est posé par-dessus la barre.
- Dates : plus aucun cycle d'exemple ; sans règles notées, l'accueil dit « notez vos règles ». Les données d'exemple n'existent que dans /demo.

## Dernière release vérifiée
https://github.com/pauldjeuda/KIV/releases/tag/v0.1.21 (pipeline verte, 164 tests). Chaque push produit une nouvelle release : prenez la plus récente (« Latest »).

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

### Étape 3 (partie 1 sur 2) : moteur de cycle et écrans reliés
Fait (tests : 80 verts) :
- `src/domain/cycle.ts` : cycle = écart entre deux débuts de règles (18 à 60 jours), médiane des 6 derniers, 28 jours par défaut signalé, ovulation = prochaines règles − 14, fertilité de −5 à +1, rien avant 3 cycles ou si l'écart atteint 8 jours (fourchette à la place), retard compté, conseil neutre après 7 jours, question si un écart est proche du double. Tests : 12 cas limites.
- Le début des règles se déduit des saisies (B4, B5, B6, B12 en partie) : saisir d'anciennes règles ne remplace plus le dernier début ; annuler une saisie rétablit exactement l'état d'avant. Correction d'un vrai défaut : deux saisies dans la même milliseconde avaient le même identifiant.
- Accueil et Calendrier utilisent le moteur (retard, conseil, « des règles ont-elles été oubliées ? »). Le calendrier ne prévoit que le prochain cycle.
- Date relue au retour dans l'app et toutes les 30 s (minuit).
- Règles : « Hier » et jours passés pris en compte (B7), flèches ‹ › [NOUVEAU] pour changer de semaine, jours à venir refusés.
- Symptômes et Humeur : vides au départ, date propre à chaque saisie (B8).
- « Je ne m'en souviens pas » ouvre le calendrier sans prévision (B9).
- Analyses calculées sur les vraies données, message « pas assez de cycles ».

Reste pour l'étape 3 (partie 2) : sélecteur de date « Autre date », texte Rappel/Note [NOUVEAU], toucher un jour du calendrier pour voir/modifier/supprimer, réécriture en composants React des écrans touchés (la recherche par texte dans le DOM existe encore), suppression de `scripts/convert.mjs`.
À vérifier sur le téléphone : tout ce qui précède.

### Étape 3 (partie 2 sur 2)
- « Autre date » ouvre le sélecteur de date du téléphone (jours à venir refusés) [vérifié par test ; à vérifier sur le téléphone].
- Rappel et Note : fenêtre pour écrire le texte [NOUVEAU], un texte vide est refusé.
- Calendrier : liste des saisies du jour choisi, avec Modifier (notes) et Supprimer, annulation possible [NOUVEAU].
- `scripts/convert.mjs` supprimé (demandé par BACKEND.md section C). Tests : 83 verts.
- Pas fait : réécriture complète en composants React. Les écrans Saisie, Règles, Symptômes, Humeur, Accueil, Calendrier, Analyses utilisent encore la recherche par texte dans la page (`src/behaviors`), car les réécrire risquait de changer l'apparence. Je les réécrirai écran par écran quand j'en ai besoin pour les étapes suivantes.

### Étape 4 : code, export, suppression
- Code de verrouillage réel : empreinte PBKDF2-SHA256 (150 000 tours, sel aléatoire), jamais le code en clair. Activer = choisir puis confirmer le code ; changer = ancien code puis nouveau ; retirer = ancien code. Après 5 erreurs : attente de 30 s, 1 min, 5 min, 15 min, puis 1 h (gardée même si l'app est fermée). L'écran du code revient après 30 s en arrière-plan.
- L'ancien code d'essai (1234) n'existe plus ; un ancien « code activé » sans empreinte est désactivé au chargement.
- « Code oublié ? » : section E, en attente de votre décision. Le lien affiche seulement « pas encore disponible ». Risque : un code oublié ne peut être récupéré qu'en effaçant les données de l'application.
- Export (B13) : fichier JSON écrit dans le cache puis proposé au partage Android (`@capacitor/filesystem` et `@capacitor/share` 8.x), supprimé ensuite. Avertissement « non chiffré » avant l'export. Le code n'y figure pas.
- Suppression : efface le fichier de la base (saisies, réglages, empreinte du code), les anciennes préférences et le fichier d'export. Limite : le plugin ne permet pas d'effacer la phrase secrète elle-même.
- Section A non touchée. Tests : 90 verts.
- À vérifier sur le téléphone : partage du fichier, code après mise en arrière-plan, attente après 5 erreurs, suppression puis relance.

### Étape 5 : notifications
- Vraie demande de permission Android (écran « Voulez-vous des rappels ? » et enregistrement des rappels) ; `POST_NOTIFICATIONS` ajoutée.
- Rappels locaux (`@capacitor/local-notifications` 8.x), recalculés à chaque changement et au lancement :
  - Mes prochaines règles : 2 jours avant la date estimée, à 9 h (rien si pas de règles notées, si la date est passée ou en cas de retard).
  - Noter mon humeur : chaque soir à 20 h. Boire de l'eau : 9 h, 13 h, 17 h.
  - Texte discret, sans détail de santé (« Un rappel pour vous… »).
- Les interrupteurs démarrent éteints : rien n'est programmé tant que vous n'avez pas choisi. La suppression des données annule les rappels.
- Limite : « Rendez-vous médicaux » ne programme rien (aucune date de rendez-vous n'existe dans Kiva) ; un message le dit.
- Tests : 97 verts. À vérifier sur le téléphone : la fenêtre de permission, l'arrivée des notifications aux heures prévues (les heures sont approximatives : Android peut les décaler de quelques minutes), le redémarrage du téléphone.

### Étape 6 : grossesse
- `src/domain/pregnancy.ts` : terme = dernières règles + 280 jours, semaines révolues (SA), trimestre, semaines restantes, contrôles de dates (règles pas dans le futur ni > 300 jours ; terme entre −14 et +280 jours). Tests : 7 cas.
- Accueil grossesse : semaine, trimestre, terme (mois), taille, poids et comparaison calculés. [NOUVEAU] bouton « Indiquer / Changer mes dates » : dernières règles, ou « Je connais le terme ». Sans date, aucune semaine inventée.
- Contenu embarqué par semaine, de 4 à 42 SA (`src/content/semaines.ts`) : bébé, mon corps, conseils, à demander. **Textes d'exemple, non validés** ; tailles et poids = repères approximatifs.
- « Semaine après semaine » : semaine en cours repérée, toucher une semaine ouvre son contenu ; « Mon bébé » et « Cette semaine » (3 onglets actifs) suivent la semaine regardée. Depuis l'accueil, c'est toujours la semaine en cours.
- Mon suivi [NOUVEAU] : ajouter un rendez-vous (titre + date), le marquer fait, le supprimer ; « Mes questions à poser » (une par ligne). Plus de rendez-vous inventés.
- Valise : cases gardées, compteur réel (accueil du 3e trimestre compris).
- Pas encore fait : « Mon bébé est né » → date de naissance (étape 7) ; « Ma grossesse s'est arrêtée » (étape 7).
- Tests : 114 verts. À vérifier sur le téléphone : saisie des dates, rendez-vous, valise après fermeture de l'app.

### Étape 7 : après la naissance et perte de grossesse
- `src/domain/baby.ts` : jour de vie, résumé du jour, « il y a… », alerte moral (3 dernières réponses sur 14 jours toutes tristes/inquiètes). Tests : 6 cas.
- « Mon bébé est né » (valise) : demande la date de naissance, termine la grossesse, ouvre le suivi après la naissance. Accueil : « Jour N » calculé ; [NOUVEAU] « Indiquer / Changer la date de naissance ». Sans date, aucun jour inventé.
- Tétées et couches : compteurs du jour réels, historique horodaté, suppression ; [NOUVEAU] « Ajouter une couche » et « Ajouter un sommeil » (durée en minutes).
- Moral : rien de précoché, réponse enregistrée (B11) ; après 3 réponses tristes ou inquiètes de suite, l'aide est proposée.
- Perte (B11, B12) : seules les cases cochées sont appliquées. « Arrêter le suivi » ferme la grossesse (mode cycle) et les règles d'avant ne servent plus aux prévisions ; « Ne plus voir… » cache les contenus bébé dans Explorer ; « Suspendre les rappels » les coupe. Sans case cochée, rien ne change. Aucune image de bébé, aucune célébration.
- Ressenti (B10) : texte vraiment gardé sur le téléphone (base chiffrée), modifiable ; [NOUVEAU] « Effacer mon texte ». Il n'est jamais inclus dans l'export.
- Signes (« Que ressentez-vous ? ») : cases vides à chaque ouverture ; un seul signe coché met l'appel au 118 en avant ; aucun diagnostic.
- « Après une perte » (choix d'objectif) ouvre le parcours perte.
- Tests : 129 verts. À vérifier sur le téléphone : tout ce parcours, après fermeture de l'app.

### Étape 8 : proches, explorer, rapport médecin, Moi
- Prévenir un proche : contacts à vous (ajouter, choisir, supprimer ; numéro camerounais mis en forme +237), message modifiable, « Joindre ma position » (GPS demandé seulement si coché ; sans position, le message part quand même), « Indiquer que je suis enceinte » ajoute une phrase. L'envoi ouvre l'application SMS du téléphone avec le message prêt : c'est vous qui appuyez sur Envoyer. Permissions de localisation ajoutées.
- Explorer : 13 articles embarqués, recherche (sans accents ni majuscules) et filtres par catégorie ; la page Article affiche le vrai texte ; Nutrition : onglets Fer, Calcium, Hydratation avec leurs listes. Après une perte, les contenus grossesse et bébé sont cachés. **Textes d'exemple, en attente de relecture médicale** (mention gardée sur chaque article).
- Rapport pour mon médecin : PDF fabriqué sur le téléphone (jsPDF), avec avertissement « non chiffré » avant la création, puis partage Android ; le fichier est supprimé du cache ensuite. Contenu : cycle, règles notées, symptômes, humeur, grossesse si en cours ; aucun diagnostic.
- Moi : compteurs réels (proches, rappels actifs) ; [NOUVEAU] prénom choisi par vous (« Bonjour » seul tant qu'il n'est pas donné ; plus d'« Amina »).
- Correction : les éléments cachés puis remontrés gardent leur affichage d'origine (analyses, explorer, grossesse).
- Tests : 149 verts. À vérifier sur le téléphone : SMS prêt à l'envoi, demande de localisation, PDF partagé, recherche.

### Section E (décisions prises par vous)
Faits : suivi de l'activité sexuelle, code oublié par question secrète, empreinte digitale, icône discrète.
- **Code oublié, question secrète** : après avoir choisi le code, vous choisissez une question et une réponse (gardée seulement sous forme d'empreinte, sans accents ni majuscules). « Code oublié ? » pose la question ; la bonne réponse permet de choisir un nouveau code. Même attente qu'après un mauvais code (30 s dès la 5e erreur, puis jusqu'à 1 h). Sans question choisie : « Tout effacer » après confirmation. Compromis connu : une réponse facile à deviner affaiblit le code.
- **Suivi de l'activité sexuelle** : désactivé par défaut (Confidentialité). Activé, une tuile « Intimité » apparaît dans Ajouter [NOUVEAU] (protégé / non protégé / ne pas préciser). Discret : ni point sur le calendrier, ni résumé, ni accueil, ni rapport médecin ; visible seulement dans la liste d'un jour choisi. Désactivé, les saisies sont masquées (et absentes de l'export).
- Tests : 157 verts. À vérifier sur le téléphone : le parcours « code oublié », la tuile Intimité.
- **Empreinte digitale** (plugin `@aparajita/capacitor-biometric-auth` 10.0.0, compatible Capacitor 8) : [NOUVEAU] interrupteur « Empreinte digitale » dans Confidentialité. Il exige d'abord un code actif, puis une empreinte reconnue par le téléphone. À l'ouverture, l'empreinte est proposée tout de suite, avec un lien « Utiliser mon empreinte » ; le code reste toujours possible (aucune empreinte enregistrée ou refusée = on tape le code). Retirer le code retire aussi l'empreinte. Permission `USE_BIOMETRIC` ajoutée.
- **Icône discrète** : l'interrupteur existant change le nom et l'icône sur l'écran d'accueil du téléphone (Kiva ↔ « Notes », icône de bloc-notes gris). Code Android : deux `activity-alias` dans le manifeste et un petit plugin `KivaIconPlugin` ; « Tout effacer » remet Kiva. Dans le navigateur, un message dit que ce n'est possible que sur le téléphone.
- Vérifié : 164 tests verts (dont 7 nouveaux, plugins simulés), build, compilation Android par la pipeline. **À vérifier sur le téléphone** : la fenêtre d'empreinte, le changement réel d'icône et de nom (certains lanceurs mettent quelques secondes ; l'icône peut disparaître un instant), l'ouverture de l'application depuis la nouvelle icône.

### INTEGRATION.md, partie 1 : authentification (Firebase)
- Paquets : `@capacitor-firebase/authentication` 8.7.0 et `firebase` 12.x (pas de 13). Plugin natif Android ; `google-services.json` lu seulement s'il existe dans `android/app/`.
- **Google** : le bouton ouvre la vraie connexion Google. **E-mail** : Connexion branchée ; [NOUVEAU] écran « Créer un compte » (e-mail, mot de passe 8 caractères minimum, confirmation) ; Récupération par e-mail seulement (message de réinitialisation Firebase, même réponse que l'adresse existe ou non).
- Le code SMS reste simulé (Compte par téléphone inchangé). « Continuer sans compte » marche toujours, sans réseau.
- Prénom : repris du nom Google s'il n'est pas déjà choisi. [NOUVEAU] « Me déconnecter » dans Moi quand un compte est connecté (les données restent sur le téléphone).
- « Supprimer mon compte » : avec compte, réauthentification (mot de passe ou fenêtre Google), suppression du compte en ligne, puis effacement local. Si le compte en ligne n'a pas pu être supprimé (réseau), rien n'est effacé et un message le dit. Pas de Firestore : aucun document à effacer pour l'instant.
- Aucune donnée de santé n'est envoyée : seuls l'e-mail et le nom du compte sont connus de Firebase et gardés sur le téléphone.
- Tests : 184 verts (comptes simulés). **À vérifier sur le téléphone** : connexion Google, création et connexion e-mail, message de réinitialisation reçu, déconnexion, suppression du compte, usage sans réseau.
- Après la connexion : [NOUVEAU] carte de compte dans Moi (photo Google, sinon l'initiale ; nom ; e-mail ; « Connectée avec Google / par e-mail » ; « Me déconnecter »). Nom, photo et e-mail sont remis à jour au démarrage quand il y a du réseau. La photo est lue en ligne chez Google (sans réseau, l'initiale s'affiche). Tests : 188 verts.

### INTEGRATION.md, étape 2 : hors connexion et mise à jour
- **Hors connexion** (`@capacitor/network` 8) : quand le réseau se perd, l'écran « Vous êtes hors connexion » s'ouvre **une seule fois par ouverture de l'application**, jamais pendant le code ni l'introduction. « Réessayer » vérifie vraiment : « Toujours hors connexion. Kiva marche quand même. » ou « Connexion rétablie ». Rien ne bloque : tout reste utilisable sans réseau. (Le texte de l'écran parle d'envoi plus tard : aucune sauvegarde n'existe encore, voir partie 3.)
- **Mise à jour** : 4 secondes après l'ouverture, l'application lit le document public `config/version` (Firestore, lecture seule, sans clé ni donnée personnelle) et le compare à son numéro de version (versionCode = numéro de la pipeline). Si plus récent : écran « Une nouvelle version est prête ». « Mettre à jour » ouvre le lien du document ; « Plus tard » ne redemande pas avant la prochaine ouverture. Sans réseau, sans base ou sans document : rien ne s'affiche, aucune erreur.
- **À faire dans la console Firebase (une fois)** : Firestore Database, créer la base (formule Spark, région au choix, elle ne se change pas), coller les règles de INTEGRATION.md, puis créer la collection `config`, document `version`, avec `versionCode` (nombre entier, par exemple 30) et `url` (texte, lien https de la page de téléchargement, par exemple la page « Releases » du dépôt).
- Tests : 197 verts. À vérifier sur le téléphone : mode avion → écran hors connexion (une fois) ; « Réessayer » ; avec le document `config/version` à un numéro plus grand que celui installé → écran de mise à jour.

### INTEGRATION.md, étape 3 : sauvegarde chiffrée (essai, données fictives seulement)
- Dans Confidentialité [NOUVEAU] : interrupteur « Sauvegarde chiffrée » (éteint par défaut), « Sauvegarder maintenant », « Restaurer ma sauvegarde ».
- Activation : compte connecté obligatoire, puis consentement séparé (copie envoyée à Google/Firebase, hébergé hors du Cameroun ; mot de passe perdu = copie illisible ; essai avec données fictives), puis mot de passe de sauvegarde (8 caractères, confirmé). Le mot de passe n'est jamais gardé : il est redemandé à chaque sauvegarde et restauration.
- Chiffrement sur le téléphone : AES-256-GCM, clé dérivée du mot de passe (PBKDF2-SHA256, 250 000 tours, sel et vecteur aléatoires). Firestore ne reçoit que le bloc chiffré et la date, dans `users/<identifiant>/backup/latest` (règles : seul le propriétaire y accède). Contenu sauvegardé : saisies et réglages ; **jamais** le code, l'empreinte, le compte ni l'état de l'interface.
- Restauration : mot de passe, lecture, aperçu (date, nombre de saisies), confirmation, puis remplacement des données du téléphone. Mauvais mot de passe ou copie abîmée : refus clair. La base du téléphone reste la référence.
- Arrêt : choix de supprimer ou garder la copie en ligne. « Supprimer mon compte » efface d'abord la copie en ligne, puis le compte, puis les données locales.
- Limite : une seule copie (la dernière) ; pas de synchronisation automatique ; taille limitée à environ 0,9 Mo (refus clair au-delà).
- Tests : 226 verts (chiffrement, relecture, Firestore simulé, écrans). **À vérifier sur le téléphone**, avec Firestore créé et ses règles publiées : activation, « Sauvegarder maintenant », puis effacement des données (ou autre téléphone) et « Restaurer ».
- Avant de vraies utilisatrices : vérification par un juriste (loi n° 2024/017, transfert hors du Cameroun).

### Mise à jour automatique dans l'application (remplace la lecture de `config/version`)
- **Détection automatique** : 4 secondes après l'ouverture, puis au retour dans l'application (au plus une fois par heure), Kiva lit la dernière release publique du dépôt (`api.github.com`, sans rien envoyer de personnel). Aucune manipulation dans Firebase : chaque push qui fabrique une release fait apparaître la mise à jour. Le numéro de la release (v0.1.N) est comparé au numéro de version installé. L'écran « Une nouvelle version est prête » s'ouvre (jamais pendant le code ni l'introduction) et affiche [NOUVEAU] le numéro et la taille.
- **Téléchargement dans l'application** : « Mettre à jour » télécharge l'APK dans le cache de Kiva avec la progression (« Téléchargement… 42 % »), vérifie sa somme de contrôle SHA-256 (donnée par GitHub, ou fichier `.sha256` de la release), puis ouvre l'installateur d'Android. Sans somme valide, ou si elle ne correspond pas : rien n'est installé et le fichier est supprimé. Seuls les liens du dépôt `pauldjeuda/KIV` sont acceptés.
- **Autorisation Android** : la première fois, Android demande d'« autoriser depuis cette source » : Kiva l'explique, ouvre la page de réglages, puis il faut revenir et appuyer de nouveau. Permission ajoutée : `REQUEST_INSTALL_PACKAGES`. Le fichier téléchargé est supprimé à l'ouverture suivante.
- Mise à jour par-dessus l'ancienne version : possible parce que toutes les releases sont signées avec la même clé de test (`android/debug.keystore`).
- Tests : 245 verts (lecture de la release, liens refusés, somme de contrôle, téléchargement simulé, écran). **À vérifier sur le téléphone** : voir le message de fin de session (installer une release, puis en publier une plus récente).

### Correction : création de compte et connexion
- **Cause trouvée pour l'e-mail** : le fournisseur « E-mail/Mot de passe » n'est pas activé dans Firebase (la console répond `OPERATION_NOT_ALLOWED` à une création de compte, testé depuis l'API avec la clé du projet ; le compte jetable n'a pas été créé). Il faut l'activer : Authentication, Méthode de connexion, E-mail/Mot de passe, Activer, Enregistrer. Google, lui, est bien activé côté serveur.
- **Écran grisé** : une demande sans réponse laissait le bouton grisé pour toujours. Maintenant : message « Connexion en cours… », abandon automatique après 45 s (e-mail) ou 2 min (Google) avec un message clair, et le bouton redevient utilisable.
- **Google** : sélecteur moderne d'Android d'abord ; si le téléphone ne sait pas l'afficher (erreur autre qu'annulation ou réseau), repli automatique sur l'ancien sélecteur de comptes.
- **Messages** : « mode non activé », « clé ou empreinte non reconnue », « aucun compte Google sur le téléphone », « pas de réponse », et pour toute erreur inconnue le code technique est affiché entre parenthèses pour diagnostic.
- Tests : 257 verts (plugin simulé : repli Google, annulation, délai, e-mail non activé). **À vérifier sur le téléphone** une fois E-mail/Mot de passe activé : création de compte, connexion, Google.
- Suite : E-mail/Mot de passe activé ; test depuis l'API avec la clé du projet : création, connexion, mauvais mot de passe (`INVALID_LOGIN_CREDENTIALS`) et suppression d'un compte jetable (supprimé) fonctionnent. L'APK v0.1.33 contient bien la configuration Firebase, les plugins et l'identifiant Google. Abandon ramené à 30 s ; un blocage indique l'étape atteinte (« chargement du service » ou « réponse de Firebase »). Ce qui n'a pas pu être vérifié ici : le comportement sur le téléphone.

### Cause réelle du blocage de la connexion (corrigée)
- Un plugin Capacitor répond « présent » à n'importe quel nom de méthode, y compris `then`. Le code renvoyait le plugin depuis une fonction `async` : JavaScript le prenait pour une promesse et attendait sa réponse pour toujours. Résultat : la connexion e-mail, Google, l'empreinte et la sauvegarde ne répondaient jamais (écran grisé, « pas de réponse », aucune fenêtre Google). Les tests ne le voyaient pas car leurs faux plugins étaient de simples objets.
- Corrigé : plugins importés directement et appelés sans passer par une fonction `async` (règle écrite en commentaire dans `src/data/auth.ts`). Nouveaux tests avec un faux plugin qui se comporte comme Capacitor (le test échoue avec l'ancien code, passe avec le nouveau). 259 tests verts.
- **À vérifier sur le téléphone** : création de compte e-mail, connexion e-mail, fenêtre de choix du compte Google, empreinte, sauvegarde.

### Page Moi : retouches demandées
- Retiré : le bouton « Indiquer / Changer mon prénom » (le prénom vient du compte Google ; sans compte, « Bonjour » seul) et la ligne « Démo : tous les écrans » (la page /demo existe toujours par son adresse).
- La carte du compte (photo, nom, e-mail, fournisseur) n'a plus de bouton. À la place de « Démo », sous « Aide et urgence » : [NOUVEAU] ligne **« Se déconnecter »**, visible seulement avec un compte connecté.
- Déconnexion : confirmation, puis déconnexion de Firebase, puis retour à l'écran Compte avec « Vous êtes déconnectée ». Vos données restent sur le téléphone. La déconnexion est maintenant fiable : en cas d'erreur, on reste connectée avec un message (au lieu de faire semblant) ; la sauvegarde chiffrée est désactivée (la copie en ligne reste) ; un compte oublié ici n'est plus « réveillé » au démarrage.
- Fenêtres de confirmation : le « + » de la barre du bas passait par-dessus (il est dans `<body>`, la fenêtre était dans l'application). Fenêtres et attente sont maintenant aussi dans `<body>`. Vérifié par capture à 390 x 844.
- Tests : 263 verts. À vérifier sur le téléphone : la ligne « Se déconnecter », la fenêtre sans le « + », le retour à l'écran Compte.

## Inventaire « Bientôt disponible » et pages manquantes
Un test a cliqué sur chaque bouton de chaque écran. Éléments qui n'ouvraient rien, maintenant reliés :
- Accueil, 5 cartes « À lire » : ouvrent un article (sommeil, fer, règles douloureuses, et 2 nouveaux : « Respirer 5 minutes », « Le folong »).
- Cette semaine, 9 cartes : article si possible (Jambes lourdes [nouveau], Bien manger, Mieux dormir…), sinon une fenêtre d'explication.
- Votre bébé : « Son visage » et « Son ouïe » ouvrent une explication (texte d'exemple).
- Soutien : « Parler à une sage-femme » : numéro saisi par la personne (gardé sur le téléphone), puis Appeler / SMS / Changer.
- « Je n'ai rien reçu » (code SMS) fonctionne déjà sur le vrai écran (code simulé 4921) ; le message n'apparaît que dans la galerie /demo.
Textes d'exemple, non validés. Nouveau test : src/etape9.test.tsx.

## Audit de navigation : écrans blancs
Cause 1 : le routeur change à chaque navigation, ce qui relançait le code de l'écran ; l'écran Article, qui n'acceptait pas d'être relancé, plantait et laissait un écran blanc au retour. Maintenant le code d'un écran ne se lance qu'une fois, et une erreur ne peut plus blanchir l'écran.
Cause 2 : l'écran Article restait en mémoire et montrait toujours le premier article ouvert. Il se met à jour à chaque choix. Même correction pour « Cette semaine ».
Vérifié dans un navigateur : 46 écrans, chaque bouton cliqué puis retour : aucun écran blanc, aucune erreur.

## Moi : ligne de connexion toujours visible
La ligne sous « Aide et urgence » est maintenant toujours là : « Se déconnecter » si un compte est connecté, « Se connecter » sinon (ouvre l'écran Compte). Elle était cachée sans compte, et collée sous la barre du bas (il fallait faire défiler). La déconnexion efface le compte du téléphone même si la déconnexion en ligne échoue ; les données restent sur le téléphone.

## Code de connexion par e-mail (remplace le SMS simulé)
- Écran Compte : champ « Adresse e-mail » à la place du téléphone ; le bouton « E-mail » devient « Mot de passe ».
- Écran du code : 6 cases (au lieu de 4), adresse masquée, compte à rebours de 60 s, vrai renvoi, vrai contrôle. Le code 4921 n'existe plus.
- Service d'envoi : script Google gratuit `docs/apps-script/Code.gs` (guide : `docs/CODE-EMAIL.md`). Testé ici en simulation (envoi, bon et mauvais code, 5 essais, rejeu refusé, signature du jeton). Pas encore testé avec un vrai Google : il manque l'URL du script (`URL_SERVICE_CODE` dans `src/data/codeMail.ts`).
- Adresse du script Google ajoutée (URL_SERVICE_CODE) : le code par e-mail est activé. Test réel à faire sur le téléphone.
- « Continuer sans compte » déconnecte vraiment l'ancien compte (Firebase + téléphone) au lieu de le laisser affiché.

## Revue générale : manques trouvés et corrigés
- Compte créé par code e-mail : la suppression du compte demandait un mot de passe qu'il n'a pas. Maintenant : un nouveau code est envoyé et demandé.
- Compte créé par code e-mail : au démarrage, l'e-mail du compte était effacé (Firebase ne le connaît pas). Corrigé : l'e-mail gardé sur le téléphone n'est plus écrasé par une valeur vide.
- Envoi du code sur le téléphone : requête native (évite un blocage possible du navigateur intégré avec Google).
- Sécurité : jsPDF 3 -> 4.2.1 (faille critique signalée ; changement de version majeure, rapport PDF testé). Restent 6 alertes « high » dans Firebase/grpc (code serveur, non utilisé dans l'application) : à surveiller, pas de correctif sans changer de version majeure de Capacitor Firebase.
- Documentation (ECRANS.md) mise à jour.

## Contenus enrichis (articles, conseils, signes d'alerte)
- Articles : 16 -> 44 (cycle, santé intime, grossesse, nutrition, bien-être, bébé). La carte « Quand consulter ? » et le bouton « Noter mes règles » s'adaptent au sujet.
- Conseils par semaine : 38 conseils avec explication complète ; 3 par semaine, différents d'une semaine à l'autre ; ceux qui ont un article l'ouvrent.
- Signes d'alerte : 7 -> 60, en 3 onglets (Enceinte, Après la naissance avec les signes du bébé, Autre). Deux niveaux : « urgent » (appeler le 118 ou aller à la maternité) et « consulter aujourd'hui ». Signes du bébé masqués en mode perte.
- Tests de qualité (quantité, doublons, jamais de SAMU/119, jamais de diagnostic). Sources et limites : docs/CONTENUS.md. TEXTES D'EXEMPLE, NON VALIDÉS.

## Carnet de santé du bébé [NOUVEAU]
- Écran `/naissance/carnet` (carte « Carnet de santé » sur l'accueil du mode naissance) : calendrier de vaccination d'exemple (naissance, 6, 10, 14 semaines, 9 mois) avec dates prévues calculées depuis la naissance, statuts (fait, prévu, à faire, à rattraper), prochain rendez-vous mis en avant ; poids et taille avec courbe ; visites.
- Rappels de vaccins (option dans le carnet) : notification discrète 2 jours avant la date prévue.
- Les nouvelles données (vaccins, mesures, visites) sont dans la sauvegarde chiffrée et l'export.
- CALENDRIER D'EXEMPLE, NON VALIDÉ : à comparer au programme élargi de vaccination du Cameroun. Aucun jugement sur la croissance.
- Tests : `src/domain/carnet.test.ts`, `src/etape12.test.tsx`.

## Anglais [NOUVEAU]
- Bouton « English / Français » sur le premier écran (Bienvenue) et dans « Moi », en haut au centre. Le changement recharge l'application ; le choix est gardé sur le téléphone. Le français reste la langue par défaut.
- Méthode : les écrans restent écrits en français ; en anglais, un traducteur (src/i18n/Traducteur.tsx) remplace chaque texte affiché par sa traduction (dictionnaire src/i18n/en_ui.ts et src/i18n/parts/). Les textes avec un nombre ou un nom utilisent des modèles (`{}`). Un texte sans traduction reste en français (jamais de vide).
- Les comportements des écrans continuent de chercher par texte français (`txt()` relit le texte d'origine). Les libellés d'accessibilité (aria-label : Fermer, Retour…) restent en français : les écrans s'en servent pour se repérer. Limite connue : un lecteur d'écran les lit en français.
- Traduits aussi : articles (44), conseils (38), signes d'alerte (60), semaines 4 à 42, listes de nutrition, calendrier de vaccination, messages et fenêtres, notifications, SMS d'aide, rapport PDF, recherche d'articles (cherche aussi en anglais), dates (mois et jours).
- Numéros d'urgence inchangés : 118, 117, 113 (jamais de SAMU ni de 119).
- TRADUCTIONS FAITES SANS RELECTURE PAR UNE PERSONNE : à faire relire, surtout les textes de santé (qui restent des textes d'exemple, non validés).
- Tests : `src/i18n/*.test.ts(x)` (tout le contenu est traduit, modèles, dates, pluriels, traducteur, bouton de langue).

## Corrections de l'audit : lots 1 et 2 (branche `corrections/lots-1-2`)
### Lot 1 : protéger les données
1. `/demo` : n'existe plus dans l'application installée (développement seulement). L'appui long sur le logo, `resetState()` et le bouton qui effaçait les vraies données sont supprimés.
2. Restauration : `replaceAll()` remplace les saisies et les réglages en une seule transaction. En cas d'erreur, rien ne change.
3. Base illisible : écran « Vos données ne s'ouvrent pas » avec « Réessayer » ; aucune écriture n'est permise dans cet état. La reprise de l'ancien état recommence si elle a été interrompue.
4. Écritures : file d'attente dans l'ordre (`src/data/ecritures.ts`). Un échec affiche un bandeau rouge jusqu'à « Réessayer ».
5. Sauvegarde : numéro de la sage-femme ajouté.
6. Export : sans compte, sans numéros des proches ni de la sage-femme, sans code ni texte privé ; la fenêtre le dit.
7. Règles : une seule saisie par jour. Noter de nouveau un jour complète la saisie. Les anciens doublons strictement identiques sont retirés au démarrage.
8. Perte de grossesse avec un enfant déjà suivi : la personne choisit de garder ou d'arrêter son suivi.
### Lot 2 : rien d'inventé
9. Douleur, flux, couleur, caillots : rien au départ ; seul ce qui a été touché est enregistré.
10 à 12. Textes corrigés : Compte, Hors connexion, Accès oublié.
13. « Votre bébé » et « Cette semaine » sans date : la date est demandée.
14. Après 42 semaines : « Avez-vous accouché ? » avec les suites possibles.
15. Image du bébé selon le trimestre (dessins existants), « Son visage », « Son ouïe » et mouvements selon la semaine ; image du fruit montrée seulement si elle correspond au texte. TEXTES D'EXEMPLE, NON VALIDÉS.
16. Durée des règles : médiane des 6 dernières séries terminées d'au moins 2 jours, sinon 5 jours.
### Corrigé au passage
- Une note contenant du code HTML était interprétée sur l'accueil : elle s'affiche maintenant comme du texte.
- Choisir un flux changeait le dessin des gouttes.
### Vérifié
- Tests et construction ; parcours dans Chromium sur la version de production, 390 x 844.
- **À vérifier sur le téléphone** : ouverture de la base après mise à jour, restauration d'une sauvegarde, saisie des règles. SQLite chiffré n'est pas testable ici.
### Limites
- Les « douleur 4/10 » et couleurs déjà enregistrées avant cette version ne peuvent pas être distinguées de vraies saisies : elles ne sont pas modifiées.
- 3 dessins de bébé seulement (un par trimestre) : des illustrations par étape restent à faire.

## Cas de figure du cycle, de la grossesse et de la naissance (branche `corrections/cas-de-figure`)
Branche créée à partir de `corrections/lots-1-2`. Elle traite les 39 situations de l'analyse « Kiva face à Flo ».
### Ce qui change
- **Saignements** : pendant une grossesse, Kiva alerte et ne note jamais des règles. Après un accouchement (8 semaines) ou une perte (2 semaines), ils sont notés à part. Entre les règles, ils ne remettent plus le cycle au jour 1. En cas de doute, une question est posée sur l'accueil.
- **Prévisions** : une fenêtre de dates au lieu d'un seul jour ; le retard commence après la fin de la fenêtre ; cycles longs acceptés jusqu'à 120 jours ; mois oublié écarté ; plus de 90 jours sans règles = une question.
- **Contraception** (Moi, « Ma contraception ») : méthode, dates, rappel discret. Ni fertilité ni retard sous méthode hormonale. Kiva ne calcule pas la date de la prochaine injection : elle est lue sur la carte.
- **Grossesse** : terme par les règles, un soignant ou une échographie ; décalage pour les cycles longs réguliers ; jumeaux ; début de grossesse ; conseil de contrôle dès 41 semaines ; un dossier par grossesse ; quitter la grossesse demande pourquoi.
- **Enfants** : une fiche par enfant (vaccins, mesures, visites, journal, rappels) ; prématuré : âge corrigé ; décès : tout s'arrête en une étape.
- **Avoir un bébé** : vrai mode, avec jours favorables, test d'ovulation, température. **Mon étape de vie** : premières années, cycles qui changent avec l'âge.
### Données
- Aucune conversion : la fiche affichée reste dans les anciens réglages, les autres enfants et les grossesses passées sont ajoutés à côté. La sauvegarde garde son format ; restaurer une ancienne sauvegarde remet à zéro ce qu'elle ne contient pas.
### Limites
- **Seuils et textes de santé NON VALIDÉS** (`src/domain/seuils.ts`, `src/behaviors/situations.ts`) : à faire relire avant toute vraie utilisatrice.
- La température est notée mais ne change pas les prévisions. Le score et les outils de péri-ménopause de Flo n'existent pas ici.
- « Bouffées de chaleur » et « Sueurs la nuit » n'ont pas d'illustration.
- L'intensité des règles déjà enregistrée avant cette version est reprise telle quelle.
- **À vérifier sur le téléphone** : rappels de contraception et de vaccins (plusieurs enfants), appel au 118, mise à jour par-dessus une version existante.

## Version iPhone
- Projet iOS (`ios/`), Capacitor 8.7, iOS 16.4 minimum, même identifiant `cm.kiva.app`. GitHub construit l'`.ipa` **non signé** et l'ajoute à la release avec l'APK. Installation et limites : `docs/IPHONE.md`.
- Essai automatique réussi dans un simulateur (iPhone 17, iOS 26.5) : ouverture, saisie de règles, fermeture, réouverture de la base chiffrée.
- Absents sur iPhone pour l'instant : comptes et sauvegarde en ligne (fichier Firebase à fournir), mise à jour dans l'application, nom discret.
- **À vérifier sur un vrai iPhone** : installation signée, Face ID, rappels, position, partage du rapport, appels d'urgence.
- Les images larges vont jusqu'au bord sur les écrans de plus de 390 px (Android aussi).

## L'application suit vos données (branche `corrections/app-vivante`)
Elle traite les 7 étapes du document « Ce qui réagit vraiment à vos données ».
- **Dessins** (`src/illustrations/`) : un bébé par semaine de 4 à 42 SA, jumeaux et triplés, ventre qui grandit dès 14 SA, enfant à 4, 7, 12 et 24 mois. Dessins nouveaux dans le style des maquettes, dont les fichiers restent inchangés.
- **Recommandations** (`src/domain/recos.ts`) : lectures choisies d'après la situation et les saisies des 14 derniers jours, avec la raison écrite. Rien ne quitte le téléphone. Après une perte : jamais de contenu grossesse ou bébé.
- **Alertes** (`src/domain/alertes.ts`) : maux de tête, forte douleur, fièvre, tension haute, bébé qui bouge moins, plusieurs jours tristes. La saisie est gardée avant la question.
- **Rappels de rendez-vous** : la veille à 18 h, texte discret.
- **Anneau** : arcs et point calculés à partir du cycle. **Calendrier** : semaines, terme, rendez-vous, vaccins.
- **Contenus** : une phrase par semaine, 15 périodes de grossesse, 8 tranches d'âge, 7 articles, conseil de repas selon la situation. Tout est traduit en anglais.
- **Mon suivi** : poids, tension, mouvements du bébé (dès 24 SA), rangés avec la grossesse à la fin.
### Données
- Pas de nouvelle colonne dans la base : les saisies sont déjà toutes en mémoire, et modifier la table chiffrée ferait courir un risque inutile aux données existantes. La lecture de la douleur et du sommeil passe par `signaux()`.
### Limites
- **Dessins, seuils et textes de santé NON VALIDÉS** par un professionnel de santé.
- À vérifier sur le téléphone : rappel de rendez-vous, appel au 118, mise à jour par-dessus la version installée.

## Sécurité, santé et fiabilité (branche `corrections/solide`)
Suite du document « Ce qui manque et ce qui peut être amélioré ». Contient aussi `corrections/app-vivante`.
- **Sécurité** : l'ancienne clé publique est retirée et refusée ; version « release » signée par les secrets GitHub ; édition Google Play (`.aab`) sans installation d'APK ; écran masqué quand un code est actif (toujours sur iPhone) ; règles Firestore dans `firestore.rules`.
- **Santé** : calendrier vaccinal jusqu'à 24 mois ; tension notée jusqu'à 8 semaines après la naissance ; signes propres à la grossesse et à ses suites ; rapport PDF complété.
- **Fiabilité** : double appui bloqué ; une action s'écrit en une seule transaction ; sauvegarde compressée ; import d'un export ; journal de pannes sans donnée de santé ; tests et construction sur chaque branche.
- **Nouveau** : contacts conseillés par l'OMS, doses contre le paludisme et le tétanos, chronomètre de contractions, lecture à voix haute, ma maternité, repères de poids de l'OMS, partage d'un résumé, glaire, politique de confidentialité et deux pages web (`site/`, fabriquées par `node scripts/site.mjs`).
### À faire par vous
1. Ajouter la clé dans les secrets GitHub et la nouvelle empreinte dans Firebase (`docs/CLE-DE-SIGNATURE.md`).
2. Installer les règles Firestore et le nouveau script d'e-mail (`docs/FIREBASE.md`).
3. Faire relire les textes de santé, les seuils et les vaccins ; faire relire la politique par un juriste ; compléter le contact dans `scripts/site.mjs`.
4. Essayer sur de vrais téléphones.
### Limites
- Les écrans sont encore modifiés en cherchant leur texte français : à remplacer peu à peu.

## Langues, widget, centres de santé, comptes iPhone, robots (branche `corrections/solide`)
- **Langues** : pidgin camerounais (essai, non relu) pour les menus et les boutons ; les messages de santé restent en anglais. Le bouton de langue ouvre une liste. Outil pour les autres langues : `docs/LANGUES.md`.
- **Widget** (Android et iPhone) : la date et « Noter ». Aucune donnée, aucun mot de santé ; le code est toujours demandé. Mêmes raccourcis avec un appui long sur l'icône.
- **Centres de santé** (`/aide/centres`) : liste embarquée, tirée d'OpenStreetMap, avec recherche, région et distance. Se rafraîchit avec Actions > « Liste des centres de santé ». Elle est incomplète : l'écran le dit.
- **Comptes iPhone** : activés, le fichier Firebase est en place (`docs/IPHONE.md`) ; à essayer sur un vrai iPhone.
- **Robots** : contrôle Cloudflare Turnstile, éteint tant que les clés ne sont pas créées (`docs/ANTI-ROBOT.md`).

## Notifications (branche `corrections/solide`)
- Rappels calculés sur le téléphone selon la situation, heure au choix, relance si un vaccin ou un rendez-vous n'est pas coché, rappel d'essai. Android n'ouvre plus l'écran « Alarmes et rappels ».
- « Nouvelles de Kiva » : annonces générales par Firebase, éteintes au départ, Android seulement. Voir `docs/NOTIFICATIONS.md`.


## Grand contrôle avant publication (branche `corrections/solide`)
- **Corrigé** : « Supprimer définitivement » efface vraiment la base du téléphone ; un autre compte Google n'est jamais supprimé par erreur ; supprimer son compte reste possible si la base en ligne ne répond pas ; les fenêtres ouvertes se ferment au verrouillage ; code par e-mail en anglais ; points du code ; rappels sans autorisation ; objectif modifié sans prévenir ; jour de saisie ; alertes de grossesse dans le bon ordre.
- **Essayé** : vrai compte e-mail sur iPhone simulé (créer, sortir, revenir, supprimer) ; effacement puis relance sur Android et iPhone simulés.
- **Non essayé** : la connexion Google jusqu'au bout sur iPhone, et les vrais téléphones.
- La sauvegarde en ligne ne marche pas tant que la base Firestore et ses règles ne sont pas en place (`docs/FIREBASE.md`).
