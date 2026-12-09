import type { GameState } from '../types';
import { addLog, clamp } from './log';
import { bump, openEvent, registerEvent, registerOpener } from './events';
import { randomRange } from './rng';
import { effectiveSkills, styleOf } from './archbishop';
import { romeOf } from './cardinal';

// Stage 11d: seventy-five and eighty. At seventy-five a diocesan bishop is asked to offer his resignation to the
// Pope, who decides, having weighed everything (c. 401 §1; Learn to take leave, 2018: it may be accepted at once, or
// later, "nunc pro tunc"). He may ask for a coadjutor beforehand, who has the right of succession (c. 403 §3) and
// succeeds the moment the see is vacant (c. 409 §1). The emeritus keeps his title and may live in the diocese
// (c. 402). At eighty a cardinal ceases to belong to the dicasteries and to elect the Pope (Ingravescentem aetatem,
// 1970; UDG 33); he remains a cardinal for life.

export interface MyResignation {
  offered?: number;
  /** Left to the Holy Father, or with a request to stay a while. */
  asked?: 'offer' | 'stay';
  acceptAt?: number;
  accepted?: number;
  /** The farewell, and the day his successor takes the see. */
  effective?: number;
  coadjutor?: { given: string; surname: string; arrives: number; here?: boolean };
  /** A cardinal turned eighty. */
  eighty?: boolean;
}

const W = 7;
const yearOf = (day: number) => new Date(day * 86_400_000).getUTCFullYear();
export const resignationOf = (s: GameState): MyResignation => s.myResignation ?? {};
const set = (s: GameState, p: Partial<MyResignation>): GameState => ({ ...s, myResignation: { ...resignationOf(s), ...p } });
export const ageOf = (s: GameState) => (s.archbishop ? yearOf(s.weekStart) - s.archbishop.born : 0);
export const hasCoadjutor = (s: GameState) => !!resignationOf(s).coadjutor?.here;

const COADJUTORS = [
  { given: 'Michael', surname: 'Delaney' }, { given: 'Gabriel', surname: 'Ortiz' }, { given: 'Stephen', surname: 'Kowal' },
  { given: 'Anthony', surname: 'Nguyen' }, { given: 'Patrick', surname: 'Okafor' }, { given: 'Daniel', surname: 'Reyes' },
];

/** Asks the Holy Father for a coadjutor (c. 403 §3). */
export function askCoadjutor(s: GameState): GameState {
  const r = resignationOf(s);
  if (r.coadjutor || r.accepted || ageOf(s) < 70) return s;
  const [v, seed] = randomRange(s.rngSeed, 0, 1);
  const [wks, seed2] = randomRange(seed, 26, 40);
  const c = COADJUTORS[Math.floor(v * COADJUTORS.length)];
  s = set({ ...s, rngSeed: seed2 }, { coadjutor: { ...c, arrives: s.weekStart + Math.round(wks) * W } });
  return addLog(s, 'You ask the Holy Father, through the nuncio, for a coadjutor archbishop with the right of succession (c. 403 §3). The answer will take some months.');
}

/** Each week: the seventy-fifth year, the answer from Rome, the farewell, the coadjutor, the eightieth. */
export function advanceResignation(state: GameState): GameState {
  if (!state.archbishop || state.staffingSetup || state.ended) return state;
  let s = state;
  const r = resignationOf(s);
  const age = ageOf(s);
  if (age >= 75 && !r.offered && !(s.events ?? []).some((e) => e.kind === 'resign-75')) {
    s = openEvent(s, { kind: 'resign-75', week: s.weekStart, due: s.weekStart + 8 * W });
  }
  if (r.coadjutor && !r.coadjutor.here && s.weekStart >= r.coadjutor.arrives) {
    s = set(s, { coadjutor: { ...r.coadjutor, here: true } });
    s = addLog(s, `The Holy Father names Bishop ${r.coadjutor.given} ${r.coadjutor.surname} coadjutor archbishop, with the right of succession. You name him your vicar general (c. 406 §1): another pair of hands each week.`, 'good');
  }
  if (r.acceptAt && !r.accepted && s.weekStart >= r.acceptAt) {
    s = set(s, { accepted: s.weekStart, effective: s.weekStart + 4 * W });
    // The farewell Mass: at once, or after a rite already waiting.
    const rome = romeOf(s);
    s = s.duties?.pendingRite
      ? { ...s, rome: { ...rome, rites: [...(rome.rites ?? []), { kind: 'farewell', week: s.weekStart }] } }
      : { ...s, duties: { ...s.duties, pendingRite: { kind: 'farewell', week: s.weekStart } } };
    const succ = resignationOf(s).coadjutor?.here ? `Your coadjutor, Bishop ${r.coadjutor!.given} ${r.coadjutor!.surname}, succeeds you at once when it takes effect (c. 409 §1).` : 'The Holy Father will name your successor.';
    s = addLog(s, `The Holy Father accepts your resignation, effective in four weeks. ${succ} Your farewell Mass is to be celebrated at the cathedral.`, 'neutral');
  }
  const now = resignationOf(s);
  if (now.effective && s.weekStart >= now.effective) s = endTenure(s, 0.5 + effectiveSkills(s.archbishop!).pastoral * 0.03);
  // Eighty: no longer of the dicasteries or the electors; still a cardinal.
  if (s.archbishop?.cardinal && age >= 80 && !now.eighty) {
    s = set(s, { eighty: true });
    s = { ...s, rome: { ...romeOf(s), dicasteries: [], plenaries: {} } };
    s = addLog(s, 'You turn eighty. You cease to be a member of the dicasteries and no longer vote in a conclave (Ingravescentem aetatem, 1970; UDG 33); you remain a cardinal, and may still take part in the General Congregations.');
  }
  return s;
}

