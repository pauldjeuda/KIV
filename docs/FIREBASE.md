# Règles d'accès Firebase

Les sauvegardes chiffrées sont dans Firestore, sous `users/<identifiant>/backup/latest`. Le fichier `firestore.rules` dit que chaque personne ne lit que la sienne.

## Les installer
1. Console Firebase, projet **kiva-441ac**, Firestore Database, onglet **Règles**.
2. Remplacez tout par le contenu de `firestore.rules`, puis **Publier**.
3. Onglet « Simulateur » (Rules Playground), avec le chemin `/users/abc/backup/latest` : sans connexion, « get » doit être **refusé** ; connecté avec l'identifiant `abc`, **autorisé** ; connecté avec `xyz`, **refusé**.

Ces règles n'ont pas pu être essayées automatiquement : faites ces trois essais.

## Code par e-mail
`docs/apps-script/Code.gs` a changé : le code n'est plus dans l'objet du message, et l'envoi est limité à 5 par minute pour tout le monde. Recollez-le dans votre projet Apps Script, puis « Gérer les déploiements », crayon, « Nouvelle version ». Un robot peut encore gêner l'envoi : pour l'empêcher vraiment, il faudra App Check.
