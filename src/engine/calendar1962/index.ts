import { ROMAN_1960, type Class1962, type Color1962, type Feast1962 } from '../../data/calendar/roman1960';
import type { CelebrationKind, LiturgicalDay, Season } from '../../types';
import { dn, easter, firstSundayOfAdvent, sundayAfter, toYMD, weekday } from '../calendar/dates';

// The calendar of the Missal of 1962: the General Roman Calendar of 1960 and the Code of Rubrics (1960),
// with the options of Cum Sanctissima (2020) and the US proper Masses. Checked day by day against a
// Traditional Latin Mass Ordo (see scripts/ordo-check).

export type Season1962 =
  | 'Advent'
  | 'Christmastide'
  | 'Time after Epiphany'
  | 'Septuagesima'
  | 'Lent'
  | 'Passiontide'
  | 'Paschaltide'
  | 'Time after Pentecost';

export interface Commemoration1962 {
  title: string;
  /** Privileged: made at every Mass, sung or said. Others only at Low Mass. */
  privileged: boolean;
}

export interface Option1962 {
  title: string;
  cls: Class1962;
  color: Color1962;
  note?: string;
}

export interface Day1962 {
  year: number;
  /** 0 = January */
  month: number;
  day: number;
  weekday: number;
  season: Season1962;
  id: string;
  title: string;
  cls: Class1962;
  color: Color1962;
  kind: 'sunday' | 'feast' | 'feria' | 'vigil' | 'octave' | 'commemoration';
  /** A feast of the Lord (or Sunday): for the vestments, celebrated solemnly. */
  lord: boolean;
  commemorations: Commemoration1962[];
  /** Other Masses that may be said instead. */
  options: Option1962[];
  notes: string[];
}

export const CLASS_NAMES: Record<Class1962, string> = { 1: 'I class', 2: 'II class', 3: 'III class', 4: 'IV class' };

const ORD = ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth', 'Eleventh', 'Twelfth',
  'Thirteenth', 'Fourteenth', 'Fifteenth', 'Sixteenth', 'Seventeenth', 'Eighteenth', 'Nineteenth', 'Twentieth', 'Twenty-first',
  'Twenty-second', 'Twenty-third', 'Twenty-fourth'];
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

/** A candidate for the day, before precedence. `rank` orders them: lower outranks higher (Code of Rubrics 91). */
interface Cand {
  id: string;
  title: string;
  cls: Class1962;
  color: Color1962;
  kind: Day1962['kind'];
  rank: number;
  lord?: boolean;
  temporal?: boolean;
  /** Commemorated at every Mass when impeded (Sundays, ferias of Advent and Lent, Ember days...). */
  privileged?: boolean;
  /** A feria of the fourth class: never commemorated. */
  plainFeria?: boolean;
  vigil?: boolean;
  cs?: boolean;
}

interface Anchors {
  year: number;
  easter: number;
  advent: number;
  septuagesima: number;
  ash: number;
  passion: number;
  pentecost: number;
  /** Advent of the previous year, for January. */
  prevAdvent: number;
}

const anchorsCache = new Map<number, Anchors>();
function anchors(year: number): Anchors {
  let a = anchorsCache.get(year);
  if (!a) {
    const e = easter(year);
    a = { year, easter: e, advent: firstSundayOfAdvent(year), septuagesima: e - 63, ash: e - 46, passion: e - 14, pentecost: e + 49, prevAdvent: firstSundayOfAdvent(year - 1) };
    anchorsCache.set(year, a);
  }
  return a;
}

export function season1962(n: number): Season1962 {
  const { year } = toYMD(n);
  const a = anchors(year);
  if (n >= a.advent && n < dn(year, 11, 25)) return 'Advent';
  if (n >= dn(year, 11, 25) || n < dn(year, 0, 14)) return 'Christmastide';
  if (n < a.septuagesima) return 'Time after Epiphany';
  if (n < a.ash) return 'Septuagesima';
  if (n < a.passion) return 'Lent';
  if (n < a.easter) return 'Passiontide';
  if (n < a.pentecost + 7) return 'Paschaltide';
  return 'Time after Pentecost';
}

const T = (id: string, title: string, cls: Class1962, color: Color1962, kind: Day1962['kind'], rank: number, extra: Partial<Cand> = {}): Cand =>
  ({ id, title, cls, color, kind, rank, temporal: true, ...extra });

