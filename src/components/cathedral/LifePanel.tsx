import { patronLabel, seePatron } from '../../engine/seePatron';
import { useState, type Dispatch } from 'react';
import type { GameAction, GameState } from '../../types';
import { LIFE_SLOTS, SHOP_ITEMS, SHOP_NOTE, type LifeKey } from '../../data/cathedral/life';
import { ENDOWMENT_RATE, adorationPossible, lifeWeek, newLife } from '../../engine/cathedralLife';
import { estimate } from '../../engine/cathedral';
import { formatMoney } from '../../engine/log';
import { parseMoney } from '../ResourceBar';
import ShopItemFigure from './ShopItemFigure';
import { SHOP_DESIGN, designEffect, designOf, type DesignItem } from '../../data/cathedral/shopDesign';
import { cathedralName } from '../../engine/cathedral';

const perYear = (weekly: number) => Math.round(weekly * 52 * 10) / 10;

/** The cathedral after its dedication: how it is kept and run, and what it gives back. */
export default function LifePanel({ state, dispatch }: { state: GameState; dispatch: Dispatch<GameAction> }) {
  const p = state.cathedral;
  const [amount, setAmount] = useState('');
  const [designing, setDesigning] = useState<DesignItem>('rosaries');
  if (p.stage !== 'dedicated') {
    return (
      <div className="step-panel">
        <h3>Cathedral life</h3>
        <p>
          Once the cathedral is dedicated, you decide here how it is kept and run: its upkeep, its doors and shop, its music, and its
          hours of prayer. Its beauty and condition will then raise Faith and Engagement, draw people to the cathedral parish, bring
          visitors and pilgrims, and awaken vocations.
        </p>
      </div>
    );
  }
  const life = p.life ?? newLife();
  const w = lifeWeek(state);
  const cost = (p.budget ?? estimate(p.design).cost) + p.costAdjust;
  const set = (key: LifeKey | 'shop', value: string) => dispatch({ type: 'SET_CATHEDRAL_LIFE', key, value });
  const typed = parseMoney(amount);
  const endow = (a: number) => dispatch({ type: 'CATHEDRAL_PROJECT', op: 'endow', value: a });
  const net = w.income - w.costs;
  return (
    <div className="cath-building">
      <div className="step-panel">
        <h3>The cathedral this week</h3>
        <div className="cath-meter">
          <span>Condition</span>
          <span className="pips-track"><span className="pips-fill" style={{ width: `${life.condition}%`, background: life.condition < 60 ? '#b05a3a' : undefined }} /></span>
          <span>{Math.round(life.condition)}</span>
        </div>
        <table className="cost-table">
          <tbody>
            <tr><td>Visitors and pilgrims</td><td>about {w.visitors.toLocaleString('en-US')} a week</td></tr>
            <tr><td>Offerings, tours, shop{life.music === 'concerts' ? ', concert tickets' : ''}{w.endowmentIncome ? ', endowment' : ''}</td><td>{formatMoney(w.income)} a week</td></tr>
            <tr><td>Upkeep ({formatMoney(w.upkeep)}) and programs</td><td>{formatMoney(w.costs)} a week</td></tr>
            <tr><td><strong>Net to the treasury</strong></td><td><strong className={net >= 0 ? 'good' : 'bad'}>{net >= 0 ? '+' : ''}{formatMoney(net)} a week</strong></td></tr>
            <tr><td>Faith and Engagement</td><td>about +{perYear(w.faith)} and +{perYear(w.engagement)} a year</td></tr>
            <tr><td>Cathedral parish Mass attendance</td><td>+{w.attendance.toFixed(1)} points</td></tr>
            <tr><td>Vocation inquiries begun here</td><td>{life.vocations} so far</td></tr>
            <tr><td>Visitors since the dedication</td><td>{life.visitorsTotal.toLocaleString('en-US')}</td></tr>
          </tbody>
        </table>
        <p className="muted small">More beauty, better condition, and the title of basilica raise every effect; deferred upkeep lowers them all.</p>
      </div>

      <div className="step-panel">
        <h3>Endowment</h3>
        <p className="muted small">
          A fund kept invested, of which about {Math.round(ENDOWMENT_RATE * 100)}% a year is spent on the cathedral, so that its upkeep does
          not fall on the parishes. What is left in the building fund may be placed in it.
        </p>
        <table className="cost-table">
          <tbody>
            <tr><td>Endowment</td><td>{formatMoney(life.endowment)}, yielding {formatMoney(w.endowmentIncome)} a week</td></tr>
            <tr><td>Left in the building fund</td><td>{formatMoney(p.fund.balance)}</td></tr>
          </tbody>
        </table>
        <div className="cath-buttons">
          {[1_000_000, 5_000_000].map((a) => (
            <button key={a} disabled={p.fund.balance < a} onClick={() => endow(a)}>Endow {formatMoney(a)}</button>
          ))}
          <button disabled={p.fund.balance <= 0} onClick={() => endow(p.fund.balance)}>Endow all of it</button>
          <span className="cath-gift">
            <input aria-label="Amount to endow" placeholder="or an amount, e.g. 2.5m" value={amount} className={amount && typed === null ? 'bad' : ''} onChange={(e) => setAmount(e.target.value)} />
            <button disabled={!typed || typed <= 0 || typed > p.fund.balance} onClick={() => { endow(typed!); setAmount(''); }}>Endow</button>
          </span>
        </div>
      </div>

      {(Object.keys(LIFE_SLOTS) as LifeKey[]).map((key) => {
        const slot = LIFE_SLOTS[key];
        return (
          <div key={key} className="choice-slot">
            <h4>{slot.label}</h4>
            <div className="muted slot-help">{slot.help}</div>
            <div className="option-grid">
              {slot.options.map((o) => {
                const weekly = key === 'upkeep' ? Math.round((cost * o.cost) / 52) : o.cost;
                const blocked = key === 'hours' && o.id === 'adoration' && !adorationPossible(state);
                return (
                  <button key={o.id} disabled={blocked} className={`option-card ${life[key] === o.id ? 'active' : ''}`} onClick={() => set(key, o.id)}>
                    <span className="option-name">{o.label}</span>
                    <span className="option-cost">{weekly === 0 ? 'No cost' : `${formatMoney(weekly)} a week`}</span>
                    <span className="option-mood mood-versatile">{o.effect}</span>
                    <span className="option-desc">{o.description}</span>
                    {blocked && <span className="option-note">Needs a Blessed Sacrament chapel or side chapels (floor plan, sanctuary).</span>}
                  </button>
                );
              })}
            </div>
            {key === 'visitors' && (
              <div className="cath-shop">
                <h4>The shop</h4>
                {life.visitors === 'open' ? (
                  <p className="muted small">A shop opens with tours or a pilgrim program.</p>
                ) : (
                  <>
                    <div className="cath-shop-items">
                      {SHOP_ITEMS.map((i) => {
                        const unavailable = i.needs === 'professional' && life.music !== 'professional';
                        return (
                          <label key={i.id} className={`cath-shop-item ${unavailable ? 'unavailable' : ''}`} title={i.description}>
                            <input type="checkbox" checked={life.shop.includes(i.id)} disabled={unavailable} onChange={() => set('shop', i.id)} />
                            <span>
                              <strong>{i.label}</strong>
                              <span className="muted small"> {formatMoney(i.cost)}/week stock; about ${i.perVisitor.toFixed(2)} a visitor</span>
                              <span className="small"> {unavailable ? 'Needs a professional choir.' : i.description}</span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                    <p className="muted small">{SHOP_NOTE}</p>
                    <ShopDesigner state={state} dispatch={dispatch} item={designing} setItem={setDesigning} />
                  </>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Designing the shop's own rosaries, holy cards, medals, and guidebook. */
function ShopDesigner({ state, dispatch, item, setItem }: { state: GameState; dispatch: Dispatch<GameAction>; item: DesignItem; setItem: (i: DesignItem) => void }) {
  const p = state.cathedral;
  const life = p.life ?? newLife();
  const design = designOf(life.shopDesign, item);
  const fx = designEffect(life.shopDesign, item);
  const base = SHOP_ITEMS.find((i) => i.id === item)!;
  const title = p.design.title;
  const ctx = {
    patron: seePatron(state),
    cathedral: p.design,
    arms: state.arms,
    marian: /immaculate|assumption|mother|guadalupe|queen|star/.test(title),
    name: cathedralName(p.design, p.basilica),
  };
  const stocked = life.shop.includes(item);
  return (
    <div className="shop-designer">
      <h4>Design the shop’s own items</h4>
      <div className="cath-views">
        {(Object.keys(SHOP_DESIGN) as DesignItem[]).map((i) => (
          <button key={i} className={i === item ? 'active' : ''} onClick={() => setItem(i)}>{SHOP_DESIGN[i].label}</button>
        ))}
      </div>
      <div className="shop-designer-body">
        <div>
          <ShopItemFigure item={item} design={design} ctx={ctx} />
          <div className="small">
            Quality {fx.quality} · stock {formatMoney(Math.round(base.cost * fx.cost))} a week · earns about ${(base.perVisitor * fx.earn).toFixed(2)} a visitor
            {stocked ? '' : <span className="muted"> · not on the shelves yet: tick it above</span>}
          </div>
        </div>
        <div>
          {SHOP_DESIGN[item].slots.map((slot) => (
            <div key={slot.key} className="shop-slot">
              <div className="small"><strong>{slot.label}</strong></div>
              <div className="shop-slot-options">
                {slot.options.map((o) => (
                  <button
                    key={o.id}
                    className={design[slot.key] === o.id ? 'active' : ''}
                    onClick={() => dispatch({ type: 'SET_SHOP_DESIGN', item, key: slot.key, value: o.id })}
                    title={`Quality ${o.beauty}; stock cost ×${o.cost}`}
                  >
                    {patronLabel(o.id, o.label, state, slot.key)}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
