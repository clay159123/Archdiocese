import type { Cleric, GameState } from '../types';
import { addLog, clamp } from './log';
import { bump, cheer, nextStep, openEvent, registerEvent, registerScheduled, schedule } from './events';
import { registerCrisis, setParish } from './crisisEvents';
import { effectiveSkills } from './archbishop';
import { isPriest, parishRef, titleOf } from './clergy';
import { holderOf } from './curia';
import { toYMD } from './calendar/dates';

// Doctrine and liturgy (6c). Sources:
// - The bishop guards the faith and the integrity of doctrine (c. 386); preaching (c. 756, 764, 767 §1: the homily
//   is reserved to a priest or deacon).
// - Pastoral means first: fraternal correction, rebuke (c. 1341); a canonical warning (c. 1339); a penal precept
//   (c. 1319); suspension (c. 1333).
// - The bishop moderates the liturgy in his diocese (c. 838 §4; Redemptionis Sacramentum, 2004).
// - Baptism with "We baptize you" is invalid (CDF responsum, 6 August 2020); those so baptized must be baptized
//   absolutely, and the sacraments that depend on Baptism given again (as in Detroit, 2020, and Phoenix, 2022).
// - Alleged supernatural phenomena: Norms of the Dicastery for the Doctrine of the Faith (17 May 2024): the bishop
//   investigates with a commission and proposes one of six determinations; the Dicastery must approve it. The
//   Church no longer declares an event supernatural; at most, nihil obstat.

const skill = (s: GameState, k: 'preaching' | 'pastoral' | 'governance') => (s.archbishop ? effectiveSkills(s.archbishop)[k] : 5);
const priestBy = (s: GameState, id: unknown) => s.clergy.find((c) => c.id === id);
const update = (s: GameState, id: string, f: (c: Cleric) => Cleric): GameState => ({ ...s, clergy: s.clergy.map((c) => (c.id === id ? f(c) : c)) });
const mood = (s: GameState, id: string, d: number) => update(s, id, (c) => ({ ...c, morale: Math.round(clamp(c.morale + d, 0, 100) * 10) / 10 }));

// ---- A priest preaching against the faith ----

const TEACHINGS = ['denies the Real Presence of Christ in the Eucharist', 'tells his people the Church’s moral teaching can be set aside', 'preaches that Christ did not truly rise', 'tells the parish that confession is no longer needed'];

registerCrisis({
  kind: 'heterodox',
  weight: (s) => (s.clergy.some((c) => isPriest(c) && c.status === 'active') ? 0.35 : 0),
  open: (s, rnd) => {
    const list = s.clergy.filter((c) => isPriest(c) && c.status === 'active');
    // The proud and the restless are likelier.
    const weights = list.map((c) => 1 + (c.traits.includes('abrasive') ? 2 : 0) + (c.traits.includes('scholar') ? 1 : 0) + (c.morale < 45 ? 1 : 0));
    let r = rnd() * weights.reduce((a, b) => a + b, 0);
    const c = list.find((_, i) => (r -= weights[i]) < 0) ?? list[0];
    return addLog(openEvent(s, { kind: 'heterodox', week: s.weekStart, due: s.weekStart + 21, data: { priest: c.id, what: Math.floor(rnd() * TEACHINGS.length) } }), `Complaints reach the chancery about the preaching of ${titleOf(c)}. See your agenda.`, 'bad');
  },
});

