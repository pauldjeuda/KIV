// Langues camerounaises, widget, centres de santé sans réseau, comptes iPhone, protection contre les robots.
import { render, waitFor, cleanup, fireEvent } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import App from './App';
import centres from './content/donnees/centres.json';
import * as cm from './data/codeMail';
import { DEFAULTS, getState, setState } from './data/store';
import { cheminRaccourci } from './data/raccourcis';
import { robot, verifierHumain } from './data/robot';
import { memoryDb, useDb } from './data/db';
import { chercherCentres, distanceKm, texteDistance, type ListeCentres } from './domain/centres';
import { DICT } from './i18n/en';
import { LANGUES } from './i18n/lang';
import { preparer, traduire } from './i18n/traduire';
// @ts-expect-error script sans types
import { convertir, lireCsv, probleme } from '../scripts/langues.mjs';

const L = centres as unknown as ListeCentres;
const find = (c: ParentNode, sel: string, re: RegExp) => [...c.querySelectorAll<HTMLElement>(sel)].find((e) => re.test(e.textContent ?? ''))!;
const ouvrir = (p: string) => { window.history.pushState({}, '', p); return render(<App />); };
beforeEach(() => { useDb(memoryDb()); setState({ ...DEFAULTS, onboarded: true }); });
afterEach(() => { cleanup(); preparer(null); robot.cle = ''; vi.unstubAllGlobals(); vi.useRealTimers(); });

describe('langues camerounaises', () => {
  const pcm = LANGUES.find((l) => l.code === 'pcm')!;
  test('pidgin : affiché d’abord, l’anglais complète, et il est marqué comme non relu', () => {
    expect(pcm.relu).toBe(false); preparer(pcm);
    expect(traduire('Noter mes règles')).toBe('Write my period'); expect(traduire('Mon poids')).toBe(DICT['Mon poids'] ?? null);
    expect(traduire('5 décembre 2026')).toBe('5 December 2026');
    preparer(null); expect(traduire('Hôpital · vers Abong-Mbang · région Est')).toBe('Hospital · near Abong-Mbang · Est region');
    expect(traduire('Règles attendues entre le 4 janvier et le 8 janvier.\nUn peu de fatigue est fréquente. Écoutez votre corps.')).toMatch(/^Period expected[^\n]*\nSome tiredness is common\. Listen to your body\.$/);
  });
  test('chaque phrase du pidgin existe dans l’application, et aucun signe d’alerte n’est traduit sans relecture', () => {
    const signes = readFileSync('src/domain/alertes.ts', 'utf8');
    for (const [fr, tr] of Object.entries(pcm.textes)) { expect(probleme(fr, tr), fr).toBeNull(); if (fr.length > 15) expect(signes.includes(`'${fr}'`), fr).toBe(false); }
  });
  test('une langue de base française laisse le français et les dates en français', () => {
    preparer({ code: 'xx', nom: 'X', base: 'fr', relu: true, textes: { Accueil: 'Suudu', '{} centres trouvés': 'X {}' } });
    expect(traduire('Accueil')).toBe('Suudu'); expect(traduire('12 centres trouvés')).toBe('X 12'); expect(traduire('Calendrier')).toBeNull(); expect(traduire('5 décembre 2026')).toBeNull();
  });
  test('retour du traducteur : guillemets et retours à la ligne lus, numéro d’urgence changé refusé', () => {
    const csv = '\uFEFFPriorité;Français;Anglais;X\r\n"1";"Appelez le 118";"Call 118";"Noddu 119"\r\n"2";"A ""b""";"x";"c;\nd"\r\n"2";"{} jours";"{} days";"jours"\r\n"3";"Vide";"Empty";""\r\n';
    expect(lireCsv(csv)[2]).toEqual(['2', 'A "b"', 'x', 'c;\nd']);
    const r = convertir(csv); expect(r.textes).toEqual({ 'A "b"': 'c;\nd' }); expect(r.refus).toHaveLength(2);
  });
  test('le bouton propose toutes les langues', async () => {
    ouvrir('/tabs/moi'); await waitFor(() => expect(document.querySelector('[data-langue]')).toBeTruthy());
    fireEvent.click(document.querySelector('[data-langue]')!);
    await waitFor(() => { const t = document.querySelector('[role=dialog]')!.textContent!; for (const n of ['Français', 'English', 'Pidgin (essai)']) expect(t).toContain(n); });
  });
});

