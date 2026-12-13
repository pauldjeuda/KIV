import { useLocation } from 'react-router-dom';
import { LANG, changerLangue } from './lang';

/** [NOUVEAU] Petit bouton « English / Français » sur le premier écran et dans « Moi ». */
export default function SelecteurLangue() {
  const { pathname } = useLocation();
  if (pathname !== '/bienvenue' && pathname !== '/tabs/moi') return null;
  const autre = LANG === 'en' ? 'fr' : 'en';
  return (
    <button
      type="button" data-h="1" data-langue lang={autre}
      aria-label={autre === 'en' ? 'Switch to English' : 'Passer en français'}
      onClick={() => changerLangue(autre)}
      style={{ position: 'fixed', top: 'calc(env(safe-area-inset-top, 0px) + 12px)', left: '50%', transform: 'translateX(-50%)', zIndex: 50, border: '1.5px solid #121F49', background: '#FEFAEF', color: '#121F49', borderRadius: 999, padding: '6px 14px', font: '800 13px Nunito, sans-serif' }}
    >{autre === 'en' ? 'English' : 'Français'}</button>
  );
}
