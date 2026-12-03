import type {
  ClericalOrder,
  CommissionItem,
  DesignKey,
  GameState,
  GarmentId,
  LiturgicalColor,
  OwnedVestments,
  Sacristy,
  VestmentDesign,
} from '../types';
import { option, SLOTS } from '../data/vestments/options';
import { addLog, clamp, formatMoney } from './log';
import { diminishing } from './actions';
import { COLOR_INFO } from './liturgicalCalendar';

// Design choices, their combined stats, and commissioning new vestments for the cathedral.

/** Which design choices belong to each vesting step. Fabric and embroidery go with the outer vestment. */
export function slotsFor(order: ClericalOrder, garment: GarmentId): DesignKey[] {
  switch (garment) {
    case 'amice': return ['amice'];
    case 'alb': return ['albStyle'];
    case 'cincture': return ['cincture'];
    case 'pectoral-cross': return ['pectoralCross'];
    case 'stole': return ['stoleShape'];
    case 'dalmatic': return order === 'deacon' ? ['dalmaticCut', 'fabric', 'orphrey', 'embroidery'] : ['dalmaticCut'];
    case 'chasuble': return ['chasubleCut', 'fabric', 'orphrey', 'symbol', 'embroidery'];
    case 'mitre': return ['mitreStyle'];
    case 'crosier': return ['crosier'];
    case 'ring': return ['ring'];
    default: return [];
  }
}

/** Why some garments have no design choices. */
export const NO_CHOICE: Partial<Record<GarmentId, string>> = {
  cassock:
    'The cassock is everyday clerical dress, not a vestment, so it is not part of the design. A bishop’s cassock has amaranth-red piping and buttons (Ut sive sollicite, 1969).',
  zucchetto:
    'Not a design choice: a bishop’s zucchetto is violet (amethyst), a cardinal’s scarlet, the Pope’s white (Ut sive sollicite, 1969).',
  pallium:
    'Not a design choice: the pallium is woven from the wool of lambs blessed on the feast of St. Agnes and blessed by the Pope on the Solemnity of Sts. Peter and Paul for new metropolitan archbishops. It is always white wool with black crosses.',
};

