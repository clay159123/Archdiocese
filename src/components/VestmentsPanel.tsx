import { habitInfo } from '../engine/archbishop';
import { useEffect, useMemo, useState, type Dispatch } from 'react';
import type { GarmentId, AppearanceKey, ChasubleStyle, DesignScope, SetPiece, LiturgicalDay, PresetId, OwnedVestments, PendingCommission, Rite, Tier, ClericalOrder, CommissionItem, DesignKey, GameAction, GameState, LiturgicalColor } from '../types';
import { liturgicalDay } from '../engine/calendar';
import { asLiturgicalDay, day1962 } from '../engine/calendar1962';
import { dn, toYMD, WEEKDAY_NAMES } from '../engine/calendar/dates';
import { COLOR_INFO } from '../engine/liturgicalCalendar';
import { defaultSolemn, permittedColors, RITE_NAMES, vestFor } from '../engine/vestments';
import {
  ALL_COLORS,
  appearanceFor,
  fitFor,
  tierFor,
  resolveTier,
  setPieces,
  wearsCope,
  pieceName,
  quoteSet,
  PRESETS,
  rankFit,
  sourceOf,
  overrideCount,
  tierUsage,
  TIERS,
  TIER_NAME,
  TIER_WHEN,
  optionsFor,
  colorKey,
  commissionBlockedReason,
  deliveryEffects,
  designFor,
  storageOf,
  itemForGarment,
  ownedCopeDesign,
  copeStats,
  altarStats,
  ALTAR_KEYS,
  altarKey,
  PER_COLOR,
  type Storage,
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
import { APPEARANCE, MOOD_WORD, SLOTS, type VestOption } from '../data/vestments/options';
import { longDate, shortDate } from '../engine/time';
import { formatMoney } from '../engine/log';
import VestmentFigure from './VestmentFigure';
import SacristyPlanner from './SacristyPlanner';
import ZoomFrame from './ZoomFrame';
import { cathedralDeacon, cathedralPriest, roleLabel, titleOf } from '../engine/clergy';
import ParishVestments from './ParishVestments';
import AltarFigure from './AltarFigure';

const ORDER_LABEL: Record<ClericalOrder, string> = { deacon: 'Deacon', priest: 'Priest', archbishop: 'You (Archbishop)' };
const RULE_LABEL = { LAW: 'Required', CUSTOM: 'Custom', REGIONAL: 'Regional' } as const;
/** Fabric and embroidery multiply the cost of what they're used on. */
const MULTIPLIER_SLOTS: DesignKey[] = ['fabric', 'embroidery'];
const GROUP_NOTE: Record<Storage, string> = {
  colored: 'for this cleric in this color (the set and its cope)',
  linens: 'for this cleric, in every color',
  insignia: 'yours, in every color',
  altar: 'for the cathedral altar, in this color',
  veil: 'the cathedral’s, for every Benediction',
};

/** Candles at Mass: at least two; four or six on Sundays and holy days; seven when the diocesan bishop celebrates (GIRM 117). */
function candlesFor(day: LiturgicalDay, order: ClericalOrder, rite: Rite): { n: number; why: string } {
  if (rite === 'mass' && order === 'archbishop') return { n: 7, why: 'seven, because the diocesan bishop celebrates' };
  if (day.weekday === 0 || day.holyDayOfObligation || day.kind === 'SOLEMNITY') return { n: 6, why: 'six, for a Sunday or holy day' };
  if (day.kind === 'FEAST') return { n: 4, why: 'four, for a feast' };
  return { n: 2, why: 'two, the minimum' };
}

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

/** Choices that are a matter of taste, with no best option. */
const TASTE: DesignKey[] = ['chasubleCut', 'dalmaticCut', 'stoleShape'];

/** The best choice in each of these slots (in the order shown) for one color and set, as a tip. */
function bestChoices(color: LiturgicalColor, tier: Tier, keys: DesignKey[], order: ClericalOrder): string {
  return keys
    .filter((k) => !TASTE.includes(k) && SLOTS[k].options.some((o) => o.mood !== undefined))
    .map((k) => {
      const opts = SLOTS[k].options.filter((o) => !o.onlyFor || o.onlyFor.includes(order));
      const fit = (o: VestOption) => (storageOf(k) === 'colored' ? rankFit(order, k, o, color, tier) : fitFor(o, color, tier));
      const top = Math.max(...opts.map(fit));
      // Ties are all listed; where rank moves a choice, the richer (archbishop) or simpler (deacon) one is shown.
      const best = opts.filter((o) => fit(o) >= top - 0.05).map((o) => o.label.toLowerCase());
      return `${SLOTS[k].label.replace(/ \(.*\)/, '')}: ${best.join(' or ')}`;
    })
    .join(' · ');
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

function OptionCard({ slot, opt, color, tier = 'standard', order = 'archbishop', selected, onPick }: { slot: DesignKey; opt: VestOption; color: LiturgicalColor; tier?: Tier; order?: ClericalOrder; selected: boolean; onPick: () => void }) {
  // Where rank moves this choice a step (the archbishop's embroidery and edging, the deacon's edging),
  // options are judged as the set-level choice they correspond to.
  const fit = (o: VestOption, t: Tier) => (storageOf(slot) === 'colored' ? rankFit(order, slot, o, color, t) : fitFor(o, color, t));
  const cost = MULTIPLIER_SLOTS.includes(slot) ? `×${opt.cost} cost` : opt.cost === 0 ? 'No cost' : formatMoney(opt.cost);
  const seasonal = opt.mood !== undefined;
  return (
    <button className={`option-card ${selected ? 'active' : ''}`} onClick={onPick} aria-pressed={selected}>
      <span className="option-name">{opt.label}</span>
      <span className="option-cost">{cost}</span>
      {seasonal && (
        <span className={`option-mood mood-${MOOD_WORD(opt.mood!).toLowerCase()}`}>{MOOD_WORD(opt.mood!)}</span>
      )}
      {seasonal && (() => {
        // Only the color being designed: which of its sets (Lavish, Standard, Plain) this suits best.
        // A set counts when this option scores at or near the top of its group for that set.
        const rivals = SLOTS[slot].options.filter((o) => !o.onlyFor || o.onlyFor.includes(order));
        const tiers = TIERS.filter((t) => fit(opt, t) >= Math.max(...rivals.map((o) => fit(o, t))) - 0.3);
        const name = COLOR_INFO[color].name.toLowerCase();
        return tiers.length ? (
          <span className="good-for" title="Lavish, Standard, Plain">
            Best for {name}:{' '}
            {tiers.map((t) => (
              <span key={t} className={`tier-mark ${t === tier ? 'here' : ''}`}>{TIER_NAME[t]}</span>
            ))}
          </span>
        ) : (
          <span className="good-for not-ideal">Not ideal for any {name} set</span>
        );
      })()}
      <Pips value={fit(opt, tier)} label={seasonal ? `Fit: ${TIER_NAME[tier]} ${COLOR_INFO[color].name.toLowerCase()}` : 'Beauty'} />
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
  testMode?: boolean;
}

export default function VestmentsPanel({ state, dispatch, testMode = false }: Props) {
  const { weekStart } = state;
  const [date, setDate] = useState(weekStart);
  const ymd = toYMD(date);
  const currentDay = liturgicalDay(ymd.year, ymd.month, ymd.day);

  const [mode, setMode] = useState<Mode>('design');
  const [color, setColor] = useState<LiturgicalColor | undefined>();
  const [solemn, setSolemn] = useState(defaultSolemn(currentDay));
  // Whose vestments: yours, your cathedral's clergy (one set for its priests and deacons), or the parishes'.
  const [whose, setWhose] = useState<'me' | 'clergy' | 'parishes'>('me');
  const [clergyOrder, setClergyOrder] = useState<ClericalOrder>('priest');
  const order: ClericalOrder = whose === 'me' ? 'archbishop' : clergyOrder;
  // The real men at the cathedral, shown in its vestments.
  const priestShown = cathedralPriest(state);
  const deaconShown = cathedralDeacon(state);
  const man = order === 'priest' ? priestShown : order === 'deacon' ? deaconShown : undefined;
  const look = man ? man.appearance : appearanceFor(state.designs, order);
  const [step, setStep] = useState<number | null>(null);
  const [rite, setRite] = useState<Rite>('mass');
  const [form, setForm] = useState<'current' | '1962'>('current');
  const [cappa, setCappa] = useState(false);
  // Mass in the Missal of 1962 follows the calendar of 1962 (8b).
  const day = form === '1962' && rite === 'mass' ? asLiturgicalDay(day1962(ymd.year, ymd.month, ymd.day)) : currentDay;
  // A religious archbishop wears his order's habit in place of the cassock (5g-3).
  const habit = habitInfo(state, rite);
  const [view, setView] = useState<'vesting' | 'altar' | 'planner'>('vesting');
  // The planner's "Customize" opens the designer at this garment's step.
  const [jumpTo, setJumpTo] = useState<GarmentId | null>(null);
  const [pickedTier, setTier] = useState<Tier | undefined>();
  const [scope, setScope] = useState<DesignScope>('mine');
  // Each set has its own natural scope: your own set, or the cathedral's set for its clergy.
  useEffect(() => setScope(whose === 'me' && view !== 'altar' ? 'mine' : 'style'), [whose, view]);

  useEffect(() => setDate(weekStart), [weekStart]);
  useEffect(() => {
    setColor(undefined);
    setTier(undefined);
    setSolemn(defaultSolemn(day));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  // Design mode: any color can be designed. Sacristy mode: only colors permitted today that the sacristy owns.
  const permitted = permittedColors(day);
  const owned = ownedColors(state.sacristy, order);
  const sacristyColors = permitted.filter((c) => owned.includes(c));
  // Benediction is always in white, with the lavish set.
  const benediction = rite === 'benediction' && view === 'vesting';
  const pickable: LiturgicalColor[] = benediction
    ? ['white']
    : mode === 'design' ? ALL_COLORS : sacristyColors.length ? sacristyColors : permitted;
  const wanted = color && pickable.includes(color) ? color : pickable.includes(permitted[0]) ? permitted[0] : pickable[0];

  // The altar is always shown as for Mass; Benediction is always in white.
  const shownRite: Rite = view === 'altar' ? 'mass' : rite;
  // Whether the deacon is permanent or transitional comes from who he is.
  const deaconKind = deaconShown?.kind === 'transitional-deacon' ? 'transitional' : 'permanent';
  const shownColor: LiturgicalColor = shownRite === 'benediction' ? 'white' : wanted;
  // The set the day calls for; in Design you can switch to another set to work on it.
  const dayTier = tierFor(day, shownRite);
  const usage = tierUsage(shownColor);
  const wornToday = shownRite === 'benediction' || permittedColors(day).includes(shownColor);
  // In Design, a set never used in this color can't be chosen; fall back to the most used one.
  const usable = (t: Tier) => usage[t].days > 0;
  const designTier = pickedTier && usable(pickedTier) ? pickedTier : usable(dayTier) ? dayTier : TIERS.reduce((a, b) => (usage[b].days > usage[a].days ? b : a));
  const shownTier: Tier = shownRite === 'benediction' ? 'lavish' : mode === 'design' ? designTier : dayTier;
  const design =
    mode === 'design'
      ? designFor(state.designs, order, shownColor, shownTier)
      : ownedDesignFor(state.sacristy, order, shownColor, shownTier);
  const usedTier = mode === 'sacristy' ? resolveTier(state.sacristy, 'vestments', order, shownColor, shownTier) : shownTier;
  const vesting = useMemo(
    () => {
      const v = vestFor(order, day, {
        color: shownColor, anyColor: true, solemn, rite: shownRite, deaconKind, monsignor: order === 'priest' && man?.monsignor ? man.monsignorRank ?? 'chaplain' : undefined,
        habit: order === 'archbishop' ? habit : undefined,
        form, cappaMagna: order === 'archbishop' && cappa, cardinal: order === 'archbishop' && !!state.archbishop?.cardinal,
        chasubleStyle: design.chasubleCut as ChasubleStyle,
      });
      // From the sacristy: without a cope in this color, the priest presides in alb and stole.
      if (mode === 'sacristy' && !ownedCopeDesign(state.sacristy, order, v.color, shownTier)) v.garments = v.garments.filter((g) => g.id !== 'cope');
      return v;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [date, shownColor, solemn, order, day.id, design.chasubleCut, shownRite, mode, state.sacristy, deaconKind, shownTier, man?.monsignor, man?.monsignorRank, habit?.color, habit?.choir, habit?.cloak, form, cappa, !!state.archbishop?.cardinal],
  );
  const copeDesign = mode === 'sacristy' ? ownedCopeDesign(state.sacristy, order, vesting.color, shownTier) ?? undefined : undefined;
  const sacristyNote =
    mode === 'sacristy'
      ? [
          ...permitted.filter((c) => !owned.includes(c)).map((c) => `The sacristy has no ${COLOR_INFO[c].name.toLowerCase()} vestments for the ${order}, so ${c} can't be worn.`),
          ...(rite !== 'mass' && rite !== 'choir' && rite !== 'house' && !(order === 'deacon' && rite === 'vespers') && !ownedCopeDesign(state.sacristy, order, vesting.color, shownTier)
            ? [`The sacristy has no ${COLOR_INFO[vesting.color].name.toLowerCase()} cope for the ${order}, so he presides in alb and stole.`]
            : []),
        ]
      : [];
  const garments = vesting.garments;
  const total = garments.length;
  // Step 0 is clerical dress, 1..total are the garments in vesting order, total + 1 is the finished design.
  const s = step === null ? total + 1 : Math.min(step, total + 1);
  const current = s >= 1 && s <= total ? garments[s - 1] : null;
  const go = (n: number) => setStep(Math.max(0, Math.min(total + 1, n)));
  useEffect(() => {
    if (!jumpTo) return;
    const i = garments.findIndex((g) => g.id === jumpTo);
    if (i >= 0) setStep(i + 1);
    setJumpTo(null);
  }, [jumpTo, garments]);
  const colorName = `${TIER_NAME[shownTier]} ${COLOR_INFO[vesting.color].name.toLowerCase()}`;

  return (
    <div className="vestments">
      <div className="vest-days">
        {Array.from({ length: 7 }, (_, i) => weekStart + i).map((n) => {
          const d = toYMD(n);
          const ld = form === '1962' && rite === 'mass' ? asLiturgicalDay(day1962(d.year, d.month, d.day)) : liturgicalDay(d.year, d.month, d.day);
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
        <span className="mode-switch" hidden={whose === 'parishes' && view === 'vesting'}>
          <button className={mode === 'design' ? 'active' : ''} onClick={() => setMode('design')}>Design</button>
          <button className={mode === 'sacristy' ? 'active' : ''} onClick={() => setMode('sacristy')}>What the sacristy has</button>
        </span>
        <span>
          <span className="whose-switch">
            <button className={whose === 'me' && view === 'vesting' ? 'active' : ''} onClick={() => { setWhose('me'); setView('vesting'); }}>Me</button>
            <button className={whose === 'clergy' && view === 'vesting' ? 'active' : ''} onClick={() => { setWhose('clergy'); setView('vesting'); }}>My cathedral’s clergy</button>
            <button className={whose === 'parishes' ? 'active' : ''} onClick={() => { setWhose('parishes'); setView('vesting'); }}>The parishes</button>
          </span>
          {whose === 'clergy' && view === 'vesting' && (
            <span className="clergy-switch">
              {(['priest', 'deacon'] as ClericalOrder[]).map((o) => (
                <button key={o} className={o === clergyOrder ? 'active' : ''} onClick={() => setClergyOrder(o)}>
                  {o === 'priest' ? (priestShown ? titleOf(priestShown) : 'Priest') : deaconShown ? titleOf(deaconShown) : 'Deacon'}
                </button>
              ))}
            </span>
          )}
          <button className={view === 'altar' ? 'active' : ''} onClick={() => setView('altar')}>The altar</button>
          <button className={`planner-btn ${view === 'planner' ? 'active' : ''}`} onClick={() => setView('planner')}>Sacristy planner</button>
        </span>
        {view === 'vesting' && whose !== 'parishes' && (
          <span>
            {(Object.keys(RITE_NAMES) as Rite[])
              // Benediction is always in white: in Design it is offered only while designing white.
              .filter((r) => r !== 'benediction' || mode === 'sacristy' || rite === 'benediction' || wanted === 'white')
              .map((r) => (
              <button key={r} className={r === rite ? 'active' : ''} onClick={() => { setRite(r); setStep(null); }}>{RITE_NAMES[r]}</button>
            ))}
          </span>
        )}
      </div>
      {whose === 'parishes' && view === 'vesting' ? (
        <ParishVestments state={state} dispatch={dispatch} />
      ) : view === 'planner' ? (
        <SacristyPlanner
          state={state}
          dispatch={dispatch}
          testMode={testMode}
          onCustomize={(c, t) => {
            setMode('design');
            setView('vesting');
            setRite('mass');
            setColor(c);
            setTier(t);
            setJumpTo(order === 'deacon' ? 'dalmatic' : 'chasuble');
          }}
        />
      ) : (
      <>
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
        {rite === 'mass' && view === 'vesting' && (
          <span className="form-switch" title="The Missal of 1962 (the extraordinary form) is used where the archbishop has authorized it under Traditionis custodes.">
            <button className={form === 'current' ? 'active' : ''} onClick={() => { setForm('current'); setStep(null); }}>Current Missal</button>
            <button className={form === '1962' ? 'active' : ''} onClick={() => { setForm('1962'); setStep(null); }}>Missal of 1962</button>
          </span>
        )}
        {rite === 'mass' && view === 'vesting' && (
          <label>
            <input type="checkbox" checked={solemn} onChange={(e) => setSolemn(e.target.checked)} />{' '}
            {form === '1962' ? (order === 'archbishop' ? 'Pontifical Mass at the throne' : 'Solemn High Mass') : 'Solemn Mass (stational)'}
          </label>
        )}
        {rite === 'choir' && view === 'vesting' && order === 'archbishop' && !habit?.choir && (
          <label title="Violet wool, without ermine: only within his own diocese, on the most solemn feasts (Ut sive sollicite, 1969).">
            <input type="checkbox" checked={cappa} onChange={(e) => { setCappa(e.target.checked); setStep(null); }} /> Cappa magna
          </label>
        )}
      </div>
      <div className="vest-controls tier-row">
        <span>
          Set:{' '}
          {(benediction ? (['lavish'] as Tier[]) : TIERS).map((t) => (
            <button
              key={t}
              disabled={mode === 'sacristy' || !usable(t)}
              className={`${t === shownTier ? 'active' : ''} ${t === dayTier && wornToday ? 'day-tier' : ''}`}
              onClick={() => setTier(t)}
              title={
                usable(t)
                  ? `Used for ${TIER_WHEN[t]}: ${usage[t].days} days a year, ${usage[t].sundays} of them Sundays`
                  : `No day of the year calls for a ${TIER_NAME[t].toLowerCase()} ${COLOR_INFO[shownColor].name.toLowerCase()} set`
              }
            >
              {TIER_NAME[t]}{t === dayTier && wornToday ? ' ★' : ''}{' '}
              <span className="tier-days">{usable(t) ? `${usage[t].days} day${usage[t].days === 1 ? '' : 's'}` : 'never used'}</span>
            </button>
          ))}
        </span>
        <span className="muted small">
          {benediction ? (
            <>Benediction always uses the lavish white set, whatever the day, to honor the Blessed Sacrament.</>
          ) : (
            wornToday ? (
              <>★ This day calls for the <strong>{TIER_NAME[dayTier].toLowerCase()}</strong> set ({TIER_WHEN[dayTier]}).</>
            ) : (
              <>{COLOR_INFO[shownColor].name} is not worn on this day. Days per year are for this color in each set.</>
            )
          )}
          {mode === 'sacristy' && usedTier && usedTier !== dayTier && ` The sacristy has no ${TIER_NAME[dayTier].toLowerCase()} set in this color, so the ${TIER_NAME[usedTier].toLowerCase()} one is used.`}
          {mode === 'design' && !benediction && ' Each color has three sets; the game picks one by the rank of the day.'}
        </span>
      </div>
      <div className="preview-note muted">
        {view === 'altar'
          ? `Preview: the cathedral altar for Mass on ${longDate(date)}.`
          : `Preview: what ${order === 'archbishop' ? 'you wear' : `the ${order} wears`} for ${RITE_NAMES[rite]} on ${longDate(date)}.`}{' '}
        Nothing here is scheduled: on every day the clergy wear the sacristy&rsquo;s vestments in that day&rsquo;s color automatically.
        These controls only let you look at, and design for, any day and rite.
      </div>
      {rite === 'mass' && view === 'vesting' && form === 'current' && <SolemnTip day={day} solemn={solemn} order={order} />}
      {rite !== 'mass' && view === 'vesting' && (
        <div className="solemn-tip">
          {rite === 'vespers' ? (
            <>
              <strong>Vespers (Evening Prayer).</strong> The bishop presides in the cope with mitre and crosier (CE 192); a priest may
              wear the cope over the alb, and a deacon who presides wears the stole (GILOTH 255). Copes are in the color of the day,
              and the mitre follows the rank of the day.
            </>
          ) : rite === 'choir' ? (
            <>
              <strong>Choir dress.</strong> Worn by clergy who attend a liturgy without celebrating it, or pray the Hours in choir.
              {habit && <> As a religious, you may wear your habit with the zucchetto and pectoral cross{habit.choir ? ' (as now)' : ''}, or the bishop&rsquo;s choir dress: choose on your personnel card.</>}
            </>
          ) : rite === 'house' ? (
            <>
              <strong>Everyday dress.</strong> Clerics wear suitable ecclesiastical dress (c. 284): for a bishop, the cassock piped in
              amaranth with the violet sash, zucchetto, pectoral cross, and ring; a religious keeps his habit.
            </>
          ) : (
            <>
              <strong>Exposition and Benediction.</strong> Always in white. The priest or deacon wears alb and stole, and for the
              blessing a white cope and the humeral veil, holding the monstrance through the veil (HCWEOM 92; c. 943).
            </>
          )}
        </div>
      )}
      {mode === 'design' && (
        <div className="scope-panel">
          <div className="scope-row">
            <span className="muted">Changes apply to:</span>
            {(view === 'altar' ? (['style', 'color'] as DesignScope[]) : order === 'archbishop' ? (['mine', 'cleric'] as DesignScope[]) : (['style', 'color', 'cleric'] as DesignScope[])).map((sc) => (
              <button key={sc} className={scope === sc ? 'active' : ''} onClick={() => setScope(sc)}>
                {sc === 'mine'
                  ? `Your own ${TIER_NAME[shownTier].toLowerCase()} set: every color`
                  : sc === 'style'
                    ? `The cathedral’s ${TIER_NAME[shownTier].toLowerCase()} set: every color, priests and deacons`
                    : sc === 'color'
                      ? `${colorName} only`
                      : `${order === 'archbishop' ? 'Your' : `The ${order}’s`} ${colorName.toLowerCase()} only`}
              </button>
            ))}
          </div>
          <div className="scope-row">
            <span className="muted">Start from a style:</span>
            {(['gothic', 'roman', 'simple', 'recommended'] as PresetId[]).map((pr) => (
              <button
                key={pr}
                title={pr === 'recommended' ? 'The best choice for each color and set, applied only where “Changes apply to” points; your cuts are kept' : `${PRESETS[pr].description} Applied only where “Changes apply to” points.`}
                onClick={() => {
                  // Only where "Changes apply to" points.
                  const where = scope === 'mine'
                    ? `your own ${TIER_NAME[shownTier].toLowerCase()} set (every color)`
                    : scope === 'style'
                      ? `the ${TIER_NAME[shownTier].toLowerCase()} set in every color`
                      : scope === 'color'
                        ? `${colorName.toLowerCase()} in the ${TIER_NAME[shownTier].toLowerCase()} set only`
                        : `the ${order}’s ${colorName.toLowerCase()} in the ${TIER_NAME[shownTier].toLowerCase()} set only`;
                  if (window.confirm(`Apply this style to ${where}? Your changes there are replaced; nothing else changes.`)) {
                    dispatch({ type: 'APPLY_PRESET', preset: pr, scope, order, color: shownColor, tier: shownTier });
                  }
                }}
              >
                {pr === 'recommended' ? 'Recommended for each season' : PRESETS[pr].name}
              </button>
            ))}
          </div>
          <div className="muted small">
            {order === 'archbishop'
              ? <>Your vestments start from the cathedral&rsquo;s set, a step richer in embroidery and edging. Change anything here and it
                  becomes your own, in every color, whatever the cathedral&rsquo;s clergy wear.</>
              : <>One set each for lavish, standard, and plain is shared by the cathedral&rsquo;s priests and deacons in every color, and by
                  the cope and altar; the deacon&rsquo;s is a step simpler in edging. You wear it too, except where you have made your own.</>}
          </div>
        </div>
      )}

      <div className="vest-workspace">
        <aside className="vest-stage">
          <ZoomFrame key={view}>
          <div className="vest-stage-figure">
            {view === 'altar' ? (
              <AltarFigure color={vesting.color} design={design} arms={state.arms} candles={candlesFor(day, order, 'mass').n} />
            ) : (
              <VestmentFigure
                vesting={vesting}
                design={design}
                copeDesign={copeDesign}
                arms={state.arms}
                appearance={look}
                step={Math.min(s, total)}
                highlight={current?.id ?? null}
                monsignor={order === 'priest' && man?.monsignor ? man.monsignorRank ?? 'chaplain' : undefined}
                habit={order === 'archbishop' ? habit : undefined}
              />
            )}
          </div>
          </ZoomFrame>
          <div className="vest-stage-stats">
            <div className="stage-caption">
              <strong>{mode === 'design' ? 'Your design' : 'From the sacristy'}</strong>
              <span className="muted">
                {' '}&middot; {s === 0 ? 'clerical dress' : current ? `step ${s} of ${total}: ${GARMENTS[current.id].name}` : 'fully vested'}
              </span>
            </div>
            {view === 'altar' ? (
              <>
                <StatLine name={`${colorName} altar`} label="Fit" stats={altarStats(design, vesting.color, shownTier)} />
                <div className="muted small">Candles: {candlesFor(day, order, 'mass').why} (GIRM 117).</div>
              </>
            ) : (
              <>
                <StatLine name={`${colorName} vestments`} label="Fit" stats={vestmentStats(order, design, vesting.color, shownTier)} />
                {garments.some((g) => g.id === 'cope') && <StatLine name={`${colorName} cope`} label="Fit" stats={copeStats(copeDesign ?? design, vesting.color, shownTier)} />}
                <StatLine name="Alb and linens" stats={linenStats(design)} />
                {order === 'archbishop' && <StatLine name="Insignia" stats={insigniaStats(design)} />}
              </>
            )}
          </div>
        </aside>

        {view === 'altar' && (
          <div className="vest-steps">
            <AltarPanel state={state} dispatch={dispatch} testMode={testMode} color={vesting.color} tier={shownTier} mode={mode} scope={scope} />
          </div>
        )}
        <div className="vest-steps" hidden={view === 'altar'}>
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
              {man && (
                <p className="muted">
                  {titleOf(man)}, {man.kind === 'permanent-deacon' ? 'a permanent deacon' : man.kind === 'transitional-deacon' ? 'a transitional deacon' : roleLabel(man, state.parishes).toLowerCase()}, wears the cathedral&rsquo;s vestments here. Whoever is assigned to the cathedral is shown.
                </p>
              )}
              <p>
                {order === 'deacon' && deaconKind === 'permanent'
                  ? 'The permanent deacon arrives in ordinary clothes. Permanent deacons are not bound to clerical dress (c. 288), and in most US dioceses they wear it only if the bishop permits; under the alb a suit is usual, without a cassock.'
                  : `${order === 'archbishop' ? 'You arrive' : `The ${order} arrives`} in clerical dress: black clerical shirt with the Roman collar and black trousers${order === 'deacon' ? ', as a transitional deacon is a cleric bound to clerical dress (c. 284)' : ''}.`}{' '}
                In the sacristy, the vestments for the day have been laid out in the order they are put on.
              </p>
              {[...sacristyNote, ...vesting.notes].length > 0 && (
                <ul className="day-notes">{[...sacristyNote, ...vesting.notes].map((n) => <li key={n}>{n}</li>)}</ul>
              )}
              {mode === 'design' && (
                <div className="appearance">
                  <h4>Appearance <span className="slot-scope">{man ? titleOf(man) : 'you'}</span></h4>
                  {(Object.keys(APPEARANCE) as AppearanceKey[]).map((k) => (
                    <div key={k} className="appearance-row">
                      <span className="muted">{APPEARANCE[k].label}:</span>
                      {APPEARANCE[k].options.map((o) => (
                        <button
                          key={o.id}
                          className={look[k] === o.id ? 'active' : ''}
                          onClick={() => dispatch(man ? { type: 'SET_CLERIC_APPEARANCE', id: man.id, key: k, value: o.id } : { type: 'SET_APPEARANCE', order, key: k, value: o.id })}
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
                const item = itemForGarment(current.id);
                const o = item ? ownedFor(state.sacristy, item, order, vesting.color, shownTier, true) : undefined;
                return (
                  <p className="no-choice">
                    In the sacristy: {o ? <>{o.label} (beauty {o.beauty}{o.acquired !== null ? `, acquired ${shortDate(o.acquired)}` : ''})</> : 'nothing'}.
                  </p>
                );
              })()}

              {mode === 'design' && slotsFor(order, current.id).some((k) => storageOf(k) === 'colored') && (
                <div className="season-tip">
                  <strong>Designing the {colorName} set</strong> <span className="muted">({SEASON[vesting.color].when})</span>
                  <div>{SEASON[vesting.color].tip}</div>
                  <ul className="tier-tips">
                    {TIERS.map((t) => (
                      <li key={t} className={t === shownTier ? 'current' : ''}>
                        <strong>{TIER_NAME[t]}</strong> <span className="muted">({TIER_WHEN[t]})</span>:{' '}
                        {tierUsage(vesting.color)[t].days === 0
                          ? <span className="muted">never used for {COLOR_INFO[vesting.color].name.toLowerCase()}</span>
                          : bestChoices(vesting.color, t, slotsFor(order, current.id), order)}
                      </li>
                    ))}
                  </ul>
                  <div className="muted small">
                    Fit is scored for this color and set: the same choice can suit one season or set and not another. Cuts are a
                    matter of taste; only cheap polyester scores poorly everywhere. Each option shows which of this color&rsquo;s sets it
                    suits best.
                  </div>
                </div>
              )}
              {mode === 'design' &&
                slotsFor(order, current.id)
                  // The lining only matters under a lace alb.
                  .filter((key) => key !== 'laceUnderlay' || design.albStyle === 'lace' || design.albStyle === 'deep-lace')
                  // On the chasuble, the trim color has nothing to color without orphreys, a symbol, or edging.
                  .filter((key) => !(key === 'orphreyColor' && current.id === 'chasuble' && design.orphrey === 'none' && design.symbol === 'none' && design.edging === 'none'))
                  .map((key) => {
                  const slot = SLOTS[key];
                  return (
                    <div key={key} className="choice-slot">
                      <h4>
                        {slot.label}{' '}
                        {storageOf(key) === 'colored' ? (
                          <SourceTag state={state} dispatch={dispatch} order={order} color={vesting.color} tier={shownTier} k={key} />
                        ) : (
                          <span className="slot-scope">{GROUP_NOTE[storageOf(key)]}</span>
                        )}
                      </h4>
                      <div className="muted slot-help">{slot.help}</div>
                      <div className="option-grid">
                        {optionsFor(order, key).map((opt) => (
                          <OptionCard
                            key={opt.id}
                            slot={key}
                            color={vesting.color}
                            tier={shownTier}
                            order={order}
                            opt={opt}
                            selected={design[key] === opt.id}
                            onPick={() => dispatch({ type: 'SET_DESIGN', order, color: vesting.color, tier: shownTier, key, value: opt.id, scope })}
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
              {mode === 'design' && (
                <>
                  <SetOrderPanel key={`${vesting.color}:${shownTier}`} state={state} dispatch={dispatch} testMode={testMode} color={vesting.color} tier={shownTier} />
                  <details className="separate-orders">
                    <summary>Or order {order === 'archbishop' ? 'your' : `the ${order}’s`} pieces separately (also linens, insignia, and the humeral veil)</summary>
                    <CommissionPanel state={state} dispatch={dispatch} testMode={testMode} order={order} color={vesting.color} tier={shownTier} items={commissionItems(order, vesting.color, shownTier)} intro={false} />
                  </details>
                </>
              )}
              <SacristyOverview state={state} dispatch={dispatch} testMode={testMode} />
            </div>
          )}
        </div>
      </div>
      </>
      )}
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

function commissionItems(order: ClericalOrder, color: LiturgicalColor, tier: Tier): CommissionItem[] {
  const cope = wearsCope(order, color, tier) ? (['cope'] as CommissionItem[]) : [];
  return order === 'archbishop'
    ? ['vestments', ...cope, 'linens', 'insignia', 'veil']
    : ['vestments', ...cope, 'linens', 'veil'];
}

/** Where a choice comes from (the set style, a color change, rank, or a cleric change), with a way to reset. */
function SourceTag({ state, dispatch, order, color, tier, k }: Props & { order: ClericalOrder; color: LiturgicalColor; tier: Tier; k: DesignKey }) {
  const src = sourceOf(state.designs, order, color, tier, k);
  const cname = COLOR_INFO[color].name.toLowerCase();
  const others = overrideCount(state.designs, tier, k);
  const reset = (level: 'color' | 'cleric') => (
    <button className="link-btn" onClick={() => dispatch({ type: 'CLEAR_OVERRIDE', order, color, tier, key: k, level })}>reset</button>
  );
  return (
    <span className={`source-tag source-${src}`}>
      {src === 'cleric' && <>changed for {order === 'archbishop' ? 'you' : `the ${order}`} in {cname} · {reset('cleric')}</>}
      {src === 'mine' && <>your own set · <button className="link-btn" onClick={() => dispatch({ type: 'CLEAR_MINE', tier, key: k })}>follow the cathedral&rsquo;s</button></>}
      {src === 'color' && <>changed for {cname} · {reset('color')}</>}
      {src === 'rank' && <>from the {TIER_NAME[tier].toLowerCase()} style, a step {order === 'archbishop' ? 'richer for you' : 'simpler for the deacon'}</>}
      {(src === 'style' || src === 'default') && <>from the {TIER_NAME[tier].toLowerCase()} style{others ? ` (changed in ${others} color${others === 1 ? '' : 's'})` : ''}</>}
    </span>
  );
}

/** Orders a whole matching set at once: every cleric's vestments and cope, and the altar, arriving together. */
function SetOrderPanel({ state, dispatch, testMode, color, tier }: Props & { color: LiturgicalColor; tier: Tier }) {
  const all = setPieces(color, tier);
  const full = quoteSet(state, color, tier, all);
  const [chosen, setChosen] = useState<boolean[]>(() => full.pieces.map((x) => !x.blocked));
  const picked: SetPiece[] = all.filter((_, i) => chosen[i]);
  const quote = quoteSet(state, color, tier, picked);
  const name = `${TIER_NAME[tier].toLowerCase()} ${COLOR_INFO[color].name.toLowerCase()} set`;
  const usable = quote.pieces.filter((x) => !x.blocked).length;
  const short = quote.cost > state.resources.treasury;
  return (
    <div className="set-order">
      <h3>Order the {name}</h3>
      <p className="muted small">
        Everything in the set is made together and arrives together, on the date of the piece that takes longest. You pay when you
        order; it doesn&rsquo;t use your weekly decision.
      </p>
      <table className="set-table">
        <tbody>
          {full.pieces.map((x, i) => (
            <tr key={i} className={x.blocked ? 'blocked-row' : ''}>
              <td>
                <label>
                  <input
                    type="checkbox"
                    disabled={!!x.blocked}
                    checked={!x.blocked && chosen[i]}
                    onChange={(e) => setChosen((c) => c.map((v, j) => (j === i ? e.target.checked : v)))}
                  />{' '}
                  {pieceName(x.piece)}
                </label>
              </td>
              <td>{x.blocked ? <em className="muted">{x.blocked.replace(/\.$/, '')}</em> : <>fit {x.fit}</>}</td>
              <td>{x.blocked ? '' : formatMoney(x.cost)}</td>
              <td>{x.blocked ? '' : `${x.weeks} wk`}</td>
              <td className="good">{!x.blocked && x.faith > 0 ? `Faith +${x.faith}` : ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="set-total">
        <strong>{usable} piece{usable === 1 ? '' : 's'}: {formatMoney(quote.cost)}</strong>
        {usable > 0 && <> &middot; arrives the week of {shortDate(state.weekStart + quote.weeks * 7)} ({quote.weeks} weeks)</>}
        {quote.faith > 0 && <> &middot; <span className="good">Faith +{quote.faith} on arrival</span></>}
      </div>
      <div className="set-buttons">
        <button className="primary" disabled={!usable || short} onClick={() => dispatch({ type: 'ORDER_SET', color, tier, pieces: picked })}>
          Order the set for {formatMoney(quote.cost)}
        </button>
        {testMode && (
          <button className="rush" disabled={!usable || short} onClick={() => dispatch({ type: 'ORDER_SET', color, tier, pieces: picked, rush: true })}>
            Rush order: receive now
          </button>
        )}
        {short && <em className="blocked">Not enough money in the treasury.</em>}
      </div>
    </div>
  );
}

function CommissionPanel({ state, dispatch, testMode, order, color, tier, items, intro = true }: Props & { order: ClericalOrder; color: LiturgicalColor; tier: Tier; items: CommissionItem[]; intro?: boolean }) {
  const design = designFor(state.designs, order, color, tier);
  const contents: Record<CommissionItem, string> = {
    vestments:
      order === 'deacon' ? 'Dalmatic and stole.' : order === 'priest' ? 'Chasuble and stole.' : 'Chasuble, dalmatic (worn beneath it at solemn Masses), and stole.',
    cope: 'A cope in this color, matching the set, for Vespers, processions, and (in white) Benediction.',
    linens: 'Alb, amice, and cincture. Linens are white whatever the color of the day.',
    insignia: 'Mitres (simple, gold-embroidered, and precious, in your chosen shape), crosier, pectoral cross, and ring.',
    veil: 'The humeral veil for Benediction, always white. One for the cathedral.',
    altar: 'Frontal, chalice veil, and burse in this color for the cathedral altar.',
  };
  return (
    <div>
      {intro && <h3>Commission for the cathedral</h3>}
      {intro && <p>
        Order this design from a vestment maker. You pay when you order; the work takes weeks for machine embroidery and months
        for hand goldwork, and arrives on a later week. Ordering doesn&rsquo;t use your weekly decision. When it arrives, if it is
        more beautiful than what the sacristy has, Faith and cathedral attendance rise; more for colors worn often (green and white)
        than for rarely used ones (rose, black).
      </p>}
      <div className="commission-list">
        {items.map((item) => {
          const c = PER_COLOR.includes(item) ? color : undefined;
          const t = c ? tier : undefined;
          const stats = statsFor(item, order, design, color, tier);
          const owned = ownedFor(state.sacristy, item, order, c, tier);
          const usedNow = c && !owned ? ownedFor(state.sacristy, item, order, c, tier, true) : undefined;
          const fx = deliveryEffects(state, item, order, c, stats.beauty, tier);
          const blocked = commissionBlockedReason(state, item, order, c, tier);
          const weeks = leadWeeks(item, order, design);
          return (
            <div key={item} className="commission-card">
              <strong>
                {c && <Swatch color={c} />} {itemName(item, order, c, t).replace(/^./, (x) => x.toUpperCase())}
              </strong>
              <div className="muted">{contents[item]}</div>
              <div className="muted">
                Now: {owned ? `${owned.label} (beauty ${owned.beauty})` : usedNow ? `none of its own; those days use another set (${usedNow.label})` : 'none in the sacristy'}
              </div>
              <div>New: beauty {stats.beauty}, lasts ~{lifespanYears(stats.durability)} years</div>
              <div>Takes about <strong>{weeks} weeks</strong> (arrives the week of {shortDate(state.weekStart + weeks * 7)})</div>
              <div>
                {fx.faith > 0 ? (
                  <span className="good">On arrival: Faith +{fx.faith}{fx.attendance >= 0.1 ? `, cathedral attendance +${fx.attendance}%` : ''}</span>
                ) : (
                  <span className="muted">No more beautiful than what you have: no effect.</span>
                )}
              </div>
              <button disabled={!!blocked} title={blocked ?? ''} onClick={() => dispatch({ type: 'COMMISSION', item, order, color: c, tier: t })}>
                Order for {formatMoney(stats.cost)}
              </button>
              {testMode && (
                <button className="rush" disabled={!!blocked} title={blocked ?? 'Test mode: pay the same price and receive it now'}
                  onClick={() => dispatch({ type: 'RUSH_ORDER', item, order, color: c, tier: t })}>
                  Rush order: receive now for {formatMoney(stats.cost)}
                </button>
              )}
              {blocked && <em className="blocked">{blocked}</em>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** One cell of the sacristy table: the lavish, standard, and plain sets in one color. */
function TierCell({ color, get, pending }: { color: LiturgicalColor; get: (t: Tier) => OwnedVestments | undefined; pending: (t: Tier) => PendingCommission | undefined }) {
  const used = TIERS.filter((t) => tierUsage(color)[t].days > 0);
  return (
    <td className="tier-cell">
      {used.map((t) => {
        const v = get(t);
        const p = pending(t);
        return (
          <div key={t} title={`${TIER_NAME[t]}: ${v ? v.label : 'none'}${p ? ` (on order, due ${shortDate(p.due)})` : ''}`}>
            <span className="tier-letter">{TIER_NAME[t][0]}</span> {v ? v.beauty : '–'}
            {p && ' ⏳'}
          </div>
        );
      })}
    </td>
  );
}

function SacristyOverview({ state, dispatch, testMode }: Props) {
  const { sacristy } = state;
  const pend = (item: CommissionItem, o: ClericalOrder | null, c: LiturgicalColor) => (t: Tier) =>
    sacristy.pending.find((q) => q.item === item && (o === null || q.order === o) && q.color === c && (q.tier ?? 'standard') === t);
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
                {ALL_COLORS.map((c) => (
                  <TierCell key={c} color={c} get={(t) => sacristy.colored[colorKey(o, c, t)]} pending={pend('vestments', o, c)} />
                ))}
                <td title={sacristy.linens[o]?.label}>{sacristy.linens[o]?.beauty ?? '–'}</td>
              </tr>
            ))}
            {ORDER_IDS.map((o) => (
              <tr key={`cope-${o}`} className="cope-row">
                <th>{ORDER_LABEL[o].replace('You (Archbishop)', 'Your')} cope</th>
                {ALL_COLORS.map((c) =>
                  // A deacon wears a cope only for Benediction, in white.
                  o === 'deacon' && c !== 'white' ? (
                    <td key={c} />
                  ) : (
                    <TierCell key={c} color={c} get={(t) => sacristy.copes[colorKey(o, c, t)]} pending={pend('cope', o, c)} />
                  ),
                )}
                <td />
              </tr>
            ))}
            <tr className="altar-row">
              <th>Altar</th>
              {ALL_COLORS.map((c) => (
                <TierCell key={c} color={c} get={(t) => sacristy.altar[altarKey(c, t)]} pending={pend('altar', null, c)} />
              ))}
              <td />
            </tr>
          </tbody>
        </table>
      </div>
      <div className="muted small">L, S, P: the lavish, standard, and plain sets (only those the color uses). Numbers are beauty or fit, out of 10; – means none (the nearest set is used). ⏳ = on order.</div>
      <p>
        Your insignia: {sacristy.insignia.label} <span className="muted">(beauty {sacristy.insignia.beauty})</span>
        <br />
        Humeral veil: {sacristy.veil?.label ?? 'none'} {sacristy.veil && <span className="muted">(beauty {sacristy.veil.beauty})</span>}
      </p>

      <h4>On order</h4>
      {sacristy.pending.length === 0 ? (
        <p className="muted">Nothing on order.</p>
      ) : (
        <ul className="sacristy-list">
          {[...sacristy.pending].sort((a, b) => a.due - b.due).map((p) => (
            <li key={p.id}>
              {p.color && <Swatch color={p.color} />} {itemName(p.item, p.order, p.color, p.tier).replace(/^./, (x) => x.toUpperCase())}: {p.label}.{' '}
              <span className="muted">
                Ordered {shortDate(p.ordered)}, arrives the week of <strong>{shortDate(p.due)}</strong> ({Math.max(0, Math.round((p.due - state.weekStart) / 7))} weeks).
              </span>
              {testMode && <button className="rush small-btn" onClick={() => dispatch({ type: 'DELIVER_NOW', id: p.id })}>Rush: deliver now</button>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function AltarPanel({ state, dispatch, testMode, color, tier, mode, scope }: Props & { color: LiturgicalColor; tier: Tier; mode: Mode; scope: DesignScope }) {
  const design = designFor(state.designs, 'archbishop', color, tier);
  const owned = ownedFor(state.sacristy, 'altar', 'archbishop', color, tier, true);
  return (
    <div className="step-panel">
      <h3>The cathedral altar: {TIER_NAME[tier].toLowerCase()} {COLOR_INFO[color].name.toLowerCase()}</h3>
      <p>
        The altar is covered with at least one white cloth (GIRM 304), with a crucifix on or near it (GIRM 308) and candles
        (GIRM 117). A frontal (antependium) in the color of the day is a permitted custom. The chalice waits on the credence table,
        covered with a veil of the day&rsquo;s color or white (GIRM 118).
      </p>
      {mode === 'sacristy' ? (
        <p className="no-choice">In the sacristy: {owned ? `${owned.label} (fit ${owned.beauty})` : 'nothing in this color; the white cloth alone is used'}.</p>
      ) : (
        <>
          <div className="season-tip">
            <strong>Designing the {TIER_NAME[tier].toLowerCase()} {COLOR_INFO[color].name.toLowerCase()} altar</strong> <span className="muted">({SEASON[color].when}; this set: {TIER_WHEN[tier]})</span>
            <div>{SEASON[color].tip}</div>
            <ul className="tier-tips">
              {TIERS.map((t) => (
                <li key={t} className={t === tier ? 'current' : ''}>
                  <strong>{TIER_NAME[t]}</strong>: {(['frontal', 'chaliceVeil', 'burse'] as DesignKey[])
                    .map((k) => SLOTS[k].options.reduce((a, b) => (fitFor(b, color, t) > fitFor(a, color, t) ? b : a)).label)
                    .join(', ')}.
                </li>
              ))}
            </ul>
            <div className="muted small">The altar is what the whole congregation looks at, so a fitting frontal counts for more than any one vestment.</div>
          </div>
          {ALTAR_KEYS.map((key) => (
            <div key={key} className="choice-slot">
              <h4>{SLOTS[key].label} <SourceTag state={state} dispatch={dispatch} order="archbishop" color={color} tier={tier} k={key} /></h4>
              <div className="muted slot-help">{SLOTS[key].help}</div>
              <div className="option-grid">
                {SLOTS[key].options.map((opt) => (
                  <OptionCard key={opt.id} slot={key} color={color} tier={tier} opt={opt} selected={design[key] === opt.id}
                    onPick={() => dispatch({ type: 'SET_DESIGN', order: 'archbishop', color, tier, key, value: opt.id, scope })} />
                ))}
              </div>
            </div>
          ))}
          <h4>Order for the cathedral</h4>
          <CommissionPanel state={state} dispatch={dispatch} testMode={testMode} order="archbishop" color={color} tier={tier} items={['altar']} intro={false} />
        </>
      )}
    </div>
  );
}
