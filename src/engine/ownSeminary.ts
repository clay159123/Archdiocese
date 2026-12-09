import type { Cleric, FormationDims, GameState, OwnSeminary } from '../types';
import { CAMPUSES, CHAPELS, DEFAULT_SEAL, LAY_INSTRUCTORS, LIBRARIES, ROME_DEGREES, SEMINARY_PATRONS, SEMINARY_STAGES, TEACHING_DEGREES, type SeminaryStage } from '../data/clergy/ownSeminary';
import { SEMINARIES } from '../data/clergy/seminary';
import { addLog, clamp, formatMoney } from './log';
import { isPriest, titleOf } from './clergy';
import { toYMD } from './calendar/dates';

// The archdiocese's own seminary (7c): founded in steps, staffed by your priests (taken from their parishes), priests
// sent to Rome for degrees, and hired lay professors; designed by you. A seminary of one's own forms men for this
// see and draws vocations; with few men it costs more than sending them elsewhere.

export const ROME_COST = 1_000; // a week, for each priest studying in Rome
const SHARED_TUITION = 900; // a week, for each neighboring diocese's man
const NEIGHBOR_MEN: Record<SeminaryStage, number> = { propaedeutic: 2, college: 4, major: 6 };
const yearOf = (s: GameState) => toYMD(s.weekStart).year;

export function ownSeminary(s: GameState): OwnSeminary {
  return s.ownSeminary ?? { patron: SEMINARY_PATRONS[0], chapel: 'simple', library: 'modest', campus: 'city', seal: { ...DEFAULT_SEAL }, stages: {}, spiritual: [], faculty: [] };
}
export const seminaryTitle = (o: OwnSeminary) => `${o.patron} Seminary`;
/** The name of where a seminarian studies: one of the seminaries elsewhere, or your own. */
export const seminaryName = (s: GameState, id: string) => (id === 'home' ? seminaryTitle(ownSeminary(s)) : SEMINARIES.find((x) => x.id === id)?.name ?? id);

const designCost = (o: OwnSeminary) =>
  (CHAPELS.find((c) => c.id === o.chapel)?.cost ?? 0) + (LIBRARIES.find((c) => c.id === o.library)?.cost ?? 0) + (CAMPUSES.find((c) => c.id === o.campus)?.cost ?? 0);

export function setDesign(s: GameState, key: string, value: string): GameState {
  const o = ownSeminary(s);
  const lists: Record<string, { id: string }[]> = { chapel: CHAPELS, library: LIBRARIES, campus: CAMPUSES };
  if (lists[key] && !lists[key].some((x) => x.id === value)) return s;
  let next: OwnSeminary = { ...o };
  if (key === 'patron') next.patron = value.trim().slice(0, 40) || o.patron;
  else if (key in lists) {
    // Once built, a change is paid for as it is made.
    if (o.paid) {
      const before = designCost(o);
      next = { ...o, [key]: value };
      const extra = Math.max(0, designCost(next) - before);
      return addLog({ ...s, ownSeminary: next, resources: { ...s.resources, treasury: s.resources.treasury - Math.round(extra * 1.25) } }, extra ? `Work at the seminary: ${formatMoney(Math.round(extra * 1.25))}.` : 'The seminary’s plans are changed.');
    }
    next = { ...o, [key]: value };
  } else if (key.startsWith('seal.')) next = { ...o, seal: { ...o.seal, [key.slice(5)]: value } };
  else return s;
  return { ...s, ownSeminary: next };
}

/** What a step needs before it can be founded. */
export function canFound(s: GameState, stage: SeminaryStage): string | null {
  const o = ownSeminary(s);
  if (o.stages[stage]) return 'Already founded.';
  const i = SEMINARY_STAGES.findIndex((x) => x.id === stage);
  if (i > 0 && o.stages[SEMINARY_STAGES[i - 1].id]?.status !== 'open') return `First open ${SEMINARY_STAGES[i - 1].label.toLowerCase()}.`;
  return null;
}

export function found(s: GameState, stage: SeminaryStage, shared = false): GameState {
  if (canFound(s, stage)) return s;
  const o = ownSeminary(s);
  const info = SEMINARY_STAGES.find((x) => x.id === stage)!;
  const cost = Math.round(info.cost * (shared ? 0.5 : 1)) + (o.paid ? 0 : designCost(o));
  const status = shared ? 'approval' : 'building';
  const ready = s.weekStart + (shared ? 12 : 0) * 7 + info.weeks * 7;
  const next: OwnSeminary = { ...o, paid: true, stages: { ...o.stages, [stage]: { status, ready, shared } } };
  return addLog(
    { ...s, ownSeminary: next, resources: { ...s.resources, treasury: s.resources.treasury - cost } },
    shared
      ? `You propose ${info.label.toLowerCase()} shared with the neighboring dioceses, and ask the Holy See’s approval (c. 237 §2). The archdiocese’s share: ${formatMoney(cost)}.`
      : `You found ${info.label.toLowerCase()} for ${seminaryTitle(o)}: ${formatMoney(cost)}. It will open in about ${Math.round(info.weeks / 4.3)} months.`,
    'good',
  );
}

