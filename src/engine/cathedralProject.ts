import { riskOf, seekConsent, trustFactor } from './councils';
import type { CathedralProject, GameState, ProjectDecision } from '../types';
import { CATHEDRAL_SLOTS, DEFAULT_CATHEDRAL } from '../data/cathedral/options';
import { cathedralName, estimate } from './cathedral';
import { newLife } from './cathedralLife';
import { testFinishAddition } from './cathedralGrowth';
import { petitionWeeksSaved } from './curia';
import { setCathedralDedication, setSeeProper } from '../data/calendar/archdiocese';
import { toYMD } from './calendar/dates';
import { shortDate, weekDays } from './time';
import { addLog, clamp, formatMoney } from './log';
import { randomRange } from './rng';

// Building the new cathedral, from the councils' consent to the last phase of construction. The money for it
// is kept apart from the treasury in a building fund: gifts given for a purpose may be used only for that
// purpose (c. 1267 §3). Dedication is part 4e.

/** The phases of construction, each with its share of the cost and of the time. */
export const PHASES = [
  { id: 'foundations', label: 'Site, excavation, and foundations', cost: 0.12, time: 0.12 },
  { id: 'walls', label: 'Walls, piers, and crypt', cost: 0.32, time: 0.3 },
  { id: 'roof', label: 'Vaults and roof', cost: 0.16, time: 0.16 },
  { id: 'towers', label: 'Towers and facade', cost: 0.12, time: 0.13 },
  { id: 'interior', label: 'Interior and sanctuary', cost: 0.14, time: 0.12 },
  { id: 'windows', label: 'Windows and chapels', cost: 0.1, time: 0.1 },
  { id: 'finishing', label: 'Furnishings, residence, and grounds', cost: 0.04, time: 0.07 },
] as const;

/** Weeks the permits take, by site: a historic district, a downtown block, open land, a hillside review. */
const PERMIT_WEEKS: Record<string, number> = { 'pro-cathedral': 22, downtown: 26, donated: 16, hill: 30 };
/** Pledges are paid over five years; about 7% are never fulfilled. */
const PLEDGE_WEEKS = 260;
const PLEDGE_FULFILLED = 0.93;
/** Campaign counsel and costs, taken from what is received. */
const CAMPAIGN_COST = 0.05;
/** Share of the cost that must be in hand or pledged before ground is broken. */
export const GROUNDBREAKING_SHARE = 0.3;
/** Borrowing above this needs the permission of the Holy See (c. 1292 §2, c. 1295). The game's figure. */
export const HOLY_SEE_LIMIT = 10_000_000;
const LOAN_RATE = 0.06;

export function newProject(design = DEFAULT_CATHEDRAL): CathedralProject {
  return {
    stage: 'design',
    design: { ...design },
    fund: { balance: 0, pledged: 0, received: 0, loan: 0 },
    campaignsHeld: 0,
    phase: 0,
    phaseSpent: 0,
    spent: 0,
    costAdjust: 0,
    named: [],
    eventsSeen: [],
    nextEvent: 0,
  };
}

/** Fills in what older saves lack. */
export function normalizeProject(p: Partial<CathedralProject> | undefined): CathedralProject {
  const base = newProject();
  return { ...base, ...p, design: { ...DEFAULT_CATHEDRAL, ...p?.design }, fund: { ...base.fund, ...p?.fund } };
}

export function totalFamilies(state: GameState): number {
  return state.parishes.reduce((s, p) => s + p.families, 0);
}

/** What a capital campaign would raise in pledges now. */
export function campaignPotential(state: GameState): number {
  const { faith, engagement } = state.resources;
  const beauty = estimate(state.cathedral.design).beauty;
  const again = state.cathedral.campaignsHeld > 0 ? 0.7 : 1;
  // Benefactors give more readily where an independent Finance Council watches the money (9a).
  return Math.round(
    (totalFamilies(state) * 5_000 * (0.5 + engagement / 100) * (0.5 + faith / 100) * (1 + (beauty - 5) * 0.05) * again * trustFactor(state)) / 100_000,
  ) * 100_000;
}

/** What the councils expect can be raised over the years of construction: a campaign and benefactors. */
export function fundingCapacity(state: GameState, years: number): number {
  return state.cathedral.fund.balance + state.cathedral.fund.pledged + campaignPotential(state) * 1.7 + 10_000_000 * years;
}

/** The budget (the cost agreed at consent, plus overruns) and the time, in weeks, of each phase. */
export function phasePlan(p: CathedralProject) {
  const budget = (p.budget ?? 0) + p.costAdjust;
  const weeks = Math.round((p.years ?? 5) * 52);
  return PHASES.map((ph) => ({ ...ph, amount: Math.round(budget * ph.cost), weeks: Math.max(4, Math.round(weeks * ph.time)) }));
}

/** How far along the building is, 0-1. */
export function progress(p: CathedralProject): number {
  if (p.stage === 'complete') return 1;
  if (p.stage !== 'building') return 0;
  const plan = phasePlan(p);
  const done = plan.slice(0, p.phase).reduce((s, ph) => s + ph.cost, 0);
  const cur = plan[p.phase];
  return done + (cur ? cur.cost * Math.min(1, p.phaseSpent / Math.max(1, cur.amount)) : 0);
}

/** Money in hand and pledged toward the budget, for the rule before groundbreaking. */
export function securedShare(p: CathedralProject): number {
  return p.budget ? (p.fund.balance + p.fund.pledged) / (p.budget + p.costAdjust) : 0;
}

