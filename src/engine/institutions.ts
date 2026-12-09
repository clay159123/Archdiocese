import { activeWeek } from './activeFx';
import { lawFx, optionOf } from './synod';
import type { GameState } from '../types';
import type { LayPerson } from '../data/clergy/curia';
import { AGENCIES, DIRECTORS, STARTING_SCHOOLS, type AgencyId } from '../data/institutions';
import { addLog, clamp, formatMoney } from './log';
import { bump, eventDef, openEvent, registerEvent, registerOpener } from './events';
import { randomRange } from './rng';
import { riskOf, seekConsent } from './councils';
import type { Holder } from './curia';

// The archdiocese's institutions (9c): parish schools, Catholic Charities, the cemeteries, and the Catholic hospital
// system. Each has a director you hire, one lever you set, and business that can come to you or go to its director
// (the delegation panel).

export type Tuition = 'low' | 'standard' | 'high';
export interface School { capacity: number; enrollment: number; tuition: Tuition }
export interface Institutions {
  directors: Partial<Record<AgencyId, string>>;
  schools: Record<string, School>;
  charities: 'lean' | 'standard' | 'generous';
  perpetual: 'minimum' | 'sound' | 'generous';
  careFund: number;
  columbarium?: boolean;
  /** How faithfully the hospital system keeps the Ethical and Religious Directives, 0-100. */
  fidelity: number;
}

export function defaultInstitutions(empty = false): Institutions {
  const directors: Institutions['directors'] = {};
  if (!empty) for (const a of AGENCIES) directors[a.id] = DIRECTORS[a.id].find((d) => d.starting)?.id;
  const schools: Record<string, School> = {};
  for (const [pid, d] of Object.entries(STARTING_SCHOOLS)) schools[pid] = { ...d, tuition: 'standard' };
  return { directors, schools, charities: 'standard', perpetual: 'sound', careFund: 2_000_000, fidelity: 75 };
}

export const institutionsOf = (s: GameState): Institutions => s.institutions ?? defaultInstitutions();
const withInst = (s: GameState, i: Institutions): GameState => ({ ...s, institutions: i });

export function directorOf(s: GameState, a: AgencyId): LayPerson | undefined {
  const id = institutionsOf(s).directors[a];
  return id ? DIRECTORS[a].find((d) => d.id === id) : undefined;
}

/** For the delegation panel: the director acts for you, as an officer of the curia does. */
export function directorHolder(s: GameState, a: AgencyId): Holder | undefined {
  const d = directorOf(s, a);
  return d ? { kind: 'lay', person: d } : undefined;
}

/** How well an agency is run (its director's administration): 0.85 with no director, up to about 1.05 with a fine one. */
const run = (s: GameState, a: AgencyId) => (directorOf(s, a) ? 0.87 + directorOf(s, a)!.administration * 0.02 : 0.85);
/** How well its money is kept (its director's finance): costs lower and revenue higher, 0.85 to about 1.05. */
const thrift = (s: GameState, a: AgencyId) => (directorOf(s, a) ? 0.87 + directorOf(s, a)!.finance * 0.02 : 0.85);

/** The archdiocese pays a quarter of a director's salary; the agency's own budget the rest. */
export const SALARY_SHARE = 0.25;

// ---- Levers ----

export const TUITION: Record<Tuition, { label: string; share: number; subsidy: number }> = {
  low: { label: 'Low: most families can afford it', share: 0.95, subsidy: 7 },
  standard: { label: 'Standard', share: 0.8, subsidy: 3 },
  high: { label: 'High: the school pays its way', share: 0.6, subsidy: 0.5 },
};
export const CHARITIES: Record<Institutions['charities'], { label: string; cost: number; engagement: number; faith: number }> = {
  lean: { label: 'Lean', cost: 1_000, engagement: 0.015, faith: 0 },
  standard: { label: 'Standard', cost: 3_000, engagement: 0.04, faith: 0.01 },
  generous: { label: 'Generous', cost: 7_000, engagement: 0.07, faith: 0.02 },
};
export const PERPETUAL: Record<Institutions['perpetual'], { label: string; share: number }> = {
  minimum: { label: 'The minimum (15% to perpetual care)', share: 0.15 },
  sound: { label: 'Sound (25%)', share: 0.25 },
  generous: { label: 'Generous (40%)', share: 0.4 },
};

