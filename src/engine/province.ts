import type { GameState } from '../types';
import { NEW_BISHOPS, PROVINCES, STYLE_INFO, type BishopStyle } from '../data/province';
import { addLog, clamp } from './log';
import { bump, openEvent, registerEvent, registerOpener, registerScheduled, schedule } from './events';
import { randomRange } from './rng';
import { toYMD } from './calendar/dates';
import { holderOf } from './curia';

// Your duties as Metropolitan (9d). The metropolitan watches over faith and discipline in the suffragan dioceses and
// informs the Pope of abuses (c. 436 §1 1°); may make a canonical visitation of a see its bishop has neglected, with the
// Holy See's approval (2°); names an administrator if a vacant see's consultors fail to elect one within eight days
// (c. 421 §2); and his tribunal hears appeals from theirs (c. 1438 1°). Within the suffragan dioceses he has no power
// of governance (c. 436 §3).

export interface Suffragan {
  id: string;
  name: string;
  families: number;
  bishop: { name: string; born: number; style: BishopStyle } | null;
  /** When vacant: who governs it until a new bishop comes. */
  administrator?: string;
  /** Good order: faith and discipline, 0-100. */
  order: number;
  /** When the Pope will name the new bishop of a vacant see. */
  newBishopWeek?: number;
  visited?: number;
}

export interface Province {
  sees: Suffragan[];
  /** Appeals waiting at your tribunal. */
  backlog: number;
  /** A lay auditor hired for appeals. */
  auditor?: boolean;
}

const YEAR = 2026;

export function defaultProvince(see: string | undefined): Province {
  const defs = PROVINCES[see ?? 'port-saint-clare'] ?? PROVINCES['port-saint-clare'];
  return {
    sees: defs.map((d) => ({ id: d.id, name: d.name, families: d.families, bishop: { name: d.bishop.name, born: YEAR - d.bishop.age, style: d.bishop.style }, order: STYLE_INFO[d.bishop.style].order })),
    backlog: 4,
  };
}

export const provinceOf = (s: GameState): Province => s.province ?? defaultProvince(s.see?.preset);
const withProvince = (s: GameState, p: Province): GameState => ({ ...s, province: p });
const setSee = (s: GameState, id: string, f: (x: Suffragan) => Suffragan): GameState => {
  const p = provinceOf(s);
  return withProvince(s, { ...p, sees: p.sees.map((x) => (x.id === id ? f(x) : x)) });
};
export const seeOf = (s: GameState, id: unknown) => provinceOf(s).sees.find((x) => x.id === id);

export const AUDITOR_COST = 1_100;

/** What the province costs you each week: an auditor for appeals, if you hired one. */
export function provinceWeek(s: GameState): { expenses: number } {
  return { expenses: provinceOf(s).auditor ? AUDITOR_COST : 0 };
}

/** The appeals your tribunal decides each week: more with a Judicial Vicar and an auditor. */
export function tribunalCapacity(s: GameState): number {
  const jv = holderOf(s, 'judicialVicar');
  return (jv ? 1.2 + (jv.kind === 'cleric' ? jv.cleric.skills.administration : 6) * 0.05 : 0.3) + (provinceOf(s).auditor ? 0.8 : 0);
}

/** The province's week: good order drifts with each bishop, bishops age and retire, appeals arrive, and now and then
 *  something comes to you. */
