import { useState } from 'react';
import type { GameState } from '../types';
import { AUDITOR_COST, provinceOf, tribunalCapacity } from '../engine/province';
import { STYLE_INFO } from '../data/province';
import { modeOf } from '../engine/delegation';
import { toYMD } from '../engine/calendar/dates';
import { shortDate } from '../engine/time';
import { formatMoney } from '../engine/log';

// Your duties as Metropolitan (9d): the suffragan sees and the appeal tribunal.

const MODE = { ask: 'comes to you', delegate: 'goes to your officer', auto: 'takes the usual course' } as const;

export default function ProvincePanel({ state }: { state: GameState }) {
  const [open, setOpen] = useState(false);
  const p = provinceOf(state);
  const year = toYMD(state.weekStart).year;
  return (
    <div className="panel parishes-panel province-panel">
      <button className="link-button" onClick={() => setOpen(!open)}>{open ? '▾' : '▸'} The province: your suffragan sees and the appeal tribunal</button>
      {open && (
        <div>
          <p className="muted small">
            As metropolitan you watch over faith and discipline in the suffragan dioceses and inform the Holy Father of abuses; you may visit a see
            its bishop has neglected, with the Holy See&rsquo;s approval (c. 436 §1). You name an administrator when a vacant see&rsquo;s consultors
            fail to elect one (c. 421 §2). Within their dioceses you have no power of governance (c. 436 §3). Their business{' '}
            {MODE[modeOf(state, 'province')]}; you may propose your own priests for the episcopal lists on their personnel cards (c. 377 §2).
          </p>
          <table className="school-table small province-table">
            <thead><tr><th>See</th><th>Bishop</th><th>Good order</th></tr></thead>
            <tbody>
              {p.sees.map((x) => (
                <tr key={x.id}>
                  <td>{x.name}<div className="muted">{x.families.toLocaleString('en-US')} families</div></td>
                  <td>
                    {x.bishop
                      ? <>{x.bishop.name}, {year - x.bishop.born}<div className="muted">{STYLE_INFO[x.bishop.style].label}</div></>
                      : <>Vacant<div className="muted">{x.administrator ? `Administrator: ${x.administrator}` : 'awaiting an administrator'}{x.newBishopWeek ? `; a bishop expected about ${shortDate(x.newBishopWeek)}` : ''}</div></>}
                  </td>
                  <td>
                    <div className="meter small"><div className={`meter-fill ${x.order < 35 ? 'bad' : x.order < 55 ? 'warn' : ''}`} style={{ width: `${x.order}%` }} /></div>
                    {Math.round(x.order)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <h4>The appeal tribunal</h4>
          <p className="small">
            {Math.round(p.backlog)} appeals waiting from the suffragan tribunals (c. 1438); your tribunal decides about {tribunalCapacity(state).toFixed(1)} a week
            {p.auditor ? `, with a lay auditor (${formatMoney(AUDITOR_COST)} a week)` : ''}. A Judicial Vicar is needed to keep up. A backlog {MODE[modeOf(state, 'tribunal')]}.
          </p>
        </div>
      )}
    </div>
  );
}
