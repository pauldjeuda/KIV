// Journal des pannes : gardé sur le téléphone, jamais envoyé tout seul. La personne le lit et choisit de le partager.
// Seulement l'heure, l'écran et le message technique : aucune saisie, aucun nom, aucune date de santé.
const CLE = 'kiva.erreurs', MAX = 20;
export type Panne = { le: string; ecran: string; message: string };
/** Retire du message tout ce qui pourrait venir d'une saisie : textes entre guillemets, nombres longs, adresses, dates. */
export const nettoyerMessage = (m: string) => m.replace(/["'«“`][^"'»”`]*["'»”`]/g, '…').replace(/\S+@\S+/g, '…').replace(/\d{4}-\d{2}-\d{2}/g, '…').replace(/\d{3,}/g, '…').slice(0, 160);
/** L'adresse d'un écran peut parler de santé (« /grossesse/… », « /perte/… ») : seuls les écrans neutres sont nommés. */
export const ecranNeutre = (p: string) => (/^\/(tabs|aide|compte|connexion|creer-compte|code|code-sms|splash|bienvenue|objectif|etat|recuperation)(\/|$)/.test(p) ? p : 'écran de suivi');
export function pannes(): Panne[] { try { const l = JSON.parse(localStorage.getItem(CLE) ?? '[]'); return Array.isArray(l) ? l : []; } catch { return []; } }
export function noterPanne(message: string) {
  try { localStorage.setItem(CLE, JSON.stringify([...pannes(), { le: new Date().toISOString().slice(0, 16), ecran: ecranNeutre(window.location.pathname), message: nettoyerMessage(message) }].slice(-MAX))); } catch { /* rien */ }
}
export const effacerPannes = () => { try { localStorage.removeItem(CLE); } catch { /* rien */ } };
export function ecouterErreurs() {
  window.addEventListener('error', (e) => noterPanne(String(e.message)));
  window.addEventListener('unhandledrejection', (e) => noterPanne(String((e.reason as Error)?.message ?? e.reason)));
}
export function texteSignalement(version: string): string {
  const l = pannes();
  return ['Signalement Kiva', `Version : ${version}`, `Téléphone : ${navigator.userAgent.replace(/^Mozilla\/5\.0 /, '').slice(0, 120)}`, '', l.length ? 'Pannes notées :' : 'Aucune panne notée.', ...l.map((p) => `${p.le} · ${p.ecran} · ${p.message}`), '', 'Ce que je faisais :', ''].join('\n');
}
