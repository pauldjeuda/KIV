import { openDb } from './db';
import { checkPin, delaySeconds, hashPin, type PinRecord } from '../domain/pin';

type Fails = { count: number; until: number };
const getFails = async (key = 'pinFails'): Promise<Fails> => { const v = await (await openDb()).getSetting(key); return v ? JSON.parse(v) : { count: 0, until: 0 }; };
const setFails = async (f: Fails, key = 'pinFails') => (await openDb()).setSetting(key, JSON.stringify(f));

export async function hasPin() { return (await (await openDb()).getSetting('pin')) !== null; }
export async function setPin(pin: string) {
  const db = await openDb();
  await db.setSetting('pin', JSON.stringify(await hashPin(pin)));
  await setFails({ count: 0, until: 0 });
}
export async function removePin() { const db = await openDb(); for (const k of ['pin', 'pinFails', 'pinQ', 'pinQFails']) await db.removeSetting(k); }
/** Secondes à attendre encore avant un nouvel essai (0 = on peut essayer). */
export async function waitLeft(now = Date.now()) { const f = await getFails(); return Math.max(0, Math.ceil((f.until - now) / 1000)); }
export type Verdict = { ok: boolean; wait: number; triesBeforeWait: number };
export async function tryPin(pin: string, now = Date.now()): Promise<Verdict> {
  const w = await waitLeft(now);
  if (w > 0) return { ok: false, wait: w, triesBeforeWait: 0 };
  const raw = await (await openDb()).getSetting('pin');
  if (!raw) return { ok: true, wait: 0, triesBeforeWait: 0 };
  if (await checkPin(pin, JSON.parse(raw) as PinRecord)) { await setFails({ count: 0, until: 0 }); return { ok: true, wait: 0, triesBeforeWait: 0 }; }
  const count = (await getFails()).count + 1;
  const d = delaySeconds(count);
  await setFails({ count, until: d ? now + d * 1000 : 0 });
  return { ok: false, wait: d, triesBeforeWait: Math.max(0, 5 - count) };
}

// Question secrète : sert à retrouver l'accès si le code est oublié. La réponse n'est gardée que sous forme d'empreinte.
export const normAnswer = (s: string) => s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
export async function setQuestion(q: string, answer: string) {
  await (await openDb()).setSetting('pinQ', JSON.stringify({ q, rec: await hashPin(normAnswer(answer)) }));
  await setFails({ count: 0, until: 0 }, 'pinQFails');
}
export async function getQuestion(): Promise<string | null> { const v = await (await openDb()).getSetting('pinQ'); return v ? (JSON.parse(v) as { q: string }).q : null; }
export async function waitLeftAnswer(now = Date.now()) { return Math.max(0, Math.ceil(((await getFails('pinQFails')).until - now) / 1000)); }
export async function tryAnswer(answer: string, now = Date.now()): Promise<Verdict> {
  const w = await waitLeftAnswer(now);
  if (w > 0) return { ok: false, wait: w, triesBeforeWait: 0 };
  const raw = await (await openDb()).getSetting('pinQ');
  if (!raw) return { ok: false, wait: 0, triesBeforeWait: 0 };
  if (await checkPin(normAnswer(answer), (JSON.parse(raw) as { rec: PinRecord }).rec)) { await setFails({ count: 0, until: 0 }, 'pinQFails'); return { ok: true, wait: 0, triesBeforeWait: 0 }; }
  const count = (await getFails('pinQFails')).count + 1;
  const d = delaySeconds(count);
  await setFails({ count, until: d ? now + d * 1000 : 0 }, 'pinQFails');
  return { ok: false, wait: d, triesBeforeWait: Math.max(0, 5 - count) };
}
