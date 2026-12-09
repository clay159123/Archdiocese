import type { Cleric, DeaconMan, Diaconate, GameState } from '../types';
import { DEACON_PROGRAM, DEACON_YEARS, OCCUPATIONS, WIVES } from '../data/clergy/diaconate';
import { NAMES_BY_LANGUAGE } from '../data/clergy/vocations';
import { TRAITS } from '../data/clergy/traits';
import { addLog, clamp } from './log';
import { dn, toYMD } from './calendar/dates';
import { languageOf } from './assignments';
import { isPriest, titleOf } from './clergy';
import { openEvent, registerEvent, registerOpener } from './events';
import { randomRange } from './rng';

// The permanent diaconate program (7d). Deacons serve the Word, the altar, and charity; most are married men with
// families and careers. Calling a man to orders is yours (c. 1051-1052).

const yearOf = (s: GameState) => toYMD(s.weekStart).year;
const blank = (): Diaconate => ({ open: false, wives: false, inquirers: [], applicants: [], men: [] });
export const diaconate = (s: GameState): Diaconate => s.diaconate ?? blank();

export function diaconateCost(s: GameState): number {
  const d = s.diaconate;
  if (!d?.open) return 0;
  return DEACON_PROGRAM.upkeep + d.men.length * DEACON_PROGRAM.perMan + (d.wives ? DEACON_PROGRAM.wives : 0);
}

export function openProgram(s: GameState): GameState {
  if (diaconate(s).open) return s;
  return addLog({ ...s, diaconate: { ...diaconate(s), open: true }, resources: { ...s.resources, treasury: s.resources.treasury - DEACON_PROGRAM.startCost } }, 'You establish a program of formation for the permanent diaconate. Name a director to lead it.', 'good');
}

export function directorProblem(s: GameState, id: string): string | null {
  const c = s.clergy.find((x) => x.id === id);
  if (!c || c.status !== 'active') return 'He must be in active ministry.';
  if (!isPriest(c) && c.kind !== 'permanent-deacon') return 'A priest or a permanent deacon.';
  return null;
}

export function setDirector(s: GameState, id: string): GameState {
  if (directorProblem(s, id)) return s;
  const c = s.clergy.find((x) => x.id === id)!;
  return addLog({ ...s, diaconate: { ...diaconate(s), director: id } }, `${titleOf(c)} is named director of formation for the permanent diaconate. He keeps his other work.`);
}

export const toggleWives = (s: GameState): GameState => ({ ...s, diaconate: { ...diaconate(s), wives: !diaconate(s).wives } });

function newMan(s: GameState, from: string, lang: string, rnd: () => number): DeaconMan {
  const names = NAMES_BY_LANGUAGE[lang] ?? NAMES_BY_LANGUAGE.English;
  const pick = <T,>(l: T[]) => l[Math.floor(rnd() * l.length)];
  const married = rnd() < 0.9;
  const age = married ? 36 + Math.floor(rnd() * 26) : 28 + Math.floor(rnd() * 25);
  const sk = () => 4 + Math.floor(rnd() * 5);
  return {
    id: `dcn-${s.weekStart}-${Math.floor(rnd() * 1e6)}`,
    name: `${pick(names.given)} ${pick(names.surnames)}`,
    born: yearOf(s) - age, from, language: lang,
    wife: married ? pick(WIVES) : undefined, children: married ? Math.floor(rnd() * 5) : 0,
    work: pick(OCCUPATIONS),
    skills: { preaching: sk(), administration: sk(), pastoral: sk(), liturgy: sk() },
    traits: [pick(TRAITS).id],
    appearance: { skin: pick(names.skin), hair: age > 50 ? pick(['gray', 'white', 'brown']) : pick(['black', 'brown', 'auburn', 'blond']), hairStyle: pick(['short', 'parted', 'receding', 'bald']), beard: rnd() < 0.3 ? 'short' : 'none', glasses: rnd() < 0.45 ? pick(['rect', 'round']) : 'none' },
    year: 0,
    decides: s.weekStart + (8 + Math.floor(rnd() * 16)) * 7,
  };
}