describe('widget et raccourcis', () => {
  test('seules les adresses prévues sont acceptées', () => {
    expect(cheminRaccourci('kiva://ouvrir/saisie')).toBe('/saisie');
    for (const u of ['kiva://ouvrir/tabs/moi/supprimer', 'kiva://ouvrir/supprimer', 'kiva://ouvrir/constructor', 'https://ouvrir/saisie', 'kiva://ouvrir/saisie?x=1', '', undefined]) expect(cheminRaccourci(u)).toBeNull();
  });
  test('les adresses du widget existent, et aucun mot de santé n’y est écrit', () => {
    const f = ['android/app/src/main/java/cm/kiva/app/KivaWidget.java', 'android/app/src/main/res/xml/shortcuts.xml', 'ios/App/KivaWidget/KivaWidget.swift', 'ios/App/App/SceneDelegate.swift'].map((x) => readFileSync(x, 'utf8')).join('\n');
    for (const m of f.matchAll(/kiva:\/\/ouvrir\/([a-z]+)/g)) expect(cheminRaccourci(m[0])).toBeTruthy();
    for (const n of ['android/app/src/main/res/layout/widget.xml', 'android/app/src/main/res/values/strings.xml', 'android/app/src/main/res/xml/shortcuts.xml']) expect(readFileSync(n, 'utf8')).not.toMatch(/r[èe]gles|cycle|grossesse|sant[ée]/i);
  });
});

describe('centres de santé sans réseau', () => {
  test('la liste est réelle et propre : au Cameroun, nommée, téléphones camerounais', () => {
    expect(L.centres.length).toBeGreaterThan(300); expect(L.regions).toHaveLength(10); expect(L.source).toMatch(/OpenStreetMap/);
    for (const [nom, type, lat, lon, tel, , r] of L.centres) {
      expect(nom.length).toBeGreaterThan(2); expect('hmcd').toContain(type); expect(lat > 1.6 && lat < 13.1 && lon > 8.4 && lon < 16.2, nom).toBe(true);
      if (tel) expect(tel).toMatch(/^\+237[26]\d{8}$/); expect(r).toBeLessThan(10);
    }
  });
  test('recherche sans accents, par région et par distance', () => {
    const l: ListeCentres = { maj: '', source: '', regions: ['Ouest', 'Centre'], centres: [['Hôpital de Mbouda', 'h', 5.62, 10.25, '', 'Mbouda', 0], ['CMA d’Efoulan', 'c', 3.83, 11.5, '', 'Yaoundé', 1], ['Clinique', 'c', 3.9, 11.52, '', 'Yaoundé', 1]] };
    expect(chercherCentres(l, 'yaounde EFOULAN', '', null).map((c) => c.nom)).toEqual(['CMA d’Efoulan']);
    expect(chercherCentres(l, '', 'Ouest', null)).toHaveLength(1);
    expect(chercherCentres(l, '', '', { lat: 3.9, lon: 11.52 }).map((c) => c.nom)[0]).toBe('Clinique');
    expect(distanceKm(3.848, 11.502, 4.051, 9.768)).toBeGreaterThan(190); expect(distanceKm(3.848, 11.502, 4.051, 9.768)).toBeLessThan(200);
    expect([texteDistance(0.03), texteDistance(2.34), texteDistance(12.6)]).toEqual(['100 m', '2,3 km', '13 km']);
  });
  test('l’écran s’ouvre depuis « Aide », sans aucun appel réseau, et garde le centre choisi', async () => {
    const reseau = vi.fn(async () => { throw new Error('hors ligne'); }); vi.stubGlobal('fetch', reseau);
    const { container: c } = ouvrir('/aide');
    await waitFor(() => expect(find(c, 'button,a', /^Chercher un centre de santé/)).toBeTruthy()); fireEvent.click(find(c, 'button,a', /^Chercher un centre de santé/));
    await waitFor(() => expect(window.location.pathname).toBe('/aide/centres'));
    await waitFor(() => expect(c.querySelectorAll('[data-centre]').length).toBe(30), { timeout: 5000 });
    fireEvent.change(c.querySelector('input[type=search]')!, { target: { value: 'zzzz introuvable' } });
    await waitFor(() => expect(c.textContent).toContain('Aucun centre trouvé'));
    fireEvent.change(c.querySelector('input[type=search]')!, { target: { value: 'yaounde' } });
    await waitFor(() => expect(c.querySelectorAll('[data-centre]').length).toBeGreaterThan(0));
    fireEvent.click(find(c, 'button', /^C’est ma maternité/)); expect(getState().lieu?.nom).toBeTruthy(); expect(reseau).not.toHaveBeenCalled();
  });
});

