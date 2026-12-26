import { useEffect, useState } from 'react';

/** Hauteur cachée par le clavier (iPhone : la page garde sa taille quand il s'ouvre). */
export function useClavier() {
  const [h, setH] = useState(0);
  useEffect(() => {
    const v = window.visualViewport; if (!v) return;
    const lire = () => { const c = v.scale > 1.01 ? 0 : window.innerHeight - v.height - v.offsetTop; setH(c > 80 ? Math.round(c) : 0); };
    lire(); v.addEventListener('resize', lire); v.addEventListener('scroll', lire);
    return () => { v.removeEventListener('resize', lire); v.removeEventListener('scroll', lire); };
  }, []);
  return h;
}
