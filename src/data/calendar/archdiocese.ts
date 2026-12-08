import type { CelebrationDef } from '../../types';

// Proper calendar of the (fictional) Archdiocese of Port Saint Clare.
// Ranks follow the Table of Liturgical Days (UNLYC 59): the principal patron of the diocese and
// the anniversary of the dedication of the cathedral are Feasts in the diocese (no. 8); the
// dedication anniversary is a Solemnity in the cathedral itself (no. 4).
// When the new cathedral is dedicated, its anniversary replaces the old cathedral's (setCathedralDedication).

const TABLE = 'Universal Norms on the Liturgical Year and the Calendar, no. 59 (Table of Liturgical Days)';

export const CATHEDRAL_NAME = 'Cathedral of the Immaculate Conception';

/** Universal celebrations replaced by a higher-ranked local observance. */
export const ARCHDIOCESE_REPLACED_IDS: string[] = ['clare'];

export const ARCHDIOCESE_CALENDAR: CelebrationDef[] = [
  {
    month: 7, day: 11, id: 'patron-clare',
    title: 'St. Clare, Virgin, Principal Patron of the Archdiocese',
    kind: 'FEAST', color: 'white', proper: true, source: TABLE,
  },
  {
    month: 8, day: 24, id: 'dedication-cathedral',
    title: `Anniversary of the Dedication of the ${CATHEDRAL_NAME}`,
    kind: 'FEAST', color: 'white', proper: true, isLord: false, source: TABLE,
    note: 'A Solemnity in the cathedral itself; a Feast in the rest of the archdiocese.',
  },
];

let OLD_DEDICATION = { month: 8, day: 24, title: `Anniversary of the Dedication of the ${CATHEDRAL_NAME}` };
let usingNew = false;

/**
 * The see's own proper (5g-2): its principal patron, raised to a Feast in place of his universal memorial, and the old
 * cathedral's dedication anniversary. Null: Port Saint Clare's.
 */
export function setSeeProper(info: { patron: { id: string; title: string; month: number; day: number; replaces?: string }; proCathedral: string; dedication: { month: number; day: number } } | null): void {
  const p = info?.patron ?? { id: 'clare', title: 'St. Clare, Virgin, Principal Patron of the Archdiocese', month: 7, day: 11, replaces: 'clare' };
  const old = info
    ? { month: info.dedication.month, day: info.dedication.day, title: `Anniversary of the Dedication of the Cathedral of ${info.proCathedral}` }
    : { month: 8, day: 24, title: `Anniversary of the Dedication of the ${CATHEDRAL_NAME}` };
  const patron = ARCHDIOCESE_CALENDAR[0];
  const replaced = p.replaces ? [p.replaces] : [];
  const same = patron.id === `patron-${p.id}` && patron.month === p.month && patron.day === p.day && patron.title === p.title
    && OLD_DEDICATION.title === old.title && OLD_DEDICATION.month === old.month && OLD_DEDICATION.day === old.day
    && ARCHDIOCESE_REPLACED_IDS.join() === replaced.join();
  if (same) return;
  Object.assign(patron, { id: `patron-${p.id}`, title: p.title, month: p.month, day: p.day });
  ARCHDIOCESE_REPLACED_IDS.splice(0, ARCHDIOCESE_REPLACED_IDS.length, ...replaced);
  OLD_DEDICATION = old;
  if (!usingNew) {
    const entry = ARCHDIOCESE_CALENDAR.find((c) => c.id === 'dedication-cathedral')!;
    Object.assign(entry, old);
  }
  properVersion++;
}

/** Bumped whenever the proper calendar changes, so cached years are computed again. */
export let properVersion = 0;

/**
 * The anniversary of the dedication of the cathedral: the new cathedral's once it is dedicated, otherwise the
 * old church's. (The old church keeps its own anniversary as a Solemnity in that church alone.)
 */
export function setCathedralDedication(info: { month: number; day: number; name: string } | null): void {
  const entry = ARCHDIOCESE_CALENDAR.find((c) => c.id === 'dedication-cathedral')!;
  usingNew = !!info;
  const next = info ? { month: info.month, day: info.day, title: `Anniversary of the Dedication of the ${info.name}` } : OLD_DEDICATION;
  if (entry.month === next.month && entry.day === next.day && entry.title === next.title) return;
  entry.month = next.month;
  entry.day = next.day;
  entry.title = next.title;
  properVersion++;
}
