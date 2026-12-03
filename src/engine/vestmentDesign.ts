import type {
  Appearance,
  AppearanceKey,
  ClericalOrder,
  ColorKey,
  CommissionItem,
  DesignBook,
  DesignKey,
  GameState,
  GarmentId,
  LiturgicalColor,
  OwnedVestments,
  PendingCommission,
  Sacristy,
  VestmentDesign,
} from '../types';
import { APPEARANCE, COLOR_MOOD, DEFAULT_APPEARANCE, DEFAULT_DESIGN, option, SLOTS, type VestOption } from '../data/vestments/options';
import { addLog, clamp, formatMoney } from './log';
import { diminishing } from './actions';
import { COLOR_INFO } from './liturgicalCalendar';
import { shortDate } from './time';

// Design choices, their combined stats, and commissioning new vestments for the cathedral.
// Each cleric has his own designs; colored vestments are designed separately for each color.

export const ORDERS: ClericalOrder[] = ['deacon', 'priest', 'archbishop'];
export const ALL_COLORS: LiturgicalColor[] = ['white', 'red', 'green', 'violet', 'rose', 'black', 'gold'];
export const ORDER_NAME: Record<ClericalOrder, string> = { deacon: 'deacon', priest: 'priest', archbishop: 'archbishop' };

/** Designed per cleric and color (the matching set and its cope). */
export const COLORED_KEYS: DesignKey[] = [
  'chasubleCut', 'dalmaticCut', 'stoleShape', 'stoleEnds', 'fabric', 'orphrey', 'orphreyColor', 'edging', 'symbol', 'embroidery',
  'copeHood', 'morse',
];
export const LINEN_KEYS: DesignKey[] = ['albStyle', 'laceUnderlay', 'amice', 'cincture'];
export const INSIGNIA_KEYS: DesignKey[] = ['mitreStyle', 'crosier', 'pectoralCross', 'ring'];
/** Designed per color for the cathedral's altar. */
export const ALTAR_KEYS: DesignKey[] = ['frontal', 'chaliceVeil', 'burse'];
export const VEIL_KEYS: DesignKey[] = ['veilStyle'];
/** What a commissioned cope is made with (it shares fabric and trim with the set's design). */
const COPE_KEYS: DesignKey[] = ['copeHood', 'morse', 'fabric', 'orphreyColor', 'edging', 'embroidery'];
const VESTMENT_KEYS: DesignKey[] = COLORED_KEYS.filter((k) => k !== 'copeHood' && k !== 'morse');

export type Storage = 'colored' | 'linens' | 'insignia' | 'altar' | 'veil';
export function storageOf(key: DesignKey): Storage {
  if (LINEN_KEYS.includes(key)) return 'linens';
  if (INSIGNIA_KEYS.includes(key)) return 'insignia';
  if (ALTAR_KEYS.includes(key)) return 'altar';
  if (VEIL_KEYS.includes(key)) return 'veil';
  return 'colored';
}

/** Which item in the sacristy a garment belongs to. */
export function itemForGarment(garment: GarmentId): CommissionItem | null {
  switch (garment) {
    case 'amice': case 'alb': case 'cincture': return 'linens';
    case 'pectoral-cross': case 'mitre': case 'crosier': case 'ring': return 'insignia';
    case 'stole': case 'dalmatic': case 'chasuble': return 'vestments';
    case 'cope': return 'cope';
    case 'humeral-veil': return 'veil';
    default: return null;
  }
}

export const colorKey = (order: ClericalOrder, color: LiturgicalColor): ColorKey => `${order}:${color}`;

const KEYS_OF: Record<CommissionItem, DesignKey[]> = {
  vestments: VESTMENT_KEYS, cope: COPE_KEYS, linens: LINEN_KEYS, insignia: INSIGNIA_KEYS, veil: VEIL_KEYS, altar: ALTAR_KEYS,
};

function pick(d: Partial<VestmentDesign>, keys: DesignKey[]): Partial<VestmentDesign> {
  return Object.fromEntries(keys.filter((k) => d[k] !== undefined).map((k) => [k, d[k]])) as Partial<VestmentDesign>;
}