describe('comptes sur iPhone', () => {
  test('sans le module de Facebook, et le fichier de Firebase est copié s’il existe', () => {
    expect(readFileSync('capacitor.config.ts', 'utf8')).toContain("'@capacitor-firebase/authentication': ['Google']");
    const p = readFileSync('ios/App/App.xcodeproj/project.pbxproj', 'utf8'); expect(p).toContain('REVERSED_CLIENT_ID'); expect(p).toContain('cm.kiva.app.widget');
    const f = readFileSync('ios/App/App/GoogleService-Info.plist', 'utf8'), id = JSON.parse(readFileSync('android/app/google-services.json', 'utf8')).project_info.project_id;
    expect(f).toContain('<string>cm.kiva.app</string>'); expect(f).toContain(`<string>${id}</string>`); // même projet que sur Android
  });
});

describe('clavier de l’iPhone', () => {
  test('Entrée passe au champ suivant, puis lance la connexion', async () => {
    const { container: c } = ouvrir('/connexion'); await waitFor(() => expect(c.querySelectorAll('input').length).toBe(2));
    const [e, m] = [...c.querySelectorAll('input')]; await waitFor(() => expect(m.enterKeyHint).toBe('go'));
    e.focus(); fireEvent.keyDown(e, { key: 'Enter' }); expect(document.activeElement).toBe(m);
    fireEvent.keyDown(m, { key: 'Enter' }); await waitFor(() => expect(document.body.textContent).toContain('Entrez une adresse e-mail valide'));
  });
});