export interface Stats {
  cost: number;
  beauty: number;
  durability: number;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** A matching set in one color: chasuble, two dalmatics (deacon and archbishop), and two stoles. */
export function setStats(d: VestmentDesign): Stats {
  const fabric = option('fabric', d);
  const cut = option('chasubleCut', d);
  const dalmatic = option('dalmaticCut', d);
  const stole = option('stoleShape', d);
  const orphrey = option('orphrey', d);
  const symbol = option('symbol', d);
  const work = option('embroidery', d);
  const garments = (cut.cost + 2 * dalmatic.cost + 2 * stole.cost) * fabric.cost;
  // Orphreys on the chasuble and both dalmatics; the symbol on the chasuble only.
  const decoration = (3 * orphrey.cost + symbol.cost) * work.cost;
  const decorationBeauty = (orphrey.beauty + symbol.beauty) / 2;
  return {
    cost: Math.round((garments + decoration) / 10) * 10,
    beauty: round1(0.25 * cut.beauty + 0.35 * fabric.beauty + 0.2 * decorationBeauty + 0.2 * work.beauty),
    durability: round1(0.5 * fabric.durability + 0.3 * cut.durability + 0.2 * work.durability),
  };
}

function combine(keys: DesignKey[], weights: number[], d: VestmentDesign): Stats {
  const opts = keys.map((k) => option(k, d));
  const total = weights.reduce((a, b) => a + b, 0);
  return {
    cost: opts.reduce((sum, o) => sum + o.cost, 0),
    beauty: round1(opts.reduce((sum, o, i) => sum + o.beauty * weights[i], 0) / total),
    durability: round1(opts.reduce((sum, o, i) => sum + o.durability * weights[i], 0) / total),
  };
}

export const linenStats = (d: VestmentDesign) => combine(['albStyle', 'amice', 'cincture'], [3, 1, 1], d);
export const insigniaStats = (d: VestmentDesign) => combine(['mitreStyle', 'crosier', 'pectoralCross', 'ring'], [3, 2, 1, 1], d);

export function statsFor(item: CommissionItem, d: VestmentDesign): Stats {
  return item === 'set' ? setStats(d) : item === 'linens' ? linenStats(d) : insigniaStats(d);
}

/** Roughly how many years of regular use before the item needs replacing. */
export const lifespanYears = (durability: number) => Math.max(1, Math.round(durability * 2.5));

export function describeDesign(item: CommissionItem, d: VestmentDesign): string {
  const l = (k: DesignKey) => option(k, d).label;
  if (item === 'set') {
    const symbol = d.symbol === 'none' ? '' : `, ${l('symbol')}`;
    return `${l('chasubleCut')} cut, ${l('fabric').toLowerCase()}, ${l('orphrey').toLowerCase()} orphreys${symbol}, ${l('embroidery').toLowerCase()}`;
  }
  if (item === 'linens') return `${l('albStyle')} alb, ${l('amice').toLowerCase()} amice, ${l('cincture').toLowerCase()} cincture`;
  return `${l('mitreStyle')} mitre, ${l('crosier').toLowerCase()} crosier, ${l('pectoralCross').toLowerCase()} cross, ${l('ring').toLowerCase()} ring`;
}

const old = (label: string, beauty: number, durability: number): OwnedVestments => ({ label, beauty, durability, acquired: null });

/** The cathedral starts with serviceable, unremarkable vestments, and nothing in rose, gold, or black. */
export function startingSacristy(): Sacristy {
  return {
    sets: {
      white: old('Older polyester set', 4, 5),
      green: old('Older polyester set', 4, 5),
      violet: old('Older polyester set', 4, 5),
      red: old('Older polyester set', 4, 5),
    },
    linens: old('Plain polyester-blend albs', 4, 6),
    insignia: old('Inherited from your predecessor: low mitres, wooden crosier', 5, 7),
  };
}

export function ownedFor(sacristy: Sacristy, item: CommissionItem, color?: LiturgicalColor): OwnedVestments | undefined {
  if (item === 'set') return color ? sacristy.sets[color] : undefined;
  return sacristy[item];
}

/** Gain from replacing what the cathedral owns with something more beautiful. With nothing owned, the baseline is 2. */
export function improvement(state: GameState, item: CommissionItem, color?: LiturgicalColor): number {
  const owned = ownedFor(state.sacristy, item, color);
  return round1(statsFor(item, state.vestmentDesign).beauty - (owned?.beauty ?? 2));
}

const EFFECT_WEIGHT: Record<CommissionItem, number> = { set: 0.6, linens: 0.3, insignia: 0.3 };

export function commissionEffects(state: GameState, item: CommissionItem, color?: LiturgicalColor) {
  const gain = Math.max(0, improvement(state, item, color));
  const scale = EFFECT_WEIGHT[item] * gain;
  return {
    faith: round1(diminishing(scale, state.resources.faith)),
    attendance: round1(scale * 0.4),
  };
}

export function commissionBlockedReason(state: GameState, item: CommissionItem, color?: LiturgicalColor): string | null {
  if (item === 'set' && (!color || color === 'none')) return 'Choose a color.';
  if (statsFor(item, state.vestmentDesign).cost > state.resources.treasury) return 'Not enough money in the treasury.';
  return null;
}

export function commission(state: GameState, item: CommissionItem, color?: LiturgicalColor): GameState {
  if (commissionBlockedReason(state, item, color)) return state;
  const stats = statsFor(item, state.vestmentDesign);
  const fx = commissionEffects(state, item, color);
  const owned: OwnedVestments = {
    label: describeDesign(item, state.vestmentDesign),
    beauty: stats.beauty,
    durability: stats.durability,
    acquired: state.weekStart,
  };
  const sacristy: Sacristy =
    item === 'set'
      ? { ...state.sacristy, sets: { ...state.sacristy.sets, [color!]: owned } }
      : { ...state.sacristy, [item]: owned };
  const next: GameState = {
    ...state,
    sacristy,
    resources: {
      ...state.resources,
      treasury: state.resources.treasury - stats.cost,
      faith: clamp(state.resources.faith + fx.faith, 0, 100),
    },
    parishes: state.parishes.map((p) =>
      p.id === 'cathedral' ? { ...p, attendance: clamp(p.attendance + fx.attendance, 0, 60) } : p,
    ),
  };
  const what =
    item === 'set' ? `a ${COLOR_INFO[color!].name.toLowerCase()} vestment set` : item === 'linens' ? 'new albs and linens' : 'new pontifical insignia';
  const effect = fx.faith > 0 ? ' The faithful notice the care given to the liturgy.' : '';
  return addLog(next, `You commissioned ${what} for the cathedral (${formatMoney(stats.cost)}).${effect}`, 'good');
}

export function setDesign(state: GameState, key: DesignKey, value: string): GameState {
  if (!SLOTS[key]?.options.some((o) => o.id === value)) return state;
  return { ...state, vestmentDesign: { ...state.vestmentDesign, [key]: value } };
}
