import { useState, type Dispatch } from 'react';
import type { GameAction, GameState } from '../types';
import { LAWS, lawDef, type LawArea } from '../data/laws';
import { AGENDA_MAX, SYNOD_COST, lawsOf, optionOf, supportOf, synodBlocked, synodSecretary } from '../engine/synod';
import { modeOf } from '../engine/delegation';
import { holderName } from '../engine/curia';
import { formatMoney } from '../engine/log';
import { shortDate } from '../engine/time';

// The diocesan synod and the particular laws of the archdiocese (9e).

const pct = (x: number) => `${Math.round(x * 100)}%`;

export default function SynodPanel({ state, dispatch }: { state: GameState; dispatch: Dispatch<GameAction> }) {
  const y = state.synod;
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [signed, setSigned] = useState<string[]>([]);
  const go = (a: Omit<Extract<GameAction, { type: 'SYNOD' }>, 'type'>) => dispatch({ type: 'SYNOD', ...a });
  const blocked = synodBlocked(state);
  const sec = synodSecretary(state);
  const areas = [...new Set(LAWS.map((l) => l.area))] as LawArea[];
  const waiting = y && (y.stage === 'agenda' || y.stage === 'decrees');

  return (
    <div className="panel parishes-panel synod-panel">
      <button className="link-button" onClick={() => setOpen(!open)}>
        {open ? '▾' : '▸'} The synod and the laws of the archdiocese{waiting ? ' ●' : ''}
      </button>
      {open && (
        <div>
          <p className="muted small">
            You alone are the legislator of the archdiocese (c. 391). A diocesan synod gathers chosen priests, religious, and lay people to
            assist you (c. 460, 463): the faithful are heard, the questions you set are freely discussed (c. 465), and the members give a
            consultative vote; only you sign its decrees (c. 466). Laws passed by a synod with its support are received warmly; against its
            vote, with backlash; by your decree alone, at once but coolly. No particular law may contradict universal law (c. 135 §2).
          </p>

          <h4>The synod</h4>
          {!y && (
            <div className="small">
              <button disabled={!!blocked} title={blocked ?? ''} onClick={() => go({ op: 'call' })}>Convoke a diocesan synod ({formatMoney(SYNOD_COST)})</button>
              {blocked && <span className="muted"> {blocked}</span>}
              {state.lastSynod !== undefined && <div className="muted">The last synod closed {shortDate(state.lastSynod)}.</div>}
              <div className="muted">
                Its agenda {modeOf(state, 'synod') === 'delegate' ? `is drafted by its secretary${sec ? `, ${holderName(sec)},` : ''} if you leave it` : 'is yours to set'} (delegation panel).
              </div>
            </div>
          )}
          {y?.stage === 'listening' && (
            <p className="small">Listening sessions in every parish until {shortDate(y.until)}. <button className="small" onClick={() => go({ op: 'dissolve' })}>Dissolve the synod (c. 468)</button></p>
          )}
          {y?.stage === 'agenda' && (
            <div className="small">
              <p>What the faithful raised. Choose up to {AGENDA_MAX} questions for the synod, and the change it will discuss for each.</p>
              {y.concerns.map((c) => {
                const d = lawDef(c.law)!;
                const on = c.law in picked;
                const choices = d.options.filter((o) => o.id !== optionOf(state, c.law));
                return (
                  <div key={c.law} className="synod-item">
                    <label className="inline-check">
                      <input type="checkbox" checked={on} disabled={!on && Object.keys(picked).length >= AGENDA_MAX}
                        onChange={(e) => {
                          const p = { ...picked };
                          if (e.target.checked) p[c.law] = choices[0].id; else delete p[c.law];
                          setPicked(p);
                        }} /> <strong>{d.title}</strong>
                    </label>
                    <span className="muted"> {c.why}</span>
                    {on && (
                      <select value={picked[c.law]} onChange={(e) => setPicked({ ...picked, [c.law]: e.target.value })}>
                        {choices.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                      </select>
                    )}
                  </div>
                );
              })}
              <button disabled={!Object.keys(picked).length} onClick={() => { go({ op: 'agenda', agenda: Object.entries(picked).map(([law, option]) => ({ law, option })) }); setPicked({}); }}>
                Set the agenda and open the sessions
              </button>
            </div>
          )}
          {y?.stage === 'sessions' && (
            <p className="small">
              In session until {shortDate(y.until)}, discussing: {y.agenda.map((a) => lawDef(a.law)!.title.toLowerCase()).join('; ')}.{' '}
              <button className="small" onClick={() => go({ op: 'dissolve' })}>Dissolve the synod (c. 468)</button>
            </p>
          )}
          {y?.stage === 'decrees' && (
            <div className="small">
              <p>The members&rsquo; consultative vote. Sign the decrees you will make law (c. 466); unsigned by {shortDate(y.until)}, the synod closes with those it supported.</p>
              <table className="school-table">
                <thead><tr><th /><th>Proposal</th><th>Priests</th><th>Religious</th><th>Laity</th><th>In all</th></tr></thead>
                <tbody>
                  {y.agenda.map((a) => {
                    const v = y.votes?.[a.law];
                    const all = v ? supportOf(v) : 0.5;
                    return (
                      <tr key={a.law}>
                        <td><input type="checkbox" checked={signed.includes(a.law)} onChange={(e) => setSigned(e.target.checked ? [...signed, a.law] : signed.filter((x) => x !== a.law))} /></td>
                        <td>{lawDef(a.law)!.title}: {lawDef(a.law)!.options.find((o) => o.id === a.option)!.label.toLowerCase()}</td>
                        <td>{v && pct(v.priests)}</td><td>{v && pct(v.religious)}</td><td>{v && pct(v.laity)}</td>
                        <td className={all >= 0.5 ? 'good' : 'bad'}>{pct(all)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <button onClick={() => { go({ op: 'sign', signed }); setSigned([]); }}>Sign {signed.length ? `${signed.length} decree${signed.length === 1 ? '' : 's'}` : 'none'} and close the synod</button>
            </div>
          )}

          <h4>The laws of the archdiocese</h4>
          {areas.map((area) => (
            <div key={area} className="small law-area">
              <strong>{area}</strong>
              {LAWS.filter((l) => l.area === area).map((l) => {
                const cur = optionOf(state, l.id);
                const st = lawsOf(state)[l.id];
                return (
                  <div key={l.id} className="law-row" title={l.about}>
                    <span>{l.title}: <em>{l.options.find((o) => o.id === cur)!.label}</em></span>
                    <span className="muted"> {st ? `(${st.by === 'synod' ? 'by the synod' : 'by your decree'}, ${shortDate(st.since)})` : ''}</span>{' '}
                    <select value="" onChange={(e) => e.target.value && go({ op: 'decree', law: l.id, option: e.target.value })}>
                      <option value="">Change by decree…</option>
                      {l.options.filter((o) => o.id !== cur).map((o) => <option key={o.id} value={o.id}>{o.label}{o.detail ? `: ${o.detail}` : ''}</option>)}
                    </select>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
