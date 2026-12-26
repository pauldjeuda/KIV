# Protéger le code par e-mail contre les robots

Kiva utilise **Cloudflare Turnstile** (gratuit) : une case de contrôle s'affiche avant l'envoi du code. Le script Google n'envoie un e-mail que si Cloudflare confirme. **Éteint tant que les étapes ne sont pas faites** ; le code par e-mail marche comme avant.

Faites les étapes **dans cet ordre**. La 5 vient en dernier : dès qu'elle est faite, les anciennes versions de Kiva ne reçoivent plus de code.

1. **Mettre en ligne la page de contrôle.** GitHub, dépôt KIV : **Settings**, **Pages**, **Source : GitHub Actions**. La page `site/verification.html` doit être sur la branche principale ; ensuite **Actions**, **Pages web**, **Run workflow**. Vérifiez que https://pauldjeuda.github.io/KIV/verification.html s'ouvre (page vide : c'est normal). Attention : les pages « confidentialite » et « supprimer-compte » deviennent publiques aussi ; complétez d'abord leur contact.
2. **Créer le contrôle.** Sur https://dash.cloudflare.com, créez un compte, puis **Turnstile**, **Add widget**. Nom : Kiva. Hostname : `pauldjeuda.github.io`. Mode : **Managed**. Vous obtenez une **clé du site** (publique) et une **clé secrète**.
3. **Me donner la clé du site** (pas la secrète). Je la place dans `src/data/robot.ts` et je publie une nouvelle version.
4. **Mettre à jour le script Google** : dans l'éditeur, **+** à côté de « Fichiers », **Script**, nommez-le `AntiRobot` et collez `docs/apps-script/AntiRobot.gs`. Choisissez la fonction `autoriser` en haut, **Exécuter**, acceptez. Puis **Déployer**, **Gérer les déploiements**, crayon, **Nouvelle version**.
5. **Allumer la protection.** Paramètres du projet, Propriétés du script : `TURNSTILE_SECRET` = la clé secrète. Pour l'éteindre, supprimez cette ligne.

## Ce que cela protège
- Un robot doit résoudre un contrôle Cloudflare pour chaque e-mail. Un jeton ne sert qu'une fois et n'est accepté que s'il vient de notre page.
- Les anciennes limites restent (1 envoi par minute et par adresse, 5 par minute en tout, 90 par jour).
- Aucune protection n'est parfaite : quelqu'un qui résout les contrôles à la main peut encore envoyer quelques e-mails.
- Cloudflare voit l'adresse réseau de l'appareil pendant le contrôle, jamais l'adresse e-mail ni une donnée de santé. C'est écrit dans la politique de confidentialité.