registerEvent({
  kind: 'heterodox',
  category: 'doctrine',
  title: (ev, s) => {
    const c = priestBy(s, ev.data?.priest);
    return ['Complaints about ', 'A canonical warning for ', 'A penal precept for '][ev.step ?? 0] + (c ? titleOf(c) : 'a priest');
  },
  text: (ev, s) => {
    const c = priestBy(s, ev.data?.priest);
    const name = c ? titleOf(c) : 'The priest';
    switch (ev.step ?? 0) {
      case 0:
        return `Several parishioners, independently, send recordings: ${name} ${TEACHINGS[Number(ev.data?.what)]}. You must guard the faith (c. 386). The law asks for pastoral means first (c. 1341). (Your pastoral care: ${skill(s, 'pastoral')}.)`;
      case 1:
        return `${name} has not changed his preaching. You may give him a formal canonical warning (c. 1339), or remove his faculty to preach (c. 764) while the matter is settled.`;
      default:
        return `${name} persists. A penal precept (c. 1319) orders him to stop under penalty; if he refuses, he is suspended from ministry (c. 1333). His parish is divided.`;
    }
  },
  options: (ev, s) => {
    switch (ev.step ?? 0) {
      case 0:
        return [
          { id: 'meet', label: 'Meet him yourself, as a father', detail: 'Fraternal correction: many priests listen. Your pastoral care matters.' },
          { id: 'gather', label: `Ask ${holderOf(s, 'vicarGeneral') ? 'the Vicar General' : 'the chancery'} to gather his homilies first`, detail: 'Slower; the facts will be beyond dispute.' },
          { id: 'ignore', label: 'Let it pass', detail: 'His people keep hearing it.' },
        ];
      case 1:
        return [
          { id: 'warn', label: 'A formal canonical warning (c. 1339)', detail: 'Most priests comply once it is in writing.' },
          { id: 'faculty', label: 'Remove his faculty to preach for now (c. 764)', detail: 'He may still celebrate Mass; another priest preaches.' },
        ];
      default:
        return [
          { id: 'precept', label: 'Issue the penal precept', detail: 'Comply, or be suspended.' },
          { id: 'retreat', label: 'Send him on a long retreat instead', detail: 'Six months away; he may come back changed.' },
        ];
    }
  },
  fallback: (ev) => ['meet', 'warn', 'precept'][ev.step ?? 0],
  apply: (s, ev, choice, rnd) => {
    const c = priestBy(s, ev.data?.priest);
    if (!c) return s;
    const name = titleOf(c);
    const listens = (bonus: number) => rnd() < clamp(0.35 + bonus + (skill(s, 'pastoral') - 5) * 0.05 + (c.traits.includes('devout') ? 0.15 : 0) - (c.traits.includes('abrasive') ? 0.15 : 0), 0.1, 0.9);
    const parishHurt = (x: GameState, d: number) => (c.assignment.parishId ? setParish(x, c.assignment.parishId, (p) => ({ ...p, attendance: clamp(p.attendance - d, 2, 60) })) : x);
    switch (ev.step ?? 0) {
      case 0:
        if (choice === 'ignore') return addLog(bump(parishHurt(s, 1), { faith: -0.8 }), `You let ${name}’s preaching pass. Word gets around that the bishop does not mind.`, 'bad');
        if (listens(choice === 'gather' ? 0.1 : 0)) return addLog(mood(bump(s, { faith: 0.3 }), c.id, -2), `${name} listens. He corrects himself from the pulpit the next Sunday, and you are reconciled.`, 'good');
        return nextStep(addLog(mood(s, c.id, -4), `${name} insists he has said nothing wrong.`), ev, 1);
      case 1:
        if (choice === 'faculty') {
          return nextStep(addLog(parishHurt(mood(s, c.id, -8), 0.5), `You remove ${name}’s faculty to preach. Another priest preaches at his Masses while the matter is settled.`), ev, 2);
        }
        if (listens(0.25)) return addLog(mood(bump(s, { faith: 0.4 }), c.id, -3), `Under formal warning, ${name} submits and preaches the faith of the Church.`, 'good');
        return nextStep(addLog(mood(s, c.id, -6), `${name} rejects the warning.`), ev, 2);
      default:
        if (choice === 'retreat') {
          const next = update(s, c.id, (x) => ({ ...x, status: 'leave', leave: { until: s.weekStart + 26 * 7, kind: 'sabbatical' } }));
          return addLog(next, `${name} goes away for six months of prayer and study.`);
        }
        if (listens(0.15)) return addLog(mood(bump(s, { faith: 0.5 }), c.id, -4), `Faced with the precept, ${name} submits.`, 'good');
        const next = update(parishHurt(s, 1.5), c.id, (x) => ({ ...x, status: 'leave', leave: { until: s.weekStart + 52 * 7, kind: 'suspended' }, history: [...x.history, { year: toYMD(s.weekStart).year, text: 'Suspended for refusing a penal precept (c. 1333)' }] }));
        return addLog(bump(next, { faith: 0.3, engagement: -0.6 }), `${name} refuses the precept and is suspended from ministry (c. 1333). His parish grieves; some of his people leave with him.${c.assignment.role === 'pastor' ? ' Name a new pastor under Assignments.' : ''}`, 'bad');
    }
  },
});

// ---- Liturgical abuse ----

