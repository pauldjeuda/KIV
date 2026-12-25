# Écrans et navigation

Le nom de fichier renvoie à `design/ecrans/<nom>.html`.

## Structure
- **Barre du bas** (4 onglets + bouton central) : Accueil, Calendrier, **+**, Explorer, Moi. Chaque onglet garde son propre historique. Le **+** ouvre `Saisie` en feuille montante.
- La barre du bas est masquée dans le premier lancement, l'authentification, les feuilles et l'aide.
- **Mode** (cycle, avoir un bébé, grossesse, après la naissance) : choisi dans `Objectif`, modifiable depuis `Profil`, mémorisé sur le téléphone. L'onglet Accueil affiche l'écran du mode.

## Routes
| Zone | Route | Maquette | Type |
|---|---|---|---|
| Lancement | /splash | Splash | page, 2 s puis /bienvenue (ou l'accueil si déjà fait) |
| Lancement | /bienvenue, /confidentialite, /ensemble, /objectif | Bienvenue, Confidentialite, Ensemble, Objectif | pages en suite |
| Compte | /compte, /code-sms, /connexion, /recuperation | Compte (e-mail, code par e-mail), Otp, Connexion, Recuperation | pages ; OtpErreur = état d'erreur de /code-sms (tout code autre que 4921) |
| Compte | (après le code) | PermNotif | feuille |
| Accueil | /tabs/accueil | Accueil | mode cycle |
| Accueil | /tabs/accueil (grossesse) | Grossesse8, Grossesse22, Grossesse36 | **un seul écran** piloté par la semaine (4 à 42) |
| Accueil | /tabs/accueil (naissance) | PostAccueil | mode après la naissance |
| Saisie | feuille | Saisie, Regles, Symptomes, Humeur | feuille à plusieurs niveaux |
| Saisie | confirmation | Enregistre, Toast | page de succès puis retour ; toast avec Annuler |
| Saisie | alerte | Quitter | si l'on ferme avec des changements |
| Calendrier | /tabs/calendrier, /tabs/calendrier/analyses | Calendrier, Analyses, Vide | Vide = aucun enregistrement |
| Grossesse | /grossesse/bebe, /grossesse/semaine, /grossesse/semaines | Bebe, Semaine, Semaines | pages |
| Grossesse | /grossesse/suivi, /grossesse/naissance | Suivi, Naissance | pages |
| Naissance | /naissance/bebe, /naissance/moral, /naissance/signes | PostBebe, Moral, PostSignes | pages |
| Perte | /perte, /perte/corps, /perte/ressenti | Perte, PerteCorps, PerteSoutien | entrée discrète depuis Suivi |
| Aide | /aide, /aide/centres, /aide/signes, /aide/proche, /aide/soutien | Aide, Centres, Signes, Proche, Soutien | accessible partout ; Centres marche sans réseau ; liens `tel:` |
| Explorer | /tabs/explorer, .../article, .../nutrition | Explorer, Article, Nutrition | pages |
| Moi | /tabs/moi, .../rappels, .../confidentialite | Profil, Rappels, Reglages | pages |
| Moi | feuille / plein écran | Supprimer, Code | confirmation ; verrouillage simulé (code 1234) |
| États | composants réutilisables | Chargement, HorsLigne, Erreur, Vide | squelette, pages d'état |
| Système | feuille | MiseAJour | visible depuis /demo |
| Outil | /demo | | liste de tous les écrans, **en développement seulement** (`npm run dev`) ; absente de l'application installée, sans action sur les données |

Bibliotheque, Main et Icons sont des références (illustrations, logo, icône de l'app), pas des écrans.
Les liens `<a href>` de chaque maquette indiquent où mène chaque bouton. Un lien vers soi-même signifie « pas encore défini » : afficher un toast « Bientôt disponible », aucun bouton mort.

## Prévisions et situation
Toutes les prévisions (accueil, calendrier, rappels, rapport) passent par `getAnalysis()` dans `src/data/store.ts`. Kiva ne prévoit pas de règles pendant une grossesse, après un accouchement ou une perte (jusqu'au retour des règles), ni sous une contraception hormonale sans pause. Les règles de décision sont dans `src/domain/situation.ts`, les seuils dans `src/domain/seuils.ts` (**propositions non validées**), les questions posées dans `src/behaviors/situations.ts`.

## Écrans ajoutés
- `/grossesse/contractions` : chronomètre. `/politique-de-confidentialite` : même texte que `site/confidentialite.html`.

## Ce qui change selon les données
- Accueil : anneau (`domain/anneau.ts`), lectures (`domain/recos.ts`), dessin de la semaine ou de l'âge (`illustrations/`).
- Calendrier : semaines, terme, rendez-vous et vaccins (`domain/vie.ts`). Il n'est jamais vide avec une grossesse ou un enfant suivi.
- Après une saisie : alerte si besoin (`domain/alertes.ts`, `behaviors/alertes.ts`), sinon « C'est noté ».

## Comportement de la navigation
- Bouton retour Android : ferme d'abord le clavier, la feuille ou l'alerte, puis revient en arrière. Sur un autre onglet, revient à Accueil. Sur Accueil, quitte l'app.
- Après le premier lancement, « retour » ne ramène jamais à l'introduction.
- Transitions : glissement latéral entre pages, montée pour les feuilles, fondu entre onglets.
- Zones de sécurité (encoche, barre de gestes), hauteurs souples, défilement quand le contenu dépasse, aucun débordement de 320 à 430 px de large.
- Zones tactiles d'au moins 48 px.

## Animations (voir Anim*.html)
| Animation | Détail |
|---|---|
| Ouverture | le logo monte et apparaît, 0,8 s, ease-out, une fois |
| Saisie réussie | rond 0,3 s puis coche dessinée en 0,4 s ; vibration légère (`@capacitor/haptics`) |
| Attente | trois points en cascade, cycle 1,1 s, affichés après 0,5 s |
| Bébé | flottement lent de 4 s sur /grossesse/bebe |
| Toast | monte en 0,35 s |
| Squelette | pulsation 1,4 s |
| Boutons et cartes | léger enfoncement à l'appui |

Animer seulement `transform` et `opacity` autant que possible. Respecter `prefers-reduced-motion`.
