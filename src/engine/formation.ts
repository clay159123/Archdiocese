import type { FormationDims, GameState, Seminarian } from '../types';
import { addLog, clamp } from './log';
import { nextStep, openEvent, registerEvent, registerOpener } from './events';
import { dn, toYMD } from './calendar/dates';
import { DIACONATE_AFTER } from '../data/clergy/seminary';
import { languageOf } from './assignments';
import { homeGrowth, ownSeminary, seminaryName, seminaryTitle, studiesAtHome } from './ownSeminary';

// Formation, man by man (7b), after the US Program of Priestly Formation (6th ed., 2022) and the Ratio Fundamentalis
// (2016): four dimensions (human, spiritual, intellectual, pastoral) grown through four stages; a yearly evaluation
// with the rector's recommendation; a summer assignment; the scrutinies before orders (c. 1051), which are yours.

export const DIMS: { key: keyof FormationDims; label: string; tip: string }[] = [
  { key: 'human', label: 'Human', tip: 'Maturity, honesty, the capacity for friendship and celibate chastity: the foundation of the rest.' },
  { key: 'spiritual', label: 'Spiritual', tip: 'A life of prayer, love for the Eucharist and the Liturgy of the Hours, docility to direction.' },
  { key: 'intellectual', label: 'Intellectual', tip: 'Philosophy and theology: knowing the faith, and able to teach it.' },
  { key: 'pastoral', label: 'Pastoral', tip: 'The heart of a shepherd: the sick, the poor, the parish.' },
];

/** What each seminary is known for. */
const EMPHASIS: Record<string, keyof FormationDims> = { kenrick: 'human', mount: 'spiritual', mundelein: 'pastoral', nac: 'intellectual' };

const yearOf = (s: GameState) => toYMD(s.weekStart).year;
const r1 = (n: number) => Math.round(clamp(n, 1, 10) * 10) / 10;

/** His four dimensions: from his record if formation has begun, else from his gifts and character. */
export function dimsOf(m: Seminarian): FormationDims {
  if (m.dims) return m.dims;
  const t = (id: string) => m.traits.includes(id);
  return {
    human: r1(4 + (t('abrasive') ? -1.5 : 0) + (t('lonely') ? -1 : 0) + (t('charity') ? 1 : 0) + m.year * 0.4),
    spiritual: r1(m.skills.liturgy * 0.6 + (t('devout') ? 2 : 0) + m.year * 0.3),
    intellectual: r1(m.skills.preaching * 0.6 + (t('scholar') ? 2 : 0) + m.year * 0.4),
    pastoral: r1(m.skills.pastoral * 0.6 + (t('youth') || t('charity') ? 1 : 0) + m.year * 0.3),
  };
}

export const average = (d: FormationDims) => (d.human + d.spiritual + d.intellectual + d.pastoral) / 4;

/** The rector's recommendation, from the dimensions. */
export function recommend(m: Seminarian): 'advance' | 'repeat' | 'away' | 'dismiss' {
  const d = dimsOf(m);
  const low = Math.min(d.human, d.spiritual, d.intellectual, d.pastoral);
  if (d.human < 2) return 'dismiss';
  if (low < 2.6) return average(d) < 3.5 ? 'dismiss' : 'away';
  if (average(d) < 3.2 + m.year * 0.12) return 'repeat';
  return 'advance';
}

const stage = (y: number) => (y <= 1 ? 'propaedeutic' : y <= 3 ? 'discipleship' : y <= DIACONATE_AFTER ? 'configuration' : 'vocational synthesis');