/** The see passes to his successor: the game ends. */
export function endTenure(s: GameState, ratio: number): GameState {
  if (s.ended || !s.archbishop) return s;
  const see = s.archdioceseName.replace(/^Archdiocese of /, '');
  const formerly = styleOf(s.archbishop);
  s = bump(s, { faith: ratio, engagement: ratio });
  s = { ...s, duties: { ...s.duties, pendingRite: s.duties?.pendingRite?.kind === 'farewell' ? undefined : s.duties?.pendingRite }, ended: { kind: 'retired', week: s.weekStart, title: `Archbishop Emeritus of ${see}`, formerly } };
  return addLog(s, `Your resignation takes effect. You are Archbishop Emeritus of ${see}${s.archbishop?.cardinal ? ', and a cardinal still' : ''} (c. 402).`, 'neutral');
}

/** How long before the Holy Father accepts, in weeks. */
function delay(s: GameState, asked: 'offer' | 'stay', r: number): number {
  if (asked === 'offer') return Math.round(8 + r * 40);
  // A request to stay is more likely to be granted when the archdiocese is thriving and Rome knows you.
  const record = clamp((s.resources.faith + s.resources.engagement) / 140 + (romeOf(s).influence ?? 30) / 200, 0.3, 1.4);
  return Math.round((40 + r * 120) * record);
}

registerOpener('resign-75', (s) => openEvent(s, { kind: 'resign-75', week: s.weekStart, due: s.weekStart + 8 * W }));

registerEvent({
  kind: 'resign-75', category: 'admin',
  title: () => 'Your seventy-fifth year',
  text: (_ev, s) =>
    `At seventy-five a diocesan bishop is asked to offer his resignation to the Holy Father, who decides after weighing everything (c. 401 §1). He may accept it at once, or later. ${hasCoadjutor(s) ? 'Your coadjutor will succeed you when it takes effect (c. 409 §1).' : resignationOf(s).coadjutor ? 'A coadjutor has been asked for.' : 'You may also ask for a coadjutor with the right of succession (c. 403 §3).'} You remain${s.archbishop?.cardinal ? ' a cardinal for life, and' : ''} Archbishop Emeritus, and may live in the archdiocese (c. 402).`,
  options: (_ev, s) => [
    { id: 'offer', label: 'Offer it, leaving everything to the Holy Father', detail: 'Usually accepted within the year.' },
    { id: 'stay', label: 'Offer it, asking to serve a while longer', detail: 'More likely granted when the archdiocese thrives and Rome knows you.' },
    ...(resignationOf(s).coadjutor ? [] : [{ id: 'coadjutor', label: 'Offer it, and ask for a coadjutor to succeed you', detail: 'A coadjutor comes in some months; he helps each week, and succeeds you at once.' }]),
  ],
  fallback: () => 'offer',
  apply: (s, _ev, choice, rnd) => {
    const asked = choice === 'stay' ? 'stay' : 'offer';
    if (choice === 'coadjutor') s = askCoadjutor({ ...s, myResignation: { ...resignationOf(s) } });
    const at = s.weekStart + delay(s, asked, rnd()) * W;
    s = set(s, { offered: s.weekStart, asked, acceptAt: Math.max(at, resignationOf(s).coadjutor ? resignationOf(s).coadjutor!.arrives + 4 * W : at) });
    return addLog(s, `You write to the Holy Father offering your resignation${asked === 'stay' ? ', and asking to serve a while longer' : ''}. No one is told when the answer will come.`);
  },
});
