import { advancePredecessor } from './tomb';
import { advanceResignation } from './resignation';
import { advanceConclave } from './conclave';
import { advanceRomeDuties } from './romeDuties';
import { announceChanges } from './announce';
import { advanceCardinal, cardinalWeek } from './cardinal';
import { advanceActive } from './active';
import { activeWeek } from './activeFx';
import { advanceReligious, religiousWeek } from './religious';
import { advanceRites } from './rites';
import { advanceConfession } from './confession';
import { advanceLetters } from './letters';
import { advanceDuties } from './scenes';
import { advanceSynod, lawFx } from './synod';
import { modeOf } from './delegation';
import { advanceProvince, provinceWeek } from './province';
import { advanceInstitutions, institutionsWeek, schoolAttendance } from './institutions';
import { advanceParishes, assessmentFx, HALL_RENT } from './parishes';
import { careForParishes } from './parishCare';
import { pastoralDrift } from './councils';
import type { AdvanceMode, GameState, Parish, WeekReport } from '../types';
import { randomRange } from './rng';
import { addLog, clamp } from './log';
import { notableDays, weekDays, weekHasNotableDay } from './time';
import { deliverCommissions } from './vestmentDesign';
import { advanceProject } from './cathedralProject';
import { advanceLife, lifeWeek } from './cathedralLife';
import { advanceGrowth } from './cathedralGrowth';
import { advanceClergy } from './clergy';
import { advancePersonnel, parishEffect } from './assignments';
import { curiaSalaries, expenseFactor, overheadFactor, tribunalEngagement } from './curia';
import { advanceHonors } from './honors';
import { advanceSeminary, seminaryCosts } from './seminary';
import { advanceClergyLife } from './clergyLife';
import { advanceArchbishop } from './archbishop';
import { archbishopFx, languageBonus } from './archbishopEffects';
import { advanceEvents, eventDef } from './events';
import './calendarEvents';
import { advanceCrises } from './crisisEvents';
import './adminCrises';
import './doctrineCrises';
import './formation';
import './diaconate';
import './latinMass';
import { advanceRoutine } from './routineEvents';
import { advanceAbuse } from './abuseEvents';
import { applyDelegation } from './delegation';
import { advanceOwnSeminary, ownSeminaryCost } from './ownSeminary';
import { advanceDiaconateWeek, diaconateCost } from './diaconate';
import { advanceLatinMass } from './latinMass';

// Tuning constants. The treasury is the consolidated finances of the archdiocese and its parishes.
export const WEEKS_PER_MONTH = 4.33;
const GIVING_PER_ATTENDING_FAMILY = 30; // dollars per week
const CHANCERY_OVERHEAD_PER_WEEK = 4_600;
// Parish running costs, less the clergy's pay, which is counted on its own (5f).
const PARISH_BASE_PER_MONTH = 6_000;
const FAITH_BASELINE = 45; // faith drifts toward this without effort
const ENGAGEMENT_BASELINE = 40;
const DRIFT_PER_WEEK = 0.007;

export function weeklyCollection(p: Parish): number {
  return Math.round(p.families * (p.attendance / 100) * GIVING_PER_ATTENDING_FAMILY);
}

export function weeklyOperatingCost(p: Parish): number {
  return Math.round((PARISH_BASE_PER_MONTH + p.families * 20 + (100 - p.condition) * 120) / WEEKS_PER_MONTH);
}

function targetAttendance(p: Parish, faith: number, engagement: number): number {
  return 5 + faith * 0.2 + engagement * 0.15 + (p.condition - 50) * 0.05;
}

/**
 * Crowds swell for Christmas and Easter (and, less, for holy days of obligation),
 * and so does the collection.
 */
function collectionMultiplier(weekStart: number): number {
  let m = 1;
  for (const d of weekDays(weekStart)) {
    if (d.id === 'easter' || d.id === 'nativity') m += 0.6;
    else if (d.holyDayOfObligation && d.weekday !== 0) m += 0.15;
  }
  return m;
}