const log = (s: GameState, text: string, tone: 'good' | 'bad' | 'neutral' = 'neutral') => addLog(s, text, tone);
const withProject = (s: GameState, p: Partial<CathedralProject>): GameState => ({ ...s, cathedral: { ...s.cathedral, ...p } });
const withFund = (s: GameState, f: Partial<CathedralProject['fund']>): GameState =>
  withProject(s, { fund: { ...s.cathedral.fund, ...f } });

// ---- What the archbishop does ----

/** Asks the Finance Council and the College of Consultors for their consent. The design is fixed meanwhile. */
export function seekConsents(state: GameState): GameState {
  const p = state.cathedral;
  if (p.stage !== 'design') return state;
  const e = estimate(p.design);
  if (e.problems.length) return log(state, `The councils cannot consider a design with problems: ${e.problems[0]}`, 'bad');
  const s = withProject(state, { stage: 'consents', budget: e.cost, years: e.years, consentWeek: state.weekStart + 28, refusal: undefined });
  return log(s, `The design for the new cathedral (${formatMoney(e.cost)}) goes to the Finance Council and the College of Consultors, who meet within the month.`);
}

/** Before ground is broken the design can be reopened; the consents and permits lapse. */
export function reopenDesign(state: GameState): GameState {
  const p = state.cathedral;
  if (!['consents', 'permits', 'ready'].includes(p.stage)) return state;
  const s = withProject(state, { stage: 'design', consentWeek: undefined, permitWeek: undefined, costAdjust: 0 });
  return log(s, 'The design is reopened. Any change must go back to the councils, and the permits must be sought again.');
}

export function launchCampaign(state: GameState, tithe: boolean): GameState {
  const p = state.cathedral;
  if (!['permits', 'ready', 'building', 'dedicated'].includes(p.stage) || p.campaign) return state;
  const total = campaignPotential(state);
  let s = withProject(state, {
    campaign: { started: state.weekStart, total, paid: 0, tithe },
    campaignsHeld: p.campaignsHeld + 1,
    nextEvent: Math.min(p.nextEvent || Infinity, state.weekStart + 7 * 6),
  });
  s = withFund(s, { pledged: s.cathedral.fund.pledged + Math.round(total * PLEDGE_FULFILLED) });
  s = { ...s, resources: { ...s.resources, engagement: clamp(s.resources.engagement - 4, 0, 100), faith: clamp(s.resources.faith + (tithe ? 1 : 0), 0, 100) } };
  return log(
    s,
    `The capital campaign for the new cathedral opens in every parish: ${formatMoney(total)} pledged, to be paid over five years.` +
      (tithe ? ' A tenth of every gift goes to Catholic Charities and the poor.' : ''),
    'good',
  );
}

/** Gives money from the archdiocese's treasury to the building fund. It cannot come back. */
export function transferToFund(state: GameState, amount: number): GameState {
  const a = Math.min(amount, Math.max(0, state.resources.treasury));
  if (a <= 0 || state.cathedral.stage === 'design') return state;
  const s = withFund({ ...state, resources: { ...state.resources, treasury: state.resources.treasury - a } }, { balance: state.cathedral.fund.balance + a });
  return log(s, `${formatMoney(a)} from the treasury given to the cathedral building fund.`);
}

/** A loan against the pledges still to come, so that work need not wait for them. */
export function takeLoan(state: GameState, amount: number): GameState {
  const p = state.cathedral;
  const room = Math.max(0, p.fund.pledged - p.fund.loan - (p.loanPending?.amount ?? 0));
  if (!['ready', 'building'].includes(p.stage) || amount > room || amount <= 0 || p.loanPending) return state;
  // The councils weigh the debt against the pledges still to come (c. 1277; 9a).
  const vote = seekConsent(state, `loan-${p.fund.loan}-${amount}`, riskOf(p.fund.loan + amount, p.fund.pledged * 0.9));
  if (!vote.passed) return log(state, `The Finance Council and the College of Consultors will not consent to borrowing ${formatMoney(amount)} (${vote.summary}).`, 'bad');
  if (p.fund.loan + amount > HOLY_SEE_LIMIT) {
    const s = withProject(state, { loanPending: { amount, week: state.weekStart + 7 * 12 } });
    return log(s, `The councils consent to borrowing ${formatMoney(amount)}. Because the debt would pass the limit set by the bishops’ conference, the request goes to the Holy See for permission (c. 1292 §2).`);
  }
  const s = withFund(state, { balance: p.fund.balance + amount, loan: p.fund.loan + amount });
  return log(s, `With the consent of the Finance Council and the College of Consultors (${vote.summary}), the archdiocese borrows ${formatMoney(amount)} against the campaign pledges.`);
}

export function breakGround(state: GameState): GameState {
  const p = state.cathedral;
  if (p.stage !== 'ready' || securedShare(p) < GROUNDBREAKING_SHARE) return state;
  const s = withProject(state, { stage: 'building', started: state.weekStart, phase: 0, phaseSpent: 0, nextEvent: state.weekStart + 7 * 8 });
  const d = p.design;
  const stone = CATHEDRAL_SLOTS.cornerstone.options.find((o) => o.id === d.cornerstone)?.label.toLowerCase() ?? 'a stone';
  const words = d.inscription === 'cornerstone' ? '“Ipso summo angulari lapide Christo Iesu”' : d.inscription === 'nisi' ? '“Nisi Dominus aedificaverit domum”' : 'the title, your name, and the year';
  return log(
    s,
    `You bless the site of the new cathedral and lay its foundation stone (Order of the Dedication of a Church, ch. 1): ${stone}, inscribed with ${words}, sprinkled with holy water and set in place${d.capsule === 'capsule' ? ' over a time capsule' : ''}. The work begins: ${PHASES[0].label.toLowerCase()}.`,
    'good',
  );
}

