// The permanent diaconate (7d), after the National Directory for the Formation, Ministry, and Life of Permanent Deacons
// in the United States (USCCB, 2nd ed., 2021): an aspirancy of about a year, then candidacy of at least three years;
// married men 35 or older with their wives' consent (c. 1031 §2, 1050 3°), unmarried men 25 or older who promise
// celibacy (c. 1031 §2, 1037); lector and acolyte before ordination (c. 1035); a widowed deacon may not remarry (c. 1087).

export const DEACON_PROGRAM = {
  startCost: 60_000,
  /** Dollars a week: the program, and for each man in it. */
  upkeep: 1_200,
  perMan: 150,
  /** More, with wives invited to the formation sessions. */
  wives: 300,
};

export const OCCUPATIONS = ['a high-school teacher', 'an engineer', 'a nurse', 'a police officer', 'an accountant', 'a small-business owner', 'a firefighter', 'a social worker', 'a retired Marine', 'a physician', 'a union electrician', 'a farmer', 'a lawyer', 'a pharmacist'];
export const WIVES = ['Maria', 'Anne', 'Elizabeth', 'Rosa', 'Teresa', 'Linh', 'Grace', 'Catherine', 'Monica', 'Patricia', 'Ana', 'Joan'];

/** The years of deacon formation: an aspirancy, then three of candidacy. */
export const DEACON_YEARS = 4;
export const DEACON_STAGE = (y: number) => (y <= 1 ? 'aspirancy' : `candidacy, year ${y - 1} of 3`);
