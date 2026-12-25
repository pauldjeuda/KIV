// Corrections de l'analyse « Ce qui manque » : fiabilité, santé, nouvelles fonctions.
import { render, waitFor, cleanup, fireEvent } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import App from './App';
import { memoryDb, useDb } from './data/db';
import * as ecr from './data/ecritures';
import { DEFAULTS, addEntries, endPregnancy, getState, setState, startPregnancy } from './data/store';
import { effacerPannes, nettoyerMessage, noterPanne, pannes, texteSignalement } from './data/erreurs';
import { addDays, iso, today } from './data/dates';
import { POLITIQUE } from './content/politique';
import { OMS_POIDS } from './content/omsPoids';
import { alerteSymptomes, SIGNES_ENCEINTE, SIGNES_SUITES } from './domain/alertes';
import { buildBackup, readExport, tropGros } from './domain/backup';
import { buildExport } from './domain/exporter';
import { chiffrer, dechiffrer } from './domain/cryptoBackup';
import { lireRelease } from './domain/update';
import { buildReport } from './domain/report';
import { analyserContractions, contactsConseilles, etatTpi } from './domain/soins';
import { traduire } from './i18n/traduire';

const ago = (n: number) => iso(addDays(today(), -n)), dans = (n: number) => ago(-n);
const find = (c: ParentNode, sel: string, re: RegExp) => [...c.querySelectorAll<HTMLElement>(sel)].find((e) => re.test(e.textContent ?? ''))!;
const ouvrir = (path: string) => { window.history.pushState({}, '', path); return render(<App />); };
const quand = (c: ParentNode, sel: string, re: RegExp) => waitFor(() => { const x = find(c, sel, re); expect(x).toBeTruthy(); return x; });
const bouton = async (re: RegExp) => fireEvent.click(await quand(document.body, '[role=dialog] button', re));
let db: ReturnType<typeof memoryDb>;
beforeEach(async () => { await ecr.abandonner(); ecr.bloquerEcritures(false); db = memoryDb(); useDb(db); setState({ ...DEFAULTS, onboarded: true }); await ecr.toutEcrit(); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('fiabilité', () => {
  test('double appui sur Enregistrer : une seule saisie (symptômes et humeur)', async () => {
    for (const [p, t] of [['/saisie/symptomes', /^Crampes/], ['/saisie/humeur', /^Calme/]] as const) {
      const n = getState().entries.length; const { container: c } = ouvrir(p);
      await waitFor(() => expect(find(c, 'button', t)?.dataset.h).toBe('1')); await Promise.resolve();
      fireEvent.click(find(c, 'button', t)); const e = find(c, 'a', /^Enregistrer/); fireEvent.click(e); fireEvent.click(e);
      await waitFor(() => expect(window.location.pathname).toBe('/saisie/enregistre')); expect(getState().entries).toHaveLength(n + 1); cleanup();
    }
  });
  test('fin de grossesse : tout est écrit en une seule fois', async () => {
    startPregnancy(ago(270), 'regles'); await ecr.toutEcrit();
    const f = vi.spyOn(db, 'appliquer'); endPregnancy(ago(0), 'naissance'); await ecr.toutEcrit();
    expect(f).toHaveBeenCalledTimes(1); expect(Object.keys(f.mock.calls[0][2])).toEqual(expect.arrayContaining(['lmp', 'grossesses', 'rdv']));
  });
  test('sauvegarde : deux ans de tétées tiennent, et une ancienne copie non compressée se relit', async () => {
    const bebeLog = Array.from({ length: 730 * 14 }, (_, i) => ({ id: 1766000000000 + i * 977, kind: 'tetee' as const, at: `${ago(730 - Math.floor(i / 14))}T${String(i % 24).padStart(2, '0')}:1${i % 10}`, note: 'gauche 10 min' }));
    const texte = buildBackup([], { ...getState(), bebeLog } as never, 'x'); expect(texte.length).toBeGreaterThan(700_000);
    const p = await chiffrer(texte, 'motdepasse'); expect(p.z).toBe('gzip'); expect(tropGros(p)).toBe(false); expect(await dechiffrer(p, 'motdepasse')).toBe(texte); expect(await dechiffrer(p, 'autre-mot')).toBeNull();
    const cs = globalThis.CompressionStream; Object.assign(globalThis, { CompressionStream: undefined });
    try { const v = await chiffrer('ancien', 'motdepasse'); expect(v.z).toBeUndefined(); expect(await dechiffrer(v, 'motdepasse')).toBe('ancien'); } finally { Object.assign(globalThis, { CompressionStream: cs }); }
  }, 20000);
  test('exporter puis importer rend les mêmes données ; un autre fichier est refusé', async () => {
    addEntries([{ date: ago(2), kind: 'regles', label: 'Règles', detail: '', flux: 'moyen' }]); setState({ naissance: ago(50), vaccins: { bcg: ago(49) }, contacts: [{ nom: 'A', tel: '1' }] as never });
    const { entries, ...r } = getState(), f = buildExport(entries, r, 'maintenant');
    expect(readExport('{}')).toBeNull(); expect(readExport('pas du json')).toBeNull();
    setState({ ...DEFAULTS, onboarded: true, contacts: [{ nom: 'B', tel: '2' }] as never });
    const { container } = ouvrir('/tabs/moi/confidentialite'); await quand(container, 'a', /^Importer mes données/);
    const i = container.querySelector<HTMLInputElement>('input[data-importer]')!; const fichier = new File([f], 'kiva.json'); fichier.text = async () => f;
    fireEvent.change(i, { target: { files: [fichier] } }); await bouton(/^Importer$/);
    await waitFor(() => expect(getState().entries).toHaveLength(1)); expect(getState().vaccins).toEqual({ bcg: ago(49) }); expect(getState().contacts).toMatchObject([{ nom: 'B' }]);
  });
  test('mises à jour : la série 0.2 est reconnue', () => {
    const b = 'https://github.com/pauldjeuda/KIV/releases/download/v0.2.60/', H = 'a'.repeat(64);
    expect(lireRelease({ tag_name: 'v0.2.60', assets: [{ name: 'Kiva-v0.2.60.apk', browser_download_url: `${b}Kiva-v0.2.60.apk`, digest: `sha256:${H}`, size: 1 }] })).toMatchObject({ versionCode: 60, version: '0.2.60' });
    expect(lireRelease({ tag_name: 'v0.3.60', assets: [] })).toBeNull();
  });
  test('journal des pannes : borné, et sans texte saisi, e-mail, date ni long nombre', () => {
    effacerPannes(); expect(nettoyerMessage('Erreur « crampes » a@b.cm 2026-12-01 612345678 "x"')).not.toMatch(/crampes|a@b|2026-12-01|612345678|"x"/);
    for (let i = 0; i < 30; i++) noterPanne(`erreur ${i}`); expect(pannes()).toHaveLength(20); expect(texteSignalement('0.2')).toContain('erreur 29'); effacerPannes();
  });
});

describe('sécurité du dépôt', () => {
  const lire = (p: string) => readFileSync(p, 'utf8');
  test('aucune clé dans le dépôt ; Google Play sans installation d’APK ; publication signée', () => {
    expect(() => lire('android/debug.keystore')).toThrow(); expect(lire('.gitignore')).toContain('*.keystore');
    expect(lire('android/app/src/main/AndroidManifest.xml')).not.toContain('REQUEST_INSTALL_PACKAGES'); expect(lire('android/app/src/direct/AndroidManifest.xml')).toContain('REQUEST_INSTALL_PACKAGES');
    const w = lire('.github/workflows/apk.yml'); expect(w).not.toContain('assembleDebug'); expect(w).toContain('secrets.KIVA_KEYSTORE_BASE64');
  });
  test('la page web dit la même chose que l’application, et tout est traduit', () => {
    const h = lire('site/confidentialite.html'); for (const s of POLITIQUE) { expect(h).toContain(s.p); expect(traduire(s.h), s.h).not.toBeNull(); expect(traduire(s.p), s.p).not.toBeNull(); }
  });
  test('le zoom n’est plus interdit', () => { expect(lire('index.html')).not.toContain('user-scalable=no'); });
});

describe('santé', () => {
  test('signes de grossesse : chacun a la bonne réponse, le plus grave passe devant', () => {
    const f = (n: string[], sem = 30, d: number | null = null) => alerteSymptomes(n, d, true, true, sem);
    expect([f(['Vue trouble']), f(['Visage ou mains gonflés']), f(['Perte de liquide', 'Vomissements']), f(['Contractions']), f(['Contractions'], 38), f(['Crampes']), f(['Vomissements']), f(['Brûlures en urinant']), f(['Fatigue'])])
      .toEqual(['tension', 'tension', 'eaux', 'trop-tot', 'travail', 'question-ventre', 'question-vomi', 'jour', null]);
    expect(alerteSymptomes(['Crampes'], null, true)).toBeNull(); // après la naissance, des crampes légères sont attendues
    expect(alerteSymptomes(['Vue trouble'], null, true)).toBe('tension'); expect(alerteSymptomes(['Pertes qui sentent mauvais'], null, true)).toBe('jour');
    for (const s of [...SIGNES_ENCEINTE, ...SIGNES_SUITES]) expect(traduire(s), s).not.toBeNull();
  });
  test('les tuiles suivent la situation', async () => {
    const vu = async () => { const { container: c } = ouvrir('/saisie/symptomes'); await quand(c, 'button', /^Crampes/); const t = c.textContent!; cleanup(); return t; };
    expect(await vu()).not.toContain('Vue trouble');
    startPregnancy(ago(200), 'regles'); expect(await vu()).toContain('Perte de liquide');
    setState({ ...DEFAULTS, onboarded: true, mode: 'naissance', naissance: ago(5) }); const t = await vu(); expect(t).toContain('Pertes qui sentent mauvais'); expect(t).not.toContain('Contractions');
  });
  test('la tension se note encore après la naissance, pendant 8 semaines', async () => {
    setState({ mode: 'naissance', naissance: ago(5) }); const { container: c } = ouvrir('/tabs/accueil');
    fireEvent.click(await quand(c, 'button', /^Noter ma tension/)); const ta = await waitFor(() => { const x = document.querySelector<HTMLTextAreaElement>('[role=dialog] textarea'); expect(x).toBeTruthy(); return x!; });
    fireEvent.change(ta, { target: { value: '16/11' } }); await bouton(/^Enregistrer/); await waitFor(() => expect(document.querySelector('[role=dialog]')!.textContent).toMatch(/160\/110.*118/s));
    expect(getState().mesuresMere).toHaveLength(1); setState({ naissance: ago(60) }); expect(find(c, 'button', /^Noter ma tension/)).toBeFalsy();
  });
  test('rapport : tension, poids, mouvements, doses et température', () => {
    const base = { today: ago(0), analysis: { lastStart: null } as never, periods: [], symptoms: [], moods: [], pregnancyWeek: 30 };
    const t = JSON.stringify(buildReport({ ...base, mesures: [{ date: ago(1), kg: null, sys: 150, dia: 95 }, { date: ago(1), kg: 64.5, sys: null, dia: null }], mouvements: [{ date: ago(0), etat: 'moins' }, { date: ago(1), etat: 'habituel' }], soins: [{ date: ago(9), type: 'tpi' }], temperatures: [{ date: ago(2), detail: '38,2 °C' }] }));
    for (const x of ['tension 150/95', 'poids 64,5 kg', 'bouge moins', 'paludisme', '38,2']) expect(t).toContain(x); expect(JSON.stringify(buildReport(base))).not.toContain('Suivi de la mère');
  });
  test('contacts de l’OMS : ceux qui ont déjà un rendez-vous ne sont plus proposés', () => {
    const l = ago(25 * 7); expect(contactsConseilles(l, [], ago(0)).map((c) => c.semaine)).toEqual([26, 30, 34, 36, 38, 40]);
    expect(contactsConseilles(l, [{ date: dans(9) }], ago(0))[0].semaine).toBe(30);
  });
  test('traitement préventif : pas avant 13 semaines, puis 28 jours entre deux doses', () => {
    expect(etatTpi('2026-01-01', [], '2026-03-01')).toMatchObject({ nombre: 0, prochaine: '2026-04-02', possible: false });
    expect(etatTpi('2026-01-01', ['2026-04-10', '2025-01-01'], '2026-05-01')).toMatchObject({ nombre: 1, prochaine: '2026-05-08', possible: false });
    expect(etatTpi('2026-01-01', ['2026-04-10'], '2026-05-08').possible).toBe(true);
  });
  test('contractions : avant terme, rapprochées, ou à surveiller', () => {
    const t = 1_800_000_000_000, s = (n: number, min: number, sec = 50) => Array.from({ length: n }, (_, i) => ({ d: t - (n - i) * min * 60000, f: t - (n - i) * min * 60000 + sec * 1000 }));
    expect(analyserContractions(s(4, 12), t, 32).avis).toBe('trop-tot'); expect(analyserContractions(s(8, 5), t, 39)).toMatchObject({ avis: 'partir', ecart: 5, duree: 50 });
    expect(analyserContractions(s(8, 5, 20), t, 39).avis).toBe('surveiller'); expect(analyserContractions(s(4, 12), t, 39).avis).toBe('surveiller'); expect(analyserContractions([], t, 39)).toMatchObject({ nombre: 0, avis: null, ecart: null });
    expect(analyserContractions(s(3, 90), t, 39).nombre).toBe(0); // la dernière heure seulement
  });
  test('chronomètre : l’écran enregistre une contraction', async () => {
    startPregnancy(ago(270), 'regles'); const { container: c } = ouvrir('/grossesse/contractions'); const b = await quand(c, 'button', /^Une contraction commence/);
    const n = vi.spyOn(Date, 'now'); const t = 1_900_000_000_000; n.mockReturnValue(t); fireEvent.click(b); await quand(c, 'button', /^Elle est finie/); n.mockReturnValue(t + 50_000); fireEvent.click(find(c, 'button', /^Elle est finie/));
    expect(getState().contractions).toEqual([{ d: t, f: t + 50_000 }]);
  });
  test('repères de l’OMS : 61 mois, ordre bas < médiane < haut', () => { for (const s of ['f', 'g'] as const) { expect(OMS_POIDS[s]).toHaveLength(61); for (const [a, b, c] of OMS_POIDS[s]) { expect(a).toBeLessThan(b); expect(b).toBeLessThan(c); } } expect(OMS_POIDS.f[12]).toEqual([7, 8.9, 11.5]); });
  test('Mon suivi : noter le contact proposé, puis une dose ; après une perte, ni bébé ni prévention', async () => {
    startPregnancy(ago(25 * 7), 'regles'); setState({ mode: 'grossesse', rappels: { 'rappel:Rendez-vous médicaux': false } }); const { container: c } = ouvrir('/grossesse/suivi');
    fireEvent.click(await quand(c, 'button', /^Noter ce rendez-vous/)); await bouton(/^Enregistrer/); await waitFor(() => expect(getState().rdv[0]).toMatchObject({ titre: 'Consultation, semaine 26' }));
    await waitFor(() => expect(c.textContent).toContain('vers la semaine 30')); await waitFor(() => expect(document.querySelector('[role=dialog]')).toBeNull());
    fireEvent.click(find(c, 'button', /^Dose paludisme/)); await bouton(/^Enregistrer/); await waitFor(() => expect(c.textContent).toContain('Paludisme : 1 dose notée'));
    endPregnancy(ago(0), 'perte'); setState({ mode: 'cycle', masquerBebe: true, perte: { date: ago(0), imprecise: false } });
    expect(c.textContent).not.toMatch(/Prochain contact|Prévention|Bouge-t-il/); expect(c.textContent).toContain('Votre santé'); expect(getState().grossesses[0].soins).toHaveLength(1);
  });
});
