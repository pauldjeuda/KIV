// [NOUVEAU] Chronomètre de contractions. Les repères sont des exemples non validés ; en cas de doute, on part.
import { useEffect, useState } from 'react';
import Feuille from '../../components/Feuille';
import { useKiva } from '../../data/useKiva';
import { getPregnancy, getState, setState } from '../../data/store';
import { analyserContractions } from '../../domain/soins';
import { askConfirm } from '../../components/prompt';

export const meta = { name: 'Contractions', title: 'Contractions', topBg: '#FFDAD9', bg: '#FEFAEF', hadTabBar: false };
const card = { background: '#FFFFFF', borderRadius: 24, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 6 } as const;
const heure = (n: number) => { const d = new Date(n); return `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`; };
const duree = (s: number) => (s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')}`);
const AVIS = {
  'trop-tot': { bg: '#FFF0EC', c: '#A32D1D', t: 'Allez à la maternité maintenant', p: 'Avant 37 semaines, des contractions qui reviennent doivent être vues sans attendre. Si vous ne pouvez pas vous déplacer, appelez le 118.' },
  partir: { bg: '#FFF0EC', c: '#A32D1D', t: 'C’est le moment de partir', p: 'Vos contractions sont régulières et rapprochées. Allez à la maternité. Si vous ne pouvez pas vous déplacer, appelez le 118.' },
  surveiller: { bg: '#CDD9CE', c: '#121F49', t: 'Continuez à noter', p: 'Marchez, buvez, respirez doucement. Si la maternité est loin, partez plus tôt.' },
} as const;

export default function Contractions() {
  const st = useKiva();
  const [debut, setDebut] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const i = window.setInterval(() => setNow(Date.now()), debut ? 1000 : 15000); return () => window.clearInterval(i); }, [debut]);
  const e = analyserContractions(st.contractions, now, getPregnancy(st)?.weeks ?? null);
  const appuyer = () => {
    const t = Date.now(); setNow(t);
    if (debut === null) { setDebut(t); return; }
    // moins de 5 secondes : appui par erreur
    if (t - debut >= 5000) setState({ contractions: [...getState().contractions, { d: debut, f: Math.min(t, debut + 600_000) }].slice(-100) });
    setDebut(null);
  };
  const recentes = [...st.contractions].sort((a, b) => b.d - a.d).slice(0, 12);
  return (
    <Feuille name={meta.name} titre="Chronomètre de contractions" sous="Touchez au début, puis à la fin de chaque contraction." bg={meta.topBg} retour="Suivi">
      <button type="button" data-nv="1" data-h="1" onClick={appuyer} style={{ border: 0, borderRadius: 32, minHeight: 120, background: debut ? '#121F49' : '#EA6122', color: '#FFFFFF', fontFamily: "'Baloo 2',sans-serif", fontWeight: 800, fontSize: 24, lineHeight: 1.25 }}>
        <span>{debut ? 'Elle est finie' : 'Une contraction commence'}</span>{debut && <span style={{ display: 'block', fontSize: 34 }}>{duree(Math.max(0, Math.floor((now - debut) / 1000)))}</span>}
      </button>
      {e.avis && <div role="alert" style={{ ...card, background: AVIS[e.avis].bg, color: AVIS[e.avis].c }}><strong style={{ fontFamily: "'Baloo 2',sans-serif", fontSize: 19 }}>{AVIS[e.avis].t}</strong><span style={{ fontSize: 15, lineHeight: 1.45 }}>{AVIS[e.avis].p}</span>{e.avis !== 'surveiller' && <a href="tel:118" style={{ alignSelf: 'flex-start', background: '#A32D1D', color: '#FFFFFF', borderRadius: 24, minHeight: 48, padding: '0 18px', display: 'flex', alignItems: 'center', fontWeight: 800 }}>Appeler le 118</a>}</div>}
      <div style={card}>
        <strong>Sur la dernière heure</strong>
        <span style={{ fontSize: 15 }}>{`Nombre : ${e.nombre}`}</span>
        <span style={{ fontSize: 15 }}>{e.ecart !== null ? `Une toutes les ${e.ecart} min environ` : 'Notez-en au moins deux pour voir l’écart'}</span>
        {e.duree !== null && <span style={{ fontSize: 15 }}>{`Durée habituelle : ${duree(e.duree)}`}</span>}
      </div>
      <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5 }}>Partez tout de suite, sans chronométrer, si vous perdez les eaux ou du sang, si le bébé bouge moins, ou si vous avez un fort mal de tête.</p>
      {!!recentes.length && <div style={card}>{recentes.map((c) => <span key={c.d} style={{ fontSize: 14, minHeight: 28 }}>{`${heure(c.d)} · ${duree(Math.round((c.f - c.d) / 1000))}`}</span>)}
        <button type="button" data-nv="1" data-h="1" onClick={async () => { if (await askConfirm({ title: 'Effacer ces contractions ?', text: 'La liste sera vidée.', ok: 'Effacer' })) setState({ contractions: [] }); }} style={{ border: 0, borderRadius: 22, minHeight: 44, background: '#F3EEE3', fontWeight: 800, fontSize: 14 }}>Tout effacer</button></div>}
      <p style={{ margin: 0, fontSize: 12, color: '#365766' }}>Repères d’exemple, non validés par un professionnel de santé. En cas de doute, partez.</p>
    </Feuille>
  );
}
