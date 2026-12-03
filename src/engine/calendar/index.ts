import type {
  CalendarSettings,
  CelebrationDef,
  LiturgicalDay,
  OptionalCelebration,
  PenanceDay,
} from '../../types';
import { GENERAL_ROMAN_CALENDAR } from '../../data/calendar/generalRoman';
import { UNITED_STATES_CALENDAR, US_REMOVED_IDS } from '../../data/calendar/unitedStates';
import { ARCHDIOCESE_CALENDAR, ARCHDIOCESE_REPLACED_IDS, properVersion } from '../../data/calendar/archdiocese';
import { type Candidate, fromDef } from './candidate';
import { dn, formatDate, toYMD, weekday } from './dates';
import { movableCelebrations } from './movable';
import { seasonOf, temporalDay } from './temporal';
import { type YearContext, yearContext } from './yearContext';

export const US_SETTINGS: CalendarSettings = {
  epiphanyOnSunday: true,
  ascensionOnSunday: true,
  corpusChristiOnSunday: true,
};

/** General Roman Calendar + US proper calendar + archdiocesan proper calendar. */
function fixedCalendar(): CelebrationDef[] {
  const removed = new Set([...US_REMOVED_IDS, ...ARCHDIOCESE_REPLACED_IDS]);
  return [
    ...GENERAL_ROMAN_CALENDAR.filter((d) => !removed.has(d.id)),
    ...UNITED_STATES_CALENDAR.filter((d) => !ARCHDIOCESE_REPLACED_IDS.includes(d.id)),
    ...ARCHDIOCESE_CALENDAR,
  ];
}

const isSolemnity = (c: Candidate) => c.level === 3 || c.level === 4;
const isObligatoryMemorial = (c: Candidate) => c.level === 10 || c.level === 11;
const isOptionalMemorial = (c: Candidate) => c.level === 12;

/** Order of precedence: level, then celebrations of the Lord, then non-seasonal over seasonal. */
function outranks(a: Candidate, b: Candidate): number {
  if (a.level !== b.level) return a.level - b.level;
  if (a.isLord !== b.isLord) return a.isLord ? -1 : 1;
  if (a.temporal !== b.temporal) return a.temporal ? 1 : -1;
  return 0;
}

interface DraftDay {
  n: number;
  winner: Candidate;
  options: OptionalCelebration[];
  notes: string[];
}

function asOption(c: Candidate, kind: OptionalCelebration['kind']): OptionalCelebration {
  return { id: c.id, title: c.title, kind, color: c.color };
}

/** Candidates for each day of the year, before precedence. */
function candidatesForYear(ctx: YearContext): Map<number, Candidate[]> {
  const map = new Map<number, Candidate[]>();
  const add = (n: number, c: Candidate) => map.set(n, [...(map.get(n) ?? []), c]);
  for (const def of fixedCalendar()) {
    let n = dn(ctx.year, def.month, def.day);
    // US: the Day of Prayer moves to January 23 when January 22 is a Sunday.
    if (def.id === 'day-of-prayer-unborn' && weekday(n) === 0) n += 1;
    add(n, fromDef(def));
  }
  for (const [n, list] of movableCelebrations(ctx)) list.forEach((c) => add(n, c));
  return map;
}

