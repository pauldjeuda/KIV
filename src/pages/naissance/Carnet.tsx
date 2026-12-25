// [NOUVEAU] Carnet de santé du bébé : vaccins (calendrier d'exemple), poids et taille, visites.
import Screen from '../../components/Screen';
import A from '../../components/A';
import { useKiva } from '../../data/useKiva';
import { useIonRouter } from '@ionic/react';
import { menuEnfants } from '../../behaviors/naissance';
import { autresSuivis, nomEnfant } from '../../domain/enfants';
import { getState, setState } from '../../data/store';
import { iso, today, MOIS, parse } from '../../data/dates';
import { OMS_POIDS } from '../../content/omsPoids';
import { askChoice, askConfirm, askDate, askText } from '../../components/prompt';
import { showToast } from '../../components/toast';
import { askNotificationPermission, syncNotifications } from '../../data/notifs';
import { KEYS } from '../../domain/reminders';
import { CALENDRIER, dateGroupe, fmtCm, fmtKg, lireNombre, prochain, statutGroupe, trierMesures, type Statut } from '../../domain/carnet';

export const meta = { name: "Carnet", title: "Carnet de santé du bébé", topBg: "#D6EBFC", bg: "#FEFAEF", hadTabBar: false };

const fmt = (s: string) => { const d = parse(s); return `${d.getDate()} ${MOIS[d.getMonth()]} ${d.getFullYear()}`; };
const card = { background: '#FFFFFF', borderRadius: 24, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 8 } as const;
const btn = { border: 0, borderRadius: 22, minHeight: 44, padding: '0 16px', fontFamily: "'Nunito',sans-serif", fontWeight: 800, fontSize: 14, color: '#121F49', background: '#D6EBFC' } as const;
const h2 = { margin: '6px 0 0', fontFamily: "'Baloo 2',sans-serif", fontWeight: 800, fontSize: 20, color: '#121F49' } as const;
const STATUT: Record<Statut, { txt: (d: string) => string; bg: string }> = {
  fait: { txt: () => 'Fait', bg: '#CDD9CE' },
  partiel: { txt: (d) => `À compléter vers le ${fmt(d)}`, bg: '#D6EBFC' },
  avenir: { txt: (d) => `Prévu vers le ${fmt(d)}`, bg: '#F3EEE3' },
  'a-faire': { txt: (d) => `À faire : prévu le ${fmt(d)}`, bg: '#FCE0C4' },
  selon: { txt: () => 'À voir avec votre centre de santé', bg: '#F3EEE3' },
  'a-rattraper': { txt: (d) => `À rattraper dès que possible (prévu le ${fmt(d)})`, bg: '#FFDAD9' },
};

async function marquer(id: string, nom: string) {
  const faits = getState().vaccins;
  if (faits[id]) {
    if (await askConfirm({ title: 'Retirer ce vaccin ?', text: `${nom} ne sera plus marqué comme fait.`, ok: 'Retirer' })) { const n = { ...faits }; delete n[id]; setState({ vaccins: n }); void syncNotifications(); }
    return;
  }
  const r = await askDate({ title: `Date du vaccin : ${nom}`, text: 'Le jour où il a été fait.', max: iso(today()), min: getState().naissance ?? undefined, ok: 'Enregistrer' });
  if (!r || r === 'alt') return;
  setState({ vaccins: { ...faits, [id]: r.value } }); void syncNotifications();
}

async function ajouterMesure() {
  const date = await askDate({ title: 'Date de la mesure', max: iso(today()), min: getState().naissance ?? undefined, ok: 'Continuer' });
  if (!date || date === 'alt') return;
  const p = await askText({ title: 'Poids (en kg)', text: 'Laissez vide si vous ne l’avez pas pesé.', placeholder: 'Par exemple 4,2', ok: 'Continuer' });
  if (p === null) return;
  const t = await askText({ title: 'Taille (en cm)', text: 'Laissez vide si vous ne l’avez pas mesuré.', placeholder: 'Par exemple 55', ok: 'Enregistrer' });
  if (t === null) return;
  const kg = p ? lireNombre(p, 0.5, 30) : null, cm = t ? lireNombre(t, 30, 130) : null;
  if ((p && kg === null) || (t && cm === null)) { showToast('Valeur incorrecte : vérifiez le poids (kg) et la taille (cm)'); return; }
  if (kg === null && cm === null) { showToast('Notez au moins le poids ou la taille'); return; }
  setState({ mesures: [...getState().mesures, { id: Date.now(), date: date.value, kg, cm }] });
}