const ABUSES = [
  { what: 'a layman gives the homily at Sunday Mass (c. 767 §1)', grave: false },
  { what: 'the pastor rewrites the Eucharistic Prayer as he goes', grave: false },
  { what: 'the parish uses bread made with honey and leavening for Mass, which is not valid matter (c. 924)', grave: true },
];

registerCrisis({
  kind: 'liturgy',
  weight: () => 0.35,
  open: (s, rnd) => {
    const p = s.parishes[Math.floor(rnd() * s.parishes.length)];
    return addLog(openEvent(s, { kind: 'liturgy', week: s.weekStart, due: s.weekStart + 21, data: { parish: p.id, what: Math.floor(rnd() * ABUSES.length) } }), `Reports of liturgical abuse at ${parishRef(p.name)}. See your agenda.`, 'bad');
  },
});

registerEvent({
  kind: 'liturgy',
  category: 'doctrine',
  title: (ev, s) => `The liturgy at ${parishRef(s.parishes.find((p) => p.id === ev.data?.parish)?.name) ?? 'a parish'}`,
  text: (ev) => {
    const a = ABUSES[Number(ev.data?.what)];
    return `Parishioners report that ${a.what}. You are the moderator of the liturgy in the archdiocese (c. 838 §4).${a.grave ? ' Masses with invalid matter are not valid Masses; the faithful who attended in good faith did nothing wrong, but they must be told.' : ''}`;
  },
  options: () => [
    { id: 'office', label: 'Send the director of worship to teach and correct', detail: 'Patient and thorough; the parish learns why.' },
    { id: 'letter', label: 'A firm letter to the pastor', detail: 'Quick; it may be resented.' },
    { id: 'ignore', label: 'Let it go', detail: 'Others hear that it is allowed.' },
  ],
  fallback: () => 'letter',
  apply: (s, ev, choice, rnd) => {
    const a = ABUSES[Number(ev.data?.what)];
    const p = s.parishes.find((x) => x.id === ev.data?.parish);
    const pastor = s.clergy.find((c) => c.assignment.parishId === p?.id && (c.assignment.role === 'pastor' || c.assignment.role === 'rector'));
    if (choice === 'ignore') return addLog(bump(s, { faith: a.grave ? -1.5 : -0.6 }), `You let the matter at ${parishRef(p?.name)} go.`, 'bad');
    let next = bump(s, { faith: a.grave ? 0.5 : 0.3, treasury: choice === 'office' ? -1500 : 0 });
    if (pastor) next = cheer(next, choice === 'office' ? -1 : -3, (id) => id === pastor.id);
    const fixed = rnd() < (choice === 'office' ? 0.9 : 0.65);
    if (!fixed) next = schedule(next, { week: s.weekStart + 16 * 7, kind: 'reopen-crisis', data: { kind: 'liturgy', parish: p?.id ?? '', what: Number(ev.data?.what) } });
    return addLog(next, `${choice === 'office' ? 'The director of worship spends a month with the parish' : 'You write firmly to the pastor'}; ${a.grave ? 'the faithful are told, and valid bread is used from now on' : 'the abuse stops'}${fixed ? '.' : ', for now.'}`, fixed ? 'good' : 'neutral');
  },
});

// ---- An invalid baptismal formula ----

registerCrisis({
  kind: 'baptism',
  // Rare: once in a game at most.
  weight: (s) => (s.baptismCase ? 0 : 0.15),
  open: (s, rnd) => {
    const list = s.clergy.filter((c) => c.status !== 'leave' && (isPriest(c) || c.kind === 'permanent-deacon'));
    const c = list[Math.floor(rnd() * list.length)];
    const years = 6 + Math.floor(rnd() * 15);
    return addLog(openEvent({ ...s, baptismCase: true }, { kind: 'baptism', week: s.weekStart, due: s.weekStart + 14, data: { cleric: c.id, years, count: years * (30 + Math.floor(rnd() * 30)) } }), `A video of a baptism raises a grave question about ${titleOf(c)}. See your agenda.`, 'bad');
  },
});

