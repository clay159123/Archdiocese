import type { Appearance, Cleric, ClericKind, ClericRole, Skills } from '../../types';

// The clergy of the Archdiocese of Port Saint Clare when the game begins (late 2026). Fictional people.
// Ordination ages respect c. 1031: priests at 25 or older; permanent deacons at 25 unmarried, 35 married.

const YEAR = 2026;

function c(
  id: string, name: string, kind: ClericKind, age: number, ordainedAt: number,
  skills: [number, number, number, number], languages: string[], look: Appearance,
  assignment: { parishId?: string; role: ClericRole; since: number },
  traits: string[], extra: Partial<Cleric> = {},
): Cleric {
  const born = YEAR - age;
  const [preaching, administration, pastoral, liturgy] = skills;
  const s: Skills = { preaching, administration, pastoral, liturgy };
  return {
    id, name, kind, status: 'active', born, ordained: born + ordainedAt,
    skills: s, languages, degrees: [], health: 85, morale: 70,
    traits, known: [], appearance: look, assignment, history: [], ...extra,
  };
}

const look = (skin: string, hair: string, hairStyle: string, beard = 'none', glasses = 'none'): Appearance => ({ skin, hair, hairStyle, beard, glasses });

export const STARTING_CLERGY: Cleric[] = [
  // ---- Diocesan priests ----
  c('doyle', 'Michael Doyle', 'diocesan', 58, 27, [8, 7, 7, 8], ['English', 'Latin'], look('fair', 'gray', 'parted', 'none', 'rect'),
    { parishId: 'cathedral', role: 'rector', since: 2017 }, ['builder', 'workaholic'],
    { degrees: ['STL'], known: ['builder'], morale: 68,
      history: [{ year: 1995, text: 'Ordained a priest' }, { year: 2009, text: 'Pastor of St. Joseph the Worker' }, { year: 2017, text: 'Rector of the Pro-Cathedral' }] }),
  c('nowak', 'Tomasz Nowak', 'diocesan', 63, 26, [7, 8, 6, 7], ['English', 'Polish', 'Latin'], look('fair', 'white', 'receding'),
    { parishId: 'st-joseph', role: 'pastor', since: 2017 }, ['devout'],
    { history: [{ year: 1989, text: 'Ordained a priest in Kraków' }, { year: 2002, text: 'Incardinated in the Archdiocese of Port Saint Clare' }, { year: 2017, text: 'Pastor of St. Joseph the Worker' }] }),
  c('reyes', 'Daniel Reyes', 'diocesan', 47, 31, [8, 6, 9, 6], ['English', 'Spanish'], look('olive', 'black', 'short', 'short'),
    { parishId: 'ol-guadalupe', role: 'pastor', since: 2020 }, ['charity', 'youth'],
    { known: ['charity'], history: [{ year: 2010, text: 'Ordained a priest' }, { year: 2020, text: 'Pastor of Our Lady of Guadalupe' }] }),
  c('omalley', 'Kevin O’Malley', 'diocesan', 71, 26, [6, 5, 8, 6], ['English'], look('light', 'white', 'bald', 'none', 'round'),
    { parishId: 'st-therese', role: 'pastor', since: 2008 }, ['confessor', 'finances'],
    { health: 68, known: ['confessor'], history: [{ year: 1981, text: 'Ordained a priest' }, { year: 2008, text: 'Pastor of St. Thérèse of Lisieux' }] }),
  c('tran', 'Anthony Tran', 'diocesan', 39, 32, [7, 6, 7, 9], ['English', 'Vietnamese', 'Latin'], look('light', 'black', 'parted', 'none', 'rect'),
    { parishId: 'cathedral', role: 'vicar', since: 2023 }, ['traditional', 'lonely'],
    { morale: 62, history: [{ year: 2019, text: 'Ordained a priest' }, { year: 2023, text: 'Parochial vicar of the Pro-Cathedral' }] }),
  c('whitaker', 'James Whitaker', 'diocesan', 56, 31, [6, 8, 5, 7], ['English', 'Latin', 'Italian'], look('fair', 'brown', 'receding', 'none', 'round'),
    { parishId: 'st-brigid', role: 'residence', since: 2021 }, ['scholar', 'abrasive'],
    { degrees: ['JCL'], known: ['scholar'], history: [{ year: 2001, text: 'Ordained a priest' }, { year: 2012, text: 'Licentiate in canon law, Rome' }, { year: 2021, text: 'In residence at St. Brigid; works in the tribunal' }] }),
  c('hernandez', 'Luis Hernández', 'diocesan', 33, 30, [6, 4, 7, 6], ['English', 'Spanish'], look('olive', 'black', 'short'),
    { parishId: 'ol-guadalupe', role: 'vicar', since: 2023 }, ['youth'],
    { morale: 80, health: 95, history: [{ year: 2023, text: 'Ordained a priest; parochial vicar of Our Lady of Guadalupe' }] }),

  // ---- Religious priests: Franciscan friars who staff St. Brigid ----
  c('kelly', 'Bonaventure Kelly', 'religious', 64, 33, [7, 6, 8, 6], ['English', 'Spanish'], look('light', 'gray', 'bald', 'full'),
    { parishId: 'st-brigid', role: 'pastor', since: 2019 }, ['charity'],
    { community: 'Order of Friars Minor (Franciscans)', postnominal: 'OFM', history: [{ year: 1995, text: 'Ordained a priest for the Franciscans' }, { year: 2019, text: 'Pastor of St. Brigid, presented by his provincial' }] }),
  c('santos', 'Raphael Santos', 'religious', 39, 31, [7, 5, 7, 7], ['English', 'Tagalog', 'Spanish'], look('brown', 'black', 'short', 'short'),
    { parishId: 'st-brigid', role: 'vicar', since: 2022 }, ['devout'],
    { community: 'Order of Friars Minor (Franciscans)', postnominal: 'OFM', history: [{ year: 2018, text: 'Ordained a priest for the Franciscans' }, { year: 2022, text: 'Parochial vicar of St. Brigid' }] }),

  // ---- An international priest, lent by his bishop ----
  c('okafor', 'Chinedu Okafor', 'extern', 41, 28, [9, 6, 7, 7], ['English', 'Igbo', 'Latin'], look('dark', 'black', 'short', 'none', 'rect'),
    { parishId: 'st-joseph', role: 'vicar', since: 2024 }, ['devout', 'lonely'],
    { community: 'a diocese in Nigeria', agreementUntil: 2029, known: [], history: [{ year: 2013, text: 'Ordained a priest in Nigeria' }, { year: 2024, text: 'Lent by his bishop for five years; parochial vicar of St. Joseph the Worker' }] }),

  // ---- Retired priests ----
  c('flanagan', 'Edward Flanagan', 'diocesan', 84, 25, [7, 5, 8, 7], ['English', 'Latin'], look('fair', 'white', 'receding', 'none', 'round'),
    { parishId: 'cathedral', role: 'residence', since: 2017 }, ['confessor'],
    { status: 'retired', monsignor: true, monsignorRank: 'prelate', health: 55, morale: 75, known: ['confessor'], history: [{ year: 1967, text: 'Ordained a priest' }, { year: 1994, text: 'Named a Prelate of Honor (Monsignor)' }, { year: 2017, text: 'Retired; lives at the Pro-Cathedral rectory and hears confessions' }] }),
  c('kim', 'Robert Kim', 'diocesan', 78, 27, [6, 6, 7, 6], ['English', 'Korean'], look('light', 'gray', 'short', 'none', 'rect'),
    { parishId: 'st-therese', role: 'residence', since: 2023 }, ['devout'],
    { status: 'retired', health: 62, history: [{ year: 1975, text: 'Ordained a priest' }, { year: 2023, text: 'Retired; helps with weekend Masses at St. Thérèse' }] }),

  c('brennan', 'Thomas Brennan', 'diocesan', 81, 26, [6, 6, 7, 6], ['English', 'Latin'], look('fair', 'white', 'bald', 'none', 'round'),
    { role: 'none', since: 2020 }, ['devout', 'lonely'],
    { status: 'retired', health: 34, morale: 55, known: ['devout'], history: [{ year: 1971, text: 'Ordained a priest' }, { year: 1998, text: 'Pastor of St. Brigid' }, { year: 2020, text: 'Retired; lives at the home for retired priests, his health failing' }] }),
  c('garcia', 'Manuel García', 'diocesan', 76, 28, [7, 5, 8, 6], ['English', 'Spanish'], look('olive', 'gray', 'receding', 'short'),
    { parishId: 'ol-guadalupe', role: 'residence', since: 2024 }, ['confessor'],
    { status: 'retired', health: 66, morale: 74, history: [{ year: 1978, text: 'Ordained a priest' }, { year: 1995, text: 'First pastor of Our Lady of Guadalupe' }, { year: 2024, text: 'Retired; lives at Our Lady of Guadalupe and helps with Spanish Masses and confessions' }] }),

  // ---- Deacons ----
  c('martinez', 'Joseph Martínez', 'permanent-deacon', 62, 52, [7, 6, 8, 6], ['English', 'Spanish'], look('olive', 'gray', 'short', 'short'),
    { parishId: 'ol-guadalupe', role: 'deacon', since: 2016 }, ['charity'],
    { wife: 'Rosa', known: ['charity'], history: [{ year: 2016, text: 'Ordained a permanent deacon, with his wife Rosa’s consent' }] }),
  c('schneider', 'Paul Schneider', 'permanent-deacon', 58, 49, [6, 8, 6, 7], ['English', 'German'], look('fair', 'blond', 'receding', 'none', 'rect'),
    { parishId: 'cathedral', role: 'deacon', since: 2017 }, ['builder'],
    { wife: 'Anne', history: [{ year: 2017, text: 'Ordained a permanent deacon; also a civil engineer' }] }),
  c('brooks', 'Samuel Brooks', 'permanent-deacon', 67, 52, [7, 5, 8, 6], ['English'], look('dark', 'gray', 'bald', 'short', 'round'),
    { parishId: 'st-brigid', role: 'deacon', since: 2011 }, ['confessor'],
    { history: [{ year: 2011, text: 'Ordained a permanent deacon' }, { year: 2021, text: 'Widowed' }] }),
  c('nguyen', 'Peter Nguyen', 'transitional-deacon', 29, 28, [6, 5, 7, 7], ['English', 'Vietnamese'], look('light', 'black', 'short'),
    { parishId: 'cathedral', role: 'deacon', since: 2025 }, ['youth'],
    { morale: 85, health: 95, history: [{ year: 2025, text: 'Ordained a transitional deacon; to be ordained a priest next June' }] }),
];