// ---- Dedication ----

/** Sundays on which a church may not be dedicated (Order of the Dedication of a Church, ch. 2, no. 7). */
const NO_DEDICATION = ['easter', 'pentecost', 'palm-sunday', 'ascension', 'epiphany', 'nativity'];
/** Weeks the Holy See's decree takes, and the answer to a petition for a minor basilica. */
const DECREE_WEEKS = 10;
const BASILICA_WEEKS = 26;

/** The Sundays (weeks) open for the dedication: at least four weeks away, over the next half year. */
export function dedicationSundays(state: GameState): number[] {
  const out: number[] = [];
  for (let w = 4; w <= 30; w++) {
    const week = state.weekStart + w * 7;
    const sunday = weekDays(week)[0];
    if (!NO_DEDICATION.includes(sunday.id) && sunday.kind !== 'TRIDUUM') out.push(week);
  }
  return out;
}

/** Asks the Holy See to make the new church the cathedral of the archdiocese in place of the old. */
export function requestDecree(state: GameState): GameState {
  const p = state.cathedral;
  if (p.stage !== 'complete' || p.decreeWeek !== undefined) return state;
  const s = withProject(state, { decreeWeek: state.weekStart + (DECREE_WEEKS - petitionWeeksSaved(state)) * 7 });
  return log(s, 'You ask the Holy See to transfer the see’s cathedral to the new church. The Dicastery for Bishops will answer by decree.');
}

export function scheduleDedication(state: GameState, week: number): GameState {
  const p = state.cathedral;
  if (p.stage !== 'complete' || !p.decree || !dedicationSundays(state).includes(week)) return state;
  const s = withProject(state, { dedicationWeek: week });
  return log(s, `The dedication of the new cathedral is set for ${weekDays(week)[0].title} (${shortDate(week)}). Invitations go to the bishops of the province, the clergy, and every parish.`);
}

/** The Rite of Dedication: the new church becomes the cathedral; the old one a parish church again. */
function dedicate(state: GameState): GameState {
  const p = state.cathedral;
  const d = p.design;
  const name = cathedralName(d);
  const relics = CATHEDRAL_SLOTS.relics.options.find((o) => o.id === d.relics);
  const music = CATHEDRAL_SLOTS.dedicationMusic.options.find((o) => o.id === d.dedicationMusic)?.label.toLowerCase();
  // A parish cathedral keeps most of the old parish's families; a cathedral that is not a parish keeps none, and the
  // old church, again a parish, has them all. Its rector is then the rector of a church (c. 556-563).
  const church = !!p.notParish;
  const share = church ? 0 : 0.6;
  const old = state.parishes.find((x) => x.id === 'cathedral');
  const parishes = old
    ? [
        ...state.parishes.map((x) =>
          x.id === 'cathedral'
            ? { ...x, name, families: Math.round(x.families * share), condition: 100, attendance: Math.min(60, x.attendance + 6), ...(church ? { church: true, language: undefined } : {}) }
            : x,
        ),
        { id: 'immaculate-conception', name: oldChurchName(state), families: Math.round(old.families * (1 - share)), attendance: old.attendance, condition: old.condition },
      ]
    : state.parishes;
  let s: GameState = {
    ...withProject(state, { stage: 'dedicated', dedicated: state.weekStart, dedicationWeek: undefined, life: newLife() }),
    parishes,
    resources: { ...state.resources, faith: clamp(state.resources.faith + 5, 0, 100), engagement: clamp(state.resources.engagement + 6, 0, 100) },
  };
  syncCalendar(s);
  // The rite itself awaits you (12d).
  s = { ...s, duties: { ...s.duties, pendingRite: { kind: 'dedication', week: s.weekStart, relics: !!relics && relics.id !== 'none' } } };
  s = log(
    s,
    `You dedicate the new ${name}. ${relics && relics.id !== 'none' ? `${relics.label} are placed beneath the altar. ` : ''}You anoint the altar and the walls with sacred chrism, incense rises from the altar, the church is lit, and you celebrate the first Mass at the new altar, to ${music}. For the first time you sit in the cathedra of the new cathedral. The old church is again ${oldChurchName(state)}.`,
    'good',
  );
  s = log(s, `The anniversary of the dedication enters the calendar of the archdiocese: a Solemnity in the cathedral, a Feast in every other church.`);
  if (church) s = log(s, `The new cathedral is not a parish: its families now belong to ${oldChurchName(state)}. The cathedral lives on its visitors, its shop, and its endowment; its rector serves at your pleasure (c. 556–563).`);
  return log(s, `${oldChurchName(state)} has no pastor of its own now. Name one in the Clergy tab, under Assignments: at once, or for July 1.`, 'bad');
}

/** What a minor basilica needs, and whether the cathedral has it (Domus Ecclesiae, 1989). */
export function basilicaChecks(state: GameState): { label: string; ok: boolean }[] {
  const p = state.cathedral;
  const e = estimate(p.design);
  return [
    { label: 'Dedicated, and at least a year in use', ok: p.stage === 'dedicated' && !!p.dedicated && state.weekStart - p.dedicated >= 52 * 7 },
    { label: 'A building of artistic and historic worth (Beauty 7 or more)', ok: e.beauty >= 7 },
    { label: 'A pipe organ and a choir for the liturgy', ok: p.design.organ !== 'digital' },
    { label: 'A living liturgical life among the faithful (Faith 55 or more)', ok: state.resources.faith >= 55 },
  ];
}