const SUMMERS: Record<string, { label: string; detail: string; add: Partial<FormationDims>; language?: string }> = {
  parish: { label: 'A parish', detail: 'Living in a rectory, learning the work: pastoral.', add: { pastoral: 0.8, human: 0.3 } },
  spanish: { label: 'Spanish immersion', detail: 'Ten weeks in Mexico: the language, and the faith of another people.', add: { pastoral: 0.4, human: 0.4 }, language: 'Spanish' },
  cpe: { label: 'Hospital chaplaincy (CPE)', detail: 'Clinical pastoral education: the sick and the dying. Hard, and formative.', add: { pastoral: 1, human: 0.6 } },
  mission: { label: 'A mission abroad', detail: 'Serving the poor in a mission diocese: humbling, and it widens the heart.', add: { human: 0.8, spiritual: 0.4 } },
  retreat: { label: 'A long retreat', detail: 'The thirty-day Spiritual Exercises: prayer goes deep.', add: { spiritual: 1.1 } },
};

/** What the rector would advise for the summer: what he needs most. */
export function wiseSummer(m: Seminarian, s: GameState): string {
  const d = dimsOf(m);
  const spanishNeeded = s.parishes.some((p) => languageOf(p) === 'Spanish') && !m.languages.includes('Spanish');
  if (spanishNeeded && m.year >= 2) return 'spanish';
  const weakest = (Object.keys(d) as (keyof FormationDims)[]).reduce((a, b) => (d[b] < d[a] ? b : a));
  return { human: 'mission', spiritual: 'retreat', intellectual: 'parish', pastoral: 'cpe' }[weakest];
}

const findM = (s: GameState, id: unknown) => s.seminary?.seminarians.find((m) => m.id === id);
const setM = (s: GameState, id: string, f: (m: Seminarian) => Seminarian): GameState =>
  s.seminary ? { ...s, seminary: { ...s.seminary, seminarians: s.seminary.seminarians.map((m) => (m.id === id ? f(m) : m)) } } : s;
const removeM = (s: GameState, id: string): GameState =>
  s.seminary ? { ...s, seminary: { ...s.seminary, seminarians: s.seminary.seminarians.filter((m) => m.id !== id) } } : s;

// ---- The yearly evaluation, and the summer ----

registerEvent({
  kind: 'evaluation',
  category: 'routine',
  title: (ev, s) => {
    const m = findM(s, ev.data?.seminarian);
    return `${ev.step ? 'Summer' : 'Evaluation'}: ${m?.name ?? 'a seminarian'}${m ? `, year ${m.year}` : ''}`;
  },
  text: (ev, s) => {
    const m = findM(s, ev.data?.seminarian);
    if (!m) return '';
    const d = dimsOf(m);
    if (ev.step) return `Where will ${m.name} spend the summer? (Human ${d.human}, spiritual ${d.spiritual}, intellectual ${d.intellectual}, pastoral ${d.pastoral}.)`;
    const rec = recommend(m);
    const sem = seminaryName(s, m.seminary);
    return `The rector of ${sem} reports on ${m.name}, in the ${stage(m.year)} stage: human ${d.human}, spiritual ${d.spiritual}, intellectual ${d.intellectual}, pastoral ${d.pastoral}. He recommends: ${{ advance: 'that he advance', repeat: 'that he repeat the year', away: 'a year away from formation, to mature', dismiss: 'that he leave formation' }[rec]}.`;
  },
  options: (ev, s) => {
    const m = findM(s, ev.data?.seminarian);
    if (ev.step) return Object.entries(SUMMERS).map(([id, x]) => ({ id, label: x.label, detail: x.detail, disabled: id === 'spanish' && m?.languages.includes('Spanish') ? 'He already speaks Spanish.' : undefined }));
    const gifted = m && dimsOf(m).intellectual >= 7.5 && m.seminary !== 'nac' && m.year <= 3;
    return [
      { id: 'advance', label: 'Advance to the next year', detail: 'He goes on in formation.' },
      { id: 'repeat', label: 'Repeat the year', detail: 'More time where he is weak.' },
      { id: 'away', label: 'A year away from formation', detail: 'To work and mature; he may come back.' },
      { id: 'dismiss', label: 'Ask him to leave formation', detail: 'With charity; he is not called, or not ready.' },
      ...(gifted ? [{ id: 'rome', label: 'Send him to Rome, to the North American College', detail: 'A gifted mind: theology at the pontifical universities. Costlier; Italian and Latin; a future professor.' }] : []),
    ];
  },
  fallback: (ev, s) => {
    const m = findM(s, ev.data?.seminarian);
    if (!m) return 'advance';
    return ev.step ? wiseSummer(m, s) : recommend(m);
  },
  apply: (s, ev, choice) => {
    const m = findM(s, ev.data?.seminarian);
    if (!m) return s;
    if (ev.step) return addLog(setM(s, m.id, (x) => ({ ...x, summer: choice })), `${m.name} will spend the summer: ${SUMMERS[choice].label.toLowerCase()}.`);
    if (choice === 'dismiss') return addLog(removeM(s, m.id), `${m.name} leaves formation, with your blessing and your thanks. You pray for him.`);
    if (choice === 'away') return addLog(setM(s, m.id, (x) => ({ ...x, awayUntil: yearOf(s) + 1 })), `${m.name} takes a year away from formation, to work and to mature.`);
    let next = setM(s, m.id, (x) => ({ ...x, next: choice === 'repeat' ? 'repeat' : 'advance', seminary: choice === 'rome' ? 'nac' : x.seminary }));
    if (choice === 'rome') next = addLog(next, `${m.name} will go to Rome in the autumn, to study theology at the North American College.`, 'good');
    return nextStep(next, ev, 2);
  },
});