/** Whether the law allows him to be ordained this year: 35 if married, 25 if not (c. 1031 §2). */
export const oldEnough = (m: DeaconMan, year: number) => year - m.born >= (m.wife ? 35 : 25);

export function accept(s: GameState, id: string): GameState {
  const d = diaconate(s);
  const m = d.applicants.find((x) => x.id === id);
  if (!m) return s;
  return addLog({ ...s, diaconate: { ...d, applicants: d.applicants.filter((x) => x !== m), men: [...d.men, { ...m, year: 1 }] } }, `${m.name}${m.wife ? `, with ${m.wife}’s consent,` : ''} begins aspirancy for the permanent diaconate.`, 'good');
}

export function decline(s: GameState, id: string): GameState {
  const d = diaconate(s);
  const m = d.applicants.find((x) => x.id === id);
  if (!m) return s;
  return addLog({ ...s, diaconate: { ...d, applicants: d.applicants.filter((x) => x !== m) } }, `You thank ${m.name} and decline his application for now.`);
}

// ---- Calling men to orders (yours) ----

registerEvent({
  kind: 'deacon-call',
  category: 'formation',
  title: (ev, s) => `Call ${diaconate(s).men.find((m) => m.id === ev.data?.man)?.name ?? 'him'} to the diaconate?`,
  text: (ev, s) => {
    const m = diaconate(s).men.find((x) => x.id === ev.data?.man);
    if (!m) return '';
    return `${m.name}, ${yearOf(s) - m.born}, ${m.work}${m.wife ? `, married to ${m.wife}, who has given her written consent (c. 1050 3°)` : ', unmarried, who will promise celibacy (c. 1037)'}, has finished four years of formation. The director's report is in; the banns have been read in ${m.from}. Will you call him to orders this October?`;
  },
  options: () => [
    { id: 'call', label: 'Call him to orders', detail: 'He will be ordained a permanent deacon at the cathedral in October.' },
    { id: 'wait', label: 'Wait a year', detail: 'You are not yet certain.' },
  ],
  fallback: () => 'call',
  apply: (s, ev, choice) => {
    const d = diaconate(s);
    const m = d.men.find((x) => x.id === ev.data?.man);
    if (!m) return s;
    if (choice === 'wait') return addLog({ ...s, diaconate: { ...d, men: d.men.map((x) => (x === m ? { ...x, hold: yearOf(s) } : x)) } }, `You do not call ${m.name} to orders this year.`);
    return addLog(s, `You call ${m.name} to the diaconate: he will be ordained in October.`, 'good');
  },
});

// ---- A man's life in formation ----

const TROUBLES = [
  { id: 'consent', text: (m: DeaconMan) => `${m.wife} tells the director she cannot go on: the evenings and weekends are too much for the family. Without her consent, ${m.name} cannot be ordained (c. 1050 3°).`, married: true },
  { id: 'move', text: (m: DeaconMan) => `${m.name}’s employer is moving him across the country.`, married: false },
  { id: 'widowed', text: (m: DeaconMan) => `${m.name}’s wife, ${m.wife}, has died. If he is ordained, he may not marry again (c. 1087).`, married: true },
];

