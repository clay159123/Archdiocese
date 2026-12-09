import type { GameState } from '../types';
import { CARDINAL_SEES, SEE_TRADITION, TITULAR_CHURCHES, titularOf, type CardinalSee } from '../data/cardinal';
import { addLog, clamp, formatMoney } from './log';
import { bump, openEvent, registerEvent, registerOpener, registerScheduled, schedule } from './events';
import { randomRange } from './rng';
import { effectiveSkills } from './archbishop';
import type { PendingRite } from './rites';

// Stage 11a: the red hat. Rome holds a consistory every year or two; at each, the Holy Father may create you a cardinal
// (c. 351). It cannot be sought: it comes from the see's tradition, your record, and the Pope's own choice.

export interface Rome {
  /** The day the next consistory is expected to be announced. */
  nextConsistory: number;
  /** Rites of a cardinal waiting their turn behind another rite (the consistory, taking possession). */
  rites?: PendingRite[];
  /** 11b: your dicasteries and when each next meets; your standing in Rome (0-100); a trip under way; the next
   *  extraordinary consistory and mission. */
  dicasteries?: string[];
  plenaries?: Record<string, number>;
  influence?: number;
  away?: { until: number; why: string };
  task?: import('./romeDuties').RomeTask;
  nextExtraordinary?: number;
  nextLegation?: number;
  /** 11c: the reigning Pope (unnamed at the start), and a vacancy of the See with its conclave. */
  pope?: import('./conclave').Pope;
  /** The next assembly of the Synod of Bishops, and the next papal visit to the country; a grand visit. */
  nextSynod?: number;
  nextVisit?: number;
  visitGrand?: number;
  vacancy?: import('./conclave').Vacancy;
}

const DAY = 86_400_000;
const yearOf = (day: number) => new Date(day * DAY).getUTCFullYear();

export const isCardinal = (s: GameState) => !!s.archbishop?.cardinal;
export const seeTradition = (s: GameState): CardinalSee => s.see?.cardinalSee ?? SEE_TRADITION[s.see?.preset ?? ''] ?? 'sometimes';
export const romeOf = (s: GameState): Rome => s.rome ?? { nextConsistory: s.weekStart + 40 * 7 };

/** The chance of a red hat at the next consistory. */
export function redHatChance(s: GameState): number {
  const a = s.archbishop;
  if (!a || a.cardinal) return 0;
  const years = (s.weekStart - Date.UTC(a.installed, 0, 1) / DAY) / 365.25;
  if (years < 1.5) return 0;
  const k = effectiveSkills(a);
  const record = clamp(0.3 + (s.resources.faith - 40) / 60 + (s.resources.engagement - 40) / 80 + (s.resources.treasury > 0 ? 0.1 : -0.3) + k.diplomacy * 0.05, 0.15, 1.6);
  const seasoned = Math.min(1, years / 5);
  return clamp(CARDINAL_SEES[seeTradition(s)].base * record * seasoned, 0, 0.8);
}

/** A word for the chance, since it is never told outright. */
export function redHatOutlook(s: GameState): string {
  if (isCardinal(s)) return '';
  const p = redHatChance(s);
  return p === 0 ? 'not yet: you are new to the see' : p < 0.05 ? 'unlikely' : p < 0.15 ? 'possible' : p < 0.3 ? 'spoken of' : 'widely expected';
}

/** Each week: a consistory, when it comes; and a cardinal's rites, in their turn. */
export function advanceCardinal(state: GameState): GameState {
  if (!state.archbishop || state.staffingSetup) return state;
  let s = state;
  let rome = romeOf(s);
  if (s.weekStart >= rome.nextConsistory) {
    const [v, seed] = randomRange(s.rngSeed, 0, 1);
    const [gap, seed2] = randomRange(seed, 52, 104);
    s = { ...s, rngSeed: seed2 };
    rome = { ...rome, nextConsistory: s.weekStart + Math.round(gap) * 7 };
    if (v < redHatChance(s)) s = named(s);
    else s = addLog(s, `The Holy Father announces a consistory to create new cardinals. ${isCardinal(s) ? 'You will be in Rome for it, as a member of the College.' : 'Your name is not among them.'}`);
  }
  const queue = rome.rites ?? [];
  if (queue.length && !s.duties?.pendingRite) {
    s = { ...s, duties: { ...s.duties, pendingRite: { ...queue[0], week: s.weekStart } } };
    rome = { ...rome, rites: queue.slice(1) };
  }
  return { ...s, rome };
}

