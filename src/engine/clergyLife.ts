import type { Cleric, GameState, Matter, MatterKind, PayLevel, PaySettings } from '../types';
import { APPEARANCE } from '../data/vestments/options';
import { dn, toYMD } from './calendar/dates';
import { addLog, clamp, formatMoney } from './log';
import { randomRange } from './rng';
import { isPriest, parishRef, titleOf } from './clergy';
import { officesOf } from './curia';
import { isPastorRole } from './assignments';
import { archbishopFx } from './archbishopEffects';

// The lives of the clergy (5f): what they are paid, the fund that keeps them in old age,
// and the things that happen to a man that need the Archbishop's decision.
// - Clerics are owed a decent remuneration, and provision in illness and old age (c. 281).
// - A religious is appointed on his superior's presentation and may be recalled by him (c. 682).
// - A priest lent by his bishop serves under a written agreement (c. 271); after five years, if he and both
//   bishops agree, he may be incardinated (c. 268 §1).
// - Loss of the clerical state, and the dispensation from celibacy, come only by rescript of the Holy See
//   (c. 290 3°, 291); ordination itself is never undone (c. 290).

const yearOf = (s: GameState) => toYMD(s.weekStart).year;

// ---- Pay ----

export const DEFAULT_PAY: PaySettings = { salary: 'standard', pension: 'standard', contribution: 'standard' };
export const payOf = (s: GameState): PaySettings => ({ ...DEFAULT_PAY, ...s.pay });

const SALARY_FACTOR: Record<PayLevel, number> = { modest: 0.9, standard: 1, generous: 1.12 };
/** A retired diocesan priest's pension, a week. */
export const PENSION: Record<PayLevel, number> = { modest: 440, standard: 520, generous: 620 };
/** Paid into the fund for each active diocesan priest, a week. */
export const CONTRIBUTION: Record<PaySettings['contribution'], number> = { none: 0, modest: 90, standard: 160, generous: 260 };
const FUND_RETURN = 0.045; // a year

export const PAY_INFO = {
  salary: {
    label: 'Priests’ salaries',
    note: 'Paid by the parishes, with room and board in the rectory and a car allowance. A religious priest’s salary goes to his community.',
    options: { modest: 'Modest (−10%): their spirits dip', standard: 'Standard: the usual scale for the region', generous: 'Generous (+12%): their spirits lift' },
  },
  pension: {
    label: 'Retired priests’ pensions',
    note: 'Paid from the retirement fund to retired diocesan priests. Religious are kept by their communities, and priests of other dioceses by their own.',
    options: { modest: `Modest (${formatMoney(PENSION.modest)} a week)`, standard: `Standard (${formatMoney(PENSION.standard)} a week)`, generous: `Generous (${formatMoney(PENSION.generous)} a week)` },
  },
  contribution: {
    label: 'Paid into the fund',
    note: 'What the archdiocese pays into the retirement fund each week for every active diocesan priest.',
    options: { none: 'Nothing', modest: `Modest (${formatMoney(CONTRIBUTION.modest)} a priest)`, standard: `Standard (${formatMoney(CONTRIBUTION.standard)} a priest)`, generous: `Generous (${formatMoney(CONTRIBUTION.generous)} a priest)` },
  },
} as const;

/** A man's salary for a week. Permanent deacons serve without pay; a priest awaiting a rescript has half, to help him begin a new life. */
export function salaryOf(c: Cleric, s: GameState): number {
  if (c.status === 'retired' || c.kind === 'permanent-deacon') return 0;
  let base = c.kind === 'transitional-deacon' ? 380 : c.assignment.role === 'pastor' || c.assignment.role === 'rector' ? 760 : c.assignment.role === 'residence' ? 620 : 660;
  if (c.leave?.kind === 'petition') base /= 2;
  return Math.round(base * SALARY_FACTOR[payOf(s).salary]);
}

export const drawsPension = (c: Cleric) => c.status === 'retired' && c.kind === 'diocesan';

export function clergySalaries(s: GameState): number {
  return s.clergy.reduce((sum, c) => sum + salaryOf(c, s), 0);
}

export function pensionsDue(s: GameState): number {
  return s.clergy.filter(drawsPension).length * PENSION[payOf(s).pension];
}

export function contributions(s: GameState): number {
  return s.clergy.filter((c) => c.kind === 'diocesan' && c.status !== 'retired').length * CONTRIBUTION[payOf(s).contribution];
}

// ---- The retirement fund ----

export const STARTING_FUND = 1_050_000;
export const fundBalance = (s: GameState) => s.pensionFund?.balance ?? STARTING_FUND;

/** What the fund owes: the pensions of those retired, and the part earned by active diocesan priests, at today's value. */
export function pensionLiability(s: GameState): number {
  const year = yearOf(s);
  const annual = PENSION[payOf(s).pension] * 52;
  return Math.round(s.clergy.filter((c) => c.kind === 'diocesan').reduce((sum, c) => {
    const age = year - c.born;
    if (c.status === 'retired') return sum + annual * Math.max(4, 88 - age) * 0.8;
    const earned = Math.min(1, Math.max(0, year - c.ordained) / 40);
    return sum + annual * 12 * earned * Math.pow(0.97, Math.max(0, 75 - age));
  }, 0));
}

