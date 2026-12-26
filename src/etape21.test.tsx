// Grand contrôle avant publication : effacement réel, bon compte supprimé, écran verrouillé, alertes, sauvegardes abîmées.
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
const f = vi.hoisted(() => ({ ordre: [] as string[], refuse: [] as string[], fermee: false, uid: 'u1', permis: 'granted' }));
vi.mock('@capacitor-community/sqlite', () => {
  const agir = (n: string) => { f.ordre.push(n); if (f.refuse.includes(n)) throw new Error(n); };
  const db = { open: async () => {}, query: async () => ({ values: [{ user_version: 99 }] }), execute: async () => {}, run: async () => {}, executeSet: async (l: { statement: string }[]) => { if (l.some((x) => /^DELETE/.test(x.statement))) agir('vider'); } };
  return {
    CapacitorSQLite: { deleteDatabase: async () => { if (f.fermee) throw new Error('No available connection'); agir('fichier'); } },
    SQLiteConnection: class { isSecretStored = async () => ({ result: true }); checkConnectionsConsistency = async () => ({ result: false }); isConnection = async () => ({ result: false }); createConnection = async () => { f.fermee = false; return db; }; closeConnection = async () => { f.fermee = true; agir('fermer'); }; },
  };
});
vi.mock('@capacitor-firebase/authentication', () => ({ FirebaseAuthentication: {
  signInWithGoogle: async () => ({ user: { uid: f.uid, email: 'x@y.cm' } }), signInWithEmailAndPassword: async () => ({ user: { uid: f.uid, email: 'x@y.cm' } }), getCurrentUser: async () => ({ user: { uid: f.uid } }),
  signOut: async () => { f.ordre.push('sortie'); }, deleteUser: async () => { f.ordre.push('compte supprimé'); } } }));
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: { getPending: async () => ({ notifications: [] }), cancel: async () => {}, checkPermissions: async () => ({ display: f.permis }), requestPermissions: async () => ({ display: f.permis }), createChannel: async () => {}, schedule: async () => {} } }));
import { Capacitor } from '@capacitor/core';
import App from './App';
import { askText } from './components/prompt';
import { supprimerCompteEnLigne } from './data/auth';
import { iso, today } from './data/dates';
import { memoryDb, useDb } from './data/db';
import { sqliteDb } from './data/db/sqlite';
import { ecranNeutre } from './data/erreurs';
import { DEFAULTS, addEntries, endPregnancy, getState, setState } from './data/store';
import { alertesSymptomes, joursDifficiles } from './domain/alertes';
import { BACKUP_KEYS, buildBackup, readBackup } from './domain/backup';
import { cyclesUtiles } from './domain/cycle';
import { plus } from './domain/periods';
import { KEYS } from './domain/reminders';

const t0 = iso(today()), ago = (n: number) => plus(t0, -n);
const find = (c: ParentNode, sel: string, re: RegExp) => [...c.querySelectorAll<HTMLElement>(sel)].find((e) => re.test(e.textContent ?? ''))!;
const ouvrir = async (p: string) => { window.history.replaceState({}, '', p); const r = render(<App />); await waitFor(() => expect(r.container.querySelector('.kiva-body')).toBeTruthy()); await new Promise((x) => setTimeout(x, 30)); return r; };
beforeEach(() => { useDb(memoryDb()); setState({ ...DEFAULTS, onboarded: true }); Object.assign(f, { ordre: [], refuse: [], fermee: false, uid: 'u1', permis: 'granted' }); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('effacer vraiment', () => {
  test('les tables sont vidées, puis le fichier est supprimé, avant de fermer la connexion', async () => { await (await sqliteDb()).wipe(); expect(f.ordre).toEqual(['vider', 'fichier', 'fermer']); });
  test('un des deux moyens suffit ; si les deux échouent, l’erreur remonte', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    f.refuse = ['vider']; await (await sqliteDb()).wipe(); f.refuse = ['fichier']; await (await sqliteDb()).wipe();
    f.refuse = ['vider', 'fichier']; await expect((await sqliteDb()).wipe()).rejects.toThrow();
  });
  test('un autre compte Google choisi par erreur n’est jamais supprimé', async () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true); vi.spyOn(Capacitor, 'isPluginAvailable').mockReturnValue(true); vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('android'); f.uid = 'autre'; const avant = vi.fn(async () => true);
    const r = await supprimerCompteEnLigne(true, 'x@y.cm', '', 'u1', avant); expect(r.ok).toBe(false); expect(avant).not.toHaveBeenCalled(); expect(f.ordre).toEqual(['sortie']);
    f.uid = 'u1'; f.ordre = []; expect((await supprimerCompteEnLigne(true, 'x@y.cm', '', 'u1', avant)).ok).toBe(true); expect(f.ordre).toEqual(['compte supprimé']);
  });
});

