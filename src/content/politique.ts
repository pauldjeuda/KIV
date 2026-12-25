// Politique de confidentialité : un seul texte pour l'application et la page web (site/confidentialite.html, vérifiée par un test).
// PROJET À FAIRE RELIRE PAR UN JURISTE. Le responsable et l'adresse de contact sont à compléter avant toute publication.
export const POLITIQUE_DATE = '25 décembre 2026';
export const POLITIQUE: { h: string; p: string }[] = [
  { h: 'En résumé', p: 'Vos données de santé restent sur votre téléphone. Kiva ne les vend pas, ne les montre à aucun publicitaire et n’utilise aucun outil de suivi.' },
  { h: 'Ce que vous notez', p: 'Règles, symptômes, humeur, grossesse, enfants, rendez-vous et mesures sont gardés dans une base chiffrée sur ce téléphone. Nous n’y avons pas accès.' },
  { h: 'Le compte, si vous en créez un', p: 'Le compte est facultatif. Il utilise Firebase, un service de Google situé hors du Cameroun. Google reçoit alors votre adresse e-mail, et votre nom et votre photo si vous choisissez la connexion Google. Aucune donnée de santé n’est liée à ce compte.' },
  { h: 'La sauvegarde, si vous l’activez', p: 'La copie est chiffrée sur votre téléphone avec un mot de passe que nous ne connaissons pas, puis envoyée à Firebase. Sans ce mot de passe, personne ne peut la lire, et nous ne pouvons pas la récupérer.' },
  { h: 'La position', p: 'Elle est demandée seulement dans deux cas : quand vous préparez un message pour prévenir un proche (elle est ajoutée au message que vous envoyez vous-même), et quand vous touchez « Près de moi » dans la liste des centres de santé (le calcul se fait sur votre téléphone). Kiva ne la garde pas.' },
  { h: 'Les autres échanges', p: 'La version installée sans magasin demande à GitHub s’il existe une version plus récente. Aucune donnée personnelle n’est envoyée. Si vous demandez un code de connexion par e-mail, l’adresse passe par un service de Google, et un contrôle de Cloudflare peut vérifier que la demande ne vient pas d’un robot. Un signalement de panne part seulement si vous le partagez.' },
  { h: 'Combien de temps', p: 'Vos données restent jusqu’à ce que vous les supprimiez. Désinstaller Kiva efface les données du téléphone, mais pas le compte ni la copie en ligne.' },
  { h: 'Vos droits', p: 'Vous pouvez voir, corriger, exporter et supprimer vos données dans Moi, Confidentialité. « Supprimer mon compte » efface le compte, la copie en ligne et les données du téléphone.' },
  { h: 'Les mineures', p: 'Si vous êtes mineure, parlez de Kiva à une personne adulte de confiance avant de créer un compte.' },
  { h: 'Les limites de Kiva', p: 'Kiva ne pose aucun diagnostic et ne remplace pas un professionnel de santé. Les dates sont des estimations. En cas d’urgence, appelez le 118.' },
];
