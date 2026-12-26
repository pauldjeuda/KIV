/**
 * Kiva : envoi et vérification du code par e-mail (Google Apps Script, gratuit).
 *
 * À coller dans https://script.google.com (voir docs/CODE-EMAIL.md). Aucune donnée de santé ne passe ici :
 * seulement l'adresse e-mail et le code.
 *
 * Réglages à créer dans « Paramètres du projet » > « Propriétés du script » :
 *   SA_EMAIL = l'adresse du compte de service Firebase (client_email du fichier JSON)
 *   SA_KEY   = la clé privée du compte de service (private_key du fichier JSON, avec les -----BEGIN/END-----)
 *   TURNSTILE_SECRET = (facultatif) la clé secrète Cloudflare : sans jeton valable, aucun e-mail ne part (docs/ANTI-ROBOT.md)
 */
var PAGE_VERIFICATION = 'pauldjeuda.github.io';
var CODE_LONGUEUR = 6;
var VALIDITE_S = 600;          // le code vaut 10 minutes
var ESSAIS_MAX = 5;            // 5 essais, puis le code est annulé
var ATTENTE_S = 60;            // 1 envoi par minute et par adresse
var ENVOIS_HEURE_MAX = 4;      // 4 envois par heure et par adresse
var ENVOIS_MINUTE_MAX = 5;     // tous les appareils réunis : un robot ne peut pas épuiser la journée en une minute
var ENVOIS_JOUR_MAX = 90;      // limite d'un compte Gmail gratuit : 100 e-mails par jour