async function ajouterVisite() {
  const date = await askDate({ title: 'Date de la visite', min: getState().naissance ?? undefined, ok: 'Continuer' });
  if (!date || date === 'alt') return;
  const motif = await askText({ title: 'Motif ou remarque', placeholder: 'Par exemple : pesée, fièvre, consultation', ok: 'Enregistrer' });
  if (motif === null) return;
  setState({ visites: [...getState().visites, { id: Date.now(), date: date.value, motif: motif.slice(0, 120) || 'Visite' }] });
}

async function rappels(on: boolean) {
  if (on && !(await askNotificationPermission())) { showToast('Autorisez les notifications dans les réglages du téléphone pour recevoir les rappels'); return; }
  setState({ rappels: { ...getState().rappels, [KEYS.vaccins]: on } }); void syncNotifications();
}

/** Poids noté, posé sur la zone des repères de l'OMS (écarts types -2 à +2). Un repère de lecture, jamais un avis. */
function CourbeOms({ points, depuis, sexe }: { points: { x: string; y: number }[]; depuis: string; sexe: 'f' | 'g' }) {
  const J = 30.4375, l = points.map((p) => ({ m: (Date.parse(p.x) - Date.parse(depuis)) / 86400000 / J, y: p.y })).filter((p) => p.m >= 0 && p.m <= 60);
  if (!l.length) return null;
  const M = Math.min(60, Math.max(3, Math.ceil(l[l.length - 1].m) + 2)), t = OMS_POIDS[sexe].slice(0, M + 1);
  const hi = Math.max(t[M][2], ...l.map((p) => p.y)) + 0.5, lo = Math.max(0, Math.min(t[0][0], ...l.map((p) => p.y)) - 0.5), W = 300, H = 150;
  const x = (m: number) => 26 + (m / M) * (W - 34), y = (v: number) => H - 20 - ((v - lo) / (hi - lo)) * (H - 28), f = (n: number) => n.toFixed(1);
  const pas = Math.max(1, Math.ceil(M / 6)), kg = [lo, (lo + hi) / 2, hi].map((v) => Math.round(v)).filter((v, i, a) => a.indexOf(v) === i && v >= lo && v <= hi);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Courbe du poids avec les repères de l’OMS">
      <path d={`M${t.map((r, m) => `${f(x(m))} ${f(y(r[2]))}`).join('L')}L${[...t].reverse().map((r, i) => `${f(x(M - i))} ${f(y(r[0]))}`).join('L')}Z`} fill="#CDD9CE" opacity="0.7" />
      <path d={`M${t.map((r, m) => `${f(x(m))} ${f(y(r[1]))}`).join('L')}`} fill="none" stroke="#365766" strokeWidth="1.5" strokeDasharray="4 4" />
      {kg.map((v) => <text key={v} x="2" y={y(v) + 4} fontSize="11" fill="#365766">{v}</text>)}
      {Array.from({ length: Math.floor(M / pas) + 1 }, (_, i) => i * pas).map((m) => <text key={m} x={x(m)} y={H - 4} fontSize="11" textAnchor="middle" fill="#365766">{m}</text>)}
      {l.length > 1 && <path d={`M${l.map((p) => `${f(x(p.m))} ${f(y(p.y))}`).join('L')}`} fill="none" stroke="#EA6122" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
      {l.map((p, i) => <circle key={i} cx={x(p.m)} cy={y(p.y)} r="4" fill="#EA6122" />)}
    </svg>
  );
}
async function choisirSexe() {
  const c = await askChoice({ title: 'Repères de poids de l’OMS', text: 'Ils ne sont pas les mêmes pour les filles et les garçons. Cette réponse reste sur ce téléphone.', choices: ['Une fille', 'Un garçon', 'Ne pas afficher les repères'] });
  if (c) setState({ enfantSexe: c === 'Une fille' ? 'f' : c === 'Un garçon' ? 'g' : null });
}