export function fundedRatio(s: GameState): number {
  const l = pensionLiability(s);
  return l <= 0 ? 1 : fundBalance(s) / l;
}

export function fundStatus(s: GameState): { label: string; tone: 'good' | 'mixed' | 'bad'; text: string } {
  const r = fundedRatio(s);
  if (r >= 0.85) return { label: 'Well funded', tone: 'good', text: 'The priests know they will be cared for in old age.' };
  if (r >= 0.6) return { label: 'Underfunded', tone: 'mixed', text: 'Like many dioceses’ funds, it falls short of what it owes. Nothing fails yet, but the finance council is watching.' };
  return { label: 'Seriously underfunded', tone: 'bad', text: 'The priests worry about their old age, and the retired feel it. The finance council urges a remedy.' };
}

/** What the Retirement Fund collection would raise: a second collection at every Mass, one Sunday a year. */
export function collectionEstimate(s: GameState): number {
  const attending = s.parishes.reduce((sum, p) => sum + p.families * (p.attendance / 100), 0);
  const need = fundedRatio(s) < 0.6 ? 1.15 : 1;
  return Math.round(attending * 9 * (0.6 + s.resources.engagement / 100) * need);
}

/** Announce the Retirement Fund collection for next Sunday. Once a year. */
export function announceCollection(s: GameState): GameState {
  const f = s.pensionFund ?? { balance: STARTING_FUND };
  if (f.collectedYear === yearOf(s) || f.collectionWeek) return s;
  return addLog({ ...s, pensionFund: { ...f, collectionWeek: s.weekStart + 7 } }, 'You write to the parishes: next Sunday, a second collection at every Mass for the retired priests of the archdiocese.');
}

export function transferToPensions(s: GameState, amount: number): GameState {
  const a = Math.round(amount);
  if (!(a > 0) || a > s.resources.treasury) return s;
  const f = s.pensionFund ?? { balance: STARTING_FUND };
  return addLog(
    { ...s, resources: { ...s.resources, treasury: s.resources.treasury - a }, pensionFund: { ...f, balance: f.balance + a } },
    `You transfer ${formatMoney(a)} from the treasury to the priests’ retirement fund.`,
  );
}

export function setPay(s: GameState, key: keyof PaySettings, value: string): GameState {
  const ok = key === 'contribution' ? ['none', 'modest', 'standard', 'generous'] : ['modest', 'standard', 'generous'];
  if (!ok.includes(value)) return s;
  return { ...s, pay: { ...payOf(s), [key]: value } };
}

/** The fund's week: returns earned, contributions in, pensions out; the collection; now and then a bequest. Returns the treasury's cost. */
function fundWeek(s: GameState, rnd: () => number): { state: GameState; cost: number } {
  let f = { ...(s.pensionFund ?? { balance: STARTING_FUND }) };
  let next = s;
  const year = yearOf(s);
  const contributed = contributions(s);
  const due = pensionsDue(s);
  f.balance += f.balance * (FUND_RETURN / 52) + contributed - due;
  let cost = contributed;
  if (f.balance < 0) {
    cost -= f.balance;
    if (fundBalance(s) > 0) next = addLog(next, 'The retirement fund is exhausted. The pensions must now be paid from the treasury.', 'bad');
    f.balance = 0;
  }
  if (f.collectionWeek && s.weekStart >= f.collectionWeek) {
    const raised = collectionEstimate(s);
    f = { ...f, balance: f.balance + raised, collectionWeek: undefined, collectedYear: year };
    next = addLog(next, `The Retirement Fund collection raises ${formatMoney(raised)} for the retired priests.`, 'good');
  }
  if (rnd() < 0.002) {
    const gift = Math.round((50_000 + rnd() * 200_000) / 1000) * 1000;
    f.balance += gift;
    next = addLog(next, `A bequest of ${formatMoney(gift)} to the priests’ retirement fund, from a parishioner grateful for the priests who served her family.`, 'good');
  }
  f.balance = Math.round(f.balance);
  next = { ...next, pensionFund: f };
  // Warn once as it crosses each line.
  const r = fundedRatio(next);
  const level = r < 0.6 ? 'critical' : r < 0.85 ? 'under' : undefined;
  if (level !== f.warned) {
    if (level === 'critical') next = addLog(next, 'The priests’ retirement fund is now seriously underfunded. The finance council urges a remedy: a collection, a transfer, or larger contributions.', 'bad');
    if (!level && f.warned) next = addLog(next, 'The priests’ retirement fund is well funded again.', 'good');
    next = { ...next, pensionFund: { ...next.pensionFund!, warned: level } };
  }
  return { state: next, cost };
}

// ---- Leaving the archdiocese ----