/** The notice comes: a consistory in six weeks. */
function named(s: GameState, weeks = 6): GameState {
  const [pick, seed] = randomRange(s.rngSeed, 0, TITULAR_CHURCHES.length);
  const title = TITULAR_CHURCHES[Math.floor(pick) % TITULAR_CHURCHES.length].id;
  const day = s.weekStart + weeks * 7;
  s = openEvent({ ...s, rngSeed: seed }, { kind: 'cardinal-named', week: s.weekStart, due: day - 7, data: { day, title } });
  return addLog(bump(s, { engagement: 2 }), 'At the Angelus the Holy Father announces a consistory, and reads your name among the new cardinals. The bells of the cathedral ring; the telephones do not stop.', 'good');
}

const PILGRIMAGE = {
  large: { label: 'A pilgrimage of the archdiocese: four hundred of the faithful, your priests, and your family', cost: 90_000, engagement: 3, faith: 1 },
  small: { label: 'Your family, your curia, and a few friends', cost: 20_000, engagement: 1, faith: 0.3 },
  alone: { label: 'Go quietly, with your secretary', cost: 6_000, engagement: 0, faith: 0 },
} as const;

registerOpener('cardinal-named', (s) => (isCardinal(s) ? addLog(s, 'Test: you are already a cardinal.') : named(s, 2)));

registerEvent({
  kind: 'cardinal-named', category: 'admin',
  title: () => 'You are to be created a cardinal',
  text: (ev) =>
    `A letter from the Secretary of State confirms it: at the consistory on ${new Date(Number(ev.data?.day) * DAY).toUTCString().slice(5, 16)} the Holy Father will create you a Cardinal Priest of the Holy Roman Church. ` +
    'Cardinals assist the Pope collegially and individually (c. 349); the honor is the Church’s, and so is the duty. Who goes to Rome with you?',
  options: () => (Object.keys(PILGRIMAGE) as (keyof typeof PILGRIMAGE)[]).map((k) => ({
    id: k, label: PILGRIMAGE[k].label, detail: `${formatMoney(PILGRIMAGE[k].cost)} from the treasury (the pilgrims pay their own way)${PILGRIMAGE[k].engagement ? '; the archdiocese shares the day' : ''}.`,
  })),
  fallback: () => 'small',
  apply: (s, ev, choice) => {
    const p = PILGRIMAGE[choice as keyof typeof PILGRIMAGE] ?? PILGRIMAGE.small;
    const next = schedule(bump(s, { treasury: -p.cost }), { week: Number(ev.data?.day), kind: 'consistory', data: { title: String(ev.data?.title), party: choice } });
    return addLog(next, choice === 'large' ? 'The pilgrimage fills in a week. Parishes hold raffles for the last seats.' : choice === 'small' ? 'Your family, the curia, and a few friends will be with you in Rome.' : 'You will go quietly.');
  },
});

registerScheduled('consistory', (s, e) => {
  const a = s.archbishop;
  if (!a || a.cardinal) return s;
  const title = String(e.data?.title);
  const party = String(e.data?.party) as keyof typeof PILGRIMAGE;
  const p = PILGRIMAGE[party] ?? PILGRIMAGE.small;
  let next: GameState = { ...s, archbishop: { ...a, cardinal: { created: s.weekStart, title, order: 'priest' } } };
  next = bump(next, { engagement: p.engagement, faith: p.faith });
  const rome = romeOf(next);
  next = { ...next, rome: { ...rome, rites: [...(rome.rites ?? []), { kind: 'consistory', week: s.weekStart, names: title }, { kind: 'possession', week: s.weekStart, names: title }] } };
  return addLog(next, `In St. Peter’s Basilica the Holy Father creates you a Cardinal Priest of the Holy Roman Church, of the Title of ${titularOf(title)?.name}. Your rights as a cardinal begin today (c. 351 §2).`, 'good');
});

/** A cardinal's standing: more given, more attention. */
export function cardinalWeek(s: GameState): { engagement: number; giving: number } {
  // A Pope of the poor and the peripheries draws people in (11c).
  const pastor = s.rome?.pope?.leaning === 'pastor' ? 0.015 : 0;
  return isCardinal(s) ? { engagement: 0.02 + pastor, giving: 1.04 } : { engagement: pastor, giving: 1 };
}

/** His style in documents: "N. Cardinal N." */
export function signedName(s: GameState): string {
  const a = s.archbishop;
  if (!a) return 'N.';
  return a.cardinal ? `${a.given} Cardinal ${a.surname}` : `${a.given} ${a.surname}`;
}

export function cardinalTitleLine(s: GameState): string | null {
  const t = titularOf(s.archbishop?.cardinal?.title);
  return t ? `Cardinal Priest of the Holy Roman Church of the Title of ${t.name}` : null;
}

export const yearCreated = (s: GameState) => (s.archbishop?.cardinal ? yearOf(s.archbishop.cardinal.created) : null);
