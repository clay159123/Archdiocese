import type { Cleric, ClericRole, GameState, Parish, PersonnelMove } from '../types';
import { toYMD, dn } from './calendar/dates';
import { addLog, clamp } from './log';
import { isPriest, parishRef, titleOf } from './clergy';
import { officesOf } from './curia';
import { OFFICES } from '../data/clergy/curia';

// Assignments: who serves where, what each pastor does for his parish, and the yearly personnel cycle. In the
// first week of March the Priest Personnel Board proposes; the Archbishop decides; the moves take effect on
// July 1 (custom, not law). A pastor's term is six years, renewable (USCCB norm for c. 522).

export const TERM_YEARS = 6;
/** Parishes whose people need a priest who speaks their language. */
/** Older saves: the language of a parish's people, before parishes carried it (5g-2). */
export const PARISH_LANGUAGE: Record<string, string> = { 'ol-guadalupe': 'Spanish' };
export const languageOf = (p: Parish): string | undefined => p.language ?? PARISH_LANGUAGE[p.id];

const active = (c: Cleric) => c.status === 'active';
export const isPastorRole = (r: ClericRole) => r === 'pastor' || r === 'rector';

export function pastorOf(state: GameState, parishId: string): Cleric | undefined {
  return state.clergy.find((c) => active(c) && c.assignment.parishId === parishId && isPastorRole(c.assignment.role));
}

/** Who may hold a role: only a priest is pastor (c. 521) or parochial vicar (c. 546); deacons serve as deacons. */
export function canHold(c: Cleric, role: ClericRole): string | null {
  if (c.status !== 'active' && role !== 'residence') return 'He is retired or on leave.';
  if ((role === 'pastor' || role === 'rector' || role === 'vicar') && !isPriest(c)) return 'Only a priest can be a pastor or parochial vicar (c. 521, 546).';
  if (role === 'deacon' && isPriest(c)) return 'A priest serves as pastor, vicar, or in residence.';
  if (role === 'residence' && !isPriest(c)) return 'Only priests live in residence.';
  return null;
}

/** The pastor's role at a parish: at the cathedral he is its rector. */
export const roleAt = (parishId: string, role: ClericRole): ClericRole => (role === 'pastor' && parishId === 'cathedral' ? 'rector' : role === 'rector' && parishId !== 'cathedral' ? 'pastor' : role);

/** How well a priest suits a parish as its pastor, 0-10. */
export function pastorFit(c: Cleric, parish: Parish): number {
  const s = c.skills;
  let fit = (s.preaching * 0.3 + s.pastoral * 0.35 + s.administration * 0.25 + s.liturgy * 0.1);
  const lang = languageOf(parish);
  if (lang && !c.languages.includes(lang)) fit -= 3;
  if (c.traits.includes('builder') && parish.condition < 60) fit += 0.8;
  if (c.traits.includes('finances')) fit -= 0.8;
  if (c.traits.includes('abrasive')) fit -= 1;
  if (c.traits.includes('scholar')) fit -= 0.5;
  if (c.traits.includes('charity') && parish.families > 2000) fit += 0.4;
  return Math.round(clamp(fit, 0, 10) * 10) / 10;
}

export interface ParishEffect {
  /** Points added to the parish's target Mass attendance. */
  attendance: number;
  /** Multiplier on its collection. */
  collection: number;
  /** Multiplier on how fast its building decays. */
  decay: number;
  /** Weekly change to the archdiocese's Engagement. */
  engagement: number;
  /** Lines explaining it. */
  why: string[];
}