/** He leaves the clergy of the archdiocese: his offices, petitions, and plans go with him. */
export function depart(s: GameState, id: string): GameState {
  const curia = { ...s.curia };
  for (const o of officesOf(s, id)) delete curia[o];
  return {
    ...s,
    curia,
    clergy: s.clergy.filter((c) => c.id !== id),
    bishopList: s.bishopList?.filter((x) => x !== id),
    retirements: s.retirements?.filter((r) => r.clericId !== id),
    honors: s.honors?.filter((h) => h.clericId !== id),
    matters: s.matters?.filter((m) => m.clericId !== id),
    personnel: s.personnel ? { ...s.personnel, moves: s.personnel.moves.filter((m) => m.clericId !== id) } : s.personnel,
  };
}

const parishName = (s: GameState, id?: string) => parishRef(s.parishes.find((p) => p.id === id)?.name);

function needsPastor(s: GameState, c: Cleric): string {
  return isPastorRole(c.assignment.role) && c.assignment.parishId ? ` ${s.parishes.find((p) => p.id === c.assignment.parishId)?.name} needs a ${c.assignment.role}: name one under Assignments.` : '';
}

/** He dies: remembered in the necrology; you decide his funeral. */
export function die(s: GameState, id: string): GameState {
  const c = s.clergy.find((x) => x.id === id);
  if (!c) return s;
  const year = yearOf(s);
  const deacon = !isPriest(c);
  let next = depart(s, id);
  next = { ...next, necrology: [...(next.necrology ?? []), { id: c.id, name: c.name, title: titleOf(c), born: c.born, died: year, ordained: c.ordained, deacon }] };
  next = addMatter(next, { id: `funeral-${c.id}`, clericId: c.id, kind: 'funeral', week: s.weekStart, due: s.weekStart + 14, parishId: c.assignment.parishId });
  return addLog(next, `${titleOf(c)} has died, at ${year - c.born}, in the ${ordinal(year - c.ordained + 1)} year of his ${deacon ? 'diaconate' : 'priesthood'}. Eternal rest grant unto him, O Lord. Decide his funeral under Clergy.${needsPastor(s, c)}`, 'bad');
}

function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

const GIVEN = ['Anselm', 'Clement', 'Francis', 'Leo', 'Pascal', 'Anthony', 'Bernard', 'Giles', 'Maximilian', 'Juniper', 'Benedict', 'Lawrence'];
const SURNAMES = ['Murphy', 'Ortega', 'Kowalski', 'Mendoza', 'Doherty', 'Silva', 'Brennan', 'Okeke', 'Fitzgerald', 'Reyes', 'Novak', 'Duarte'];

/** A friar presented by his provincial to take another's place (c. 682 §1). */
function newFriar(s: GameState, like: Cleric, rnd: () => number): Cleric {
  const pick = <T,>(l: readonly T[]) => l[Math.floor(rnd() * l.length)];
  const year = yearOf(s);
  const age = 35 + Math.floor(rnd() * 20);
  const sk = () => 5 + Math.floor(rnd() * 4);
  return {
    id: `friar-${s.weekStart}-${Math.floor(rnd() * 1e6)}`,
    name: `${pick(GIVEN)} ${pick(SURNAMES)}`,
    kind: 'religious', status: 'active', born: year - age, ordained: year - age + 30 + Math.floor(rnd() * 4),
    community: like.community, postnominal: like.postnominal,
    skills: { preaching: sk(), administration: sk(), pastoral: sk(), liturgy: sk() },
    languages: rnd() < 0.5 ? ['English', 'Spanish'] : ['English'], degrees: [], health: 85, morale: 72,
    traits: [pick(['charity', 'devout', 'confessor', 'youth'])], known: [],
    appearance: { skin: pick(APPEARANCE.skin.options).id, hair: pick(['black', 'brown', 'gray']), hairStyle: pick(['short', 'receding', 'bald']), beard: rnd() < 0.6 ? 'full' : 'short', glasses: rnd() < 0.4 ? 'round' : 'none' },
    assignment: { parishId: like.assignment.parishId, role: like.assignment.role === 'pastor' ? 'pastor' : 'vicar', since: year },
    history: [{ year, text: `Presented by his provincial to succeed Fr. ${like.name}, ${like.postnominal}` }],
  };
}

// ---- Matters ----

function addMatter(s: GameState, m: Matter): GameState {
  if (s.matters?.some((x) => x.id === m.id)) return s;
  return { ...s, matters: [...(s.matters ?? []), m] };
}

export interface MatterOption { id: string; label: string; detail: string; disabled?: string }

const julyFirst = (year: number) => dn(year, 6, 1);
const mood = (c: Cleric, d: number): Cleric => ({ ...c, morale: Math.round(clamp(c.morale + d, 0, 100) * 10) / 10 });
const fit = (c: Cleric, d: number): Cleric => ({ ...c, health: Math.round(clamp(c.health + d, 0, 100) * 10) / 10 });
const update = (s: GameState, id: string, f: (c: Cleric) => Cleric): GameState => ({ ...s, clergy: s.clergy.map((c) => (c.id === id ? f(c) : c)) });
const priestsCheered = (s: GameState, d: number): GameState => ({ ...s, clergy: s.clergy.map((c) => (isPriest(c) && c.status !== 'retired' ? mood(c, d) : c)) });
const spend = (s: GameState, n: number): GameState => ({ ...s, resources: { ...s.resources, treasury: s.resources.treasury - n } });
const onLeave = (c: Cleric, weeks: number, kind: NonNullable<Cleric['leave']>['kind'], s: GameState): Cleric => ({ ...c, status: 'leave', leave: { until: s.weekStart + weeks * 7, kind } });