export function advanceProvince(state: GameState): GameState {
  let seed = state.rngSeed;
  const rnd = () => {
    const [v, n] = randomRange(seed, 0, 1);
    seed = n;
    return v;
  };
  const year = toYMD(state.weekStart).year;
  const p = provinceOf(state);
  let s: GameState = state;
  const pending = (k: string) => (s.events ?? []).some((e) => e.kind === k);
  const sees: Suffragan[] = [];
  const vacated: Suffragan[] = [];
  for (const x of p.sees) {
    let see = { ...x };
    const goal = see.bishop ? STYLE_INFO[see.bishop.style].order : 50;
    see.order = Math.round(clamp(see.order + (goal - see.order) * 0.01 + (rnd() - 0.5) * 0.4, 0, 100) * 10) / 10;
    if (see.bishop) {
      const age = year - see.bishop.born;
      // At 75 his resignation is accepted in time (c. 401 §1); a bishop may also die in office.
      if ((age >= 75 && rnd() < 1 / 30) || rnd() < (age >= 70 ? 1 / 2500 : 1 / 6000) + (see.bishop.style === 'ailing' ? 1 / 400 : 0)) {
        vacated.push(see);
        // A cardinal with standing in Rome hastens the choice (11b).
        const haste = (state.archbishop?.cardinal ? 1.15 - (state.rome?.influence ?? 30) / 200 : 1) * (state.rome?.pope?.leaning === 'diplomat' ? 0.8 : 1);
        see = { ...see, bishop: null, newBishopWeek: state.weekStart + 7 * Math.round((26 + rnd() * 34) * haste) };
      }
    } else if (see.newBishopWeek && state.weekStart >= see.newBishopWeek) {
      const used = new Set(p.sees.map((y) => y.bishop?.name));
      const name = NEW_BISHOPS.find((n) => !used.has(n)) ?? `Bishop ${see.name.replace('Diocese of ', '')} II`;
      const styles: BishopStyle[] = ['zealous', 'steady', 'steady', 'lax'];
      see = { ...see, bishop: { name, born: year - Math.round(50 + rnd() * 12), style: styles[Math.floor(rnd() * styles.length)] }, administrator: undefined, newBishopWeek: undefined };
      s = addLog(s, `The Holy Father names ${name} Bishop of ${see.name.replace('Diocese of ', '')}. As metropolitan you will be at his ordination.`);
    }
    sees.push(see);
  }
  // Appeals from the suffragans' tribunals (c. 1438), by the size of the province.
  const arriving = 0.6 + sees.reduce((n, x) => n + x.families, 0) / 600_000;
  const backlog = Math.max(0, Math.round((p.backlog + arriving * (0.7 + rnd() * 0.6) - tribunalCapacity(state)) * 10) / 10);
  s = withProvince(s, { ...p, sees, backlog });
  for (const v of vacated) {
    const why = year - (v.bishop?.born ?? year) >= 75 ? 'accepts the resignation of' : 'mourns';
    s = addLog(s, `The Holy See ${why === 'mourns' ? `announces the death of ${v.bishop?.name}` : `accepts the resignation of ${v.bishop?.name}`}; the ${v.name} is vacant.`);
    // The consultors elect an administrator within eight days (c. 421 §1), and usually do.
    if (rnd() < 0.8) s = setSee(s, v.id, (x) => ({ ...x, administrator: 'its former Vicar General, elected by the consultors' }));
    else s = openEvent(s, { kind: 'province-administrator', week: s.weekStart, due: s.weekStart + 7, data: { see: v.id } });
  }
  const lax = provinceOf(s).sees.filter((x) => x.order < 50);
  if (lax.length && !pending('province-abuse') && rnd() < lax.length / 80) {
    const x = lax[Math.floor(rnd() * lax.length)];
    s = openEvent(s, { kind: 'province-abuse', week: s.weekStart, due: s.weekStart + 21, data: { see: x.id, what: Math.floor(rnd() * 3) } });
  }
  const neglected = provinceOf(s).sees.find((x) => x.order < 35 && x.bishop && !(x.visited && s.weekStart - x.visited < 52 * 7 * 3));
  if (neglected && !pending('province-visitation') && rnd() < 1 / 60) s = openEvent(s, { kind: 'province-visitation', week: s.weekStart, due: s.weekStart + 28, data: { see: neglected.id } });
  if (provinceOf(s).backlog > 18 && !pending('tribunal-backlog') && rnd() < 0.1) s = openEvent(s, { kind: 'tribunal-backlog', week: s.weekStart, due: s.weekStart + 21, data: {} });
  // A long backlog: the faithful wait years for an answer.
  if (provinceOf(s).backlog > 30) s = bump(s, { engagement: -0.02 });
  return { ...s, rngSeed: seed };
}

