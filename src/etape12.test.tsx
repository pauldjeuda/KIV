import { render, waitFor, cleanup, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import App from './App';
import { getState, setState } from './data/store';
import { iso, today, addDays } from './data/dates';

const find = (c: ParentNode, sel: string, re: RegExp) => [...c.querySelectorAll<HTMLElement>(sel)].find((e) => re.test(e.textContent ?? ''))!;
const vu = (c: ParentNode, sel: string, re: RegExp) => waitFor(() => { const e = find(c, sel, re); expect(e).toBeTruthy(); return e; });
const ouvrir = async (p: string) => { window.history.pushState({}, '', p); return render(<App />); };
const naiss = iso(addDays(today(), -50));
beforeEach(() => setState({ mode: 'naissance', naissance: naiss, vaccins: {}, mesures: [], visites: [], rappels: {}, onboarded: true }));
afterEach(() => cleanup());

const repondre = async (v: string, btn: RegExp) => {
  const f = await waitFor(() => { const e = document.querySelector<HTMLInputElement | HTMLTextAreaElement>('[role=dialog] input, [role=dialog] textarea'); expect(e).toBeTruthy(); return e!; });
  fireEvent.change(f, { target: { value: v } });
  fireEvent.click(find(document.body, '[role=dialog] button', btn));
};

describe('carnet de santé du bébé', () => {
  test('la carte « Carnet de santé » de l’accueil ouvre le carnet', async () => {
    const { container } = await ouvrir('/tabs/accueil');
    fireEvent.click(await vu(container, 'a', /^Carnet de santé/));
    await waitFor(() => expect(window.location.pathname).toBe('/naissance/carnet'));
  });
  test('les 5 groupes de vaccins sont là, le prochain est mis en avant', async () => {
    const { container } = await ouvrir('/naissance/carnet');
    await vu(container, 'strong', /^6 semaines$/);
    for (const t of ['À la naissance', '10 semaines', '14 semaines', '9 mois']) expect(container.textContent).toContain(t);
    expect(container.textContent).toContain('PROCHAIN RENDEZ-VOUS DE VACCIN');
    expect(container.textContent).not.toMatch(/SAMU|119/);
  });
  test('marquer un vaccin comme fait, puis le retirer', async () => {
    const { container } = await ouvrir('/naissance/carnet');
    fireEvent.click(await vu(container, 'button', /^BCG/));
    await repondre(naiss, /^Enregistrer$/);
    await waitFor(() => expect(getState().vaccins.bcg).toBe(naiss));
    await waitFor(() => expect(container.textContent).toContain('Fait le'));
    fireEvent.click(await vu(container, 'button', /BCG/));
    fireEvent.click(await vu(document.body, '[role=dialog] button', /^Retirer$/));
    await waitFor(() => expect(getState().vaccins.bcg).toBeUndefined());
  });
  test('ajouter puis supprimer une mesure ; une valeur incorrecte est refusée', async () => {
    const { container } = await ouvrir('/naissance/carnet');
    fireEvent.click(await vu(container, 'button', /^Ajouter une mesure$/));
    await repondre(naiss, /^Continuer$/); await repondre('4,2', /^Continuer$/); await repondre('55', /^Enregistrer$/);
    await waitFor(() => expect(getState().mesures).toHaveLength(1));
    expect(getState().mesures[0]).toMatchObject({ kg: 4.2, cm: 55, date: naiss });
    await waitFor(() => expect(container.textContent).toContain('4,2 kg · 55 cm'));
    fireEvent.click(await vu(container, 'button', /^Ajouter une mesure$/));
    await repondre(naiss, /^Continuer$/); await repondre('500', /^Continuer$/); await repondre('', /^Enregistrer$/);
    await new Promise((r) => setTimeout(r, 60));
    expect(getState().mesures).toHaveLength(1);
    fireEvent.click(await vu(container, 'button', /^Supprimer$/));
    fireEvent.click(await vu(document.body, '[role=dialog] button', /^Supprimer$/));
    await waitFor(() => expect(getState().mesures).toHaveLength(0));
  });
  test('ajouter une visite', async () => {
    const { container } = await ouvrir('/naissance/carnet');
    fireEvent.click(await vu(container, 'button', /^Ajouter une visite$/));
    await repondre(naiss, /^Continuer$/); await repondre('Pesée', /^Enregistrer$/);
    await waitFor(() => expect(getState().visites[0]).toMatchObject({ motif: 'Pesée' }));
  });
  test('sans date de naissance : on la demande', async () => {
    setState({ naissance: null });
    const { container } = await ouvrir('/naissance/carnet');
    await vu(container, 'button', /^Indiquer la date$/);
    expect(container.textContent).not.toContain('6 semaines');
  });
});
