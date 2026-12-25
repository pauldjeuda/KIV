# Kiva

Application de santé féminine et maternité pour le Cameroun. **État : application en essai, avec des données fictives.** Android et iPhone, sans serveur à nous.
- Données dans une base chiffrée sur le téléphone (SQLCipher). Compte Firebase et sauvegarde chiffrée facultatifs.
- Dépôt public : aucun secret dedans. La clé de signature est dans les secrets GitHub (`docs/CLE-DE-SIGNATURE.md`).
- Publier = pousser sur `main` ou `claude/**`. Toute autre branche teste et construit sans publier.
- Textes de santé, seuils et vaccins : exemples à faire valider avant toute vraie utilisatrice.

## Langue
Interface en français, vouvoiement. Me répondre en français et simplement : je débute.

## Pile technique
- Ionic React 9 (`@ionic/react`, `@ionic/react-router` 9.1.x), React 19, **react-router 7** (pas la 8), TypeScript, Vite.
- Capacitor 8.7 (Android 7 minimum), Node 22, JDK 21.
- Vérifier la compatibilité à l'installation, ne pas changer de version majeure sans me le dire, committer `package-lock.json`.
- Identifiant : `cm.kiva.app`. Nom : Kiva.

## Références
- `design/ecrans/*.html` : la référence visuelle (390 x 844). Les lire une par une ; les SVG sont très longs.
- `docs/ECRANS.md` : routes, types d'écrans, navigation, animations.

## Design
Couleurs : rose #FFDAD9, crème #FEFAEF, orange #EA6122, marine #121F49, ciel #D6EBFC, sauge #CDD9CE, sapin #365766, corail #E17F7E, alerte #A32D1D.
Polices : Baloo 2 (titres), Nunito (texte), embarquées avec `@fontsource` (aucun chargement réseau).
Illustrations et logo : extraire les SVG des maquettes dans `src/assets/`, sans les redessiner ni les remplacer par des icônes génériques. Les dessins qui n'existent pas dans les maquettes (bébé par semaine, enfant par âge) sont dans `src/illustrations/`, dans le même style.
Coins très arrondis, style doux. Composants Ionic restylés : l'app ne doit pas avoir l'apparence Ionic par défaut. Mode clair seulement.

## Règles produit
- Dates = estimations. Aucun diagnostic.
- Perte de grossesse : aucune image de bébé, aucune célébration.
- Urgences : pompiers 118, police 117, gendarmerie 113. Ne pas citer le SAMU ni le 119.
- Contenus médicaux = textes d'exemple, non validés.
- Pas de premium.