export function petitionBasilica(state: GameState): GameState {
  const p = state.cathedral;
  if (p.stage !== 'dedicated' || p.basilica || p.basilicaWeek !== undefined || basilicaChecks(state).some((c) => !c.ok)) return state;
  const s = withProject(state, { basilicaWeek: state.weekStart + (BASILICA_WEEKS - petitionWeeksSaved(state)) * 7, basilicaRefusal: undefined });
  return log(s, 'With the consent of the bishops’ conference, you petition the Dicastery for Divine Worship to grant the cathedral the title of minor basilica.');
}

/** The cathedral parish takes the cathedral's name (with "Basilica" once it is one). */
function renameCathedralParish(s: GameState): GameState {
  const name = cathedralName(s.cathedral.design, s.cathedral.basilica);
  return { ...s, parishes: s.parishes.map((x) => (x.id === 'cathedral' ? { ...x, name } : x)) };
}

/** The archdiocese's calendar follows the cathedral: the anniversary of its dedication. */
/** The old church, once the new cathedral is dedicated: "Immaculate Conception Parish", "Saint Patrick Parish". */
export function oldChurchName(state: GameState): string {
  const t = (state.see?.proCathedral ?? 'the Immaculate Conception').replace(/^the /, '');
  return `${t.charAt(0).toUpperCase()}${t.slice(1)} Parish`;
}

export function syncCalendar(state: GameState): void {
  setSeeProper(state.see ? { patron: state.see.patron, proCathedral: state.see.proCathedral, dedication: state.see.dedication } : null);
  const p = state.cathedral;
  if (p.stage === 'dedicated' && p.dedicated !== undefined) {
    const { month, day } = toYMD(p.dedicated);
    setCathedralDedication({ month, day, name: cathedralName(p.design, p.basilica) });
  } else setCathedralDedication(null);
}

// ---- Events that need a decision ----

const SURNAMES = ['Doyle', 'Moreno', 'Kowalski', 'Nguyen', 'Brennan', 'Ruiz', 'Schneider', 'Fitzgerald', 'Okafor', 'Delgado', 'Marchetti', 'Byrne', 'Santos', 'Novak', 'Callahan', 'Reyes'];

/** What a naming gift can name, from what the design includes. */
function nameables(p: CathedralProject): string[] {
  const d = p.design;
  const list: string[] = [];
  if (d.chapels !== 'none') list.push('the Lady Chapel', 'the Blessed Sacrament Chapel');
  if (d.rose === 'yes') list.push('the rose window');
  if (d.fontPlace === 'separate' || d.fontPlace === 'chapel') list.push('the baptistery');
  if (d.forecourt === 'cloister') list.push('the cloister');
  if (d.forecourt === 'plaza' || d.forecourt === 'atrium') list.push(`the ${d.forecourt}`);
  if (d.crypt === 'church') list.push('the crypt church');
  list.push('the great organ', 'a bell in the tower', 'the window over the sanctuary', 'the Stations of the Cross');
  const free = list.filter((n) => !p.named.some((x) => x.includes(n)));
  // When every part is named, a window in the nave still can be: there are many.
  return free.length ? free : ['a window in the nave'];
}

interface EventOption {
  label: string;
  /** What it does, shown on the button. */
  effect: string;
  apply: (s: GameState, dec: ProjectDecision) => GameState;
}

interface ProjectEvent {
  id: string;
  /** Whether it may happen now. */
  when: (s: GameState) => boolean;
  /** Happens only once. */
  once?: boolean;
  make: (s: GameState, roll: (a: number, b: number) => number) => ProjectDecision;
  title: (d: ProjectDecision) => string;
  text: (d: ProjectDecision, s: GameState) => string;
  options: (d: ProjectDecision, s: GameState) => EventOption[];
}

const addFund = (s: GameState, a: number) => withFund(s, { balance: s.cathedral.fund.balance + a, received: s.cathedral.fund.received + a });
const delay = (s: GameState, weeks: number) => {
  const p = s.cathedral;
  if (p.stage === 'permits' && p.permitWeek) return withProject(s, { permitWeek: p.permitWeek + weeks * 7 });
  return withProject(s, { pausedUntil: Math.max(p.pausedUntil ?? 0, s.weekStart) + weeks * 7 });
};
const overrun = (s: GameState, amount: number) => withProject(s, { costAdjust: s.cathedral.costAdjust + amount });
const res = (s: GameState, faith: number, engagement: number) => ({
  ...s,
  resources: { ...s.resources, faith: clamp(s.resources.faith + faith, 0, 100), engagement: clamp(s.resources.engagement + engagement, 0, 100) },
});
/** The cost the councils agreed to (overruns are figured on this, so they do not compound). */
const budgetOf = (s: GameState) => s.cathedral.budget ?? 0;
const pick = <T,>(list: readonly T[], r: number): T => list[Math.min(list.length - 1, Math.floor(r * list.length))];