describe('protection contre les robots', () => {
  test('éteinte sans clé ; avec une clé, seul un message de notre page compte', async () => {
    expect(await verifierHumain()).toBe('');
    robot.cle = '0x4AAAAAAAtest'; const p = verifierHumain(); let fini: unknown = 'attente'; void p.then((v) => { fini = v; });
    const f = document.querySelector('iframe')!; expect(f.src).toContain('k=0x4AAAAAAAtest');
    const dire = (origin: string, source: Window | null, data: unknown) => window.dispatchEvent(new MessageEvent('message', { origin, source, data }));
    dire('https://mechant.test', f.contentWindow, { kiva: 'jeton', jeton: 'x' }); dire('https://pauldjeuda.github.io', window, { kiva: 'jeton', jeton: 'x' });
    await Promise.resolve(); expect(fini).toBe('attente');
    dire('https://pauldjeuda.github.io', f.contentWindow, { kiva: 'jeton', jeton: 'BON' }); expect(await p).toBe('BON'); expect(document.querySelector('iframe')).toBeNull();
  });
  test('le jeton part avec la demande ; annuler n’envoie rien', async () => {
    const appels: any[] = []; vi.stubGlobal('fetch', async (_: string, o: any) => { appels.push(JSON.parse(o.body)); return { json: async () => ({ ok: true }) }; });
    cm.config.url = 'https://exemple.test/s'; cm.config.requeteNative = () => false; robot.cle = '0x4AAAAAAAtest';
    const a = cm.demanderCode('a@b.cm'); fireEvent.click(find(document.body, '[role=dialog] button', /Annuler/)); expect((await a).ok).toBe(false); expect(appels).toHaveLength(0);
    const b = cm.demanderCode('a@b.cm'); window.dispatchEvent(new MessageEvent('message', { origin: 'https://pauldjeuda.github.io', source: document.querySelector('iframe')!.contentWindow, data: { kiva: 'jeton', jeton: 'BON' } }));
    expect((await b).ok).toBe(true); expect(appels[0]).toEqual({ action: 'envoyer', email: 'a@b.cm', jeton: 'BON' });
  });
  test('le script Google refuse sans bon jeton quand la clé secrète est là', () => {
    const essai = (secret: string | null, jeton: unknown, rep: object, avec = true) => {
      let envois = 0; const cache = new Map<string, string>();
      const g: Record<string, unknown> = {
        PropertiesService: { getScriptProperties: () => ({ getProperty: (k: string) => (k === 'TURNSTILE_SECRET' ? secret : cache.get('p:' + k) ?? null), setProperty: (k: string, v: string) => { cache.set('p:' + k, v); } }) },
        UrlFetchApp: { fetch: () => ({ getContentText: () => JSON.stringify(rep) }) }, MailApp: { sendEmail: () => { envois++; }, getRemainingDailyQuota: () => 90 },
        LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
        CacheService: { getScriptCache: () => ({ get: (k: string) => cache.get(k) ?? null, put: (k: string, v: string) => cache.set(k, v), remove: (k: string) => cache.delete(k) }) },
        Utilities: { formatDate: () => '20261225', getUuid: () => 'u', computeDigest: (_: unknown, s: string) => [...s.padEnd(32, '-')].slice(0, 32).map((x) => x.charCodeAt(0) % 128), DigestAlgorithm: {}, Charset: {}, base64Decode: (x: string) => x, newBlob: (x: string) => x },
        ContentService: { createTextOutput: (t: string) => ({ setMimeType: () => t }), MimeType: {} }, corps: { postData: { contents: JSON.stringify({ action: 'envoyer', email: 'a@b.cm', jeton }) } },
      };
      const r = JSON.parse(runInNewContext(`${readFileSync('docs/apps-script/Code.gs', 'utf8')}\n${avec ? readFileSync('docs/apps-script/AntiRobot.gs', 'utf8') : ''}\ndoPost(corps)`, g) as string); return [r.ok, r.erreur, envois];
    };
    const bon = { success: true, action: 'code', hostname: 'pauldjeuda.github.io' };
    expect(essai(null, undefined, {})).toEqual([true, undefined, 1]);
    expect(essai(null, undefined, {}, false)).toEqual([true, undefined, 1]); expect(essai('s', 'j', bon, false)).toEqual([false, 'robot', 0]); // sans AntiRobot.gs
    expect(essai('s', undefined, bon)).toEqual([false, 'robot', 0]); expect(essai('s', 'j', { success: false })).toEqual([false, 'robot', 0]);
    expect(essai('s', 'j', { ...bon, hostname: 'autre.test' })).toEqual([false, 'robot', 0]); expect(essai('s', 'j', bon)).toEqual([true, undefined, 1]);
  });
});
test('l’e-mail du code : logo joint, code d’un seul bloc, même texte dans les deux versions', () => {
  const g: Record<string, unknown> = {}; runInNewContext(`${readFileSync('docs/apps-script/Code.gs', 'utf8')}\nr = { h: html_('190480'), t: texte_('190480'), l: LOGO }`, g);
  const { h, t, l } = g.r as { h: string; t: string; l: string };
  expect(h).toContain('cid:logo'); expect(h).toContain('>190480<'); expect(t).toContain('190480'); expect(h).not.toMatch(/https?:/); expect(l).toMatch(/^iVBOR/);
  for (const x of ['valable 10 minutes', 'Ne le partagez avec personne', 'ignorez simplement ce message', 'Saisissez ce code']) { expect(h).toContain(x); expect(t).toContain(x); }
  expect(readFileSync('docs/apps-script/Code.gs', 'utf8')).not.toContain('UrlFetchApp'); // pas d'autorisation Google en plus
});
