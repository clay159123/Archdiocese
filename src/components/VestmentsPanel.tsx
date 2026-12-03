import { useEffect, useMemo, useState, type Dispatch } from 'react';
import type { AppearanceKey, ChasubleStyle, LiturgicalDay, ClericalOrder, CommissionItem, DesignKey, GameAction, GameState, LiturgicalColor } from '../types';
import { liturgicalDay } from '../engine/calendar';
import { dn, toYMD, WEEKDAY_NAMES } from '../engine/calendar/dates';
import { COLOR_INFO } from '../engine/liturgicalCalendar';
import { defaultSolemn, permittedColors, vestFor } from '../engine/vestments';
import {
  ALL_COLORS,
  appearanceFor,
  fitFor,
  optionsFor,
  colorKey,
  commissionBlockedReason,
  deliveryEffects,
  designFor,
  groupOf,
  insigniaStats,
  itemName,
  leadWeeks,
  lifespanYears,
  linenStats,
  NO_CHOICE,
  ORDERS as ORDER_IDS,
  ownedColors,
  ownedDesignFor,
  ownedFor,
  slotsFor,
  statsFor,
  vestmentStats,
  type Stats,
} from '../engine/vestmentDesign';
import { GARMENTS, PRAYER_SOURCE } from '../data/vestments/garments';
import { APPEARANCE, COLOR_MOOD, MOOD_WORD, SLOTS, type VestOption } from '../data/vestments/options';
import { longDate, shortDate } from '../engine/time';
import { formatMoney } from '../engine/log';
import VestmentFigure from './VestmentFigure';

const ORDER_LABEL: Record<ClericalOrder, string> = { deacon: 'Deacon', priest: 'Priest', archbishop: 'You (Archbishop)' };
const RULE_LABEL = { LAW: 'Required', CUSTOM: 'Custom', REGIONAL: 'Regional' } as const;
/** Fabric and embroidery multiply the cost of what they're used on. */
const MULTIPLIER_SLOTS: DesignKey[] = ['fabric', 'embroidery'];
const GROUP_NOTE: Record<CommissionItem, string> = {
  vestments: 'for this cleric in this color only',
  linens: 'for this cleric, in every color',
  insignia: 'yours, in every color',
};

type Mode = 'design' | 'sacristy';

/** When each color is worn, and what suits it. */
const SEASON: Record<LiturgicalColor, { when: string; tip: string }> = {
  white: { when: 'Christmas, Easter, feasts', tip: 'White is worn at Christmas, Easter, and feasts of the Lord, Our Lady, and saints who were not martyrs. Splendor suits it: silk brocade, gold orphreys, hand goldwork, fringe, a rich symbol.' },
  gold: { when: 'Christmas, Easter, solemnities', tip: 'Gold may replace white, red, or green on the most solemn days in the United States. It calls for the richest work: brocade, goldwork, fringe.' },
  red: { when: 'Pentecost, Passion, martyrs', tip: 'Red is worn on Palm Sunday, Good Friday, Pentecost, and feasts of apostles and martyrs. Rich but not the most lavish: damask or moiré, gold bands, galloon.' },
  rose: { when: 'Gaudete and Laetare Sundays', tip: 'Rose marks a pause for joy within Advent and Lent, two Sundays a year. Moderate choices suit it: damask, simple bands, a modest symbol.' },
  green: { when: 'Ordinary Time', tip: 'Green is worn for most of the year (about 33 weeks), so dignity and durability count: damask or wool, versatile bands, cord or galloon. Avoid both extremes.' },
  violet: { when: 'Advent and Lent', tip: 'Advent asks for moderation and Lent for sobriety (GIRM 305, 313). Restraint suits violet: wool, a simple column or no orphreys, tone-on-tone bands, no fringe, no symbol or a plain cross.' },
  black: { when: 'Masses for the dead', tip: 'Black may be used for funerals and All Souls (GIRM 346e). The plainest choices suit it: wool, tone-on-tone or silver bands, no fringe, no symbol.' },
  none: { when: '', tip: '' },
};

/** Colors an option suits best (no penalty). */
function suits(mood: number): string {
  const cs = ALL_COLORS.filter((c) => Math.abs(mood - COLOR_MOOD[c]) <= 0.5);
  return cs.map((c) => COLOR_INFO[c].name.toLowerCase()).join(', ');
}

