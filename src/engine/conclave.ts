import type { GameState } from '../types';
import { CANDIDATES, ELECTORS, LEANINGS, MAJORITY, PAPAL_NAMES, THEMES, type Leaning } from '../data/conclave';
import { addLog, clamp } from './log';
import { bump, registerEvent, registerOpener } from './events';
import { randomRange } from './rng';
import { effectiveSkills, styleOf } from './archbishop';
import { isCardinal, romeOf } from './cardinal';
import { shortDate } from './time';

// Stage 11c: the vacancy of the Apostolic See and the conclave (Universi Dominici gregis). The Pope dies or resigns
// (c. 332 §2); the cardinals meet in General Congregations; fifteen to twenty days after the vacancy those under eighty
// enter the Sistine Chapel and vote, up to four ballots a day, until one has two-thirds (UDG 62). After thirty-three
// ballots, a runoff between the two leading, still by two-thirds, the two themselves not voting (2007; 2013).

export interface Conclave {
  ballot: number;
  weights: Record<string, number>;
  tallies?: Record<string, number>;
  history: { ballot: number; tallies: Record<string, number>; mine?: string }[];
  oath?: boolean;
  /** You have been elected: will you accept? */
  asked?: boolean;
  refused?: boolean;
  accepted?: boolean;
  elected?: string;
}
export interface Vacancy { since: number; cause: 'death' | 'resignation'; conclaveDay: number; theme?: Leaning; elector: boolean; conclave?: Conclave }
export interface Pope { name?: string; leaning?: Leaning; elected?: number; formerly?: string; yours?: boolean }

const W = 7;
const YOU = 'you';
const yearOf = (day: number) => new Date(day * 86_400_000).getUTCFullYear();
const withRome = (s: GameState, patch: Partial<ReturnType<typeof romeOf>>): GameState => ({ ...s, rome: { ...romeOf(s), ...patch } });

export const vacancyOf = (s: GameState) => romeOf(s).vacancy;
export const popeOf = (s: GameState): Pope => romeOf(s).pope ?? {};
export const popeTitle = (s: GameState) => (popeOf(s).name ? `Pope ${popeOf(s).name}` : 'the Holy Father');
/** Under eighty on the day the See fell vacant (UDG 33). */
export const isElector = (s: GameState, day = s.weekStart) => isCardinal(s) && yearOf(day) - (s.archbishop?.born ?? 0) < 80;
export const candidateName = (id: string, s: GameState) => (id === YOU ? `you (${styleOf(s.archbishop!)})` : CANDIDATES.find((c) => c.id === id)?.name ?? id);

/** Each week: the See may fall vacant; the congregations; the conclave, if you are not in it, takes its course. */
export function advanceConclave(state: GameState): GameState {
  if (!state.archbishop || state.staffingSetup || state.ended) return state;
  let s = state;
  const v = vacancyOf(s);
  if (!v) {
    const [r, seed] = randomRange(s.rngSeed, 0, 1);
    s = { ...s, rngSeed: seed };
    // About once in a dozen years; not in 2026, nor within two years of a conclave.
    const lastPope = popeOf(s).elected ?? 0;
    if (yearOf(s.weekStart) >= 2027 && s.weekStart > lastPope + 104 * W && r < 1 / 650) s = seeVacant(s, r < 1 / 2600 ? 'resignation' : 'death');
    return s;
  }
  if (s.weekStart < v.conclaveDay) return s;
  if (!v.conclave) s = openConclave(s);
  // You are in the chapel: it waits for your ballots. A week on, or if you are not an elector, it takes its course.
  if (!vacancyOf(s)!.elector || s.weekStart >= v.conclaveDay + W) s = takeItsCourse(s);
  return s;
}

/** The Pope dies, or resigns: the See is vacant. */
export function seeVacant(s: GameState, cause: 'death' | 'resignation'): GameState {
  const elector = isElector(s);
  const v: Vacancy = { since: s.weekStart, cause, conclaveDay: s.weekStart + 2 * W, elector };
  s = withRome(s, { vacancy: v });
  const once = popeOf(s).yours && popeOf(s).formerly ? ` Before he was Pope he was ${popeOf(s).formerly}, Archbishop of this see.` : '';
  s = addLog(s, cause === 'death'
    ? `${popeTitle(s)[0].toUpperCase()}${popeTitle(s).slice(1)} has died.${once} The Apostolic See is vacant. The bells of the cathedral toll; the nine days of Masses for him begin (UDG 27).`
    : `${popeTitle(s)[0].toUpperCase()}${popeTitle(s).slice(1)} has renounced the office of Peter (c. 332 §2). The Apostolic See is vacant.`, 'neutral');
  s = bump(s, { faith: 0.5, engagement: 0.5 });
  if (isCardinal(s)) {
    // To Rome for the congregations and, if under eighty, the conclave.
    s = withRome(s, { away: { until: v.conclaveDay + W, why: elector ? 'The General Congregations and the conclave' : 'The General Congregations (over eighty, you do not vote)' }, task: { kind: 'congregation', ref: 'gc', week: s.weekStart } });
    s = addLog(s, `You leave for Rome for the General Congregations of the College of Cardinals${elector ? ', and the conclave' : ''}. The curia carries the see.`);
  }
  return s;
}

