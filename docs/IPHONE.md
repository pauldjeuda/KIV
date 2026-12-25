# Kiva sur iPhone

## Obtenir le fichier
À chaque publication, GitHub ajoute `Kiva-v0.2.N-iphone.ipa` dans la release, à côté de l'APK. Il est construit sur un Mac de GitHub (fichier `.github/workflows/apk.yml`, partie `ipa`).

Ce fichier **n'est pas signé** : un iPhone refuse de l'ouvrir directement. Il faut le signer avec un compte Apple. iPhone 8 ou plus récent, iOS 16.4 minimum.

## L'installer sans Mac, gratuitement (pour vos essais)
Il faut un ordinateur Windows, un câble et un compte Apple.
1. Installez iTunes et iCloud depuis le site d'Apple (pas depuis le Microsoft Store), puis Sideloadly depuis https://sideloadly.io.
2. Branchez l'iPhone, ouvrez Sideloadly, choisissez le fichier `.ipa`, entrez votre adresse Apple, puis « Start ».
3. Sur l'iPhone : Réglages > Confidentialité et sécurité > Mode développeur, activez-le et redémarrez.
4. Réglages > Général > VPN et gestion de l'appareil : faites confiance à votre compte.

Limites d'un compte gratuit : l'application s'ouvre pendant **7 jours**, puis il faut refaire l'étape 2 avec le même compte, **sans supprimer l'application** (sinon les données sont perdues). Trois applications au maximum.

## La donner à d'autres personnes
Il faut le programme développeur d'Apple (99 USD par an). Il donne TestFlight (essais par lien) et l'App Store. La signature pourra alors se faire automatiquement dans GitHub.

## Différences avec Android
- **Comptes et sauvegarde en ligne : prêts, il manque un fichier de Firebase** (voir plus bas).
- **Widget** : le même que sur Android. Appui long sur l'icône : « Noter » et « Aide ». Sideloadly demande parfois s'il faut garder les « app extensions » : c'est le widget. Si l'installation échoue, retirez-les ; Kiva marche sans.
- **Mises à jour** : l'application ne se met pas à jour seule, Apple l'interdit. Il faut réinstaller le nouveau fichier.
- **Icône discrète** : sur iPhone, le nom d'une application ne peut pas changer.
- **Empreinte** : c'est Face ID ou Touch ID, selon l'iPhone.

## Activer les comptes
1. Ouvrez https://console.firebase.google.com/project/kiva-441ac/settings/general. **Ajouter une application**, icône Apple.
2. Identifiant du lot : `cm.kiva.app`. Nom : Kiva. Laissez l'App Store ID vide.
3. **Télécharger GoogleService-Info.plist**, puis « Suivant » jusqu'au bout. Les étapes de code affichées par Firebase sont déjà faites.
4. Donnez-moi ce fichier. Il va dans `ios/App/App/`. Ce n'est pas un secret, comme `google-services.json`.

Tout le reste est automatique : les modules Firebase s'ajoutent (sans celui de Facebook), le fichier est copié dans l'application et l'adresse de retour de Google est déclarée. La construction et le démarrage ont été essayés dans un simulateur avec un faux fichier ; **la connexion réelle reste à essayer** avec le vrai.

Pour l'App Store : Apple demande en général de proposer aussi une connexion respectueuse de la vie privée, comme « Se connecter avec Apple », quand la connexion Google est offerte. À prévoir au moment de publier (il faut le programme développeur).

## Essayer un changement
Une branche `ios/…` construit l'`.ipa` et lance `ios/essai/parcours.yaml` dans un simulateur, sans rien publier. Les captures d'écran sont dans « Artifacts ».

La branche `ios/publier` reconstruit l'`.ipa` et l'ajoute à la **dernière** release. Elle sert quand GitHub n'avait pas de Mac libre au moment de la publication (l'APK, lui, est déjà publié).