function toInput(n: number): string {
  const d = toYMD(n);
  return `${d.year}-${String(d.month + 1).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;
}

function Pips({ value, label }: { value: number; label: string }) {
  return (
    <span className="pips" title={`${label}: ${value} of 10`}>
      <span className="pips-label">{label}</span>
      <span className="pips-track">
        <span className="pips-fill" style={{ width: `${value * 10}%` }} />
      </span>
      <span className="pips-value">{value}</span>
    </span>
  );
}

function OptionCard({ slot, opt, color, selected, onPick }: { slot: DesignKey; opt: VestOption; color: LiturgicalColor; selected: boolean; onPick: () => void }) {
  const cost = MULTIPLIER_SLOTS.includes(slot) ? `×${opt.cost} cost` : opt.cost === 0 ? 'No cost' : formatMoney(opt.cost);
  const seasonal = opt.mood !== undefined;
  return (
    <button className={`option-card ${selected ? 'active' : ''}`} onClick={onPick} aria-pressed={selected}>
      <span className="option-name">{opt.label}</span>
      <span className="option-cost">{cost}</span>
      {seasonal && (
        <span className={`option-mood mood-${MOOD_WORD(opt.mood!).toLowerCase()}`}>
          {MOOD_WORD(opt.mood!)}{opt.beauty >= 6 && suits(opt.mood!) ? ` · best for ${suits(opt.mood!)}` : ''}
        </span>
      )}
      <Pips value={fitFor(opt, color)} label={seasonal ? `Fit: ${COLOR_INFO[color].name}` : 'Beauty'} />
      <Pips value={opt.durability} label="Durability" />
      <span className="option-desc">{opt.description}</span>
      {opt.note && <span className="option-note">{opt.note}</span>}
    </button>
  );
}

function StatLine({ name, stats, label = 'Beauty' }: { name: string; stats: Stats; label?: string }) {
  return (
    <div className="stat-line">
      <strong>{name}</strong>
      <Pips value={stats.beauty} label={label} />
      <span className="muted">{formatMoney(stats.cost)} &middot; lasts ~{lifespanYears(stats.durability)} yrs</span>
    </div>
  );
}

function Swatch({ color }: { color: LiturgicalColor }) {
  return <span className="swatch" style={{ background: COLOR_INFO[color].css }} />;
}

interface Props {
  state: GameState;
  dispatch: Dispatch<GameAction>;
}

export default function VestmentsPanel({ state, dispatch }: Props) {
  const { weekStart } = state;
  const [date, setDate] = useState(weekStart);
  const ymd = toYMD(date);
  const day = liturgicalDay(ymd.year, ymd.month, ymd.day);

  const [mode, setMode] = useState<Mode>('design');
  const [color, setColor] = useState<LiturgicalColor | undefined>();
  const [solemn, setSolemn] = useState(defaultSolemn(day));
  const [order, setOrder] = useState<ClericalOrder>('archbishop');
  const [step, setStep] = useState<number | null>(null);

  useEffect(() => setDate(weekStart), [weekStart]);
  useEffect(() => {
    setColor(undefined);
    setSolemn(defaultSolemn(day));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  // Design mode: any color can be designed. Sacristy mode: only colors permitted today that the sacristy owns.
  const permitted = permittedColors(day);
  const owned = ownedColors(state.sacristy, order);
  const sacristyColors = permitted.filter((c) => owned.includes(c));
  const pickable = mode === 'design' ? ALL_COLORS : sacristyColors.length ? sacristyColors : permitted;
  const wanted = color && pickable.includes(color) ? color : pickable.includes(permitted[0]) ? permitted[0] : pickable[0];

  const design =
    mode === 'design' ? designFor(state.designs, order, wanted) : ownedDesignFor(state.sacristy, order, wanted);
  const vesting = useMemo(
    () => vestFor(order, day, { color: wanted, anyColor: true, solemn, chasubleStyle: design.chasubleCut as ChasubleStyle }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [date, wanted, solemn, order, design.chasubleCut],
  );
  const sacristyNote =
    mode === 'sacristy'
      ? permitted.filter((c) => !owned.includes(c)).map((c) => `The sacristy has no ${COLOR_INFO[c].name.toLowerCase()} vestments for the ${order}, so ${c} can't be worn.`)
      : [];
  const garments = vesting.garments;
  const total = garments.length;
  // Step 0 is clerical dress, 1..total are the garments in vesting order, total + 1 is the finished design.
  const s = step === null ? total + 1 : Math.min(step, total + 1);
  const current = s >= 1 && s <= total ? garments[s - 1] : null;
  const go = (n: number) => setStep(Math.max(0, Math.min(total + 1, n)));
  const colorName = COLOR_INFO[vesting.color].name;

  return (
    <div className="vestments">
      <div className="vest-days">
        {Array.from({ length: 7 }, (_, i) => weekStart + i).map((n) => {
          const d = toYMD(n);
          const ld = liturgicalDay(d.year, d.month, d.day);
          return (
            <button key={n} className={n === date ? 'active' : ''} onClick={() => setDate(n)} title={ld.title}>
              <Swatch color={ld.color} />
              {WEEKDAY_NAMES[ld.weekday].slice(0, 3)} {d.day}
            </button>
          );
        })}
        <label className="muted">
          or any date{' '}
          <input
            type="date"
            value={toInput(date)}
            onChange={(e) => {
              const [y, m, d] = e.target.value.split('-').map(Number);
              if (y && m && d) setDate(dn(y, m - 1, d));
            }}
          />
        </label>
      </div>

      <h2>{day.title}</h2>
      <div className="muted">
        {longDate(date)} &middot; {vesting.occasion} &middot; {day.season} &middot; worn today:{' '}
        {permitted.map((c) => COLOR_INFO[c].name.toLowerCase()).join(' or ')}
      </div>

      <div className="vest-controls">
        <span className="mode-switch">
          <button className={mode === 'design' ? 'active' : ''} onClick={() => setMode('design')}>Design</button>
          <button className={mode === 'sacristy' ? 'active' : ''} onClick={() => setMode('sacristy')}>What the sacristy has</button>
        </span>
        <span>
          {ORDER_IDS.map((o) => (
            <button key={o} className={o === order ? 'active' : ''} onClick={() => setOrder(o)}>{ORDER_LABEL[o]}</button>
          ))}
        </span>
      </div>
      <div className="vest-controls">
        <span>
          {mode === 'design' ? 'Designing in:' : 'Color:'}{' '}
          {pickable.map((c) => (
            <button key={c} className={`${c === vesting.color ? 'active' : ''} ${permitted.includes(c) ? '' : 'not-today'}`} onClick={() => setColor(c)}
              title={permitted.includes(c) ? 'Worn on this day' : 'Not worn on this day'}>
              <Swatch color={c} /> {COLOR_INFO[c].name}
            </button>
          ))}
        </span>
        <label>
          <input type="checkbox" checked={solemn} onChange={(e) => setSolemn(e.target.checked)} /> Solemn (stational) Mass
        </label>
      </div>
      <SolemnTip day={day} solemn={solemn} order={order} />
      {mode === 'design' && (
        <div className="copy-row muted">
          Each cleric has his own design in each color.{' '}
          <button onClick={() => dispatch({ type: 'COPY_DESIGN', order, color: vesting.color, to: 'colors' })}>
            Copy this to all the {order}&rsquo;s colors
          </button>
          <button onClick={() => dispatch({ type: 'COPY_DESIGN', order, color: vesting.color, to: 'clerics' })}>
            Copy this {colorName.toLowerCase()} design to all three clerics
          </button>
        </div>
      )}

      <div className="vest-workspace">
        <aside className="vest-stage">
          <div className="vest-stage-figure">
            <VestmentFigure vesting={vesting} design={design} appearance={appearanceFor(state.designs, order)} step={Math.min(s, total)} highlight={current?.id ?? null} />
          </div>
          <div className="vest-stage-stats">
            <div className="stage-caption">
              <strong>{mode === 'design' ? 'Your design' : 'From the sacristy'}</strong>
              <span className="muted">
                {' '}&middot; {s === 0 ? 'clerical dress' : current ? `step ${s} of ${total}: ${GARMENTS[current.id].name}` : 'fully vested'}
              </span>
            </div>
            <StatLine name={`${colorName} vestments`} label="Fit" stats={vestmentStats(order, design, vesting.color)} />
            <StatLine name="Alb and linens" stats={linenStats(design)} />
            {order === 'archbishop' && <StatLine name="Insignia" stats={insigniaStats(design)} />}
          </div>
        </aside>

        <div className="vest-steps">
          <div className="step-chips">
            <button className={s === 0 ? 'active' : ''} onClick={() => go(0)}>Clerical dress</button>
            {garments.map((g, i) => (
              <button
                key={g.id}
                className={`${s === i + 1 ? 'active' : ''} ${mode === 'design' && slotsFor(order, g.id).length ? 'has-choices' : ''}`}
                onClick={() => go(i + 1)}
              >
                {i + 1}. {GARMENTS[g.id].name}
              </button>
            ))}
            <button className={s === total + 1 ? 'active' : ''} onClick={() => go(total + 1)}>
              {mode === 'design' ? 'Finished: commission' : 'Sacristy & orders'}
            </button>
          </div>

          <div className="step-nav">
            <button disabled={s === 0} onClick={() => go(s - 1)}>&larr; Back</button>
            <button disabled={s === total + 1} onClick={() => go(s + 1)} className="primary">
              {s === 0 ? 'Begin vesting' : s === total ? 'Finish' : 'Next'} &rarr;
            </button>
          </div>

          {s === 0 && (
            <div className="step-panel">
              <h3>Before vesting</h3>
              <p>
                {order === 'archbishop' ? 'You arrive' : `The ${order} arrives`} in clerical dress: black clerical shirt with the Roman
                collar and black trousers. In the sacristy, the vestments for the day have been laid out in the order they are put on.
              </p>
              {[...sacristyNote, ...vesting.notes].length > 0 && (
                <ul className="day-notes">{[...sacristyNote, ...vesting.notes].map((n) => <li key={n}>{n}</li>)}</ul>
              )}
              {mode === 'design' && (
                <div className="appearance">
                  <h4>Appearance <span className="slot-scope">the {order === 'archbishop' ? 'archbishop (you)' : order}</span></h4>
                  {(Object.keys(APPEARANCE) as AppearanceKey[]).map((k) => (
                    <div key={k} className="appearance-row">
                      <span className="muted">{APPEARANCE[k].label}:</span>
                      {APPEARANCE[k].options.map((o) => (
                        <button
                          key={o.id}
                          className={appearanceFor(state.designs, order)[k] === o.id ? 'active' : ''}
                          onClick={() => dispatch({ type: 'SET_APPEARANCE', order, key: k, value: o.id })}
                        >
                          {o.swatch && <span className="swatch" style={{ background: o.swatch }} />} {o.label}
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              )}
              <p className="muted">
                {mode === 'design'
                  ? 'Press Begin vesting. Steps marked with a dot have design choices.'
                  : 'This shows what the cathedral sacristy actually has. Switch to Design to plan something new.'}
              </p>
            </div>
          )}

          {current && (
            <div className="step-panel">
              <div className="garment-head">
                <h3>{GARMENTS[current.id].name}</h3>
                {current.color && <Swatch color={current.color} />}
                <span className={`rule rule-${current.rule.toLowerCase()}`}>{RULE_LABEL[current.rule]}</span>
                {current.hidden && <span className="muted">(worn underneath)</span>}
              </div>
              <p>{current.note}</p>

              {mode === 'sacristy' && slotsFor(order, current.id).length > 0 && (() => {
                const item = groupOf(slotsFor(order, current.id)[0]);
                const o = ownedFor(state.sacristy, item, order, vesting.color);
                return (
                  <p className="no-choice">
                    In the sacristy: {o ? <>{o.label} (beauty {o.beauty}{o.acquired !== null ? `, acquired ${shortDate(o.acquired)}` : ''})</> : 'nothing'}.
                  </p>
                );
              })()}

              {mode === 'design' && slotsFor(order, current.id).some((k) => groupOf(k) === 'vestments') && (
                <div className="season-tip">
                  <strong>Designing for {colorName.toLowerCase()}</strong> <span className="muted">({SEASON[vesting.color].when})</span>
                  <div>{SEASON[vesting.color].tip}</div>
                  <div className="muted small">
                    Fit is scored for this color: the same choice can suit one season and not another. Cuts are a matter of taste;
                    only cheap polyester scores poorly everywhere.
                  </div>
                </div>
              )}
              {mode === 'design' &&
                slotsFor(order, current.id).map((key) => {
                  const slot = SLOTS[key];
                  return (
                    <div key={key} className="choice-slot">
                      <h4>{slot.label} <span className="slot-scope">{GROUP_NOTE[groupOf(key)]}</span></h4>
                      <div className="muted slot-help">{slot.help}</div>
                      <div className="option-grid">
                        {optionsFor(order, key).map((opt) => (
                          <OptionCard
                            key={opt.id}
                            slot={key}
                            color={vesting.color}
                            opt={opt}
                            selected={design[key] === opt.id}
                            onPick={() => dispatch({ type: 'SET_DESIGN', order, color: vesting.color, key, value: opt.id })}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
              {slotsFor(order, current.id).length === 0 && (
                <p className="no-choice">{NO_CHOICE[current.id] ?? 'No design choices for this item.'}</p>
              )}

              <details>
                <summary>About the {GARMENTS[current.id].name.toLowerCase()}</summary>
                <p>{GARMENTS[current.id].description}</p>
                {GARMENTS[current.id].meaning && <p><em>Meaning:</em> {GARMENTS[current.id].meaning}</p>}
                {GARMENTS[current.id].prayer && (
                  <p className="prayer">&ldquo;{GARMENTS[current.id].prayer}&rdquo;<br /><span className="muted">{PRAYER_SOURCE}</span></p>
                )}
                <p className="source">Source: {GARMENTS[current.id].source}</p>
              </details>
            </div>
          )}

          {s === total + 1 && (
            <div className="step-panel">
              {mode === 'design' && <CommissionPanel state={state} dispatch={dispatch} order={order} color={vesting.color} />}
              <SacristyOverview state={state} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** When a Mass should be celebrated as a solemn (stational) Mass, and what changes. */
function SolemnTip({ day, solemn, order }: { day: LiturgicalDay; solemn: boolean; order: ClericalOrder }) {
  const recommended = defaultSolemn(day);
  const why =
    day.id === 'good-friday'
      ? 'Good Friday is not a Mass: the Celebration of the Passion is stark, without the pallium or the dalmatic beneath the chasuble.'
      : day.weekday === 0
        ? 'It is a Sunday: the cathedral’s principal Mass is celebrated solemnly.'
        : day.level <= 8
          ? `It is a ${day.kind === 'SOLEMNITY' ? 'solemnity' : 'feast'}, celebrated solemnly at the cathedral.`
          : 'It is a weekday or memorial: an ordinary Mass is usual.';
  const effect =
    order === 'archbishop'
      ? 'Solemn adds the dalmatic beneath your chasuble (CE 56) and the pallium (CE 62).'
      : order === 'deacon'
        ? 'At a solemn Mass the deacon always wears the dalmatic; at lesser Masses it may be omitted (GIRM 338).'
        : 'For the priest, nothing changes; solemnity changes what the archbishop and deacon wear.';
  return (
    <div className={`solemn-tip ${solemn !== recommended ? 'off' : ''}`}>
      <strong>{recommended ? 'Solemn recommended.' : 'Not solemn, usually.'}</strong> {why}{' '}
      <span className="muted">
        Use a solemn (stational) Mass for the archbishop&rsquo;s principal celebrations: Sundays, solemnities, and feasts at the
        cathedral, the Easter Triduum, the Chrism Mass, ordinations, and the cathedral&rsquo;s title and dedication (CE 119&ndash;120).
        Not for weekday Masses, memorials, or small celebrations. {effect}
      </span>
      {solemn !== recommended && (
        <div className="solemn-warn">
          {solemn
            ? 'You have made this Mass solemn on a day that usually isn’t. That is allowed (for an ordination, a visit, or a parish anniversary, say), but not the norm.'
            : 'You have made this Mass non-solemn on a day that usually is solemn.'}
        </div>
      )}
    </div>
  );
}

function CommissionPanel({ state, dispatch, order, color }: Props & { order: ClericalOrder; color: LiturgicalColor }) {
  const design = designFor(state.designs, order, color);
  const items: CommissionItem[] = order === 'archbishop' ? ['vestments', 'linens', 'insignia'] : ['vestments', 'linens'];
  const contents: Record<CommissionItem, string> = {
    vestments:
      order === 'deacon' ? 'Dalmatic and stole.' : order === 'priest' ? 'Chasuble and stole.' : 'Chasuble, dalmatic (worn beneath it at solemn Masses), and stole.',
    linens: 'Alb, amice, and cincture. Linens are white whatever the color of the day.',
    insignia: 'Mitres (simple, gold-embroidered, and precious, in your chosen shape), crosier, pectoral cross, and ring.',
  };
  return (
    <div>
      <h3>Commission for the cathedral</h3>
      <p>
        Order this design from a vestment maker. You pay when you order; the work takes weeks for machine embroidery and months
        for hand goldwork, and arrives on a later week. Ordering doesn&rsquo;t use your weekly decision. When it arrives, if it is
        more beautiful than what the sacristy has, Faith and cathedral attendance rise; more for colors worn often (green and white)
        than for rarely used ones (rose, black).
      </p>
      <div className="commission-list">
        {items.map((item) => {
          const c = item === 'vestments' ? color : undefined;
          const stats = statsFor(item, order, design, color);
          const owned = ownedFor(state.sacristy, item, order, c);
          const fx = deliveryEffects(state, item, order, c, stats.beauty);
          const blocked = commissionBlockedReason(state, item, order, c);
          const weeks = leadWeeks(item, order, design);
          return (
            <div key={item} className="commission-card">
              <strong>
                {item === 'vestments' && <Swatch color={color} />} {itemName(item, order, c).replace(/^./, (x) => x.toUpperCase())}
              </strong>
              <div className="muted">{contents[item]}</div>
              <div className="muted">Now: {owned ? `${owned.label} (beauty ${owned.beauty})` : 'none in the sacristy'}</div>
              <div>New: beauty {stats.beauty}, lasts ~{lifespanYears(stats.durability)} years</div>
              <div>Takes about <strong>{weeks} weeks</strong> (arrives the week of {shortDate(state.weekStart + weeks * 7)})</div>
              <div>
                {fx.faith > 0 ? (
                  <span className="good">On arrival: Faith +{fx.faith}{fx.attendance >= 0.1 ? `, cathedral attendance +${fx.attendance}%` : ''}</span>
                ) : (
                  <span className="muted">No more beautiful than what you have: no effect.</span>
                )}
              </div>
              <button disabled={!!blocked} title={blocked ?? ''} onClick={() => dispatch({ type: 'COMMISSION', item, order, color: c })}>
                Order for {formatMoney(stats.cost)}
              </button>
              {blocked && <em className="blocked">{blocked}</em>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SacristyOverview({ state }: { state: GameState }) {
  const { sacristy } = state;
  return (
    <div>
      <h4>The cathedral sacristy</h4>
      <div className="sacristy-table-wrap">
        <table className="sacristy-table">
          <thead>
            <tr>
              <th />
              {ALL_COLORS.map((c) => (
                <th key={c} title={COLOR_INFO[c].name}><Swatch color={c} /></th>
              ))}
              <th>Linens</th>
            </tr>
          </thead>
          <tbody>
            {ORDER_IDS.map((o) => (
              <tr key={o}>
                <th>{ORDER_LABEL[o]}</th>
                {ALL_COLORS.map((c) => {
                  const v = sacristy.colored[colorKey(o, c)];
                  const p = sacristy.pending.find((q) => q.item === 'vestments' && q.order === o && q.color === c);
                  return (
                    <td key={c} title={v ? v.label : 'None'}>
                      {v ? v.beauty : '–'}
                      {p && <span className="on-order" title={`On order, due ${shortDate(p.due)}`}> ⏳</span>}
                    </td>
                  );
                })}
                <td title={sacristy.linens[o]?.label}>{sacristy.linens[o]?.beauty ?? '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="muted small">Numbers are beauty, out of 10. ⏳ = on order.</div>
      <p>Your insignia: {sacristy.insignia.label} <span className="muted">(beauty {sacristy.insignia.beauty})</span></p>

      <h4>On order</h4>
      {sacristy.pending.length === 0 ? (
        <p className="muted">Nothing on order.</p>
      ) : (
        <ul className="sacristy-list">
          {[...sacristy.pending].sort((a, b) => a.due - b.due).map((p) => (
            <li key={p.id}>
              {p.color && <Swatch color={p.color} />} {itemName(p.item, p.order, p.color).replace(/^./, (x) => x.toUpperCase())}: {p.label}.{' '}
              <span className="muted">
                Ordered {shortDate(p.ordered)}, arrives the week of <strong>{shortDate(p.due)}</strong> ({Math.max(0, Math.round((p.due - state.weekStart) / 7))} weeks).
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
