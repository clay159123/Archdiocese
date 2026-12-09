import type { GameState, Parish } from '../types';
import { addLog, clamp, formatMoney } from './log';
import { bump, cheer, openEvent, registerEvent, registerOpener, registerScheduled, schedule } from './events';
import { randomRange } from './rng';
import { effectiveSkills } from './archbishop';
import { isPastorRole, languageOf } from './assignments';
import { parishRef, titleOf } from './clergy';
import { holderOf } from './curia';
import { setParish } from './crisisEvents';

// The ordinary business of the see (6c): small requests that come most weeks. None holds up the week; left alone,
// each takes its usual course.

interface Routine {
  kind: string;
  /** Can it come now? */
  can?: (s: GameState) => boolean;
  data: (s: GameState, rnd: () => number) => Record<string, string | number>;
}

const ROUTINES: Routine[] = [];
const parish = (s: GameState, id: unknown): Parish | undefined => s.parishes.find((p) => p.id === id);
const pastorAt = (s: GameState, id: unknown) => s.clergy.find((c) => c.status === 'active' && c.assignment.parishId === id && isPastorRole(c.assignment.role));
const pickParish = (s: GameState, rnd: () => number, f: (p: Parish) => boolean = () => true) => {
  const list = s.parishes.filter(f);
  return list.length ? list[Math.floor(rnd() * list.length)] : s.parishes[0];
};
const skill = (s: GameState, k: 'preaching' | 'diplomacy' | 'pastoral') => (s.archbishop ? effectiveSkills(s.archbishop)[k] : 5);

function routine(r: Routine, def: Omit<Parameters<typeof registerEvent>[0], 'kind' | 'category'>) {
  ROUTINES.push(r);
  registerEvent({ ...def, kind: r.kind, category: 'routine' });
  registerOpener(r.kind, (s, rnd) => openRoutine(s, r, rnd));
}

function openRoutine(s: GameState, r: Routine, rnd: () => number): GameState {
  return openEvent(s, { kind: r.kind, week: s.weekStart, due: s.weekStart + 21, data: r.data(s, rnd), id: `${r.kind}-${s.weekStart}` });
}

// ---- A pastor wants a parish hall ----

routine(
  { kind: 'hall-loan', can: (s) => s.parishes.some((p) => p.id !== 'cathedral' && pastorAt(s, p.id)), data: (s, rnd) => {
    const p = pickParish(s, rnd, (x) => x.id !== 'cathedral' && !!pastorAt(s, x.id));
    return { parish: p.id, amount: Math.round((150_000 + p.families * 120) / 10_000) * 10_000 };
  } },
  {
    title: (ev, s) => `A loan for a new hall at ${parishRef(parish(s, ev.data?.parish)?.name) ?? 'a parish'}`,
    text: (ev, s) => {
      const pastor = pastorAt(s, ev.data?.parish);
      return `${pastor ? titleOf(pastor) : 'The pastor'} asks to borrow ${formatMoney(Number(ev.data?.amount))} from the archdiocese to build a parish hall: religious education, funerals, the food pantry. The parish would repay it over four years with a little interest.`;
    },
    options: () => [
      { id: 'lend', label: 'Lend it', detail: 'The hall goes up; the money comes back over four years.' },
      { id: 'half', label: 'Lend half; they raise the rest', detail: 'A smaller risk; the parish must work for it.' },
      { id: 'no', label: 'Not now', detail: 'The pastor is disappointed.' },
    ],
    fallback: () => 'no',
    apply: (s, ev, choice) => {
      const p = parish(s, ev.data?.parish);
      const pastor = pastorAt(s, ev.data?.parish);
      if (!p) return s;
      if (choice === 'no') return addLog(cheer(s, -4, (id) => id === pastor?.id), `You decline the loan for a hall at ${parishRef(p.name)}.`);
      const amount = Number(ev.data?.amount) * (choice === 'half' ? 0.5 : 1);
      let next = setParish(bump(s, { treasury: -amount }), p.id, (x) => ({ ...x, condition: clamp(x.condition + 6, 0, 100), attendance: clamp(x.attendance + 0.6, 2, 60) }));
      next = cheer(next, 4, (id) => id === pastor?.id);
      for (let y = 1; y <= 4; y++) next = schedule(next, { week: s.weekStart + y * 52 * 7, kind: 'loan-repaid', data: { parish: p.name, amount: Math.round((amount / 4) * 1.03) } });
      return addLog(next, `You lend ${formatMoney(amount)} to ${parishRef(p.name)} for its new hall.`, 'good');
    },
  },
);

