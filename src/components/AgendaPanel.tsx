import { useState, type Dispatch } from 'react';
import type { GameAction, GameEvent, GameState } from '../types';
import { allEvents, eventDef } from '../engine/events';
import { comingUp } from '../engine/calendarEvents';
import { shortDate } from '../engine/time';

// Your agenda (Stage 6): what needs your decision now, and what is coming. Deciding never uses your weekly decision.

export function EventCard({ ev, state, dispatch }: { ev: GameEvent; state: GameState; dispatch: Dispatch<GameAction> }) {
  const def = eventDef(ev.kind);
  if (!def) return null;
  return (
    <div className={`cath-decision event-card event-${def.category}`}>
      <div className="cath-decision-title">{def.category === 'routine' ? '✉' : '⚑'} {def.title(ev, state)}</div>
      <p className="small">{def.text(ev, state)}</p>
      <div className="cath-decision-options">
        {def.options(ev, state).map((o) => (
          <button key={o.id} disabled={!!o.disabled} title={o.disabled ?? o.detail} onClick={() => dispatch({ type: 'EVENT', id: ev.id, choice: o.id })}>
            <strong>{o.label}</strong>
            <span className="small muted">{o.disabled ?? o.detail}</span>
          </button>
        ))}
      </div>
      <div className="muted small">Decide by {shortDate(ev.due)}, or the usual course is taken.</div>
    </div>
  );
}

export default function AgendaPanel({ state, dispatch, testMode }: { state: GameState; dispatch: Dispatch<GameAction>; testMode?: boolean }) {
  const open = state.events ?? [];
  const soon = comingUp(state);
  const [filter, setFilter] = useState('');
  return (
    <div className="agenda">
      <h2>Your agenda</h2>
      {open.length === 0 && <p className="muted small">Nothing waits on you this week.</p>}
      {open.filter((ev) => eventDef(ev.kind)?.category !== 'routine').map((ev) => <EventCard key={ev.id} ev={ev} state={state} dispatch={dispatch} />)}
      {open.some((ev) => eventDef(ev.kind)?.category === 'routine') && (
        <>
          <h4 className="agenda-sub">When you have a moment <span className="muted small">(these can wait; left alone, the usual course is taken)</span></h4>
          {open.filter((ev) => eventDef(ev.kind)?.category === 'routine').map((ev) => <EventCard key={ev.id} ev={ev} state={state} dispatch={dispatch} />)}
        </>
      )}
      {soon.length > 0 && (
        <div className="agenda-soon small">
          <strong>Coming up:</strong>{' '}
          {soon.map((c, i) => <span key={c.kind}>{i ? ' · ' : ''}{c.title} ({shortDate(c.day)})</span>)}
        </div>
      )}
      {testMode && (() => {
        const all = allEvents().map((d) => ({ kind: d.kind, title: d.title({ id: '', kind: d.kind, week: state.weekStart, due: state.weekStart, data: { year: 2026, day: state.weekStart + 14 } }, state) }));
        const q = filter.trim().toLowerCase();
        const shown = q ? all.filter((e) => e.title.toLowerCase().includes(q) || e.kind.includes(q)) : all;
        return (
          <details className="test-row small">
            <summary>Test mode: put on the agenda now ({all.length} events)</summary>
            <input className="test-filter" placeholder="Filter…" value={filter} onChange={(e) => setFilter(e.target.value)} />{' '}
            {shown.map((e) => <button key={e.kind} onClick={() => dispatch({ type: 'TEST_EVENT', kind: e.kind })}>{e.title}</button>)}
            {!shown.length && <span className="muted">none match</span>}
          </details>
        );
      })()}
    </div>
  );
}