/** Replaces choices this cleric may not use (e.g. copied from the archbishop) with the defaults. */
function allowed(d: VestmentDesign, order: ClericalOrder): VestmentDesign {
  const out = { ...d };
  for (const key of Object.keys(SLOTS) as DesignKey[]) {
    const opt = SLOTS[key].options.find((o) => o.id === out[key]);
    if (!opt || (opt.onlyFor && !opt.onlyFor.includes(order))) out[key] = DEFAULT_DESIGN[key];
  }
  return out;
}

/** The full design one cleric is being designed in, for one color (with the altar and veil for that color). */
export function designFor(book: DesignBook, order: ClericalOrder, color: LiturgicalColor): VestmentDesign {
  return allowed(
    {
      ...DEFAULT_DESIGN, ...book.linens[order], ...book.insignia, ...book.veil, ...book.altar?.[color],
      ...book.colored[colorKey(order, color)],
    },
    order,
  );
}

/** What one cleric actually wears from the sacristy, in one color. */
export function ownedDesignFor(sacristy: Sacristy, order: ClericalOrder, color: LiturgicalColor): VestmentDesign {
  return {
    ...DEFAULT_DESIGN,
    ...sacristy.linens[order]?.design,
    ...sacristy.insignia.design,
    ...sacristy.veil?.design,
    ...sacristy.altar[color]?.design,
    ...sacristy.colored[colorKey(order, color)]?.design,
  };
}

/** The cope in the sacristy for this cleric and color, if any, as a full design. */
export function ownedCopeDesign(sacristy: Sacristy, order: ClericalOrder, color: LiturgicalColor): VestmentDesign | null {
  const cope = sacristy.copes[colorKey(order, color)];
  return cope ? { ...ownedDesignFor(sacristy, order, color), ...cope.design } : null;
}

/** Colors the sacristy has vestments in for this cleric. */
export function ownedColors(sacristy: Sacristy, order: ClericalOrder): LiturgicalColor[] {
  return ALL_COLORS.filter((c) => sacristy.colored[colorKey(order, c)]);
}