/** A retired priest well enough to help a tired pastor. */
function helperFor(s: GameState, c: Cleric): Cleric | undefined {
  return s.clergy.filter((x) => x.status === 'retired' && isPriest(x) && x.health >= 45 && x.assignment.parishId !== c.assignment.parishId).sort((a, b) => b.health - a.health)[0];
}

/** Would he stay, if invited to be incardinated here? A lonely man misses home. */
const wouldStay = (c: Cleric) => c.morale >= 55 && !c.traits.includes('lonely');

export interface MatterDef {
  title: (name: string) => string;
  text: (c: Cleric | undefined, s: GameState, m: Matter) => string;
  options: (c: Cleric | undefined, s: GameState, m: Matter) => MatterOption[];
  fallback: string;
  apply: (s: GameState, m: Matter, choice: string, rnd: () => number) => GameState;
}

export const MATTERS: Record<MatterKind, MatterDef> = {
  illness: {
    title: (n) => `${n} is seriously ill`,
    text: (c) => `${c ? titleOf(c) : 'He'} has been taken to the hospital. The doctors say he will recover, given rest. His health is now ${Math.round(c?.health ?? 0)}.`,
    options: () => [
      { id: 'leave', label: 'Give him eight weeks’ leave to recover', detail: 'He recovers well; neighboring priests cover his Masses while he is away.' },
      { id: 'light', label: 'Let him keep working, with lighter duties', detail: 'His people keep their priest, but he recovers slowly and is worn down.' },
    ],
    fallback: 'leave',
    apply: (s, m, choice) => {
      const c = s.clergy.find((x) => x.id === m.clericId);
      if (!c) return s;
      if (choice === 'light') return addLog(update(s, c.id, (x) => mood(fit(x, 6), -5)), `${titleOf(c)} keeps working, with lighter duties.`);
      return addLog(update(s, c.id, (x) => onLeave(x, 8, 'illness', s)), `You give ${titleOf(c)} eight weeks’ leave to recover.`);
    },
  },
  funeral: {
    title: (n) => `The funeral of ${n}`,
    text: (_c, s, m) => {
      const n = s.necrology?.find((x) => x.id === m.clericId);
      return `${n?.title ?? 'He'} will be buried among the priests and deacons of the archdiocese in the clergy plot at Calvary Cemetery. Who celebrates his funeral Mass, and where?`;
    },
    options: (_c, s, m) => {
      const parish = parishName(s, m.parishId);
      const cathedral = parishName(s, 'cathedral');
      const vg = s.clergy.find((x) => x.id === s.curia?.vicarGeneral && x.status === 'active');
      const deacon = s.necrology?.find((x) => x.id === m.clericId)?.deacon;
      const cost = (n: number) => (deacon ? ' His family arranges the rest.' : ` Costs $${n.toLocaleString('en-US')}.`);
      return [
        { id: 'cathedral', label: `Celebrate it yourself, at ${cathedral}`, detail: `The clergy come in numbers; the archdiocese mourns together.${cost(6000)}` },
        ...(m.parishId && m.parishId !== 'cathedral' ? [{ id: 'parish', label: `Celebrate it yourself, at ${parish}, where he served`, detail: `His people are grateful to bury him at home.${cost(5000)}` }] : []),
        { id: 'delegate', label: vg ? `Ask ${titleOf(vg)}, the Vicar General, to celebrate it` : 'Ask a priest who was his friend to celebrate it', detail: `You send a letter. The clergy notice your absence.${cost(5000)}` },
      ];
    },
    fallback: 'delegate',
    apply: (s, m, choice) => {
      const n = s.necrology?.find((x) => x.id === m.clericId);
      const who = n?.title ?? 'him';
      const cost = n?.deacon ? 0 : choice === 'cathedral' ? 6000 : 5000;
      let next = spend(s, cost);
      if (choice === 'cathedral') {
        next = priestsCheered(next, 2);
        next = { ...next, resources: { ...next.resources, faith: clamp(next.resources.faith + 0.5, 0, 100), engagement: clamp(next.resources.engagement + 1, 0, 100) } };
        return addLog(next, `You celebrate the funeral Mass of ${who} at ${parishName(s, 'cathedral')}. The priests of the archdiocese fill the sanctuary, and he is laid to rest at Calvary Cemetery.`, 'good');
      }
      if (choice === 'parish') {
        next = priestsCheered(next, 2);
        next = { ...next, parishes: next.parishes.map((p) => (p.id === m.parishId ? { ...p, attendance: Math.round(clamp(p.attendance + 0.5, 2, 60) * 10) / 10 } : p)), resources: { ...next.resources, engagement: clamp(next.resources.engagement + 0.8, 0, 100) } };
        return addLog(next, `You celebrate the funeral Mass of ${who} at ${parishName(s, m.parishId)}, among the people he served. He is laid to rest at Calvary Cemetery.`, 'good');
      }
      return addLog(priestsCheered(next, -1), `The funeral Mass of ${who} is celebrated without you; you send a letter to be read. He is laid to rest at Calvary Cemetery.`);
    },
  },
  burnout: {
    title: (n) => `${n} is worn out`,
    text: (c) => `${c ? titleOf(c) : 'He'} is exhausted and discouraged; his parish can see it. His morale is ${Math.round(c?.morale ?? 0)}.`,
    options: (c, s) => {
      const h = c && helperFor(s, c);
      return [
        { id: 'sabbatical', label: 'Give him a three-month sabbatical', detail: 'He comes back renewed; his parish manages without him meanwhile.' },
        { id: 'help', label: h ? `Ask ${titleOf(h)}, retired, to live at his parish and help` : 'Send a retired priest to help', detail: 'Another priest in the house lifts the load and the loneliness.', disabled: h ? undefined : 'No retired priest is well enough.' },
        { id: 'retreat', label: 'Send him on a week’s retreat', detail: 'A little rest. Costs $1,500.' },
        { id: 'nothing', label: 'Encourage him, and leave things as they are', detail: 'He may not be able to carry on.' },
      ];
    },
    fallback: 'nothing',
    apply: (s, m, choice) => {
      const c = s.clergy.find((x) => x.id === m.clericId);
      if (!c) return s;
      if (choice === 'sabbatical') return addLog(update(s, c.id, (x) => onLeave(x, 13, 'sabbatical', s)), `You give ${titleOf(c)} a three-month sabbatical.`);
      const h = helperFor(s, c);
      if (choice === 'help' && h) {
        const year = yearOf(s);
        let next = update(s, c.id, (x) => mood(x, 14));
        next = update(next, h.id, (x) => ({ ...mood(x, 4), assignment: { parishId: c.assignment.parishId, role: 'residence', since: year }, history: [...x.history, { year, text: `Moved to ${parishName(s, c.assignment.parishId)} to help ${titleOf(c)}` }] }));
        return addLog(next, `${titleOf(h)} moves into the rectory at ${parishName(s, c.assignment.parishId)} to help ${titleOf(c)}. Both are glad of it.`, 'good');
      }
      if (choice === 'retreat') return addLog(spend(update(s, c.id, (x) => mood(x, 9)), 1500), `${titleOf(c)} makes a week’s retreat.`);
      return addLog(update(s, c.id, (x) => mood(x, 2)), `You encourage ${titleOf(c)}, and he carries on.`);
    },
  },
  discernment: {
    title: (n) => `${n} asks for a leave of absence`,
    text: (c) => `${c ? titleOf(c) : 'He'} comes to see you. He is no longer sure he can live his priesthood, and asks for time away to pray and discern.`,
    options: () => [
      { id: 'grant', label: 'Grant him six months’ leave', detail: 'He keeps his salary. Many return; some ask to leave the priesthood.' },
      { id: 'counsel', label: 'Ask him to stay, with a spiritual director and a retreat', detail: 'He may find his footing again, or the question may return.' },
    ],
    fallback: 'counsel',
    apply: (s, m, choice) => {
      const c = s.clergy.find((x) => x.id === m.clericId);
      if (!c) return s;
      if (choice === 'grant') return addLog(update(s, c.id, (x) => onLeave(x, 26, 'discernment', s)), `You grant ${titleOf(c)} six months’ leave of absence to discern.`);
      return addLog(update(s, c.id, (x) => mood(x, 10)), `${titleOf(c)} agrees to stay, and begins to meet with a spiritual director.`);
    },
  },
  laicization: {
    title: (n) => `${n} asks to leave the priesthood`,
    text: (c) => `After his time away, ${c ? titleOf(c) : 'he'} asks to be dispensed from the obligations of the priesthood, celibacy included. Only the Holy See can grant it, by rescript (c. 290 3°, 291); the bishop sends his petition with his own opinion. Ordination is never undone (c. 290).`,
    options: () => [
      { id: 'forward', label: 'Forward his petition to the Holy See', detail: 'The answer takes months. Until then he stays on leave at half pay.' },
      { id: 'wait', label: 'Ask him to wait six months more and pray', detail: 'He may yet return. The question may come back.' },
    ],
    fallback: 'wait',
    apply: (s, m, choice) => {
      const c = s.clergy.find((x) => x.id === m.clericId);
      if (!c) return s;
      if (choice === 'forward') return addLog(update(s, c.id, (x) => ({ ...x, status: 'leave', leave: { until: s.weekStart + Math.max(12, 30 - archbishopFx(s).rescriptWeeks) * 7, kind: 'petition' } })), `You forward ${titleOf(c)}’s petition to the Holy See, with your letter.`);
      return addLog(update(s, c.id, (x) => ({ ...x, status: 'leave', leave: { until: s.weekStart + 26 * 7, kind: 'discernment' } })), `${titleOf(c)} agrees to wait six months more.`);
    },
  },
  recall: {
    title: (n) => `The provincial recalls ${n}`,
    text: (c) => `The Franciscan provincial writes: he needs ${c ? titleOf(c) : 'him'} elsewhere in the province. A religious serves a diocese by agreement, and his superior may recall him, telling the bishop (c. 682 §2).`,
    options: () => [
      { id: 'release', label: 'Thank him and let him go in four weeks', detail: 'The provincial may present another friar in his place.' },
      { id: 'ask', label: 'Ask the provincial to leave him until next July', detail: 'He may agree. If not, he is less likely to send a replacement.' },
    ],
    fallback: 'release',
    apply: (s, m, choice, rnd) => {
      const c = s.clergy.find((x) => x.id === m.clericId);
      if (!c) return s;
      const year = yearOf(s);
      if (choice === 'ask' && rnd() < 0.6) {
        return addLog(update(s, c.id, (x) => ({ ...x, leaving: { week: julyFirst(year + 1), why: 'recalled by his provincial', replace: rnd() < 0.6 } })), `The provincial agrees: ${titleOf(c)} will stay until July 1, ${year + 1}.`, 'good');
      }
      const replace = choice === 'ask' ? rnd() < 0.25 : rnd() < 0.6;
      return addLog(update(s, c.id, (x) => ({ ...x, leaving: { week: s.weekStart + 28, why: 'recalled by his provincial', replace } })), `${choice === 'ask' ? 'The provincial cannot spare him longer. ' : ''}${titleOf(c)} will leave in four weeks.`);
    },
  },
  agreement: {
    title: (n) => `${n}’s agreement ends this summer`,
    text: (c, s) => `${c ? `${titleOf(c)}’s` : 'His'} bishop writes: the agreement under which he serves here (c. 271) ends on July 1, ${Math.max(yearOf(s), c?.agreementUntil ?? 0)}. Will you send him home, ask for more time, or invite him to stay for good?`,
    options: () => [
      { id: 'home', label: 'Thank his bishop and send him home on July 1', detail: 'He leaves with the gratitude of his parish.' },
      { id: 'extend', label: 'Ask his bishop for three more years', detail: 'His bishop may need him back. If he agrees, you send a gift of $15,000 to his diocese, as is customary.' },
      { id: 'incardinate', label: 'Invite him to be incardinated here (c. 268 §1)', detail: 'After five years, if he asks in writing and neither bishop objects within four months, he belongs to this archdiocese for good. He may prefer to go home.'},
    ],
    fallback: 'home',
    apply: (s, m, choice, rnd) => {
      const c = s.clergy.find((x) => x.id === m.clericId);
      if (!c) return s;
      const year = Math.max(yearOf(s), c.agreementUntil ?? 0);
      const goHome = (next: GameState, text: string) => addLog(update(next, c.id, (x) => ({ ...x, leaving: { week: julyFirst(year), why: 'returned to his diocese at the end of his agreement' } })), text);
      const extend = (next: GameState, pre: string) =>
        rnd() < Math.min(0.95, 0.7 * archbishopFx(next).rome)
          ? addLog(spend(update(next, c.id, (x) => ({ ...x, agreementUntil: year + 3, history: [...x.history, { year, text: `His bishop extends his agreement to ${year + 3}` }] })), 15_000), `${pre}His bishop agrees: ${titleOf(c)} will serve here until July 1, ${year + 3}. You send $15,000 to his diocese.`, 'good')
          : goHome(next, `${pre}His bishop needs him at home. ${titleOf(c)} will leave on July 1.`);
      if (choice === 'extend') return extend(s, '');
      if (choice === 'incardinate') {
        if (wouldStay(c)) {
          const next = update(s, c.id, (x) => ({ ...mood(x, 10), kind: 'diocesan', community: undefined, agreementUntil: undefined, history: [...x.history, { year, text: 'Incardinated in the archdiocese (c. 268 §1)' }] }));
          return addLog(next, `${titleOf(c)} accepts gladly. He writes to both bishops; neither objects, and he is incardinated in the archdiocese (c. 268 §1).`, 'good');
        }
        const next = c.traits.includes('lonely') && !c.known.includes('lonely') ? update(s, c.id, (x) => ({ ...x, known: [...x.known, 'lonely'] })) : s;
        return extend(next, `${titleOf(c)} is grateful, but he misses his family and his people and cannot stay for good. He would gladly serve a few more years, so you ask his bishop. `);
      }
      return goHome(s, `You thank ${titleOf(c)}’s bishop. ${titleOf(c)} will go home on July 1.`);
    },
  },
};