// ---- Staff ----

const lay = (id: string) => LAY_INSTRUCTORS.find((x) => x.id === id);
const cleric = (s: GameState, id: string) => s.clergy.find((c) => c.id === id);
export const teaches = (c: Cleric) => c.degrees.some((d) => TEACHING_DEGREES.includes(d));

export function staffProblem(s: GameState, role: 'rector' | 'spiritual' | 'faculty', id: string): string | null {
  const l = lay(id);
  if (l) return role === 'faculty' ? null : 'The rector and spiritual directors must be priests (c. 239).';
  const c = cleric(s, id);
  if (!c || !isPriest(c) || c.status !== 'active') return 'Only a priest in active ministry.';
  if (role === 'faculty' && !teaches(c)) return 'A professor needs a licentiate or doctorate (c. 253 §1). Send him to Rome first.';
  return null;
}

export function setStaff(s: GameState, role: 'rector' | 'spiritual' | 'faculty', id: string): GameState {
  if (staffProblem(s, role, id)) return s;
  let o = ownSeminary(s);
  // One post each.
  o = { ...o, rector: o.rector === id ? undefined : o.rector, spiritual: o.spiritual.filter((x) => x !== id), faculty: o.faculty.filter((x) => x !== id) };
  if (role === 'rector') o.rector = id;
  else o = { ...o, [role]: [...o[role], id] };
  const c = cleric(s, id);
  const year = yearOf(s);
  let next: GameState = { ...s, ownSeminary: o };
  if (c) {
    const where = c.assignment.parishId ? s.parishes.find((p) => p.id === c.assignment.parishId)?.name : undefined;
    next = { ...next, clergy: next.clergy.map((x) => (x.id === id ? { ...x, assignment: { role: 'seminary', since: year }, history: [...x.history, { year, text: `${role === 'rector' ? 'Rector' : role === 'spiritual' ? 'Spiritual director' : 'Professor'} at ${seminaryTitle(o)}` }] } : x)) };
    return addLog(next, `${titleOf(c)} is named ${role === 'rector' ? 'rector' : role === 'spiritual' ? 'a spiritual director' : 'a professor'} of ${seminaryTitle(o)}${where && c.assignment.role === 'pastor' ? `; ${where} needs a pastor` : ''}.`);
  }
  return addLog(next, `${lay(id)!.name} joins the faculty of ${seminaryTitle(o)} to teach ${lay(id)!.subject.toLowerCase()}.`);
}

export function removeStaff(s: GameState, id: string): GameState {
  const o = ownSeminary(s);
  const next: OwnSeminary = { ...o, rector: o.rector === id ? undefined : o.rector, spiritual: o.spiritual.filter((x) => x !== id), faculty: o.faculty.filter((x) => x !== id) };
  const c = cleric(s, id);
  return { ...s, ownSeminary: next, clergy: c ? s.clergy.map((x) => (x.id === id ? { ...x, assignment: { role: 'none', since: yearOf(s) } } : x)) : s.clergy };
}

const activeStaff = (s: GameState, ids: string[]) => ids.filter((id) => lay(id) || cleric(s, id)?.status === 'active');

/** Whether a step that is open has the staff it needs. */
export function staffed(s: GameState, stage: SeminaryStage): { ok: boolean; missing: string[] } {
  const o = ownSeminary(s);
  const info = SEMINARY_STAGES.find((x) => x.id === stage)!;
  const missing: string[] = [];
  if (!o.rector || !cleric(s, o.rector) || cleric(s, o.rector)!.status !== 'active') missing.push('a rector');
  const sp = activeStaff(s, o.spiritual).length;
  if (sp < info.spiritual) missing.push(`${info.spiritual - sp} more spiritual director${info.spiritual - sp > 1 ? 's' : ''}`);
  const fac = activeStaff(s, o.faculty).length;
  if (fac < info.faculty) missing.push(`${info.faculty - fac} more professor${info.faculty - fac > 1 ? 's' : ''}`);
  return { ok: !missing.length, missing };
}

/** Whether men in this year of formation study at home. */
export function studiesAtHome(s: GameState, year: number): boolean {
  const o = s.ownSeminary;
  if (!o) return false;
  return SEMINARY_STAGES.some((st) => st.years.includes(year) && o.stages[st.id]?.status === 'open' && staffed(s, st.id).ok);
}

