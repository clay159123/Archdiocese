import { provinceOf, seeOf } from './province';
import type { Cleric, GameState } from '../types';
import { addLog, clamp, formatMoney } from './log';
import { bump, cheer, nextStep, openEvent, registerEvent, registerOpener, registerScheduled, schedule } from './events';
import { randomRange } from './rng';
import { depart } from './clergyLife';
import { isPriest, titleOf } from './clergy';
import { effectiveSkills } from './archbishop';
import { toYMD } from './calendar/dates';

// Abuse allegations (6d). Exceedingly rare, sober, never graphic, and never a puzzle to win. Procedures:
// - US: the Charter for the Protection of Children and Young People and the Essential Norms (USCCB, 2002, rev. 2018):
//   report to civil authorities; reach out to the person who came forward; administrative leave; a preliminary
//   investigation (c. 1717); the lay review board advises the bishop; if credible, the case goes to the Dicastery for
//   the Doctrine of the Faith (delicta graviora reserved to it); even one act means permanent removal from ministry;
//   a priest not found guilty is restored, and his good name with him.
// - Vos estis lux mundi (2019; definitive 2023): reports concerning bishops go to the metropolitan, who asks the Holy
//   See for a mandate to investigate; concerning a metropolitan, to the Holy See and the senior suffragan.
// - Some US states have opened "lookback windows" for old claims; several dioceses have filed for Chapter 11.

const rng = (s: GameState): [() => number, () => number] => {
  let seed = s.rngSeed;
  return [() => {
    const [v, n] = randomRange(seed, 0, 1);
    seed = n;
    return v;
  }, () => seed];
};
const gov = (s: GameState) => (s.archbishop ? effectiveSkills(s.archbishop).governance : 5);
const year = (s: GameState) => toYMD(s.weekStart).year;
const priest = (s: GameState, id: unknown) => s.clergy.find((c) => c.id === id);
const leaveOn = (s: GameState, id: string): GameState => ({ ...s, clergy: s.clergy.map((c) => (c.id === id ? { ...c, status: 'leave', leave: { until: s.weekStart + 520 * 7, kind: 'investigation' } } : c)) });
const restore = (s: GameState, id: string): GameState => ({
  ...s,
  clergy: s.clergy.map((c) => {
    if (c.id !== id) return c;
    const { leave: _l, ...rest } = c;
    return { ...rest, status: c.born + 75 <= year(s) ? 'retired' : 'active', morale: Math.max(20, c.morale - 12) } as Cleric;
  }),
});

// ---- An allegation against a priest of the archdiocese ----

/** The truth, hidden until the review board reports: substantiated, not substantiated, or shown to be false. */
type Finding = 'credible' | 'unsubstantiated' | 'false';

export function openAllegation(s: GameState, rnd: () => number): GameState {
  // Most allegations today concern events decades ago; some, men long dead.
  const living = s.clergy.filter((c) => isPriest(c) && c.status !== 'leave');
  const historical = rnd() < 0.4 || !living.length;
  const c = historical ? undefined : living[Math.floor(rnd() * living.length)];
  const r = rnd();
  const finding: Finding = historical ? (r < 0.7 ? 'credible' : 'unsubstantiated') : r < 0.5 ? 'credible' : r < 0.88 ? 'unsubstantiated' : 'false';
  const name = c ? titleOf(c) : `Fr. ${['John', 'Francis', 'Joseph', 'William', 'Patrick'][Math.floor(rnd() * 5)]} ${['Malone', 'Kerrigan', 'Dunleavy', 'Hogan', 'Rourke'][Math.floor(rnd() * 5)]}, who died in ${1985 + Math.floor(rnd() * 25)}`;
  const next = openEvent(s, { kind: 'allegation', week: s.weekStart, due: s.weekStart + 7, data: { priest: c?.id ?? '', name, finding, decades: 2 + Math.floor(rnd() * 4) } });
  return addLog(next, 'The victim assistance coordinator brings you an allegation of abuse. See your agenda.', 'bad');
}