registerEvent({
  kind: 'deacon-life',
  category: 'routine',
  title: (ev, s) => diaconate(s).men.find((m) => m.id === ev.data?.man)?.name ?? 'A deacon candidate',
  text: (ev, s) => {
    const m = diaconate(s).men.find((x) => x.id === ev.data?.man);
    return m ? TROUBLES[Number(ev.data?.t)].text(m) : '';
  },
  options: (ev) => {
    const t = TROUBLES[Number(ev.data?.t)].id;
    if (t === 'consent') return [{ id: 'pause', label: 'A year’s pause, for the family', detail: 'She may give her consent again.' }, { id: 'leave', label: 'He leaves formation, with thanks', detail: 'His family comes first.' }];
    if (t === 'move') return [{ id: 'leave', label: 'Release him, with a letter to his new bishop', detail: 'He may continue in his new diocese.' }];
    return [{ id: 'stay', label: 'Walk with him in his grief', detail: 'He may continue, to be ordained as a celibate deacon.' }, { id: 'pause', label: 'A year’s pause', detail: 'Time to grieve.' }];
  },
  fallback: (ev) => (TROUBLES[Number(ev.data?.t)].id === 'widowed' ? 'stay' : TROUBLES[Number(ev.data?.t)].id === 'consent' ? 'pause' : 'leave'),
  apply: (s, ev, choice, rnd) => {
    const d = diaconate(s);
    const m = d.men.find((x) => x.id === ev.data?.man);
    if (!m) return s;
    const set = (f: (x: DeaconMan) => DeaconMan | null): GameState => ({ ...s, diaconate: { ...d, men: d.men.map((x) => (x === m ? f(x) : x)).filter(Boolean) as DeaconMan[] } });
    const t = TROUBLES[Number(ev.data?.t)].id;
    if (choice === 'leave') return addLog(set(() => null), `${m.name} leaves deacon formation, with your thanks.`);
    if (choice === 'pause') {
      // After a year, he returns, or does not.
      if (rnd() < 0.5) return addLog(set(() => null), `${m.name} does not return to formation after his pause.`);
      return addLog(set((x) => ({ ...x, hold: yearOf(s) + 1 })), `${m.name} pauses formation for a year${t === 'consent' ? `; ${m.wife} will decide again` : ''}.`);
    }
    return addLog(set((x) => ({ ...x, widowed: true })), `${m.name} goes on in formation, now as a widower.`);
  },
});

registerOpener('deacon-life', (s, rnd) => {
  const d = diaconate(s);
  const m = d.men.find((x) => x.wife) ?? d.men[0];
  return m ? openEvent(s, { kind: 'deacon-life', week: s.weekStart, due: s.weekStart + 21, data: { man: m.id, t: Math.floor(rnd() * 3) }, id: `dlife-${m.id}-${s.weekStart}` }) : s;
});

// ---- Ordination ----

/** The parish where he will serve: his own. */
function ordain(s: GameState, m: DeaconMan): GameState {
  const year = yearOf(s);
  const parish = s.parishes.find((p) => p.name === m.from) ?? s.parishes[0];
  const c: Cleric = {
    id: m.id, name: m.name, kind: 'permanent-deacon', status: 'active', born: m.born, ordained: year,
    wife: m.widowed ? undefined : m.wife,
    skills: { preaching: clamp(m.skills.preaching + 1, 1, 10), administration: m.skills.administration, pastoral: clamp(m.skills.pastoral + 1, 1, 10), liturgy: clamp(m.skills.liturgy + 1, 1, 10) },
    languages: m.language === 'English' ? ['English'] : ['English', m.language], degrees: [], health: 85, morale: 85,
    traits: m.traits, known: [], appearance: m.appearance,
    assignment: { parishId: parish.id, role: 'deacon', since: year },
    history: [{ year: year - 4, text: `Began formation for the permanent diaconate; ${m.work}` }, { year, text: `Ordained a permanent deacon${m.wife && !m.widowed ? `, with ${m.wife}’s consent` : ''}; deacon at ${parish.name}` }],
  };
  return { ...s, clergy: [...s.clergy, c] };
}

// ---- Each week ----