/** How good a formation it gives: the rector, the faculty, and the spiritual directors. 0.6 to 1.3. */
export function quality(s: GameState): number {
  const o = ownSeminary(s);
  const r = o.rector ? cleric(s, o.rector) : undefined;
  const rector = r ? (r.skills.pastoral + r.skills.administration) / 2 : 3;
  const fac = activeStaff(s, o.faculty).map((id) => lay(id)?.skill ?? (cleric(s, id)!.skills.preaching + cleric(s, id)!.skills.liturgy) / 2);
  const faculty = fac.length ? fac.reduce((a, b) => a + b, 0) / fac.length : 5;
  return clamp(0.4 + rector * 0.05 + faculty * 0.04 + Math.min(3, activeStaff(s, o.spiritual).length) * 0.04, 0.6, 1.3);
}

/** What a year at your seminary adds, beyond the ordinary growth of formation. */
export function homeGrowth(s: GameState): Partial<FormationDims> {
  const o = ownSeminary(s);
  const q = quality(s);
  const out: Partial<FormationDims> = {};
  for (const opt of [CHAPELS.find((c) => c.id === o.chapel), LIBRARIES.find((c) => c.id === o.library), CAMPUSES.find((c) => c.id === o.campus)]) {
    for (const [k, v] of Object.entries(opt?.adds ?? {})) out[k as keyof FormationDims] = (out[k as keyof FormationDims] ?? 0) + (v ?? 0) * q;
  }
  return out;
}

/** The weekly cost of your seminary: upkeep, lay salaries, priests in Rome; less the neighbors' tuition. */
export function ownSeminaryCost(s: GameState): number {
  const o = s.ownSeminary;
  let cost = s.clergy.filter((c) => c.leave?.kind === 'studies').length * ROME_COST;
  if (!o) return cost;
  for (const st of SEMINARY_STAGES) {
    const x = o.stages[st.id];
    if (x?.status !== 'open') continue;
    cost += st.upkeep * (x.shared ? 0.5 : 1);
    if (x.shared) cost -= NEIGHBOR_MEN[st.id] * SHARED_TUITION;
  }
  cost += activeStaff(s, o.faculty).reduce((n, id) => n + (lay(id)?.salary ?? 0), 0);
  return Math.round(cost);
}

/** A seminary at home draws vocations. */
export const seminaryDraw = (s: GameState) => (s.ownSeminary && Object.values(s.ownSeminary.stages).some((x) => x?.status === 'open') ? 1.2 : 1);

// ---- Priests to Rome ----

export function sendToRome(s: GameState, id: string, degree: string): GameState {
  const c = cleric(s, id);
  if (!c || !isPriest(c) || c.status !== 'active' || !ROME_DEGREES.some((d) => d.id === degree) || c.degrees.includes(degree)) return s;
  const year = yearOf(s);
  const next: GameState = {
    ...s,
    clergy: s.clergy.map((x) => (x.id === id ? { ...x, status: 'leave', studying: degree, leave: { until: s.weekStart + 104 * 7, kind: 'studies' }, history: [...x.history, { year, text: `Sent to Rome to study for the ${degree}` }] } : x)),
  };
  return addLog(next, `You send ${titleOf(c)} to Rome for two years, to earn the ${degree} (${formatMoney(ROME_COST)} a week).${c.assignment.role === 'pastor' ? ' His parish needs a pastor meanwhile.' : ''}`);
}

// ---- Each week ----

export function advanceOwnSeminary(state: GameState): GameState {
  const o = state.ownSeminary;
  if (!o) return state;
  let s = state;
  const stages = { ...o.stages };
  for (const st of SEMINARY_STAGES) {
    const x = stages[st.id];
    if (!x) continue;
    if (x.status === 'approval' && s.weekStart >= x.ready - st.weeks * 7) {
      stages[st.id] = { ...x, status: 'building' };
      s = addLog(s, `The Holy See approves ${st.label.toLowerCase()} shared with the neighboring dioceses (c. 237 §2). Building begins.`, 'good');
    } else if (x.status === 'building' && s.weekStart >= x.ready) {
      stages[st.id] = { ...x, status: 'open' };
      const ok = staffed({ ...s, ownSeminary: { ...o, stages } }, st.id);
      s = addLog(s, `${seminaryTitle(o)}: ${st.label.toLowerCase()} is built and blessed.${ok.ok ? ' Its first men arrive in August.' : ` It needs ${ok.missing.join(', ')} before men can study there.`}`, 'good');
    }
  }
  return { ...s, ownSeminary: { ...o, stages } };
}