export function matterName(s: GameState, m: Matter): string {
  const c = s.clergy.find((x) => x.id === m.clericId);
  return c ? titleOf(c) : s.necrology?.find((x) => x.id === m.clericId)?.title ?? 'a cleric';
}

export function decideMatter(s: GameState, id: string, choice: string, auto = false): GameState {
  const m = s.matters?.find((x) => x.id === id);
  if (!m) return s;
  const def = MATTERS[m.kind];
  const c = s.clergy.find((x) => x.id === m.clericId);
  const opt = def.options(c, s, m).find((o) => o.id === choice && !o.disabled);
  if (!opt) return s;
  let seed = s.rngSeed;
  const rnd = () => {
    const [v, n] = randomRange(seed, 0, 1);
    seed = n;
    return v;
  };
  let next: GameState = { ...s, matters: (s.matters ?? []).filter((x) => x.id !== id) };
  if (auto) next = addLog(next, `${def.title(matterName(s, m))}: you did not decide in time, so the usual course is taken.`);
  next = def.apply(next, m, choice, rnd);
  return { ...next, rngSeed: seed };
}

/** Test mode: make a matter happen now, to a suitable man. */
export function testMatter(s: GameState, kind: MatterKind, id?: string): GameState {
  const fits: Record<MatterKind, (c: Cleric) => boolean> = {
    illness: (c) => c.status === 'active',
    funeral: (c) => c.status === 'retired',
    burnout: (c) => c.status === 'active' && isPriest(c),
    discernment: (c) => c.status === 'active' && c.kind === 'diocesan',
    laicization: (c) => c.status === 'active' && c.kind === 'diocesan',
    recall: (c) => c.status === 'active' && c.kind === 'religious' && !c.leaving,
    agreement: (c) => c.status === 'active' && c.kind === 'extern' && !c.leaving,
  };
  const c = s.clergy.find((x) => (id ? x.id === id : fits[kind](x) && !s.matters?.some((m) => m.clericId === x.id)));
  if (!c) return s;
  return trigger(s, c, kind);
}

