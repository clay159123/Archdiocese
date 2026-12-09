import { useEffect, useRef, useState, type Dispatch } from 'react';
import type { GameAction, GameState } from '../types';
import { DUTIES_BUILT, DUTY_NAMES, dutyMode, nextVisit, type DutyKind, type DutyMode } from '../engine/scenes';
import { docsOf, letterOccasion, sealOf, type Seal } from '../engine/letters';
import { doneThisWeek } from '../engine/confession';
import { TEACHING_AUDIENCES } from '../engine/rites';
import { shortDate } from '../engine/time';
import SealSvg from './SealSvg';

// The Archbishop's own duties (Stage 12): the scenes on offer, how each kind is handled, and the scene being played.

const MODES: { id: DutyMode; label: string; tip: string }[] = [
  { id: 'play', label: 'I’ll do it myself', tip: 'Offered here each week; play it when you wish.' },
  { id: 'important', label: 'Only the important ones', tip: 'Great occasions come to you; the rest take their course from your skills.' },
  { id: 'auto', label: 'Let it happen', tip: 'Everything takes its course from your skills.' },
];

export default function DutiesPanel({ state, dispatch }: { state: GameState; dispatch: Dispatch<GameAction> }) {
  const [parish, setParish] = useState('');
  const [open, setOpen] = useState(false);
  const go = (a: Omit<Extract<GameAction, { type: 'SCENE' }>, 'type'>) => dispatch({ type: 'SCENE', ...a });
  const target = parish || nextVisit(state);
  const all = (Object.keys(DUTY_NAMES) as DutyKind[]).filter((k) => k !== 'rome' || !!state.archbishop?.cardinal);
  const away = !!state.rome?.away && state.weekStart < state.rome.away.until;
  return (
    <div className="duties">
      <h2>Your own duties</h2>
      {away && (
        <div className="duty-offer">
          <strong>In Rome until {shortDate(state.rome!.away!.until)}:</strong> {state.rome!.away!.why}.{' '}
          {state.rome?.task && <button className="primary" onClick={() => go({ op: 'start', kind: 'rome' })}>Take your place</button>}
          <span className="muted small"> (left unplayed, it takes its course from your gifts)</span>
        </div>
      )}
      {!away && dutyMode(state, 'mass') === 'play' && (
        <div className="duty-offer">
          This Sunday you could celebrate Mass at{' '}
          <select value={target} onChange={(e) => setParish(e.target.value)}>
            {state.parishes.filter((p) => !p.church).map((p) => (
              <option key={p.id} value={p.id}>{p.name}{state.duties?.lastVisit?.[p.id] ? '' : ' (not yet visited)'}</option>
            ))}
          </select>{' '}
          <button className="primary" onClick={() => go({ op: 'start', kind: 'mass', target })}>Celebrate it yourself</button>
        </div>
      )}
      {docsOf(state).pending.length > 0 && (
        <div className="duty-offer">
          <strong>On your desk ({docsOf(state).pending.length}):</strong>
          {docsOf(state).pending.map((d) => (
            <div key={d.id} className="small duty-doc">
              {d.title}{' '}
              <button onClick={() => go({ op: 'start', kind: 'letters', target: d.id })}>Draw it up</button>{' '}
              <button onClick={() => dispatch({ type: 'DOCUMENT', op: 'chancellor', id: d.id })} title="He prepares it for your signature; left a month, he does so anyway.">Let the Chancellor prepare it</button>
            </div>
          ))}
        </div>
      )}
      {(dutyMode(state, 'confession') === 'play' && !doneThisWeek(state, 'confession')) || (dutyMode(state, 'questions') === 'play' && !doneThisWeek(state, 'questions')) ? (
        <div className="duty-offer small">
          {dutyMode(state, 'confession') === 'play' && !doneThisWeek(state, 'confession') && (
            <button onClick={() => go({ op: 'start', kind: 'confession' })}>Hear confessions on Saturday</button>
          )}{' '}
          {dutyMode(state, 'questions') === 'play' && !doneThisWeek(state, 'questions') && (
            <button onClick={() => go({ op: 'start', kind: 'questions' })}>Answer questions about the faith</button>
          )}
        </div>
      ) : null}
      {state.duties?.pendingRite && dutyMode(state, 'rites') !== 'auto' && (
        <div className="duty-offer">
          <strong>{state.duties.pendingRite.kind === 'ordination' ? 'The ordination of your new priests' : state.duties.pendingRite.kind === 'abbatial' ? `The blessing of the first ${state.duties.pendingRite.abbess ? 'abbess' : 'abbot'} of the ${state.duties.pendingRite.names}` : state.duties.pendingRite.kind === 'consistory' ? 'The consistory: receiving the scarlet' : state.duties.pendingRite.kind === 'possession' ? 'Taking possession of your titular church in Rome' : state.duties.pendingRite.kind === 'farewell' ? 'Your farewell Mass at the cathedral' : state.duties.pendingRite.kind === 'funeral' ? `The funeral of ${state.duties.pendingRite.names}` : 'The dedication of the new cathedral'}</strong>{' '}
          <button className="primary" onClick={() => go({ op: 'start', kind: 'rites' })}>Celebrate the rite</button>
          <span className="muted small"> (left a month, it takes its course from your skill in the liturgy)</span>
        </div>
      )}
      {dutyMode(state, 'teaching') === 'play' && state.duties?.lastTeaching !== state.weekStart && (
        <div className="duty-offer small">
          Teach this week:{' '}
          {TEACHING_AUDIENCES.map((a) => (
            <button key={a.id} onClick={() => go({ op: 'start', kind: 'teaching', target: a.id })}>{a.title.replace(/^A /, '').replace(/^a /, '')}</button>
          ))}
        </div>
      )}
      {dutyMode(state, 'letters') !== 'auto' && letterOccasion(state) && (
        <div className="duty-offer small">
          {letterOccasion(state) === 'advent' ? 'It is Advent: ' : letterOccasion(state) === 'lent' ? 'It is Lent: ' : ''}a pastoral letter to be read at every Mass?{' '}
          <button onClick={() => go({ op: 'start', kind: 'letters', target: 'letter' })}>Write a pastoral letter</button>
        </div>
      )}
      <button className="link-button small" onClick={() => setOpen(!open)}>{open ? '▾' : '▸'} How your duties are handled</button>
      {open && (
        <div className="duty-modes small">
          {all.map((k) => (
            <div key={k} className="duty-mode">
              <span>{DUTY_NAMES[k]}</span>
              {DUTIES_BUILT.includes(k) ? (
                <span className="form-switch">
                  {MODES.map((m) => (
                    <button key={m.id} title={m.tip} className={dutyMode(state, k) === m.id ? 'active' : ''} onClick={() => go({ op: 'mode', kind: k, mode: m.id })}>{m.label}</button>
                  ))}
                </span>
              ) : <span className="muted">coming later</span>}
            </div>
          ))}
          <div className="duty-mode">
            <span>Pop-ups for big moments</span>
            <span className="form-switch">
              <button title="A card you must see: a red hat, ordinations, a community arriving." className={!state.announceOff ? 'active' : ''} onClick={() => dispatch({ type: 'ANNOUNCE', op: 'on' })}>Show them</button>
              <button title="Only the Chancery Log." className={state.announceOff ? 'active' : ''} onClick={() => dispatch({ type: 'ANNOUNCE', op: 'off' })}>Log only</button>
            </span>
          </div>
          <p className="muted">Practice raises your own skills a little (up to +2 each). Left to take its course, you still visit a parish each month, as well as your skills allow; documents are prepared by the Chancellor.</p>
        </div>
      )}
      <SealAndArchive state={state} dispatch={dispatch} />
      {state.scene && <SceneView state={state} dispatch={dispatch} />}
    </div>
  );
}