const short = (s: GameState, id: unknown) => seeOf(s, id)?.name.replace('Diocese of ', '') ?? 'a suffragan see';

registerOpener('province-administrator', (s) => {
  const x = provinceOf(s).sees[0];
  return openEvent(setSee(s, x.id, (y) => ({ ...y, bishop: null, newBishopWeek: s.weekStart + 7 * 30 })), { kind: 'province-administrator', week: s.weekStart, due: s.weekStart + 7, data: { see: x.id } });
});
registerOpener('province-abuse', (s, rnd) => openEvent(s, { kind: 'province-abuse', week: s.weekStart, due: s.weekStart + 21, data: { see: provinceOf(s).sees[0].id, what: Math.floor(rnd() * 3) } }));
registerOpener('province-visitation', (s) => openEvent(s, { kind: 'province-visitation', week: s.weekStart, due: s.weekStart + 28, data: { see: provinceOf(s).sees[0].id } }));
registerOpener('tribunal-backlog', (s) => openEvent(withProvince(s, { ...provinceOf(s), backlog: 25 }), { kind: 'tribunal-backlog', week: s.weekStart, due: s.weekStart + 21, data: {} }));

registerEvent({
  kind: 'province-administrator',
  category: 'admin',
  title: (ev, s) => `The see of ${short(s, ev.data?.see)} needs an administrator`,
  text: (ev, s) => `The consultors of ${short(s, ev.data?.see)} did not elect a diocesan administrator within eight days. The duty falls to you, as metropolitan (c. 421 §2). He must be a priest, at least 35, learned and prudent (c. 425).`,
  options: () => [
    { id: 'vg', label: 'Its former Vicar General', detail: 'Knows the diocese; keeps things as they are.' },
    { id: 'pastor', label: 'A respected pastor of that diocese', detail: 'Steadier hands, if the curia there was the trouble.' },
    { id: 'canonist', label: 'Its chancellor, a canonist', detail: 'Careful and lawful; little else.' },
  ],
  fallback: () => 'vg',
  apply: (s, ev, choice) => {
    const label = { vg: 'its former Vicar General', pastor: 'a respected pastor of the diocese', canonist: 'its chancellor' }[choice] ?? 'its former Vicar General';
    const lift = choice === 'pastor' ? 4 : choice === 'canonist' ? 2 : 0;
    return addLog(setSee(s, String(ev.data?.see), (x) => ({ ...x, administrator: `${label}, named by you`, order: clamp(x.order + lift, 0, 100) })), `You name ${label} diocesan administrator of ${short(s, ev.data?.see)} until the Holy Father names a bishop (c. 421 §2).`);
  },
});

const ABUSES = [
  'priests there improvise the Eucharistic Prayer, and the bishop shrugs',
  'its finances are in disorder; a priest writes that diocesan funds pay for a bishop’s personal debts',
  'a priest there teaches openly against the faith, and its bishop does nothing',
];

