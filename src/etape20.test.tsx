// Notifications : écran « Mes rappels », programmation sur le téléphone, annonces générales par Firebase.
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
const n = vi.hoisted(() => ({ natif: false, prog: [] as any[], canal: [] as any[], fcm: [] as string[], jeton: true, permis: 'granted' }));
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: {
  getPending: async () => ({ notifications: n.prog.map(({ id }) => ({ id })) }), cancel: async () => { n.prog = []; }, checkPermissions: async () => ({ display: 'granted' }), requestPermissions: async () => ({ display: 'granted' }),
  createChannel: async (c: any) => { n.canal.push(c); }, schedule: async (o: any) => { n.prog.push(...o.notifications); } } }));
vi.mock('@capacitor-firebase/messaging', () => ({ FirebaseMessaging: {
  requestPermissions: async () => ({ receive: n.permis }), createChannel: async () => {}, getToken: async () => { if (!n.jeton) throw new Error('réseau'); n.fcm.push('jeton'); return { token: 'SECRET' }; },
  subscribeToTopic: async ({ topic }: any) => { n.fcm.push('+' + topic); }, unsubscribeFromTopic: async ({ topic }: any) => { n.fcm.push('-' + topic); }, deleteToken: async () => { if (!n.jeton) throw new Error('réseau'); n.fcm.push('efface'); } } }));
vi.mock('./data/application', () => ({ arreterPush: async () => { n.fcm.push('arret'); }, masquerEcran: () => {}, edition: async () => 'direct' }));
import { Capacitor } from '@capacitor/core';
import App from './App';
import { iso, today } from './data/dates';
import { memoryDb, useDb } from './data/db';
import { syncNotifications } from './data/notifs';
import { activerNouvelles, arreterNouvelles, reprendreNouvelles, SUJETS } from './data/nouvelles';
import { DEFAULTS, getState, setState } from './data/store';
import { buildBackup } from './domain/backup';
import { plus } from './domain/periods';
import { KEYS } from './domain/reminders';

const find = (c: ParentNode, sel: string, re: RegExp) => [...c.querySelectorAll<HTMLElement>(sel)].find((e) => re.test(e.textContent ?? ''))!;
beforeEach(() => { useDb(memoryDb()); setState({ ...DEFAULTS, onboarded: true }); Object.assign(n, { prog: [], canal: [], fcm: [], jeton: true, permis: 'granted' }); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
const natif = () => { vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true); };

describe('programmation', () => {
  test('heure approchée, canal privé, et deux reprises en même temps ne doublent rien', async () => {
    natif(); setState({ rappels: { [KEYS.rdv]: true, [KEYS.eau]: true }, rdv: [{ id: 1, titre: 'Échographie', date: plus(iso(today()), 9), fait: false }] });
    await Promise.all([syncNotifications(), syncNotifications()]);
    expect(n.prog).toHaveLength(5); expect(n.prog.every((x) => x.isExactNotification === false && x.channelId === 'rappels')).toBe(true); expect(n.canal[0]).toMatchObject({ id: 'rappels', visibility: 0 });
    expect(JSON.stringify(n.prog)).not.toContain('Échographie'); expect(n.prog.every((x) => x.smallIcon === 'ic_kiva')).toBe(true);
  });
  test('icône discrète : la notification ne dit plus « Kiva »', async () => {
    natif(); setState({ iconeDiscrete: true, rappels: { [KEYS.rdv]: true }, rdv: [{ id: 1, titre: 'x', date: plus(iso(today()), 9), fait: false }] });
    await syncNotifications(); expect(n.prog.length).toBeGreaterThan(0); expect(JSON.stringify(n.prog)).not.toMatch(/kiva/i); expect(n.prog[0].smallIcon).toBe('ic_rappel');
  });
});

describe('écran « Mes rappels »', () => {
  test('les rappels de la situation apparaissent, éteints ; l’heure se choisit', async () => {
    setState({ mode: 'grossesse', lmp: plus(iso(today()), -100) }); window.history.pushState({}, '', '/tabs/moi/rappels'); const { container: c } = render(<App />);
    const l = await waitFor(() => { const x = find(c, 'label', /^Mes compléments/); expect(x).toBeTruthy(); return x; }); expect(find(c, 'label', /^Ma grossesse/)).toBeTruthy(); expect(find(c, 'label', /^Mes jours fertiles/)).toBeFalsy();
    await waitFor(() => expect(l.querySelector('input')!.checked).toBe(false)); fireEvent.click(l.querySelector('input')!); expect(getState().rappels[KEYS.complements]).toBe(true);
    const h = await waitFor(() => { const x = c.querySelector<HTMLInputElement>('input[type=time]'); expect(x).toBeTruthy(); return x!; }); fireEvent.change(h, { target: { value: '07:30' } }); expect(getState().heures[KEYS.complements]).toBe('07:30');
    fireEvent.click(find(c, 'button', /^Essayer un rappel/)); await waitFor(() => expect(document.body.textContent).toContain('Un rappel d’essai arrive'));
  });
});

describe('annonces par Firebase', () => {
  test('rien avant l’accord ; un seul sujet neutre ; le jeton n’est gardé nulle part', async () => {
    natif(); await reprendreNouvelles(); expect(n.fcm).toEqual([]);
    expect(await activerNouvelles()).toBe('ok'); expect(n.fcm).toEqual(['jeton', '+infos_fr']); expect(getState().nouvelles).toBe(true);
    expect(JSON.stringify(getState())).not.toContain('SECRET'); expect(buildBackup([], getState() as never, '')).not.toContain('nouvelles');
    for (const s of SUJETS) expect(s).toMatch(/^infos_(fr|en)$/);
  });
  test('refus ou panne : rien n’est activé', async () => { natif(); n.permis = 'denied'; expect(await activerNouvelles()).toBe('refus'); n.permis = 'granted'; n.jeton = false; expect(await activerNouvelles()).toBe('reseau'); expect(getState().nouvelles).toBe(false); });
  test('arrêt : identifiant effacé ; sans réseau, l’effacement est repris au démarrage suivant', async () => {
    natif(); await activerNouvelles(); n.jeton = false; await arreterNouvelles(); expect(getState()).toMatchObject({ nouvelles: false, nouvellesAEffacer: true });
    n.jeton = true; n.fcm = []; await reprendreNouvelles(); expect(n.fcm).toEqual(['arret', 'efface']); expect(getState().nouvellesAEffacer).toBe(false);
  });
  test('réglages natifs : aucun identifiant ni statistique d’office, pas d’alarme exacte, pas de module push sur iPhone', () => {
    const m = readFileSync('android/app/src/main/AndroidManifest.xml', 'utf8'); expect(m).toMatch(/auto_init_enabled" android:value="false"/); expect(m).toMatch(/analytics_collection_enabled" android:value="false"/); expect(m).toMatch(/SCHEDULE_EXACT_ALARM" tools:node="remove"/);
    expect(readFileSync('capacitor.config.ts', 'utf8')).toContain('m !== PUSH');
  });
});