export const SCHOOL_COST = 1_500_000;

export function setLever(s: GameState, key: 'charities' | 'perpetual', value: string): GameState {
  const i = institutionsOf(s);
  if (key === 'charities' && value in CHARITIES) return withInst(s, { ...i, charities: value as Institutions['charities'] });
  if (key === 'perpetual' && value in PERPETUAL) return withInst(s, { ...i, perpetual: value as Institutions['perpetual'] });
  return s;
}

export function setTuition(s: GameState, parishId: string, t: Tuition): GameState {
  const i = institutionsOf(s);
  if (!i.schools[parishId] || !(t in TUITION)) return s;
  return withInst(s, { ...i, schools: { ...i.schools, [parishId]: { ...i.schools[parishId], tuition: t } } });
}

export function hireDirector(s: GameState, a: AgencyId, id: string | null): GameState {
  const i = institutionsOf(s);
  const d = id ? DIRECTORS[a].find((x) => x.id === id) : undefined;
  if (id && !d) return s;
  const info = AGENCIES.find((x) => x.id === a)!;
  const next = withInst(s, { ...i, directors: { ...i.directors, [a]: d?.id } });
  return addLog(next, d ? `You name ${d.name}${d.credentials ? `, ${d.credentials}` : ''}, ${info.director}.` : `The office of ${info.director} is vacant.`);
}

/** Opens a parish school: extraordinary administration, so the councils must consent (c. 1277). */
export function openSchool(s: GameState, parishId: string): GameState {
  const i = institutionsOf(s);
  const p = s.parishes.find((x) => x.id === parishId);
  if (!p || p.church || i.schools[parishId]) return s;
  if (s.resources.treasury < SCHOOL_COST) return addLog(s, `A school for ${p.name} would cost ${formatMoney(SCHOOL_COST)}; the treasury cannot pay it yet.`, 'bad');
  const vote = seekConsent(s, `school-${parishId}`, riskOf(SCHOOL_COST, s.resources.treasury));
  if (!vote.passed) return addLog(s, `The councils will not consent to a school at ${p.name} now (${vote.summary}).`, 'bad');
  const next = withInst(bump(s, { treasury: -SCHOOL_COST, engagement: 1 }), { ...i, schools: { ...i.schools, [parishId]: { capacity: 250, enrollment: 40, tuition: 'standard' } } });
  return addLog(next, `With the councils' consent (${vote.summary}), ${p.name} opens a parish school: ${formatMoney(SCHOOL_COST)}, room for 250 children. You recognize it as a Catholic school (c. 803).`, 'good');
}

export function closeSchool(s: GameState, parishId: string, why = 'By your decision'): GameState {
  const i = institutionsOf(s);
  const p = s.parishes.find((x) => x.id === parishId);
  const sc = i.schools[parishId];
  if (!sc) return s;
  const schools = { ...i.schools };
  delete schools[parishId];
  return addLog(bump(withInst(s, { ...i, schools }), { engagement: -1.5 }), `${why}, the school of ${p?.name ?? 'the parish'} closes in June; its ${Math.round(sc.enrollment)} children must find other schools.`, 'bad');
}

// ---- The week ----

