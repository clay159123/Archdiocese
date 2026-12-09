import { riskOf, seekConsent } from './councils';
import type { CathedralGrowth, GameState } from '../types';
import { ADDITIONS, FORMER_ARCHBISHOPS, RETROFIT, type Addition } from '../data/cathedral/additions';
import { allowedIn, type CathedralKey } from '../data/cathedral/options';
import { estimate } from './cathedral';
import { addLog, clamp, formatMoney } from './log';

// Growing the cathedral after its dedication: one addition at a time, paid from the building fund, with the
// councils' consent for the larger ones. And the translation of the former archbishops to the crypt.

/** Additions above this need the consent of the Finance Council and the College of Consultors (c. 1277). */
export const CONSENT_ABOVE = 5_000_000;
const CONSENT_WEEKS = 4;

export function growthOf(state: GameState): CathedralGrowth {
  return state.cathedral.growth ?? { built: [] };
}

/** The design as it would be with an addition, if the addition changes the design and fits it. */
function changed(state: GameState, a: Addition) {
  const d = state.cathedral.design;
  const change = a.change?.(d);
  if (!change) return null;
  const next = { ...d, ...change };
  // Respect what the style rules out (a style with no rose window, no spire, and so on).
  for (const [k, v] of Object.entries(change)) {
    if (!allowedIn(k as CathedralKey, d.style).some((o) => o.id === v)) return null;
  }
  return next;
}

export interface AdditionOffer {
  addition: Addition;
  cost: number;
  weeks: number;
  /** Why it cannot be started, if it cannot. */
  blocked: string | null;
}

/** What can be added now, with its cost and time. */
export function additionOffers(state: GameState): AdditionOffer[] {
  const p = state.cathedral;
  if (p.stage !== 'dedicated') return [];
  const g = growthOf(state);
  const before = estimate(p.design);
  const out: AdditionOffer[] = [];
  for (const a of ADDITIONS) {
    let cost: number;
    let problem: string | null = null;
    if (a.change) {
      const next = changed(state, a);
      if (!next) continue;
      const after = estimate(next);
      cost = Math.max(500_000, Math.round(((after.cost - before.cost) * RETROFIT) / 100_000) * 100_000);
      problem = after.problems.find((x) => !before.problems.includes(x)) ?? null;
    } else {
      if (g.built.includes(a.id)) continue;
      cost = a.cost ?? 0;
    }
    const weeks = clamp(Math.round(cost / 250_000), 12, 156);
    const blocked = g.current ? 'Another addition is under way.' : problem ?? a.blocked?.(p.design, g.built) ?? null;
    out.push({ addition: a, cost, weeks, blocked });
  }
  return out;
}

export function startAddition(state: GameState, id: string): GameState {
  const offer = additionOffers(state).find((o) => o.addition.id === id);
  if (!offer || offer.blocked) return state;
  const p = state.cathedral;
  const needsConsent = offer.cost > CONSENT_ABOVE;
  if (needsConsent) {
    const vote = seekConsent(state, `addition-${id}-${offer.cost}`, riskOf(offer.cost, state.cathedral.fund.balance + Math.max(0, state.resources.treasury)));
    if (!vote.passed) return addLog(state, `${offer.addition.label}: the Finance Council and the College of Consultors will not consent to ${formatMoney(offer.cost)} (${vote.summary}). Build up the fund and ask again.`, 'bad');
  }
  const growth: CathedralGrowth = {
    ...growthOf(state),
    current: { id, cost: offer.cost, weeks: offer.weeks, spent: 0, start: state.weekStart + (needsConsent ? CONSENT_WEEKS * 7 : 0) },
  };
  const s: GameState = { ...state, cathedral: { ...p, growth } };
  return addLog(
    s,
    `${offer.addition.label}: ${formatMoney(offer.cost)}, about ${Math.round(offer.weeks / 4.33)} months of work.` +
      (needsConsent ? ' The Finance Council and the College of Consultors consent (c. 1277); work begins within the month.' : ''),
  );
}

/** A week of work on the addition under way, paid from the building fund. */
export function advanceGrowth(state: GameState): GameState {
  const p = state.cathedral;
  const g = p.growth;
  if (p.stage !== 'dedicated' || !g?.current || state.weekStart < g.current.start) return state;
  const cur = g.current;
  const weekly = Math.round(cur.cost / cur.weeks);
  const pay = Math.max(0, Math.min(weekly, p.fund.balance, cur.cost - cur.spent));
  let s: GameState = {
    ...state,
    cathedral: { ...p, fund: { ...p.fund, balance: p.fund.balance - pay }, growth: { ...g, current: { ...cur, spent: cur.spent + pay } } },
  };
  if (pay < weekly * 0.5 && !cur.stalled) {
    s = { ...s, cathedral: { ...s.cathedral, growth: { ...s.cathedral.growth!, current: { ...s.cathedral.growth!.current!, stalled: true } } } };
    s = addLog(s, 'Work on the addition to the cathedral slows: the building fund is nearly empty.', 'bad');
  } else if (pay >= weekly * 0.5 && cur.stalled) {
    s = { ...s, cathedral: { ...s.cathedral, growth: { ...s.cathedral.growth!, current: { ...s.cathedral.growth!.current!, stalled: false } } } };
  }
  if (cur.spent + pay >= cur.cost) s = finishAddition(s);
  return s;
}

export function finishAddition(state: GameState): GameState {
  const p = state.cathedral;
  const g = p.growth;
  if (!g?.current) return state;
  const a = ADDITIONS.find((x) => x.id === g.current!.id)!;
  const next = a.change ? changed(state, a) : null;
  const s: GameState = {
    ...state,
    cathedral: {
      ...p,
      design: next ?? p.design,
      spent: p.spent + g.current.cost,
      growth: { ...g, current: undefined, built: [...g.built, a.id] },
    },
  };
  return addLog(s, `${a.label}: finished. ${a.effect}.`, 'good');
}

/** Test mode: finishes the addition under way at once. */
export function testFinishAddition(state: GameState): GameState {
  const g = state.cathedral.growth;
  if (!g?.current) return state;
  return finishAddition(addLog(state, 'Test mode: the addition is finished at once.'));
}

/** The former archbishops are brought from the old cemetery to rest in the crypt of their cathedral (c. 1242). */
export function translateArchbishops(state: GameState): GameState {
  const p = state.cathedral;
  const g = growthOf(state);
  if (p.stage !== 'dedicated' || p.design.crypt === 'none' || g.translated) return state;
  const cost = 250_000;
  const s: GameState = {
    ...state,
    resources: { ...state.resources, treasury: state.resources.treasury - cost, faith: clamp(state.resources.faith + 2, 0, 100) },
    cathedral: { ...p, growth: { ...g, translated: true } },
  };
  return addLog(
    s,
    `After a Requiem Mass in the cathedral, the remains of the former archbishops are carried in procession from the old cemetery and laid in the crypt: ${FORMER_ARCHBISHOPS.join('; ')}. Diocesan bishops may be buried in their own church (c. 1242). Cost ${formatMoney(cost)}.`,
    'good',
  );
}
