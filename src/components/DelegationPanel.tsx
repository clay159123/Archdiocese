import type { Dispatch } from 'react';
import type { GameAction, GameState } from '../types';
import { DELEGATION, PRESETS, limitOf, modeOf, type DelegationMode } from '../engine/delegation';
import { holderName, holderOf } from '../engine/curia';
import { OFFICES } from '../data/clergy/curia';
import { formatMoney } from '../engine/log';

// Delegation: what you hand to your curia, kind by kind.

const MODE_LABEL: Record<DelegationMode, string> = { ask: 'Ask me', delegate: 'Delegate', auto: 'Usual course' };

export default function DelegationPanel({ state, dispatch }: { state: GameState; dispatch: Dispatch<GameAction> }) {
  const set = (key: string, value: string) => dispatch({ type: 'SET_DELEGATION', key, value });
  return (
    <details className="delegation">
      <summary>
        <strong>Delegation</strong> <span className="muted small">what your curia decides for you</span>
      </summary>
      <p className="muted small">
        “Delegate” lets the officer decide, as well as his gifts allow; with no one in the office, it comes to you. “Usual course”
        takes the ordinary choice at once. Always yours: abuse allegations, penal decrees, mergers of parishes, requests to leave the
        priesthood, what you propose to Rome, and any sum above your limit.
      </p>
      <div className="shop-slot-options">
        {Object.entries(PRESETS).map(([id, p]) => <button key={id} onClick={() => set('preset', id)}>{p.label}</button>)}
      </div>
      <table className="delegation-table small">
        <tbody>
          {DELEGATION.map((d) => {
            const h = d.office ? holderOf(state, d.office) : undefined;
            const office = d.office ? OFFICES.find((o) => o.id === d.office)?.label : undefined;
            const mode = modeOf(state, d.key);
            return (
              <tr key={d.key} title={d.tip}>
                <td>{d.label}{mode === 'delegate' && office && <span className="muted block">{h ? `${office}: ${holderName(h)}` : `${office}: vacant, so it comes to you`}</span>}</td>
                <td>
                  <span className="shop-slot-options">
                    {d.modes.map((m) => <button key={m} className={mode === m ? 'active' : ''} onClick={() => set(d.key, m)}>{MODE_LABEL[m]}</button>)}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="small">
        Anything above{' '}
        <select value={limitOf(state)} onChange={(e) => set('limit', e.target.value)}>
          {[50_000, 100_000, 250_000, 500_000, 1_000_000, 5_000_000].map((n) => <option key={n} value={n}>{formatMoney(n)}</option>)}
        </select>{' '}
        comes to you.
      </div>
    </details>
  );
}