describe('verrou et fenêtres', () => {
  test('une fenêtre ouverte se ferme quand l’application se verrouille, et avec le bouton Retour', async () => {
    const { container } = await ouvrir('/tabs/moi');
    for (const nom of ['kiva:lock', 'kiva:hardwareback']) {
      const rep = askText({ title: 'Ma note secrète' }); await waitFor(() => expect(document.body.textContent).toContain('Ma note secrète'));
      (document.activeElement as HTMLElement)?.blur(); fireEvent(window, new CustomEvent(nom)); expect(await rep).toBeNull(); await waitFor(() => expect(document.body.textContent).not.toContain('Ma note secrète'));
    }
    expect(container).toBeTruthy();
  });
  test('les points du code suivent les chiffres tapés', async () => {
    const { container } = await ouvrir('/tabs/moi/confidentialite'); fireEvent.click(find(container, 'label', /^Code de verrouillage/).querySelector('input')!);
    const rang = await waitFor(() => { const x = container.querySelector<HTMLElement>('[data-rang]'); expect(x).toBeTruthy(); return x!; });
    const pleins = () => [...rang.children].filter((d) => /18, 31, 73|121F49/i.test((d as HTMLElement).style.background)).length;
    expect(pleins()).toBe(0); fireEvent.click(find(rang.closest('.kiva-body')!, 'button', /^1/)); expect(pleins()).toBe(1); expect(rang.getAttribute('aria-label')).toMatch(/^1 /);
  });
  test('un signalement ne dit pas quel écran de santé était ouvert', () => { expect(ecranNeutre('/perte/choix')).toBe('écran de suivi'); expect(ecranNeutre('/grossesse/bebe')).toBe('écran de suivi'); expect(ecranNeutre('/tabs/moi')).toBe('/tabs/moi'); });
});

describe('réglages', () => {
  test('un rappel allumé sans autorisation s’éteint et le dit', async () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true); f.permis = 'denied';
    const { container } = await ouvrir('/tabs/moi/rappels'); const i = find(container, 'label', /^Mes prochaines règles/).querySelector('input')!;
    fireEvent.click(i); await waitFor(() => expect(i.checked).toBe(false)); expect(getState().rappels[KEYS.regles]).toBe(false); expect(document.body.textContent).toContain('Autorisez les notifications');
  });
  test('« Mon objectif » montre l’objectif en cours, et « Continuer » ne le change pas', async () => {
    setState({ mode: 'conception' }); const { container } = await ouvrir('/objectif');
    expect(container.querySelector('button[aria-pressed=true]')!.textContent).toMatch(/bébé/); fireEvent.click(find(container, 'a', /^Continuer/)); await new Promise((r) => setTimeout(r, 50)); expect(getState().mode).toBe('conception');
  });
});

describe('santé', () => {
  test('un signe urgent n’est jamais caché par une question', () => {
    expect(alertesSymptomes(['Maux de tête', 'Contractions'], 2, true, true, 30)).toEqual(['trop-tot']);
    expect(alertesSymptomes(['Maux de tête', 'Crampes'], 9, true, true, 30)).toEqual(['tete']);
    expect(alertesSymptomes(['Vomissements'], 9, true, true, 30)).toEqual(['douleur', 'question-vomi']);
    expect(alertesSymptomes(['Vertiges'], null, true, true, 20)).toEqual(['vertiges']); expect(alertesSymptomes(['Vertiges'], null, false)).toEqual([]);
  });
  test('deux humeurs le même jour : la plus difficile compte', () => { expect(joursDifficiles([], Array.from({ length: 14 }, (_, i) => [{ date: ago(i), mood: 'triste' as const }, { date: ago(i), mood: 'sereine' as const }]).flat(), t0)).toBe(true); });
  test('mois oubliés : 3 ou 4 fois l’habitude ne comptent pas', () => { expect(cyclesUtiles([28, 29, 84, 28, 112, 28]).cycles).toEqual([28, 29, 28, 28]); });
  test('fin d’une grossesse sans date connue : plus de rendez-vous de grossesse', () => {
    setState({ mode: 'grossesse', lmp: null, rdv: [{ id: 1, titre: 'Échographie', date: plus(t0, 5), fait: false }], questions: ['x'] }); endPregnancy(ago(1), 'perte'); expect(getState().rdv).toEqual([]); expect(getState().questions).toEqual([]);
  });
});

describe('sauvegarde', () => {
  test('tous les réglages d’origine passent le contrôle ; un réglage ou une date abîmés sont ignorés', () => {
    const bon = Object.fromEntries(BACKUP_KEYS.map((k) => [k, DEFAULTS[k]])); const lu = (r: Record<string, unknown>, e: unknown[] = []) => readBackup(buildBackup(e as never, r, t0));
    expect(Object.keys((lu(bon) as { reglages: object }).reglages).sort()).toEqual(Object.keys(bon).filter((k) => bon[k] !== undefined).sort());
    const r = lu({ ...bon, rdv: 'x', lmp: '2026-02-31', mode: 'autre' }, [{ id: 1, date: '2026-13-40', kind: 'note', label: 'a', detail: '' }, { id: 2, date: t0, kind: 'note', label: 'b' }]) as { reglages: Record<string, unknown>; entries: { id: number; detail: string }[] };
    expect('rdv' in r.reglages || 'lmp' in r.reglages || 'mode' in r.reglages).toBe(false); expect(r.entries).toEqual([expect.objectContaining({ id: 2, detail: '' })]);
  });
});
test('« Hier » reste valable pour une deuxième saisie', async () => {
  const { container } = await ouvrir('/saisie'); fireEvent.click(find(container, 'button', /^Hier/)); addEntries([]);
  const { resetChosenDate } = await import('./behaviors/saisie'); resetChosenDate();
  fireEvent.click(find(container, 'a', /^Mes règles ont commencé/)); await waitFor(() => expect(getState().entries[0]?.date).toBe(ago(1)));
});
test('un message affiché n’avale pas l’appui sur le bouton qu’il recouvre', async () => {
  const css = (await import('node:fs')).readFileSync('src/theme/kiva.css', 'utf8'); expect(css).toMatch(/\.kiva-toast \{ (?!pointer-events)/); expect(css).toMatch(/\.kiva-toast button \{ pointer-events: auto/);
});
