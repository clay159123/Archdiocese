import { useState, type Dispatch } from 'react';
import type { GameAction, GameState } from '../types';
import { CONTEMPLATIVES, SITES, contemplativeOf, type ReligiousKind, type SiteKind } from '../data/religious';
import { acceptChance, inviteBlocked, religiousOf, religiousWeek } from '../engine/religious';
import { holderName, holderOf } from '../engine/curia';
import { formatMoney } from '../engine/log';
import { shortDate } from '../engine/time';
import { ACTIVE_ORDERS, WORKS, activeOf, type WorkKind } from '../data/activeOrders';
import { activeBlocked, activeChance, activeStateOf } from '../engine/active';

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
  const [work, setWork] = useState<WorkKind>('parish');
  const [aOrder, setAOrder] = useState('ofm');
  const [parishId, setParishId] = useState('');
  const act = activeStateOf(state);
  const aChoices = ACTIVE_ORDERS.filter((x) => x.work === work);
  const aChosen = activeOf(aOrder)?.work === work ? aOrder : aChoices[0].id;
  const ao = activeOf(aChosen)!;
  const parishes = state.parishes.filter((p) => p.id !== 'cathedral' && !p.church);
  const pid = parishes.some((p) => p.id === parishId) ? parishId : parishes[0]?.id;
  const aBlocked = activeBlocked(state, aChosen, work === 'parish' ? pid : undefined);
  return (
    <div className="panel parishes-panel religious-panel">
      <button className="link-button" onClick={() => setOpen(!open)}>{open ? '▾' : '▸'} Religious life: monks, nuns, and active orders</button>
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

          <h4>Active orders and societies</h4>
          <p className="muted">
            Communities in the active life serve the archdiocese by written agreement with you (c. 681 §2): one for each kind of work. A parish entrusted
            to a clerical order has its pastor presented by their provincial and appointed by you (c. 520, 682 §1). Either side may end it.
          </p>
          {(Object.keys(WORKS) as WorkKind[]).map((k) => {
            const c = act.communities[k];
            const inv = act.invites[k];
            const co = c && activeOf(c.order);
            return (
              <div key={k} className="religious-house active-work">
                <strong>{WORKS[k].label}:</strong>{' '}
                {c && co ? (
                  <>
                    the {co.name} ({co.postnominal}){c.parishId ? ` at ${state.parishes.find((p) => p.id === c.parishId)?.name}` : ''}, since {new Date(c.since * 86_400_000).getUTCFullYear()}.{' '}
                    <button className="link-button" onClick={() => { if (confirm(`End the agreement with the ${co.name}? They will leave.`)) dispatch({ type: 'ACTIVE', op: 'end', work: k }); }}>End the agreement</button>
                  </>
                ) : inv ? (
                  <>awaiting the answer of the {activeOf(inv.order)?.name}, about {shortDate(inv.week)}.</>
                ) : <span className="muted">none</span>}
              </div>
            );
          })}
          <div className="creator-row">
            <label>Work{' '}
              <select value={work} onChange={(e) => { const w = e.target.value as WorkKind; setWork(w); setAOrder(ACTIVE_ORDERS.find((x) => x.work === w)!.id); }}>
                {(Object.keys(WORKS) as WorkKind[]).map((k) => <option key={k} value={k}>{WORKS[k].label}</option>)}
              </select>
            </label>
            <label>Community{' '}
              <select value={aChosen} onChange={(e) => setAOrder(e.target.value)}>
                {aChoices.map((x) => <option key={x.id} value={x.id}>{x.name} ({x.postnominal}){state.archbishop?.order && x.affinity === state.archbishop.order ? ' — your own family' : ''}</option>)}
              </select>
            </label>
            {work === 'parish' && (
              <label>Parish{' '}
                <select value={pid} onChange={(e) => setParishId(e.target.value)}>
                  {parishes.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </label>
            )}
          </div>
          <p>
            <strong>{ao.name}</strong>: {ao.about}{ao.priests ? ` They would send Fr. ${ao.priests.pastor} as pastor and Fr. ${ao.priests.vicar} as vicar.` : ''}{' '}
            {ao.start ? `A house: ${formatMoney(ao.start)}. ` : ''}{ao.cost > 0 ? `About ${formatMoney(ao.cost)} a week in stipends.` : ao.cost < 0 ? `They bring about ${formatMoney(-ao.cost)} a week.` : ''}
          </p>
          <p className="muted">{WORKS[work].about} Likelihood they accept: about {Math.round(activeChance(state, aChosen) * 100)}%.</p>
          {aBlocked && <p className="bad">{aBlocked}</p>}
          <button disabled={!!aBlocked} onClick={() => dispatch({ type: 'ACTIVE', op: 'invite', order: aChosen, parishId: work === 'parish' ? pid : undefined })}>Write to their provincial, proposing an agreement</button>
        </div>
      )}
    </div>
  );
}