/** What the institutions bring and cost this week, for the simulation. */
export function institutionsWeek(s: GameState): { income: number; expenses: number; engagement: number; faith: number } {
  const i = institutionsOf(s);
  const families = s.parishes.reduce((n, p) => n + p.families, 0);
  let expenses = 0;
  let engagement = 0;
  let faith = 0;
  for (const [pid, sc] of Object.entries(i.schools)) {
    if (!s.parishes.some((p) => p.id === pid)) continue;
    expenses += sc.enrollment * TUITION[sc.tuition].subsidy * (2 - thrift(s, 'schools'));
    engagement += 0.006 * (sc.enrollment / sc.capacity);
  }
  const ch = CHARITIES[i.charities];
  expenses += ch.cost;
  engagement += ch.engagement * (directorOf(s, 'charities') ? run(s, 'charities') : 0.5);
  faith += ch.faith;
  // The cemeteries sell graves and niches; a share goes to perpetual care.
  const revenue = families * 0.45 * thrift(s, 'cemeteries') + (i.columbarium ? 2_500 : 0);
  const income = revenue * (1 - PERPETUAL[i.perpetual].share);
  faith += (i.fidelity - 60) / 20_000;
  expenses += AGENCIES.reduce((n, a) => n + (directorOf(s, a.id)?.salary ?? 0) * SALARY_SHARE, 0);
  return { income: Math.round(income), expenses: Math.round(expenses), engagement, faith };
}

/** A parish's school draws families to Mass: up to 1.5 points of attendance when full. */
export function schoolAttendance(s: GameState, parishId: string): number {
  const sc = institutionsOf(s).schools[parishId];
  return sc ? 1.5 * Math.min(1, sc.enrollment / sc.capacity) : 0;
}

/** Enrollment, the perpetual-care fund, the hospital's fidelity, and now and then a matter for you or the director. */
export function advanceInstitutions(state: GameState): GameState {
  let seed = state.rngSeed;
  const rnd = () => {
    const [v, n] = randomRange(seed, 0, 1);
    seed = n;
    return v;
  };
  const i = institutionsOf(state);
  const schools: Record<string, School> = {};
  for (const [pid, sc] of Object.entries(i.schools)) {
    const p = state.parishes.find((x) => x.id === pid);
    if (!p) continue;
    const target = Math.min(sc.capacity, sc.capacity * TUITION[sc.tuition].share * clamp(0.55 + p.attendance / 50, 0.5, 1.1) * run(state, 'schools') * lawFx(state).enrollment * activeWeek(state).enrollment);
    schools[pid] = { ...sc, enrollment: Math.round(clamp(sc.enrollment + (target - sc.enrollment) * 0.02 + (rnd() - 0.5) * 2, 0, sc.capacity) * 10) / 10 };
  }
  const families = state.parishes.reduce((n, p) => n + p.families, 0);
  const revenue = families * 0.45 * thrift(state, 'cemeteries') + (i.columbarium ? 2_500 : 0);
  const health = directorOf(state, 'health');
  const fidelity = clamp(i.fidelity + ((health ? 50 + health.administration * 5 : 45) - i.fidelity) * 0.01, 0, 100);
  let s: GameState = withInst(state, { ...i, schools, careFund: Math.round(i.careFund + revenue * PERPETUAL[i.perpetual].share), fidelity: Math.round(fidelity * 10) / 10 });
  const pending = (k: string) => (s.events ?? []).some((e) => e.kind === k);
  // A school that can no longer stand.
  const weak = Object.entries(schools).find(([, sc]) => sc.enrollment < sc.capacity * 0.4);
  if (weak && !pending('school-struggles') && rnd() < 0.05) s = openEvent(s, { kind: 'school-struggles', week: s.weekStart, due: s.weekStart + 42, data: { parish: weak[0] } });
  // Routine business never piles up: at most two such cards at once.
  const routine = (s.events ?? []).filter((e) => eventDef(e.kind)?.category === 'routine').length;
  if (Object.keys(schools).length && routine < 2 && !pending('religion-teacher') && rnd() < 0.08) s = OPEN['religion-teacher'](s, rnd);
  if (!pending('grant-strings') && rnd() < 1 / 130) s = OPEN['grant-strings'](s, rnd);
  if (!pending('disaster') && rnd() < 1 / 150) s = OPEN.disaster(s, rnd);
  if (!i.columbarium && !pending('columbarium') && rnd() < 1 / 200) s = OPEN.columbarium(s, rnd);
  if (i.perpetual === 'minimum' && !pending('cemetery-neglect') && rnd() < 1 / 100) s = OPEN['cemetery-neglect'](s, rnd);
  if (!pending('hospital-partnership') && rnd() < 1 / 160) s = OPEN['hospital-partnership'](s, rnd);
  return { ...s, rngSeed: seed };
}

