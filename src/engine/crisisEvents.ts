import type { GameState, Parish } from '../types';
import { addLog, clamp, formatMoney } from './log';
import { bump, openEvent, registerEvent, registerOpener, registerScheduled, schedule } from './events';
import { randomRange } from './rng';
import { parishRef } from './clergy';
import { dn, toYMD } from './calendar/dates';

// Crises (6b-6d): none to three a year, at random weeks (a troubled see leans to more). Each kind says when it can happen and how likely it is; your choices sway how it ends.

export interface CrisisKind {
  kind: string;
  /** Relative chance, given the state of the archdiocese; 0 when it cannot happen. */
  weight: (s: GameState) => number;
  open: (s: GameState, rnd: () => number) => GameState;
}

const CRISES: CrisisKind[] = [];
/** Whether a kind of event is a crisis (for the pop-up when one opens). */
export const isCrisis = (kind: string) => CRISES.some((c) => c.kind === kind);
/** Adds a kind of crisis to those that may come (6b-6d). */
export function registerCrisis(c: CrisisKind): void {
  CRISES.push(c);
  registerOpener(c.kind, c.open);
}

export const parishById = (s: GameState, id: unknown) => s.parishes.find((p) => p.id === id);
export const setParish = (s: GameState, id: string, f: (p: Parish) => Parish): GameState => ({ ...s, parishes: s.parishes.map((p) => (p.id === id ? f(p) : p)) });

// ---- A failing roof ----

const roofCost = (p: Parish) => Math.round((90_000 + p.families * 25) / 1000) * 1000;

registerCrisis({
  kind: 'roof',
  // Old roofs fail: likelier the worse the buildings are.
  weight: (s) => s.parishes.reduce((n, p) => n + Math.max(0, 70 - p.condition), 0) / 40 + 0.3,
  open: (s, rnd) => {
    // The parish in the worst repair is likeliest.
    const weights = s.parishes.map((p) => Math.max(1, 90 - p.condition));
    let r = rnd() * weights.reduce((a, b) => a + b, 0);
    const p = s.parishes.find((_, i) => (r -= weights[i]) < 0) ?? s.parishes[0];
    const next = openEvent(s, { kind: 'roof', week: s.weekStart, due: s.weekStart + 14, data: { parish: p.id } });
    return addLog(next, `Water is coming through the roof at ${parishRef(p.name)}. See your agenda.`, 'bad');
  },
});

registerEvent({
  kind: 'roof',
  category: 'admin',
  title: (ev, s) => `The roof at ${parishRef(parishById(s, ev.data?.parish)?.name) ?? 'a parish'}`,
  text: (ev, s) => {
    const p = parishById(s, ev.data?.parish);
    if (!p) return 'A roof is failing.';
    return `After heavy rain, water is pouring into ${parishRef(p.name)}: buckets in the aisles, plaster down in the sanctuary. The building is at ${Math.round(p.condition)}. A contractor quotes ${formatMoney(roofCost(p))} for a new roof.`;
  },
  options: (ev, s) => {
    const p = parishById(s, ev.data?.parish);
    const cost = p ? roofCost(p) : 0;
    return [
      { id: 'replace', label: `Replace the roof (${formatMoney(cost)})`, detail: 'Done properly, it lasts fifty years. The building is much improved.' },
      { id: 'appeal', label: 'Ask the parishioners to raise the money', detail: 'A parish appeal over two months: the people rally, and the treasury pays only what they cannot. The roof waits.' },
      { id: 'patch', label: `Patch it for now (${formatMoney(25_000)})`, detail: 'It stops the water this year. It may fail again.' },
      { id: 'close', label: 'Close the church until it can be fixed', detail: 'No cost now; Masses move to the parish hall, and people drift away.' },
    ];
  },
  fallback: () => 'patch',
  apply: (s, ev, choice, rnd) => {
    const p = parishById(s, ev.data?.parish);
    if (!p) return s;
    const cost = roofCost(p);
    if (choice === 'replace') {
      const next = setParish(bump(s, { treasury: -cost }), p.id, (x) => ({ ...x, condition: clamp(x.condition + 35, 0, 100) }));
      return addLog(next, `A new roof for ${parishRef(p.name)} (${formatMoney(cost)}). It will outlast everyone in the parish.`, 'good');
    }
    if (choice === 'appeal') {
      // What the people give depends on how many come, and how engaged the archdiocese is.
      const raised = Math.min(cost * 1.1, Math.round(p.families * (p.attendance / 100) * (90 + s.resources.engagement * 2) / 100) * 100);
      const next = schedule(s, { week: s.weekStart + 56, kind: 'roof-appeal', data: { parish: p.id, raised, cost } });
      return addLog(next, `${parishRef(p.name)} begins an appeal for its roof. The pastor preaches on it every Sunday.`);
    }
    if (choice === 'patch') {
      let next = setParish(bump(s, { treasury: -25_000 }), p.id, (x) => ({ ...x, condition: clamp(x.condition + 6, 0, 100) }));
      // A patch holds a while; it may give way within the year.
      if (rnd() < 0.45) next = schedule(next, { week: s.weekStart + Math.round(20 + rnd() * 20) * 7, kind: 'roof-again', data: { parish: p.id } });
      return addLog(next, `The roof at ${parishRef(p.name)} is patched (${formatMoney(25_000)}).`);
    }
    const next = setParish(s, p.id, (x) => ({ ...x, attendance: clamp(x.attendance - 3, 2, 60) }));
    return addLog(schedule(next, { week: s.weekStart + 12 * 7, kind: 'roof-again', data: { parish: p.id } }), `${parishRef(p.name)} is closed; Masses move to the parish hall. The roof still needs fixing.`, 'bad');
  },
});

