// Stage 11c: the vacancy of the Apostolic See and the conclave (Universi Dominici gregis, 1996, as amended by Benedict
// XVI in 2007 and 2013). Every candidate is fictional; the Holy Father who dies or resigns is never named.

export type Leaning = 'tradition' | 'pastor' | 'reformer' | 'diplomat';

export const LEANINGS: Record<Leaning, { label: string; effect: string }> = {
  tradition: { label: 'a guardian of tradition and the liturgy', effect: 'Rome readily grants what is asked for the Mass of 1962.' },
  pastor: { label: 'a pastor of the poor and the peripheries', effect: 'His example draws people in: engagement rises a little each week.' },
  reformer: { label: 'a reformer of the Curia and its finances', effect: 'His push for sound administration makes every chancery leaner: overhead falls.' },
  diplomat: { label: 'a diplomat of long experience', effect: 'The Holy See runs smoothly: vacant sees are filled sooner.' },
};

export interface Candidate { id: string; name: string; from: string; leaning: Leaning; base: number; about: string }

export const CANDIDATES: Candidate[] = [
  { id: 'benvenuti', name: 'Aurelio Cardinal Benvenuti', from: 'an Italian prefect of a dicastery', leaning: 'reformer', base: 24, about: 'Knows the Curia from within, and wants its books open.' },
  { id: 'quintero', name: 'Rafael Cardinal Quintero Alba', from: 'the archbishop of a great Latin American city', leaning: 'pastor', base: 26, about: 'Walks the slums on Saturdays; beloved by his priests.' },
  { id: 'adebayo', name: 'Augustine Cardinal Adebayo', from: 'the archbishop of a vast West African see', leaning: 'pastor', base: 20, about: 'His seminaries are full; a preacher of the plain Gospel.' },
  { id: 'albrecht', name: 'Konrad Cardinal Albrecht', from: 'a German liturgist and former prefect', leaning: 'tradition', base: 21, about: 'A scholar of the rites, patient and precise.' },
  { id: 'delacroix', name: 'Henri-Paul Cardinal Delacroix', from: 'a veteran of the Holy See’s diplomacy', leaning: 'diplomat', base: 22, about: 'Has served in four nunciatures; speaks seven languages.' },
];

/** What you stress at the General Congregations, and whom it helps. */
export const THEMES: Record<Leaning, string> = {
  tradition: 'the liturgy, doctrine, and continuity with tradition',
  pastor: 'the poor, the peripheries, and the plain proclamation of the Gospel',
  reformer: 'a reform of the Curia and honest finances',
  diplomat: 'unity, stability, and the Church’s place among the nations',
};

/** Names a new Pope may take, with the ordinal it would be. (Leo is left aside.) */
export const PAPAL_NAMES: { name: string; ordinal: string }[] = [
  { name: 'Pius', ordinal: 'XIII' }, { name: 'Gregory', ordinal: 'XVII' }, { name: 'Benedict', ordinal: 'XVII' },
  { name: 'John', ordinal: 'XXIV' }, { name: 'Paul', ordinal: 'VII' }, { name: 'Clement', ordinal: 'XV' },
  { name: 'Innocent', ordinal: 'XIV' }, { name: 'Celestine', ordinal: 'VI' }, { name: 'Urban', ordinal: 'IX' },
  { name: 'Francis', ordinal: 'II' }, { name: 'Sixtus', ordinal: 'VI' }, { name: 'Adrian', ordinal: 'VII' },
];

/** Electors: the cardinals under eighty on the day the See falls vacant (UDG 33). */
export const ELECTORS = 128;
/** Two-thirds of those present (UDG 62, restored in 2007). */
export const MAJORITY = Math.ceil((ELECTORS * 2) / 3);
