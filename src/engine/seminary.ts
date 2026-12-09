import type { Applicant, Cleric, GameState, Seminarian } from '../types';
import { CLASS_MOTTOS, DIACONATE_AFTER, GIVEN_NAMES, SEMINARIES, STARTING_SEMINARIANS, SURNAMES } from '../data/clergy/seminary';
import { TRAITS } from '../data/clergy/traits';
import { APPEARANCE } from '../data/vestments/options';
import { dn, toYMD } from './calendar/dates';
import { addLog, clamp, formatMoney } from './log';
import { randomRange } from './rng';
import { isPriest, parishRef } from './clergy';
import { VOCATION_PROGRAMS, NAMES_BY_LANGUAGE } from '../data/clergy/vocations';
import { advanceVocations } from './vocations';
import { advanceFormation, skillsAtOrdination } from './formation';
import { seminaryName, studiesAtHome } from './ownSeminary';

// The road to ordination, until the archdiocese has its own seminary (Stage 7): applicants, seminarians studying
// elsewhere, and the June ordinations at the cathedral. Ages and intervals follow c. 1031; candidacy and the
// ministries of lector and acolyte come first (c. 1034-1035).

export function startingSeminary(): NonNullable<GameState['seminary']> {
  return { seminarians: STARTING_SEMINARIANS.map((s) => ({ ...s, skills: { ...s.skills }, appearance: { ...s.appearance } })), applicants: [] as Applicant[] };
}

const seminaryOf = (id: string) => SEMINARIES.find((s) => s.id === id) ?? SEMINARIES[0];
const yearOf = (state: GameState) => toYMD(state.weekStart).year;
/** The year of the next June ordinations: this year until June is over, then next year. */
export function ordinationYear(state: GameState): number {
  const d = toYMD(state.weekStart);
  return d.month > 5 ? d.year + 1 : d.year;
}

/** The archdiocese's weekly bill for its seminarians. */
export function seminaryCosts(state: GameState): number {
  const programs = (state.seminary?.programs ?? []).reduce((sum, id) => sum + (VOCATION_PROGRAMS.find((p) => p.id === id)?.cost ?? 0), 0);
  return (state.seminary?.seminarians ?? []).filter((s) => !s.awayUntil && s.seminary !== 'home').reduce((sum, s) => sum + seminaryOf(s.seminary).cost, 0) + programs;
}

/** The Saturdays of June in a year (day numbers), for the ordinations. */
export function juneSaturdays(year: number): number[] {
  const out: number[] = [];
  for (let d = 1; d <= 30; d++) {
    const n = dn(year, 5, d);
    if (new Date(Date.UTC(year, 5, d)).getUTCDay() === 6) out.push(n);
  }
  return out;
}

/** A young man asks to begin formation. */
export function addApplicant(state: GameState, from: string, rnd: () => number, man?: { name: string; language: string; older?: boolean }): GameState {
  const pick = <T,>(list: T[]) => list[Math.floor(rnd() * list.length)];
  const year = yearOf(state);
  // Most men who apply today are in their mid-twenties to mid-thirties, some later in life.
  const age = man?.older ? 27 + Math.floor(rnd() * 14) : rnd() < 0.15 ? 36 + Math.floor(rnd() * 10) : 23 + Math.floor(rnd() * 13);
  const spanish = !man && (state.parishes.find((p) => p.name === from)?.language === 'Spanish' || from.includes('Guadalupe') || rnd() < 0.2);
  const names = man ? NAMES_BY_LANGUAGE[man.language] ?? NAMES_BY_LANGUAGE.English : undefined;
  const opt = (k: keyof typeof APPEARANCE) => pick(APPEARANCE[k].options).id;
  const a: Applicant = {
    id: `app-${state.weekStart}-${Math.floor(rnd() * 1e6)}`,
    name: man?.name ?? `${pick(GIVEN_NAMES)} ${pick(SURNAMES)}`,
    born: year - age,
    from,
    skills: { preaching: 3 + Math.floor(rnd() * 5), administration: 3 + Math.floor(rnd() * 5), pastoral: 3 + Math.floor(rnd() * 5), liturgy: 3 + Math.floor(rnd() * 5) },
    languages: man && man.language !== 'English' ? ['English', man.language] : spanish ? ['English', 'Spanish'] : ['English'],
    traits: [pick(TRAITS).id],
    appearance: { skin: names ? pick(names.skin) : opt('skin'), hair: age > 30 && rnd() < 0.3 ? 'brown' : pick(['black', 'brown', 'auburn', 'blond']), hairStyle: pick(['short', 'parted']), beard: rnd() < 0.2 ? 'short' : 'none', glasses: rnd() < 0.3 ? 'rect' : 'none' },
  };
  const sem = state.seminary ?? startingSeminary();
  const s = { ...state, seminary: { ...sem, applicants: [...sem.applicants, a] } };
  return addLog(s, `${a.name}, ${age}, of ${parishRef(from)}, asks to begin formation for the priesthood. Review his application in the Seminary tab, under Seminarians.`, 'good');
}