registerEvent({
  kind: 'baptism',
  category: 'doctrine',
  title: (ev) => (ev.step ? 'Finding everyone affected' : 'An invalid baptismal formula'),
  text: (ev, s) => {
    const c = priestBy(s, ev.data?.cleric);
    return ev.step
      ? `The records show about ${ev.data?.count} people baptized by ${c ? titleOf(c) : 'him'} in ${ev.data?.years} years. Each must be baptized absolutely, and confirmed and given Communion again; any marriages may need to be convalidated. How will you reach them?`
      : `In a family's video, ${c ? titleOf(c) : 'a cleric'} baptizes with the words “We baptize you,” not “I baptize you.” The Dicastery for the Doctrine of the Faith has ruled this invalid (2020): the minister acts in the person of Christ. He says he has used it for ${ev.data?.years} years.`;
  },
  options: (ev) =>
    ev.step
      ? [
          { id: 'public', label: 'Announce it publicly, with a help line and a website', detail: 'Hard headlines; nearly everyone is reached.' },
          { id: 'records', label: 'Write to every family in the parish records', detail: 'Quieter; some who have moved away are missed.' },
        ]
      : [
          { id: 'act', label: 'Stop him at once and begin tracing every baptism', detail: 'As the law requires.' },
        ],
  fallback: (ev) => (ev.step ? 'records' : 'act'),
  apply: (s, ev, choice, rnd) => {
    const c = priestBy(s, ev.data?.cleric);
    const count = Number(ev.data?.count);
    if (!ev.step) {
      let next = c ? mood(s, c.id, -10) : s;
      next = addLog(next, `${c ? titleOf(c) : 'He'} is grieved and cooperates fully. The Chancellor begins searching the sacramental registers.`);
      return nextStep(next, ev, 2);
    }
    const reached = Math.round(count * (choice === 'public' ? 0.95 : 0.75));
    let next = bump(s, { engagement: choice === 'public' ? -1.5 : -0.4, faith: 0.5 });
    next = schedule(next, { week: s.weekStart + 10 * 7, kind: 'baptisms-redone', data: { reached, count } });
    // Sometimes one of those baptized long ago is now a priest: everything must be done again for him too.
    const young = s.clergy.filter((x) => isPriest(x) && x.status === 'active' && x.born >= toYMD(s.weekStart).year - Number(ev.data?.years) - 32 && x.id !== c?.id);
    if (young.length && rnd() < 0.25) next = schedule(next, { week: s.weekStart + 4 * 7, kind: 'priest-rebaptized', data: { priest: young[Math.floor(rnd() * young.length)].id } });
    return addLog(next, choice === 'public' ? `You tell the archdiocese openly what happened, and set up a help line. The story makes the national news.` : 'Letters go to every family in the records.');
  },
});

registerScheduled('baptisms-redone', (s, e) =>
  addLog(bump(s, { faith: 0.5 }), `${e.data?.reached} of the ${e.data?.count} affected have now been baptized, confirmed, and received Communion again${Number(e.data?.reached) < Number(e.data?.count) ? '; the search for the rest goes on' : ''}.`, 'good'),
);

registerScheduled('priest-rebaptized', (s, e) => {
  const c = priestBy(s, e.data?.priest);
  if (!c) return s;
  return addLog(mood(s, c.id, -5), `${titleOf(c)} learns he was among those baptized invalidly, so he was never validly ordained. You baptize and confirm him, ordain him a deacon, and then a priest, in one week; the Masses he said and the absolutions he gave must be addressed. He bears it with grace.`, 'bad');
});

// ---- An alleged apparition ----

const VERDICTS = [
  { id: 'nihil', label: 'Nihil obstat', detail: 'No objection: the faithful may take part in the devotion. (The Church does not declare it supernatural.)' },
  { id: 'prae', label: 'Prae oculis habeatur', detail: 'Positive signs, with some points needing clarification.' },
  { id: 'curatur', label: 'Curatur', detail: 'Good fruits mixed with problems: no promotion, but the devotion is not forbidden.' },
  { id: 'sub', label: 'Sub mandato', detail: 'The devotion is placed under the bishop’s direction.' },
  { id: 'prohibetur', label: 'Prohibetur et obstruatur', detail: 'The devotion is prohibited.' },
  { id: 'non', label: 'Declaratio de non supernaturalitate', detail: 'Clear evidence that it is not supernatural.' },
];
/** What the commission finds, and the verdicts that fit it. */
const FINDINGS = [
  { text: 'good fruits: conversions, confessions, and peace, and nothing contrary to faith or morals', fits: ['nihil', 'prae'] },
  { text: 'some good fruits, but money is being collected and the visionary’s messages contain errors', fits: ['curatur', 'sub'] },
  { text: 'evidence that the visionary staged it, and messages contrary to the faith', fits: ['prohibetur', 'non'] },
];

