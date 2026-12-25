# La clé de signature de Kiva

## Pourquoi en changer
Un téléphone accepte une mise à jour seulement si elle est signée avec la même clé. L'ancienne clé était dans ce dépôt public : n'importe qui pouvait signer une fausse Kiva. Elle est retirée du dépôt, mais reste visible dans l'historique : **elle ne doit plus jamais servir.** La publication refuse de l'utiliser.

## Installer la nouvelle clé dans GitHub (une seule fois)
Vous avez reçu deux fichiers : `cle-pour-github.txt` et `mot-de-passe.txt`.
1. Ouvrez https://github.com/pauldjeuda/KIV/settings/secrets/actions
2. « New repository secret ». Nom : `KIVA_KEYSTORE_BASE64`. Valeur : tout le contenu de `cle-pour-github.txt`.
3. « New repository secret ». Nom : `KIVA_KEYSTORE_PASSWORD`. Valeur : le contenu de `mot-de-passe.txt`.
4. Gardez aussi `kiva-signature.keystore` et le mot de passe à **deux endroits sûrs** (une clé USB et un gestionnaire de mots de passe). Si vous les perdez, vous ne pourrez plus mettre Kiva à jour.
5. Ne les mettez jamais dans le dépôt, ni dans une discussion de groupe.

Sans ces deux secrets, une publication s'arrête avec un message clair et rien n'est publié.

## Déclarer la nouvelle clé à Firebase
La connexion avec Google vérifie la clé. Dans la console Firebase, projet kiva-441ac, Paramètres du projet, application Android `cm.kiva.app`, « Ajouter une empreinte » :
- SHA-1 : `72:63:68:4A:EE:96:70:95:61:34:AE:17:22:72:43:32:BF:F9:12:10`
- SHA-256 : `E5:36:CE:E5:AA:E0:47:CA:3E:61:28:03:3D:04:46:21:17:F8:11:B0:66:EA:69:00:22:FC:0B:41:FC:FF:5F:E9`

Supprimez l'ancienne empreinte, téléchargez le nouveau `google-services.json` et remplacez `android/app/google-services.json`.

## Passer un téléphone à la nouvelle version
L'ancienne et la nouvelle Kiva n'ont pas la même clé : Android refuse de remplacer l'une par l'autre.
1. Dans l'ancienne Kiva : Moi, Confidentialité, « Exporter mes données ». Gardez le fichier hors de l'application (Drive, message à vous-même).
2. Notez à part les numéros de vos proches : ils ne sont pas dans le fichier.
3. Désinstallez Kiva, installez la nouvelle version.
4. Moi, Confidentialité, « Importer mes données », choisissez le fichier, puis supprimez-le : il n'est pas chiffré.

L'ancienne version ne proposera pas la nouvelle (numéros 0.2 au lieu de 0.1) : prévenez vous-même les testeuses.
