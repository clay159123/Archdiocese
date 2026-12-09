import type { Arms, GameState } from '../types';
import { addLog, formatMoney } from './log';
import { randomRange } from './rng';
import { titularOf } from '../data/cardinal';

// Stage 11 extras: the tomb of an Archbishop, his funeral, and a cardinal's galero. A diocesan bishop, even retired,
// and a cardinal may be buried in his own church (c. 1242); by an old custom a cardinal's red hat is hung from the
// vault above his tomb, until it falls.

export type TombKind = 'slab' | 'wall' | 'sarcophagus' | 'effigy';
export type TombStone = 'carrara' | 'nero' | 'travertine' | 'granite' | 'verde';
export interface TombDesign {
  kind: TombKind;
  stone: TombStone;
  arms: 'carved' | 'painted' | 'none';
  emblem: 'cross' | 'chi-rho' | 'none';
  opening: 'hic-iacet' | 'in-pace' | 'exspecto';
  motto: boolean;
  place: 'crypt' | 'chapel' | 'cemetery';
}

/** Who lies there: enough to carve his epitaph and his arms. */
export interface Interred {
  given: string;
  surname: string;
  see: string;
  born: number;
  died?: number;
  cardinal?: string;
  motto: string;
  arms: Arms;
}

/** Your predecessor, when you succeeded him (11c-11d), and what became of him. */
export interface PredecessorInfo extends Interred {
  style: string;
  kind: 'emeritus' | 'pope';
  tomb?: TombDesign;
  buried?: boolean;
}

export const TOMB_KINDS: Record<TombKind, { label: string; cost: number; about: string }> = {
  slab: { label: 'A floor slab', cost: 15_000, about: 'A stone set in the floor, walked over by the faithful: the humblest, and very old.' },
  wall: { label: 'A wall monument', cost: 60_000, about: 'A tablet in an arched niche, the arms above.' },
  sarcophagus: { label: 'A sarcophagus', cost: 95_000, about: 'A stone chest with a gabled lid, raised on a plinth.' },
  effigy: { label: 'A sarcophagus with effigy', cost: 240_000, about: 'He lies carved upon the lid in mitre and vestments, as the medieval bishops do.' },
};
export const TOMB_STONES: Record<TombStone, { label: string; fill: string; edge: string; ink: string; factor: number }> = {
  carrara: { label: 'White Carrara marble', fill: '#ece9e2', edge: '#b9b3a6', ink: '#5a554c', factor: 1.3 },
  nero: { label: 'Black marble', fill: '#2c2b2b', edge: '#121212', ink: '#c9b26b', factor: 1.25 },
  travertine: { label: 'Travertine', fill: '#d9cbb0', edge: '#a8987a', ink: '#5b4a30', factor: 1 },
  granite: { label: 'Grey granite', fill: '#9a9a96', edge: '#6b6b67', ink: '#2c2c2a', factor: 0.9 },
  verde: { label: 'Verde antico', fill: '#3f5a4c', edge: '#243a2f', ink: '#d9cf9e', factor: 1.4 },
};
export const OPENINGS: Record<TombDesign['opening'], string> = {
  'hic-iacet': 'HIC IACET',
  'in-pace': 'HIC IN PACE QVIESCIT',
  exspecto: 'EXSPECTO RESVRRECTIONEM MORTVORVM',
};
export const PLACES: Record<TombDesign['place'], string> = {
  crypt: 'In the crypt of the cathedral (c. 1242)',
  chapel: 'In a side chapel of the cathedral (c. 1242)',
  cemetery: 'In the archdiocesan cemetery, among his people',
};

export const DEFAULT_TOMB: TombDesign = { kind: 'slab', stone: 'travertine', arms: 'carved', emblem: 'cross', opening: 'hic-iacet', motto: true, place: 'crypt' };
export const tombCost = (d: TombDesign) => Math.round((TOMB_KINDS[d.kind].cost * TOMB_STONES[d.stone].factor) / 1000) * 1000;

export function roman(n: number): string {
  const r: [number, string][] = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let out = '';
  for (const [v, s] of r) while (n >= v) { out += s; n -= v; }
  return out;
}
const latin = (t: string) => t.toUpperCase().replace(/U/g, 'V');

