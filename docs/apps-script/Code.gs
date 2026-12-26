/**
 * Kiva : envoi et vérification du code par e-mail (Google Apps Script, gratuit).
 *
 * À coller dans https://script.google.com (voir docs/CODE-EMAIL.md). Aucune donnée de santé ne passe ici :
 * seulement l'adresse e-mail et le code.
 *
 * Réglages à créer dans « Paramètres du projet » > « Propriétés du script » :
 *   SA_EMAIL = l'adresse du compte de service Firebase (client_email du fichier JSON)
 *   SA_KEY   = la clé privée du compte de service (private_key du fichier JSON, avec les -----BEGIN/END-----)
 *   TURNSTILE_SECRET = (facultatif) la clé secrète Cloudflare : à créer avec le fichier AntiRobot.gs (docs/ANTI-ROBOT.md)
 */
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
    else if (d.action === 'envoyer') r = robotOk_(d.jeton) ? envoyer_(email) : { ok: false, erreur: 'robot' };
    else if (d.action === 'verifier') r = verifier_(email, String(d.code || ''));
    else r = { ok: false, erreur: 'action' };
  } catch (err) { r = { ok: false, erreur: 'technique' }; }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() { return ContentService.createTextOutput('Kiva : service de code par e-mail actif.'); }

/** Le contrôle anti-robot est dans AntiRobot.gs, à ajouter seulement si on l'active : il demande une autorisation Google de plus. */
function robotOk_(jeton) {
  if (typeof humain_ === 'function') return humain_(jeton);
  return !PropertiesService.getScriptProperties().getProperty('TURNSTILE_SECRET'); // clé posée mais fichier oublié : on refuse
}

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
    MailApp.sendEmail({ to: email, subject: 'Votre code de connexion Kiva', body: texte_(code), htmlBody: html_(code), name: 'Kiva', inlineImages: { logo: logo_() } });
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

function texte_(code) { // même contenu que la version en couleurs : un écart entre les deux déplaît aux filtres anti-spam
  return 'Kiva\n\nVotre code de connexion : ' + code + '\n\nSaisissez ce code dans l\'application pour continuer.\nIl est valable 10 minutes. Ne le partagez avec personne.\n\nSi vous n\'avez pas demandé ce code, ignorez simplement ce message.';
}
/** E-mail aux couleurs de l'application (rose #FFDAD9, crème #FEFAEF, orange #EA6122, marine #121F49). Le code est écrit d'un seul bloc : il se copie, et un code découpé en cases ressemble à une ruse de spam. */
function html_(code) {
  var titre = "font-family:'Baloo 2',Nunito,Arial,sans-serif;font-weight:800;", texte = 'font-family:Nunito,Arial,sans-serif;';
  return '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>Votre code de connexion Kiva</title></head>' +
    '<body style="margin:0;padding:0;background:#FEFAEF"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FEFAEF"><tr><td align="center" style="padding:24px 12px">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:420px">' +
    '<tr><td align="center" style="background:#FFDAD9;border-radius:28px 28px 0 0;padding:28px 24px 22px">' +
    '<img src="cid:logo" width="72" height="72" alt="Logo de Kiva" style="display:block;border:0;margin:0 auto 10px">' +
    '<div style="' + titre + 'font-size:32px;line-height:36px;color:#121F49">Kiva</div>' +
    '<div style="' + texte + 'font-size:14px;line-height:20px;color:#365766">Votre santé, à votre rythme</div></td></tr>' +
    '<tr><td align="center" style="background:#FFFFFF;border-radius:0 0 28px 28px;padding:28px 24px">' +
    '<h1 style="margin:0 0 8px;' + titre + 'font-size:22px;line-height:28px;color:#121F49">Votre code de connexion</h1>' +
    '<p style="margin:0 0 20px;' + texte + 'font-size:15px;line-height:22px;color:#121F49">Saisissez ce code dans l\'application pour continuer.</p>' +
    '<div style="background:#FEFAEF;border:2px solid #EA6122;border-radius:20px;padding:14px 8px 14px 16px;' + titre + 'font-size:36px;line-height:42px;letter-spacing:8px;color:#121F49">' + code + '</div>' +
    '<p style="margin:20px 0 0;' + texte + 'font-size:13px;line-height:20px;color:#365766">Il est valable 10 minutes. Ne le partagez avec personne.<br>Si vous n\'avez pas demandé ce code, ignorez simplement ce message.</p>' +
    '</td></tr></table></td></tr></table></body></html>';
}
/** Le logo voyage dans l'e-mail (aucune image chargée sur Internet). Fait à partir de resources/icon-only.png. */
function logo_() { return Utilities.newBlob(Utilities.base64Decode(LOGO), 'image/png', 'kiva.png'); }
var LOGO = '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';