export const PROJECT_EVENTS: ProjectEvent[] = [
  {
    id: 'benefactor',
    when: (s) => !!s.cathedral.campaign || s.cathedral.stage === 'building',
    make: (s, roll) => {
      const amounts = [1_000_000, 2_000_000, 3_000_000, 5_000_000, 8_000_000, 12_000_000, 25_000_000];
      const beauty = estimate(s.cathedral.design).beauty;
      const amount = amounts[Math.min(amounts.length - 1, Math.floor(roll(0, 4.2) + Math.max(0, beauty - 6)))];
      return { event: 'benefactor', amount, name: pick(SURNAMES, roll(0, 1)), thing: pick(nameables(s.cathedral), roll(0, 1)) };
    },
    title: (d) => `The ${d.name} family offers a gift`,
    text: (d) =>
      `The ${d.name} family offer ${formatMoney(d.amount!)} toward the new cathedral, and ask that ${d.thing} bear their name. Naming gifts are common in American church building; the name goes on a plaque, not on the dedication.`,
    options: (d) => [
      {
        label: `Accept: “the ${d.name} Family ${d.thing!.replace(/^the |^a /, '').replace(/^./, (c) => c.toUpperCase())}”`,
        effect: `+${formatMoney(d.amount!)} to the building fund`,
        apply: (s) => log(withProject(addFund(s, d.amount!), { named: [...s.cathedral.named, `${d.thing} (the ${d.name} family)`] }), `The ${d.name} family give ${formatMoney(d.amount!)}; ${d.thing} will bear their name.`, 'good'),
      },
      {
        label: 'Ask them to give without the name',
        effect: `About +${formatMoney(Math.round(d.amount! * 0.5))}; Faith +1`,
        apply: (s) => log(res(addFund(s, Math.round(d.amount! * 0.5)), 1, 0), `The ${d.name} family give ${formatMoney(Math.round(d.amount! * 0.5))} without asking for their name.`, 'good'),
      },
    ],
  },
  {
    id: 'likeness',
    once: true,
    when: (s) => !!s.cathedral.campaign,
    make: (_s, roll) => ({ event: 'likeness', amount: 15_000_000, name: pick(SURNAMES, roll(0, 1)) }),
    title: () => 'A benefactor wants to be a saint in glass',
    text: (d) =>
      `A wealthy developer, Mr. ${d.name}, offers ${formatMoney(d.amount!)} if his own face is given to Saint Joseph in the great window over the sanctuary. Sacred images must be worthy and serve devotion (SC 122-125). Medieval glass often shows the donor, but kneeling at the foot of the window, as a donor.`,
    options: (d) => [
      { label: 'Decline', effect: 'Faith +1', apply: (s) => log(res(s, 1, 0), `Mr. ${d.name}’s offer is declined with thanks.`) },
      {
        label: 'Offer a kneeling donor portrait at the foot of a window',
        effect: `+${formatMoney(Math.round(d.amount! * 0.6))}`,
        apply: (s) => log(addFund(s, Math.round(d.amount! * 0.6)), `Mr. ${d.name} agrees to be shown kneeling at the foot of a window, as donors were at Chartres, and gives ${formatMoney(Math.round(d.amount! * 0.6))}.`, 'good'),
      },
      { label: 'Accept his terms', effect: `+${formatMoney(d.amount!)}; Faith −4; Engagement −3`, apply: (s) => log(res(addFund(s, d.amount!), -4, -3), `Saint Joseph will have Mr. ${d.name}’s face. The faithful are not amused.`, 'bad') },
    ],
  },
  {
    id: 'criticism',
    once: true,
    when: (s) => !!s.cathedral.campaign && !s.cathedral.campaign.tithe,
    make: () => ({ event: 'criticism' }),
    title: () => 'A column in the newspaper',
    text: (_d, s) =>
      `“A ${formatMoney(budgetOf(s))} cathedral, while the shelters turn people away.” The column is widely shared, and some parishioners are asking the same question.`,
    options: () => [
      { label: 'Give a tenth of the campaign to the poor', effect: 'Future pledge payments: 10% to charity; Engagement +3, Faith +1', apply: (s) => log(res(withProject(s, { campaign: { ...s.cathedral.campaign!, tithe: true } }), 1, 3), 'A tenth of every gift to the campaign will now go to Catholic Charities.', 'good') },
      { label: 'Answer in a pastoral letter', effect: 'Engagement +1', apply: (s) => log(res(s, 0, 1), 'Your pastoral letter on the cathedral as the house of the whole people of God, rich and poor, is read at every Mass.') },
      { label: 'Let it pass', effect: 'Engagement −3', apply: (s) => log(res(s, 0, -3), 'The criticism lingers.', 'bad') },
    ],
  },
  {
    id: 'preservation',
    once: true,
    when: (s) => s.cathedral.stage === 'permits' && (s.cathedral.design.site === 'pro-cathedral' || s.cathedral.design.site === 'downtown'),
    make: () => ({ event: 'preservation' }),
    title: () => 'The historic preservation board objects',
    text: (_d, s) =>
      `The city’s historic preservation board objects that the new cathedral would overshadow the ${s.cathedral.design.site === 'pro-cathedral' ? 'old church and the historic district around it' : 'historic buildings on the block'}.`,
    options: (_d, s) => [
      { label: 'Revise the design to step down to the street', effect: `+${formatMoney(Math.round(budgetOf(s) * 0.02))}; permits +8 weeks`, apply: (s2) => log(delay(overrun(s2, Math.round(budgetOf(s2) * 0.02)), 8), 'The architect revises the massing to step down toward the street.') },
      {
        label: 'Appeal to the city council',
        effect: 'Even chance: no change, or permits +20 weeks',
        apply: (s2, dec) => (dec.roll! < 0.5 ? log(s2, 'The city council overrules the preservation board.', 'good') : log(delay(s2, 20), 'The appeal fails; the hearings drag on for months.', 'bad')),
      },
    ],
  },
  {
    id: 'hillside',
    once: true,
    when: (s) => s.cathedral.stage === 'permits' && s.cathedral.design.site === 'hill',
    make: () => ({ event: 'hillside' }),
    title: () => 'An environmental review of the hillside',
    text: () => 'The county requires a review of the hillside: drainage, the slope, and the traffic on the harbor road.',
    options: () => [
      { label: 'Pay for the studies at once', effect: '−$1.2 million from the building fund', apply: (s) => log(withFund(s, { balance: s.cathedral.fund.balance - 1_200_000 }), 'The engineering studies are commissioned and the review proceeds.') },
      { label: 'Wait for the county', effect: 'Permits +16 weeks', apply: (s) => log(delay(s, 16), 'The review joins the county’s queue.') },
    ],
  },
  {
    id: 'graves',
    once: true,
    when: (s) => s.cathedral.stage === 'building' && s.cathedral.phase === 0,
    make: () => ({ event: 'graves' }),
    title: () => 'Graves found in the excavation',
    text: (_d, s) =>
      `The excavators uncover the graves of a forgotten nineteenth-century cemetery. The bodies of the faithful are to be treated with reverence (c. 1176).${s.cathedral.design.crypt !== 'none' ? ' The new cathedral will have a crypt.' : ''}`,
    options: (_d, s) => [
      { label: 'Reinter them in the Catholic cemetery, with a Requiem Mass', effect: '−$400,000; work +8 weeks; Faith +1', apply: (s2) => log(res(delay(withFund(s2, { balance: s2.cathedral.fund.balance - 400_000 }), 8), 1, 0), 'The remains are reinterred after a Requiem Mass that you celebrate.', 'good') },
      ...(s.cathedral.design.crypt !== 'none'
        ? [{ label: 'Lay them to rest in the new crypt', effect: '−$200,000; work +4 weeks; Faith +1', apply: (s2: GameState) => log(res(delay(withFund(s2, { balance: s2.cathedral.fund.balance - 200_000 }), 4), 1, 0), 'The remains will rest in the crypt of the new cathedral.', 'good') }]
        : []),
    ],
  },
  {
    id: 'stone',
    once: true,
    when: (s) => s.cathedral.stage === 'building' && ['walls', 'towers'].includes(PHASES[s.cathedral.phase]?.id),
    make: () => ({ event: 'stone' }),
    title: () => 'The quarry falls behind',
    text: () => 'The quarry cannot cut stone as fast as the masons lay it. Another quarry can supply it, at a price.',
    options: (_d, s) => {
      const extra = Math.round(budgetOf(s) * 0.025);
      return [
        { label: 'Pay for a second quarry', effect: `+${formatMoney(extra)} to the cost`, apply: (s2) => log(overrun(s2, extra), 'A second quarry is engaged.') },
        { label: 'Wait for the stone', effect: 'Work +10 weeks', apply: (s2) => log(delay(s2, 10), 'The masons wait for stone.') },
      ];
    },
  },
  {
    id: 'overrun',
    once: true,
    when: (s) => s.cathedral.stage === 'building',
    make: (_s, roll) => ({ event: 'overrun', roll: roll(0, 1) }),
    title: () => 'The contractor reports an overrun',
    text: (_d, s) => `The general contractor reports that the work will cost about ${formatMoney(Math.round(budgetOf(s) * 0.06))} more than budgeted: steel and labor have risen.`,
    options: (_d, s) => {
      const extra = Math.round(budgetOf(s) * 0.06);
      return [
        { label: 'Absorb it', effect: `+${formatMoney(extra)} to the cost`, apply: (s2) => log(overrun(s2, extra), 'The overrun is accepted.') },
        {
          label: 'Dispute it in arbitration',
          effect: 'Work +6 weeks; even chance of paying half or all',
          apply: (s2, dec) => log(delay(overrun(s2, dec.roll! < 0.5 ? Math.round(extra / 2) : extra), 6), dec.roll! < 0.5 ? 'The arbitrator splits the difference.' : 'The arbitrator finds for the contractor.'),
        },
      ];
    },
  },
  {
    id: 'accident',
    once: true,
    when: (s) => s.cathedral.stage === 'building' && s.cathedral.phase >= 1,
    make: () => ({ event: 'accident' }),
    title: () => 'A worker is hurt',
    text: () => 'A mason falls from the scaffolding and is badly hurt. You visit him in the hospital and anoint him. The contractor proposes to carry on with new guardrails.',
    options: () => [
      { label: 'Stop for a full safety review', effect: 'Work +4 weeks; Engagement +2', apply: (s) => log(res(delay(s, 4), 0, 2), 'Work stops for a safety review. The mason is recovering.', 'good') },
      { label: 'Carry on with the new guardrails', effect: 'No delay; Engagement −2', apply: (s) => log(res(s, 0, -2), 'Work goes on. Some ask whether the archdiocese put its schedule first.', 'bad') },
    ],
  },
  {
    id: 'storm',
    once: true,
    when: (s) => s.cathedral.stage === 'building' && ['roof', 'towers'].includes(PHASES[s.cathedral.phase]?.id),
    make: () => ({ event: 'storm' }),
    title: () => 'A storm strikes the scaffolding',
    text: () => 'A winter storm tears down scaffolding and floods the unroofed nave. The builder’s risk insurance covers most of it.',
    options: () => [
      { label: 'Pay the deductible and clear it at once', effect: '−$500,000 from the building fund; work +2 weeks', apply: (s) => log(delay(withFund(s, { balance: s.cathedral.fund.balance - 500_000 }), 2), 'The damage is cleared and work resumes.') },
      { label: 'Wait for the insurers', effect: 'Work +8 weeks', apply: (s) => log(delay(s, 8), 'The site waits on the insurance adjusters.') },
    ],
  },
];