// ---- Events ----

const TEACHERS = ['Ms. Laura Bennett', 'Mr. David Okoro', 'Mrs. Ana Silva', 'Mr. Kevin Walsh', 'Ms. Grace Kim', 'Mrs. Joan Murphy', 'Mr. Luis Ortega'];
const schoolName = (s: GameState, pid: unknown) => s.parishes.find((p) => p.id === pid)?.name.replace(/ Parish$/, '') ?? 'a parish';

const OPEN: Record<string, (s: GameState, rnd: () => number) => GameState> = {
  'religion-teacher': (s, rnd) => {
    const pids = Object.keys(institutionsOf(s).schools).filter((p) => s.parishes.some((x) => x.id === p));
    if (!pids.length) return s;
    return openEvent(s, { kind: 'religion-teacher', week: s.weekStart, due: s.weekStart + 21, data: { parish: pids[Math.floor(rnd() * pids.length)], teacher: TEACHERS[Math.floor(rnd() * TEACHERS.length)], variant: rnd() < 0.75 ? 'new' : 'dissent' } });
  },
  'grant-strings': (s, rnd) => openEvent(s, { kind: 'grant-strings', week: s.weekStart, due: s.weekStart + 28, data: { amount: Math.round((180 + rnd() * 160) / 10) * 10_000 } }),
  disaster: (s, rnd) => openEvent(s, { kind: 'disaster', week: s.weekStart, due: s.weekStart + 7, data: { what: ['a flood along the river', 'a wildfire on the edge of the city', 'a tornado through the south side'][Math.floor(rnd() * 3)] } }),
  columbarium: (s) => openEvent(s, { kind: 'columbarium', week: s.weekStart, due: s.weekStart + 42, data: { cost: 400_000 } }),
  'cemetery-neglect': (s) => openEvent(s, { kind: 'cemetery-neglect', week: s.weekStart, due: s.weekStart + 21, data: { cost: 120_000 } }),
  'hospital-partnership': (s) => openEvent(s, { kind: 'hospital-partnership', week: s.weekStart, due: s.weekStart + 35, data: {} }),
};
for (const [k, f] of Object.entries(OPEN)) registerOpener(k, f);
registerOpener('school-struggles', (s) => {
  const pid = Object.keys(institutionsOf(s).schools)[0];
  return pid ? openEvent(s, { kind: 'school-struggles', week: s.weekStart, due: s.weekStart + 42, data: { parish: pid } }) : s;
});