registerEvent({
  kind: 'province-abuse',
  category: 'admin',
  title: (ev, s) => `Reports from ${short(s, ev.data?.see)}`,
  text: (ev, s) => `Letters reach you from the ${seeOf(s, ev.data?.see)?.name ?? 'suffragan see'}: ${ABUSES[Number(ev.data?.what) || 0]}. As metropolitan you have no authority to govern there (c. 436 §3), but you must watch over faith and discipline in the province and inform the Holy Father of abuses (c. 436 §1).`,
  options: () => [
    { id: 'fraternal', label: 'Speak with its bishop, as a brother', detail: 'Often enough; some bishops do not listen.' },
    { id: 'rome', label: 'Inform the Holy See', detail: 'As c. 436 asks of you; the bishop will resent it.' },
    { id: 'nothing', label: 'Let it pass', detail: 'It is not your diocese; the faithful there are not served.' },
  ],
  fallback: () => 'fraternal',
  apply: (s, ev, choice, rnd) => {
    const id = String(ev.data?.see);
    const x = seeOf(s, id);
    if (!x) return s;
    if (choice === 'nothing') return addLog(bump(setSee(s, id, (y) => ({ ...y, order: clamp(y.order - 4, 0, 100) })), { faith: -0.2 }), `You let the reports from ${short(s, id)} pass.`);
    if (choice === 'rome') return addLog(setSee(s, id, (y) => ({ ...y, order: clamp(y.order + 12, 0, 100) })), `You inform the Holy See of the reports from ${short(s, id)} (c. 436 §1). A letter from Rome follows; things improve, and its bishop is cool toward you.`);
    const listens = x.bishop?.style !== 'lax' || rnd() < 0.45;
    return listens
      ? addLog(setSee(s, id, (y) => ({ ...y, order: clamp(y.order + 8, 0, 100) })), `You speak with ${x.bishop?.name ?? 'the administrator'} as a brother; he takes it to heart.`, 'good')
      : addLog(s, `You speak with ${x.bishop?.name ?? 'the administrator'}; he thanks you politely and changes nothing.`);
  },
});

registerEvent({
  kind: 'province-visitation',
  category: 'admin',
  title: (ev, s) => `A visitation of ${short(s, ev.data?.see)}?`,
  text: (ev, s) => `The ${seeOf(s, ev.data?.see)?.name ?? 'suffragan see'} has gone years without its bishop visiting its parishes, and things are slipping. With the Holy See's approval you may make the canonical visitation yourself (c. 436 §1 2°).`,
  options: () => [
    { id: 'visit', label: 'Ask the Holy See’s leave and visit', detail: 'Weeks on the road; good order returns.' },
    { id: 'wait', label: 'Not now', detail: 'Perhaps its bishop will rouse himself.' },
  ],
  fallback: () => 'wait',
  apply: (s, ev, choice) => {
    const id = String(ev.data?.see);
    if (choice !== 'visit') return addLog(setSee(s, id, (y) => ({ ...y, visited: s.weekStart })), `You leave the visitation of ${short(s, id)} to its bishop.`);
    return addLog(schedule(setSee(s, id, (y) => ({ ...y, visited: s.weekStart })), { week: s.weekStart + 8 * 7, kind: 'province-visited', data: { see: id } }), `You ask the Holy See's leave to visit ${short(s, id)}. It is granted.`);
  },
});
registerScheduled('province-visited', (s, e) =>
  addLog(setSee(s, String(e.data?.see), (y) => ({ ...y, order: clamp(y.order + 18, 0, 100) })), `You complete the canonical visitation of ${short(s, e.data?.see)}: every parish seen, its clergy heard, a report to Rome.`, 'good'));

registerEvent({
  kind: 'tribunal-backlog',
  category: 'admin',
  title: () => 'Appeals are piling up',
  text: (_ev, s) => `${Math.round(provinceOf(s).backlog)} appeals from the suffragan tribunals wait at your tribunal (c. 1438). Couples wait years for an answer about their marriages.`,
  options: () => [
    { id: 'auditor', label: `Hire a lay auditor (${'$'}${AUDITOR_COST.toLocaleString('en-US')} a week)`, detail: 'The tribunal decides more each week.' },
    { id: 'neighbors', label: 'Ask a neighboring tribunal to take some', detail: 'Fifteen cases go elsewhere; some resent the delay.' },
    { id: 'wait', label: 'Let them wait', detail: 'The faithful wait.' },
  ],
  fallback: () => 'wait',
  apply: (s, _ev, choice) => {
    const p = provinceOf(s);
    if (choice === 'auditor') return addLog(withProvince(s, { ...p, auditor: true }), 'You hire a lay auditor for the appeal tribunal.');
    if (choice === 'neighbors') return addLog(bump(withProvince(s, { ...p, backlog: Math.max(0, p.backlog - 15) }), { engagement: -0.3 }), 'A neighboring tribunal takes fifteen appeals.');
    return addLog(bump(s, { engagement: -0.5 }), 'The appeals wait.');
  },
});