/** Which design choices belong to each vesting step, for each cleric. */
export function slotsFor(order: ClericalOrder, garment: GarmentId): DesignKey[] {
  switch (garment) {
    case 'amice': return ['amice'];
    case 'alb': return ['albStyle', 'laceUnderlay'];
    case 'cincture': return ['cincture'];
    case 'pectoral-cross': return ['pectoralCross'];
    case 'stole': return ['stoleShape', 'stoleEnds'];
    case 'dalmatic':
      return order === 'deacon' ? ['dalmaticCut', 'fabric', 'orphreyColor', 'embroidery', 'edging'] : ['dalmaticCut'];
    case 'chasuble': return ['chasubleCut', 'fabric', 'orphrey', 'orphreyColor', 'symbol', 'embroidery', 'edging'];
    case 'cope': return ['copeHood', 'morse', 'fabric', 'orphreyColor', 'embroidery', 'edging'];
    case 'humeral-veil': return ['veilStyle'];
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
/** The fixed bands (clavi) on a dalmatic, before embroidery. */
const CLAVI_COST = 300;

/**
 * How fitting an option is for vestments of this color, 0-10: its quality, less a penalty when it is
 * too splendid for a penitential color or too plain for a festive one. Options without a mood
 * (linens, insignia) are scored on quality alone.
 */
export function fitFor(opt: VestOption, color: LiturgicalColor): number {
  if (opt.mood === undefined) return opt.beauty;
  const gap = Math.max(0, Math.abs(opt.mood - (COLOR_MOOD[color] ?? 0)) - 0.5);
  return round1(Math.max(1, opt.beauty - 0.8 * gap));
}

/**
 * One cleric's colored vestments in one color. Deacon: dalmatic and stole. Priest: chasuble and stole.
 * Archbishop: chasuble, dalmatic (worn beneath it at solemn Masses), and stole.
 * Beauty here is fit for the color: different designs suit different seasons.
 */
export function vestmentStats(order: ClericalOrder, d: VestmentDesign, color: LiturgicalColor): Stats {
  const fabric = option('fabric', d);
  const chasuble = option('chasubleCut', d);
  const dalmatic = option('dalmaticCut', d);
  const stole = option('stoleShape', d);
  const orphrey = option('orphrey', d);
  const symbol = option('symbol', d);
  const work = option('embroidery', d);
  const ends = option('stoleEnds', d);
  const bandColor = option('orphreyColor', d);
  const edging = option('edging', d);
  const f = (o: VestOption) => fitFor(o, color);
  const pieces = order === 'archbishop' ? 3 : 2;
  const trimCost = edging.cost * pieces + ends.cost + bandColor.cost * (pieces - 1);
  const durability = round1(
    0.45 * fabric.durability + 0.25 * (order === 'deacon' ? dalmatic : chasuble).durability + 0.15 * work.durability +
      0.1 * edging.durability + 0.05 * ends.durability,
  );
  if (order === 'deacon') {
    return {
      cost: Math.round(((dalmatic.cost + stole.cost) * fabric.cost + CLAVI_COST * work.cost + trimCost) / 10) * 10,
      beauty: round1(
        0.2 * f(dalmatic) + 0.05 * f(stole) + 0.05 * f(ends) + 0.35 * f(fabric) + 0.2 * f(work) + 0.075 * f(bandColor) + 0.075 * f(edging),
      ),
      durability,
    };
  }
  const garments = (chasuble.cost + stole.cost + (order === 'archbishop' ? dalmatic.cost : 0)) * fabric.cost;
  const decoration = (orphrey.cost + symbol.cost + (order === 'archbishop' ? CLAVI_COST : 0)) * work.cost;
  return {
    cost: Math.round((garments + decoration + trimCost) / 10) * 10,
    beauty: round1(
      0.15 * f(chasuble) + 0.05 * f(stole) + 0.05 * f(ends) + 0.3 * f(fabric) +
        0.25 * ((f(orphrey) + f(symbol) + f(bandColor) + f(edging)) / 4) + 0.2 * f(work),
    ),
    durability,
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

export function linenStats(d: VestmentDesign): Stats {
  // The lining only matters, and only costs anything, under a lace alb.
  const lace = d.albStyle === 'lace' || d.albStyle === 'deep-lace';
  return lace ? combine(LINEN_KEYS, [3, 1, 1, 1], d) : combine(['albStyle', 'amice', 'cincture'], [3, 1, 1], d);
}
export const insigniaStats = (d: VestmentDesign) => combine(INSIGNIA_KEYS, [3, 2, 1, 1], d);

/** A cope in one color: a large semicircle of fabric, front orphreys, hood, and clasp. */
export function copeStats(d: VestmentDesign, color: LiturgicalColor): Stats {
  const [fabric, hood, morse, work, band, edging] = (['fabric', 'copeHood', 'morse', 'embroidery', 'orphreyColor', 'edging'] as DesignKey[]).map((k) => option(k, d));
  const f = (o: VestOption) => fitFor(o, color);
  return {
    cost: Math.round((2200 * fabric.cost + (500 + hood.cost) * work.cost + morse.cost + edging.cost * 1.5 + band.cost) / 10) * 10,
    beauty: round1(0.3 * f(fabric) + 0.2 * f(work) + 0.15 * f(hood) + 0.1 * f(morse) + 0.1 * f(band) + 0.15 * f(edging)),
    durability: round1(0.5 * fabric.durability + 0.2 * work.durability + 0.15 * morse.durability + 0.15 * edging.durability),
  };
}

/** The altar's frontal, chalice veil, and burse in one color. */
export function altarStats(d: VestmentDesign, color: LiturgicalColor): Stats {
  const [frontal, veil, burse] = ALTAR_KEYS.map((k) => option(k, d));
  const f = (o: VestOption) => fitFor(o, color);
  return {
    cost: frontal.cost + veil.cost + burse.cost,
    beauty: round1(0.6 * f(frontal) + 0.25 * f(veil) + 0.15 * f(burse)),
    durability: round1(0.6 * frontal.durability + 0.25 * veil.durability + 0.15 * burse.durability),
  };
}

export const veilStats = (d: VestmentDesign) => combine(VEIL_KEYS, [1], d);

export function statsFor(item: CommissionItem, order: ClericalOrder, d: VestmentDesign, color: LiturgicalColor = 'white'): Stats {
  switch (item) {
    case 'vestments': return vestmentStats(order, d, color);
    case 'cope': return copeStats(d, color);
    case 'linens': return linenStats(d);
    case 'insignia': return insigniaStats(d);
    case 'veil': return veilStats(d);
    case 'altar': return altarStats(d, color);
  }
}

/** Items that come in each liturgical color. */
export const PER_COLOR: CommissionItem[] = ['vestments', 'cope', 'altar'];

/** Roughly how many years of regular use before the item needs replacing. */
export const lifespanYears = (durability: number) => Math.max(1, Math.round(durability * 2.5));

/** Weeks from order to delivery. Hand embroidery and handmade lace take months. */
export function leadWeeks(item: CommissionItem, order: ClericalOrder, d: VestmentDesign): number {
  if (item === 'vestments') {
    const work = { machine: 6, applique: 12, goldwork: 30 }[d.embroidery] ?? 6;
    return work + (d.fabric === 'brocade' ? 4 : 0) + (order === 'archbishop' ? 4 : 0);
  }
  if (item === 'cope') return ({ machine: 6, applique: 12, goldwork: 30 }[d.embroidery] ?? 6) + 6 + (d.morse === 'gilt' ? 4 : 0);
  if (item === 'veil') return { plain: 4, ihs: 8, goldwork: 24 }[d.veilStyle] ?? 4;
  if (item === 'altar') return { none: 2, plain: 6, paneled: 10, embroidered: 26 }[d.frontal] ?? 6;
  if (item === 'linens') {
    const alb = { 'deep-lace': 16, lace: 10, pleated: 5 }[d.albStyle] ?? 4;
    return alb + (d.amice === 'apparel' ? 2 : 0);
  }
  const crosier = { wood: 8, silver: 16, gilt: 20 }[d.crosier] ?? 8;
  const cross = d.pectoralCross === 'jeweled' ? 12 : 6;
  const ring = d.ring === 'amethyst' ? 8 : 4;
  return Math.max(crosier, cross, ring, 8);
}

export function describeDesign(item: CommissionItem, order: ClericalOrder, d: VestmentDesign): string {
  const l = (k: DesignKey) => option(k, d).label;
  if (item === 'vestments') {
    const cut = order === 'deacon' ? `${l('dalmaticCut')} dalmatic` : `${l('chasubleCut')} chasuble`;
    const symbol = order === 'deacon' || d.symbol === 'none' ? '' : `, ${l('symbol')}`;
    const orphreys = order === 'deacon' ? '' : `, ${l('orphrey').toLowerCase()} orphreys`;
    return `${cut}, ${l('fabric').toLowerCase()}${orphreys}${symbol}, ${l('embroidery').toLowerCase()}`;
  }
  if (item === 'cope') return `${l('fabric')} cope, ${l('copeHood').toLowerCase()} hood, ${l('morse').toLowerCase()}, ${l('embroidery').toLowerCase()}`;
  if (item === 'veil') return l('veilStyle');
  if (item === 'altar') {
    return `${l('frontal')}, ${l('chaliceVeil').toLowerCase()} chalice veil${d.burse === 'matching' ? ' and burse' : ''}`;
  }
  if (item === 'linens') return `${l('albStyle')} alb, ${l('amice').toLowerCase()} amice, ${l('cincture').toLowerCase()} cincture`;
  return `${l('mitreStyle')} mitre, ${l('crosier').toLowerCase()} crosier, ${l('pectoralCross').toLowerCase()} cross, ${l('ring').toLowerCase()} ring`;
}

export function itemName(item: CommissionItem, order: ClericalOrder, color?: LiturgicalColor): string {
  if (item === 'insignia') return 'your pontifical insignia';
  if (item === 'veil') return 'the cathedral’s humeral veil';
  const c = color ? COLOR_INFO[color].name.toLowerCase() : '';
  if (item === 'altar') return `the cathedral’s ${c} altar frontal and chalice veil`;
  const who = order === 'archbishop' ? 'your' : `the ${order}’s`;
  if (item === 'linens') return `${who} alb, amice, and cincture`;
  if (item === 'cope') return `${who} ${c} cope`;
  return `${who} ${c} vestments`;
}

function initial(item: CommissionItem, order: ClericalOrder, label: string, color: LiturgicalColor = 'white'): OwnedVestments {
  const stats = statsFor(item, order, DEFAULT_DESIGN, color);
  return { label, design: pick(DEFAULT_DESIGN, KEYS_OF[item]), beauty: stats.beauty, durability: stats.durability, acquired: null };
}

/** The cathedral starts with serviceable, unremarkable vestments in the four main colors, and nothing in rose, gold, or black. */
export function startingSacristy(): Sacristy {
  const colored: Sacristy['colored'] = {};
  const linens: Sacristy['linens'] = {};
  const copes: Sacristy['copes'] = {};
  const altar: Sacristy['altar'] = {};
  for (const c of ['white', 'red', 'green', 'violet'] as const) {
    altar[c] = initial('altar', 'archbishop', 'White cloth; polyester chalice veil', c);
  }
  for (const order of ORDERS) {
    for (const c of ['white', 'red', 'green', 'violet'] as const) {
      colored[colorKey(order, c)] = initial('vestments', order, 'Older polyester vestments', c);
    }
    // A white cope for Benediction, and nothing else.
    copes[colorKey(order, 'white')] = initial('cope', order, 'Older polyester cope', 'white');
    linens[order] = initial('linens', order, 'Plain polyester-blend alb');
  }
  return {
    colored,
    linens,
    copes,
    altar,
    veil: initial('veil', 'archbishop', 'Plain white humeral veil'),
    insignia: initial('insignia', 'archbishop', 'Inherited from your predecessor'),
    pending: [],
    nextId: 1,
  };
}

export function ownedFor(sacristy: Sacristy, item: CommissionItem, order: ClericalOrder, color?: LiturgicalColor): OwnedVestments | undefined {
  switch (item) {
    case 'vestments': return color ? sacristy.colored[colorKey(order, color)] : undefined;
    case 'cope': return color ? sacristy.copes[colorKey(order, color)] : undefined;
    case 'altar': return color ? sacristy.altar[color] : undefined;
    case 'linens': return sacristy.linens[order];
    case 'veil': return sacristy.veil;
    case 'insignia': return sacristy.insignia;
  }
}

const ORDER_WEIGHT: Record<ClericalOrder, number> = { deacon: 0.3, priest: 0.4, archbishop: 0.5 };
/** How much of the year each color is worn: a fine green set matters more than a fine rose one. */
export const COLOR_USE: Record<LiturgicalColor, number> = {
  green: 1, white: 1, violet: 0.8, red: 0.5, gold: 0.5, rose: 0.3, black: 0.3, none: 0,
};

function weight(item: CommissionItem, order: ClericalOrder, color?: LiturgicalColor): number {
  const use = COLOR_USE[color ?? 'none'];
  switch (item) {
    case 'vestments': return ORDER_WEIGHT[order] * use;
    case 'cope': return 0.15 * use;
    // The altar is what the whole congregation looks at.
    case 'altar': return 0.5 * use;
    case 'veil': return 0.15;
    case 'linens': return 0.15;
    case 'insignia': return 0.3;
  }
}

/** Effects when the item arrives, if it's more beautiful than what the sacristy has (with nothing owned, the baseline is 2). */
export function deliveryEffects(state: GameState, item: CommissionItem, order: ClericalOrder, color: LiturgicalColor | undefined, beauty: number) {
  const owned = ownedFor(state.sacristy, item, order, color);
  const gain = Math.max(0, beauty - (owned?.beauty ?? 2));
  const scale = weight(item, order, color) * gain;
  return { faith: round1(diminishing(scale, state.resources.faith)), attendance: round1(scale * 0.4) };
}

export function pendingFor(state: GameState, item: CommissionItem, order: ClericalOrder, color?: LiturgicalColor) {
  const perCleric = item === 'vestments' || item === 'cope' || item === 'linens';
  return state.sacristy.pending.find(
    (p) => p.item === item && (!perCleric || p.order === order) && (!PER_COLOR.includes(item) || p.color === color),
  );
}

export function commissionBlockedReason(state: GameState, item: CommissionItem, order: ClericalOrder, color?: LiturgicalColor): string | null {
  if (PER_COLOR.includes(item) && (!color || color === 'none')) return 'Choose a color.';
  if (item === 'insignia' && order !== 'archbishop') return 'Only the archbishop wears pontifical insignia.';
  const pending = pendingFor(state, item, order, color);
  if (pending) return `Already on order, due the week of ${shortDate(pending.due)}.`;
  const d = designFor(state.designs, order, color ?? 'white');
  // Until vestments wear out, there is no reason to buy the same thing twice.
  if (matchesOwned(state, item, order, color, d)) return 'The sacristy already has exactly this design.';
  if (statsFor(item, order, d, color).cost > state.resources.treasury) return 'Not enough money in the treasury.';
  return null;
}

/** Places an order with a vestment maker. It is paid for now and delivered after its lead time. */
export function commission(state: GameState, item: CommissionItem, order: ClericalOrder, color?: LiturgicalColor): GameState {
  if (commissionBlockedReason(state, item, order, color)) return state;
  const d = designFor(state.designs, order, color ?? 'white');
  const stats = statsFor(item, order, d, color);
  const weeks = leadWeeks(item, order, d);
  const p: PendingCommission = {
    id: state.sacristy.nextId,
    item,
    order,
    color: PER_COLOR.includes(item) ? color : undefined,
    label: describeDesign(item, order, d),
    design: pick(d, KEYS_OF[item]),
    beauty: stats.beauty,
    durability: stats.durability,
    acquired: null,
    cost: stats.cost,
    ordered: state.weekStart,
    due: state.weekStart + weeks * 7,
  };
  const next: GameState = {
    ...state,
    sacristy: { ...state.sacristy, pending: [...state.sacristy.pending, p], nextId: state.sacristy.nextId + 1 },
    resources: { ...state.resources, treasury: state.resources.treasury - stats.cost },
  };
  return addLog(
    next,
    `You ordered ${itemName(item, order, color)} from a vestment maker (${formatMoney(stats.cost)}). Expected in about ${weeks} weeks, the week of ${shortDate(p.due)}.`,
  );
}

/** Delivers orders that are due by the current week. Called as each week begins. */
export function deliverCommissions(state: GameState): GameState {
  let next = state;
  for (const p of state.sacristy.pending.filter((q) => q.due <= state.weekStart)) next = deliverOne(next, p.id);
  return next;
}

/** Whether the sacristy already has this item made to this design. */
export function matchesOwned(state: GameState, item: CommissionItem, order: ClericalOrder, color: LiturgicalColor | undefined, d: VestmentDesign): boolean {
  const owned = ownedFor(state.sacristy, item, order, color);
  if (!owned) return false;
  return KEYS_OF[item].every((k) => (owned.design[k] ?? DEFAULT_DESIGN[k]) === d[k]);
}

/** Test mode: order and receive at once, at the normal price. */
export function rushOrder(state: GameState, item: CommissionItem, order: ClericalOrder, color?: LiturgicalColor): GameState {
  const ordered = commission(state, item, order, color);
  return ordered === state ? state : deliverOne(ordered, state.sacristy.nextId, true);
}

/** Delivers one pending order now (on its due date, or rushed in test mode). */
export function deliverOne(state: GameState, id: number, rushed = false): GameState {
  let next = state;
  for (const p of state.sacristy.pending.filter((q) => q.id === id)) {
    const fx = deliveryEffects(next, p.item, p.order, p.color, p.beauty);
    const owned: OwnedVestments = { label: p.label, design: p.design, beauty: p.beauty, durability: p.durability, acquired: next.weekStart };
    const sacristy: Sacristy = { ...next.sacristy, pending: next.sacristy.pending.filter((q) => q.id !== p.id) };
    if (p.item === 'vestments') sacristy.colored = { ...sacristy.colored, [colorKey(p.order, p.color!)]: owned };
    else if (p.item === 'cope') sacristy.copes = { ...sacristy.copes, [colorKey(p.order, p.color!)]: owned };
    else if (p.item === 'altar') sacristy.altar = { ...sacristy.altar, [p.color!]: owned };
    else if (p.item === 'linens') sacristy.linens = { ...sacristy.linens, [p.order]: owned };
    else if (p.item === 'veil') sacristy.veil = owned;
    else sacristy.insignia = owned;
    next = {
      ...next,
      sacristy,
      resources: { ...next.resources, faith: clamp(next.resources.faith + fx.faith, 0, 100) },
      parishes: next.parishes.map((q) =>
        q.id === 'cathedral' ? { ...q, attendance: clamp(q.attendance + fx.attendance, 0, 60) } : q,
      ),
    };
    const name = itemName(p.item, p.order, p.color);
    const effect = fx.faith > 0 ? ' The faithful notice the care given to the liturgy.' : '';
    const how = rushed ? ' (test mode: rushed)' : '';
    next = addLog(next, `${name[0].toUpperCase()}${name.slice(1)} arrived from the vestment maker${how}.${effect}`, 'good');
  }
  return next;
}

export function setDesign(state: GameState, order: ClericalOrder, color: LiturgicalColor, key: DesignKey, value: string): GameState {
  if (!SLOTS[key] || !optionsFor(order, key).some((o) => o.id === value)) return state;
  const book = state.designs;
  const group = storageOf(key);
  if (group === 'insignia') return { ...state, designs: { ...book, insignia: { ...book.insignia, [key]: value } } };
  if (group === 'veil') return { ...state, designs: { ...book, veil: { ...book.veil, [key]: value } } };
  if (group === 'altar') {
    return { ...state, designs: { ...book, altar: { ...book.altar, [color]: { ...book.altar?.[color], [key]: value } } } };
  }
  if (group === 'linens') {
    return { ...state, designs: { ...book, linens: { ...book.linens, [order]: { ...book.linens[order], [key]: value } } } };
  }
  const ck = colorKey(order, color);
  return { ...state, designs: { ...book, colored: { ...book.colored, [ck]: { ...book.colored[ck], [key]: value } } } };
}

export function appearanceFor(book: DesignBook, order: ClericalOrder): Appearance {
  return { ...DEFAULT_APPEARANCE[order], ...book.appearance?.[order] };
}

export function setAppearance(state: GameState, order: ClericalOrder, key: AppearanceKey, value: string): GameState {
  if (!APPEARANCE[key]?.options.some((o) => o.id === value)) return state;
  const book = state.designs;
  const appearance = { ...book.appearance, [order]: { ...book.appearance?.[order], [key]: value } };
  return { ...state, designs: { ...book, appearance } };
}

/** Options a cleric may choose: some are reserved to prelates. */
export function optionsFor(order: ClericalOrder, key: DesignKey) {
  return SLOTS[key].options.filter((o) => !o.onlyFor || o.onlyFor.includes(order));
}

/** Copies one cleric's design in one color to his other colors, or to the other clerics in the same color. */
export function copyDesign(state: GameState, order: ClericalOrder, color: LiturgicalColor, to: 'colors' | 'clerics'): GameState {
  const book = state.designs;
  const source = designFor(book, order, color);
  const colored = { ...book.colored };
  const linens = { ...book.linens };
  if (to === 'colors') {
    for (const c of ALL_COLORS) colored[colorKey(order, c)] = pick(source, COLORED_KEYS);
  } else {
    for (const o of ORDERS) {
      colored[colorKey(o, color)] = pick(source, COLORED_KEYS);
      linens[o] = pick(source, LINEN_KEYS);
    }
  }
  return { ...state, designs: { ...book, colored, linens } };
}

/** A design book with the same full design for everyone (used to upgrade older saves). */
export function bookFrom(d: VestmentDesign): DesignBook {
  const book: DesignBook = { colored: {}, linens: {}, insignia: pick(d, INSIGNIA_KEYS) };
  for (const o of ORDERS) {
    book.linens[o] = pick(d, LINEN_KEYS);
    for (const c of ALL_COLORS) book.colored[colorKey(o, c)] = pick(d, COLORED_KEYS);
  }
  return book;
}