registerScheduled('roof-appeal', (s, e) => {
  const p = parishById(s, e.data?.parish);
  if (!p) return s;
  const raised = Number(e.data?.raised ?? 0);
  const cost = Number(e.data?.cost ?? 0);
  const rest = Math.max(0, cost - raised);
  let next = setParish(bump(s, { treasury: -rest, engagement: 0.8 }), p.id, (x) => ({ ...x, condition: clamp(x.condition + 35, 0, 100), attendance: clamp(x.attendance + 0.5, 2, 60) }));
  next = addLog(next, `The people of ${parishRef(p.name)} raise ${formatMoney(raised)} for their roof${rest ? `; the archdiocese pays the other ${formatMoney(rest)}` : ', all of it'}. The new roof goes on.`, 'good');
  return next;
});

registerScheduled('roof-again', (s, e) => {
  const p = parishById(s, e.data?.parish);
  if (!p) return s;
  return addLog(openEvent(s, { kind: 'roof', week: s.weekStart, due: s.weekStart + 14, data: { parish: p.id }, id: `roof-${p.id}-${s.weekStart}` }), `The roof at ${parishRef(p.name)} is failing again.`, 'bad');
});

// ---- The rhythm of crises ----

/**
 * How many crises a year brings: none in some years, at most three. Such things reach an archbishop's own desk
 * rarely; most weeks hold only the ordinary business of the archdiocese.
 */
function crisesThisYear(s: GameState, rnd: () => number): number {
  const troubled = s.see?.preset === 'kingsbridge';
  const r = rnd();
  const odds = troubled ? [0.08, 0.27, 0.38, 0.27] : [0.15, 0.3, 0.35, 0.2];
  let acc = 0;
  for (let n = 0; n < odds.length; n++) if (r < (acc += odds[n])) return n;
  return 3;
}

export function advanceCrises(state: GameState): GameState {
  let seed = state.rngSeed;
  const rnd = () => {
    const [v, n] = randomRange(seed, 0, 1);
    seed = n;
    return v;
  };
  let s = state;
  // In tests, crises can be held off until a given week.
  if (s.nextCrisis !== undefined && s.weekStart < s.nextCrisis) return s;
  const year = toYMD(s.weekStart).year;
  // At the turn of each year: how many crises, and in which weeks, scattered through the year.
  if (s.crisisPlan?.year !== year) {
    const n = crisesThisYear(s, rnd);
    const start = Math.max(s.weekStart, dn(year, 0, 1));
    const weeks = Array.from({ length: n }, () => start + Math.floor(rnd() * Math.max(1, (dn(year, 11, 24) - start) / 7)) * 7).sort((a, b) => a - b);
    s = { ...s, crisisPlan: { year, weeks } };
  }
  const due = s.crisisPlan!.weeks.filter((w) => w <= s.weekStart);
  if (due.length) {
    s = { ...s, crisisPlan: { year, weeks: s.crisisPlan!.weeks.filter((w) => w > s.weekStart) } };
    // Never two of one kind at once.
    const open = CRISES.filter((c) => !s.events?.some((e) => e.kind === c.kind));
    const weights = open.map((c) => c.weight(s));
    let r = rnd() * weights.reduce((a, b) => a + b, 0);
    const pick = open.find((_, i) => (r -= weights[i]) < 0);
    if (pick) s = pick.open(s, rnd);
  }
  return { ...s, rngSeed: seed };
}
