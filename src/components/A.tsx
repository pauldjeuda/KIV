import { useIonRouter } from '@ionic/react';
import type { CSSProperties, ReactNode } from 'react';
import { ROUTES } from '../data/routes';
import { showToast } from './toast';
import { previousPath } from './navStack';

/** Lien des maquettes : navigue vers la route correspondante ; un lien vers soi-même = « Bientôt disponible ». */
export default function A({ to, soon, children, style, ...rest }: { to: string; soon?: boolean; children?: ReactNode; style?: CSSProperties; [k: string]: unknown }) {
  const router = useIonRouter();
  const path = ROUTES[to] ?? '/demo';
  return (
    <a
      {...rest}
      href={path}
      style={style}
      onClick={(e) => {
        e.preventDefault();
        if (soon) { showToast('Bientôt disponible'); return; }
        if (previousPath() === path) router.goBack();
        else router.push(path, 'forward');
      }}
    >
      {children}
    </a>
  );
}
