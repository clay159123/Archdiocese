import type { Cleric, GameEvent, GameState, Parish } from '../types';
import { addLog, clamp, formatMoney } from './log';
import { isPriest, titleOf } from './clergy';
import { councilsOf, leaningOf, riskOf, seekConsent } from './councils';
import { mergeParish } from './adminCrises';
import { bump, openEvent, registerEvent, registerOpener } from './events';
import { randomRange } from './rng';
import { toYMD } from './calendar/dates';

// Parishes across the archdiocese (9b): the assessment the parishes pay (c. 1263), founding new parishes where the
// people are, and merging those that can no longer stand alone (c. 515 §2: after hearing the Presbyteral Council).
// Founding and merging are yours; a new neighborhood's needs can be handed to the Vicar General (delegation).

// ---- The assessment ----

export const ASSESSMENT_MIN = 4;
export const ASSESSMENT_MAX = 12;
export const ASSESSMENT_DEFAULT = 8;

export const assessmentOf = (s: GameState) => s.assessment ?? ASSESSMENT_DEFAULT;

/** What the rate does each week, against the usual 8%: the treasury's share, the parishes' upkeep, and goodwill. */
export function assessmentFx(s: GameState) {
  const d = assessmentOf(s) - ASSESSMENT_DEFAULT;
  return { income: 1 + d * 0.015, engagement: -d * 0.035, decay: 1 + d * 0.1 };
}

/** What each council would advise: the rate most of its members favor. */
export function assessmentCounsel(s: GameState): { finance: number | null; presbyteral: number | null } {
  const c = councilsOf(s);
  const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);
  // The Finance Council wants the archdiocese solvent: more when the treasury is low, more from the cautious.
  const low = s.resources.treasury < 300_000 ? 1.5 : 0;
  const finance = avg(c.finance.map((id) => clamp(ASSESSMENT_DEFAULT + low + leaningOf(s, id).caution * 1.5, ASSESSMENT_MIN, ASSESSMENT_MAX)));
  // The priests speak for their parishes: less, unless they defer to you.
  const presbyteral = avg(c.presbyteral.map((m) => clamp(6.5 + (1 - leaningOf(s, m.id, m.seat).independence) * 1.5, ASSESSMENT_MIN, ASSESSMENT_MAX)));
  return { finance, presbyteral };
}

/** Sets the rate after hearing both councils (c. 1263: their counsel, not their consent). */
export function setAssessment(s: GameState, rate: number): GameState {
  const r = Math.round(clamp(rate, ASSESSMENT_MIN, ASSESSMENT_MAX));
  if (r === assessmentOf(s)) return s;
  const { finance, presbyteral } = assessmentCounsel(s);
  const heard = [finance !== null ? `the Finance Council, which favors about ${finance}%` : null, presbyteral !== null ? `the Presbyteral Council, which asks for about ${presbyteral}%` : null].filter(Boolean).join(', and ');
  const priests = r > assessmentOf(s) ? 'Pastors grumble at the higher assessment.' : 'Pastors welcome the relief.';
  return addLog({ ...s, assessment: r }, `${heard ? `Having heard ${heard} (c. 1263), you` : 'You'} set the parish assessment at ${r}% from ${assessmentOf(s)}%. ${priests}`);
}

// ---- Founding a parish ----

export const PARISH_TITLES = [
  'St. Rose of Lima', 'Holy Family', 'St. John Paul II', 'St. Kateri Tekakwitha', 'Our Lady of the Rosary', 'St. Michael the Archangel',
  'Holy Spirit', 'St. Elizabeth Ann Seton', 'Christ the King', 'St. Francis de Sales', 'St. Anne', 'Sacred Heart', 'St. Martin de Porres',
  'Our Lady of Perpetual Help', 'St. Benedict', 'St. Patrick',
];

export const HALL_RENT = 1_200;
export const CHURCH_COST = 3_000_000;

/** Priests who could be named pastor of a new parish: not already a pastor or rector. */
export function freePriests(s: GameState): Cleric[] {
  return s.clergy.filter((c) => c.status === 'active' && isPriest(c) && !['pastor', 'rector', 'seminary'].includes(c.assignment.role) && !c.leave);
}

export function suggestedName(s: GameState): string {
  const used = new Set(s.parishes.map((p) => p.name));
  return PARISH_TITLES.find((t) => !used.has(`${t} Parish`)) ?? `St. Joseph ${s.parishes.length}`;
}

export interface FoundSpec {
  name: string;
  /** The parish it is carved from; or, for a new neighborhood, the one nearest it. */
  from: string;
  /** Share of the mother parish's families that go to the new one (0.2 to 0.45), unless `families` is given. */
  share?: number;
  /** New families from a neighborhood, not carved from anyone. */
  families?: number;
  pastor: string;
  language?: string;
}