function openConclave(s: GameState): GameState {
  const v = vacancyOf(s)!;
  let seed = s.rngSeed;
  const rnd = () => { const [x, n] = randomRange(seed, 0, 1); seed = n; return x; };
  const weights: Record<string, number> = {};
  for (const c of CANDIDATES) weights[c.id] = c.base * (v.theme === c.leaning ? 1.4 : 1) * (0.75 + rnd() * 0.5);
  if (v.elector) {
    const inf = romeOf(s).influence ?? 30;
    weights[YOU] = (inf / 10) ** 2 * 0.3 + effectiveSkills(s.archbishop!).diplomacy * 0.3;
  }
  s = withRome({ ...s, rngSeed: seed }, { vacancy: { ...v, conclave: { ballot: 0, weights, history: [] } } });
  return addLog(s, v.elector
    ? '“Extra omnes.” The doors of the Sistine Chapel close. The conclave begins.'
    : 'In Rome the cardinal electors enter the Sistine Chapel: the conclave begins. The world watches the chimney.');
}

/** The oath at the beginning (UDG 53). */
export function takeOath(s: GameState): GameState {
  const v = vacancyOf(s);
  if (!v?.conclave) return s;
  return withRome(s, { vacancy: { ...v, conclave: { ...v.conclave, oath: true } } });
}

/** One ballot: your vote (never for yourself), the others', the count, and the smoke. */
export function castBallot(s: GameState, mine?: string): GameState {
  const v = vacancyOf(s);
  const c = v?.conclave;
  if (!v || !c || c.elected || c.asked) return s;
  let seed = s.rngSeed;
  const rnd = () => { const [x, n] = randomRange(seed, 0, 1); seed = n; return x; };
  const ballot = c.ballot + 1;
  // After thirty-three ballots, only the two leading remain.
  let field = Object.keys(c.weights).filter((k) => c.weights[k] > 0);
  if (ballot > 33 && c.tallies) field = field.sort((a, b) => (c.tallies![b] ?? 0) - (c.tallies![a] ?? 0)).slice(0, 2);
  const voters = ELECTORS - (v.elector ? 1 : 0);
  const total = field.reduce((n, k) => n + c.weights[k], 0);
  const tallies: Record<string, number> = {};
  let given = 0;
  field.forEach((k, i) => {
    const share = c.weights[k] / total;
    const n = i === field.length - 1 ? voters - given : Math.max(0, Math.min(voters - given, Math.round(voters * share + (rnd() - 0.5) * 4)));
    tallies[k] = n;
    given += n;
  });
  const pick = v.elector && mine && mine !== YOU && field.includes(mine) ? mine : undefined;
  if (pick) tallies[pick] = (tallies[pick] ?? 0) + 1;
  const top = Object.keys(tallies).sort((a, b) => tallies[b] - tallies[a])[0];
  // The votes gather toward those who lead; your conversations move a few toward your choice.
  const inf = romeOf(s).influence ?? 30;
  const weights: Record<string, number> = {};
  for (const k of Object.keys(c.weights)) {
    const n = tallies[k] ?? 0;
    weights[k] = n < 4 && ballot >= 2 ? 0 : Math.max(0.5, n) ** 1.45 + (pick === k ? inf / 6 : 0);
  }
  const history = [...c.history, { ballot, tallies, mine: pick }];
  let next: Conclave = { ...c, ballot, tallies, weights, history };
  if (tallies[top] >= MAJORITY) {
    if (top === YOU) next = { ...next, asked: true };
    else next = { ...next, elected: top };
  }
  s = withRome({ ...s, rngSeed: seed }, { vacancy: { ...v, conclave: next } });
  if (next.elected) return finish(s);
  return s;
}