export function acceptApplicant(state: GameState, id: string, seminaryId: string): GameState {
  const sem = state.seminary;
  const a = sem?.applicants.find((x) => x.id === id);
  if (!sem || !a || !SEMINARIES.some((x) => x.id === seminaryId)) return state;
  // With a propaedeutic house of your own, open and staffed, he begins at home.
  if (studiesAtHome(state, 1)) {
    const home: Seminarian = { ...a, year: 1, seminary: 'home' };
    const next = { ...state, seminary: { ...sem, applicants: sem.applicants.filter((x) => x.id !== id), seminarians: [...sem.seminarians, home] } };
    return addLog(next, `You accept ${a.name} as a seminarian for the archdiocese. He begins the propaedeutic year at ${seminaryName(state, 'home')}.`, 'good');
  }
  const s: Seminarian = { ...a, year: 1, seminary: seminaryId };
  const next = { ...state, seminary: { ...sem, applicants: sem.applicants.filter((x) => x.id !== id), seminarians: [...sem.seminarians, s] } };
  return addLog(next, `You accept ${a.name} as a seminarian for the archdiocese. He begins the propaedeutic year at ${seminaryOf(seminaryId).name} (${formatMoney(seminaryOf(seminaryId).cost)} a week).`, 'good');
}

/** Ask him to wait a year (he may come back), or decline. */
export function refuseApplicant(state: GameState, id: string, wait: boolean): GameState {
  const sem = state.seminary;
  const a = sem?.applicants.find((x) => x.id === id);
  if (!sem || !a) return state;
  const next = { ...state, seminary: { ...sem, applicants: sem.applicants.filter((x) => x.id !== id), waiting: wait ? [...(sem.waiting ?? []), { ...a, waitUntil: yearOf(state) + 1 }] : sem.waiting } };
  return addLog(next, wait ? `You ask ${a.name} to wait a year and keep discerning.` : `You decline ${a.name}’s application.`);
}

export function setOrdination(state: GameState, date?: number, motto?: string): GameState {
  const sem = state.seminary;
  if (!sem) return state;
  const year = yearOf(state);
  const ord = sem.ordination ?? { year, date: juneSaturdays(year)[0], motto: CLASS_MOTTOS[0].id };
  const d = date !== undefined && juneSaturdays(ord.year).includes(date) ? date : ord.date;
  const m = motto && CLASS_MOTTOS.some((x) => x.id === motto) ? motto : ord.motto;
  return { ...state, seminary: { ...sem, ordination: { ...ord, date: d, motto: m } } };
}

/** Who will be ordained this June: deacons to the priesthood, sixth-year seminarians to the diaconate. */
export function ordinands(state: GameState, year = yearOf(state)) {
  const priests = state.clergy.filter((c) => c.status === 'active' && c.kind === 'transitional-deacon' && year - c.born >= 25 && c.ordained < year);
  const deacons = (state.seminary?.seminarians ?? []).filter((s) => s.year >= DIACONATE_AFTER && year - s.born >= 23 && s.hold !== year && !s.awayUntil);
  return { priests, deacons };
}

/** The parish that most needs another priest: the most families for each priest serving there. */
function neediest(state: GameState, priestly: boolean): string {
  const perPriest = state.parishes.map((p) => {
    const n = state.clergy.filter((c) => c.status === 'active' && c.assignment.parishId === p.id && (priestly ? isPriest(c) : !isPriest(c))).length;
    return { id: p.id, load: p.families / (n + 1) };
  });
  return perPriest.sort((a, b) => b.load - a.load)[0]?.id ?? 'cathedral';
}