/** The Presbyteral Council's counsel on a new parish: it favors one where the mother parish is large or the people new. */
export function foundingCounsel(s: GameState, spec: Pick<FoundSpec, 'from' | 'share' | 'families'>): { favor: boolean; text: string } {
  const mother = s.parishes.find((p) => p.id === spec.from);
  if (!mother) return { favor: false, text: '' };
  const size = spec.families ?? Math.round(mother.families * (spec.share ?? 0.3));
  const favor = (spec.families ?? 0) >= 400 || (mother.families >= 1_800 && size >= 500);
  const n = councilsOf(s).presbyteral.length;
  return {
    favor,
    text: n === 0 ? 'There is no Presbyteral Council to hear.' : favor
      ? `The Presbyteral Council favors it: ${mother.name} is large enough to give ${size.toLocaleString('en-US')} families a parish of their own.`
      : `The Presbyteral Council advises against it: ${size.toLocaleString('en-US')} families are too few to sustain a parish, and ${mother.name} would be weakened.`,
  };
}

export function foundProblems(s: GameState, spec: FoundSpec): string[] {
  const out: string[] = [];
  if (!spec.name.trim()) out.push('Name the new parish.');
  if (s.parishes.some((p) => p.name.toLowerCase() === spec.name.trim().toLowerCase())) out.push('A parish already has that name.');
  const mother = s.parishes.find((p) => p.id === spec.from);
  if (!mother || mother.church) out.push('Choose the parish it comes from.');
  if (spec.families === undefined && (spec.share ?? 0) < 0.2) out.push('At least a fifth of the families must make up the new parish.');
  if (!freePriests(s).some((c) => c.id === spec.pastor)) out.push('Name a priest as its pastor (c. 519): one who is not already a pastor.');
  return out;
}

/** Erects a new parish (c. 515 §2), worshipping at first in a rented hall until it can build. */
export function foundParish(s: GameState, spec: FoundSpec): GameState {
  if (foundProblems(s, spec).length) return s;
  const mother = s.parishes.find((p) => p.id === spec.from)!;
  const carved = spec.families === undefined ? Math.round(mother.families * clamp(spec.share ?? 0.3, 0.2, 0.45)) : 0;
  const families = spec.families ?? carved;
  const name = /Parish$/.test(spec.name.trim()) ? spec.name.trim() : `${spec.name.trim()} Parish`;
  const id = `new-${s.parishes.length}-${s.weekStart}`;
  const year = toYMD(s.weekStart).year;
  const parish: Parish = {
    id, name, families, attendance: mother.attendance, condition: 45, hall: true,
    ...(spec.language ? { language: spec.language } : mother.language ? { language: mother.language } : {}),
  };
  const counsel = foundingCounsel(s, spec);
  const parishes = [...s.parishes.map((p) => (p.id === mother.id ? { ...p, families: p.families - carved } : p)), parish];
  const clergy = s.clergy.map((c) => (c.id === spec.pastor
    ? { ...c, assignment: { parishId: id, role: 'pastor' as const, since: year }, history: [...c.history, { year, text: `Founding pastor of ${name}` }] }
    : c));
  const pastor = s.clergy.find((c) => c.id === spec.pastor)!;
  const next = bump({ ...s, parishes, clergy }, { engagement: counsel.favor ? 1 : 0.3 });
  return addLog(
    next,
    `${counsel.text} By your decree ${name} is erected${carved ? ` from ${mother.name}, with ${carved.toLocaleString('en-US')} of its families` : `, for ${families.toLocaleString('en-US')} new families near ${mother.name}`}. ${titleOf(pastor)} is its founding pastor. It worships in a rented hall (${formatMoney(HALL_RENT)} a week) until it can build.`,
    'good',
  );
}

/** Builds a church for a parish still in a hall: extraordinary administration, so the councils must consent (c. 1277). */
export function buildChurch(s: GameState, parishId: string): GameState {
  const p = s.parishes.find((x) => x.id === parishId);
  if (!p?.hall) return s;
  if (s.resources.treasury < CHURCH_COST) return addLog(s, `A church for ${p.name} would cost ${formatMoney(CHURCH_COST)}; the treasury cannot pay it yet.`, 'bad');
  const vote = seekConsent(s, `church-${p.id}`, riskOf(CHURCH_COST, s.resources.treasury));
  if (!vote.passed) return addLog(s, `The Finance Council and the College of Consultors will not consent to building a church for ${p.name} now (${vote.summary}).`, 'bad');
  const parishes = s.parishes.map((x) => (x.id === p.id ? { ...x, hall: undefined, condition: 92 } : x));
  return addLog(bump({ ...s, parishes }, { treasury: -CHURCH_COST, engagement: 1 }), `With the councils' consent (${vote.summary}), ${p.name} builds its church: ${formatMoney(CHURCH_COST)}. Its people leave the hall for a house of God of their own.`, 'good');
}