registerCrisis({
  kind: 'apparition',
  weight: (s) => (s.apparition ? 0 : 0.12),
  open: (s, rnd) => {
    const p = s.parishes[Math.floor(rnd() * s.parishes.length)];
    return addLog(openEvent({ ...s, apparition: true }, { kind: 'apparition', week: s.weekStart, due: s.weekStart + 21, data: { parish: p.id, finding: Math.floor(rnd() * FINDINGS.length) } }), `A woman of ${parishRef(p.name)} says the Blessed Virgin appears to her; crowds gather at her house. See your agenda.`, 'bad');
  },
});

registerEvent({
  kind: 'apparition',
  category: 'doctrine',
  title: (ev) => ['An alleged apparition', 'The commission’s report', 'Rome’s answer'][ev.step ?? 0],
  text: (ev) => {
    switch (ev.step ?? 0) {
      case 0:
        return 'A parishioner says the Blessed Virgin appears to her on the first Saturday of each month, with messages. Hundreds come; some speak of healings. Under the Dicastery’s 2024 norms you must look into it, and may not declare it supernatural yourself.';
      case 1:
        return `The commission (a theologian, a canonist, and a psychologist) reports ${FINDINGS[Number(ev.data?.finding)].text}. Which determination will you propose to the Dicastery for the Doctrine of the Faith?`;
      default:
        return '';
    }
  },
  options: (ev) =>
    (ev.step ?? 0) === 0
      ? [
          { id: 'commission', label: 'Appoint a commission to study it', detail: 'Months of careful work, as the norms require.' },
          { id: 'caution', label: 'Urge prudence and wait', detail: 'The crowds grow, and so do the questions.' },
        ]
      : VERDICTS.map((v) => ({ id: v.id, label: v.label, detail: v.detail })),
  fallback: (ev) => ((ev.step ?? 0) === 0 ? 'commission' : 'sub'),
  apply: (s, ev, choice) => {
    if ((ev.step ?? 0) === 0) {
      if (choice === 'caution') return nextStep(addLog(bump(s, { engagement: 0.5, faith: -0.3 }), 'You urge prudence. The crowds keep coming, and the newspapers with them.'), ev, 16);
      return nextStep(addLog(s, 'You appoint a commission to study the reported apparitions, under the 2024 norms.'), ev, 12);
    }
    const fits = FINDINGS[Number(ev.data?.finding)].fits.includes(choice);
    return addLog(schedule(s, { week: s.weekStart + 8 * 7, kind: 'apparition-answer', data: { verdict: choice, fits: fits ? 1 : 0, parish: String(ev.data?.parish) } }), `You send your proposed determination, ${VERDICTS.find((v) => v.id === choice)?.label}, to the Dicastery for the Doctrine of the Faith.`);
  },
});

registerScheduled('apparition-answer', (s, e) => {
  const v = String(e.data?.verdict);
  const label = VERDICTS.find((x) => x.id === v)?.label;
  if (Number(e.data?.fits) !== 1) {
    return addLog(bump(s, { engagement: -0.8 }), `The Dicastery does not approve your determination (${label}): it does not fit the commission’s findings. You must study it again, and the delay is noticed.`, 'bad');
  }
  const p = s.parishes.find((x) => x.id === e.data?.parish);
  if (v === 'nihil' || v === 'prae') {
    const next = p ? setParish(s, p.id, (x) => ({ ...x, attendance: clamp(x.attendance + 3, 2, 60) })) : s;
    return addLog(bump(next, { faith: 2, engagement: 2 }), `The Dicastery approves: ${label}. Pilgrims come to ${parishRef(p?.name) ?? 'the parish'}; confessions there double.`, 'good');
  }
  if (v === 'curatur' || v === 'sub') return addLog(bump(s, { faith: 0.5 }), `The Dicastery approves: ${label}. The devotion continues quietly, under your guidance.`);
  return addLog(bump(s, { faith: 0.8, engagement: -1 }), `The Dicastery approves: ${label}. The crowds are told plainly; most go home, some angrily.`);
});

export const DOCTRINE_KINDS = ['heterodox', 'liturgy', 'baptism', 'apparition'];