// ---- The scrutinies before diaconate (yours) ----

registerEvent({
  kind: 'scrutinies',
  // Calling a man to orders is yours alone, and it holds the week until you decide.
  category: 'formation',
  title: (ev, s) => `Call ${findM(s, ev.data?.seminarian)?.name ?? 'him'} to orders?`,
  text: (ev, s) => {
    const m = findM(s, ev.data?.seminarian);
    if (!m) return '';
    const d = dimsOf(m);
    return `${m.name} has written his petition for the diaconate (c. 1036) and made his declaration of freedom (c. 1028). The rector's report is in; the banns have been read in his parish, and no impediment has come to light (c. 1051). Human ${d.human}, spiritual ${d.spiritual}, intellectual ${d.intellectual}, pastoral ${d.pastoral}. Only you can call him to orders, and only with moral certainty that he is ready (c. 1052).`;
  },
  options: () => [
    { id: 'call', label: 'Call him to orders this June', detail: 'He will be ordained a deacon, on the way to the priesthood.' },
    { id: 'wait', label: 'Wait a year', detail: 'You are not yet certain. He goes on in formation.' },
  ],
  fallback: () => 'call',
  apply: (s, ev, choice) => {
    const m = findM(s, ev.data?.seminarian);
    if (!m) return s;
    if (choice === 'wait') return addLog(setM(s, m.id, (x) => ({ ...x, hold: yearOf(s) })), `You do not call ${m.name} to orders this year.`);
    return addLog(s, `You call ${m.name} to orders: he will be ordained a deacon in June.`, 'good');
  },
});

// ---- A seminarian's own life ----

const TROUBLES = [
  { id: 'doubt', text: (n: string) => `${n} tells his formator he doubts his call.`, options: [{ id: 'direct', label: 'More time with his spiritual director', detail: 'Doubt is part of discernment; most come through it.' }, { id: 'away', label: 'A year away to discern', detail: 'Some come back surer.' }] },
  { id: 'love', text: (n: string) => `${n} has fallen in love, and is torn.`, options: [{ id: 'direct', label: 'Let him discern it with his director', detail: 'He must be free; he may stay or go.' }, { id: 'away', label: 'A year away to discern', detail: 'Space to decide honestly.' }] },
  { id: 'study', text: (n: string) => `${n} is failing his philosophy courses.`, options: [{ id: 'tutor', label: 'Pay for a tutor ($3,000)', detail: 'Most catch up.' }, { id: 'direct', label: 'Leave it to the seminary', detail: 'He may have to repeat the year.' }] },
  { id: 'ill', text: (n: string) => `${n} is seriously ill.`, options: [{ id: 'rest', label: 'A semester at home to recover', detail: 'He falls behind, and gets well.' }, { id: 'direct', label: 'Let him keep on, with care', detail: 'He pushes through, worn.' }] },
];