/** What the clergy of a parish do for it each week. */
export function parishEffect(state: GameState, parish: Parish): ParishEffect {
  const here = state.clergy.filter((c) => active(c) && c.assignment.parishId === parish.id);
  const pastor = here.find((c) => isPastorRole(c.assignment.role));
  const why: string[] = [];
  if (!pastor) {
    const away = state.clergy.find((c) => c.status === 'leave' && c.leave?.kind !== 'petition' && c.assignment.parishId === parish.id && isPastorRole(c.assignment.role));
    if (away) return { attendance: -1.5, collection: 0.97, decay: 1.05, engagement: 0, why: [`${titleOf(away)} is on leave; neighboring priests cover his Masses until he returns.`] };
    return { attendance: -4, collection: 0.9, decay: 1.2, engagement: -0.01, why: ['No pastor: Masses are covered by visiting priests, and the parish drifts.'] };
  }
  const m = 0.6 + 0.4 * (pastor.morale / 100) * (pastor.health > 40 ? 1 : 0.6);
  let attendance = ((pastor.skills.preaching + pastor.skills.pastoral - 10) / 2) * m;
  why.push(`${titleOf(pastor)}: preaching ${pastor.skills.preaching}, pastoral care ${pastor.skills.pastoral}, morale ${Math.round(pastor.morale)}.`);
  const lang = languageOf(parish);
  if (lang && !pastor.languages.includes(lang)) {
    attendance -= 3;
    why.push(`He does not speak ${lang}, the language of many of his people.`);
  }
  const offices = officesOf(state, pastor.id);
  if (offices.length) {
    attendance *= 0.85;
    why.push(`He is also ${offices.map((o) => OFFICES.find((x) => x.id === o)!.label).join(' and ')}, and has less time for the parish.`);
  }
  if (pastor.traits.includes('youth')) attendance += 0.8;
  if (pastor.traits.includes('devout') || pastor.traits.includes('confessor')) attendance += 0.5;
  if (pastor.traits.includes('abrasive')) attendance -= 1.5;
  const vicars = here.filter((c) => c.assignment.role === 'vicar').length;
  const deacons = here.filter((c) => c.assignment.role === 'deacon').length;
  const helpers = here.filter((c) => c.assignment.role === 'residence').length;
  attendance += vicars * 0.7 + deacons * 0.3 + helpers * 0.2;
  if (vicars + deacons + helpers) why.push(`Helped by ${[vicars && `${vicars} vicar${vicars > 1 ? 's' : ''}`, deacons && `${deacons} deacon${deacons > 1 ? 's' : ''}`, helpers && `${helpers} in residence`].filter(Boolean).join(', ')}.`);
  let collection = 1 + (pastor.skills.administration - 5) * 0.02;
  if (pastor.traits.includes('finances')) collection -= 0.08;
  if (pastor.traits.includes('builder')) collection += 0.03;
  let decay = 1 - (pastor.skills.administration - 5) * 0.04;
  if (pastor.traits.includes('builder')) decay *= 0.7;
  let engagement = 0;
  for (const c of here) {
    if (c.traits.includes('youth')) engagement += 0.004;
    if (c.traits.includes('charity')) engagement += 0.003;
  }
  return {
    attendance: Math.round(attendance * 10) / 10,
    collection: Math.round(collection * 100) / 100,
    decay: Math.round(clamp(decay, 0.4, 1.4) * 100) / 100,
    engagement,
    why,
  };
}

/** Term end measured from the game's year. */
export function termEndIn(c: Cleric, year: number): number | null {
  if (!isPastorRole(c.assignment.role)) return null;
  const served = year - c.assignment.since;
  return c.assignment.since + TERM_YEARS * Math.max(1, Math.ceil(served / TERM_YEARS) || 1);
}

/** When a pastor's term next ends, as seen on a given week: once July 1 of the year it ended has passed, it was renewed. */
export function nextTermEnd(c: Cleric, weekStart: number): number | null {
  const { year, month } = toYMD(weekStart);
  const end = termEndIn(c, year);
  if (end === null) return null;
  return end === year && month >= 6 ? end + TERM_YEARS : end;
}