function ordain(state: GameState, year = yearOf(state)): GameState {
  const sem = state.seminary;
  if (!sem) return state;
  const { priests, deacons } = ordinands(state, year);
  const motto = CLASS_MOTTOS.find((m) => m.id === sem.ordination?.motto) ?? CLASS_MOTTOS[0];
  let s = state;
  const newPriests: string[] = [];
  for (const d of priests) {
    const parishId = neediest(s, true);
    s = {
      ...s,
      clergy: s.clergy.map((c) => (c.id === d.id
        ? { ...c, kind: 'diocesan', ordained: year, morale: clamp(c.morale + 10, 0, 100), assignment: { parishId, role: 'vicar', since: year }, history: [...c.history, { year, text: `Ordained a priest at the cathedral; parochial vicar of ${s.parishes.find((p) => p.id === parishId)?.name}` }] }
        : c)),
    };
    newPriests.push(`Fr. ${d.name}`);
  }
  const newDeacons: string[] = [];
  for (const m of deacons) {
    const info = seminaryOf(m.seminary);
    const rome = m.seminary === 'nac';
    const parishId = neediest(s, false);
    const cleric: Cleric = {
      id: m.id, name: m.name, kind: 'transitional-deacon', status: 'active', born: m.born, ordained: year,
      // His gifts as shaped by formation (7b); Rome adds to preaching and liturgy.
      skills: (() => { const k = skillsAtOrdination(m); return { ...k, preaching: Math.min(10, k.preaching + (rome ? 1 : 0)), liturgy: Math.min(10, k.liturgy + (rome ? 1 : 0)) }; })(),
      languages: [...new Set([...m.languages, ...(info.languages ?? [])])],
      degrees: [rome ? 'STB' : 'MDiv'], health: 95, morale: 85, traits: m.traits, known: [], appearance: m.appearance,
      assignment: { parishId, role: 'deacon', since: year },
      history: [{ year: year - m.year, text: `Entered formation at ${m.seminary === 'home' ? seminaryName(state, 'home') : info.name}` }, { year, text: 'Ordained a transitional deacon at the cathedral' }],
    };
    s = { ...s, clergy: [...s.clergy, cleric] };
    newDeacons.push(`Deacon ${m.name}`);
  }
  const remaining = (s.seminary?.seminarians ?? []).filter((x) => !deacons.some((d) => d.id === x.id));
  s = { ...s, seminary: { ...s.seminary!, seminarians: remaining, ordination: { ...(s.seminary!.ordination ?? { year, date: state.weekStart, motto: motto.id }), done: true } } };
  if (!newPriests.length && !newDeacons.length) return s;
  // The rite itself awaits you (12d).
  if (newPriests.length) s = { ...s, duties: { ...s.duties, pendingRite: { kind: 'ordination', week: s.weekStart, names: newPriests.join(', ') } } };
  s = { ...s, resources: { ...s.resources, faith: clamp(s.resources.faith + newPriests.length * 1.5 + newDeacons.length * 0.5, 0, 100), engagement: clamp(s.resources.engagement + 1, 0, 100) } };
  return addLog(
    s,
    `At the cathedral you lay hands on the ordination class of ${year}, under the motto “${motto.text}” (${motto.source}).` +
      (newPriests.length ? ` Ordained priests: ${newPriests.join(', ')}.` : '') +
      (newDeacons.length ? ` Ordained deacons, on the way to the priesthood: ${newDeacons.join(', ')}.` : '') +
      ' Their first assignments are in the Clergy tab.',
    'good',
  );
}

/** Each week: inquiries from the parishes; in May the ordinations are announced; in June they take place; in August the year turns. */
export function advanceSeminary(state: GameState): GameState {
  let seed = state.rngSeed;
  const rnd = () => {
    const [v, n] = randomRange(seed, 0, 1);
    seed = n;
    return v;
  };
  let s = state.seminary ? state : { ...state, seminary: startingSeminary() };
  const year = yearOf(s);
  const end = s.weekStart + 6;
  const within = (n: number) => n >= s.weekStart && n <= end;

  // Men begin to ask about the priesthood, discern for some months, and some apply (7a).
  s = advanceVocations(s, rnd);
  // Men asked to wait may come back a year later.
  const waiting = s.seminary!.waiting ?? [];
  const back = waiting.filter((w) => year >= (w.waitUntil ?? 0) && within(dn(year, 0, 15)));
  if (back.length) {
    s = { ...s, seminary: { ...s.seminary!, waiting: waiting.filter((w) => !back.includes(w)), applicants: [...s.seminary!.applicants, ...back.filter(() => rnd() < 0.7)] } };
  }

  // May: the ordinations are announced.
  if (within(dn(year, 4, 1)) && (!s.seminary!.ordination || s.seminary!.ordination.year < year)) {
    s = { ...s, seminary: { ...s.seminary!, ordination: { year, date: juneSaturdays(year)[0], motto: CLASS_MOTTOS[Math.floor(rnd() * CLASS_MOTTOS.length)].id } } };
    const { priests, deacons } = ordinands(s, year);
    if (priests.length || deacons.length) {
      s = addLog(s, `This June you will ordain ${[priests.length && `${priests.length} to the priesthood`, deacons.length && `${deacons.length} to the diaconate`].filter(Boolean).join(' and ')}. Choose the day and the class motto in the Seminary tab, under Seminarians.`);
    }
  }
  // June: the ordinations.
  const ord = s.seminary!.ordination;
  if (ord && ord.year === year && !ord.done && within(ord.date)) s = ordain(s);

  // Formation, man by man (7b): April evaluations and scrutinies, troubles along the way, and in August the year
  // turns, with candidacy and the ministries (c. 1034-1035).
  s = advanceFormation(s, rnd);
  return { ...s, rngSeed: seed };
}

/** Changes how a seminarian or applicant looks. */
export function setSeminarianAppearance(state: GameState, id: string, key: keyof Applicant['appearance'], value: string): GameState {
  const sem = state.seminary;
  if (!sem || !APPEARANCE[key]?.options.some((o) => o.id === value)) return state;
  const fix = <T extends Applicant>(list: T[]) => list.map((x) => (x.id === id ? { ...x, appearance: { ...x.appearance, [key]: value } } : x));
  return { ...state, seminary: { ...sem, seminarians: fix(sem.seminarians), applicants: fix(sem.applicants) } };
}

/** Test mode: hold this year's ordinations at once. */
export function ordainNow(state: GameState): GameState {
  // The next June's class, held at once.
  const year = ordinationYear(state);
  return ordain(addLog(state, `Test mode: the ordinations of June ${year} are held this week.`), year);
}
