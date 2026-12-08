import type { Cleric, GameState } from '../types';
import { dn, toYMD } from './calendar/dates';
import { addLog, clamp } from './log';
import { randomRange } from './rng';
import { isPriest, titleOf } from './clergy';
import { officesOf, petitionWeeksSaved } from './curia';
import { isPastorRole } from './assignments';
import { archbishopFx } from './archbishopEffects';

// Retirement, papal honors, and recommending priests for the episcopate.
// - A pastor who has completed his 75th year is asked to offer his resignation; the bishop decides (c. 538 §3).
// - Since 2013 diocesan priests may be named only Chaplain of His Holiness, at 65 or older; the bishop petitions.
// - The bishops of a province keep a list of priests suitable for the episcopate (c. 377 §2); a candidate is at
//   least 35, five years a priest, of good reputation, with a doctorate or licentiate in Scripture, theology, or
//   canon law, or truly expert in them (c. 378 §1).

const yearOf = (s: GameState) => toYMD(s.weekStart).year;
const MONSIGNOR_WEEKS = 8;

// ---- Retirement ----

/** Asks him to remain, accepts at once, or accepts from July 1. */
export function decideRetirement(state: GameState, id: string, choice: 'now' | 'july' | 'stay'): GameState {
  const offer = state.retirements?.find((r) => r.clericId === id && r.status === 'pending');
  const c = state.clergy.find((x) => x.id === id);
  if (!offer || !c) return state;
  const year = yearOf(state);
  const set = (status: 'july' | 'stay') => ({ ...state, retirements: (state.retirements ?? []).map((r) => (r === offer ? { ...r, status } : r)) });
  if (choice === 'now') return retire({ ...state, retirements: (state.retirements ?? []).filter((r) => r !== offer) }, id);
  if (choice === 'july') return addLog(set('july'), `You accept ${titleOf(c)}’s resignation, effective July 1.`);
  const tired = c.health < 50;
  const s = { ...set('stay'), clergy: state.clergy.map((x) => (x.id === id ? { ...x, morale: clamp(x.morale + (tired ? -6 : 3), 0, 100) } : x)) };
  return addLog(s, `You ask ${titleOf(c)} to continue for another year${tired ? '. He agrees, though he is tired' : ', and he is glad to'}. He will offer it again in ${year + 1}.`);
}

/** He retires: in residence where he served if he is well enough, else at the home for retired priests. */
export function retire(state: GameState, id: string): GameState {
  const c = state.clergy.find((x) => x.id === id);
  if (!c) return state;
  const year = yearOf(state);
  const stays = c.health >= 40 && c.assignment.parishId;
  const curia = { ...state.curia };
  for (const o of officesOf(state, id)) delete curia[o];
  const clergy = state.clergy.map((x) =>
    x.id === id
      ? {
          ...x, status: 'retired' as const, morale: clamp(x.morale + 5, 0, 100),
          assignment: stays ? { parishId: c.assignment.parishId, role: 'residence' as const, since: year } : { role: 'none' as const, since: year },
          history: [...x.history, { year, text: stays ? 'Retired; stays in residence and helps where he can' : 'Retired to the home for retired priests' }],
        }
      : x,
  );
  const parish = state.parishes.find((p) => p.id === c.assignment.parishId)?.name;
  const wasPastor = isPastorRole(c.assignment.role);
  return addLog({ ...state, clergy, curia }, `${titleOf(c)} retires.${wasPastor && parish ? ` ${parish} needs a pastor: name one under Assignments, now or for July 1.` : ''}`, wasPastor ? 'neutral' : 'good');
}

// ---- Monsignor ----

export function monsignorChecks(state: GameState, c: Cleric): { label: string; ok: boolean }[] {
  const year = yearOf(state);
  const avg = (c.skills.preaching + c.skills.pastoral + c.skills.administration + c.skills.liturgy) / 4;
  const merit = avg >= 6.5 || c.known.some((t) => ['builder', 'confessor', 'devout', 'charity', 'youth'].includes(t));
  return [
    { label: 'A diocesan priest (religious and priests of other dioceses are not proposed by you)', ok: c.kind === 'diocesan' },
    { label: 'At least 65 years old (the rule since 2013)', ok: year - c.born >= 65 },
    { label: 'At least twenty-five years a priest', ok: year - c.ordained >= 25 },
    { label: 'A record that merits it: well-regarded gifts or a known virtue', ok: merit },
    { label: 'Not already a Monsignor', ok: !c.monsignor },
  ];
}

export function petitionMonsignor(state: GameState, id: string): GameState {
  const c = state.clergy.find((x) => x.id === id);
  if (!c || monsignorChecks(state, c).some((x) => !x.ok) || state.honors?.some((h) => h.clericId === id)) return state;
  const week = state.weekStart + (MONSIGNOR_WEEKS - petitionWeeksSaved(state)) * 7;
  return addLog({ ...state, honors: [...(state.honors ?? []), { clericId: id, week }] }, `You petition the Holy See to name ${titleOf(c)} a Chaplain of His Holiness.`);
}

// ---- Bishops ----

