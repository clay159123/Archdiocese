import type { GameState } from '../types';
import { SANCTUARY_SLOTS } from '../data/cathedral/sanctuary';
import { GLASS_SCALED, WINDOWS_SLOTS } from '../data/cathedral/windows';
import { MUSIC_SLOTS } from '../data/cathedral/music';
import {
  allowedIn,
  CATHEDRAL_SLOTS,
  NAMINGS,
  STYLE_NAMES,
  TITLES,
  slotShown,
  type CathedralDesign,
  type CathedralKey,
  type CathedralOption,
  type CathedralStyle,
} from '../data/cathedral/options';

// The new cathedral: estimates of cost, time, and quality for a design, and changes to it.

export function cathOption(key: CathedralKey, d: CathedralDesign): CathedralOption {
  const slot = CATHEDRAL_SLOTS[key];
  return slot.options.find((x) => x.id === d[key]) ?? slot.options[0];
}

export function cathedralName(d: CathedralDesign, basilica = false): string {
  const title = TITLES.find((t) => t.id === d.title)?.name ?? 'the Immaculate Conception';
  const naming = NAMINGS.find((n) => n.id === d.naming)?.id ?? 'cathedral';
  const prefix = naming === 'metropolitan' ? 'Metropolitan Cathedral' : naming === 'archcathedral' ? 'Archcathedral' : 'Cathedral';
  return `${prefix}${basilica ? ' Basilica' : ''} of ${title}`;
}

/** Whether a choice belongs to the chosen style. */
export function suitsStyle(opt: CathedralOption, style: string): boolean {
  return !opt.suits || opt.suits.includes(style as CathedralStyle);
}

/** Choices whose fit with the style matters (not the site, the size, or the style itself). */
const STYLED: CathedralKey[] = [
  'architect', 'plan', 'choir', 'chapels', 'forecourt', 'towers', 'material', 'roof', 'rose', 'portal', 'statues',
  ...(Object.keys(SANCTUARY_SLOTS) as CathedralKey[]),
  ...(Object.keys(WINDOWS_SLOTS) as CathedralKey[]),
  ...(Object.keys(MUSIC_SLOTS) as CathedralKey[]),
];
const WINDOWS_KEYS = Object.keys(WINDOWS_SLOTS) as CathedralKey[];
const MUSIC_KEYS = Object.keys(MUSIC_SLOTS) as CathedralKey[];
const SANCTUARY_KEYS = Object.keys(SANCTUARY_SLOTS) as CathedralKey[];
/** Floor and ceiling are priced for 1,500 seats and scale with the building. */
const SCALED: CathedralKey[] = ['floor', 'ceiling'];

export interface CostLine {
  label: string;
  amount: number;
}

export interface CathedralEstimate {
  seats: number;
  cost: number;
  lines: CostLine[];
  years: number;
  /** Quality of the choices, 0-10. */
  beauty: number;
  /** How well the choices belong together, 0-10. */
  harmony: number;
  /** Choices unusual for the style. */
  unusual: string[];
  /** Problems that would stop the project. */
  problems: string[];
}

const COMPLEXITY: Record<CathedralStyle, number> = {
  gothic: 3, romanesque: 2, renaissance: 2, baroque: 2.5, neoclassical: 1.5, mission: 0.5, byzantine: 2, modern: 0,
};
const TOWER_YEARS: Record<string, number> = { twin: 1.5, single: 0.75, spire: 1, dome: 1, campanile: 0.5, none: 0 };

/**
 * Estimates the new cathedral. The building costs about $40,000 a seat before the style, walls, and plan
 * are taken into account; towers, the facade, and the site are added; the architect's fee is a share of
 * construction. Furnishings, glass, organ, and bells come later (parts 4b to 4e).
 */
