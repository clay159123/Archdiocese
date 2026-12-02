import type { CelebrationDef } from '../../types';

// Proper calendar of the (fictional) Archdiocese of Port Saint Clare.
// Ranks follow the Table of Liturgical Days (UNLYC 59): the principal patron of the diocese and
// the anniversary of the dedication of the cathedral are Feasts in the diocese (no. 8); the
// dedication anniversary is a Solemnity in the cathedral itself (no. 4).
// Later, the player will choose these when founding the cathedral.

const TABLE = 'Universal Norms on the Liturgical Year and the Calendar, no. 59 (Table of Liturgical Days)';

export const CATHEDRAL_NAME = 'Cathedral of the Immaculate Conception';

/** Universal celebrations replaced by a higher-ranked local observance. */
export const ARCHDIOCESE_REPLACED_IDS = ['clare'];

export const ARCHDIOCESE_CALENDAR: CelebrationDef[] = [
  {
    month: 7, day: 11, id: 'clare',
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
