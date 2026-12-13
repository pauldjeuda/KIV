import { IonPage, useIonRouter } from '@ionic/react';
import { ROUTES } from '../data/routes';
import { TITLES } from '../screens';
import { resetState } from '../data/store';
import { showToast } from '../components/toast';

const GROUPS: [string, string[]][] = [
  ['Lancement', ['Splash', 'Bienvenue', 'Confidentialite', 'Ensemble', 'Objectif']],
  ['Compte', ['Compte', 'Otp', 'OtpErreur', 'Connexion', 'CreerCompte', 'Recuperation', 'PermNotif']],
  ['Accueil', ['Accueil', 'Grossesse8', 'Grossesse22', 'Grossesse36', 'PostAccueil']],
  ['Saisie', ['Saisie', 'Regles', 'Symptomes', 'Humeur', 'Enregistre', 'Toast', 'Quitter']],
  ['Calendrier', ['Calendrier', 'Analyses', 'Vide']],
  ['Grossesse', ['Bebe', 'Semaine', 'Semaines', 'Suivi', 'Naissance']],
  ['Après la naissance', ['PostBebe', 'Moral', 'PostSignes']],
  ['Perte de grossesse', ['Perte', 'PerteCorps', 'PerteSoutien']],
  ['Aide', ['Aide', 'Signes', 'Proche', 'Soutien']],
  ['Explorer', ['Explorer', 'Article', 'Nutrition']],
  ['Moi', ['Profil', 'Rappels', 'Reglages', 'Supprimer', 'Code']],
  ['États et pop-ups', ['Chargement', 'HorsLigne', 'Erreur', 'MiseAJour']],
  ['Animations', ['AnimSplash', 'AnimAttente', 'AnimBebe', 'AnimSucces']],
];

export default function Demo() {
  const router = useIonRouter();
  const open = (name: string) => router.push(`/demo/${name}`, 'forward');
  return (
    <IonPage style={{ background: '#FEFAEF' }}>
      <div style={{ height: '100%', overflowY: 'auto', padding: 'calc(16px + env(safe-area-inset-top)) 18px calc(24px + env(safe-area-inset-bottom))', boxSizing: 'border-box', fontFamily: 'Nunito, sans-serif', color: '#121F49' }}>
        <button type="button" onClick={() => router.goBack()} style={{ border: 0, background: '#FFDAD9', borderRadius: 24, minHeight: 48, padding: '0 18px', fontWeight: 800, fontSize: 14 }}>← Retour</button>
        <h1 style={{ margin: '14px 0 4px', fontFamily: "'Baloo 2', sans-serif", fontWeight: 800, fontSize: 28 }}>Démo : tous les écrans</h1>
        <p style={{ margin: '0 0 16px', fontSize: 14, lineHeight: 1.4 }}>Chaque ligne ouvre l’écran tel que dans la maquette. Les routes réelles de l’application sont indiquées en gris.</p>
        <button type="button" onClick={() => { void resetState().then(() => showToast('Données effacées')); }} style={{ border: 0, background: '#121F49', color: '#fff', borderRadius: 24, minHeight: 48, padding: '0 18px', fontWeight: 800, fontSize: 14, marginBottom: 12 }}>Effacer les données d’exemple</button>
        {GROUPS.map(([g, names]) => (
          <section key={g} style={{ marginTop: 18 }}>
            <h2 style={{ margin: '0 0 8px', fontFamily: "'Baloo 2', sans-serif", fontWeight: 800, fontSize: 20 }}>{g}</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {names.filter((n) => TITLES[n]).map((n) => (
                <button key={n} type="button" onClick={() => open(n)} style={{ textAlign: 'left', border: 0, background: '#fff', borderRadius: 24, minHeight: 56, padding: '8px 16px', display: 'flex', flexDirection: 'column', gap: 2, boxShadow: '0 1px 4px rgba(18,31,73,.08)' }}>
                  <span style={{ fontWeight: 800, fontSize: 15 }}>{n} <span style={{ fontWeight: 500 }}>· {TITLES[n]}</span></span>
                  <span style={{ fontSize: 12, color: '#365766' }}>{ROUTES[n] ?? ''}</span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </IonPage>
  );
}
