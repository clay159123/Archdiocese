import { useState, type Dispatch } from 'react';
import type { ClericalOrder, CommissionItem, GameAction, GameState, LiturgicalColor, Tier } from '../types';
import {
  ALL_COLORS,
  commissionBlockedReason,
  deliveryEffects,
  designFor,
  describeDesign,
  itemName,
  leadWeeks,
  ownedFor,
  quoteSet,
  resolveTier,
  setPieces,
  statsFor,
  TIER_NAME,
  TIERS,
  tierUsage,
  type SetQuote,
} from '../engine/vestmentDesign';
import { COLOR_INFO } from '../engine/liturgicalCalendar';
import { formatMoney } from '../engine/log';
import { shortDate } from '../engine/time';

// The sacristy planner: every color and set on one screen, what the cathedral has, what it needs, and
// what to buy next.

interface Props {
  state: GameState;
  dispatch: Dispatch<GameAction>;
  testMode: boolean;
  /** Opens the designer on one color and set. */
  onCustomize: (color: LiturgicalColor, tier: Tier) => void;
}

interface Cell {
  color: LiturgicalColor;
  tier: Tier;
  days: number;
  sundays: number;
  quote: SetQuote;
  /** Pieces the sacristy has in exactly this design. */
  matching: number;
  onOrder: number;
  total: number;
  /** The set actually used on these days, if not this one. */
  usedInstead: Tier | null;
}

function cellFor(state: GameState, color: LiturgicalColor, tier: Tier): Cell | null {
  const u = tierUsage(color)[tier];
  if (u.days === 0) return null;
  const pieces = setPieces(color, tier);
  const quote = quoteSet(state, color, tier, pieces);
  const own = ownedFor(state.sacristy, 'vestments', 'priest', color, tier);
  const resolved = resolveTier(state.sacristy, 'vestments', 'priest', color, tier);
  return {
    color,
    tier,
    days: u.days,
    sundays: u.sundays,
    quote,
    matching: quote.pieces.filter((x) => x.blocked?.includes('exactly')).length,
    onOrder: quote.pieces.filter((x) => x.blocked?.startsWith('Already on order')).length,
    total: pieces.length,
    usedInstead: own ? null : resolved,
  };
}

/** Faith gained per $10,000 spent. */
const value = (q: SetQuote) => (q.cost > 0 ? (q.faith / q.cost) * 10_000 : 0);