/** Moves one man now. Returns the new state. */
function move(state: GameState, id: string, parishId: string | undefined, role: ClericRole, year: number, note?: string): GameState {
  return {
    ...state,
    clergy: state.clergy.map((c) => {
      if (c.id !== id) return c;
      const r = parishId ? roleAt(parishId, role) : role;
      const where = state.parishes.find((p) => p.id === parishId)?.name;
      const label = r === 'pastor' ? `Pastor of ${where}` : r === 'rector' ? `Rector of ${parishRef(where)}` : r === 'vicar' ? `Parochial vicar of ${where}` : r === 'deacon' ? `Deacon at ${parishRef(where)}` : r === 'residence' ? `In residence at ${parishRef(where)}` : 'Without assignment';
      return { ...c, assignment: { parishId, role: r, since: year }, history: [...c.history, { year, text: note ? `${label} (${note})` : label }] };
    }),
  };
}

/** Where a new pastor has arrived, the one he replaces steps down to live in residence until he is placed. */
function oneRector(state: GameState, year: number): GameState {
  let s = state;
  for (const p of s.parishes) {
    const pastors = s.clergy.filter((c) => active(c) && c.assignment.parishId === p.id && isPastorRole(c.assignment.role));
    if (pastors.length < 2) continue;
    const newest = pastors.reduce((a, b) => (b.assignment.since > a.assignment.since ? b : a));
    for (const old of pastors.filter((c) => c.id !== newest.id)) {
      s = move(s, old.id, p.id, 'residence', year, 'stepped down for his successor');
      s = addLog(s, `${titleOf(old)} steps down as pastor of ${p.name} for ${titleOf(newest)}, and stays in residence until he is placed.`);
    }
  }
  return s;
}

/** What a move would leave wrong: a parish without a pastor, or two pastors. */
export function moveProblems(state: GameState, moves: { clericId: string; parishId?: string; role: ClericRole }[]): string[] {
  const after = state.clergy.map((c) => {
    const m = moves.find((x) => x.clericId === c.id);
    return m ? { ...c, assignment: { ...c.assignment, parishId: m.parishId, role: m.parishId ? roleAt(m.parishId, m.role) : m.role } } : c;
  });
  const out: string[] = [];
  for (const p of state.parishes) {
    const pastors = after.filter((c) => active(c) && c.assignment.parishId === p.id && isPastorRole(c.assignment.role));
    if (pastors.length === 0) out.push(`${p.name} would have no pastor.`);
    if (pastors.length > 1) out.push(`${p.name} would have ${pastors.length} pastors: the one there now would step down and stay in residence until placed.`);
  }
  return out;
}

/** An emergency move, at any time. It costs the man some morale, and unsettles the parishes. */
export function reassignNow(state: GameState, id: string, parishId: string | undefined, role: ClericRole): GameState {
  const c = state.clergy.find((x) => x.id === id);
  if (!c || (parishId && !state.parishes.some((p) => p.id === parishId))) return state;
  const r = parishId ? roleAt(parishId, role) : role;
  if (canHold(c, r)) return state;
  const year = toYMD(state.weekStart).year;
  let s = move(state, id, parishId, r, year, 'an emergency move');
  s = { ...s, clergy: s.clergy.map((x) => (x.id === id ? { ...x, morale: clamp(x.morale - 10, 0, 100) } : x)), resources: { ...s.resources, engagement: clamp(s.resources.engagement - 0.5, 0, 100) } };
  if (c.kind === 'religious' && c.assignment.parishId !== parishId) s = addLog(s, `${titleOf(c)}’s provincial agrees to the change (c. 682).`);
  s = oneRector(s, year);
  return addLog(s, `${titleOf(c)} is moved at once: ${(() => { const h = s.clergy.find((x) => x.id === id)!.history; return h[h.length - 1].text.toLowerCase(); })()}.`, 'neutral');
}

// ---- The yearly cycle ----

/** The first Sunday on or after March 1, and on or after July 1, of a year (day numbers). */
const boardWeek = (year: number) => dn(year, 2, 1);
const julyFirst = (year: number) => dn(year, 6, 1);