// Ranks, by the table of precedence (Code of Rubrics 91), simplified to what the calendar needs:
// 10 privileged days of I class (I class Sundays, Ash Wednesday, Holy Week, the octaves of Easter and Pentecost,
//    Christmas and its vigil, the vigil of Pentecost, the Epiphany);
// 11 other I class feasts of the seasons; 12 I class feasts of saints;
// 20 II class feasts of the Lord; 21 II class Sundays; 22 II class feasts; 23 days in the Christmas octave;
// 24 II class ferias and vigils of the season; 25 II class vigils of saints;
// 30 III class ferias of Lent and Passiontide; 31 III class feasts; 32 III class ferias of Advent; 33 III class vigils;
// 40 commemorations (IV class); 42 IV class ferias.

/** The day of the season: Sunday, feria, or feast of the temporal cycle. */
function temporal(n: number): Cand {
  const { year, month, day } = toYMD(n);
  const a = anchors(year);
  const wd = weekday(n);
  const season = season1962(n);
  const feria = (title: string, cls: Class1962, color: Color1962, rank: number, privileged = cls < 4) =>
    T(`feria-${n}`, title, cls, color, 'feria', rank, { privileged, plainFeria: cls === 4 });

  if (season === 'Advent') {
    const week = Math.floor((n - a.advent) / 7) + 1;
    if (wd === 0) return T(`advent-${week}`, `${ORD[week]} Sunday of Advent${week === 3 ? ' (Gaudete)' : ''}`, 1, week === 3 ? 'rose' : 'violet', 'sunday', 10, { privileged: true });
    const ember = n - (a.advent + 14);
    if (ember === 3 || ember === 5 || ember === 6) return T(`ember-advent-${ember}`, `Ember ${DAY_NAMES[wd]} of Advent`, 2, 'violet', 'feria', 24, { privileged: true });
    if (month === 11 && day === 24) return T('christmas-vigil', 'Vigil of the Nativity of Our Lord', 1, 'violet', 'vigil', 10);
    const late = month === 11 && day >= 17;
    return feria(`${DAY_NAMES[wd]} of the ${ORD[week]} Week of Advent`, late ? 2 : 3, 'violet', late ? 24 : 32);
  }
  if (season === 'Christmastide') {
    if (month === 11 && day === 25) return T('christmas', 'Nativity of Our Lord', 1, 'white', 'feast', 10, { lord: true });
    if (month === 11) {
      if (wd === 0) return T('christmas-sunday', 'Sunday within the Octave of the Nativity', 2, 'white', 'sunday', 21, { privileged: true });
      return T(`christmas-octave-${day}`, `Day ${ROMAN[day - 24]} within the Octave of the Nativity`, 2, 'white', 'octave', 23, { privileged: true });
    }
    if (day === 1) return T('octave-christmas', 'Octave Day of the Nativity (Circumcision of Our Lord)', 1, 'white', 'feast', 11, { lord: true });
    // The Holy Name: the Sunday between January 2 and 5, otherwise January 2.
    const jan2 = dn(year, 0, 2);
    const holyNameSunday = [0, 1, 2, 3].map((i) => jan2 + i).find((x) => weekday(x) === 0);
    if (n === (holyNameSunday ?? jan2)) return T('holy-name', 'Most Holy Name of Jesus', 2, 'white', 'feast', 20, { lord: true });
    if (day <= 5) return feria('Feria of Christmastide', 4, 'white', 42);
    if (day === 6) return T('epiphany', 'Epiphany of Our Lord', 1, 'white', 'feast', 10, { lord: true });
    // The Holy Family: the Sunday after the Epiphany; when that is January 13, on January 12.
    const holyFamily = sundayAfter(dn(year, 0, 6)) === dn(year, 0, 13) ? dn(year, 0, 12) : sundayAfter(dn(year, 0, 6));
    if (n === holyFamily) return T('holy-family', 'Holy Family of Jesus, Mary & Joseph', 2, 'white', 'feast', 20, { lord: true });
    if (day === 13) return T('baptism', 'Commemoration of the Baptism of Our Lord', 2, 'white', 'feast', 20, { lord: true });
    if (wd === 0) return T('epiphany-sunday-1', 'First Sunday after Epiphany', 2, 'white', 'sunday', 21, { privileged: true });
    return feria(day === 12 ? 'Feria after the Epiphany' : 'Feria of the Epiphany', 4, 'white', 42);
  }
  if (season === 'Time after Epiphany') {
    const first = sundayAfter(dn(year, 0, 6));
    const week = Math.floor((n - first) / 7) + 1;
    if (wd === 0) return T(`epiphany-sunday-${week}`, `${ORD[week]} Sunday after Epiphany`, 2, 'green', 'sunday', 21, { privileged: true });
    return feria(`Feria of the ${ORD[week]} Week after Epiphany`, 4, 'green', 42);
  }
  if (season === 'Septuagesima') {
    const week = Math.floor((n - a.septuagesima) / 7);
    const name = ['Septuagesima', 'Sexagesima', 'Quinquagesima'][week];
    if (wd === 0) return T(name.toLowerCase(), `${name} Sunday`, 2, 'violet', 'sunday', 21, { privileged: true });
    return feria(`Feria after ${name} Sunday`, 4, 'violet', 42);
  }
  if (season === 'Lent') {
    if (n === a.ash) return T('ash-wednesday', 'Ash Wednesday', 1, 'violet', 'feria', 10, { privileged: true });
    if (n < a.ash + 4) return feria(`${DAY_NAMES[wd]} after Ash Wednesday`, 3, 'violet', 30);
    const week = Math.floor((n - (a.ash + 4)) / 7) + 1;
    if (wd === 0) return T(`lent-${week}`, `${ORD[week]} Sunday of Lent${week === 4 ? ' (Laetare)' : ''}`, 1, week === 4 ? 'rose' : 'violet', 'sunday', 10, { privileged: true });
    if (week === 1 && (wd === 3 || wd === 5 || wd === 6)) return T(`ember-lent-${wd}`, `Ember ${DAY_NAMES[wd]} of Lent`, 2, 'violet', 'feria', 24, { privileged: true });
    return feria(`${DAY_NAMES[wd]} of the ${ORD[week]} Week of Lent`, 3, 'violet', 30);
  }
  if (season === 'Passiontide') {
    const e = a.easter;
    if (n === a.passion) return T('passion-sunday', 'First Sunday of the Passion (Passion Sunday)', 1, 'violet', 'sunday', 10, { privileged: true });
    if (n === e - 7) return T('palm-sunday', 'Second Sunday of the Passion (Palm Sunday)', 1, 'violet', 'sunday', 10, { privileged: true });
    if (n > e - 7) {
      if (n === e - 3) return T('holy-thursday', 'Thursday of the Lord’s Supper (Holy Thursday)', 1, 'white', 'feria', 10);
      if (n === e - 2) return T('good-friday', 'Good Friday of the Passion and Death of the Lord', 1, 'black', 'feria', 10);
      if (n === e - 1) return T('holy-saturday', 'Holy Saturday', 1, 'violet', 'feria', 10);
      return T(`holy-week-${wd}`, `${DAY_NAMES[wd]} of Holy Week`, 1, 'violet', 'feria', 10, { privileged: true });
    }
    return feria(`${DAY_NAMES[wd]} of Passion Week`, 3, 'violet', 30);
  }
  if (season === 'Paschaltide') {
    const e = a.easter;
    if (n === e) return T('easter', 'Easter Sunday of the Resurrection of Our Lord', 1, 'white', 'sunday', 10, { lord: true, privileged: true });
    if (n < e + 7) return T(`easter-octave-${wd}`, `Easter ${DAY_NAMES[wd]}`, 1, 'white', 'octave', 10, { privileged: true });
    if (n === e + 7) return T('low-sunday', 'Low Sunday (Octave Day of Easter)', 1, 'white', 'sunday', 10, { privileged: true });
    if (n === e + 38) return T('ascension-vigil', 'Vigil of the Ascension', 2, 'white', 'vigil', 24, { privileged: true });
    if (n === e + 39) return T('ascension', 'Ascension of Our Lord', 1, 'white', 'feast', 11, { lord: true });
    if (n === e + 42) return T('sunday-after-ascension', 'Sunday after the Ascension', 2, 'white', 'sunday', 21, { privileged: true });
    if (n === e + 48) return T('pentecost-vigil', 'Vigil of Pentecost', 1, 'red', 'vigil', 10);
    if (n === e + 49) return T('pentecost', 'Pentecost Sunday', 1, 'red', 'sunday', 10, { lord: true, privileged: true });
    if (n > e + 49) {
      const ember = wd === 3 || wd === 5 || wd === 6;
      return T(`pentecost-octave-${wd}`, ember ? `Ember ${DAY_NAMES[wd]} of Pentecost` : `${DAY_NAMES[wd]} within the Octave of Pentecost`, 1, 'red', 'octave', 10, { privileged: true });
    }
    // Low Sunday is the first Sunday after Easter.
    const week = Math.floor((n - e) / 7);
    if (wd === 0) return T(`easter-sunday-${week}`, `${ORD[week]} Sunday after Easter`, 2, 'white', 'sunday', 21, { privileged: true });
    return feria(n > e + 39 ? 'Feria after the Ascension' : week === 1 ? 'Feria of the week of Low Sunday' : `Feria of the week of the ${ORD[week]} Sunday after Easter`, 4, 'white', 42);
  }
  // Time after Pentecost
  const p = a.pentecost;
  if (n === p + 7) return T('trinity', 'Most Holy Trinity', 1, 'white', 'feast', 11, { lord: true });
  if (n === p + 11) return T('corpus-christi', 'Corpus Christi', 1, 'white', 'feast', 11, { lord: true });
  if (n === p + 19) return T('sacred-heart', 'Most Sacred Heart of Jesus', 1, 'white', 'feast', 11, { lord: true });
  // Christ the King: the last Sunday of October.
  const christKing = dn(year, 10, 1) - (weekday(dn(year, 10, 1)) || 7);
  if (n === christKing) return T('christ-the-king', 'Our Lord Jesus Christ the King', 1, 'white', 'feast', 11, { lord: true });
  // Ember days of September: after the third Sunday of September.
  const sept1 = dn(year, 8, 1);
  const thirdSunday = (weekday(sept1) === 0 ? sept1 : sundayAfter(sept1)) + 14;
  if (n === thirdSunday + 3 || n === thirdSunday + 5 || n === thirdSunday + 6) {
    return T(`ember-september-${wd}`, `Ember ${DAY_NAMES[wd]} of September`, 2, 'violet', 'feria', 24, { privileged: true });
  }
  const week = Math.floor((n - p) / 7);
  const last = a.advent - 7;
  const total = (last - p) / 7;
  const sundayTitle = (k: number) => {
    if (p + 7 * k === last) return 'Last Sunday after Pentecost';
    if (k >= 24) return `${ORD[k - total + 7]} Sunday after Epiphany (resumed)`;
    return `${ORD[k]} Sunday after Pentecost`;
  };
  if (wd === 0) return T(`pentecost-sunday-${week}`, sundayTitle(week), 2, 'green', 'sunday', 21, { privileged: true });
  return feria(`Feria of the week of the ${week === 1 ? 'Most Holy Trinity' : sundayTitle(week)}`, 4, 'green', 42);
}