registerEvent({
  kind: 'religion-teacher',
  category: 'routine',
  title: (ev) => (ev.data?.variant === 'dissent' ? 'A religion teacher dissents' : 'A religion teacher to approve'),
  text: (ev, s) => ev.data?.variant === 'dissent'
    ? `${ev.data?.teacher}, who teaches religion at ${schoolName(s, ev.data?.parish)} School, has publicly taught against the Church's teaching on a grave matter. Parents have written to you. You may remove a teacher of religion for reasons of doctrine or life (c. 805).`
    : `${schoolName(s, ev.data?.parish)} School asks you to approve ${ev.data?.teacher} to teach religion (c. 805): a good teacher, newly hired, without catechetical certification.`,
  options: (ev) => ev.data?.variant === 'dissent'
    ? [
        { id: 'meet', label: 'Meet with the teacher first', detail: 'Often a teacher, heard and corrected, teaches faithfully after.' },
        { id: 'withdraw', label: 'Withdraw the approval', detail: 'Clear, and lawful; some parents and staff are upset.' },
        { id: 'keep', label: 'Let it pass', detail: 'Quiet now; the parents who wrote do not forget.' },
      ]
    : [
        { id: 'formation', label: 'Approve, with certification within a year', detail: '$2,000 for the course; better teaching.' },
        { id: 'approve', label: 'Approve', detail: 'The usual course.' },
        { id: 'withhold', label: 'Withhold approval', detail: 'The school must find another teacher.' },
      ],
  // With certification required by law (9e), the usual course includes it.
  fallback: (ev, s) => (ev.data?.variant === 'dissent' ? 'meet' : optionOf(s, 'catechists') === 'required' ? 'formation' : 'approve'),
  apply: (s, ev, choice, rnd) => {
    const who = String(ev.data?.teacher);
    const school = schoolName(s, ev.data?.parish);
    if (ev.data?.variant === 'dissent') {
      if (choice === 'withdraw') return addLog(bump(s, { engagement: -0.3, faith: 0.3 }), `You withdraw ${who}'s approval to teach religion at ${school} School (c. 805).`);
      if (choice === 'keep') return addLog(bump(s, { faith: -0.4, engagement: -0.3 }), `${who} goes on teaching at ${school} School; the parents who wrote are not answered.`);
      return rnd() < 0.65
        ? addLog(bump(s, { faith: 0.2 }), `${who} meets with you, listens, and agrees to teach what the Church teaches.`, 'good')
        : addLog(bump(s, { engagement: -0.2 }), `${who} will not change, and resigns from ${school} School.`);
    }
    if (choice === 'withhold') return addLog(s, `You withhold approval; ${school} School looks for another religion teacher.`);
    if (choice === 'formation') return addLog(bump(s, { treasury: -2_000, faith: 0.1 }), `${who} is approved to teach religion at ${school} School, and enrolls in catechetical certification.`);
    return addLog(s, `${who} is approved to teach religion at ${school} School.`);
  },
});

registerEvent({
  kind: 'school-struggles',
  category: 'admin',
  title: (ev, s) => `${schoolName(s, ev.data?.parish)} School is struggling`,
  text: (ev, s) => {
    const sc = institutionsOf(s).schools[String(ev.data?.parish)];
    return `${schoolName(s, ev.data?.parish)} School has ${Math.round(sc?.enrollment ?? 0)} children in room for ${sc?.capacity ?? 0}. Every empty seat costs the parish and the archdiocese.`;
  },
  options: (ev, s) => {
    const others = Object.keys(institutionsOf(s).schools).filter((p) => p !== ev.data?.parish);
    return [
      { id: 'aid', label: 'Tuition assistance', detail: `${formatMoney(150_000)} a year from now, and low tuition: the families who left can come back.` },
      { id: 'regional', label: 'Join it to a regional school', detail: others.length ? 'Most of its children move to the nearest other school; its building closes.' : 'There is no other school.', disabled: others.length ? undefined : 'There is no other school to join.' },
      { id: 'close', label: 'Close it in June', detail: 'Saves its subsidy; a hard loss for the parish.' },
    ];
  },
  fallback: (ev, s) => (Object.keys(institutionsOf(s).schools).some((p) => p !== ev.data?.parish) ? 'regional' : 'close'),
  apply: (s, ev, choice) => {
    const pid = String(ev.data?.parish);
    const i = institutionsOf(s);
    const sc = i.schools[pid];
    if (!sc) return s;
    if (choice === 'aid') return addLog(bump(withInst(s, { ...i, schools: { ...i.schools, [pid]: { ...sc, tuition: 'low' } } }), { treasury: -150_000, engagement: 0.5 }), `Tuition assistance for ${schoolName(s, pid)} School: ${formatMoney(150_000)}, and tuition lowered.`, 'good');
    if (choice === 'regional') {
      const into = Object.keys(i.schools).filter((p) => p !== pid).sort((a, b) => (i.schools[a].capacity - i.schools[a].enrollment) - (i.schools[b].capacity - i.schools[b].enrollment)).pop()!;
      const moved = Math.round(sc.enrollment * 0.6);
      const schools = { ...i.schools, [into]: { ...i.schools[into], enrollment: Math.min(i.schools[into].capacity, i.schools[into].enrollment + moved) } };
      delete schools[pid];
      return addLog(bump(withInst(s, { ...i, schools }), { engagement: -0.6 }), `${schoolName(s, pid)} School joins ${schoolName(s, into)} School as one regional school; ${moved} children move with it.`);
    }
    return closeSchool(s, pid, 'For want of children');
  },
});

