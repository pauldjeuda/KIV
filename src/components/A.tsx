import { useIonRouter } from '@ionic/react';
import type { CSSProperties, ReactNode } from 'react';
import { ROUTES } from '../data/routes';
import { showToast } from './toast';
import { previousPath } from './navStack';
import { goTo } from '../behaviors/go';

/** Lien des maquettes : navigue vers la route correspondante ; un lien vers soi-même = « Bientôt disponible ». */
export default function A({ to, soon, children, style, ...rest }: { to: string; soon?: boolean; children?: ReactNode; style?: CSSProperties; [k: string]: unknown }) {
  const router = useIonRouter();
  const path = ROUTES[to] ?? '/tabs/accueil';
  return (
    <a
      {...rest}
      href={path}
      style={style}
      onClick={(e) => {
        e.preventDefault();
        if (soon) { showToast('Bientôt disponible'); return; }
        const label = String(rest['aria-label'] ?? '');
        const TABS = ['/tabs/accueil', '/tabs/calendrier', '/tabs/explorer', '/tabs/moi'];
        if (/^(Retour|Fermer)$/.test(label)) {
          if (TABS.includes(window.location.pathname)) { router.push('/tabs/accueil', 'back', 'replace'); return; }
          if (router.canGoBack()) { router.goBack(); return; }
        }
        if (previousPath() === path) { router.goBack(); return; }
        goTo(router, path);
      }}
    >
      {children}
    </a>
  );
}