registerEvent({
  kind: 'seminarian-life',
  category: 'routine',
  title: (ev, s) => `${findM(s, ev.data?.seminarian)?.name ?? 'A seminarian'}`,
  text: (ev, s) => TROUBLES[Number(ev.data?.t)].text(findM(s, ev.data?.seminarian)?.name ?? 'A seminarian'),
  options: (ev) => TROUBLES[Number(ev.data?.t)].options,
  fallback: () => 'direct',
  apply: (s, ev, choice, rnd) => {
    const m = findM(s, ev.data?.seminarian);
    if (!m) return s;
    const t = TROUBLES[Number(ev.data?.t)].id;
    const d = dimsOf(m);
    if (choice === 'away') return addLog(setM(s, m.id, (x) => ({ ...x, awayUntil: yearOf(s) + 1 })), `${m.name} takes a year away from formation.`);
    if (choice === 'tutor') return addLog(setM({ ...s, resources: { ...s.resources, treasury: s.resources.treasury - 3000 } }, m.id, (x) => ({ ...x, dims: { ...d, intellectual: r1(d.intellectual + 1) } })), `${m.name} catches up with a tutor.`, 'good');
    if (choice === 'rest') return addLog(setM(s, m.id, (x) => ({ ...x, next: 'repeat' })), `${m.name} goes home to recover; he will repeat the year.`);
    // Left to his director and the seminary.
    const leaves = (t === 'doubt' && rnd() < 0.3) || (t === 'love' && rnd() < 0.5);
    if (leaves) return addLog(removeM(s, m.id), `${m.name} discerns that he is not called, and leaves the seminary with your blessing.`);
    if (t === 'study') return setM(s, m.id, (x) => ({ ...x, next: rnd() < 0.5 ? 'repeat' : x.next }));
    return addLog(setM(s, m.id, (x) => ({ ...x, dims: { ...d, spiritual: r1(d.spiritual + 0.5), human: r1(d.human + 0.3) } })), `${m.name} comes through it, surer of his call.`, 'good');
  },
});

registerOpener('seminarian-life', (s, rnd) => {
  const list = s.seminary?.seminarians.filter((m) => !m.awayUntil) ?? [];
  if (!list.length) return s;
  const m = list[Math.floor(rnd() * list.length)];
  return openEvent(s, { kind: 'seminarian-life', week: s.weekStart, due: s.weekStart + 21, data: { seminarian: m.id, t: Math.floor(rnd() * TROUBLES.length) }, id: `life-${m.id}-${s.weekStart}` });
});
registerOpener('evaluation', (s) => {
  const m = s.seminary?.seminarians[0];
  return m ? openEvent(s, { kind: 'evaluation', week: s.weekStart, due: s.weekStart + 21, data: { seminarian: m.id }, id: `eval-${m.id}-test-${s.weekStart}` }) : s;
});

// ---- Each week ----