registerEvent({
  kind: 'grant-strings',
  category: 'doctrine',
  title: () => 'A government grant, with strings',
  text: (ev) => `The state offers Catholic Charities ${formatMoney(Number(ev.data?.amount))} for its refugee and family services, but the contract requires referrals for services contrary to the Church's moral teaching. To accept it as written would be to cooperate in them.`,
  options: () => [
    { id: 'negotiate', label: 'Seek a conscience exemption', detail: 'A skilled director may win it; if not, the grant is lost.' },
    { id: 'decline', label: 'Decline the grant', detail: 'The work goes on, smaller.' },
    { id: 'accept', label: 'Accept as written', detail: 'The money, and a scandal: the Church’s charity cannot do what the Church forbids.' },
  ],
  fallback: () => 'decline',
  apply: (s, ev, choice, rnd) => {
    const amount = Number(ev.data?.amount);
    if (choice === 'accept') return addLog(bump(s, { treasury: amount, faith: -1.5, engagement: -1 }), `Catholic Charities accepts the grant as written: ${formatMoney(amount)}. The Catholic press and many of your priests are scandalized.`, 'bad');
    if (choice === 'decline') return addLog(bump(s, { faith: 0.2 }), 'Catholic Charities declines the grant. The work goes on, on what the faithful give.');
    const skill = directorOf(s, 'charities')?.administration ?? 4;
    return rnd() < 0.25 + skill * 0.06
      ? addLog(bump(s, { treasury: amount, engagement: 0.5 }), `${directorOf(s, 'charities')?.name ?? 'Catholic Charities'} wins a conscience exemption: the grant, ${formatMoney(amount)}, without the strings.`, 'good')
      : addLog(s, 'The state will not grant an exemption; Catholic Charities declines the grant.');
  },
});

registerEvent({
  kind: 'disaster',
  category: 'admin',
  title: () => 'Disaster in the city',
  text: (ev) => `After ${ev.data?.what}, hundreds of families have lost their homes. Catholic Charities is on the ground; it needs help.`,
  options: () => [
    { id: 'collection', label: 'A second collection in every parish', detail: 'The faithful give; the Church is seen at its best.' },
    { id: 'treasury', label: `${formatMoney(100_000)} from the treasury, at once`, detail: 'Fastest; the archdiocese pays.' },
    { id: 'parishes', label: 'Leave it to the nearby parishes', detail: 'They do what they can.' },
  ],
  fallback: () => 'collection',
  apply: (s, _ev, choice) => {
    if (choice === 'treasury') return addLog(bump(s, { treasury: -100_000, engagement: 3 }), `The archdiocese gives ${formatMoney(100_000)} to Catholic Charities' disaster relief at once.`, 'good');
    if (choice === 'parishes') return addLog(bump(s, { engagement: 0.5 }), 'The nearby parishes open their halls and kitchens.');
    return addLog(bump(s, { engagement: 2, faith: 0.5 }), 'A second collection in every parish raises what the families need; Catholic Charities rebuilds homes for a year.', 'good');
  },
});

registerEvent({
  kind: 'columbarium',
  category: 'admin',
  title: () => 'A columbarium for the cemetery',
  text: (ev) => `More families choose cremation, and the Church asks that ashes rest in a sacred place, not be scattered or kept at home (Ad resurgendum cum Christo, 2016). The Director of Cemeteries proposes a columbarium: ${formatMoney(Number(ev.data?.cost))}, paying for itself in niches.`,
  options: (_ev, s) => [
    { id: 'build', label: 'Build it', detail: 'Steady revenue, and a fitting place for the faithful departed.', disabled: s.resources.treasury < 400_000 ? 'The treasury cannot pay it now.' : undefined },
    { id: 'later', label: 'Not now', detail: 'It can wait.' },
  ],
  fallback: () => 'later',
  apply: (s, ev, choice) => {
    if (choice !== 'build') return addLog(s, 'The columbarium waits.');
    return addLog(bump(withInst(s, { ...institutionsOf(s), columbarium: true }), { treasury: -Number(ev.data?.cost) }), 'A columbarium is built and blessed at the Catholic cemetery.', 'good');
  },
});