// ---- Merging ----

export function mergeCounsel(s: GameState, fromId: string): { favor: boolean; text: string } {
  const p = s.parishes.find((x) => x.id === fromId);
  if (!p) return { favor: false, text: '' };
  const favor = p.families < 1_000 || p.attendance < 18 || p.condition < 30;
  return {
    favor,
    text: councilsOf(s).presbyteral.length === 0 ? 'There is no Presbyteral Council to hear.' : favor
      ? `The Presbyteral Council agrees: ${p.name} can no longer stand on its own.`
      : `The Presbyteral Council advises against it: ${p.name} is still a living parish, and its people will feel the loss.`,
  };
}

/** Merges one parish into another by your decree, after hearing the Presbyteral Council (c. 515 §2). Always yours. */
export function decreeMerger(s: GameState, fromId: string, intoId: string): GameState {
  const from = s.parishes.find((p) => p.id === fromId);
  if (!from || fromId === intoId || fromId === 'cathedral' || !s.parishes.some((p) => p.id === intoId)) return s;
  const counsel = mergeCounsel(s, fromId);
  const merged = mergeParish(addLog(s, counsel.text), fromId, intoId);
  // Against the council's counsel, more of its people take it hard.
  return counsel.favor ? merged : bump(merged, { engagement: -1.5 });
}

// ---- A new neighborhood ----

/** The largest parish that is not the cathedral, nearest a new subdivision. */
const nearest = (s: GameState) => [...s.parishes].filter((p) => p.id !== 'cathedral' && !p.church).sort((a, b) => b.families - a.families)[0];

function openNeighborhood(s: GameState, rnd: () => number): GameState {
  const near = nearest(s);
  if (!near) return s;
  const families = Math.round((450 + rnd() * 500) / 10) * 10;
  return openEvent(s, { kind: 'neighborhood', week: s.weekStart, due: s.weekStart + 28, data: { near: near.id, families } });
}

registerOpener('neighborhood', openNeighborhood);

registerEvent({
  kind: 'neighborhood',
  category: 'admin',
  title: () => 'A new neighborhood',
  text: (ev, s) => {
    const near = s.parishes.find((p) => p.id === ev.data?.near);
    return `A new subdivision is going up beyond ${near?.name ?? 'the city'}: about ${Number(ev.data?.families).toLocaleString('en-US')} families, many of them Catholic, moving in over the next year. They will need a parish.`;
  },
  options: (ev, s) => {
    const priest = freePriests(s)[0];
    return [
      { id: 'found', label: 'Found a new parish', detail: priest ? `${suggestedName(s)}, with ${titleOf(priest)} as its pastor; in a rented hall at first.` : 'No priest is free to be its pastor.', disabled: priest ? undefined : 'No priest is free to be its pastor.' },
      { id: 'chapel', label: 'Build a mission chapel', detail: `${formatMoney(150_000)}: Mass on Sundays, served from ${s.parishes.find((p) => p.id === ev.data?.near)?.name ?? 'the nearest parish'}.` },
      { id: 'attach', label: 'Add them to the nearest parish', detail: 'Free, but a large parish grows larger.' },
    ];
  },
  fallback: () => 'attach',
  apply: (s, ev, choice) => {
    const near = s.parishes.find((p) => p.id === ev.data?.near);
    const families = Number(ev.data?.families);
    if (!near) return s;
    if (choice === 'found') {
      const priest = freePriests(s)[0];
      if (priest) return foundParish(s, { name: suggestedName(s), from: near.id, families, pastor: priest.id });
    }
    const parishes = s.parishes.map((p) => (p.id === near.id ? { ...p, families: p.families + families } : p));
    if (choice === 'chapel') {
      return addLog(bump({ ...s, parishes }, { treasury: -150_000, engagement: 0.5 }), `A mission chapel opens in the new neighborhood, served from ${near.name}: ${families.toLocaleString('en-US')} families join it.`);
    }
    return addLog(bump({ ...s, parishes }, { engagement: -0.5 }), `The ${families.toLocaleString('en-US')} families of the new neighborhood join ${near.name}, already a large parish.`);
  },
});

/** Once in a while (about every two years), a new neighborhood. */
export function advanceParishes(state: GameState): GameState {
  if ((state.events ?? []).some((e: GameEvent) => e.kind === 'neighborhood')) return state;
  const [v, seed] = randomRange(state.rngSeed, 0, 1);
  const s = { ...state, rngSeed: seed };
  if (v > 1 / 104) return s;
  let x = seed;
  return openNeighborhood(s, () => {
    const [r, n] = randomRange(x, 0, 1);
    x = n;
    return r;
  });
}