function resolveDay(n: number, candidates: Candidate[], ctx: YearContext): {
  draft: DraftDay;
  impededSolemnities: Candidate[];
} {
  const all = [temporalDay(n, ctx), ...candidates].sort(outranks);
  // Optional memorials never displace the day; they are only offered as options.
  let winner = all.find((c) => !isOptionalMemorial(c))!;
  const rest = all.filter((c) => c !== winner);
  const options: OptionalCelebration[] = [];
  const notes: string[] = [];
  const impededSolemnities = rest.filter(isSolemnity);

  const memorials = all.filter(isObligatoryMemorial);
  if (winner === memorials[0] && memorials.length > 1) {
    // Mary, Mother of the Church prevails over another memorial, which is not celebrated that year
    // (CDW Notification of March 24, 2018). Otherwise, two coinciding obligatory memorials both
    // become optional (CDW Notification of December 8, 1998, Prot. n. 2671/98/L).
    const motherOfChurch = memorials.find((m) => m.id === 'mary-mother-church');
    if (motherOfChurch) {
      winner = motherOfChurch;
      notes.push('The memorial of Mary, Mother of the Church prevails over the memorial of ' +
        memorials.filter((m) => m !== motherOfChurch).map((m) => m.title).join(' and ') + ', which is omitted this year.');
    } else {
      winner = all.find((c) => c.temporal)!;
      memorials.forEach((m) => options.push(asOption(m, 'OPTIONAL_MEMORIAL')));
      notes.push('Two obligatory memorials coincide, so both are optional this year.');
    }
  }

  for (const c of rest) {
    if (c === winner || isSolemnity(c) || c.temporal || options.some((o) => o.id === c.id)) continue;
    if (winner.id === 'mary-mother-church') continue;
    const memorial = isObligatoryMemorial(c) || isOptionalMemorial(c);
    if (!memorial) continue; // impeded feasts are omitted that year (UNLYC 60)
    if (winner.temporal && winner.level === 9) {
      // Lent, December 17-24, Octave of Christmas: memorials become commemorations (GIRM 355a-b).
      options.push(asOption(c, 'COMMEMORATION'));
    } else if (winner.temporal && winner.level === 13 && isOptionalMemorial(c)) {
      options.push(asOption(c, 'OPTIONAL_MEMORIAL'));
    }
  }

  // Saturday memorial of the Blessed Virgin Mary on Ordinary Time Saturdays without an obligatory memorial.
  if (weekday(n) === 6 && winner.temporal && winner.level === 13 && seasonOf(n, ctx) === 'Ordinary Time') {
    options.push({
      id: 'saturday-mary', title: 'Saturday Memorial of the Blessed Virgin Mary', kind: 'OPTIONAL_MEMORIAL', color: 'white',
    });
  }

  return { draft: { n, winner, options, notes }, impededSolemnities };
}

/** A day can receive a transferred solemnity if its celebration is not in nos. 1-8 of the Table. */
function isFree(d: DraftDay | undefined): boolean {
  return d !== undefined && d.winner.level >= 9;
}

/** Where an impeded solemnity goes (UNLYC 5, 60; CDW notification of 2008 on St. Joseph and the Annunciation). */
function transferTarget(sol: Candidate, from: number, days: Map<number, DraftDay>, ctx: YearContext): number {
  const blockedBy = days.get(from)!.winner;
  if (sol.id === 'annunciation' && from >= ctx.palmSunday && from <= ctx.easter + 7) {
    return ctx.easter + 8; // Monday after the Second Sunday of Easter
  }
  const privilegedSunday = blockedBy.kind === 'SUNDAY' && blockedBy.level === 2;
  if (privilegedSunday && blockedBy.id !== 'palm-sunday') {
    for (let n = from + 1; ; n++) if (isFree(days.get(n))) return n; // the following Monday
  }
  for (let d = 1; d < 30; d++) {
    if (isFree(days.get(from - d))) return from - d;
    if (isFree(days.get(from + d))) return from + d;
  }
  throw new Error(`No day found to transfer ${sol.id}`);
}

const cache = new Map<string, LiturgicalDay[]>();

