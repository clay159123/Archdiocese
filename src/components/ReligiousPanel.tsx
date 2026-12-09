import { useState, type Dispatch } from 'react';
import type { GameAction, GameState } from '../types';
import { CONTEMPLATIVES, SITES, contemplativeOf, type ReligiousKind, type SiteKind } from '../data/religious';
import { acceptChance, inviteBlocked, religiousOf, religiousWeek } from '../engine/religious';
import { holderName, holderOf } from '../engine/curia';
import { formatMoney } from '../engine/log';
import { shortDate } from '../engine/time';

// Religious life (10a): one community of monks and one of nuns, invited by you, living by their own rule.

const STAGE = { founding: 'a foundation, still dependent on its founding community', priory: 'an autonomous house (sui iuris)', abbey: 'an abbey' } as const;

export default function ReligiousPanel({ state, dispatch }: { state: GameState; dispatch: Dispatch<GameAction> }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<ReligiousKind>('monks');
  const [order, setOrder] = useState('osb');
  const [site, setSite] = useState<SiteKind>('land');
  const r = religiousOf(state);
  const w = religiousWeek(state);
  const delegate = holderOf(state, 'consecratedLife');
  const choices = CONTEMPLATIVES.filter((o) => o.kind === kind);
  const chosen = contemplativeOf(order)?.kind === kind ? order : choices[0].id;
  const o = contemplativeOf(chosen)!;
  const blocked = inviteBlocked(state, chosen, site);
  return (
    <div className="panel parishes-panel religious-panel">
      <button className="link-button" onClick={() => setOpen(!open)}>{open ? '▾' : '▸'} Religious life: monks and nuns</button>
      {open && (
        <div className="small">
          <p className="muted">
            A religious house is founded only with your written consent (c. 609 §1), and a monastery of nuns with the Holy See’s permission too
            (c. 609 §2); the order decides whether to come. Their life and governance are their own (c. 586). You may have one community of monks
            and one of nuns. {delegate ? `Your Delegate for Consecrated Life, ${holderName(delegate)}, helps.` : 'With a Delegate for Consecrated Life (the curia), orders are likelier to come.'}
          </p>
          {(['monks', 'nuns'] as ReligiousKind[]).map((k) => {
            const h = r.houses[k];
            const inv = r.invites[k];
            const ho = h && contemplativeOf(h.order);
            return (
              <div key={k} className="religious-house">
                <strong>{k === 'monks' ? 'Monks' : 'Nuns'}:</strong>{' '}
                {h && ho ? (
                  <>{h.name}, {ho.name} ({ho.postnominal}): {h.members} {k}, {STAGE[h.stage]}{ho.abbey && h.stage !== 'abbey' ? '; an abbey at fourteen' : ''}. They live by {ho.rule}; they make {ho.goods}.</>
                ) : inv ? (
                  <>awaiting the answer of the {contemplativeOf(inv.order)?.name}, about {shortDate(inv.week)}.</>
                ) : <span className="muted">none yet</span>}
              </div>
            );
          })}
          {(w.faith > 0 || w.income > 0) && <p className="muted">Each week their prayer adds to the Faith; their goods and altar breads bring {formatMoney(w.income)}; vocations ×{w.vocations.toFixed(2)}.</p>}

          <h4>Invite a community</h4>
          <div className="creator-row">
            <label>Of{' '}
              <select value={kind} onChange={(e) => { setKind(e.target.value as ReligiousKind); setOrder(CONTEMPLATIVES.find((x) => x.kind === e.target.value)!.id); }}>
                <option value="monks">monks</option><option value="nuns">nuns</option>
              </select>
            </label>
            <label>Order{' '}
              <select value={chosen} onChange={(e) => setOrder(e.target.value)}>
                {choices.map((x) => <option key={x.id} value={x.id}>{x.name} ({x.postnominal}){state.archbishop?.order && x.affinity === state.archbishop.order ? ' — your own family' : ''}</option>)}
              </select>
            </label>
            <label>Site{' '}
              <select value={site} onChange={(e) => setSite(e.target.value as SiteKind)}>
                {(Object.keys(SITES) as SiteKind[]).map((k) => <option key={k} value={k}>{SITES[k].label}{SITES[k].cost ? ` (${formatMoney(SITES[k].cost)})` : ''}</option>)}
              </select>
            </label>
          </div>
          <p>
            <strong>{o.name}</strong>: {o.about} They live by {o.rule}; governed {o.abbey ? `in the end by an ${o.head.toLowerCase()}` : `by a ${o.head.toLowerCase()}`}. They make {o.goods}.
            {o.retreat ? ' A guesthouse for retreats.' : ''}{o.rural ? ' They need the countryside.' : ''}{o.form1962 ? ' They keep the books of 1962: a place the Mass of 1962 is offered.' : ''}
          </p>
          <p className="muted">{SITES[site].about} Likelihood they accept: about {Math.round(acceptChance(state, chosen, site) * 100)}%.</p>
          {blocked && <p className="bad">{blocked}</p>}
          <button disabled={!!blocked} onClick={() => dispatch({ type: 'RELIGIOUS', op: 'invite', order: chosen, site })}>Write to their superiors, with your consent</button>
        </div>
      )}
    </div>
  );
}
