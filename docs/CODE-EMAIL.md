# Code de connexion par e-mail (gratuit, avec votre compte Google)

Le code à 6 chiffres est envoyé par un petit script Google (« Apps Script ») qui tourne dans **votre** compte Google, gratuitement.
Il ne reçoit que l'adresse e-mail et le code. Aucune donnée de santé.

Limites gratuites : environ **100 e-mails par jour** avec un compte Gmail normal (1 500 avec Google Workspace). Le script s'arrête de lui-même à 90 par jour.

## Étape 1 : créer le compte de service Firebase (la « clé »)
1. Console Firebase, projet **kiva-441ac**, roue dentée, **Paramètres du projet**, onglet **Comptes de service**.
2. **Générer une nouvelle clé privée**. Un fichier `.json` se télécharge. **Ne l'envoyez à personne, pas même à moi.** Ne le mettez pas dans GitHub.
3. Ouvrez-le avec le bloc-notes. Vous y verrez `client_email` et `private_key`.

## Étape 2 : créer le script
1. Allez sur https://script.google.com, **Nouveau projet**. Nommez-le « Kiva code e-mail ».
2. Effacez le contenu de `Code.gs` et collez à la place tout le fichier `docs/apps-script/Code.gs` du dépôt.
3. Roue dentée **Paramètres du projet**, tout en bas **Propriétés du script**, **Ajouter une propriété** (deux fois) :
   - `SA_EMAIL` = la valeur de `client_email` (sans guillemets)
   - `SA_KEY` = la valeur de `private_key` (de `-----BEGIN PRIVATE KEY-----` à `-----END PRIVATE KEY-----`, sans les guillemets)

## Étape 3 : publier le script
1. **Déployer**, **Nouveau déploiement**, type **Application Web**.
2. **Exécuter en tant que** : *Moi*. **Qui a accès** : *Tout le monde*.
3. **Déployer**. Google demande d'**autoriser** l'envoi d'e-mails : acceptez (« Paramètres avancés », puis « Accéder à… »).
4. Copiez l'**URL de l'application Web** (elle commence par `https://script.google.com/macros/s/…/exec`).

## Étape 4 : me donner l'URL
Collez simplement cette URL dans le chat. Ce n'est pas un secret : le script se protège lui-même (1 envoi par minute et par adresse, 4 par heure, 5 essais par code, code valable 10 minutes, une seule utilisation).
Je la place dans `src/data/codeMail.ts` (`URL_SERVICE_CODE`), je publie, et le code par e-mail fonctionne.

Si vous modifiez `Code.gs` plus tard : **Déployer**, **Gérer les déploiements**, crayon, **Nouvelle version**.

## Si l'e-mail arrive dans les spams
L'e-mail part du compte Google qui possède le script. S'il s'agit d'une adresse personnelle, Gmail voit « Kiva » écrit devant l'adresse et la photo de quelqu'un d'autre : cela ressemble à une imitation. 
Essai du 26 décembre 2026 : depuis l'adresse actuelle, même un message ordinaire, sans code ni logo, arrive en spam. C'est donc l'expéditeur qu'il faut changer, pas l'e-mail. Deux solutions :

**A. Gratuit : un compte Gmail réservé à Kiva**
1. Créez un compte Gmail au nom de **Kiva**, avec une adresse qui contient « kiva ». Mettez `resources/icon-only.png` comme photo de profil.
2. Connecté avec ce compte, refaites les étapes 2 et 3 ci-dessus (nouveau script, mêmes `SA_EMAIL` et `SA_KEY`, nouveau déploiement).
3. Donnez-moi la nouvelle URL : je la mets dans l'application et je publie.

L'adresse et la photo sont alors celles de Kiva. Un compte neuf n'a pas encore de réputation : les premiers e-mails peuvent encore aller dans les spams.

**B. Le plus solide : un nom de domaine à vous**
Une adresse comme `code@votre-domaine`, avec un service d'envoi et les réglages SPF, DKIM et DMARC. C'est ce que Google recommande aux expéditeurs. Le domaine est payant, à l'année. À faire avant l'ouverture au public.

Dans tous les cas, ouvrir le message et toucher « Non-spam » aide Gmail à apprendre.

## Contre les robots
Voir `docs/ANTI-ROBOT.md`.

## Comment ça marche
1. L'application envoie l'adresse au script, qui crée un code et envoie l'e-mail aux couleurs de Kiva.
2. Vous saisissez le code. Le script le vérifie (il n'en garde que l'empreinte) et renvoie un « jeton » signé avec votre compte de service.
3. L'application se connecte à Firebase avec ce jeton. Le compte est créé au premier passage.

Remarque : un compte créé par code e-mail est distinct d'un compte Google ou mot de passe qui aurait la même adresse.
