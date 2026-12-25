// [NOUVEAU] « Mes rappels » : ceux de la situation actuelle, les annonces de Kiva, un essai et de l'aide.
import { useState, type CSSProperties } from 'react';
import { getState, setState } from '../data/store';
import { useKiva } from '../data/useKiva';
import { essayerRappel } from '../data/notifs';
import { activerNouvelles, arreterNouvelles, nouvellesPossibles } from '../data/nouvelles';
import { heureDe, rappelsProposes } from '../domain/rappels';
import { askConfirm } from './prompt';
import { showToast } from './toast';

const ligne: CSSProperties = { display: 'flex', alignItems: 'center', gap: 12, minHeight: 62, flexShrink: 0, padding: '4px 16px', borderRadius: 26, background: '#FFFFFF' };
const titre: CSSProperties = { fontWeight: 800, fontSize: 15 }, coche: CSSProperties = { width: 24, height: 24, accentColor: '#121F49' };
const BLOQUE = 'Autorisez les notifications dans les réglages du téléphone';

/** Les interrupteurs sont branchés par src/behaviors/autres.ts, comme ceux de la maquette. */
export default function RappelsSituation() {
  const [liste] = useState(() => rappelsProposes(getState()));
  const { heures, rappels } = useKiva();
  return liste.map(({ cle, sous, heure }) => (
    <div key={cle} style={{ display: 'flex', flexDirection: 'column', gap: 4, flexShrink: 0 }}>
      <label style={ligne}><span style={{ flex: 1, display: 'flex', flexDirection: 'column' }}><span style={titre}>{cle.slice(7)}</span><span style={{ fontSize: 12 }}>{sous}</span></span><input type="checkbox" role="switch" style={coche} /></label>
      {heure && rappels[cle] && <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0 16px', fontSize: 14 }}>Vers<input type="time" aria-label={`Heure : ${cle.slice(7)}`} value={heureDe(heures, cle)} onChange={(e) => { if (e.target.value) setState({ heures: { ...getState().heures, [cle]: e.target.value } }); }} style={{ height: 44, borderRadius: 22, border: '2px solid #D6EBFC', padding: '0 14px', background: '#FFFFFF', color: '#121F49', font: '800 15px Nunito, sans-serif' }} /></div>}
    </div>
  ));
}

export function RappelsPied() {
  const { nouvelles } = useKiva();
  const [occupe, setOccupe] = useState(false);
  const basculer = async () => {
    if (nouvelles) { await arreterNouvelles(); showToast('Annonces arrêtées'); return; }
    if (!(await askConfirm({ title: 'Recevoir les nouvelles de Kiva ?', text: 'Nouvelle version, panne, changement important : les mêmes messages pour tout le monde. Un identifiant de votre téléphone est créé chez Google, hors du Cameroun. Aucune donnée de santé n’est envoyée. Vous pouvez arrêter ici à tout moment.', ok: 'J’accepte' }))) return;
    setOccupe(true); const r = await activerNouvelles(); setOccupe(false);
    showToast(r === 'ok' ? 'Annonces activées' : r === 'refus' ? BLOQUE : 'Pas de réponse : vérifiez le réseau et réessayez');
  };
  const essai = async () => { showToast((await essayerRappel()) ? 'Un rappel d’essai arrive' : BLOQUE); };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: '14px 0 8px', flexShrink: 0 }}>
      {nouvellesPossibles() && <div style={ligne}><span style={{ flex: 1, display: 'flex', flexDirection: 'column' }}><span style={titre}>Nouvelles de Kiva</span><span style={{ fontSize: 12 }}>Annonces générales, par Internet</span></span><input type="checkbox" role="switch" aria-label="Nouvelles de Kiva" checked={nouvelles} disabled={occupe} onChange={() => { void basculer(); }} style={coche} /></div>}
      <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: '#365766' }}>Vos rappels sont calculés sur votre téléphone, même sans réseau. Leur texte ne dit rien de votre santé. L’heure est approchée : ne comptez pas seulement sur Kiva pour un médicament.</p>
      <button type="button" data-nv="1" data-h="1" onClick={() => { void essai(); }} style={{ border: 0, borderRadius: 24, minHeight: 48, background: '#D6EBFC', color: '#121F49', font: '800 15px Nunito, sans-serif' }}>Essayer un rappel</button>
      <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: '#365766' }}>Rien n’arrive ? Dans les réglages du téléphone, ouvrez la page de l’application : autorisez les notifications et le démarrage automatique, et retirez la limite de batterie. Puis ouvrez Kiva de temps en temps.</p>
    </div>
  );
}