export function bishopChecks(state: GameState, c: Cleric): { label: string; ok: boolean }[] {
  const year = yearOf(state);
  const degree = c.degrees.some((d) => ['STL', 'STD', 'JCL', 'JCD', 'SSL'].includes(d));
  return [
    { label: 'A priest, at least 35 (c. 378 §1)', ok: isPriest(c) && year - c.born >= 35 },
    { label: 'At least five years a priest (c. 378 §1)', ok: year - c.ordained >= 5 },
    { label: 'A licentiate or doctorate in Scripture, theology, or canon law, or truly expert (c. 378 §1)', ok: degree || c.skills.preaching + c.skills.administration >= 16 },
    { label: 'In active ministry, and not past 70', ok: c.status === 'active' && year - c.born <= 70 },
  ];
}

/** Adds a priest to the province's list of candidates for the episcopate, or takes him off. At most three. */
export function toggleBishopList(state: GameState, id: string): GameState {
  const list = state.bishopList ?? [];
  const c = state.clergy.find((x) => x.id === id);
  if (!c) return state;
  if (list.includes(id)) return addLog({ ...state, bishopList: list.filter((x) => x !== id) }, `${titleOf(c)} is taken off your list of candidates for the episcopate.`);
  if (list.length >= 3 || bishopChecks(state, c).some((x) => !x.ok)) return state;
  return addLog({ ...state, bishopList: [...list, id] }, `You send ${titleOf(c)}’s name to the bishops of the province, for the list of priests suitable for the episcopate (c. 377 §2). The process is secret; the Pope appoints.`);
}

const SEES = ['the Diocese of Harbor Falls', 'the Diocese of San Rafael', 'the Diocese of Lakeport', 'the Diocese of Saint Anselm', 'the Diocese of Cedar Ridge'];

// ---- Each week ----

export function advanceHonors(state: GameState): GameState {
  let seed = state.rngSeed;
  const rnd = () => {
    const [v, n] = randomRange(seed, 0, 1);
    seed = n;
    return v;
  };
  let s = state;
  const year = yearOf(s);
  const end = s.weekStart + 6;

  // Resignations offered at 75, or for failing health.
  for (const c of s.clergy) {
    if (c.status !== 'active' || !isPriest(c)) continue;
    const age = year - c.born;
    const already = s.retirements?.some((r) => r.clericId === c.id && (r.status === 'pending' || r.status === 'july' || (r.status === 'stay' && r.year === year)));
    if (already) continue;
    if (age >= 75 || c.health < 25) {
      s = { ...s, retirements: [...(s.retirements ?? []), { clericId: c.id, year, status: 'pending', reason: age >= 75 ? 'age' : 'health' }] };
      s = addLog(s, age >= 75
        ? `${titleOf(c)} has completed his seventy-fifth year and offers you his resignation (c. 538 §3). Decide under Clergy → Assignments.`
        : `${titleOf(c)}, his health failing, asks to retire. Decide under Clergy → Assignments.`);
    }
  }
  // Resignations accepted from July 1.
  if (dn(year, 6, 1) >= s.weekStart && dn(year, 6, 1) <= end) {
    for (const r of (s.retirements ?? []).filter((x) => x.status === 'july')) {
      s = retire({ ...s, retirements: (s.retirements ?? []).filter((x) => x !== r) }, r.clericId);
    }
  }
  // Petitions for Monsignor answered.
  for (const h of (s.honors ?? []).filter((x) => s.weekStart >= x.week)) {
    const c = s.clergy.find((x) => x.id === h.clericId);
    s = { ...s, honors: (s.honors ?? []).filter((x) => x !== h) };
    if (!c) continue;
    s = {
      ...s,
      clergy: s.clergy.map((x) => (x.id === c.id ? { ...x, monsignor: true, monsignorRank: 'chaplain' as const, morale: clamp(x.morale + 10, 0, 100), history: [...x.history, { year, text: 'Named a Chaplain of His Holiness (Monsignor)' }] } : x)),
      resources: { ...s.resources, engagement: clamp(s.resources.engagement + 0.5, 0, 100) },
    };
    s = addLog(s, `The Holy See names ${titleOf(c)} a Chaplain of His Holiness. He is now Msgr. ${c.name}, and wears the black cassock with violet piping.`, 'good');
  }
  // Now and then a priest on the list is named a bishop elsewhere: an honor for the archdiocese, and a loss.
  if (dn(year, 9, 1) >= s.weekStart && dn(year, 9, 1) <= end) {
    for (const id of s.bishopList ?? []) {
      const c = s.clergy.find((x) => x.id === id && x.status === 'active');
      if (!c || rnd() >= 0.08 * archbishopFx(s).rome) continue;
      const see = SEES[Math.floor(rnd() * SEES.length)];
      const curia = { ...s.curia };
      for (const o of officesOf(s, id)) delete curia[o];
      s = {
        ...s,
        curia,
        bishopList: (s.bishopList ?? []).filter((x) => x !== id),
        clergy: s.clergy.filter((x) => x.id !== id),
        resources: { ...s.resources, faith: clamp(s.resources.faith + 2, 0, 100), engagement: clamp(s.resources.engagement + 2, 0, 100) },
      };
      s = addLog(s, `The Pope names ${titleOf(c)} Bishop of ${see.replace(/^the Diocese of /, '')}. The archdiocese rejoices, and loses a good priest; you will be among his co-consecrators.`, 'good');
    }
  }
  return { ...s, rngSeed: seed };
}