export function advanceDiaconate(state: GameState, rnd: () => number): GameState {
  const d0 = state.diaconate;
  if (!d0?.open) return state;
  let s = state;
  const year = yearOf(s);
  const within = (n: number) => n >= s.weekStart && n <= s.weekStart + 6;
  // Inquiries: more where deacons already serve, and where the people are engaged.
  for (const p of s.parishes) {
    const deacons = s.clergy.filter((c) => c.status === 'active' && c.kind === 'permanent-deacon' && c.assignment.parishId === p.id).length;
    if (rnd() < 0.012 * (p.families / 2000) * (s.resources.engagement / 45) * (1 + deacons * 0.25) * (d0.director ? 1 : 0.5)) {
      const lang = languageOf(p) && rnd() < 0.6 ? languageOf(p)! : 'English';
      s = { ...s, diaconate: { ...diaconate(s), inquirers: [...diaconate(s).inquirers, newMan(s, p.name, lang, rnd)] } };
    }
  }
  // Men who have inquired long enough: most apply.
  const d1 = diaconate(s);
  const ready = d1.inquirers.filter((m) => s.weekStart >= (m.decides ?? 0));
  if (ready.length) {
    const apply = ready.filter(() => rnd() < 0.6);
    s = { ...s, diaconate: { ...d1, inquirers: d1.inquirers.filter((m) => !ready.includes(m)), applicants: [...d1.applicants, ...apply] } };
    for (const m of apply) s = addLog(s, `${m.name}, ${year - m.born}, ${m.work}${m.wife ? `, with his wife ${m.wife}` : ''}, applies for the permanent diaconate. See the Seminary tab.`);
  }
  // Now and then, life intervenes.
  const d2 = diaconate(s);
  // Wives invited into formation: families hold steadier.
  if (d2.men.length && rnd() < 0.002 * d2.men.length * (d2.wives ? 0.6 : 1)) {
    const m = d2.men[Math.floor(rnd() * d2.men.length)];
    const options = TROUBLES.map((t, i) => ({ t, i })).filter(({ t }) => !t.married || m.wife);
    const pick = options[Math.floor(rnd() * options.length)];
    if (!s.events?.some((e) => e.data?.man === m.id)) s = openEvent(s, { kind: 'deacon-life', week: s.weekStart, due: s.weekStart + 21, data: { man: m.id, t: pick.i }, id: `dlife-${m.id}-${s.weekStart}` });
  }
  // August: the scrutinies for those finishing.
  if (within(dn(year, 7, 1))) {
    for (const m of diaconate(s).men.filter((x) => x.year >= DEACON_YEARS && x.hold !== year && oldEnough(x, year))) {
      s = openEvent(s, { kind: 'deacon-call', week: s.weekStart, due: s.weekStart + 6 * 7, data: { man: m.id }, id: `dcall-${m.id}-${year}` });
    }
  }
  // October: the ordinations; September: the year turns.
  if (within(dn(year, 9, 10))) {
    const d = diaconate(s);
    const called = d.men.filter((x) => x.year >= DEACON_YEARS && x.hold !== year && oldEnough(x, year));
    for (const m of called) s = ordain(s, m);
    if (called.length) {
      s = { ...s, diaconate: { ...diaconate(s), men: diaconate(s).men.filter((x) => !called.includes(x)), ordained: (d.ordained ?? 0) + called.length }, resources: { ...s.resources, faith: clamp(s.resources.faith + called.length * 0.5, 0, 100), engagement: clamp(s.resources.engagement + called.length * 0.6, 0, 100) } };
      s = addLog(s, `At the cathedral you ordain ${called.map((m) => m.name).join(', ')} to the permanent diaconate${called.some((m) => m.wife && !m.widowed) ? ', their wives and children in the front pews' : ''}. They will serve their parishes.`, 'good');
    }
  }
  if (within(dn(year, 8, 1))) {
    const d = diaconate(s);
    const men = d.men.map((m) => {
      if (m.hold === year) return m;
      const next = Math.min(DEACON_YEARS, m.year + 1);
      if (m.year === 1 && next === 2) s = addLog(s, `${m.name} is admitted to candidacy for the diaconate.`);
      if (next === 3 && m.year === 2) s = addLog(s, `${m.name} is instituted lector and acolyte (c. 1035).`);
      return { ...m, year: next };
    });
    s = { ...s, diaconate: { ...diaconate(s), men } };
  }
  if (d2.wives && d2.men.length) s = { ...s, resources: { ...s.resources, engagement: clamp(s.resources.engagement + 0.002 * d2.men.length, 0, 100) } };
  return s;
}

/** Each week, with its own randomness. */
export function advanceDiaconateWeek(state: GameState): GameState {
  let seed = state.rngSeed;
  const rnd = () => {
    const [v, n] = randomRange(seed, 0, 1);
    seed = n;
    return v;
  };
  return { ...advanceDiaconate(state, rnd), rngSeed: seed };
}