registerEvent({
  kind: 'cemetery-neglect',
  category: 'admin',
  title: () => 'The cemetery is neglected',
  text: () => 'Families complain that graves are sunken and the grass is uncut; a newspaper has photographs. Too little has gone to perpetual care.',
  options: () => [
    { id: 'restore', label: `Restore the grounds (${formatMoney(120_000)}) and fund perpetual care soundly`, detail: 'And set the share to perpetual care at 25%.' },
    { id: 'ignore', label: 'Promise improvements', detail: 'Cheaper now; the families are not convinced.' },
  ],
  fallback: () => 'restore',
  apply: (s, _ev, choice) => {
    if (choice === 'ignore') return addLog(bump(s, { engagement: -2 }), 'The archdiocese promises improvements; the photographs stay in the paper.', 'bad');
    return addLog(bump(withInst(s, { ...institutionsOf(s), perpetual: 'sound' }), { treasury: -120_000, engagement: 0.5 }), 'The cemetery grounds are restored, and a sound share now goes to perpetual care.');
  },
});

registerEvent({
  kind: 'hospital-partnership',
  category: 'doctrine',
  title: () => 'A hospital partnership',
  text: () => 'The Catholic hospital system wants a joint venture with a large secular system to keep its rural hospitals open. As proposed, the shared facilities would provide procedures the Ethical and Religious Directives forbid (Part Six: no immediate material cooperation in intrinsically evil acts). The partnership needs your approval.',
  options: () => [
    { id: 'insist', label: 'Approve only with terms that keep the Directives', detail: 'A good delegate may win them; if not, the deal fails and a rural hospital may close.' },
    { id: 'approve', label: 'Approve as proposed', detail: 'The hospitals stay open; the Church’s witness is compromised.' },
    { id: 'refuse', label: 'Refuse the partnership', detail: 'Clear; the system will struggle.' },
  ],
  fallback: () => 'insist',
  apply: (s, _ev, choice, rnd) => {
    const i = institutionsOf(s);
    if (choice === 'approve') return addLog(bump(withInst(s, { ...i, fidelity: clamp(i.fidelity - 30, 0, 100) }), { faith: -1, engagement: 0.5 }), 'You approve the partnership as proposed. The rural hospitals stay open; Catholic ethicists and the press call it a betrayal of the Directives.', 'bad');
    if (choice === 'refuse') return addLog(bump(s, { engagement: -1 }), 'You refuse the partnership. The system closes a rural hospital’s maternity ward.', 'bad');
    const skill = directorOf(s, 'health')?.administration ?? 4;
    return rnd() < 0.3 + skill * 0.06
      ? addLog(bump(withInst(s, { ...i, fidelity: clamp(i.fidelity + 5, 0, 100) }), { engagement: 0.5 }), 'The partnership is signed on terms that keep the Ethical and Religious Directives; the rural hospitals stay open.', 'good')
      : addLog(bump(s, { engagement: -0.8 }), 'The secular system will not accept the Directives; the deal fails, and a rural hospital cuts its services.', 'bad');
  },
});

/** For "nobody in office": hire the best director for each agency you left vacant. */
export function hireAllDirectors(s: GameState): GameState {
  let t = s;
  for (const a of AGENCIES) {
    if (directorOf(t, a.id)) continue;
    const best = [...DIRECTORS[a.id]].sort((x, y) => y.administration - x.administration)[0];
    t = hireDirector(t, a.id, best.id);
  }
  return t;
}