export function estimate(d: CathedralDesign): CathedralEstimate {
  const style = d.style as CathedralStyle;
  const seats = Number(d.size) || 1500;
  const styleOpt = cathOption('style', d);
  const material = cathOption('material', d);
  const plan = cathOption('plan', d);
  const roof = cathOption('roof', d);
  const towers = cathOption('towers', d);
  const site = cathOption('site', d);
  const architect = cathOption('architect', d);

  const ornament = cathOption('ornament', d);
  const building = Math.round(seats * 40_000 * styleOpt.cost * material.cost * plan.cost * ornament.cost);
  const roofCost = Math.round(seats * 2_000 * roof.cost);
  const towerCost = Math.round(towers.cost * material.cost);
  const facade = cathOption('rose', d).cost + cathOption('portal', d).cost + cathOption('statues', d).cost;
  const sanctuary = SANCTUARY_KEYS.reduce(
    (sum, k) => sum + Math.round(cathOption(k, d).cost * (SCALED.includes(k) ? seats / 1500 : 1)),
    0,
  );
  const additions = (['choir', 'chapels', 'sacristy', 'crypt'] as CathedralKey[]).reduce((sum, k) => sum + cathOption(k, d).cost, 0);
  const grounds = cathOption('residence', d).cost + cathOption('forecourt', d).cost;
  const windows = WINDOWS_KEYS.filter((k) => slotShown(k, d)).reduce(
    (sum, k) => sum + Math.round(cathOption(k, d).cost * ((GLASS_SCALED as string[]).includes(k) ? seats / 1500 : 1)),
    0,
  );
  // A second organ in the chancel when the choir has two (floor plan), about 40% of the first.
  const music = MUSIC_KEYS.filter((k) => slotShown(k, d)).reduce((sum, k) => sum + cathOption(k, d).cost, 0)
    + (d.organ === 'pipe' && d.choir === 'both' ? Math.round(cathOption('organSize', d).cost * 0.4) : 0);
  const construction = building + roofCost + towerCost + facade + sanctuary + additions + grounds + windows + music;
  const fee = Math.round(construction * architect.cost);
  const lines: CostLine[] = [
    { label: `Building (${seats.toLocaleString('en-US')} seats, ${STYLE_NAMES[style]}, ${ornament.label.toLowerCase()}, ${material.label.toLowerCase()})`, amount: building },
    { label: `Roof (${roof.label.toLowerCase()})`, amount: roofCost },
    { label: towers.label, amount: towerCost },
    { label: 'Facade: doors, sculpture, rose window, statues', amount: facade },
    { label: 'Sanctuary and interior: altar, cathedra, ambo, tabernacle, floor, ceiling', amount: sanctuary },
    { label: 'Choir, chapels, sacristy, crypt', amount: additions },
    { label: 'Stained glass, shrines, statues, Stations, font, ambry, confessionals', amount: windows },
    { label: 'Organ, bells, cornerstone, music for the dedication', amount: music },
    { label: 'Residence, offices, forecourt, cloister', amount: grounds },
    { label: `Architect’s fee (${Math.round(architect.cost * 100)}%)`, amount: fee },
    { label: `Site: ${site.label.toLowerCase()}`, amount: site.cost },
  ];
  const cost = lines.reduce((sum, l) => sum + l.amount, 0);

  // Ornament adds years, more so in the styles that carve the most (Gothic above all).
  const ornamentYears = { plain: -0.5, rich: 0, magnificent: 1.5 + COMPLEXITY[style] * 0.5 }[d.ornament] ?? 0;
  const extraYears = (d.chapels === 'chevet' ? 1 : 0) + (d.crypt === 'church' ? 0.5 : 0) + (d.residence === 'close' ? 0.5 : 0);
  const years = Math.round((extraYears + 2 + seats / 800 + COMPLEXITY[style] + ornamentYears + (TOWER_YEARS[d.towers] ?? 0) + (d.site === 'hill' ? 0.5 : 0)) * 2) / 2;

  const unusual = STYLED.filter((k) => slotShown(k, d) && !suitsStyle(cathOption(k, d), style)).map(
    (k) => `${CATHEDRAL_SLOTS[k].label}: ${cathOption(k, d).label.toLowerCase()} is unusual for ${STYLE_NAMES[style]}`,
  );
  const harmony = Math.max(0, 10 - 1.5 * unusual.length);
  const keys: CathedralKey[] = [
    'site', 'architect', 'style', 'ornament', 'plan', 'size', 'towers', 'material', 'roof', 'rose', 'portal', 'statues', ...SANCTUARY_KEYS,
    'choir', 'chapels', 'sacristy', 'crypt', 'residence', 'forecourt', ...WINDOWS_KEYS.filter((k) => slotShown(k, d)), ...MUSIC_KEYS.filter((k) => slotShown(k, d)),
  ];
  const quality = keys.reduce((sum, k) => sum + cathOption(k, d).beauty, 0) / keys.length;
  const beauty = Math.round((0.7 * quality + 0.3 * harmony) * 10) / 10;

  const problems: string[] = [];
  if (d.site === 'pro-cathedral' && seats > 1500) problems.push('The site beside the pro-cathedral has room for no more than 1,500 seats.');
  if (d.tabernacle === 'center' && d.cathedraPlace === 'apse') {
    problems.push('The tabernacle and the cathedra cannot both stand at the center of the apse: move one of them.');
  }
  if ((d.bells === 'ring' || d.bells === 'carillon') && d.towers === 'none') {
    problems.push('A ring of bells or a carillon needs a tower: add towers or a campanile, or choose fewer bells.');
  }
  if (d.site === 'downtown' && seats > 6000) problems.push('No downtown block is large enough for 10,000 seats; choose the donated land or the hill.');

  return { seats, cost, lines, years, beauty, harmony: Math.round(harmony * 10) / 10, unusual, problems };
}

export function setCathedral(state: GameState, key: CathedralKey | 'title' | 'naming', value: string): GameState {
  // Once the design goes to the councils it is fixed, until it is reopened (before ground is broken).
  if (state.cathedral.stage !== 'design') return state;
  const valid =
    key === 'title' ? TITLES.some((t) => t.id === value)
      : key === 'naming' ? NAMINGS.some((n) => n.id === value)
        : CATHEDRAL_SLOTS[key]?.options.some((x) => x.id === value);
  if (!valid) return state;
  if (state.cathedral.stage !== 'design') return state;
  const design = { ...state.cathedral.design, [key]: value } as CathedralDesign;
  if (key !== 'title' && key !== 'naming' && !allowedIn(key, design.style).some((o) => o.id === value)) return state;
  // A new style may rule out earlier choices: those fall back to the cheapest option the style allows.
  if (key === 'style') {
    for (const k of Object.keys(CATHEDRAL_SLOTS) as CathedralKey[]) {
      const allowed = allowedIn(k, value);
      if (!allowed.some((o) => o.id === design[k])) design[k] = allowed.reduce((a, b) => (b.cost < a.cost ? b : a)).id;
    }
  }
  return { ...state, cathedral: { ...state.cathedral, design } };
}