function doPost(e) {
  var r;
  try {
    var d = JSON.parse(e.postData.contents);
    var email = String(d.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 120) r = { ok: false, erreur: 'email' };
    else if (d.action === 'envoyer') r = humain_(d.jeton) ? envoyer_(email) : { ok: false, erreur: 'robot' };
    else if (d.action === 'verifier') r = verifier_(email, String(d.code || ''));
    else r = { ok: false, erreur: 'action' };
  } catch (err) { r = { ok: false, erreur: 'technique' }; }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() { return ContentService.createTextOutput('Kiva : service de code par e-mail actif.'); }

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

function sha_(s) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
function aleatoire_() { // nombre aléatoire à partir d'un identifiant unique
  var h = sha_(Utilities.getUuid() + Date.now()).slice(0, 12);
  return parseInt(h, 16);
}
function compter_(cache, cle, ttl) { // compteur simple (sous verrou)
  var n = parseInt(cache.get(cle) || '0', 10) + 1; cache.put(cle, String(n), ttl); return n;
}

function envoyer_(email) {
  var verrou = LockService.getScriptLock(); verrou.waitLock(10000);
  try {
    var c = CacheService.getScriptCache(), id = sha_(email);
    if (c.get('att:' + id)) return { ok: false, erreur: 'attendre' };
    var jour = Utilities.formatDate(new Date(), 'UTC', 'yyyyMMdd');
    if (envoisDuJour_(jour) >= ENVOIS_JOUR_MAX || MailApp.getRemainingDailyQuota() < 2) return { ok: false, erreur: 'quota' };
    if (compter_(c, 'min:' + Math.floor(Date.now() / 60000), 120) > ENVOIS_MINUTE_MAX) return { ok: false, erreur: 'attendre' };
    if (compter_(c, 'h:' + id, 3600) > ENVOIS_HEURE_MAX) return { ok: false, erreur: 'trop' };
    var code = ('000000' + (aleatoire_() % Math.pow(10, CODE_LONGUEUR))).slice(-CODE_LONGUEUR);
    c.put('code:' + id, JSON.stringify({ h: sha_(code + ':' + id), n: 0 }), VALIDITE_S);
    c.put('att:' + id, '1', ATTENTE_S);
    PropertiesService.getScriptProperties().setProperty('ENVOIS', jour + ':' + (envoisDuJour_(jour) + 1));
    MailApp.sendEmail({ to: email, subject: 'Votre code de connexion', body: texte_(code), htmlBody: html_(code), name: 'Kiva' });
    return { ok: true, attente: ATTENTE_S };
  } finally { verrou.releaseLock(); }
}

/** Gardé dans les propriétés : le cache de Google oublie après 6 heures. */
function envoisDuJour_(jour) {
  var p = String(PropertiesService.getScriptProperties().getProperty('ENVOIS') || '').split(':');
  return p[0] === jour ? parseInt(p[1], 10) || 0 : 0;
}

function verifier_(email, code) {
  var verrou = LockService.getScriptLock(); verrou.waitLock(10000);
  try {
    var c = CacheService.getScriptCache(), id = sha_(email), brut = c.get('code:' + id);
    if (!brut) return { ok: false, erreur: 'expire' };
    var s = JSON.parse(brut);
    if (s.n >= ESSAIS_MAX) { c.remove('code:' + id); return { ok: false, erreur: 'expire' }; }
    if (sha_(code.replace(/\D/g, '') + ':' + id) !== s.h) {
      s.n++; if (s.n >= ESSAIS_MAX) c.remove('code:' + id); else c.put('code:' + id, JSON.stringify(s), VALIDITE_S);
      return { ok: false, erreur: 'faux', restants: Math.max(0, ESSAIS_MAX - s.n) };
    }
    c.remove('code:' + id); // un code ne sert qu'une fois
    return { ok: true, token: jeton_('m' + id.slice(0, 40)) };
  } finally { verrou.releaseLock(); }
}

/** Jeton de connexion Firebase (« custom token »), signé avec le compte de service. */
function b64u_(x) { return Utilities.base64EncodeWebSafe(x).replace(/=+$/, ''); }
function jeton_(uid) {
  var p = PropertiesService.getScriptProperties(), sa = p.getProperty('SA_EMAIL'), cle = p.getProperty('SA_KEY');
  if (!sa || !cle) throw new Error('compte de service manquant');
  var now = Math.floor(Date.now() / 1000);
  var corps = b64u_(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + b64u_(JSON.stringify({
    iss: sa, sub: sa, aud: 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit', iat: now, exp: now + 3000, uid: uid }));
  return corps + '.' + b64u_(Utilities.computeRsaSha256Signature(corps, cle.replace(/\\n/g, '\n')));
}

function texte_(code) {
  return 'Votre code Kiva : ' + code + '\n\nIl est valable 10 minutes. Ne le partagez avec personne.\nSi vous n\'avez pas demandé ce code, ignorez ce message.';
}
/** E-mail aux couleurs de l'application (rose #FFDAD9, crème #FEFAEF, orange #EA6122, marine #121F49). */
function html_(code) {
  var cases = code.split('').map(function (ch) {
    return '<td style="width:44px;height:56px;background:#FFFFFF;border:2px solid #E5DDD0;border-radius:16px;text-align:center;font:800 28px \'Baloo 2\',Arial,sans-serif;color:#121F49">' + ch + '</td><td style="width:6px"></td>';
  }).join('');
  return '<div style="background:#FEFAEF;padding:24px 12px;font-family:Nunito,Arial,sans-serif;color:#121F49">' +
    '<table role="presentation" align="center" style="max-width:420px;width:100%;border-collapse:collapse"><tr><td style="background:#FFDAD9;border-radius:28px 28px 0 0;padding:28px 24px;text-align:center">' +
    '<div style="font:800 34px \'Baloo 2\',Arial,sans-serif;color:#EA6122;letter-spacing:1px">Kiva</div>' +
    '<div style="font-size:14px;color:#365766;margin-top:4px">Votre santé, à votre rythme</div></td></tr>' +
    '<tr><td style="background:#FFFFFF;border-radius:0 0 28px 28px;padding:28px 24px;text-align:center">' +
    '<h1 style="margin:0 0 8px;font:800 22px \'Baloo 2\',Arial,sans-serif;color:#121F49">Votre code de connexion</h1>' +
    '<p style="margin:0 0 20px;font-size:15px;line-height:1.5">Saisissez ce code dans l\'application pour continuer.</p>' +
    '<table role="presentation" align="center" style="border-collapse:separate"><tr>' + cases + '</tr></table>' +
    '<p style="margin:20px 0 0;font-size:13px;line-height:1.5;color:#365766">Ce code est valable 10 minutes. Ne le partagez avec personne.<br>Si vous n\'avez pas demandé ce code, ignorez simplement ce message.</p>' +
    '</td></tr></table></div>';
}
