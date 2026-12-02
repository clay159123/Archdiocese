import type { CelebrationDef } from '../../types';

// Proper Calendar for the Dioceses of the United States of America (USCCB),
// as printed in the Roman Missal for the US (2011) with later additions.
const USCCB = 'Proper Calendar for the Dioceses of the USA (USCCB)';

/** Universal celebrations the US calendar removes or moves (replaced below). */
export const US_REMOVED_IDS = [
  'vincent-deacon', // Jan 22 -> Jan 23
  'elizabeth-portugal', // Jul 4 -> Jul 5
  'camillus', // Jul 14 -> Jul 18
  'paul-of-the-cross', // Oct 19 -> Oct 20
  'north-american-martyrs', // optional memorial -> memorial
  'our-lady-guadalupe', // optional memorial -> feast
];

function us(def: Omit<CelebrationDef, 'proper' | 'source' | 'month'> & { month: number }): CelebrationDef {
  return { ...def, month: def.month - 1, proper: true, source: USCCB };
}

export const UNITED_STATES_CALENDAR: CelebrationDef[] = [
  us({ month: 1, day: 4, id: 'elizabeth-ann-seton', title: 'St. Elizabeth Ann Seton, Religious', kind: 'MEMORIAL', color: 'white' }),
  us({ month: 1, day: 5, id: 'john-neumann', title: 'St. John Neumann, Bishop', kind: 'MEMORIAL', color: 'white' }),
  us({ month: 1, day: 6, id: 'andre-bessette', title: 'St. André Bessette, Religious', kind: 'OPTIONAL_MEMORIAL', color: 'white' }),
  us({
    month: 1, day: 22, id: 'day-of-prayer-unborn',
    title: 'Day of Prayer for the Legal Protection of Unborn Children',
    kind: 'DAY_OF_PRAYER', color: 'white', altColors: ['violet'],
    note: 'Mass "For Giving Thanks for the Gift of Human Life" (white) or "For the Preservation of Peace and Justice" (violet). Observed January 23 when January 22 is a Sunday (GIRM 373, US).',
  }),
  us({ month: 1, day: 23, id: 'vincent-deacon', title: 'St. Vincent, Deacon and Martyr', kind: 'OPTIONAL_MEMORIAL', color: 'red' }),
  us({ month: 1, day: 23, id: 'marianne-cope', title: 'St. Marianne Cope, Virgin', kind: 'OPTIONAL_MEMORIAL', color: 'white' }),
  us({ month: 3, day: 3, id: 'katharine-drexel', title: 'St. Katharine Drexel, Virgin', kind: 'OPTIONAL_MEMORIAL', color: 'white' }),
  us({ month: 5, day: 10, id: 'damien', title: 'St. Damien de Veuster, Priest', kind: 'OPTIONAL_MEMORIAL', color: 'white' }),
  us({ month: 5, day: 15, id: 'isidore-farmer', title: 'St. Isidore', kind: 'OPTIONAL_MEMORIAL', color: 'white' }),
  us({ month: 7, day: 1, id: 'junipero-serra', title: 'St. Junípero Serra, Priest', kind: 'OPTIONAL_MEMORIAL', color: 'white' }),
  us({ month: 7, day: 5, id: 'elizabeth-portugal', title: 'St. Elizabeth of Portugal', kind: 'OPTIONAL_MEMORIAL', color: 'white' }),
  us({ month: 7, day: 14, id: 'kateri-tekakwitha', title: 'St. Kateri Tekakwitha, Virgin', kind: 'MEMORIAL', color: 'white' }),
  us({ month: 7, day: 18, id: 'camillus', title: 'St. Camillus de Lellis, Priest', kind: 'OPTIONAL_MEMORIAL', color: 'white' }),
  us({ month: 9, day: 9, id: 'peter-claver', title: 'St. Peter Claver, Priest', kind: 'MEMORIAL', color: 'white' }),
  us({ month: 10, day: 5, id: 'francis-xavier-seelos', title: 'Blessed Francis Xavier Seelos, Priest', kind: 'OPTIONAL_MEMORIAL', color: 'white' }),
  us({ month: 10, day: 6, id: 'marie-rose-durocher', title: 'Blessed Marie Rose Durocher, Virgin', kind: 'OPTIONAL_MEMORIAL', color: 'white' }),
  us({ month: 10, day: 19, id: 'north-american-martyrs', title: 'Sts. John de Brébeuf and Isaac Jogues, Priests, and Companions, Martyrs', kind: 'MEMORIAL', color: 'red' }),
  us({ month: 10, day: 20, id: 'paul-of-the-cross', title: 'St. Paul of the Cross, Priest', kind: 'OPTIONAL_MEMORIAL', color: 'white' }),
  us({ month: 11, day: 13, id: 'frances-cabrini', title: 'St. Frances Xavier Cabrini, Virgin', kind: 'MEMORIAL', color: 'white' }),
  us({ month: 11, day: 18, id: 'rose-philippine-duchesne', title: 'St. Rose Philippine Duchesne, Virgin', kind: 'OPTIONAL_MEMORIAL', color: 'white' }),
  us({ month: 11, day: 23, id: 'miguel-pro', title: 'Blessed Miguel Agustín Pro, Priest and Martyr', kind: 'OPTIONAL_MEMORIAL', color: 'red' }),
  us({ month: 12, day: 12, id: 'our-lady-guadalupe', title: 'Our Lady of Guadalupe', kind: 'FEAST', color: 'white' }),
];
