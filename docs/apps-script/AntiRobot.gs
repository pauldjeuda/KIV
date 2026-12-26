/**
 * Kiva : contrôle anti-robot Cloudflare (facultatif). À ajouter au script, à côté de Code.gs, en suivant docs/ANTI-ROBOT.md.
 * Sans lui, le script n'a besoin que d'une autorisation : envoyer des e-mails.
 */
var PAGE_VERIFICATION = 'pauldjeuda.github.io';

/** Demande à Cloudflare si le jeton est bon. Un jeton ne sert qu'une fois. En cas de doute : non. */
function humain_(jeton) {
  var cle = PropertiesService.getScriptProperties().getProperty('TURNSTILE_SECRET');
  if (!cle) return true; // protection pas encore activée
  if (typeof jeton !== 'string' || !jeton || jeton.length > 2048) return false;
  var r = JSON.parse(UrlFetchApp.fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'post', payload: { secret: cle, response: jeton }, muteHttpExceptions: true }).getContentText());
  return r.success === true && r.action === 'code' && r.hostname === PAGE_VERIFICATION;
}
/** À lancer une fois dans l'éditeur (Exécuter) : Google demande alors l'autorisation de joindre Cloudflare. */
function autoriser() { UrlFetchApp.fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'post', payload: {}, muteHttpExceptions: true }); }
