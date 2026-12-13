import { tr } from '../i18n/tr';
// Message d'aide envoyé à un proche : on choisit quoi partager.
/** Numéro camerounais à 9 chiffres commençant par 6 : +237 ajouté. Sinon les chiffres saisis sont gardés. */
export function normalizePhone(raw: string): string | null {
  const t = raw.trim(); const plus = t.startsWith('+');
  const d = t.replace(/\D/g, '');
  if (plus) return d.length >= 8 ? `+${d}` : null;
  if (d.length === 9 && d.startsWith('6')) return `+237${d}`;
  if (d.length === 12 && d.startsWith('237')) return `+${d}`;
  return d.length >= 8 ? d : null;
}
export function buildMessage(text: string, o: { enceinte: boolean; position?: { lat: number; lon: number } | null }): string {
  const parts = [text.trim()];
  if (o.enceinte) parts.push(tr('Je suis enceinte.'));
  if (o.position) parts.push(tr(`Ma position : https://maps.google.com/?q=${o.position.lat.toFixed(5)},${o.position.lon.toFixed(5)}`));
  return parts.filter(Boolean).join(' ');
}
export const smsUrl = (tel: string, body: string) => `sms:${tel}?body=${encodeURIComponent(body)}`;