/** Plays out the current week and starts the next one. */
export function advanceWeek(state: GameState): { state: GameState; income: number; expenses: number; clergy: number } {
  let seed = state.rngSeed;
  const roll = (min: number, max: number): number => {
    const [v, next] = randomRange(seed, min, max);
    seed = next;
    return v;
  };

  const { faith, engagement } = state.resources;
  // What the Archbishop himself brings (5g-3).
  const fx = archbishopFx(state);
  let income = Math.round(
    state.parishes.reduce((sum, p) => sum + weeklyCollection(p) * parishEffect(state, p).collection, 0) * collectionMultiplier(state.weekStart) * (state.see?.giving ?? 1) * assessmentFx(state).income,
  );
  // The curia: the Moderator trims the chancery's overhead, the Finance Officer all expenses; lay officers are paid.
  let expenses = Math.round(
    (state.parishes.reduce((sum, p) => sum + weeklyOperatingCost(p), 0) * (state.see?.costs ?? 1) + CHANCERY_OVERHEAD_PER_WEEK * overheadFactor(state)) * expenseFactor(state) * fx.expenses,
  ) + state.parishes.filter((p) => p.hall).length * HALL_RENT + curiaSalaries(state) + seminaryCosts(state) + ownSeminaryCost(state) + diaconateCost(state);

  // Schools, Catholic Charities, the cemeteries, and health care (9c).
  const inst = institutionsWeek(state);
  income += inst.income + religiousWeek(state).income - activeWeek(state).cost;
  expenses += inst.expenses + provinceWeek(state).expenses;
  // The archdiocese's particular laws (9e).
  const law = lawFx(state);
  income = Math.round(income * law.income * cardinalWeek(state).giving);
  expenses += law.expenses;
  let next: GameState = state;

  const parishes = state.parishes.map((p) => {
    // A dedicated cathedral draws people to its own parish.
    const bonus = p.id === 'cathedral' && state.cathedral.stage === 'dedicated' ? lifeWeek(state).attendance : 0;
    // What its clergy do for it (5b).
    const pfx = parishEffect(state, p);
    const target = targetAttendance(p, faith, engagement) + bonus + schoolAttendance(state, p.id) + law.attendance + pfx.attendance + languageBonus(state, p) + (p.id === 'cathedral' ? fx.cathedral : 0)
      + fx.attendance + (state.see?.attendanceBias ?? 0);
    const attendance = clamp(p.attendance + (target - p.attendance) * 0.025 + roll(-0.25, 0.25), 2, 60);
    // A higher assessment leaves the parishes less for their own upkeep (9b).
    const condition = clamp(p.condition - roll(0.1, 0.45) * pfx.decay * fx.decay * assessmentFx(state).decay, 0, 100);
    const growth = (engagement - 50) / 17_000 + roll(-0.001, 0.001);
    const families = p.church ? 0 : Math.max(50, Math.round(p.families * (1 + growth)));
    return { ...p, attendance: Math.round(attendance * 10) / 10, condition: Math.round(condition * 10) / 10, families };
  });

  for (const p of parishes) {
    const before = state.parishes.find((q) => q.id === p.id);
    if (before && before.condition >= 30 && p.condition < 30) {
      next = addLog(next, `${p.name} is in poor repair. The roof is leaking.`, 'bad');
    }
  }

  const clergyEngagement = state.parishes.reduce((sum, p) => sum + parishEffect(state, p).engagement, 0) + tribunalEngagement(state) + fx.tribunal + pastoralDrift(state) + assessmentFx(state).engagement + inst.engagement + law.engagement + religiousWeek(state).engagement + activeWeek(state).engagement + cardinalWeek(state).engagement;
  const resources = {
    faith: Math.round(clamp(faith + (FAITH_BASELINE + fx.faith - faith) * DRIFT_PER_WEEK + inst.faith + law.faith + religiousWeek(state).faith + activeWeek(state).faith + roll(-0.25, 0.25), 0, 100) * 10) / 10,
    engagement: Math.round(
      clamp(engagement + (ENGAGEMENT_BASELINE + fx.engagement - engagement) * DRIFT_PER_WEEK + clergyEngagement + roll(-0.25, 0.25), 0, 100) * 10,
    ) / 10,
    treasury: state.resources.treasury + income - expenses,
  };

  if (state.resources.treasury >= 0 && resources.treasury < 0) {
    next = addLog(next, 'The archdiocese is in debt. The finance council is alarmed.', 'bad');
  }

  next = { ...next, parishes, resources, weekStart: state.weekStart + 7, actionsUsed: 0, rngSeed: seed };

  next = deliverCommissions(next);
  next = advanceProject(next);
  next = advanceGrowth(next);
  next = advanceClergy(next);
  next = advancePersonnel(next);
  next = advanceSeminary(next);
  next = advanceOwnSeminary(next);
  next = advanceDiaconateWeek(next);
  next = advanceLatinMass(next);
  next = advanceHonors(next);
  next = advanceArchbishop(next);
  next = advanceEvents(next);
  next = advanceCrises(next);
  next = advanceRoutine(next);
  next = advanceParishes(next);
  next = advanceInstitutions(next);
  next = advanceProvince(next);
  next = advanceSynod(next, modeOf(next, 'synod') === 'delegate');
  next = advanceDuties(next);
  next = advanceLetters(next);
  next = advanceConfession(next);
  next = advanceRites(next);
  next = advanceReligious(next);
  next = advanceActive(next);
  next = advanceCardinal(next);
  next = advanceRomeDuties(next);
  next = advanceConclave(next);
  next = advanceResignation(next);
  next = advancePredecessor(next);
  next = advanceAbuse(next);
  next = applyDelegation(next);
  const clergyLife = advanceClergyLife(next);
  next = clergyLife.state;
  next = { ...next, resources: { ...next.resources, treasury: next.resources.treasury - clergyLife.cost } };
  expenses += clergyLife.cost;
  const life = advanceLife(next);
  next = life.state;
  income += life.income;
  expenses += life.expenses;

  const notable = notableDays(next.weekStart);
  const sunday = weekDays(next.weekStart)[0];
  next = addLog(
    next,
    `${sunday.title}.` + (notable.length ? ` This week: ${notable.map((d) => d.title).join('; ')}.` : ''),
  );
  return { state: next, income, expenses, clergy: clergyLife.cost };
}