/** The Personnel Board's proposals for the coming July 1. */
export function boardProposals(state: GameState): PersonnelMove[] {
  const year = toYMD(state.weekStart).year;
  const moves: PersonnelMove[] = [];
  const busy = new Set<string>();
  const priests = state.clergy.filter((c) => active(c) && isPriest(c));
  const used = (id: string) => busy.has(id);
  // 1. Every parish needs a pastor: the best available vicar or priest in residence.
  for (const p of state.parishes) {
    if (pastorOf(state, p.id)) continue;
    // A pastor on leave is still the pastor.
    if (state.clergy.some((c) => c.status === 'leave' && c.leave?.kind !== 'petition' && c.assignment.parishId === p.id && isPastorRole(c.assignment.role))) continue;
    const pick = priests
      .filter((c) => !used(c.id) && !isPastorRole(c.assignment.role))
      .sort((a, b) => pastorFit(b, p) - pastorFit(a, p))[0];
    if (pick) {
      busy.add(pick.id);
      moves.push({ id: `fill-${p.id}`, clericId: pick.id, parishId: p.id, role: 'pastor', reason: `${p.name} has no pastor; he suits it best (fit ${pastorFit(pick, p)}).`, status: 'pending', source: 'board' });
    }
  }
  // 2. Vicars of three years or more are ready for a new posting: as pastor where one fits much better, else vicar elsewhere.
  for (const v of priests.filter((c) => c.assignment.role === 'vicar' && year - c.assignment.since >= 3 && !used(c.id))) {
    const other = state.parishes.filter((p) => p.id !== v.assignment.parishId && !state.clergy.some((c) => active(c) && c.assignment.parishId === p.id && c.assignment.role === 'vicar'))
      .sort((a, b) => b.families - a.families)[0];
    if (other) {
      busy.add(v.id);
      moves.push({ id: `vicar-${v.id}`, clericId: v.id, parishId: other.id, role: 'vicar', reason: `Three years or more as vicar; ${other.name}, the largest parish without a vicar, needs one.`, status: 'pending', source: 'board' });
    }
  }
  // 3. Pastors whose six-year term ends this year: the board names a better fit if there is one, else renewal.
  for (const pastor of priests.filter((c) => isPastorRole(c.assignment.role) && !used(c.id))) {
    const end = termEndIn(pastor, year);
    if (end !== year) continue;
    const parish = state.parishes.find((p) => p.id === pastor.assignment.parishId);
    if (!parish) continue;
    const better = priests
      .filter((c) => !used(c.id) && c.id !== pastor.id && c.assignment.role === 'vicar' && pastorFit(c, parish) > pastorFit(pastor, parish) + 1)
      .sort((a, b) => pastorFit(b, parish) - pastorFit(a, parish))[0];
    if (better) {
      busy.add(better.id);
      busy.add(pastor.id);
      moves.push({ id: `succeed-${parish.id}`, clericId: better.id, parishId: parish.id, role: 'pastor', reason: `${titleOf(pastor)}’s term ends; ${titleOf(better)} would suit ${parish.name} better (fit ${pastorFit(better, parish)} against ${pastorFit(pastor, parish)}).`, status: 'pending', source: 'board' });
      moves.push({ id: `after-${pastor.id}`, clericId: pastor.id, parishId: pastor.assignment.parishId, role: 'residence', reason: 'Steps down when his successor arrives; may be named elsewhere.', status: 'pending', source: 'board' });
    }
  }
  return moves;
}

/** The personnel cycle, week by week: the board's proposals in March, the moves on July 1. */
export function advancePersonnel(state: GameState): GameState {
  const year = toYMD(state.weekStart).year;
  const end = state.weekStart + 6;
  let s = state;
  const cycle = s.personnel;
  if ((!cycle || cycle.year < year) && boardWeek(year) >= state.weekStart && boardWeek(year) <= end) {
    const proposals = boardProposals(s);
    // Pastors whose terms end and are not being moved are renewed.
    s = { ...s, personnel: { year, moves: proposals } };
    s = addLog(s, proposals.length
      ? `The Priest Personnel Board proposes ${proposals.length} change${proposals.length > 1 ? 's' : ''} for July 1. Review them in the Clergy tab under Assignments.`
      : 'The Priest Personnel Board proposes no changes this year. You may still make your own for July 1.');
  }
  if (s.personnel && s.personnel.year === year && !s.personnel.done && julyFirst(year) >= state.weekStart && julyFirst(year) <= end) {
    s = applyCycle(s);
  }
  return s;
}