/** The scene: what has happened so far, and the choices now, as in a text adventure. Number keys choose. */
function SceneView({ state, dispatch }: { state: GameState; dispatch: Dispatch<GameAction> }) {
  const sc = state.scene!;
  const node = sc.nodes[sc.node];
  const end = useRef<HTMLDivElement>(null);
  // The hint for this step: shown until you choose.
  const [hint, setHint] = useState(false);
  useEffect(() => setHint(false), [sc.node, sc.transcript.length]);
  const best = node ? node.choices.reduce((b, c, k) => ((c.score ?? 0) > (node.choices[b].score ?? 0) ? k : b), 0) : 0;
  const allEqual = !node || node.choices.every((c) => (c.score ?? 0) === (node.choices[0].score ?? 0));
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' });
  }, [sc.transcript.length, sc.done, hint]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (!sc.done && n >= 1 && n <= (node?.choices.length ?? 0)) dispatch({ type: 'SCENE', op: 'choose', index: n - 1 });
      if (sc.done && e.key === 'Enter') dispatch({ type: 'SCENE', op: 'close' });
      if (!sc.done && (e.key === 'h' || e.key === 'H')) setHint(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sc, node, dispatch]);
  return (
    <div className="zoom-overlay" role="dialog" aria-modal="true">
      <div className="new-game wide scene">
        <h2>{sc.title}</h2>
        <div className="scene-text">
          {sc.transcript.map((t, i) => <p key={i} className={t.startsWith('> ') ? 'scene-you' : ''}>{t}</p>)}
          {hint && !sc.done && (
            <p className="scene-hint">
              Hint: {node.hint ? `${node.hint} ` : ''}
              {allEqual ? 'Any choice will do here.' : <>The best choice is <strong>{best + 1}. {node.choices[best].label}</strong>{/[.!?”]$/.test(node.choices[best].label) ? '' : '.'}</>}
            </p>
          )}
          {sc.doc && sc.doc.some((l) => !l.startsWith('#')) && <DocumentView lines={sc.doc.filter((l) => !l.startsWith('#'))} sealed={!!sc.done && sc.doc.includes('[L.S.]')} state={state} />}
          {sc.done && <p className="scene-end"><strong>{sc.outcome}</strong> (score {Math.round((sc.score / sc.max) * 100)}%)</p>}
          <div ref={end} />
        </div>
        {!sc.done ? (
          <ol className="scene-choices">
            {node.choices.map((c, i) => (
              <li key={i}><button className={hint && !allEqual && i === best ? 'hinted' : ''} onClick={() => dispatch({ type: 'SCENE', op: 'choose', index: i })}>{c.label}</button></li>
            ))}
          </ol>
        ) : null}
        <div className="new-game-buttons">
          {sc.done
            ? <button className="primary" onClick={() => dispatch({ type: 'SCENE', op: 'close' })}>Close</button>
            : <>
                <button disabled={hint} onClick={() => setHint(true)} title="Shortcut: H. Hints are free.">Hint</button>
                <button onClick={() => dispatch({ type: 'SCENE', op: 'close' })} title="Set it aside; nothing happens.">Leave it for now</button>
              </>}
        </div>
      </div>
    </div>
  );
}