function Courbe({ points }: { points: { x: string; y: number }[] }) {
  if (points.length < 2) return null;
  const W = 300, H = 70, ys = points.map((p) => p.y), lo = Math.min(...ys), hi = Math.max(...ys), span = hi - lo || 1;
  const t0 = Date.parse(points[0].x), t1 = Date.parse(points[points.length - 1].x), ts = t1 - t0 || 1;
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${((Date.parse(p.x) - t0) / ts) * (W - 12) + 6},${H - 8 - ((p.y - lo) / span) * (H - 16)}`).join(' ');
  return <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} role="img" aria-label="Courbe du poids"><path d={d} fill="none" stroke="#EA6122" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

export function CarnetBody() {
  const router = useIonRouter();
  const st = useKiva();
  const t = iso(today());
  const nais = st.naissance;
  const proch = nais ? prochain(nais, st.vaccins, t) : null;
  const mesures = trierMesures(st.mesures);
  const poids = mesures.filter((m) => m.kg !== null).map((m) => ({ x: m.date, y: m.kg as number }));
  const visites = [...st.visites].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div style={{ width: '100%', height: '100%', overflowY: 'auto', overflowX: 'hidden', overscrollBehavior: 'contain', display: 'flex', flexDirection: 'column', background: '#FEFAEF', color: '#121F49', fontFamily: 'Nunito,sans-serif' }}>
      <div style={{ flexShrink: 0, background: '#D6EBFC', padding: '14px 22px 36px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <A to="PostAccueil" aria-label="Retour" style={{ width: 44, height: 44, borderRadius: 22, background: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24"><path d="M15 5l-7 7 7 7" fill="none" stroke="#121F49" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </A>
        <h1 style={{ margin: 0, fontFamily: "'Baloo 2',sans-serif", fontWeight: 800, fontSize: 27, lineHeight: 1.1 }}>Carnet de santé</h1>
        <p style={{ margin: 0, fontSize: 14, lineHeight: 1.45, color: '#365766' }}>Vaccins, poids, taille et visites de votre bébé.</p>
      </div>
      <div style={{ flex: 1, marginTop: -24, borderRadius: '34px 34px 0 0', background: '#FEFAEF', padding: '22px 18px calc(28px + env(safe-area-inset-bottom))', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <p style={{ margin: 0, fontSize: 12, lineHeight: 1.45, color: '#365766' }} data-nv="1">Calendrier d’exemple, non validé : comparez-le au carnet officiel et aux conseils de votre centre de santé. Les dates sont des estimations. Kiva ne dit pas si la croissance est normale : montrez ces mesures à un professionnel de santé.</p>

        {(st.enfantNom || autresSuivis(st).length > 0) && (
          <div style={{ ...card, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <strong style={{ fontFamily: "'Baloo 2',sans-serif", fontSize: 19 }}>{nomEnfant(st)}</strong>
            {autresSuivis(st).length > 0 && <button type="button" style={btn} onClick={() => void menuEnfants(router)}>Changer d’enfant</button>}
          </div>
        )}
        {st.enfantTerme && <div style={{ ...card, background: '#FFEBC7' }}><span style={{ fontSize: 14, lineHeight: 1.45 }}>Bébé né avant terme : montrez ce calendrier au centre de santé, qui vous dira si des dates changent.</span></div>}

        {!nais && (
          <div style={card}>
            <strong>Date de naissance du bébé</strong>
            <span style={{ fontSize: 14 }}>Elle sert à calculer les dates des vaccins.</span>
            <button type="button" style={btn} onClick={async () => { const r = await askDate({ title: 'Date de naissance du bébé', max: t, ok: 'Enregistrer' }); if (r && r !== 'alt') setState({ naissance: r.value }); }}>Indiquer la date</button>
          </div>
        )}

        {nais && proch && (
          <div style={{ ...card, background: STATUT[proch.statut].bg }}>
            <span style={{ fontSize: 12, fontWeight: 800, color: '#365766' }}>PROCHAIN RENDEZ-VOUS DE VACCIN</span>
            <strong style={{ fontFamily: "'Baloo 2',sans-serif", fontSize: 19 }}>{proch.groupe.titre}</strong>
            <span style={{ fontSize: 14 }}>{STATUT[proch.statut].txt(proch.date)}</span>
          </div>
        )}
        {nais && !proch && <div style={{ ...card, background: '#CDD9CE' }}><strong>Tous les vaccins du calendrier sont notés comme faits.</strong><span style={{ fontSize: 14 }}>Suivez ensuite les conseils de votre centre de santé.</span></div>}

        <h2 style={h2}>Vaccins</h2>
        {nais && CALENDRIER.map((g) => {
          const s = statutGroupe(nais, g, st.vaccins, t), d = dateGroupe(nais, g);
          return (
            <div key={g.id} style={card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <strong style={{ fontFamily: "'Baloo 2',sans-serif", fontSize: 17 }}>{g.titre}</strong>
                <span style={{ background: STATUT[s].bg, borderRadius: 14, padding: '4px 10px', fontSize: 12, fontWeight: 800, textAlign: 'right' }}>{STATUT[s].txt(d)}</span>
              </div>
              {g.vaccins.map((v) => (
                <button key={v.id} type="button" onClick={() => void marquer(v.id, v.nom)} role="checkbox" aria-checked={!!st.vaccins[v.id]}
                  style={{ display: 'flex', alignItems: 'center', gap: 12, textAlign: 'left', border: 0, background: 'transparent', minHeight: 48, padding: 0, fontFamily: 'inherit', color: '#121F49' }}>
                  <span aria-hidden="true" style={{ width: 26, height: 26, borderRadius: 9, border: '2px solid #121F49', background: st.vaccins[v.id] ? '#365766' : '#FFFFFF', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontWeight: 800 }}>{st.vaccins[v.id] ? '✓' : ''}</span>
                  <span style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontWeight: 800, fontSize: 15 }}>{v.nom}</span>
                    <span style={{ fontSize: 12, color: '#365766' }}>{st.vaccins[v.id] ? `Fait le ${fmt(st.vaccins[v.id])}` : `Contre : ${v.contre}${v.selon ? ' · selon votre centre de santé' : ''}`}</span>
                  </span>
                </button>
              ))}
            </div>
          );
        })}
        {nais && <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5 }} data-nv="1">Demandez aussi au centre de santé la vitamine A et le déparasitage, proposés régulièrement jusqu’à 5 ans, et une moustiquaire imprégnée.</p>}
        {nais && (
          <label style={{ ...card, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 56 }}>
            <span style={{ display: 'flex', flexDirection: 'column' }}><strong style={{ fontSize: 15 }}>Me rappeler les vaccins</strong><span style={{ fontSize: 12, color: '#365766' }}>Une notification discrète, 2 jours avant la date prévue</span></span>
            <input type="checkbox" checked={!!st.rappels[KEYS.vaccins]} onChange={(e) => void rappels(e.target.checked)} style={{ width: 24, height: 24, accentColor: '#EA6122' }} aria-label="Me rappeler les vaccins" />
          </label>
        )}

        <h2 style={h2}>Poids et taille</h2>
        <div style={card}>
          {!mesures.length && <span style={{ fontSize: 14 }}>Aucune mesure notée pour l’instant.</span>}
          {nais && st.enfantSexe ? <><CourbeOms points={poids} depuis={st.enfantTerme ?? nais} sexe={st.enfantSexe} />{!!poids.length && <span style={{ fontSize: 12, lineHeight: 1.45, color: '#365766' }}>Zone verte : poids de la plupart des enfants du même âge, d’après l’OMS (en kg, par mois). Un point en dehors ou une courbe qui baisse se montre à un professionnel de santé.</span>}</> : <Courbe points={poids} />}
          {nais && !!poids.length && <button type="button" style={{ ...btn, background: '#F3EEE3' }} onClick={() => void choisirSexe()}>{st.enfantSexe ? 'Changer les repères' : 'Afficher les repères de l’OMS'}</button>}
          {[...mesures].reverse().map((m) => (
            <div key={m.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 44 }}>
              <span><strong>{fmt(m.date)}</strong><br /><span style={{ fontSize: 14 }}>{[m.kg !== null ? fmtKg(m.kg) : '', m.cm !== null ? fmtCm(m.cm) : ''].filter(Boolean).join(' · ')}</span></span>
              <button type="button" style={{ ...btn, background: '#F3EEE3' }} onClick={async () => { if (await askConfirm({ title: 'Supprimer cette mesure ?', text: fmt(m.date), ok: 'Supprimer' })) setState({ mesures: getState().mesures.filter((x) => x.id !== m.id) }); }}>Supprimer</button>
            </div>
          ))}
          <button type="button" style={btn} onClick={() => void ajouterMesure()}>Ajouter une mesure</button>
        </div>

        <h2 style={h2}>Visites</h2>
        <div style={card}>
          {!visites.length && <span style={{ fontSize: 14 }}>Aucune visite notée pour l’instant.</span>}
          {visites.map((v) => (
            <div key={v.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 44 }}>
              <span><strong>{fmt(v.date)}</strong><br /><span style={{ fontSize: 14 }}>{v.motif}</span></span>
              <button type="button" style={{ ...btn, background: '#F3EEE3' }} onClick={async () => { if (await askConfirm({ title: 'Supprimer cette visite ?', text: fmt(v.date), ok: 'Supprimer' })) setState({ visites: getState().visites.filter((x) => x.id !== v.id) }); }}>Supprimer</button>
            </div>
          ))}
          <button type="button" style={btn} onClick={() => void ajouterVisite()}>Ajouter une visite</button>
        </div>
      </div>
    </div>
  );
}

export default function Carnet() {
  return (
    <Screen name={meta.name} topBg={meta.topBg} bg={meta.bg}>
      <CarnetBody />
    </Screen>
  );
}