/** April: evaluations and scrutinies. August: the year turns, with the summer's fruits. Through the year: life. */
export function advanceFormation(state: GameState, rnd: () => number): GameState {
  let s = state;
  const year = yearOf(s);
  const within = (d: number) => d >= s.weekStart && d <= s.weekStart + 6;
  const sem = s.seminary;
  if (!sem) return s;

  if (within(dn(year, 3, 15))) {
    for (const m of sem.seminarians.filter((x) => !x.awayUntil)) {
      s = openEvent(s, { kind: 'evaluation', week: s.weekStart, due: s.weekStart + 6 * 7, data: { seminarian: m.id }, id: `eval-${m.id}-${year}` });
      // Those to be ordained deacons this June: the scrutinies.
      if (m.year >= DIACONATE_AFTER && year - m.born >= 23 && m.hold !== year) s = openEvent(s, { kind: 'scrutinies', week: s.weekStart, due: s.weekStart + 6 * 7, data: { seminarian: m.id }, id: `scrut-${m.id}-${year}` });
    }
    if (sem.seminarians.length) s = addLog(s, 'The rectors’ reports on your seminarians have come. See your agenda.');
  }

  // Now and then, something in a seminarian's own life (a few times a year across them all).
  if (sem.seminarians.length && rnd() < 0.0025 * sem.seminarians.length) {
    const list = sem.seminarians.filter((m) => !m.awayUntil && !s.events?.some((e) => e.data?.seminarian === m.id));
    if (list.length) {
      const m = list[Math.floor(rnd() * list.length)];
      s = openEvent(s, { kind: 'seminarian-life', week: s.weekStart, due: s.weekStart + 21, data: { seminarian: m.id, t: Math.floor(rnd() * TROUBLES.length) }, id: `life-${m.id}-${s.weekStart}` });
    }
  }

  if (within(dn(year, 7, 15))) {
    const out: Seminarian[] = [];
    for (const m of s.seminary!.seminarians) {
      if (m.awayUntil && m.awayUntil > year) {
        out.push(m);
        continue;
      }
      if (m.awayUntil) {
        // Back from his year away: most return; some do not.
        if (rnd() < 0.35) {
          s = addLog(s, `${m.name} does not return to the seminary after his year away. He goes with your blessing.`);
          continue;
        }
        s = addLog(s, `${m.name} returns to the seminary after his year away, more mature.`);
        out.push({ ...m, awayUntil: undefined, dims: { ...dimsOf(m), human: r1(dimsOf(m).human + 1.2) } });
        continue;
      }
      // A year of formation: growth in every dimension, more where his seminary is strong, and the summer's fruit.
      const d = { ...dimsOf(m) };
      const emph = EMPHASIS[m.seminary];
      const home = m.seminary === 'home' ? homeGrowth(s) : {};
      for (const k of Object.keys(d) as (keyof FormationDims)[]) d[k] = r1(d[k] + 0.5 + rnd() * 0.5 + (k === emph ? 0.4 : 0) + (home[k] ?? 0));
      const summer = m.summer ? SUMMERS[m.summer] : undefined;
      for (const [k, v] of Object.entries(summer?.add ?? {})) d[k as keyof FormationDims] = r1(d[k as keyof FormationDims] + (v ?? 0));
      const languages = summer?.language && !m.languages.includes(summer.language) ? [...m.languages, summer.language] : m.languages;
      const advance = m.next !== 'repeat';
      const year2 = advance ? m.year + 1 : m.year;
      if (advance && year2 === 4) s = addLog(s, `${m.name} is admitted to candidacy for holy orders (c. 1034).`);
      if (advance && year2 === 5) s = addLog(s, `${m.name} is instituted lector and acolyte (c. 1035).`);
      // Where he studies next year: at home if your seminary takes that year, and has its staff; else elsewhere.
      const where = studiesAtHome(s, year2) ? 'home' : m.seminary === 'home' ? (m.summers?.length ? 'mundelein' : 'kenrick') : m.seminary;
      if (where === 'home' && m.seminary !== 'home') s = addLog(s, `${m.name} begins his year ${year2} at ${seminaryTitle(ownSeminary(s))}.`);
      out.push({ ...m, seminary: where, year: year2, dims: d, languages, next: undefined, summers: [...(m.summers ?? []), ...(m.summer ? [m.summer] : [])], summer: undefined });
    }
    s = { ...s, seminary: { ...s.seminary!, seminarians: out } };
  }
  return s;
}

/** His gifts as a priest, shaped by his formation. */
export function skillsAtOrdination(m: Seminarian) {
  const d = dimsOf(m);
  const mix = (a: number, b: number) => Math.round(clamp((a + b) / 2 + 1, 1, 10));
  return { preaching: mix(m.skills.preaching, d.intellectual), administration: m.skills.administration, pastoral: mix(m.skills.pastoral, d.pastoral), liturgy: mix(m.skills.liturgy, d.spiritual) };
}

export const SUMMER_LABEL = (id: string) => SUMMERS[id]?.label ?? id;