/** A document as drawn up: its lines, and the seal pressed at the foot. */
function DocumentView({ lines, sealed, state }: { lines: string[]; sealed: boolean; state: GameState }) {
  return (
    <div className="document">
      {lines.filter((l) => l !== '[L.S.]').map((l, i) => <p key={i} className={i === 0 ? 'doc-head' : l.startsWith('+ ') ? 'doc-sign' : ''}>{l}</p>)}
      {sealed && <div className="doc-seal"><SealSvg seal={sealOf(state)} arms={state.arms} size={90} /></div>}
    </div>
  );
}

/** Your seal, and the archive of what you have signed. */
function SealAndArchive({ state, dispatch }: { state: GameState; dispatch: Dispatch<GameAction> }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<number | null>(null);
  const seal = sealOf(state);
  const set = (patch: Partial<Seal>) => dispatch({ type: 'SEAL', patch });
  const archive = docsOf(state).archive;
  return (
    <div>
      <button className="link-button small" onClick={() => setOpen(!open)}>{open ? '▾' : '▸'} Your seal, and the archive ({archive.length})</button>
      {open && (
        <div className="seal-designer small">
          <SealSvg seal={seal} arms={state.arms} size={150} />
          <div className="seal-controls">
            <label>Shape <select value={seal.shape} onChange={(e) => set({ shape: e.target.value as Seal['shape'] })}><option value="vesica">Pointed oval (vesica), as clergy use</option><option value="round">Round</option></select></label>
            <label>At the center <select value={seal.center} onChange={(e) => set({ center: e.target.value as Seal['center'] })}><option value="arms">Your arms</option><option value="patron">Your patron saint</option><option value="lamb">The Lamb of God</option><option value="chi-rho">The Chi-Rho</option></select></label>
            <label>Border <select value={seal.border} onChange={(e) => set({ border: e.target.value as Seal['border'] })}><option value="single">Single</option><option value="double">Double</option><option value="beaded">Beaded</option></select></label>
            <label>Wax <select value={seal.wax} onChange={(e) => set({ wax: e.target.value as Seal['wax'] })}><option value="red">Red</option><option value="green">Green</option><option value="black">Black</option></select></label>
            <label>Legend <input value={seal.legend} maxLength={80} onChange={(e) => set({ legend: e.target.value.toUpperCase() })} /></label>
          </div>
          {archive.length > 0 && (
            <div className="doc-archive">
              <strong>Signed and filed</strong>
              {archive.map((d, i) => (
                <div key={i}>
                  <button className="link-button" onClick={() => setView(view === i ? null : i)}>{shortDate(d.week)}: {d.title}</button>
                  <span className="muted"> ({d.by === 'you' ? 'drawn up by you' : 'prepared by the Chancellor'})</span>
                  {view === i && <DocumentView lines={d.text} sealed={d.text.includes('[L.S.]')} state={state} />}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