/** Ballots until a Pope is chosen; your vote goes to the one you last chose, or the leading candidate. */
export function takeItsCourse(s: GameState): GameState {
  for (let i = 0; i < 60; i++) {
    const c = vacancyOf(s)?.conclave;
    if (!c || c.elected || c.asked) break;
    const lead = c.tallies ? Object.keys(c.tallies).filter((k) => k !== YOU).sort((a, b) => c.tallies![b] - c.tallies![a])[0] : undefined;
    const last = c.history[c.history.length - 1]?.mine;
    s = castBallot(s, last && (c.weights[last] ?? 0) > 0 ? last : lead);
  }
  // Elected while away from the chapel's choices: the question still waits for you.
  return s;
}

/** “Acceptasne electionem de te canonice factam in Summum Pontificem?” */
export function answerElection(s: GameState, accept: boolean): GameState {
  const v = vacancyOf(s);
  const c = v?.conclave;
  if (!v || !c?.asked) return s;
  if (accept) return withRome(s, { vacancy: { ...v, conclave: { ...c, accepted: true } } });
  // A man elected may refuse (UDG 86 asks him not to, for fear of the burden): the voting goes on without him.
  s = withRome(s, { vacancy: { ...v, conclave: { ...c, asked: false, refused: true, weights: { ...c.weights, [YOU]: 0 } } } });
  return addLog(s, '“Non accepto.” The cardinals are silent a long moment; then the voting resumes.');
}

/** You take a name: the game ends, and you are Pope. */
export function takeName(s: GameState, index: number): GameState {
  const v = vacancyOf(s);
  if (!v?.conclave?.accepted) return s;
  const n = PAPAL_NAMES[index] ?? PAPAL_NAMES[0];
  const name = `${n.name} ${n.ordinal}`;
  const formerly = styleOf(s.archbishop!);
  // His own gifts shape his pontificate, in the game that follows.
  const k = effectiveSkills(s.archbishop!);
  const leaning: Leaning = k.liturgy >= Math.max(k.pastoral, k.administration, k.diplomacy) ? 'tradition' : k.pastoral >= Math.max(k.administration, k.diplomacy) ? 'pastor' : k.administration >= k.diplomacy ? 'reformer' : 'diplomat';
  s = withRome(s, { vacancy: undefined, away: undefined, task: undefined, pope: { name, leaning, elected: s.weekStart, formerly, yours: true } });
  s = { ...s, ended: { kind: 'pope', week: s.weekStart, title: `Pope ${name}`, formerly } };
  return addLog(s, `Habemus Papam: ${formerly}, who has taken the name ${name}. From the loggia of St. Peter’s you give your first blessing, Urbi et Orbi.`, 'good');
}

function finish(s: GameState): GameState {
  const v = vacancyOf(s)!;
  const c = v.conclave!;
  const who = CANDIDATES.find((x) => x.id === c.elected)!;
  const [r, seed] = randomRange(s.rngSeed, 0, 1);
  const n = PAPAL_NAMES[Math.floor(r * PAPAL_NAMES.length)];
  const name = `${n.name} ${n.ordinal}`;
  const youVoted = c.history[c.history.length - 1]?.mine === who.id;
  s = withRome({ ...s, rngSeed: seed }, { vacancy: undefined, task: undefined, pope: { name, leaning: who.leaning, elected: s.weekStart, formerly: who.name } });
  if (v.elector) s = withRome(s, { influence: clamp((romeOf(s).influence ?? 30) + (youVoted ? 6 : -2), 0, 100) });
  s = bump(s, { faith: 1, engagement: 1 });
  return addLog(s, `White smoke${v.elector ? `, after ${c.ballot} ballot${c.ballot === 1 ? '' : 's'}` : ''}. Habemus Papam: ${who.name}, ${who.from}, who takes the name ${name}: ${LEANINGS[who.leaning].label}. ${LEANINGS[who.leaning].effect}`, 'good');
}

/** The speech at the General Congregations sets the theme of the conclave. */
export function setTheme(s: GameState, theme: Leaning): GameState {
  const v = vacancyOf(s);
  if (!v) return s;
  return withRome(s, { vacancy: { ...v, theme } });
}

export const themeLabel = (l: Leaning) => THEMES[l];
export const conclaveDay = (ballot: number) => (ballot <= 1 ? 1 : 1 + Math.ceil((ballot - 1) / 4));
export { YOU, shortDate };

// Test mode: the See falls vacant now.
registerEvent({
  kind: 'see-vacant', category: 'admin',
  title: () => 'The See of Peter falls vacant',
  text: () => '', options: () => [{ id: 'ok', label: 'So be it', detail: '' }], fallback: () => 'ok', apply: (s) => s,
});
registerOpener('see-vacant', (s) => (vacancyOf(s) ? addLog(s, 'Test: the See is already vacant.') : seeVacant(s, 'death')));
