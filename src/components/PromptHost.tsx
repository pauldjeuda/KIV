import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useClavier } from './clavier';
import { closePrompt, onPrompt, type PromptReq } from './prompt';

/** [NOUVEAU] Fenêtre de saisie d'un texte (rappel, note). */
export default function PromptHost() {
  const [r, setR] = useState<PromptReq | null>(null);
  const [v, setV] = useState('');
  useEffect(() => onPrompt((x) => { setR(x); setV(x?.initial ?? ''); }), []);
  const clavier = useClavier();
  if (!r) return null;
  const done = (val: string | null) => { r.resolve(val); closePrompt(); };
  const btn = { border: 0, borderRadius: 24, minHeight: 48, padding: '0 20px', fontFamily: "'Nunito',sans-serif", fontWeight: 800, fontSize: 15, flexShrink: 0 } as const;
  // dans <body> : sinon le « + » de la barre du bas (aussi dans <body>) passe par-dessus la fenêtre
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={r.title} style={{ position: 'fixed', inset: 0, zIndex: 100000, background: 'rgba(18,31,73,.45)', display: 'flex', alignItems: 'flex-end', boxSizing: 'border-box', paddingTop: 'env(safe-area-inset-top)', paddingBottom: clavier }} onClick={() => done(null)}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxHeight: '100%', overflowY: 'auto', overscrollBehavior: 'contain', boxSizing: 'border-box', background: '#FEFAEF', borderRadius: '28px 28px 0 0', padding: '24px 20px calc(20px + env(safe-area-inset-bottom))', display: 'flex', flexDirection: 'column', gap: 14, color: '#121F49' }}>
        <h2 style={{ margin: 0, fontFamily: "'Baloo 2',sans-serif", fontWeight: 800, fontSize: 22 }}>{r.title}</h2>
        {r.text && <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5, whiteSpace: 'pre-line' }}>{r.text}</p>}
        {r.date && <input type="date" aria-label={r.title} min={r.date.min} max={r.date.max} value={v} onChange={(e) => setV(e.target.value)} style={{ border: '2px solid #D6EBFC', borderRadius: 18, padding: 14, fontFamily: "'Nunito',sans-serif", fontSize: 16, background: '#fff', color: '#121F49' }} />}
        {r.choices && r.choices.map((c) => (
          <button key={c} type="button" onClick={() => done(c)} style={{ ...btn, background: '#fff', color: '#121F49', textAlign: 'left', padding: '0 18px' }}>{c}</button>
        ))}
        {r.secret && <input type="password" autoFocus value={v} onChange={(e) => setV(e.target.value)} placeholder={r.placeholder} maxLength={200} autoComplete="current-password" enterKeyHint="done" onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); done(v.trim()); } }}
          style={{ height: 52, border: '2px solid #D6EBFC', borderRadius: 26, padding: '0 18px', fontFamily: "'Nunito',sans-serif", fontSize: 16, background: '#fff', color: '#121F49' }} />}
        {!r.confirm && !r.date && !r.secret && <textarea autoFocus value={v} onChange={(e) => setV(e.target.value)} placeholder={r.placeholder} rows={4} maxLength={4000}
          style={{ flexShrink: 0, border: '2px solid #D6EBFC', borderRadius: 18, padding: 14, fontFamily: "'Nunito',sans-serif", fontSize: 16, background: '#fff', color: '#121F49', resize: 'none' }} />}
        <div style={{ display: 'flex', flexShrink: 0, gap: 10, justifyContent: 'flex-end' }}>
          {!r.info && <button type="button" onClick={() => done(null)} style={{ ...btn, background: '#fff', color: '#121F49' }}>Annuler</button>}
          {r.alt && <button type="button" onClick={() => done('\u0000alt')} style={{ ...btn, background: '#D6EBFC', color: '#121F49' }}>{r.alt}</button>}
          {!r.choices && <button type="button" disabled={!!r.date && !v} onClick={() => done(r.confirm ? '' : v.trim())} style={{ ...btn, background: '#EA6122', color: '#fff', fontSize: 19 }}>{r.ok ?? 'Enregistrer'}</button>}
        </div>
      </div>
    </div>,
    document.body,
  );
}
