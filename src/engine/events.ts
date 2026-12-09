import type { GameEvent, GameState, ScheduledEffect } from '../types';
import { addLog, clamp } from './log';
import { randomRange } from './rng';
import { isPriest } from './clergy';
import { toYMD } from './calendar/dates';

// The event engine (Stage 6): cards that need your decision, some over several steps, some on the calendar and some
// by chance; and effects scheduled for a later week. Each kind of event is defined once and registered here.

export interface EventOption { id: string; label: string; detail: string; disabled?: string }

export interface EventDef {
  kind: string;
  /** Routine business never holds up the week; the rest must be decided. */
  category: 'calendar' | 'admin' | 'doctrine' | 'abuse' | 'routine' | 'formation';
  title: (ev: GameEvent, s: GameState) => string;
  text: (ev: GameEvent, s: GameState) => string;
  options: (ev: GameEvent, s: GameState) => EventOption[];
  /** The usual course, taken if you have not decided by the due week. */
  fallback: (ev: GameEvent, s: GameState) => string;
  apply: (s: GameState, ev: GameEvent, choice: string, rnd: () => number) => GameState;
  /** Calendar events: the day each year, how many weeks ahead the card comes, and whether it happens this year. */
  calendar?: { day: (year: number, s: GameState) => number | null; lead: number; dueBefore?: number };
}

const REGISTRY = new Map<string, EventDef>();
const SCHEDULED = new Map<string, (s: GameState, e: ScheduledEffect, rnd: () => number) => GameState>();
/** How a crisis opens itself (choosing its parish, its priest...), for test mode. */
const OPENERS = new Map<string, (s: GameState, rnd: () => number) => GameState>();
export function registerOpener(kind: string, open: (s: GameState, rnd: () => number) => GameState): void {
  OPENERS.set(kind, open);
}

export function registerEvent(def: EventDef): void {
  REGISTRY.set(def.kind, def);
}
export function registerScheduled(kind: string, run: (s: GameState, e: ScheduledEffect, rnd: () => number) => GameState): void {
  SCHEDULED.set(kind, run);
}
export const eventDef = (kind: string) => REGISTRY.get(kind);
export const allEvents = () => [...REGISTRY.values()];

// ---- Helpers for definitions ----

export const bump = (s: GameState, r: { faith?: number; engagement?: number; treasury?: number }): GameState => ({
  ...s,
  resources: {
    faith: Math.round(clamp(s.resources.faith + (r.faith ?? 0), 0, 100) * 10) / 10,
    engagement: Math.round(clamp(s.resources.engagement + (r.engagement ?? 0), 0, 100) * 10) / 10,
    treasury: s.resources.treasury + (r.treasury ?? 0),
  },
});

/** Lifts (or lowers) the spirits of active priests, or of some of them. */
export const cheer = (s: GameState, d: number, who?: (id: string) => boolean): GameState => ({
  ...s,
  clergy: s.clergy.map((c) => (isPriest(c) && c.status === 'active' && (!who || who(c.id)) ? { ...c, morale: Math.round(clamp(c.morale + d, 0, 100) * 10) / 10 } : c)),
});

export function openEvent(s: GameState, ev: Omit<GameEvent, 'id'> & { id?: string }): GameState {
  const id = ev.id ?? `${ev.kind}-${s.weekStart}`;
  if (s.events?.some((e) => e.id === id)) return s;
  return { ...s, events: [...(s.events ?? []), { ...ev, id }] };
}

export function schedule(s: GameState, e: ScheduledEffect): GameState {
  return { ...s, scheduled: [...(s.scheduled ?? []), e] };
}

/** The next step of a multi-step event: the same card, one step on. */
export function nextStep(s: GameState, ev: GameEvent, weeks = 0, data?: Record<string, string | number>): GameState {
  return { ...s, events: [...(s.events ?? []), { ...ev, step: (ev.step ?? 0) + 1, week: s.weekStart, due: Math.max(ev.due, s.weekStart + (weeks + 1) * 7), data: { ...ev.data, ...data } }] };
}

function rng(s: GameState): [() => number, () => number] {
  let seed = s.rngSeed;
  const rnd = () => {
    const [v, n] = randomRange(seed, 0, 1);
    seed = n;
    return v;
  };
  return [rnd, () => seed];
}

// ---- Deciding ----

export function decideEvent(s: GameState, id: string, choice: string, auto = false): GameState {
  const ev = s.events?.find((e) => e.id === id);
  const def = ev && eventDef(ev.kind);
  if (!ev || !def) return s;
  const opt = def.options(ev, s).find((o) => o.id === choice && !o.disabled);
  if (!opt) return s;
  const [rnd, seed] = rng(s);
  let next: GameState = { ...s, events: (s.events ?? []).filter((e) => e.id !== id) };
  if (auto && def.category !== 'routine') next = addLog(next, `${def.title(ev, s)}: you did not decide in time, so the usual course is taken (${opt.label.toLowerCase()}).`);
  next = def.apply(next, ev, choice, rnd);
  return { ...next, rngSeed: seed() };
}

/** Test mode: open an event now. */
export function testEvent(s: GameState, kind: string): GameState {
  const def = eventDef(kind);
  if (!def) return s;
  const opener = OPENERS.get(kind);
  if (opener) {
    const [rnd, seed] = rng(s);
    return { ...opener(s, rnd), rngSeed: seed() };
  }
  return addLog(openEvent(s, { kind, week: s.weekStart, due: s.weekStart + 21, id: `${kind}-test-${s.weekStart}-${s.nextLogId}` }), `Test: ${def.title({ id: '', kind, week: s.weekStart, due: s.weekStart }, s)}.`);
}

// ---- Each week ----

export function advanceEvents(state: GameState): GameState {
  let s = state;
  const [rnd, seed] = rng(s);
  const end = s.weekStart + 6;

  // Calendar events: each comes a few weeks ahead of its day, once a year.
  for (const def of allEvents()) {
    if (!def.calendar) continue;
    const thisYear = toYMD(s.weekStart).year;
    for (const year of [thisYear, thisYear + 1]) {
      const day = def.calendar.day(year, s);
      if (day === null) continue;
      const opens = day - def.calendar.lead * 7;
      if (s.weekStart > day || end < opens) continue;
      if ((s.calendarDone?.[def.kind] ?? 0) >= year) continue;
      if (s.events?.some((e) => e.kind === def.kind)) continue;
      s = { ...s, calendarDone: { ...s.calendarDone, [def.kind]: year } };
      const due = Math.max(s.weekStart + 7, day - (def.calendar.dueBefore ?? 0) * 7);
      s = openEvent(s, { kind: def.kind, week: s.weekStart, due, data: { year, day } });
      s = addLog(s, `On your agenda: ${def.title({ id: '', kind: def.kind, week: s.weekStart, due, data: { year, day } }, s)}.`);
    }
  }

  // Effects scheduled for this week.
  const now = (s.scheduled ?? []).filter((e) => e.week <= end);
  if (now.length) {
    s = { ...s, scheduled: (s.scheduled ?? []).filter((e) => e.week > end) };
    for (const e of now) s = SCHEDULED.get(e.kind)?.(s, e, rnd) ?? s;
  }

  s = { ...s, rngSeed: seed() };
  // Not decided in time: the usual course.
  for (const ev of (s.events ?? []).filter((e) => s.weekStart >= e.due)) {
    const def = eventDef(ev.kind);
    if (def) s = decideEvent(s, ev.id, def.fallback(ev, s), true);
  }
  return s;
}
