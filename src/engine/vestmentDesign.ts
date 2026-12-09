import type {
  Appearance,
  AppearanceKey,
  ClericalOrder,
  AltarKey,
  ColorKey,
  LiturgicalDay,
  Rite,
  Tier,
  CommissionItem,
  DesignBook,
  DesignKey,
  DesignScope,
  PresetId,
  GameState,
  GarmentId,
  LiturgicalColor,
  OwnedVestments,
  PendingCommission,
  Sacristy,
  SetPiece,
  VestmentDesign,
} from '../types';
import { APPEARANCE, COLOR_MOOD, DEFAULT_APPEARANCE, DEFAULT_DESIGN, option, SLOTS, type VestOption } from '../data/vestments/options';
import { addLog, clamp, formatMoney } from './log';
import { diminishing } from './actions';
import { COLOR_INFO } from './liturgicalCalendar';
import { shortDate } from './time';
import { liturgicalDay } from './calendar';
import { dn, toYMD } from './calendar/dates';
import { permittedColors } from './vestments';

// Design choices, their combined stats, and commissioning new vestments for the cathedral.
// Each cleric has his own designs; colored vestments are designed separately for each color.

export const ORDERS: ClericalOrder[] = ['deacon', 'priest', 'archbishop'];
export const ALL_COLORS: LiturgicalColor[] = ['white', 'red', 'green', 'violet', 'rose', 'black', 'gold'];
export const ORDER_NAME: Record<ClericalOrder, string> = { deacon: 'deacon', priest: 'priest', archbishop: 'archbishop' };

/** Designed per cleric and color (the matching set and its cope). */
export const COLORED_KEYS: DesignKey[] = [
  'chasubleCut', 'dalmaticCut', 'stoleShape', 'stoleEnds', 'stoleEmblem', 'fabric', 'orphrey', 'orphreyColor', 'edging', 'symbol', 'embroidery',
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
  if (LINEN_KEYS.includes(key) || key === 'choirLace') return 'linens';
  if (INSIGNIA_KEYS.includes(key)) return 'insignia';
  if (ALTAR_KEYS.includes(key)) return 'altar';
  if (VEIL_KEYS.includes(key)) return 'veil';
  return 'colored';
}

/** Which item in the sacristy a garment belongs to. */
export function itemForGarment(garment: GarmentId): CommissionItem | null {
  switch (garment) {
    case 'amice': case 'alb': case 'cincture': case 'surplice': case 'rochet': return 'linens';
    case 'pectoral-cross': case 'mitre': case 'crosier': case 'ring': return 'insignia';
    case 'stole': case 'dalmatic': case 'chasuble': return 'vestments';
    case 'cope': return 'cope';
    case 'humeral-veil': return 'veil';
    default: return null;
  }
}

export const TIERS: Tier[] = ['lavish', 'standard', 'plain'];
export const TIER_NAME: Record<Tier, string> = { lavish: 'Lavish', standard: 'Standard', plain: 'Plain' };
export const TIER_WHEN: Record<Tier, string> = {
  lavish: 'solemnities, the Triduum and Easter octave, and the Sundays of Advent, Lent, and Easter; and Benediction',
  standard: 'Sundays in Ordinary Time and feasts',
  plain: 'weekdays and memorials, and Good Friday',
};

export const colorKey = (order: ClericalOrder, color: LiturgicalColor, tier: Tier = 'standard'): ColorKey => `${order}:${color}:${tier}`;
export const altarKey = (color: LiturgicalColor, tier: Tier = 'standard'): AltarKey => `${color}:${tier}`;

/**
 * Which set the day calls for, by its rank in the Table of Liturgical Days: levels 1-4 (the Triduum,
 * Christmas, Easter, the privileged Sundays, solemnities) lavish; 5-8 (feasts of the Lord, Sundays in
 * Ordinary Time, feasts) standard; 9-13 (memorials and weekdays) plain. Good Friday is plain;
 * Benediction always lavish.
 */
export function tierFor(day: LiturgicalDay, rite: Rite = 'mass'): Tier {
  if (rite === 'benediction') return 'lavish';
  if (day.id === 'good-friday') return 'plain';
  if (day.level <= 4) return 'lavish';
  if (day.level <= 8) return 'standard';
  return 'plain';
}

export interface TierUse {
  days: number;
  sundays: number;
}

let usageCache: Record<string, Record<Tier, TierUse>> | null = null;

/**
 * How many days in a liturgical year call for each set of each color (counting every color permitted on
 * the day, so rose and gold are included). Computed once from the 2026-27 liturgical year.
 */
export function tierUsage(color: LiturgicalColor): Record<Tier, TierUse> {
  if (!usageCache) {
    usageCache = {};
    for (let n = dn(2026, 10, 29); n < dn(2027, 10, 28); n++) {
      const y = toYMD(n);
      const day = liturgicalDay(y.year, y.month, y.day);
      const t = tierFor(day);
      for (const c of permittedColors(day)) {
        const row = (usageCache[c] ??= { lavish: { days: 0, sundays: 0 }, standard: { days: 0, sundays: 0 }, plain: { days: 0, sundays: 0 } });
        row[t].days++;
        if (day.weekday === 0) row[t].sundays++;
      }
    }
    // Benediction always uses the lavish white set.
    usageCache.white.lavish.days = Math.max(usageCache.white.lavish.days, 1);
  }
  return usageCache[color] ?? { lavish: { days: 0, sundays: 0 }, standard: { days: 0, sundays: 0 }, plain: { days: 0, sundays: 0 } };
}

/**
 * Share of a color's impact for one set: by days of use, with Sundays counting four times as much,
 * since that is when most people attend.
 */
export function tierShare(color: LiturgicalColor, tier: Tier): number {
  const u = tierUsage(color);
  const w = (x: TierUse) => x.days + 3 * x.sundays;
  const total = TIERS.reduce((sum, t) => sum + w(u[t]), 0);
  return total ? w(u[tier]) / total : 0;
}

/** If the set a day calls for isn't owned, the nearest one is used. */
const FALLBACK: Record<Tier, Tier[]> = {
  lavish: ['lavish', 'standard', 'plain'],
  standard: ['standard', 'lavish', 'plain'],
  plain: ['plain', 'standard', 'lavish'],
};