function fromFeast(f: Feast1962, n: number): Cand {
  const rank = f.cls === 1 ? 12 : f.cls === 2 ? (f.lord ? 20 : f.vigil ? 25 : 22) : f.cls === 3 ? (f.vigil ? 33 : 31) : 40;
  return {
    id: `${f.month}-${f.day}-${f.title}`, title: f.title, cls: f.cls, color: f.color, rank, lord: f.lord, vigil: f.vigil, cs: f.cs,
    kind: f.vigil ? 'vigil' : f.cls === 4 ? 'commemoration' : 'feast',
  };
  void n;
}

/** Feasts of the saints for a date, with All Souls (moved off a Sunday). */
function sanctoral(n: number): { feasts: Cand[]; options: Feast1962[] } {
  const { year, month, day } = toYMD(n);
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const feasts: Cand[] = [];
  const options: Feast1962[] = [];
  for (const f of ROMAN_1960) {
    // St. Matthias is kept on February 25 in a leap year.
    const fd = leap && f.month === 2 && f.day === 24 ? 25 : f.day;
    if (f.month !== month + 1 || fd !== day) continue;
    if (f.option) options.push(f);
    else feasts.push(fromFeast(f, n));
  }
  const souls = dn(year, 10, 2) + (weekday(dn(year, 10, 2)) === 0 ? 1 : 0);
  if (n === souls) feasts.push({ id: 'all-souls', title: 'Commemoration of All the Faithful Departed (All Souls)', cls: 1, color: 'black', kind: 'feast', rank: 12 });
  return { feasts, options };
}