export function liturgicalYear(year: number, settings: CalendarSettings = US_SETTINGS): LiturgicalDay[] {
  const key = `${year}:${JSON.stringify(settings)}:${properVersion}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const ctx = yearContext(year, settings);
  const candidates = candidatesForYear(ctx);
  const days = new Map<number, DraftDay>();
  const impeded: [number, Candidate][] = [];
  const start = dn(year, 0, 1);
  const end = dn(year, 11, 31);

  for (let n = start; n <= end; n++) {
    const { draft, impededSolemnities } = resolveDay(n, candidates.get(n) ?? [], ctx);
    days.set(n, draft);
    impededSolemnities.forEach((s) => impeded.push([n, s]));
  }

  for (const [from, sol] of impeded) {
    const to = transferTarget(sol, from, days, ctx);
    const note = `Transferred from ${formatDate(from)}, when it was impeded by ${days.get(from)!.winner.title}.`;
    days.set(to, { n: to, winner: { ...sol, notes: [...sol.notes, note] }, options: [], notes: [] });
  }

  const result: LiturgicalDay[] = [];
  for (let n = start; n <= end; n++) result.push(finalize(days.get(n)!, ctx));
  cache.set(key, result);
  return result;
}

function holyDayOfObligation(d: DraftDay, ctx: YearContext): boolean {
  const w = weekday(d.n);
  if (w === 0) return true;
  const id = d.winner.id;
  switch (id) {
    case 'nativity':
      return true;
    case 'mary-mother-of-god':
    case 'assumption':
    case 'all-saints':
      // US: abrogated when the solemnity falls on a Saturday or a Monday (USCCB, 1991).
      return w !== 1 && w !== 6;
    case 'immaculate-conception':
      // Patronal feast of the US: always obliges, even on a Saturday or Monday. When transferred
      // off a Sunday of Advent, the obligation transfers with it (Dicastery for Legislative Texts,
      // 2024, communicated to the US bishops; first applied December 9, 2024).
      return true;
    case 'ascension':
      return !ctx.settings.ascensionOnSunday;
    default:
      return false;
  }
}

function penanceFor(d: DraftDay, ctx: YearContext): PenanceDay | null {
  if (d.winner.id === 'ash-wednesday' || d.winner.id === 'good-friday') return 'FAST_AND_ABSTINENCE';
  if (weekday(d.n) !== 5) return null;
  if (isSolemnity(d.winner) || d.winner.level <= 2) return null; // no abstinence on solemnities (c. 1251)
  return seasonOf(d.n, ctx) === 'Lent' ? 'ABSTINENCE' : 'FRIDAY_PENANCE';
}

function finalize(d: DraftDay, ctx: YearContext): LiturgicalDay {
  const { year, month, day } = toYMD(d.n);
  const endYear = d.n >= ctx.advent1 ? year + 1 : year;
  const notes = [...d.winner.notes, ...d.notes];
  const options = [...d.options];
  // US Proper Calendar: Masses for Independence Day and Thanksgiving Day, on days that are not
  // Sundays, solemnities, or feasts.
  const civic =
    month === 6 && day === 4 ? 'Independence Day'
    : month === 10 && weekday(d.n) === 4 && day >= 22 && day <= 28 ? 'Thanksgiving Day'
    : null;
  if (civic && d.winner.level >= 9) {
    options.push({ id: civic.toLowerCase().replace(' ', '-'), title: civic, kind: 'PROPER_MASS', color: 'white' });
  }
  return {
    year, month, day,
    weekday: weekday(d.n),
    season: seasonOf(d.n, ctx),
    id: d.winner.id,
    title: d.winner.title,
    kind: d.winner.kind,
    level: d.winner.level,
    color: d.winner.color,
    altColors: d.winner.altColors,
    options,
    holyDayOfObligation: holyDayOfObligation(d, ctx),
    penance: penanceFor(d, ctx),
    sundayCycle: (['C', 'A', 'B'] as const)[endYear % 3],
    weekdayCycle: endYear % 2 === 1 ? 'I' : 'II',
    notes,
    source: d.winner.source,
  };
}

export function liturgicalDay(year: number, month: number, day: number, settings?: CalendarSettings): LiturgicalDay {
  const days = liturgicalYear(year, settings);
  return days[dn(year, month, day) - dn(year, 0, 1)];
}

export function liturgicalMonth(year: number, month: number, settings?: CalendarSettings): LiturgicalDay[] {
  return liturgicalYear(year, settings).filter((d) => d.month === month);
}