registerScheduled('loan-repaid', (s, e) => addLog(bump(s, { treasury: Number(e.data?.amount) }), `${e.data?.parish} repays ${formatMoney(Number(e.data?.amount))} on its loan.`));

// ---- A new Mass ----

routine(
  { kind: 'mass-time', can: (s) => s.parishes.some((p) => languageOf(p)), data: (s, rnd) => {
    const p = pickParish(s, rnd, (x) => !!languageOf(x));
    return { parish: p.id, language: languageOf(p) ?? 'Spanish' };
  } },
  {
    title: (ev, s) => `A ${ev.data?.language ?? 'new'} Mass at ${parishRef(parish(s, ev.data?.parish)?.name) ?? 'a parish'}`,
    text: (ev, s) => `Families at ${parishRef(parish(s, ev.data?.parish)?.name)} ask for another Sunday Mass in ${ev.data?.language}: the one they have is standing room only. The pastor would need help to say it.`,
    options: (ev, s) => {
      const helpers = s.clergy.filter((c) => c.status !== 'leave' && c.languages.includes(String(ev.data?.language)) && c.assignment.parishId !== ev.data?.parish);
      return [
        { id: 'add', label: 'Add the Mass', detail: helpers.length ? `${titleOf(helpers[0])} can help on Sundays.` : 'The pastor takes it on himself, and is stretched.' },
        { id: 'no', label: 'Not yet', detail: 'Some families go elsewhere.' },
      ];
    },
    fallback: () => 'no',
    apply: (s, ev, choice) => {
      const p = parish(s, ev.data?.parish);
      if (!p) return s;
      if (choice === 'no') return addLog(setParish(s, p.id, (x) => ({ ...x, attendance: clamp(x.attendance - 0.4, 2, 60) })), `No new ${ev.data?.language} Mass at ${parishRef(p.name)} for now.`);
      const helper = s.clergy.find((c) => c.status !== 'leave' && c.languages.includes(String(ev.data?.language)) && c.assignment.parishId !== p.id);
      let next = setParish(s, p.id, (x) => ({ ...x, attendance: clamp(x.attendance + 1.4, 2, 60) }));
      next = helper ? cheer(next, 1, (id) => id === helper.id) : cheer(next, -3, (id) => id === pastorAt(s, p.id)?.id);
      return addLog(bump(next, { engagement: 0.3 }), `A new Sunday Mass in ${ev.data?.language} at ${parishRef(p.name)}${helper ? `, with ${titleOf(helper)} helping` : ''}. It is full from the first week.`, 'good');
    },
  },
);

// ---- A donor wants a name on something ----

routine(
  { kind: 'naming', data: (_s, rnd) => ({ amount: Math.round((50_000 + rnd() * rnd() * 450_000) / 5000) * 5000, what: ['the parish hall at St. Joseph', 'a stained-glass window', 'the new organ', 'the school library'][Math.floor(rnd() * 4)], family: ['Callaghan', 'Morales', 'Fitzpatrick', 'Nguyen', 'Kowalczyk', 'Hartmann'][Math.floor(rnd() * 6)] }) },
  {
    title: (ev) => (ev.data?.family ? `The ${ev.data.family} family’s gift` : 'A donor’s gift'),
    text: (ev) => `The ${ev.data?.family} family offers ${formatMoney(Number(ev.data?.amount))}, and would like ${ev.data?.what} to bear their name.`,
    options: (ev) => [
      { id: 'yes', label: 'Accept, with their name on it', detail: `${formatMoney(Number(ev.data?.amount))} to the treasury.` },
      { id: 'quiet', label: 'Ask whether they would give without the name', detail: 'Some donors prefer it; some give less.' },
      { id: 'no', label: 'Decline graciously', detail: 'Nothing given.' },
    ],
    fallback: () => 'yes',
    apply: (s, ev, choice, rnd) => {
      const amt = Number(ev.data?.amount);
      if (choice === 'no') return addLog(s, `You thank the ${ev.data?.family} family and decline.`);
      if (choice === 'quiet') {
        const gift = rnd() < 0.5 ? amt : Math.round(amt * 0.4);
        return addLog(bump(s, { treasury: gift, faith: 0.2 }), `The ${ev.data?.family} family gives ${formatMoney(gift)} without asking for their name.`, 'good');
      }
      return addLog(bump(s, { treasury: amt }), `${ev.data?.what} will bear the ${ev.data?.family} name: a gift of ${formatMoney(amt)}.`, 'good');
    },
  },
);