export default function SacristyPlanner({ state, dispatch, testMode, onCustomize }: Props) {
  const cells = ALL_COLORS.flatMap((c) => TIERS.map((t) => cellFor(state, c, t))).filter((x): x is Cell => !!x);
  const improvements = cells.filter((c) => c.quote.faith > 0 && c.quote.cost > 0).sort((a, b) => value(b.quote) - value(a.quote));
  const [budget, setBudget] = useState(50_000);

  // Greedy: the best value first, while the budget lasts.
  const plan: Cell[] = [];
  let spent = 0;
  for (const c of improvements) {
    if (spent + c.quote.cost <= Math.min(budget, state.resources.treasury)) {
      plan.push(c);
      spent += c.quote.cost;
    }
  }
  const planFaith = Math.round(plan.reduce((sum, c) => sum + c.quote.faith, 0) * 10) / 10;

  const orderCell = (c: Cell, rush = false) =>
    dispatch({
      type: 'ORDER_SET',
      color: c.color,
      tier: c.tier,
      pieces: c.quote.pieces.filter((x) => !x.blocked).map((x) => x.piece),
      rush,
    });
  const setName = (c: Cell) => `${TIER_NAME[c.tier]} ${COLOR_INFO[c.color].name.toLowerCase()}`;

  return (
    <div className="planner">
      <h3>Sacristy planner</h3>
      <p className="muted small">
        Every color and set the calendar uses, what the cathedral has, and what each set would cost to make to your current design.
        A set includes each cleric&rsquo;s vestments and cope and the altar (and, for lavish white, the humeral veil). Treasury:{' '}
        <strong>{formatMoney(state.resources.treasury)}</strong>.
      </p>

      <div className="planner-suggest">
        <div>
          <h4>Suggested next</h4>
          {improvements.length === 0 ? (
            <p className="muted">Nothing would improve on what the sacristy has. Change a design to plan something new.</p>
          ) : (
            <ol>
              {improvements.slice(0, 3).map((c) => (
                <li key={`${c.color}${c.tier}`}>
                  <span className="swatch" style={{ background: COLOR_INFO[c.color].css }} /> <strong>{setName(c)}</strong>:{' '}
                  {formatMoney(c.quote.cost)}, <span className="good">Faith +{c.quote.faith}</span>{' '}
                  <span className="muted">
                    (worn {c.days} days, {c.sundays} Sundays; arrives in {c.quote.weeks} weeks)
                  </span>{' '}
                  <button disabled={c.quote.cost > state.resources.treasury} onClick={() => orderCell(c)}>Order</button>
                </li>
              ))}
            </ol>
          )}
        </div>
        <div>
          <h4>Order all improvements</h4>
          <label>
            Up to{' '}
            <select value={budget} onChange={(e) => setBudget(Number(e.target.value))}>
              {[10_000, 25_000, 50_000, 100_000, 250_000, 1_000_000].map((b) => (
                <option key={b} value={b}>{formatMoney(b)}</option>
              ))}
            </select>
          </label>
          {plan.length ? (
            <>
              <p className="small">
                {plan.length} set{plan.length === 1 ? '' : 's'}: {plan.map(setName).join(', ')}.<br />
                <strong>{formatMoney(spent)}</strong>, <span className="good">Faith +{planFaith}</span> on arrival.
              </p>
              <button className="primary" onClick={() => plan.forEach((c) => orderCell(c))}>
                Order {plan.length} set{plan.length === 1 ? '' : 's'} for {formatMoney(spent)}
              </button>
              {testMode && <button className="rush" onClick={() => plan.forEach((c) => orderCell(c, true))}>Rush all</button>}
            </>
          ) : (
            <p className="muted small">Nothing fits this budget{improvements.length ? '' : ' (no improvements to make)'}.</p>
          )}
        </div>
      </div>

      <div className="sacristy-table-wrap">
        <table className="planner-grid">
          <thead>
            <tr>
              <th />
              {TIERS.map((t) => <th key={t}>{TIER_NAME[t]}</th>)}
            </tr>
          </thead>
          <tbody>
            {ALL_COLORS.map((color) => (
              <tr key={color}>
                <th>
                  <span className="swatch" style={{ background: COLOR_INFO[color].css }} /> {COLOR_INFO[color].name}
                </th>
                {TIERS.map((tier) => {
                  const c = cells.find((x) => x.color === color && x.tier === tier);
                  if (!c) return <td key={tier} className="unused">never used</td>;
                  const done = c.quote.pieces.every((x) => x.blocked);
                  return (
                    <td key={tier} className={done ? 'done' : ''}>
                      <div className="muted small">{c.days} days &middot; {c.sundays} Sundays</div>
                      <div>
                        {c.matching === c.total ? (
                          <span className="good">Has the whole set</span>
                        ) : c.usedInstead && c.matching === 0 ? (
                          <span className="warn">None; uses the {TIER_NAME[c.usedInstead].toLowerCase()} set</span>
                        ) : (
                          <span>{c.matching} of {c.total} pieces match your design</span>
                        )}
                        {c.onOrder > 0 && <span className="muted"> &middot; ⏳ {c.onOrder} on order</span>}
                      </div>
                      {!done && (
                        <div className="small">
                          {formatMoney(c.quote.cost)} &middot; {c.quote.weeks} wk
                          {c.quote.faith > 0 && <span className="good"> &middot; Faith +{c.quote.faith}</span>}
                        </div>
                      )}
                      <div className="cell-buttons">
                        <button onClick={() => onCustomize(color, tier)}>Customize</button>
                        {!done && (
                          <button disabled={c.quote.cost > state.resources.treasury} onClick={() => orderCell(c)}>Order</button>
                        )}
                        {!done && testMode && <button className="rush" onClick={() => orderCell(c, true)}>Rush</button>}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h4>Items that don&rsquo;t change by color</h4>
      <SingleItems state={state} dispatch={dispatch} testMode={testMode} />

      {state.sacristy.pending.length > 0 && (
        <p className="muted small">
          On order: {state.sacristy.pending.length} piece{state.sacristy.pending.length === 1 ? '' : 's'}, the next arriving the week
          of {shortDate(Math.min(...state.sacristy.pending.map((p) => p.due)))}.
        </p>
      )}
    </div>
  );
}

function SingleItems({ state, dispatch, testMode }: { state: GameState; dispatch: Dispatch<GameAction>; testMode: boolean }) {
  const rows: { item: CommissionItem; order: ClericalOrder }[] = [
    { item: 'linens', order: 'deacon' },
    { item: 'linens', order: 'priest' },
    { item: 'linens', order: 'archbishop' },
    { item: 'insignia', order: 'archbishop' },
    { item: 'veil', order: 'archbishop' },
  ];
  return (
    <table className="set-table">
      <tbody>
        {rows.map(({ item, order }) => {
          const d = designFor(state.designs, order, 'white');
          const owned = ownedFor(state.sacristy, item, order);
          const stats = statsFor(item, order, d);
          const blocked = commissionBlockedReason(state, item, order);
          const fx = deliveryEffects(state, item, order, undefined, stats.beauty);
          const name = itemName(item, order).replace(/^./, (x) => x.toUpperCase());
          return (
            <tr key={`${item}${order}`} className={blocked ? 'blocked-row' : ''}>
              <td>{name}</td>
              <td className="muted small">Has: {owned ? `${owned.label} (${owned.beauty})` : 'none'}</td>
              <td className="small">
                {blocked ? <em className="muted">{blocked.replace(/\.$/, '')}</em> : <>New: {describeDesign(item, order, d)} ({stats.beauty})</>}
              </td>
              <td className="small">{!blocked && `${formatMoney(stats.cost)} · ${leadWeeks(item, order, d)} wk`}</td>
              <td className="good small">{!blocked && fx.faith > 0 ? `Faith +${fx.faith}` : ''}</td>
              <td>
                {!blocked && <button onClick={() => dispatch({ type: 'COMMISSION', item, order })}>Order</button>}
                {!blocked && testMode && <button className="rush" onClick={() => dispatch({ type: 'RUSH_ORDER', item, order })}>Rush</button>}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