/** July 1: the accepted moves take effect together; terms that end are renewed. */
export function applyCycle(state: GameState): GameState {
  const cycle = state.personnel;
  if (!cycle) return state;
  const year = toYMD(state.weekStart).year;
  let s = state;
  const accepted = cycle.moves.filter((m) => m.status === 'accepted');
  for (const m of accepted) {
    const c = s.clergy.find((x) => x.id === m.clericId);
    if (!c || canHold(c, m.parishId ? roleAt(m.parishId, m.role) : m.role)) continue;
    const promotion = !isPastorRole(c.assignment.role) && isPastorRole(m.role);
    s = move(s, m.clericId, m.parishId, m.role, year);
    s = { ...s, clergy: s.clergy.map((x) => (x.id === m.clericId ? { ...x, morale: clamp(x.morale + (promotion ? 8 : -2), 0, 100) } : x)) };
  }
  s = oneRector(s, year);
  // Renew the terms of pastors who stay.
  const renewed: string[] = [];
  s = {
    ...s,
    clergy: s.clergy.map((c) => {
      if (!active(c) || !isPastorRole(c.assignment.role) || termEndIn(c, year) !== year || c.assignment.since === year) return c;
      renewed.push(titleOf(c));
      return { ...c, history: [...c.history, { year, text: 'Term as pastor renewed for six years' }] };
    }),
  };
  s = { ...s, personnel: { ...cycle, done: true } };
  return addLog(s, `July 1: ${accepted.length ? `${accepted.length} change${accepted.length > 1 ? 's' : ''} of assignment take effect` : 'no changes of assignment'}.${renewed.length ? ` Terms renewed: ${renewed.join(', ')}.` : ''}`, 'good');
}

export function decideMove(state: GameState, id: string, accept: boolean): GameState {
  const cycle = state.personnel;
  if (!cycle || cycle.done) return state;
  return { ...state, personnel: { ...cycle, moves: cycle.moves.map((m) => (m.id === id ? { ...m, status: accept ? 'accepted' : 'declined' } : m)) } };
}

/** The Archbishop's own move for July 1. */
export function planMove(state: GameState, clericId: string, parishId: string | undefined, role: ClericRole): GameState {
  const c = state.clergy.find((x) => x.id === clericId);
  const year = toYMD(state.weekStart).year;
  if (!c) return state;
  const r = parishId ? roleAt(parishId, role) : role;
  if (canHold(c, r)) return state;
  const cycle = state.personnel && !state.personnel.done && state.personnel.year >= year ? state.personnel : { year: state.weekStart > julyFirst(year) ? year + 1 : year, moves: [] };
  const moves = cycle.moves.filter((m) => m.clericId !== clericId);
  moves.push({ id: `own-${clericId}-${state.weekStart}`, clericId, parishId, role: r, reason: 'Your decision.', status: 'accepted', source: 'archbishop' });
  return { ...state, personnel: { ...cycle, moves } };
}

export function cancelMove(state: GameState, id: string): GameState {
  const cycle = state.personnel;
  if (!cycle || cycle.done) return state;
  return { ...state, personnel: { ...cycle, moves: cycle.moves.filter((m) => m.id !== id || m.source === 'board') } };
}

/** When the next personnel step falls: the board's meeting or July 1. */
export function nextPersonnelDate(state: GameState): { what: string; when: number } {
  const year = toYMD(state.weekStart).year;
  const cycle = state.personnel;
  if (cycle && !cycle.done && cycle.year === year) return { what: 'The moves take effect', when: julyFirst(year) };
  const board = boardWeek(year) >= state.weekStart ? boardWeek(year) : boardWeek(year + 1);
  return { what: 'The Personnel Board meets', when: board };
}