/** The tier actually used: the one called for, or the nearest one owned. */
export function resolveTier(sacristy: Sacristy, item: 'vestments' | 'cope' | 'altar', order: ClericalOrder, color: LiturgicalColor, tier: Tier): Tier | null {
  const table: Partial<Record<string, OwnedVestments>> =
    item === 'vestments' ? sacristy.colored : item === 'cope' ? sacristy.copes : sacristy.altar;
  const key = (t: Tier) => (item === 'altar' ? altarKey(color, t) : colorKey(order, color, t));
  return FALLBACK[tier].find((t) => table[key(t)]) ?? null;
}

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

/** The full design one cleric is being designed in, for one color and tier (with the altar and veil). */
export function designFor(book: DesignBook, order: ClericalOrder, color: LiturgicalColor, tier: Tier = 'standard'): VestmentDesign {
  // Layers, from general to specific: the set style, this color, the cleric's rank, this cleric.
  const base: VestmentDesign = {
    ...DEFAULT_DESIGN, ...book.linens[order], ...book.insignia, ...book.veil,
    ...book.styles?.[tier], ...book.colorOverrides?.[altarKey(color, tier)],
  };
  // The Archbishop's own set is his explicit choice: it comes after the step of grandeur rank adds.
  const mine = order === 'archbishop' ? book.mine?.[tier] : undefined;
  return allowed({ ...rankAdjusted(base, order), ...mine, ...book.colored[colorKey(order, color, tier)] }, order);
}

/** The design of every priest outside the cathedral: one design, with changes for single colors. */
export const PARISH_KEYS: DesignKey[] = ['chasubleCut', 'fabric', 'orphrey', 'orphreyColor', 'symbol'];
export function parishDesignFor(book: DesignBook, color: LiturgicalColor): VestmentDesign {
  return allowed({ ...DEFAULT_DESIGN, ...book.parish?.all, ...book.parish?.colors?.[color] }, 'priest');
}
export function setParishDesign(state: GameState, color: LiturgicalColor | undefined, key: DesignKey, value: string): GameState {
  if (!PARISH_KEYS.includes(key) || !optionsFor('priest', key).some((o) => o.id === value)) return state;
  const p = state.designs.parish ?? {};
  const parish = color
    ? { ...p, colors: { ...p.colors, [color]: { ...p.colors?.[color], [key]: value } } }
    : { ...p, all: { ...p.all, [key]: value } };
  return { ...state, designs: { ...state.designs, parish } };
}

/** Removes the Archbishop's own choice, so it follows the cathedral's set again. */
export function clearMine(state: GameState, tier: Tier, key: DesignKey): GameState {
  const book = state.designs;
  const t = { ...book.mine?.[tier] };
  delete t[key];
  return { ...state, designs: { ...book, mine: { ...book.mine, [tier]: t } } };
}

const EMBROIDERY_STEPS = ['machine', 'applique', 'goldwork'];
const EDGING_STEPS = ['none', 'cord', 'galloon', 'fringe'];
const step = (steps: string[], value: string, by: number) => {
  const i = steps.indexOf(value);
  return i < 0 ? value : steps[Math.max(0, Math.min(steps.length - 1, i + by))];
};

/**
 * Grandeur by rank, within a matching set: the archbishop's vestments one step richer in embroidery and
 * edging, the deacon's one step simpler in edging. A custom, not a rule: the bishop is distinguished
 * liturgically by his insignia (CE 56-62), but his own set has traditionally been the finest.
 */
export function rankAdjusted(d: VestmentDesign, order: ClericalOrder): VestmentDesign {
  if (order === 'archbishop') return { ...d, embroidery: step(EMBROIDERY_STEPS, d.embroidery, 1), edging: step(EDGING_STEPS, d.edging, 1) };
  if (order === 'deacon') return { ...d, edging: step(EDGING_STEPS, d.edging, -1) };
  return d;
}

/** How many steps rank moves a choice: the archbishop's embroidery and edging up one, the deacon's edging down one. */
export function rankStep(order: ClericalOrder, key: DesignKey): number {
  if (order === 'archbishop' && (key === 'embroidery' || key === 'edging')) return 1;
  if (order === 'deacon' && key === 'edging') return -1;
  return 0;
}

/**
 * Fit of an option for one cleric. Where rank moves a choice a step, the option is judged as the set-level
 * choice it corresponds to, so the archbishop's richer embroidery is not marked down for being richer.
 * Everything else is judged the same for every cleric.
 */
export function rankFit(order: ClericalOrder, key: DesignKey, opt: VestOption, color: LiturgicalColor, tier: Tier): number {
  const by = rankStep(order, key);
  if (!by) return fitFor(opt, color, tier);
  const steps = key === 'embroidery' ? EMBROIDERY_STEPS : EDGING_STEPS;
  const base = SLOTS[key].options.find((o) => o.id === step(steps, opt.id, -by)) ?? opt;
  return fitFor(base, color, tier);
}

/** Which layer a choice comes from, for showing and resetting overrides. */
export function sourceOf(book: DesignBook, order: ClericalOrder, color: LiturgicalColor, tier: Tier, key: DesignKey): 'default' | 'rank' | DesignScope {
  if (book.colored[colorKey(order, color, tier)]?.[key] !== undefined) return 'cleric';
  if (order === 'archbishop' && book.mine?.[tier]?.[key] !== undefined) return 'mine';
  const base = { ...DEFAULT_DESIGN, ...book.styles?.[tier], ...book.colorOverrides?.[altarKey(color, tier)] };
  if (rankAdjusted(base, order)[key] !== base[key]) return 'rank';
  if (book.colorOverrides?.[altarKey(color, tier)]?.[key] !== undefined) return 'color';
  if (book.styles?.[tier]?.[key] !== undefined) return 'style';
  return 'default';
}

/** How many colors override a choice of the set style, for showing next to it. */
export function overrideCount(book: DesignBook, tier: Tier, key: DesignKey): number {
  return ALL_COLORS.filter((c) => book.colorOverrides?.[altarKey(c, tier)]?.[key] !== undefined).length;
}

/** What one cleric actually wears from the sacristy on a day calling for this color and tier. */
export function ownedDesignFor(sacristy: Sacristy, order: ClericalOrder, color: LiturgicalColor, tier: Tier = 'standard'): VestmentDesign {
  const vt = resolveTier(sacristy, 'vestments', order, color, tier);
  const at = resolveTier(sacristy, 'altar', order, color, tier);
  return {
    ...DEFAULT_DESIGN,
    ...sacristy.linens[order]?.design,
    ...sacristy.insignia.design,
    ...sacristy.veil?.design,
    ...(at ? sacristy.altar[altarKey(color, at)]?.design : undefined),
    ...(vt ? sacristy.colored[colorKey(order, color, vt)]?.design : undefined),
  };
}