const transferCache = new Map<number, Map<number, Cand>>();
/** I class feasts impeded by a privileged day are moved to the next day free of I and II class days (Code of Rubrics 95). */
function transfers(year: number): Map<number, Cand> {
  let map = transferCache.get(year);
  if (map) return map;
  map = new Map();
  const start = dn(year, 0, 1);
  const end = dn(year + 1, 0, 1);
  const busy = (n: number) => temporal(n).cls <= 2 || sanctoral(n).feasts.some((c) => c.cls <= 2) || map!.has(n);
  for (let n = start; n < end; n++) {
    const t = temporal(n);
    for (const c of sanctoral(n).feasts) {
      if (c.cls !== 1 || c.id === 'all-souls' || t.rank > c.rank) continue;
      let m = n + 1;
      while (busy(m)) m++;
      map.set(m, { ...c, id: `${c.id}-transferred` });
    }
  }
  transferCache.set(year, map);
  return map;
}

const REQUIEM: Option1962 = { title: 'Requiem: daily Mass for the Dead', cls: 4, color: 'black', note: 'Permitted on ferias of the fourth class.' };
const OUR_LADY: Option1962 = { title: 'Saturday of Our Lady', cls: 4, color: 'white' };

export function day1962(year: number, month: number, day: number): Day1962 {
  const n = dn(year, month, day);
  const wd = weekday(n);
  const season = season1962(n);
  const t = temporal(n);
  const { feasts, options: optional } = sanctoral(n);
  const notes: string[] = [];
  const moved = transfers(year).get(n);
  let cands = [t, ...feasts, ...(moved ? [moved] : [])];
  // Vigils of saints are omitted on a Sunday.
  if (wd === 0) cands = cands.filter((c) => !(c.vigil && !c.temporal));
  // A I class feast impeded today is transferred (and not commemorated).
  const transferred = cands.filter((c) => c.cls === 1 && !c.temporal && c.id !== 'all-souls' && !c.id.endsWith('-transferred') && t.rank <= c.rank);
  cands = cands.filter((c) => !transferred.includes(c));
  transferred.forEach((c) => notes.push(`${c.title} is impeded today and transferred to the next free day.`));
  if (moved) notes.push(`Transferred: ${moved.title} was impeded on its own day.`);
  cands.sort((x, y) => x.rank - y.rank);
  let winner = cands[0];
  const losers = cands.slice(1);
  const options: Option1962[] = [];

  // Commemorations (Code of Rubrics 108-111). Privileged (108): of a Sunday, of a I class day, of days in the Christmas
  // octave, of the Ember days of September, of the ferias of Advent, Lent and Passiontide, of the Greater Litanies.
  // How many (111): on I class days only privileged ones; on II class Sundays one, of a II class feast, omitted if a
  // privileged one is made; on other II class days one in all; on III and IV class days two in all.
  const comms: Commemoration1962[] = [];
  const isSunday = winner.kind === 'sunday';
  const limit = winner.cls === 1 ? 99 : winner.cls === 2 ? 1 : 2;
  const privileged = losers.filter((c) => !c.plainFeria && !c.vigil && (c.privileged || (c.cls === 1 && !c.temporal) || (c.cls <= 2 && month === 11 && day >= 26)));
  privileged.forEach((c) => comms.push({ title: c.title, privileged: true }));
  for (const c of losers) {
    if (c.plainFeria || c.vigil || privileged.includes(c) || winner.cls === 1 || comms.length >= limit) continue;
    if (isSunday && c.cls > 2) continue;
    comms.push({ title: c.title, privileged: false });
  }
  // Fixed commemorations of the season.
  if (t.id === `feria-${n}` && season === 'Passiontide' && wd === 5) comms.unshift({ title: 'Seven Sorrows of the Blessed Virgin Mary', privileged: false });
  if (month === 5 && day === 30) comms.unshift({ title: 'St. Peter, Apostle', privileged: true });
  const e = anchors(year).easter;
  const greaterLitanies = month === 3 && day === 25 && !(n >= e && n <= e + 7);
  if (greaterLitanies) {
    comms.push({ title: 'Greater Litanies', privileged: true });
    options.push({ title: 'Rogation Mass (Greater Litanies)', cls: 2, color: 'violet', note: 'With the procession.' });
  }
  if (n >= e + 36 && n <= e + 38) options.push({ title: 'Rogation Mass (Lesser Litanies)', cls: 2, color: 'violet', note: 'With the procession, before the Ascension.' });

  // Lent: a III class feast yields to the feria and is commemorated; Cum Sanctissima allows some to be celebrated.
  for (const c of losers) if (c.cs && (season === 'Lent' || season === 'Passiontide')) {
    options.push({ title: c.title, cls: 3, color: c.color, note: 'Its own Mass may be said in Lent (Cum Sanctissima, 2020).' });
  }

  // IV class days: the Mass of a commemorated saint, the Saturday of Our Lady, the feria, or a Requiem.
  if (winner.cls === 4) {
    const saints = losers.filter((c) => c.kind === 'commemoration');
    const bvm = wd === 6 && (season === 'Christmastide' || season === 'Time after Epiphany' || season === 'Septuagesima' || season === 'Paschaltide' || season === 'Time after Pentecost');
    if (winner.plainFeria && bvm) {
      options.push({ title: winner.title, cls: 4, color: winner.color });
      winner = { ...winner, id: `our-lady-${n}`, title: OUR_LADY.title, color: 'white', kind: 'feast', plainFeria: false };
    } else {
      saints.forEach((c) => options.push({ title: c.title, cls: 4, color: c.color }));
      if (!winner.plainFeria) options.push({ title: t.title, cls: 4, color: t.color });
      if (bvm) options.push(OUR_LADY);
    }
    optional.filter((f) => f.option === 'local').forEach((f) => options.push({ title: f.title, cls: f.cls, color: f.color, note: 'For certain places (pro aliquibus locis).' }));
    options.push(REQUIEM);
  }
  if (winner.cls >= 3) {
    optional.filter((f) => f.option === 'usa').forEach((f) => options.push({ title: `(USA) ${f.title}`, cls: f.cls, color: f.color }));
  }
  // US external solemnities, on the following Sunday.
  const p = anchors(year).pentecost;
  const external = (title: string) => options.push({ title: `External Solemnity of ${title}`, cls: 1, color: 'white', note: 'May be kept on this Sunday where it is the custom (US).' });
  if (n === p + 14) external('Corpus Christi');
  if (n === p + 21) external('the Most Sacred Heart');
  if (wd === 0 && month === 6 && day <= 5 && day > 0 && n !== dn(year, 5, 29)) options.push({ title: 'External Solemnity of Ss. Peter & Paul', cls: 1, color: 'red', note: 'May be kept on this Sunday (US).' });
  if (wd === 0 && month === 9 && day <= 7) external('the Most Holy Rosary');

  if (t.id === 'christmas') {
    options.push({ title: 'Nativity of Our Lord: Mass at Dawn', cls: 1, color: 'white' }, { title: 'Nativity of Our Lord: Mass during the Day', cls: 1, color: 'white' });
    notes.push('Every priest may say three Masses: at midnight, at dawn, and during the day.');
  }
  if (winner.id === 'all-souls') notes.push('Every priest may say three Masses for the dead today.');
  if (t.id === 'palm-sunday') notes.push('Red for the blessing of palms and the procession; violet for the Mass.');
  if (t.id === 'holy-saturday') notes.push('The Easter Vigil, after nightfall, is in white.');
  if (winner.color === 'rose') notes.push('Rose may be used; otherwise violet.');

  return {
    year, month, day, weekday: wd, season, id: winner.id, title: winner.title, cls: winner.cls, color: winner.color,
    kind: winner.kind, lord: !!winner.lord, commemorations: comms, options, notes,
  };
}