function trigger(s: GameState, c: Cleric, kind: MatterKind, rnd: () => number = Math.random): GameState {
  if (kind === 'funeral') return die(s, c.id);
  const m: Matter = { id: `${kind}-${c.id}-${s.weekStart}`, clericId: c.id, kind, week: s.weekStart, due: s.weekStart + Math.max(1, (kind === 'agreement' ? 8 : 3) + archbishopFx(s).matterWeeks) * 7 };
  let next = addMatter(s, m);
  if (kind === 'illness') next = update(next, c.id, (x) => fit(x, -(20 + rnd() * 15)));
  if (kind === 'burnout') next = update(next, c.id, (x) => mood(x, -6));
  if (kind === 'laicization') next = update(next, c.id, (x) => ({ ...x, status: 'leave', leave: { until: s.weekStart + 52 * 7, kind: 'discernment' } }));
  return addLog(next, `${MATTERS[kind].title(titleOf(c))}. Decide under Clergy.`, kind === 'agreement' || kind === 'recall' ? 'neutral' : 'bad');
}

/** The chance he dies this week. */
function deathChance(c: Cleric, age: number): number {
  const base = age >= 90 ? 0.003 : age >= 80 ? 0.0012 : age >= 70 ? 0.0004 : 0.00005;
  return base * (c.health < 30 ? 3 : c.health < 50 ? 1.5 : 1);
}