const MAX_WEEKS: Record<AdvanceMode, number> = { week: 1, month: 4, feast: 26 };

/** Advances one or more weeks. Multi-week skips stop at the first week with a major celebration. */
export function advance(state: GameState, mode: AdvanceMode): GameState {
  let s = state;
  const report: WeekReport = { weeks: 0, income: 0, expenses: 0, clergy: 0 };
  for (let i = 0; i < MAX_WEEKS[mode]; i++) {
    // The curia takes the parish decisions you left, if you handed them to it (9b).
    s = careForParishes(s);
    const before = s;
    const r = advanceWeek(s);
    s = announceChanges(before, r.state);
    report.weeks++;
    report.income += r.income;
    report.expenses += r.expenses;
    report.clergy! += r.clergy;
    // A skip also stops when something about one of the clergy needs your decision.
    const fresh = (s.matters ?? []).some((m) => m.week === s.weekStart) || (s.events ?? []).some((e) => e.week === s.weekStart && eventDef(e.kind)?.category !== 'routine');
    // And when something big has happened.
    const big = (s.announcements ?? []).length > (before.announcements ?? []).length;
    if (mode !== 'week' && (weekHasNotableDay(s.weekStart) || fresh || big)) break;
  }
  return { ...s, lastReport: report };
}