/** The cope in the sacristy for this cleric, color, and tier (or the nearest owned), as a full design. */
export function ownedCopeDesign(sacristy: Sacristy, order: ClericalOrder, color: LiturgicalColor, tier: Tier = 'standard'): VestmentDesign | null {
  const t = resolveTier(sacristy, 'cope', order, color, tier);
  const cope = t ? sacristy.copes[colorKey(order, color, t)] : undefined;
  return cope ? { ...ownedDesignFor(sacristy, order, color, tier), ...cope.design } : null;
}

/** Colors the sacristy has vestments in for this cleric (any tier). */
export function ownedColors(sacristy: Sacristy, order: ClericalOrder): LiturgicalColor[] {
  return ALL_COLORS.filter((c) => TIERS.some((t) => sacristy.colored[colorKey(order, c, t)]));
}

/** Which design choices belong to each vesting step, for each cleric. */
export function slotsFor(order: ClericalOrder, garment: GarmentId): DesignKey[] {
  switch (garment) {
    case 'amice': return ['amice'];
    case 'alb': return ['albStyle', 'laceUnderlay'];
    case 'surplice': case 'rochet': return ['choirLace'];
    case 'cincture': return ['cincture'];
    case 'pectoral-cross': return ['pectoralCross'];
    case 'stole': return ['stoleShape', 'stoleEnds', 'stoleEmblem'];
    case 'dalmatic':
      return order === 'deacon' ? ['dalmaticCut', 'fabric', 'edging', 'orphreyColor', 'embroidery'] : ['dalmaticCut'];
    // Trim color comes after the things it colors.
    case 'chasuble': return ['chasubleCut', 'fabric', 'orphrey', 'symbol', 'edging', 'orphreyColor', 'embroidery'];
    case 'cope': return ['copeHood', 'morse', 'fabric', 'edging', 'orphreyColor', 'embroidery'];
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
  maniple: 'The maniple is made with the set, to match the chasuble or dalmatic: it follows the set’s fabric and edging.',
  tunicle: 'Made with the set, to match the dalmatic, and worn beneath it.',
  buskins: 'Made with the set, in the color of the day.',
  gloves: 'Made with the set, in the color of the day, with a cross worked on the back.',
  'cappa-magna': 'Not a design choice: violet wool, without ermine, as Ut sive sollicite (1969) prescribes.',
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
export const TIER_SHIFT: Record<Tier, number> = { lavish: 0.75, standard: 0, plain: -0.75 };

/** The ideal splendor for a color's set in a tier: a lavish violet set is richer than a plain one, but still restrained. */
export function targetMood(color: LiturgicalColor, tier: Tier = 'standard', shift = 0): number {
  return clamp((COLOR_MOOD[color] ?? 0) + TIER_SHIFT[tier] + shift, -2, 2);
}

export function fitFor(opt: VestOption, color: LiturgicalColor, tier: Tier = 'standard', shift = 0): number {
  if (opt.mood === undefined) return opt.beauty;
  const gap = Math.max(0, Math.abs(opt.mood - targetMood(color, tier, shift)) - 0.5);
  return round1(Math.max(1, opt.beauty - 0.8 * gap));
}

/**
 * One cleric's colored vestments in one color. Deacon: dalmatic and stole. Priest: chasuble and stole.
 * Archbishop: chasuble, dalmatic (worn beneath it at solemn Masses), and stole.
 * Beauty here is fit for the color: different designs suit different seasons.
 */
export function vestmentStats(order: ClericalOrder, d: VestmentDesign, color: LiturgicalColor, tier: Tier = 'standard'): Stats {
  const fabric = option('fabric', d);
  const chasuble = option('chasubleCut', d);
  const dalmatic = option('dalmaticCut', d);
  const stole = option('stoleShape', d);
  const orphrey = option('orphrey', d);
  const symbol = option('symbol', d);
  const work = option('embroidery', d);
  const ends = option('stoleEnds', d);
  const emblem = option('stoleEmblem', d);
  const bandColor = option('orphreyColor', d);
  const edging = option('edging', d);
  const f = (o: VestOption) => fitFor(o, color, tier);
  const rf = (k: DesignKey, o: VestOption) => rankFit(order, k, o, color, tier);
  const pieces = order === 'archbishop' ? 3 : 2;
  const trimCost = edging.cost * pieces + ends.cost + emblem.cost + bandColor.cost * (pieces - 1);
  const durability = round1(
    0.45 * fabric.durability + 0.25 * (order === 'deacon' ? dalmatic : chasuble).durability + 0.15 * work.durability +
      0.1 * edging.durability + 0.05 * ends.durability,
  );
  if (order === 'deacon') {
    return {
      cost: Math.round(((dalmatic.cost + stole.cost) * fabric.cost + CLAVI_COST * work.cost + trimCost) / 10) * 10,
      beauty: round1(
        0.2 * f(dalmatic) + 0.05 * ((f(stole) + f(emblem)) / 2) + 0.05 * f(ends) + 0.35 * f(fabric) + 0.2 * rf('embroidery', work) + 0.075 * f(bandColor) + 0.075 * rf('edging', edging),
      ),
      durability,
    };
  }
  const garments = (chasuble.cost + stole.cost + (order === 'archbishop' ? dalmatic.cost : 0)) * fabric.cost;
  const decoration = (orphrey.cost + symbol.cost + (order === 'archbishop' ? CLAVI_COST : 0)) * work.cost;
  return {
    cost: Math.round((garments + decoration + trimCost) / 10) * 10,
    beauty: round1(
      0.15 * f(chasuble) + 0.05 * ((f(stole) + f(emblem)) / 2) + 0.05 * f(ends) + 0.3 * f(fabric) +
        0.25 * ((f(orphrey) + f(symbol) + f(bandColor) + rf('edging', edging)) / 4) + 0.2 * rf('embroidery', work),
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
export function copeStats(d: VestmentDesign, color: LiturgicalColor, tier: Tier = 'standard', order: ClericalOrder = 'priest'): Stats {
  const [fabric, hood, morse, work, band, edging] = (['fabric', 'copeHood', 'morse', 'embroidery', 'orphreyColor', 'edging'] as DesignKey[]).map((k) => option(k, d));
  const f = (o: VestOption) => fitFor(o, color, tier);
  return {
    cost: Math.round((2200 * fabric.cost + (500 + hood.cost) * work.cost + morse.cost + edging.cost * 1.5 + band.cost) / 10) * 10,
    beauty: round1(0.3 * f(fabric) + 0.2 * rankFit(order, 'embroidery', work, color, tier) + 0.15 * f(hood) + 0.1 * f(morse) + 0.1 * f(band) + 0.15 * rankFit(order, 'edging', edging, color, tier)),
    durability: round1(0.5 * fabric.durability + 0.2 * work.durability + 0.15 * morse.durability + 0.15 * edging.durability),
  };
}

/** The altar's frontal, chalice veil, and burse in one color. */
export function altarStats(d: VestmentDesign, color: LiturgicalColor, tier: Tier = 'standard'): Stats {
  const [frontal, veil, burse] = ALTAR_KEYS.map((k) => option(k, d));
  const f = (o: VestOption) => fitFor(o, color, tier);
  return {
    cost: frontal.cost + veil.cost + burse.cost,
    beauty: round1(0.6 * f(frontal) + 0.25 * f(veil) + 0.15 * f(burse)),
    durability: round1(0.6 * frontal.durability + 0.25 * veil.durability + 0.15 * burse.durability),
  };
}

export const veilStats = (d: VestmentDesign) => combine(VEIL_KEYS, [1], d);

export function statsFor(item: CommissionItem, order: ClericalOrder, d: VestmentDesign, color: LiturgicalColor = 'white', tier: Tier = 'standard'): Stats {
  switch (item) {
    case 'vestments': return vestmentStats(order, d, color, tier);
    case 'cope': return copeStats(d, color, tier, order);
    case 'linens': return linenStats(d);
    case 'insignia': return insigniaStats(d);
    case 'veil': return veilStats(d);
    case 'altar': return altarStats(d, color, tier);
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

export function itemName(item: CommissionItem, order: ClericalOrder, color?: LiturgicalColor, tier?: Tier): string {
  if (item === 'insignia') return 'your pontifical insignia';
  if (item === 'veil') return 'the cathedral’s humeral veil';
  const c = color ? `${tier ? `${TIER_NAME[tier].toLowerCase()} ` : ''}${COLOR_INFO[color].name.toLowerCase()}` : '';
  if (item === 'altar') return `the cathedral’s ${c} altar frontal and chalice veil`;
  const who = order === 'archbishop' ? 'your' : `the ${order}’s`;
  if (item === 'linens') return `${who} alb, amice, and cincture`;
  if (item === 'cope') return `${who} ${c} cope`;
  return `${who} ${c} vestments`;
}

function initial(item: CommissionItem, order: ClericalOrder, label: string, color: LiturgicalColor = 'white'): OwnedVestments {
  const stats = statsFor(item, order, DEFAULT_DESIGN, color, 'standard');
  return { label, design: pick(DEFAULT_DESIGN, KEYS_OF[item]), beauty: stats.beauty, durability: stats.durability, acquired: null };
}

/** Where a color's single starting set is filed: standard if the color uses it, else its most used set. */
export function starterTier(color: LiturgicalColor): Tier {
  const u = tierUsage(color);
  return u.standard.days > 0 ? 'standard' : TIERS.reduce((a, b) => (u[b].days > u[a].days ? b : a));
}

/**
 * The cathedral starts with one serviceable, unremarkable set in each of the four main colors (filed under a
 * set the color uses, and used every day until others are bought), and nothing in rose, gold, or black.
 */
export function startingSacristy(): Sacristy {
  const colored: Sacristy['colored'] = {};
  const linens: Sacristy['linens'] = {};
  const copes: Sacristy['copes'] = {};
  const altar: Sacristy['altar'] = {};
  for (const c of ['white', 'red', 'green', 'violet'] as const) {
    altar[altarKey(c, starterTier(c))] = initial('altar', 'archbishop', 'White cloth; polyester chalice veil', c);
  }
  for (const order of ORDERS) {
    for (const c of ['white', 'red', 'green', 'violet'] as const) {
      colored[colorKey(order, c, starterTier(c))] = initial('vestments', order, 'Older polyester vestments', c);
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

/**
 * What the sacristy has for an item. With `resolve`, a missing tier falls back to the nearest one owned
 * (what would actually be used); without it, only that exact tier counts.
 */
export function ownedFor(
  sacristy: Sacristy, item: CommissionItem, order: ClericalOrder, color?: LiturgicalColor, tier: Tier = 'standard', resolve = false,
): OwnedVestments | undefined {
  if (item === 'vestments' || item === 'cope' || item === 'altar') {
    if (!color) return undefined;
    const t = resolve ? resolveTier(sacristy, item, order, color, tier) : tier;
    if (!t) return undefined;
    if (item === 'altar') return sacristy.altar[altarKey(color, t)];
    return (item === 'vestments' ? sacristy.colored : sacristy.copes)[colorKey(order, color, t)];
  }
  switch (item) {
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

function weight(item: CommissionItem, order: ClericalOrder, color?: LiturgicalColor, tier: Tier = 'standard'): number {
  // How much a set is seen: its days a year, with Sundays counting four times (most people attend then),
  // relative to a set worn about 150 such days (e.g. plain green, 125 weekdays).
  const u = color && color !== 'none' ? tierUsage(color)[tier] : { days: 0, sundays: 0 };
  const use = Math.min(1.2, (u.days + 3 * u.sundays) / 150);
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
export function deliveryEffects(
  state: GameState, item: CommissionItem, order: ClericalOrder, color: LiturgicalColor | undefined, beauty: number, tier: Tier = 'standard',
) {
  // Compared with what is used on those days now, scored for this tier.
  const owned = ownedFor(state.sacristy, item, order, color, tier, true);
  const ownedFit = owned && color && PER_COLOR.includes(item)
    ? statsFor(item, order, { ...DEFAULT_DESIGN, ...owned.design }, color, tier).beauty
    : owned?.beauty;
  const gain = Math.max(0, beauty - (ownedFit ?? 2));
  const scale = weight(item, order, color, tier) * gain;
  return { faith: round1(diminishing(scale, state.resources.faith)), attendance: round1(scale * 0.4) };
}

export function pendingFor(state: GameState, item: CommissionItem, order: ClericalOrder, color?: LiturgicalColor, tier: Tier = 'standard') {
  const perCleric = item === 'vestments' || item === 'cope' || item === 'linens';
  const perColor = PER_COLOR.includes(item);
  return state.sacristy.pending.find(
    (p) => p.item === item && (!perCleric || p.order === order) && (!perColor || (p.color === color && (p.tier ?? 'standard') === tier)),
  );
}

export function commissionBlockedReason(
  state: GameState, item: CommissionItem, order: ClericalOrder, color?: LiturgicalColor, tier: Tier = 'standard', ignoreFunds = false,
): string | null {
  if (PER_COLOR.includes(item) && (!color || color === 'none')) return 'Choose a color.';
  if (item === 'cope' && color && !wearsCope(order, color, tier)) return 'A deacon wears a cope only for Benediction (lavish white).';
  if (PER_COLOR.includes(item) && color && tierUsage(color)[tier].days === 0) {
    return `No day of the year calls for a ${TIER_NAME[tier].toLowerCase()} ${COLOR_INFO[color].name.toLowerCase()} set.`;
  }
  if (item === 'insignia' && order !== 'archbishop') return 'Only the archbishop wears pontifical insignia.';
  const pending = pendingFor(state, item, order, color, tier);
  if (pending) return `Already on order, due the week of ${shortDate(pending.due)}.`;
  const d = designFor(state.designs, order, color ?? 'white', tier);
  // Until vestments wear out, there is no reason to buy the same thing twice.
  if (matchesOwned(state, item, order, color, d, tier)) return 'The sacristy already has exactly this design.';
  if (!ignoreFunds && statsFor(item, order, d, color, tier).cost > state.resources.treasury) return 'Not enough money in the treasury.';
  return null;
}

/** Places an order with a vestment maker. It is paid for now and delivered after its lead time. */
/** A pending order for one item, not yet added to the sacristy. */
function makePending(state: GameState, id: number, item: CommissionItem, order: ClericalOrder, color: LiturgicalColor | undefined, tier: Tier) {
  const d = designFor(state.designs, order, color ?? 'white', tier);
  const stats = statsFor(item, order, d, color, tier);
  const weeks = leadWeeks(item, order, d);
  const p: PendingCommission = {
    id,
    item,
    order,
    color: PER_COLOR.includes(item) ? color : undefined,
    tier: PER_COLOR.includes(item) ? tier : undefined,
    label: describeDesign(item, order, d),
    design: pick(d, KEYS_OF[item]),
    beauty: stats.beauty,
    durability: stats.durability,
    acquired: null,
    cost: stats.cost,
    ordered: state.weekStart,
    due: state.weekStart + weeks * 7,
  };
  return { p, weeks, stats };
}

// ---------- Whole sets ----------

/**
 * The pieces of a matching set in one color and tier: each cleric's vestments and cope, and the altar;
 * with the lavish white set, the humeral veil, since that set is the one used for Benediction.
 */
export function setPieces(color: LiturgicalColor, tier: Tier = 'standard'): SetPiece[] {
  const pieces: SetPiece[] = ORDERS.map((order) => ({ item: 'vestments', order }));
  for (const order of ORDERS) if (wearsCope(order, color, tier)) pieces.push({ item: 'cope', order });
  pieces.push({ item: 'altar', order: 'archbishop' });
  if (color === 'white' && tier === 'lavish') pieces.push({ item: 'veil', order: 'archbishop' });
  return pieces;
}

/**
 * Whether a cleric has use for a cope in this color and set. Priests and bishops wear it at Vespers and in
 * processions; a deacon only to give Benediction (c. 943), which is always in white with the lavish set.
 */
export function wearsCope(order: ClericalOrder, color: LiturgicalColor, tier: Tier): boolean {
  return order !== 'deacon' || (color === 'white' && tier === 'lavish');
}

export function pieceName(piece: SetPiece): string {
  if (piece.item === 'altar') return 'Altar frontal, chalice veil, and burse';
  if (piece.item === 'veil') return 'Humeral veil (for Benediction)';
  const who = piece.order === 'archbishop' ? 'Your' : `The ${piece.order}’s`;
  return piece.item === 'cope' ? `${who} cope` : `${who} vestments`;
}

export interface SetQuote {
  pieces: { piece: SetPiece; cost: number; weeks: number; fit: number; faith: number; blocked: string | null }[];
  cost: number;
  weeks: number;
  faith: number;
}

/** Prices a set order: the chosen pieces that can be ordered, with one delivery date (the longest lead time). */
export function quoteSet(state: GameState, color: LiturgicalColor, tier: Tier, chosen: SetPiece[]): SetQuote {
  const pieces = chosen.map((piece) => {
    const blocked = commissionBlockedReason(state, piece.item, piece.order, color, tier, true);
    const { weeks, stats } = makePending(state, 0, piece.item, piece.order, color, tier);
    const fx = deliveryEffects(state, piece.item, piece.order, color, stats.beauty, tier);
    return { piece, cost: stats.cost, weeks, fit: stats.beauty, faith: fx.faith, blocked };
  });
  const ok = pieces.filter((x) => !x.blocked);
  return {
    pieces,
    cost: ok.reduce((sum, x) => sum + x.cost, 0),
    weeks: Math.max(0, ...ok.map((x) => x.weeks)),
    faith: Math.round(ok.reduce((sum, x) => sum + x.faith, 0) * 10) / 10,
  };
}

/**
 * Orders the chosen pieces of a set together. They share a batch, are paid for now, and arrive together
 * on the date of the longest lead time. Pieces that can't be ordered (already owned, on order) are skipped.
 */
export function orderSet(state: GameState, color: LiturgicalColor, tier: Tier, chosen: SetPiece[], rush = false): GameState {
  const quote = quoteSet(state, color, tier, chosen);
  const ok = quote.pieces.filter((x) => !x.blocked);
  if (!ok.length || quote.cost > state.resources.treasury) return state;
  const batch = state.sacristy.nextId;
  let nextId = state.sacristy.nextId;
  const pending = ok.map(({ piece }) => {
    const { p } = makePending(state, nextId++, piece.item, piece.order, color, tier);
    return { ...p, due: state.weekStart + quote.weeks * 7, batch };
  });
  let next: GameState = {
    ...state,
    sacristy: { ...state.sacristy, pending: [...state.sacristy.pending, ...pending], nextId },
    resources: { ...state.resources, treasury: state.resources.treasury - quote.cost },
  };
  const setName = `the ${TIER_NAME[tier].toLowerCase()} ${COLOR_INFO[color].name.toLowerCase()} set`;
  next = addLog(
    next,
    `You ordered ${setName} (${ok.length} piece${ok.length === 1 ? '' : 's'}) from a vestment maker (${formatMoney(quote.cost)}). Expected in about ${quote.weeks} weeks, the week of ${shortDate(state.weekStart + quote.weeks * 7)}.`,
  );
  return rush ? deliverBatch(next, batch, true) : next;
}

/** Delivers every piece of a batch at once, with one entry in the log. */
function deliverBatch(state: GameState, batch: number, rushed = false): GameState {
  const pieces = state.sacristy.pending.filter((p) => p.batch === batch);
  if (!pieces.length) return state;
  const faithBefore = state.resources.faith;
  let next = state;
  for (const p of pieces) next = deliverOne(next, p.id, rushed, true);
  const first = pieces[0];
  const setName = `The ${TIER_NAME[first.tier ?? 'standard'].toLowerCase()} ${COLOR_INFO[first.color ?? 'white'].name.toLowerCase()} set`;
  const effect = next.resources.faith > faithBefore ? ' The faithful notice the care given to the liturgy.' : '';
  const how = rushed ? ' (test mode: rushed)' : '';
  return addLog(next, `${setName} arrived from the vestment maker${how}: ${pieces.length} piece${pieces.length === 1 ? '' : 's'}.${effect}`, 'good');
}

export function commission(state: GameState, item: CommissionItem, order: ClericalOrder, color?: LiturgicalColor, tier: Tier = 'standard'): GameState {
  if (commissionBlockedReason(state, item, order, color, tier)) return state;
  const d = designFor(state.designs, order, color ?? 'white', tier);
  const stats = statsFor(item, order, d, color, tier);
  const weeks = leadWeeks(item, order, d);
  const p: PendingCommission = {
    id: state.sacristy.nextId,
    item,
    order,
    color: PER_COLOR.includes(item) ? color : undefined,
    tier: PER_COLOR.includes(item) ? tier : undefined,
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
    `You ordered ${itemName(item, order, color, PER_COLOR.includes(item) ? tier : undefined)} from a vestment maker (${formatMoney(stats.cost)}). Expected in about ${weeks} weeks, the week of ${shortDate(p.due)}.`,
  );
}

/** Delivers orders that are due by the current week. Called as each week begins. Sets arrive together. */
export function deliverCommissions(state: GameState): GameState {
  let next = state;
  const due = state.sacristy.pending.filter((q) => q.due <= state.weekStart);
  for (const batch of new Set(due.filter((p) => p.batch !== undefined).map((p) => p.batch!))) next = deliverBatch(next, batch);
  for (const p of due.filter((q) => q.batch === undefined)) next = deliverOne(next, p.id);
  return next;
}

/** Whether the sacristy already has this item made to this design. */
export function matchesOwned(
  state: GameState, item: CommissionItem, order: ClericalOrder, color: LiturgicalColor | undefined, d: VestmentDesign, tier: Tier = 'standard',
): boolean {
  const owned = ownedFor(state.sacristy, item, order, color, tier);
  if (!owned) return false;
  return KEYS_OF[item].every((k) => (owned.design[k] ?? DEFAULT_DESIGN[k]) === d[k]);
}

/** Test mode: order and receive at once, at the normal price. */
export function rushOrder(state: GameState, item: CommissionItem, order: ClericalOrder, color?: LiturgicalColor, tier: Tier = 'standard'): GameState {
  const ordered = commission(state, item, order, color, tier);
  return ordered === state ? state : deliverOne(ordered, state.sacristy.nextId, true);
}

/** Delivers one pending order now (on its due date, or rushed in test mode). */
export function deliverOne(state: GameState, id: number, rushed = false, quiet = false): GameState {
  // Rushing one piece of a set rushes the whole set.
  const piece = state.sacristy.pending.find((q) => q.id === id);
  if (!quiet && piece?.batch !== undefined) return deliverBatch(state, piece.batch, rushed);
  let next = state;
  for (const p of state.sacristy.pending.filter((q) => q.id === id)) {
    const tier = p.tier ?? 'standard';
    const fx = deliveryEffects(next, p.item, p.order, p.color, p.beauty, tier);
    const owned: OwnedVestments = { label: p.label, design: p.design, beauty: p.beauty, durability: p.durability, acquired: next.weekStart };
    const sacristy: Sacristy = { ...next.sacristy, pending: next.sacristy.pending.filter((q) => q.id !== p.id) };
    if (p.item === 'vestments') sacristy.colored = { ...sacristy.colored, [colorKey(p.order, p.color!, tier)]: owned };
    else if (p.item === 'cope') sacristy.copes = { ...sacristy.copes, [colorKey(p.order, p.color!, tier)]: owned };
    else if (p.item === 'altar') sacristy.altar = { ...sacristy.altar, [altarKey(p.color!, tier)]: owned };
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
    const name = itemName(p.item, p.order, p.color, p.tier);
    const effect = fx.faith > 0 ? ' The faithful notice the care given to the liturgy.' : '';
    const how = rushed ? ' (test mode: rushed)' : '';
    if (quiet) continue;
    next = addLog(next, `${name[0].toUpperCase()}${name.slice(1)} arrived from the vestment maker${how}.${effect}`, 'good');
  }
  return next;
}

/**
 * Sets one choice. Linens, insignia, and the veil have their own place. Colored vestments, copes, and the
 * altar go in the layer chosen by `scope`: the set style (all colors and clerics), this color, or this
 * cleric in this color. Setting a broader layer leaves narrower overrides in place.
 */
export function setDesign(
  state: GameState, order: ClericalOrder, color: LiturgicalColor, tier: Tier, key: DesignKey, value: string, scope: DesignScope = 'cleric',
): GameState {
  if (!SLOTS[key] || !optionsFor(order, key).some((o) => o.id === value)) return state;
  const book = state.designs;
  const group = storageOf(key);
  if (group === 'insignia') return { ...state, designs: { ...book, insignia: { ...book.insignia, [key]: value } } };
  if (group === 'veil') return { ...state, designs: { ...book, veil: { ...book.veil, [key]: value } } };
  if (group === 'linens') {
    return { ...state, designs: { ...book, linens: { ...book.linens, [order]: { ...book.linens[order], [key]: value } } } };
  }
  // The altar is not a cleric's: its narrowest layer is the color.
  // The altar is not anyone's own: your own set never reaches it.
  const level = group === 'altar' && (scope === 'cleric' || scope === 'mine') ? (scope === 'mine' ? 'style' : 'color') : scope;
  if (level === 'mine') {
    return { ...state, designs: { ...book, mine: { ...book.mine, [tier]: { ...book.mine?.[tier], [key]: value } } } };
  }
  if (level === 'style') {
    return { ...state, designs: { ...book, styles: { ...book.styles, [tier]: { ...book.styles?.[tier], [key]: value } } } };
  }
  if (level === 'color') {
    const ak = altarKey(color, tier);
    return { ...state, designs: { ...book, colorOverrides: { ...book.colorOverrides, [ak]: { ...book.colorOverrides?.[ak], [key]: value } } } };
  }
  const ck = colorKey(order, color, tier);
  return { ...state, designs: { ...book, colored: { ...book.colored, [ck]: { ...book.colored[ck], [key]: value } } } };
}

/** Removes an override, so the choice comes from the broader layer again. */
export function clearOverride(state: GameState, order: ClericalOrder, color: LiturgicalColor, tier: Tier, key: DesignKey, level: 'color' | 'cleric'): GameState {
  const book = state.designs;
  const without = (d: Partial<VestmentDesign> | undefined) => {
    const out = { ...d };
    delete out[key];
    return out;
  };
  if (level === 'color') {
    const ak = altarKey(color, tier);
    return { ...state, designs: { ...book, colorOverrides: { ...book.colorOverrides, [ak]: without(book.colorOverrides?.[ak]) } } };
  }
  const ck = colorKey(order, color, tier);
  return { ...state, designs: { ...book, colored: { ...book.colored, [ck]: without(book.colored[ck]) } } };
}

// ---------- Style presets ----------

type TierDesigns = Record<Tier, Partial<VestmentDesign>>;

export const PRESETS: Record<Exclude<PresetId, 'recommended'>, { name: string; description: string; styles: TierDesigns }> = {
  gothic: {
    name: 'Gothic Revival',
    description: 'Full Gothic cuts with Y-cross orphreys, after medieval models, as revived in the 19th century.',
    styles: {
      lavish: { chasubleCut: 'gothic', dalmaticCut: 'gothic', stoleShape: 'straight', fabric: 'brocade', orphrey: 'y-cross', symbol: 'chi-rho', embroidery: 'applique', orphreyColor: 'gold', edging: 'galloon', stoleEnds: 'fringe', stoleEmblem: 'cross', copeHood: 'shield', morse: 'gilt', frontal: 'embroidered', chaliceVeil: 'color', burse: 'matching' },
      standard: { chasubleCut: 'gothic', dalmaticCut: 'gothic', stoleShape: 'straight', fabric: 'damask', orphrey: 'y-cross', symbol: 'cross', embroidery: 'applique', orphreyColor: 'gold', edging: 'cord', stoleEnds: 'tassel', stoleEmblem: 'cross', copeHood: 'shield', morse: 'silver', frontal: 'paneled', chaliceVeil: 'color', burse: 'matching' },
      plain: { chasubleCut: 'gothic', dalmaticCut: 'gothic', stoleShape: 'straight', fabric: 'wool', orphrey: 'column', symbol: 'none', embroidery: 'machine', orphreyColor: 'tonal', edging: 'cord', stoleEnds: 'plain', stoleEmblem: 'cross', copeHood: 'hood', morse: 'cloth', frontal: 'plain', chaliceVeil: 'color', burse: 'none' },
    },
  },
  roman: {
    name: 'Roman',
    description: 'Fiddleback chasubles, short stiff dalmatics, spade-ended stoles, and column orphreys, as worn from the 17th to the 20th century.',
    styles: {
      lavish: { chasubleCut: 'roman', dalmaticCut: 'roman', stoleShape: 'spade', fabric: 'brocade', orphrey: 'column', symbol: 'ihs', embroidery: 'applique', orphreyColor: 'gold', edging: 'galloon', stoleEnds: 'fringe', stoleEmblem: 'cross', copeHood: 'round', morse: 'gilt', frontal: 'embroidered', chaliceVeil: 'lace', burse: 'matching' },
      standard: { chasubleCut: 'roman', dalmaticCut: 'roman', stoleShape: 'spade', fabric: 'damask', orphrey: 'column', symbol: 'ihs', embroidery: 'applique', orphreyColor: 'gold', edging: 'cord', stoleEnds: 'fringe', stoleEmblem: 'cross', copeHood: 'round', morse: 'silver', frontal: 'paneled', chaliceVeil: 'color', burse: 'matching' },
      plain: { chasubleCut: 'roman', dalmaticCut: 'roman', stoleShape: 'spade', fabric: 'wool', orphrey: 'column', symbol: 'none', embroidery: 'machine', orphreyColor: 'tonal', edging: 'cord', stoleEnds: 'plain', stoleEmblem: 'cross', copeHood: 'round', morse: 'cloth', frontal: 'plain', chaliceVeil: 'color', burse: 'none' },
    },
  },
  simple: {
    name: 'Simple',
    description: 'Monastic cuts and natural fabrics with little ornament: noble simplicity, letting the fabric speak.',
    styles: {
      lavish: { chasubleCut: 'monastic', dalmaticCut: 'gothic', stoleShape: 'straight', fabric: 'damask', orphrey: 'tau', symbol: 'cross', embroidery: 'applique', orphreyColor: 'silver', edging: 'cord', stoleEnds: 'tassel', stoleEmblem: 'cross', copeHood: 'shield', morse: 'silver', frontal: 'paneled', chaliceVeil: 'color', burse: 'matching' },
      standard: { chasubleCut: 'monastic', dalmaticCut: 'gothic', stoleShape: 'straight', fabric: 'wool', orphrey: 'column', symbol: 'none', embroidery: 'applique', orphreyColor: 'tonal', edging: 'cord', stoleEnds: 'plain', stoleEmblem: 'cross', copeHood: 'hood', morse: 'cloth', frontal: 'plain', chaliceVeil: 'color', burse: 'none' },
      plain: { chasubleCut: 'monastic', dalmaticCut: 'gothic', stoleShape: 'straight', fabric: 'wool', orphrey: 'none', symbol: 'none', embroidery: 'machine', orphreyColor: 'tonal', edging: 'none', stoleEnds: 'plain', stoleEmblem: 'none', copeHood: 'hood', morse: 'cloth', frontal: 'none', chaliceVeil: 'color', burse: 'none' },
    },
  },
};

/** Choices whose best option depends on the color and set (everything but the cuts). */
const FIT_KEYS: DesignKey[] = [...COLORED_KEYS, ...ALTAR_KEYS].filter(
  (k) => !['chasubleCut', 'dalmaticCut', 'stoleShape'].includes(k) && SLOTS[k].options.some((o) => o.mood !== undefined),
);

function bestOption(key: DesignKey, color: LiturgicalColor, tier: Tier): string {
  const opts = SLOTS[key].options.filter((o) => !o.onlyFor);
  return opts.reduce((a, b) => (fitFor(b, color, tier) > fitFor(a, color, tier) ? b : a)).id;
}

/**
 * Applies a preset to all three set styles, replacing color changes (per-cleric changes stay). The
 * "recommended" preset keeps the cuts already chosen and takes the best choice for each color and set (for the priest; rank adjusts the
 * others): the style holds the best for the color the set is used most in, and only colors that differ
 * get overrides.
 */
export function applyPreset(state: GameState, preset: PresetId): GameState {
  const book = state.designs;
  if (preset !== 'recommended') {
    return { ...state, designs: { ...book, styles: { ...PRESETS[preset].styles }, colorOverrides: {}, layout: 2 } };
  }
  const styles: Partial<Record<Tier, Partial<VestmentDesign>>> = {};
  const colorOverrides: DesignBook['colorOverrides'] = {};
  for (const tier of TIERS) {
    const colors = ALL_COLORS.filter((c) => tierUsage(c)[tier].days > 0);
    if (!colors.length) continue;
    const main = colors.reduce((a, b) => (tierUsage(b)[tier].days > tierUsage(a)[tier].days ? b : a));
    // Cuts are a matter of taste: keep the ones already chosen for this set.
    const current = book.styles?.[tier] ?? {};
    const style: Partial<VestmentDesign> = {
      chasubleCut: current.chasubleCut ?? DEFAULT_DESIGN.chasubleCut,
      dalmaticCut: current.dalmaticCut ?? DEFAULT_DESIGN.dalmaticCut,
      stoleShape: current.stoleShape ?? DEFAULT_DESIGN.stoleShape,
    };
    for (const k of FIT_KEYS) style[k] = bestOption(k, main, tier);
    styles[tier] = style;
    for (const c of colors) {
      const diff: Partial<VestmentDesign> = {};
      for (const k of FIT_KEYS) {
        const best = bestOption(k, c, tier);
        if (best !== style[k]) diff[k] = best;
      }
      if (Object.keys(diff).length) colorOverrides[altarKey(c, tier)] = diff;
    }
  }
  // Where an option only the archbishop may use (his arms) is best for his own vestments, add it for him,
  // unless he has already chosen something himself.
  const colored = { ...book.colored };
  const draft: DesignBook = { ...book, styles, colorOverrides, colored, layout: 2 };
  for (const tier of TIERS) {
    for (const c of ALL_COLORS.filter((x) => tierUsage(x)[tier].days > 0)) {
      const key = colorKey('archbishop', c, tier);
      for (const k of FIT_KEYS) {
        if (storageOf(k) !== 'colored' || book.colored[key]?.[k] !== undefined) continue;
        const opts = optionsFor('archbishop', k);
        const best = opts.reduce((x, y) => (rankFit('archbishop', k, y, c, tier) > rankFit('archbishop', k, x, c, tier) ? y : x));
        const current = SLOTS[k].options.find((o) => o.id === designFor(draft, 'archbishop', c, tier)[k])!;
        if (best.onlyFor && rankFit('archbishop', k, best, c, tier) > rankFit('archbishop', k, current, c, tier) + 0.05) {
          colored[key] = { ...colored[key], [k]: best.id };
        }
      }
    }
  }
  return { ...state, designs: draft };
}

/**
 * A style applied only where the designer's "Changes apply to" points: one set in every color, one color of a set, or
 * one cleric's vestments in one color. Hand edits there are replaced by the style; nothing outside the scope changes.
 */
export function applyPresetScoped(
  state: GameState, preset: PresetId, scope: DesignScope, order: ClericalOrder, color: LiturgicalColor, tier: Tier,
): GameState {
  if (scope === 'style') {
    // One whole set: the style (or the recommendation) for this set only; its single-color changes are replaced.
    const whole = applyPreset(state, preset).designs;
    const book = state.designs;
    const colorOverrides = { ...book.colorOverrides };
    for (const c of ALL_COLORS) {
      const k = altarKey(c, tier);
      if (whole.colorOverrides?.[k]) colorOverrides[k] = whole.colorOverrides[k];
      else delete colorOverrides[k];
    }
    return { ...state, designs: { ...book, styles: { ...book.styles, [tier]: whole.styles?.[tier] ?? {} }, colorOverrides, layout: 2 } };
  }
  // One color, one cleric, or your own set: each of the style's choices, set at that level.
  const values: Partial<VestmentDesign> = preset === 'recommended'
    ? Object.fromEntries(FIT_KEYS.map((k) => [k, bestOption(k, color, tier)]))
    : { ...PRESETS[preset].styles[tier] };
  let s = state;
  for (const [k, v] of Object.entries(values)) {
    if (v !== undefined) s = setDesign(s, order, color, tier, k as DesignKey, String(v), scope);
  }
  return s;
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

/**
 * Copies one cleric's set (one color and tier) to his other colors in the same tier, to the other clerics,
 * or to his other tiers in the same color.
 */
export function copyDesign(state: GameState, order: ClericalOrder, color: LiturgicalColor, tier: Tier, to: 'colors' | 'clerics' | 'tiers'): GameState {
  const book = state.designs;
  const source = designFor(book, order, color, tier);
  const colored = { ...book.colored };
  const linens = { ...book.linens };
  if (to === 'colors') {
    for (const c of ALL_COLORS) colored[colorKey(order, c, tier)] = pick(source, COLORED_KEYS);
  } else if (to === 'tiers') {
    for (const t of TIERS) colored[colorKey(order, color, t)] = pick(source, COLORED_KEYS);
  } else {
    for (const o of ORDERS) {
      colored[colorKey(o, color, tier)] = pick(source, COLORED_KEYS);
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
    for (const c of ALL_COLORS) for (const t of TIERS) book.colored[colorKey(o, c, t)] = pick(d, COLORED_KEYS);
  }
  return book;
}
