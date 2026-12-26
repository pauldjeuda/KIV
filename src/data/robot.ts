/**
 * Vérification « je ne suis pas un robot » avant l'envoi d'un code par e-mail (Cloudflare Turnstile, gratuit).
 * Le contrôle s'affiche dans une page web à nous (site/verification.html), car il ne fonctionne pas dans une page « capacitor:// » (iPhone).
 * Éteint tant que CLE_SITE est vide : voir docs/ANTI-ROBOT.md. La clé du site est publique ; la clé secrète reste dans le script Google.
 */
export const CLE_SITE = '';
export const robot = { cle: CLE_SITE, page: 'https://pauldjeuda.github.io/KIV/verification.html', delai: 90_000 };

/** Un jeton à usage unique ; '' si la vérification est éteinte ; null si elle est annulée ou impossible. */
export function verifierHumain(): Promise<string | null> {
  if (!robot.cle) return Promise.resolve('');
  const origine = new URL(robot.page).origin;
  return new Promise((fin) => {
    const fond = document.createElement('div');
    fond.setAttribute('role', 'dialog'); fond.setAttribute('aria-modal', 'true'); fond.setAttribute('aria-label', 'Vérification');
    fond.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(18,31,73,.45);display:flex;align-items:flex-end';
    fond.innerHTML = '<div style="width:100%;background:#FEFAEF;color:#121F49;border-radius:28px 28px 0 0;padding:24px 20px calc(20px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:14px;font-family:Nunito,sans-serif"><h2 style="margin:0;font:800 22px \'Baloo 2\',sans-serif">Une petite vérification</h2><p style="margin:0;font-size:15px;line-height:1.5">Elle évite que des robots envoient des e-mails à votre place.</p><button type="button" data-h="1" style="align-self:flex-end;border:0;border-radius:24px;min-height:48px;padding:0 20px;background:#fff;color:#121F49;font:800 15px Nunito,sans-serif">Annuler</button></div>';
    const cadre = document.createElement('iframe');
    cadre.title = 'Vérification'; cadre.src = `${robot.page}?k=${encodeURIComponent(robot.cle)}`;
    cadre.style.cssText = 'border:0;width:100%;height:90px';
    fond.querySelector('button')!.before(cadre);
    const finir = (v: string | null) => { window.removeEventListener('message', lire); window.removeEventListener('kiva:lock', stop); window.removeEventListener('kiva:back', retour); window.clearTimeout(t); fond.remove(); fin(v); };
    const lire = (e: MessageEvent) => {
      if (e.origin !== origine || e.source !== cadre.contentWindow || typeof e.data?.kiva !== 'string') return;
      finir(e.data.kiva === 'jeton' && typeof e.data.jeton === 'string' && e.data.jeton.length <= 2048 ? e.data.jeton : null);
    };
    const t = window.setTimeout(() => finir(null), robot.delai);
    const stop = () => finir(null);
    const retour = (e: Event) => { e.preventDefault(); finir(null); };
    window.addEventListener('message', lire); window.addEventListener('kiva:lock', stop); window.addEventListener('kiva:back', retour);
    fond.querySelector('button')!.addEventListener('click', () => finir(null));
    document.body.append(fond);
  });
}