registerEvent({
  kind: 'allegation',
  category: 'abuse',
  title: (ev) => ['An allegation of abuse', 'The review board’s finding', 'Justice and care'][ev.step ?? 0],
  text: (ev, s) => {
    const c = priest(s, ev.data?.priest);
    const who = c ? titleOf(c) : String(ev.data?.name);
    const living = !!c;
    switch (ev.step ?? 0) {
      case 0:
        return `A man has come forward to say that, as a boy some ${Number(ev.data?.decades) * 10} years ago, he was abused by ${who}. The Charter is plain about what comes next: report to the civil authorities, reach out to him with care, ${living ? 'place the priest on administrative leave, ' : ''}and begin a preliminary investigation (c. 1717).`;
      case 1: {
        const f = ev.data?.finding as Finding;
        if (f === 'credible') return `The lay review board, having heard the investigation, advises that the allegation against ${who} is credible.${living ? ' The case must go to the Dicastery for the Doctrine of the Faith, and he may never again exercise ministry (Charter, art. 5).' : ''}`;
        if (f === 'false') return `The investigation shows the allegation against ${who} to be false: records place him elsewhere, and the accuser withdraws it.`;
        return `The review board cannot substantiate the allegation against ${who}: there is not enough to find it credible.${living ? ' The Essential Norms ask that a priest not found guilty be restored, and his good name with him.' : ''}`;
      }
      default:
        return `The man who came forward has a lawyer, and asks the archdiocese for justice: an admission, and help with the cost of years of counseling. (Your governance: ${gov(s)}.)`;
    }
  },
  options: (ev, s) => {
    const living = !!priest(s, ev.data?.priest);
    switch (ev.step ?? 0) {
      case 0:
        return [
          { id: 'charter', label: 'Follow the Charter: report, reach out, investigate', detail: `The newspapers will learn of it. It is right, and it keeps faith with your people.${living ? ' The priest goes on leave.' : ''}` },
          { id: 'quiet', label: 'Look into it quietly before reporting anything', detail: 'Against the Charter and, in most states, the law. If it comes out later, it is far worse.' },
        ];
      case 1: {
        const f = ev.data?.finding as Finding;
        if (f === 'credible') return [{ id: 'remove', label: living ? 'Remove him from ministry and send the case to Rome' : 'Add his name to the published list', detail: living ? 'The Dicastery decides on dismissal from the clerical state.' : 'As the Charter asks, for transparency.' }];
        return living
          ? [
              { id: 'restore', label: 'Restore him, and say so publicly', detail: 'You restore his good name as the Norms ask. Some will doubt.' },
              { id: 'quietly', label: 'Restore him quietly', detail: 'Less said; the rumor lingers.' },
            ]
          : [{ id: 'close', label: 'Close the case', detail: 'With care for the man who came forward.' }];
      }
      default:
        return [
          { id: 'settle', label: 'Settle with him, and pay for his counseling', detail: 'Mercy and justice; the insurer pays part.' },
          { id: 'mediate', label: 'Mediation', detail: 'Slower; often a fair result.' },
          { id: 'fight', label: 'Contest it in court', detail: 'Costly, painful for him and for the Church; a jury may award much more.' },
        ];
    }
  },
  fallback: (ev, s) => {
    const step = ev.step ?? 0;
    if (step === 0) return 'charter';
    if (step === 1) return ev.data?.finding === 'credible' ? 'remove' : priest(s, ev.data?.priest) ? 'restore' : 'close';
    return 'mediate';
  },
  apply: (s, ev, choice, rnd) => {
    const c = priest(s, ev.data?.priest);
    const who = c ? titleOf(c) : String(ev.data?.name);
    const f = ev.data?.finding as Finding;
    switch (ev.step ?? 0) {
      case 0: {
        if (choice === 'charter') {
          let next = bump(s, { engagement: -1.2, faith: -0.5 });
          if (c) next = leaveOn(next, c.id);
          next = addLog(next, `You report the allegation against ${who} to the civil authorities, reach out to the man who came forward, and open an investigation.${c ? ` ${who} is placed on administrative leave.` : ''}`);
          return nextStep(next, ev, 8, { handled: 'charter' });
        }
        let next = addLog(s, `You begin to look into the allegation against ${who} quietly.`);
        // Silence is often found out, and is worse for it.
        if (f === 'credible' && rnd() < 0.7) next = schedule(next, { week: s.weekStart + Math.round(12 + rnd() * 30) * 7, kind: 'silence-revealed', data: { who } });
        if (c) next = leaveOn(next, c.id);
        return nextStep(next, ev, 10, { handled: 'quiet' });
      }
      case 1: {
        if (f === 'credible') {
          let next: GameState = { ...s, credibleList: [...(s.credibleList ?? []), who] };
          if (c) {
            next = depart(next, c.id);
            next = cheer(next, -3);
            next = addLog(next, `${who} is permanently removed from ministry, and his case is sent to the Dicastery for the Doctrine of the Faith. His name is added to the archdiocese’s published list.${c.assignment.role === 'pastor' ? ' His parish needs a new pastor.' : ''}`, 'bad');
          } else {
            next = addLog(next, `${who}’s name is added to the archdiocese’s published list of clergy with credible allegations.`, 'bad');
          }
          return nextStep(bump(next, { engagement: -1, faith: -0.5 }), ev, 2);
        }
        if (!c) return addLog(s, 'The case is closed with care for the man who came forward.');
        let next = restore(s, c.id);
        if (choice === 'restore') next = cheer(bump(next, { engagement: f === 'false' ? 0.5 : -0.3 }), 2);
        return addLog(next, `${who} returns to ministry${choice === 'restore' ? '; you say publicly that the allegation was not substantiated, and restore his good name' : ''}.`, f === 'false' ? 'good' : 'neutral');
      }
      default: {
        const base = Math.round((250_000 + rnd() * 900_000) / 10_000) * 10_000;
        const insurer = 0.35;
        if (choice === 'settle') return addLog(bump(s, { treasury: -Math.round(base * (1 - insurer)) }), `The archdiocese settles with the man who came forward and pays for his counseling: ${formatMoney(Math.round(base * (1 - insurer)))} after insurance.`);
        if (choice === 'mediate') return addLog(schedule(s, { week: s.weekStart + 10 * 7, kind: 'abuse-award', data: { pay: Math.round(base * 0.9 * (1 - insurer)), how: 'mediation' } }), 'Both sides enter mediation.');
        const lose = rnd() < clamp(0.75 - (gov(s) - 5) * 0.03, 0.4, 0.9);
        return addLog(schedule(bump(s, { engagement: -1.5 }), { week: s.weekStart + 30 * 7, kind: 'abuse-award', data: { pay: lose ? Math.round(base * (2 + rnd() * 2) * (1 - insurer)) : 0, fees: Math.round(base * 0.25), how: 'trial' } }), 'The archdiocese will contest the suit. The trial will be in the papers for months.', 'bad');
      }
    }
  },
});