// ---- A letter about a homily ----

routine(
  { kind: 'letter', can: (s) => s.clergy.some((c) => c.status === 'active' && isPastorRole(c.assignment.role)), data: (s, rnd) => {
    const list = s.clergy.filter((c) => c.status === 'active' && isPastorRole(c.assignment.role));
    const c = list[Math.floor(rnd() * list.length)];
    return { priest: c.id, complaint: ['spoke too long', 'preached politics', 'scolded the congregation', 'joked about the bishop'][Math.floor(rnd() * 4)] };
  } },
  {
    title: () => 'A letter from a parishioner',
    text: (ev, s) => {
      const c = s.clergy.find((x) => x.id === ev.data?.priest);
      return `A parishioner writes, upset, that ${c ? titleOf(c) : 'her pastor'} ${ev.data?.complaint} at Mass on Sunday. She would like an answer.`;
    },
    options: () => [
      { id: 'reply', label: 'Answer her kindly yourself', detail: 'She feels heard.' },
      { id: 'forward', label: 'Pass it to the priest, with a word of your own', detail: 'He takes it to heart, or bristles.' },
      { id: 'file', label: 'File it', detail: 'Bishops get many letters.' },
    ],
    fallback: () => 'file',
    apply: (s, ev, choice) => {
      if (choice === 'reply') return addLog(bump(s, { engagement: 0.2 }), 'You answer the parishioner’s letter yourself.');
      if (choice === 'forward') return addLog(cheer(s, -1.5, (id) => id === ev.data?.priest), 'You pass the letter to the priest, with a fatherly note.');
      return s;
    },
  },
);

// ---- A concert in the cathedral ----

routine(
  { kind: 'concert', data: () => ({}) },
  {
    title: () => 'A concert in the cathedral',
    text: () => 'The city orchestra asks to hold a concert in the cathedral. The Church allows concerts in churches when the music is sacred or religious, admission is free where possible, and the Blessed Sacrament is moved to a chapel (Concerts in Churches, 1987).',
    options: () => [
      { id: 'sacred', label: 'Yes, with a program of sacred music and free admission', detail: 'Hundreds come who never enter a church.' },
      { id: 'any', label: 'Yes, any program, for a rental fee of $8,000', detail: 'Income; some faithful are uneasy.' },
      { id: 'no', label: 'Decline', detail: 'The cathedral is for worship.' },
    ],
    fallback: () => 'no',
    apply: (s, _ev, choice) => {
      if (choice === 'sacred') return addLog(bump(s, { engagement: 0.8, faith: 0.2 }), 'The orchestra fills the cathedral with Bach, Mozart, and Fauré; the nave is packed.', 'good');
      if (choice === 'any') return addLog(bump(s, { treasury: 8000, engagement: 0.3, faith: -0.3 }), 'The orchestra rents the cathedral for an evening concert ($8,000).');
      return addLog(s, 'You decline the orchestra’s request.');
    },
  },
);

// ---- Invitations ----

