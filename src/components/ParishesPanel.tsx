import { useState, type Dispatch } from 'react';
import type { GameAction, GameState } from '../types';
import {
  ASSESSMENT_MAX, ASSESSMENT_MIN, CHURCH_COST, HALL_RENT, assessmentCounsel, assessmentOf, foundProblems, foundingCounsel, freePriests,
  mergeCounsel, suggestedName,
} from '../engine/parishes';
import { titleOf } from '../engine/clergy';
import { formatMoney } from '../engine/log';

// Parishes across the archdiocese (9b): the assessment, founding a parish, building a new parish's church, and merging.

export default function ParishesPanel({ state, dispatch }: { state: GameState; dispatch: Dispatch<GameAction> }) {
  const [open, setOpen] = useState(false);
  const rate = assessmentOf(state);
  const [draft, setDraft] = useState(rate);
  const counsel = assessmentCounsel(state);
  const go = (a: Omit<Extract<GameAction, { type: 'PARISHES' }>, 'type'>) => dispatch({ type: 'PARISHES', ...a });
  const parishes = state.parishes.filter((p) => !p.church);
  const priests = freePriests(state);
  const [found, setFound] = useState({ name: '', from: parishes[0]?.id ?? '', share: 0.3, pastor: '' });
  const spec = { ...found, name: found.name || suggestedName(state), pastor: found.pastor || priests[0]?.id || '' };
  const issues = foundProblems(state, spec);
  const fc = foundingCounsel(state, spec);
  const mother = parishes.find((p) => p.id === spec.from);
  const [merge, setMerge] = useState({ from: '', into: '' });
  const mc = merge.from ? mergeCounsel(state, merge.from) : null;
  const halls = state.parishes.filter((p) => p.hall);

  return (
    <div className="panel parishes-panel">
      <button className="link-button" onClick={() => setOpen(!open)}>{open ? '▾' : '▸'} Manage the parishes: assessment, new parishes, mergers</button>
      {open && (
        <div>
          <h4>The parish assessment: {rate}%</h4>
          <p className="muted small">
            What each parish pays the archdiocese from its collections (c. 1263), set after hearing the Finance Council and the Presbyteral
            Council; their counsel does not bind you. Higher fills the treasury, but parishes have less for their upkeep, and goodwill
            wears; lower is the reverse. The usual rate is 8%.
          </p>
          <div className="creator-row">
            <input type="range" min={ASSESSMENT_MIN} max={ASSESSMENT_MAX} value={draft} onChange={(e) => setDraft(Number(e.target.value))} /> <strong>{draft}%</strong>
            <button disabled={draft === rate} onClick={() => go({ op: 'assessment', value: draft })}>Hear the councils and set it</button>
          </div>
          <p className="small">
            {counsel.finance !== null ? `The Finance Council favors about ${counsel.finance}%. ` : 'There is no Finance Council to hear. '}
            {counsel.presbyteral !== null ? `The Presbyteral Council asks for about ${counsel.presbyteral}%.` : 'There is no Presbyteral Council to hear.'}
          </p>

          <h4>Found a parish</h4>
          <p className="muted small">
            By your decree, after hearing the Presbyteral Council (c. 515 §2), with a priest as its pastor (c. 519). It worships in a rented
            hall ({formatMoney(HALL_RENT)} a week) until it can build its church ({formatMoney(CHURCH_COST)}, with the councils&rsquo; consent).
          </p>
          <div className="creator-row">
            <label>Name <input value={found.name} placeholder={suggestedName(state)} onChange={(e) => setFound({ ...found, name: e.target.value })} /></label>
            <label>From{' '}
              <select value={found.from} onChange={(e) => setFound({ ...found, from: e.target.value })}>
                {parishes.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.families.toLocaleString('en-US')} families)</option>)}
              </select>
            </label>
            <label>Share of its families{' '}
              <select value={found.share} onChange={(e) => setFound({ ...found, share: Number(e.target.value) })}>
                {[0.2, 0.25, 0.3, 0.35, 0.4, 0.45].map((v) => <option key={v} value={v}>{Math.round(v * 100)}%{mother ? ` (${Math.round(mother.families * v).toLocaleString('en-US')})` : ''}</option>)}
              </select>
            </label>
            <label>Pastor{' '}
              <select value={spec.pastor} onChange={(e) => setFound({ ...found, pastor: e.target.value })}>
                {priests.length === 0 && <option value="">no priest is free</option>}
                {priests.map((c) => <option key={c.id} value={c.id}>{titleOf(c)} ({c.assignment.role === 'none' ? 'unassigned' : c.assignment.role})</option>)}
              </select>
            </label>
          </div>
          {fc.text && <p className={`small ${fc.favor ? 'good' : 'bad'}`}>{fc.text}</p>}
          {issues.length > 0 && <ul className="small bad">{issues.map((i) => <li key={i}>{i}</li>)}</ul>}
          <button disabled={issues.length > 0} onClick={() => { go({ op: 'found', spec }); setFound({ ...found, name: '' }); }}>Decree the new parish</button>

          {halls.length > 0 && (
            <>
              <h4>Parishes in rented halls</h4>
              {halls.map((p) => (
                <div key={p.id} className="small">
                  {p.name}: {p.families.toLocaleString('en-US')} families.{' '}
                  <button disabled={state.resources.treasury < CHURCH_COST} title={state.resources.treasury < CHURCH_COST ? 'The treasury cannot pay it yet.' : 'The councils must consent (c. 1277).'}
                    onClick={() => go({ op: 'build', parishId: p.id })}>Build its church ({formatMoney(CHURCH_COST)})</button>
                </div>
              ))}
            </>
          )}

          <h4>Merge a parish</h4>
          <p className="muted small">
            Always yours, after hearing the Presbyteral Council (c. 515 §2). Most of its families follow; some drift away; its clergy serve the
            parish it joins. Against the council&rsquo;s counsel, more of its people take it hard. The cathedral cannot be merged away.
          </p>
          <div className="creator-row">
            <select value={merge.from} onChange={(e) => setMerge({ ...merge, from: e.target.value })}>
              <option value="">Merge…</option>
              {parishes.filter((p) => p.id !== 'cathedral').map((p) => <option key={p.id} value={p.id}>{p.name} ({p.families.toLocaleString('en-US')} families, {p.attendance}% at Mass)</option>)}
            </select>
            <select value={merge.into} onChange={(e) => setMerge({ ...merge, into: e.target.value })}>
              <option value="">…into</option>
              {parishes.filter((p) => p.id !== merge.from).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <button disabled={!merge.from || !merge.into} onClick={() => { go({ op: 'merge', from: merge.from, into: merge.into }); setMerge({ from: '', into: '' }); }}>Decree the merger</button>
          </div>
          {mc && <p className={`small ${mc.favor ? 'good' : 'bad'}`}>{mc.text}</p>}
          <p className="muted small">A new neighborhood&rsquo;s needs can be handed to the Vicar General in the delegation panel; founding and merging by your own decree are always yours.</p>
        </div>
      )}
    </div>
  );
}