registerScheduled('abuse-award', (s, e) => {
  const pay = Number(e.data?.pay ?? 0);
  const fees = Number(e.data?.fees ?? 0);
  if (e.data?.how === 'mediation') return addLog(bump(s, { treasury: -pay }), `Mediation ends in a settlement: ${formatMoney(pay)} after insurance.`);
  if (!pay) return addLog(bump(s, { treasury: -fees, engagement: -0.5 }), `The jury finds for the archdiocese. Legal fees: ${formatMoney(fees)}. No one feels victorious.`);
  return addLog(bump(s, { treasury: -(pay + fees), engagement: -2 }), `The jury awards ${formatMoney(pay)} against the archdiocese, after insurance, and ${formatMoney(fees)} in fees.`, 'bad');
});

registerScheduled('silence-revealed', (s, e) =>
  addLog(bump(s, { engagement: -6, faith: -2, treasury: -400_000 }), `A newspaper reveals that the archdiocese knew of the allegation against ${e.data?.who} and said nothing. Under Vos estis, a complaint about your handling goes to the Holy See. Parishioners withhold their giving; a lawsuit follows.`, 'bad'),
);

// ---- A lookback window ----

export function openLookback(s: GameState, rnd: () => number): GameState {
  const claims = 15 + Math.floor(rnd() * 40);
  return addLog(openEvent(s, { kind: 'lookback', week: s.weekStart, due: s.weekStart + 21, data: { claims, liability: claims * Math.round(350_000 + rnd() * 250_000) } }), 'The state legislature opens a window for old abuse claims. See your agenda.', 'bad');
}

registerEvent({
  kind: 'lookback',
  category: 'abuse',
  title: () => 'A window for old claims',
  text: (ev) => `For two years, the law lets survivors sue over abuse from decades ago. ${ev.data?.claims} claims are filed against the archdiocese, most against priests long dead. Lawyers put the total at about ${formatMoney(Number(ev.data?.liability))}; the old insurance policies may cover a third. How will you meet it?`,
  options: (ev) => {
    const L = Number(ev.data?.liability);
    return [
      { id: 'global', label: `A global settlement (about ${formatMoney(L * 0.45)} from the archdiocese)`, detail: 'Survivors are compensated sooner; the treasury is drained, perhaps into debt.' },
      { id: 'chapter11', label: 'File for Chapter 11 reorganization', detail: `A court sets up a trust for survivors, paid over five years (about ${formatMoney(L * 0.38)} in all, plus fees). Every claim is resolved at once; painful headlines.` },
      { id: 'fight', label: 'Defend each claim', detail: 'Years of trials; costs and verdicts unknown; survivors relive it on the stand.' },
    ];
  },
  fallback: () => 'chapter11',
  apply: (s, ev, choice, rnd) => {
    const L = Number(ev.data?.liability);
    if (choice === 'global') return addLog(bump(s, { treasury: -Math.round(L * 0.45), engagement: -2, faith: -0.5 }), `The archdiocese reaches a global settlement with ${ev.data?.claims} survivors: ${formatMoney(Math.round(L * 0.45))}. You meet with survivors who wish it, and ask their forgiveness.`, 'bad');
    if (choice === 'chapter11') {
      let next = bump({ ...s, bankruptcy: true }, { treasury: -Math.round(L * 0.04), engagement: -3, faith: -0.8 });
      for (let y = 1; y <= 5; y++) next = schedule(next, { week: s.weekStart + y * 52 * 7, kind: 'trust-payment', data: { amount: Math.round((L * 0.38) / 5), last: y === 5 ? 1 : 0 } });
      return addLog(next, 'The archdiocese files for Chapter 11 reorganization. A trust for survivors will be paid over five years; the parishes go on.', 'bad');
    }
    let next = bump(s, { engagement: -4, faith: -1 });
    for (let y = 1; y <= 3; y++) next = schedule(next, { week: s.weekStart + y * 52 * 7, kind: 'trust-payment', data: { amount: Math.round((L * (0.2 + rnd() * 0.25)) / 1), trial: 1, last: y === 3 ? 1 : 0 } });
    return addLog(next, 'The archdiocese will defend each claim. The trials begin.', 'bad');
  },
});

