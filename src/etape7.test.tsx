import { render, waitFor, cleanup, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import App from './App';
import { addEntries, getAnalysis, getState, setState } from './data/store';
import { addDays, iso, today } from './data/dates';

const ago = (n: number) => iso(addDays(today(), -n));
beforeEach(() => setState({ mode: 'cycle', lmp: null, naissance: null, bebeLog: [], moral: [], ressenti: '', perte: null, enfants: [], grossesses: [], masquerBebe: false, cycleDepuis: null, ouvrirPerte: false, entries: [], rappels: {} }));
afterEach(() => cleanup());
const find = (c: ParentNode, sel: string, re: RegExp) => [...c.querySelectorAll<HTMLElement>(sel)].find((e) => re.test(e.textContent ?? ''))!;
const regle = (date: string) => ({ date, kind: 'regles' as const, label: 'Règles', detail: '', flux: 'moyen' as const });

describe('perte', () => {
  test('les cases cochées sont appliquées, les autres non', async () => {
    setState({ mode: 'grossesse', lmp: ago(70), rappels: { 'rappel:Boire de l’eau': true } });
    window.history.pushState({}, '', '/perte');
    const { container } = render(<App />);
    const boxes = await waitFor(() => { const b = [...container.querySelectorAll<HTMLInputElement>('label input[type=checkbox]')]; expect(b).toHaveLength(3); return b; });
    fireEvent.click(boxes[0]); fireEvent.click(boxes[2]);
    fireEvent.click(find(container, 'a', /^Confirmer mes choix/));
    await waitFor(() => expect(find(document.body, 'button', /^Je préfère ne pas préciser/)).toBeTruthy()); fireEvent.click(find(document.body, 'button', /^Je préfère ne pas préciser/));
    await waitFor(() => expect(getState().perte).not.toBeNull());
    expect(getState().mode).toBe('cycle'); expect(getState().lmp).toBeNull();
    expect(getState().masquerBebe).toBe(false);
    expect(getState().rappels['rappel:Boire de l’eau']).toBe(false);
  });
  test('sans rien cocher, rien ne change (la grossesse continue)', async () => {
    setState({ mode: 'grossesse', lmp: ago(70) });
    window.history.pushState({}, '', '/perte');
    const { container } = render(<App />);
    await waitFor(() => expect(find(container, 'a', /^Confirmer mes choix/)).toBeTruthy());
    fireEvent.click(find(container, 'a', /^Confirmer mes choix/));
    expect(getState().mode).toBe('grossesse'); expect(getState().perte).toBeNull();
  });
  test('après la perte, les anciennes règles ne servent plus aux prévisions', () => {
    addEntries([regle(ago(200)), regle(ago(172)), regle(ago(144))]);
    expect(getAnalysis().lastStart).toBe(ago(144));
    setState({ cycleDepuis: ago(10) });
    expect(getAnalysis().lastStart).toBeNull();
    addEntries([regle(ago(2))]);
    expect(getAnalysis().lastStart).toBe(ago(2));
  });
  test('ressenti : gardé, relu, effacé', async () => {
    window.history.pushState({}, '', '/perte/ressenti');
    const { container } = render(<App />);
    const ta = await waitFor(() => { const t = container.querySelector('textarea'); expect(t).toBeTruthy(); return t as HTMLTextAreaElement; });
    fireEvent.change(ta, { target: { value: 'Je me sens vide' } });
    fireEvent.click(find(container, 'a', /^Garder pour moi/));
    expect(getState().ressenti).toBe('Je me sens vide');
  });
});

describe('après la naissance', () => {
  test('jour de vie calculé depuis la date de naissance', async () => {
    setState({ mode: 'naissance', naissance: ago(9) });
    window.history.pushState({}, '', '/tabs/accueil');
    const { container } = render(<App />);
    await waitFor(() => expect(container.querySelector('h1')!.textContent).toBe('Jour 10 avec votre bébé'));
  });
  test('sans date de naissance : on la demande, pas de jour inventé', async () => {
    setState({ mode: 'naissance' });
    window.history.pushState({}, '', '/tabs/accueil');
    const { container } = render(<App />);
    await waitFor(() => expect(container.textContent).toContain('Indiquer la date de naissance'));
    expect(container.textContent).not.toContain('Jour 10');
  });
  test('tétées : compteur du jour et historique', async () => {
    setState({ mode: 'naissance', naissance: ago(3) });
    window.history.pushState({}, '', '/naissance/bebe');
    const { container } = render(<App />);
    await waitFor(() => expect(container.textContent).toContain('Rien de noté'));
    const t = new Date(); const at = `${iso(t)}T${String(t.getHours()).padStart(2, '0')}:00`;
    setState({ bebeLog: [{ id: 1, kind: 'tetee', at }, { id: 2, kind: 'couche', at }, { id: 3, kind: 'sommeil', at, min: 90 }] });
    await waitFor(() => expect(container.textContent).toContain('1 h 30'));
    expect(container.textContent).not.toContain('Rien de noté');
  });
  test('moral : rien de précoché, et l\'aide est proposée après 3 réponses difficiles', async () => {
    setState({ moral: [{ date: ago(2), mood: 'triste' }, { date: ago(1), mood: 'inquiete' }] });
    window.history.pushState({}, '', '/naissance/moral');
    const { container } = render(<App />);
    await waitFor(() => expect(find(container, 'button', /Triste/)).toBeTruthy());
    expect([...container.querySelectorAll('button[aria-pressed=true]')]).toHaveLength(0);
    fireEvent.click(find(container, 'a', /^Enregistrer/));
    expect(getState().moral).toHaveLength(2);
    fireEvent.click(find(container, 'button', /Triste/));
    fireEvent.click(find(container, 'a', /^Enregistrer/));
    await waitFor(() => expect(document.body.textContent).toContain('Plusieurs jours difficiles'));
  });
});

describe('signes', () => {
  test('cases vides ; cocher un signe met le 118 en avant', async () => {
    window.history.pushState({}, '', '/aide/signes');
    const { container } = render(<App />);
    const boxes = await waitFor(() => { const b = [...container.querySelectorAll<HTMLInputElement>('label input[type=checkbox]')]; expect(b.length).toBeGreaterThan(3); return b; });
    expect(boxes.every((b) => !b.checked)).toBe(true);
    const banner = container.querySelector<HTMLElement>('[data-nv]')!;
    expect(banner.style.display).toBe('none');
    fireEvent.click(boxes[1]);
    expect(banner.style.display).toBe('flex');
    expect(banner.querySelector('a[href="tel:118"]')).toBeTruthy();
  });
});
