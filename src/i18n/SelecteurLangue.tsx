import { useLocation } from 'react-router-dom';
import { askChoice, askConfirm } from '../components/prompt';
import { LANG, LANGUES, changerLangue } from './lang';

const NOMS: [string, string][] = [['fr', 'Français'], ['en', 'English'], ...LANGUES.map((l) => [l.code, l.relu ? l.nom : `${l.nom} (essai)`] as [string, string])];

async function choisir() {
  const nom = await askChoice({ title: 'Langue / Language', choices: NOMS.map(([, n]) => n) });
  const code = NOMS.find(([, n]) => n === nom)?.[0];
  if (!code || code === LANG) return;
  const l = LANGUES.find((x) => x.code === code);
  // une traduction qui n'a pas été relue ne doit pas passer pour sûre
  if (l && !l.relu && !(await askConfirm({ title: `${l.nom} : essai`, text: l.base === 'en' ? 'This translation has not been checked yet. Untranslated text stays in English. If a health message is not clear, ask a health worker.' : 'Cette traduction n’a pas encore été relue. Ce qui manque reste en français. Si un message de santé n’est pas clair, demandez à un soignant.', ok: 'OK' }))) return;
  changerLangue(code);
}

/** [NOUVEAU] Bouton de choix de la langue, sur le premier écran et dans « Moi ». */
export default function SelecteurLangue() {
  const { pathname } = useLocation();
  if (pathname !== '/bienvenue' && pathname !== '/tabs/moi') return null;
  return (
    <button
      type="button" data-h="1" data-langue translate="no" aria-label="Langue / Language"
      onClick={() => { void choisir(); }}
      style={{ position: 'fixed', top: 'calc(env(safe-area-inset-top, 0px) + 12px)', left: '50%', transform: 'translateX(-50%)', zIndex: 50, border: '1.5px solid #121F49', background: '#FEFAEF', color: '#121F49', borderRadius: 999, minHeight: 36, padding: '6px 14px', font: '800 13px Nunito, sans-serif' }}
    >{NOMS.find(([c]) => c === LANG)![1]} ▾</button>
  );
}