export function eventFor(dec: ProjectDecision) {
  return PROJECT_EVENTS.find((e) => e.id === dec.event)!;
}

export function decide(state: GameState, option: number): GameState {
  const dec = state.cathedral.decision;
  if (!dec) return state;
  const opt = eventFor(dec).options(dec, state)[option];
  if (!opt) return state;
  return opt.apply(withProject(state, { decision: undefined }), dec);
}

// ---- Each week ----

/** The building fund, the councils, the permits, the pledges, the loan, and the work, for one week. */
export function advanceProject(state: GameState): GameState {
  let s = state;
  let seed = s.rngSeed;
  const roll = (a: number, b: number) => {
    const [v, n] = randomRange(seed, a, b);
    seed = n;
    return v;
  };
  const p = () => s.cathedral;
  const now = s.weekStart;

  // The councils meet.
  if (p().stage === 'consents' && p().consentWeek !== undefined && now >= p().consentWeek!) {
    const capacity = fundingCapacity(s, p().years ?? 5);
    const budget = p().budget ?? 0;
    // Each member weighs the cost against what the archdiocese can raise over the years of building (9a).
    const vote = seekConsent(s, `cathedral-${budget}`, riskOf(budget, capacity * 1.2));
    if (!vote.passed) {
      const cap = Math.floor((capacity * 1.25) / 1_000_000);
      s = withProject(s, { stage: 'design', consentWeek: undefined, refusal: `The councils will not consent to ${formatMoney(budget)} (${vote.summary}). They judge that the archdiocese could raise about $${cap} million over the years of building. Reduce the design, or change the councils, and ask again.` });
      s = log(s, `The Finance Council and the College of Consultors withhold their consent to the new cathedral at ${formatMoney(budget)} (${vote.summary}).`, 'bad');
    } else {
      s = grantConsents(log(s, `The councils vote on the new cathedral: ${vote.summary}.`));
    }
  }

  // The permits.
  if (p().stage === 'permits' && p().permitWeek !== undefined && now >= p().permitWeek! && !p().decision) {
    s = withProject(s, { stage: 'ready' });
    s = log(s, `The permits are granted. Ground can be broken once ${Math.round(GROUNDBREAKING_SHARE * 100)}% of the cost is in hand or pledged.`, 'good');
  }

  // Pledges are paid in.
  const c = p().campaign;
  if (c && c.paid < c.total * PLEDGE_FULFILLED) {
    const pay = Math.min(Math.round((c.total * PLEDGE_FULFILLED) / PLEDGE_WEEKS), Math.round(c.total * PLEDGE_FULFILLED - c.paid));
    const net = Math.round(pay * (1 - CAMPAIGN_COST) * (c.tithe ? 0.9 : 1));
    // Half of what comes in repays the loan, if there is one.
    const repay = Math.min(p().fund.loan, Math.round(net / 2));
    s = withProject(s, { campaign: { ...c, paid: c.paid + pay } });
    s = withFund(s, { balance: p().fund.balance + net - repay, pledged: Math.max(0, p().fund.pledged - pay), received: p().fund.received + net, loan: p().fund.loan - repay });
    if (c.paid + pay >= c.total * PLEDGE_FULFILLED) s = log(s, 'The last campaign pledges are paid. Another campaign may be launched.', 'neutral');
  }
  if (p().campaign && p().campaign!.paid >= p().campaign!.total * PLEDGE_FULFILLED) s = withProject(s, { campaign: undefined });

  // Interest on the loan, and the Holy See's answer.
  if (p().fund.loan > 0) s = withFund(s, { balance: p().fund.balance - Math.round((p().fund.loan * LOAN_RATE) / 52) });
  const lp = p().loanPending;
  if (lp && now >= lp.week) {
    s = withProject(s, { loanPending: undefined });
    s = withFund(s, { balance: p().fund.balance + lp.amount, loan: p().fund.loan + lp.amount });
    s = log(s, `The Holy See grants permission to borrow ${formatMoney(lp.amount)} for the cathedral.`, 'good');
  }

  // The Holy See's decree, the dedication on its Sunday, and the answer about the basilica.
  if (p().decreeWeek !== undefined && !p().decree && now >= p().decreeWeek!) {
    s = withProject(s, { decree: true });
    s = log(s, `The Dicastery for Bishops decrees that the new church shall be the cathedral of the archdiocese once dedicated. Choose a Sunday for the dedication.`, 'good');
  }
  if (p().stage === 'complete' && p().dedicationWeek !== undefined && now >= p().dedicationWeek!) s = dedicate(s);
  if (p().basilicaWeek !== undefined && !p().basilica && now >= p().basilicaWeek!) {
    if (s.resources.faith >= 50) {
      s = renameCathedralParish(withProject(s, { basilica: true, basilicaWeek: undefined }));
      syncCalendar(s);
      s = log(s, `The Holy See grants the cathedral the title of minor basilica: it is now the ${cathedralName(p().design, true)}. The umbraculum and the tintinnabulum will stand at the head of the nave, by the sanctuary, and the papal keys may appear in its arms.`, 'good');
      s = { ...s, resources: { ...s.resources, faith: clamp(s.resources.faith + 3, 0, 100) } };
    } else {
      s = withProject(s, { basilicaWeek: undefined, basilicaRefusal: 'The Dicastery asks that the liturgical life of the cathedral be strengthened before the petition is renewed.' });
      s = log(s, 'The Holy See defers the petition for a minor basilica.', 'bad');
    }
  }

  // The work.
  if (p().stage === 'building' && !p().decision && now >= (p().pausedUntil ?? 0)) {
    const plan = phasePlan(p());
    const ph = plan[p().phase];
    const weekly = Math.round(ph.amount / ph.weeks);
    const pay = Math.max(0, Math.min(weekly, p().fund.balance, ph.amount - p().phaseSpent));
    if (pay < weekly * 0.5 && !p().stalled) s = log(withProject(s, { stalled: true }), 'Work on the cathedral slows: the building fund is nearly empty.', 'bad');
    else if (pay >= weekly * 0.5 && p().stalled) s = withProject(s, { stalled: false });
    s = withProject(s, { phaseSpent: p().phaseSpent + pay, spent: p().spent + pay });
    s = withFund(s, { balance: p().fund.balance - pay });
    if (p().phaseSpent >= ph.amount) s = finishPhase(s);
  }

  // A benefactor comes forward: a steady chance while money is being raised or the work goes on.
  if (!p().decision && (p().campaign || p().stage === 'building' || p().stage === 'ready') && roll(0, 1) < 0.06) {
    const ev = PROJECT_EVENTS.find((e) => e.id === 'benefactor')!;
    const dec = { ...ev.make(s, roll), roll: roll(0, 1) };
    s = withProject(s, { decision: dec });
    s = log(s, `The cathedral: ${ev.title(dec)}. A decision is needed.`);
  }

  // Something happens that needs the archbishop.
  if (!p().decision && p().stage !== 'design' && p().stage !== 'complete' && p().nextEvent && now >= p().nextEvent) {
    const options = PROJECT_EVENTS.filter((e) => e.id !== 'benefactor' && e.when(s) && !(e.once && p().eventsSeen.includes(e.id)));
    if (options.length && roll(0, 1) < 0.75) {
      const ev = options[Math.floor(roll(0, options.length))];
      const dec = { ...ev.make(s, roll), roll: roll(0, 1) };
      s = withProject(s, { decision: dec, eventsSeen: [...p().eventsSeen, ev.id] });
      s = log(s, `The cathedral: ${ev.title(dec)}. A decision is needed.`);
    }
    s = withProject(s, { nextEvent: now + 7 * Math.round(roll(6, 16)) });
  }
  return { ...s, rngSeed: seed };
}