export function month1962(year: number, month: number): Day1962[] {
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return Array.from({ length: days }, (_, i) => day1962(year, month, i + 1));
}

/**
 * The 1962 day in the shape of the current calendar's days, for the vestment designer: the color and solemnity of
 * the Mass of 1962. (Ranks map onto the precedence levels: I class to a solemnity, II to a feast, III to a memorial.)
 */
export function asLiturgicalDay(d: Day1962): LiturgicalDay {
  const season: Season =
    d.season === 'Advent' ? 'Advent'
      : d.season === 'Christmastide' ? 'Christmas'
        : d.season === 'Paschaltide' ? 'Easter'
          : d.season === 'Lent' || d.season === 'Passiontide' || d.season === 'Septuagesima' ? 'Lent'
            : 'Ordinary Time';
  const kind: CelebrationKind = d.kind === 'sunday' ? 'SUNDAY' : d.kind === 'feria' || d.kind === 'vigil' || d.kind === 'octave'
    ? 'WEEKDAY'
    : d.cls === 1 ? 'SOLEMNITY' : d.cls === 2 ? 'FEAST' : d.cls === 3 ? 'MEMORIAL' : 'OPTIONAL_MEMORIAL';
  return {
    year: d.year, month: d.month, day: d.day, weekday: d.weekday, season, id: d.id, title: d.title, kind,
    level: [0, 3, 6, 10, 13][d.cls], color: d.color, altColors: d.color === 'rose' ? ['violet'] : [],
    options: [], holyDayOfObligation: false, penance: null, sundayCycle: 'A', weekdayCycle: 'I',
    notes: d.notes, source: 'Missale Romanum (1962)',
  };
}
