import { openDb } from './db';
import { checkPin, delaySeconds, hashPin, type PinRecord } from '../domain/pin';

type Fails = { count: number; until: number };
const getFails = async (): Promise<Fails> => { const v = await (await openDb()).getSetting('pinFails'); return v ? JSON.parse(v) : { count: 0, until: 0 }; };
const setFails = async (f: Fails) => (await openDb()).setSetting('pinFails', JSON.stringify(f));

export async function hasPin() { return (await (await openDb()).getSetting('pin')) !== null; }
export async function setPin(pin: string) {
  const db = await openDb();
  await db.setSetting('pin', JSON.stringify(await hashPin(pin)));
  await setFails({ count: 0, until: 0 });
}
export async function removePin() { const db = await openDb(); await db.removeSetting('pin'); await db.removeSetting('pinFails'); }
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