function grantConsents(s: GameState): GameState {
  const now = s.weekStart;
  const t = withProject(s, { stage: 'permits', consentWeek: undefined, permitWeek: now + 7 * (PERMIT_WEEKS[s.cathedral.design.site] ?? 20), nextEvent: now + 7 * 4 });
  return log(t, 'The Finance Council and the College of Consultors give their consent to the new cathedral (c. 1277). The architect applies for permits, and a capital campaign may be launched.', 'good');
}

function finishPhase(s: GameState): GameState {
  const p = s.cathedral;
  const done = PHASES[p.phase];
  if (p.phase + 1 >= PHASES.length) {
    const t = withProject(s, { stage: 'complete', phaseSpent: 0, finished: s.weekStart });
    return log(t, 'The new cathedral is finished. It awaits its dedication.', 'good');
  }
  const t = withProject(s, { phase: p.phase + 1, phaseSpent: 0 });
  return log(t, `The cathedral: ${done.label.toLowerCase()} complete. Next: ${PHASES[p.phase + 1].label.toLowerCase()}.`, 'good');
}

/** Test mode: moves the project to its next step at once, supplying any money it needs. */
export function testSkip(state: GameState): GameState {
  const p = state.cathedral;
  switch (p.stage) {
    case 'design':
      return seekConsents(state);
    case 'consents':
      return grantConsents(log(state, 'Test mode: the councils meet at once and consent.'));
    case 'permits':
      return advanceProject(withProject(state, { permitWeek: state.weekStart, decision: undefined, nextEvent: state.weekStart + 7 * 52 }));
    case 'ready': {
      const need = Math.max(0, Math.ceil(GROUNDBREAKING_SHARE * ((p.budget ?? 0) + p.costAdjust) - p.fund.balance - p.fund.pledged));
      return breakGround(log(withFund(state, { balance: p.fund.balance + need }), `Test mode: ${formatMoney(need)} added to the building fund.`));
    }
    case 'building': {
      const ph = phasePlan(p)[p.phase];
      const need = ph.amount - p.phaseSpent;
      const s = withProject(state, { phaseSpent: ph.amount, spent: p.spent + need, decision: undefined, pausedUntil: undefined, stalled: false });
      return finishPhase(log(s, `Test mode: ${ph.label.toLowerCase()} finished at once (${formatMoney(need)}).`));
    }
    case 'complete':
      if (!p.decree) {
        const t = withProject(state, { decree: true, decreeWeek: state.weekStart });
        return log(t, 'Test mode: the Holy See’s decree arrives at once.');
      }
      return dedicate(log(state, 'Test mode: the dedication takes place this week.'));
    case 'dedicated':
      if (p.growth?.current) return testFinishAddition(state);
      if (!p.basilica) {
        const t = renameCathedralParish(withProject(state, { basilica: true, basilicaWeek: undefined, basilicaRefusal: undefined }));
        syncCalendar(t);
        return log(t, `Test mode: the cathedral is made a minor basilica: the ${cathedralName(p.design, true)}.`);
      }
      return state;
    default:
      return state;
  }
}

/** The labels of the slots the councils approved, for the record. */
export function designSummary(p: CathedralProject): string {
  const opt = (k: keyof typeof CATHEDRAL_SLOTS) => CATHEDRAL_SLOTS[k].options.find((o) => o.id === p.design[k])?.label ?? '';
  return `${opt('style')}, ${opt('size')}, ${opt('plan').toLowerCase()}`;
}
