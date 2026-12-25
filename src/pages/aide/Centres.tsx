// [NOUVEAU] Centres de santé, consultables sans réseau. Liste ouverte et incomplète : l'écran le dit.
import { useEffect, useMemo, useState } from 'react';
import Feuille from '../../components/Feuille';
import { askChoice } from '../../components/prompt';
import { showToast } from '../../components/toast';
import { getPosition } from '../../data/position';
import { ouvrirLien } from '../../data/miseajour';
import { setState } from '../../data/store';
import { useKiva } from '../../data/useKiva';
import { jourMois } from '../../domain/resume';
import { chercherCentres, texteDistance, TYPES, type Centre, type ListeCentres } from '../../domain/centres';

export const meta = { name: 'Centres', title: 'Centres de santé', topBg: '#CDD9CE', bg: '#FEFAEF', hadTabBar: false };
const PAR_PAGE = 30;
const bouton = { border: 0, borderRadius: 22, minHeight: 44, padding: '0 16px', font: '800 14px Nunito, sans-serif', color: '#121F49' } as const;
const note = { margin: 0, fontSize: 13, lineHeight: 1.5, color: '#365766' } as const;

export default function Centres() {
  const { lieu } = useKiva();
  const [liste, setListe] = useState<ListeCentres | null>(null);
  const [q, setQ] = useState(''), [region, setRegion] = useState(''), [ou, setOu] = useState<{ lat: number; lon: number } | null>(null);
  const [n, setN] = useState(PAR_PAGE), [cherche, setCherche] = useState(false);
  useEffect(() => { let v = true; void import('../../content/donnees/centres.json').then((m) => { if (v) setListe(m.default as unknown as ListeCentres); }); return () => { v = false; }; }, []);
  const res = useMemo(() => (liste ? chercherCentres(liste, q, region, ou) : []), [liste, q, region, ou]);
  useEffect(() => { setN(PAR_PAGE); }, [q, region, ou]);
  const pres = async () => {
    if (ou) { setOu(null); return; }
    setCherche(true); const p = await getPosition(); setCherche(false);
    if (p) setOu(p); else showToast('Position indisponible : cherchez par ville');
  };
  const choisirRegion = async () => {
    const tout = 'Toutes les régions'; const r = await askChoice({ title: 'Choisir une région', choices: [tout, ...[...liste!.regions].sort((a, b) => a.localeCompare(b))] });
    if (r !== null) setRegion(r === tout ? '' : r);
  };
  const garder = (c: Centre) => { setState({ lieu: { nom: c.nom.slice(0, 80), tel: c.tel } }); showToast('Noté comme votre maternité'); };
  return (
    <Feuille name={meta.name} titre="Centres de santé" sous="Cette liste marche même sans réseau." bg={meta.topBg} retour="Aide">
      <a href="tel:118" style={{ background: '#A32D1D', color: '#FFFFFF', borderRadius: 24, minHeight: 48, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 16 }}>Urgence : appeler le 118</a>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Chercher un centre de santé" placeholder="Ville, quartier ou nom" maxLength={60} style={{ height: 52, border: '2px solid #D6EBFC', borderRadius: 26, padding: '0 18px', font: '16px Nunito, sans-serif', background: '#FFFFFF', color: '#121F49' }} />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" data-nv="1" data-h="1" aria-pressed={!!ou} disabled={cherche} onClick={() => { void pres(); }} style={{ ...bouton, background: ou ? '#121F49' : '#FFDAD9', color: ou ? '#FFFFFF' : '#121F49' }}>{cherche ? 'Recherche…' : 'Près de moi'}</button>
        <button type="button" data-nv="1" data-h="1" disabled={!liste} onClick={() => { void choisirRegion(); }} style={{ ...bouton, background: '#D6EBFC' }}>{region || 'Toutes les régions'}</button>
      </div>
      {liste && <p role="status" style={note}>{res.length ? `${res.length} centres trouvés` : 'Aucun centre trouvé. Essayez une ville proche.'}</p>}
      {res.slice(0, n).map((c) => (
        <div key={`${c.nom}${c.lat}${c.lon}`} data-centre style={{ background: '#FFFFFF', borderRadius: 24, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <strong translate="no" style={{ fontFamily: "'Baloo 2',sans-serif", fontSize: 17, lineHeight: 1.25, overflowWrap: 'anywhere' }}>{c.nom}</strong>
          <span style={{ fontSize: 14 }}>{[TYPES[c.type], c.ville && `vers ${c.ville}`, c.region && `région ${c.region}`].filter(Boolean).join(' · ')}</span>
          {c.km !== null && <span style={{ fontSize: 14, fontWeight: 800 }}>{`À ${texteDistance(c.km)} environ, à vol d’oiseau`}</span>}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
            {c.tel && <a href={`tel:${c.tel}`} style={{ ...bouton, background: '#FFDAD9', display: 'flex', alignItems: 'center' }}>Appeler</a>}
            <button type="button" data-nv="1" data-h="1" aria-label={`Itinéraire vers ${c.nom}`} onClick={() => { void ouvrirLien(`https://www.google.com/maps/search/?api=1&query=${c.lat}%2C${c.lon}`); }} style={{ ...bouton, background: '#D6EBFC' }}>Itinéraire</button>
            {lieu?.nom === c.nom.slice(0, 80) ? <span style={{ ...bouton, background: '#CDD9CE', display: 'flex', alignItems: 'center' }}>Ma maternité</span>
              : <button type="button" data-nv="1" data-h="1" onClick={() => garder(c)} style={{ ...bouton, background: '#F3EEE3' }}>C’est ma maternité</button>}
          </div>
        </div>
      ))}
      {res.length > n && <button type="button" data-nv="1" data-h="1" onClick={() => setN(n + PAR_PAGE)} style={{ ...bouton, background: '#F3EEE3', minHeight: 48 }}>Voir plus</button>}
      <p style={note}>Liste incomplète : un centre peut manquer, avoir fermé ou changé de numéro, et tous ne font pas les accouchements. Vérifiez avant d’en avoir besoin. L’itinéraire demande du réseau.</p>
      {liste && <p style={note}>{`Mise à jour : ${jourMois(liste.maj)} ${liste.maj.slice(0, 4)}`}<br /><span translate="no">© OpenStreetMap contributors (ODbL)</span></p>}
    </Feuille>
  );
}