// ---- Each week ----

export function advanceClergyLife(state: GameState): { state: GameState; cost: number } {
  let seed = state.rngSeed;
  const rnd = () => {
    const [v, n] = randomRange(seed, 0, 1);
    seed = n;
    return v;
  };
  let s = state;
  const year = yearOf(s);
  const end = s.weekStart + 6;

  // Salaries and the fund.
  let cost = clergySalaries(s);
  const fund = fundWeek(s, rnd);
  s = fund.state;
  cost += fund.cost;

  // Spirits: pay and the fund's health.
  const pay = payOf(s);
  const r = fundedRatio(s);
  const salaryMood = pay.salary === 'modest' ? -0.04 : pay.salary === 'generous' ? 0.04 : 0;
  const pensionMood = pay.pension === 'modest' ? -0.04 : pay.pension === 'generous' ? 0.04 : 0;
  const worry = r < 0.6 ? -0.03 : r >= 0.85 ? 0.01 : 0;
  s = {
    ...s,
    clergy: s.clergy.map((c) => {
      if (c.status === 'retired') return drawsPension(c) ? mood(c, pensionMood + worry * 1.5) : c;
      if (!isPriest(c) && c.kind !== 'transitional-deacon') return c;
      return mood(c, salaryMood + (c.kind === 'diocesan' ? worry : 0));
    }),
  };

  // Leaves end; those leaving go.
  for (const c of [...s.clergy]) {
    if (c.leave && s.weekStart >= c.leave.until) {
      const k = c.leave.kind;
      if (k === 'studies') {
        const degree = c.studying ?? 'STL';
        s = update(s, c.id, (x) => {
          const { leave: _l, studying: _d, ...rest } = x;
          return { ...rest, status: 'active' as const, degrees: [...x.degrees, degree], morale: Math.min(100, x.morale + 6), skills: { ...x.skills, preaching: Math.min(10, x.skills.preaching + 1) }, assignment: { role: 'none' as const, since: toYMD(s.weekStart).year }, history: [...x.history, { year: toYMD(s.weekStart).year, text: `Earned the ${degree} in Rome` }] };
        });
        s = addLog(s, `${titleOf(c)} returns from Rome with the ${degree}. He can now teach in a seminary; give him an assignment.`, 'good');
        continue;
      }
      if (k === 'suspended') {
        // After a year he asks to return; you may give him a new assignment.
        s = update(s, c.id, (x) => {
          const { leave: _l, ...rest } = x;
          return { ...rest, status: 'active' as const, morale: Math.max(30, x.morale), assignment: { role: 'none' as const, since: toYMD(s.weekStart).year } };
        });
        s = addLog(s, `${titleOf(c)}’s suspension ends; he has accepted correction and asks to serve again. He is without assignment until you give him one.`);
        continue;
      }
      if (k === 'petition') {
        s = depart(s, c.id);
        s = addLog(s, `The Holy See grants ${c.name}’s petition: he is dispensed from the obligations of the priesthood, celibacy included, and loses the clerical state (c. 290–292). He remains a priest forever, but may no longer minister as one, save to absolve someone in danger of death (c. 976). You pray for him.`);
        continue;
      }
      if (k === 'discernment') {
        const stays = rnd() < 0.45 + (c.morale - 30) / 100 + (c.traits.includes('devout') ? 0.2 : 0);
        if (!stays) {
          s = update(s, c.id, (x) => ({ ...x, leave: { until: s.weekStart + 52 * 7, kind: 'discernment' } }));
          s = addMatter(s, { id: `laicization-${c.id}-${s.weekStart}`, clericId: c.id, kind: 'laicization', week: s.weekStart, due: s.weekStart + 21 });
          s = addLog(s, `${titleOf(c)} asks to leave the priesthood. Decide under Clergy.`, 'bad');
          continue;
        }
      }
      const back = update(s, c.id, (x) => {
        const { leave: _l, ...rest } = x;
        const y = { ...rest, status: 'active' as const };
        if (k === 'illness') return mood(fit(y, 25), 5);
        if (k === 'sabbatical') return mood(fit(y, 8), 28);
        return { ...y, morale: Math.max(y.morale, 62) };
      });
      s = addLog(back, k === 'illness' ? `${titleOf(c)} is well again and returns to his parish.` : k === 'sabbatical' ? `${titleOf(c)} returns from his sabbatical, rested and glad to be back.` : `${titleOf(c)} returns to ministry, his vocation renewed.`, 'good');
    }
    if (c.leaving && end >= c.leaving.week) {
      const replacement = c.leaving.replace ? newFriar(s, c, rnd) : undefined;
      s = depart(s, c.id);
      if (replacement) s = { ...s, clergy: [...s.clergy, replacement] };
      s = addLog(s, `${titleOf(c)} leaves the archdiocese, ${c.leaving.why}, with your thanks and his people’s.${replacement ? ` The provincial presents ${titleOf(replacement)} in his place, and you appoint him (c. 682 §1).` : needsPastor(s, c)}`);
    }
  }

  // Death comes to every man.
  for (const c of [...s.clergy]) {
    if (rnd() < deathChance(c, year - c.born)) s = die(s, c.id);
  }

  // A priest lent by his bishop: his agreement comes up in the year it ends.
  for (const c of s.clergy) {
    if (c.kind === 'extern' && c.status === 'active' && !c.leaving && c.agreementUntil === year && s.weekStart >= dn(year, 1, 1) && !s.matters?.some((m) => m.clericId === c.id && m.kind === 'agreement')) {
      s = trigger(s, c, 'agreement', rnd);
    }
  }

  // At most one new matter of chance a week.
  const free = (c: Cleric) => c.status === 'active' && !c.leaving && !s.matters?.some((m) => m.clericId === c.id);
  for (const c of s.clergy.filter(free)) {
    const age = year - c.born;
    const alone = isPastorRole(c.assignment.role) && !s.clergy.some((x) => x.status === 'active' && x.assignment.parishId === c.assignment.parishId && x.assignment.role === 'vicar');
    let kind: MatterKind | undefined;
    if (rnd() < 0.0003 + Math.max(0, age - 50) * 0.00003) kind = 'illness';
    else if (isPriest(c) && rnd() < (c.morale < 38 ? 0.015 : c.traits.includes('workaholic') && alone ? 0.003 : 0)) kind = 'burnout';
    else if (c.kind === 'diocesan' && c.morale < 25 && rnd() < 0.01) kind = 'discernment';
    // A Franciscan archbishop has his brothers' goodwill: the friars are recalled half as often.
    else if (c.kind === 'religious' && rnd() < 0.001 * (['ofm', 'cap'].includes(s.archbishop?.order ?? '') ? 0.5 : 1)) kind = 'recall';
    if (kind) {
      s = trigger(s, c, kind, rnd);
      break;
    }
  }

  // Matters not decided in time take their usual course.
  s = { ...s, rngSeed: seed };
  for (const m of (s.matters ?? []).filter((x) => s.weekStart >= x.due)) s = decideMatter(s, m.id, MATTERS[m.kind].fallback, true);
  return { state: s, cost };
}

/** Why he is on leave. */
export function leaveLabel(c: Cleric): string {
  switch (c.leave?.kind) {
    case 'illness': return 'On leave to recover his health';
    case 'sabbatical': return 'On sabbatical';
    case 'discernment': return 'On a leave of absence, discerning';
    case 'petition': return 'On leave; his petition is with the Holy See';
    case 'suspended': return 'Suspended from ministry (c. 1333)';
    case 'investigation': return 'On administrative leave while an allegation is investigated';
    case 'studies': return `Studying in Rome for the ${c.studying ?? 'licentiate'}`;
    default: return 'On leave';
  }
}