/** The epitaph, line by line, in Latin capitals. */
export function epitaph(d: TombDesign, p: Interred): string[] {
  return [
    OPENINGS[d.opening],
    latin(`${p.given} ${p.cardinal ? 'Card. ' : ''}${p.surname}`),
    ...(p.cardinal ? [latin(`S.R.E. Presbyter Cardinalis tit. ${p.cardinal}`)] : []),
    latin(`Archiepiscopus ${p.see}`),
    `NATVS A.D. ${roman(p.born)} · OBIIT A.D. ${p.died ? roman(p.died) : '———'}`,
    ...(d.motto && p.motto ? [`« ${latin(p.motto)} »`] : []),
    'R · I · P',
  ];
}

/** You, as you would lie there. */
export function selfInterred(s: GameState): Interred | null {
  const a = s.archbishop;
  if (!a) return null;
  return { given: a.given, surname: a.surname, see: s.archdioceseName.replace(/^Archdiocese of /, ''), born: a.born, cardinal: a.cardinal ? titularOf(a.cardinal.title)?.latin : undefined, motto: a.motto, arms: s.arms };
}

export const tombOf = (s: GameState) => s.tomb;
export const setTomb = (s: GameState, who: 'own' | 'predecessor', d: TombDesign): GameState => {
  if (who === 'own') return { ...s, tomb: d };
  const p = s.predecessorInfo;
  if (!p || p.buried) return s;
  return { ...s, predecessorInfo: { ...p, tomb: d } };
};

/** Each week in a successor's game: the Archbishop Emeritus grows old, and one day dies. */
export function advancePredecessor(state: GameState): GameState {
  const p = state.predecessorInfo;
  if (!p || p.kind !== 'emeritus' || p.died || state.ended || !state.archbishop) return state;
  const year = new Date(state.weekStart * 86_400_000).getUTCFullYear();
  const age = year - p.born;
  const [r, seed] = randomRange(state.rngSeed, 0, 1);
  let s = { ...state, rngSeed: seed };
  const chance = age >= 90 ? 1 / 120 : age >= 85 ? 1 / 250 : age >= 80 ? 1 / 450 : 1 / 1500;
  if (r >= chance) return s;
  s = { ...s, predecessorInfo: { ...p, died: year } };
  const rite = { kind: 'funeral' as const, week: s.weekStart, names: p.style };
  s = s.duties?.pendingRite
    ? { ...s, rome: { nextConsistory: s.weekStart + 52 * 7, ...s.rome, rites: [...(s.rome?.rites ?? []), rite] } }
    : { ...s, duties: { ...s.duties, pendingRite: rite } };
  return addLog(s, `${p.style}, your predecessor, has died at ${age}. The bells of the cathedral toll. His funeral is yours to celebrate.`, 'bad');
}

/** After the funeral: he is laid to rest in the tomb he chose (or a plain one), and a cardinal's hat goes up. */
export function bury(s: GameState): GameState {
  const p = s.predecessorInfo;
  if (!p || p.buried) return s;
  const d = p.tomb ?? DEFAULT_TOMB;
  const cost = tombCost(d);
  s = { ...s, predecessorInfo: { ...p, buried: true, tomb: d }, resources: { ...s.resources, treasury: s.resources.treasury - cost } };
  if (p.cardinal) s = { ...s, galeri: [...(s.galeri ?? []), `${p.given} Cardinal ${p.surname}`] };
  return addLog(s, `${p.style} is laid to rest: ${TOMB_KINDS[d.kind].label.toLowerCase()} of ${TOMB_STONES[d.stone].label.toLowerCase()}, ${PLACES[d.place].toLowerCase().replace(/ \(c\. 1242\)$/, '')} (${formatMoney(cost)}).${p.cardinal && d.place !== 'cemetery' ? ' His red galero is hung from the vault above, where it will stay until it falls.' : p.cardinal ? ' His red galero is hung from the cathedral vault, where it will stay until it falls.' : ''}`, 'neutral');
}