registerScheduled('trust-payment', (s, e) => {
  const amount = Number(e.data?.amount);
  let next = bump(s, { treasury: -amount });
  if (Number(e.data?.last)) next = { ...next, bankruptcy: false };
  return addLog(next, Number(e.data?.trial) ? `A year of trials over old claims: verdicts and fees of ${formatMoney(amount)}.` : `The archdiocese pays ${formatMoney(amount)} into the survivors’ trust${Number(e.data?.last) ? '; the reorganization is complete' : ''}.`, 'bad');
});

// ---- An allegation against a suffragan bishop (Vos estis) ----

export function openBishopReport(s: GameState): GameState {
  // A bishop of your own province (9d).
  const see = provinceOf(s).sees.find((x) => x.bishop);
  return addLog(openEvent(s, { kind: 'vos-estis', week: s.weekStart, due: s.weekStart + 7, data: see ? { see: see.id } : {} }), 'A report reaches you, as metropolitan, concerning a bishop of the province. See your agenda.', 'bad');
}

registerEvent({
  kind: 'vos-estis',
  category: 'abuse',
  title: () => 'A report concerning a bishop',
  text: (ev, s) => `A priest of ${seeOf(s, ev.data?.see) ? `the ${seeOf(s, ev.data?.see)!.name}` : 'a neighboring diocese'} reports that ${seeOf(s, ev.data?.see)?.bishop?.name ?? 'its bishop'} covered up abuse by one of his clergy. Under Vos estis lux mundi the report comes to you, the metropolitan. You must send it to the Holy See and, if mandated, lead the investigation within ninety days.`,
  options: () => [
    { id: 'forward', label: 'Send it to the Holy See at once, and ask for the mandate', detail: 'As the law requires. Weeks of hard, discreet work follow.' },
  ],
  fallback: () => 'forward',
  apply: (s, _ev, _choice, rnd) => {
    const found = rnd() < 0.5;
    return addLog(schedule(s, { week: s.weekStart + 13 * 7, kind: 'vos-estis-end', data: { found: found ? 1 : 0 } }), 'You send the report to the Holy See and receive the mandate to investigate. A canonist and two lay experts assist you.');
  },
});

registerScheduled('vos-estis-end', (s, e) =>
  Number(e.data?.found)
    ? addLog(bump(s, { faith: 0.5 }), 'You send your findings to the Holy See within ninety days. The Pope accepts the bishop’s resignation; an apostolic administrator is named for the diocese.', 'neutral')
    : addLog(s, 'Your investigation, sent to the Holy See within ninety days, finds the report unfounded. The bishop continues in office.', 'neutral'),
);

// ---- Each week: exceedingly rare ----

/** Chances a year: an allegation about one priest; a lookback window (once at most); a report about a bishop. */
const PER_YEAR = { allegation: 0.05, lookback: 0.012, bishop: 0.012 };

export function advanceAbuse(state: GameState): GameState {
  if (state.abuseOff) return state;
  const [rnd, seed] = rng(state);
  let s = state;
  if (!s.events?.some((e) => e.kind === 'allegation') && rnd() < PER_YEAR.allegation / 52) s = openAllegation(s, rnd);
  else if (!s.lookbackDone && rnd() < PER_YEAR.lookback / 52) s = openLookback({ ...s, lookbackDone: true }, rnd);
  else if (rnd() < PER_YEAR.bishop / 52) s = openBishopReport(s);
  return { ...s, rngSeed: seed() };
}

registerOpener('allegation', openAllegation);
registerOpener('lookback', openLookback);
registerOpener('vos-estis', (s) => openBishopReport(s));