const INVITES = [
  { what: 'The Catholic high school invites you to celebrate its graduation Mass', done: 'You celebrate the graduation Mass at the Catholic high school.', fx: { engagement: 0.5, faith: 0.2 } },
  { what: 'The new wing of St. Vincent’s Hospital asks for your blessing', done: 'You bless the new wing of St. Vincent’s Hospital.', fx: { engagement: 0.5, faith: 0 } },
  { what: 'The police and fire departments ask you to offer the Blue Mass for first responders', done: 'You offer the Blue Mass for the police and firefighters of the city.', fx: { engagement: 0.6, faith: 0.1 } },
  { what: 'The Lutheran and Episcopal bishops invite you to pray together for Christian unity', done: 'You pray for Christian unity with the Lutheran and Episcopal bishops.', fx: { engagement: 0.4, faith: 0.1 } },
  { what: 'A parish asks you to bless its new bells', done: 'You bless a parish’s new bells; they ring for the first time.', fx: { engagement: 0.3, faith: 0.3 } },
];

routine(
  { kind: 'invite', data: (_s, rnd) => ({ i: Math.floor(rnd() * INVITES.length) }) },
  {
    title: () => 'An invitation',
    text: (ev) => `${INVITES[Number(ev.data?.i)].what}.`,
    options: (_ev, s) => {
      const vg = holderOf(s, 'vicarGeneral');
      return [
        { id: 'go', label: 'Go yourself', detail: 'The shepherd among his people.' },
        { id: 'send', label: vg?.kind === 'cleric' ? `Send ${titleOf(vg.cleric)}` : 'Send a priest', detail: 'They are grateful, if a little disappointed.' },
      ];
    },
    fallback: () => 'send',
    apply: (s, ev, choice) => {
      const inv = INVITES[Number(ev.data?.i)];
      if (choice === 'send') return bump(s, { engagement: inv.fx.engagement * 0.3 });
      return addLog(bump(s, inv.fx), inv.done, 'good');
    },
  },
);

// ---- The press ----

routine(
  { kind: 'interview', data: (_s, rnd) => ({ topic: ['the parishes’ finances', 'immigration', 'the new cathedral', 'falling Mass attendance', 'vocations'][Math.floor(rnd() * 5)] }) },
  {
    title: () => 'A request for an interview',
    text: (ev, s) => `The city newspaper asks you for an interview on ${ev.data?.topic}. (Your diplomacy: ${skill(s, 'diplomacy')}; preaching: ${skill(s, 'preaching')}.)`,
    options: () => [
      { id: 'yes', label: 'Give the interview', detail: 'A chance to speak to the whole city, for good or ill.' },
      { id: 'statement', label: 'Send a written statement', detail: 'Safe, and forgettable.' },
      { id: 'no', label: 'Decline', detail: 'The story runs without you.' },
    ],
    fallback: () => 'no',
    apply: (s, ev, choice, rnd) => {
      if (choice === 'statement') return addLog(s, `You send the newspaper a statement on ${ev.data?.topic}.`);
      if (choice === 'no') return addLog(bump(s, { engagement: -0.2 }), `The newspaper runs its story on ${ev.data?.topic} without you.`);
      // How it goes depends on you.
      const good = rnd() < 0.3 + (skill(s, 'diplomacy') + skill(s, 'preaching')) * 0.035;
      return good
        ? addLog(bump(s, { engagement: 1, faith: 0.3 }), `Your interview on ${ev.data?.topic} is fair and well received.`, 'good')
        : addLog(bump(s, { engagement: -0.8 }), `Your interview on ${ev.data?.topic} runs under an unkind headline. A sentence taken out of context makes the rounds.`, 'bad');
    },
  },
);

// ---- Each week ----

/** Routine business: most weeks bring one, and never more than two waiting at once. */
export function advanceRoutine(state: GameState): GameState {
  let seed = state.rngSeed;
  const rnd = () => {
    const [v, n] = randomRange(seed, 0, 1);
    seed = n;
    return v;
  };
  let s = state;
  const waiting = (s.events ?? []).filter((e) => ROUTINES.some((r) => r.kind === e.kind)).length;
  if (waiting < 2 && rnd() < 0.55) {
    const open = ROUTINES.filter((r) => !s.events?.some((e) => e.kind === r.kind) && (r.can?.(s) ?? true));
    if (open.length) s = openRoutine(s, open[Math.floor(rnd() * open.length)], rnd);
  }
  return { ...s, rngSeed: seed };
}
