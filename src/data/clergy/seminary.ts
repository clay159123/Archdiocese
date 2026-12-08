import type { Appearance, Seminarian } from '../../types';

// Seminaries where the archdiocese sends its men until it has its own (Stage 7), and the starting seminarians.
// Real seminaries, named only as places of study.

export interface SeminaryInfo {
  id: string;
  name: string;
  /** Tuition, room, and board, per seminarian per week. */
  cost: number;
  about: string;
  /** Languages a man comes home with. */
  languages?: string[];
}

export const SEMINARIES: SeminaryInfo[] = [
  { id: 'kenrick', name: 'Kenrick-Glennon Seminary (St. Louis)', cost: 950, about: 'A solid diocesan seminary close to home.' },
  { id: 'mount', name: 'Mount St. Mary’s Seminary (Emmitsburg)', cost: 1_000, about: 'One of the oldest seminaries in the country.' },
  { id: 'mundelein', name: 'Mundelein Seminary (Chicago)', cost: 1_050, about: 'A large seminary serving many dioceses, strong in pastoral formation.', languages: ['Spanish'] },
  { id: 'nac', name: 'Pontifical North American College (Rome)', cost: 1_450, about: 'Theology in Rome, at the pontifical universities: more costly, and he comes home with Italian and Latin.', languages: ['Italian', 'Latin'] },
];

/** Years of formation, from entering to priestly ordination: propaedeutic, philosophy, theology (Ratio Fundamentalis, 2016). */
export const FORMATION_YEARS = 7;
/** Ordained a transitional deacon at the end of this year of formation. */
export const DIACONATE_AFTER = 6;

export const CLASS_MOTTOS: { id: string; text: string; source: string }[] = [
  { id: 'duc', text: 'Duc in altum: Put out into the deep', source: 'Luke 5:4' },
  { id: 'adsum', text: 'Here I am, Lord; send me', source: 'Isaiah 6:8' },
  { id: 'pasce', text: 'Feed my sheep', source: 'John 21:17' },
  { id: 'ecce', text: 'Behold, the servant of the Lord', source: 'Luke 1:38' },
  { id: 'quodcumque', text: 'Do whatever he tells you', source: 'John 2:5' },
];

const look = (skin: string, hair: string, hairStyle: string, beard = 'none', glasses = 'none'): Appearance => ({ skin, hair, hairStyle, beard, glasses });

export const STARTING_SEMINARIANS: Seminarian[] = [
  { id: 'byrne', name: 'Matthew Byrne', born: 1995, year: 5, seminary: 'mundelein', from: 'St. Thérèse of Lisieux Parish', skills: { preaching: 6, administration: 5, pastoral: 6, liturgy: 7 }, languages: ['English'], traits: ['devout'], appearance: look('fair', 'auburn', 'short') },
  { id: 'castillo', name: 'Jorge Castillo', born: 1999, year: 3, seminary: 'kenrick', from: 'Our Lady of Guadalupe Parish', skills: { preaching: 6, administration: 4, pastoral: 7, liturgy: 5 }, languages: ['English', 'Spanish'], traits: ['youth'], appearance: look('olive', 'black', 'short') },
  { id: 'le', name: 'Paul Le', born: 2002, year: 1, seminary: 'mount', from: 'the Pro-Cathedral', skills: { preaching: 5, administration: 6, pastoral: 5, liturgy: 6 }, languages: ['English', 'Vietnamese'], traits: ['scholar'], appearance: look('light', 'black', 'parted', 'none', 'rect') },
];

export const GIVEN_NAMES = ['John', 'Michael', 'Joseph', 'David', 'Andrew', 'Thomas', 'Daniel', 'Gabriel', 'Mark', 'Stephen', 'Juan', 'Carlos', 'Miguel', 'José', 'Peter', 'Luke', 'Francis', 'Dominic', 'Benedict', 'Samuel'];
export const SURNAMES = ['Murphy', 'Sullivan', 'García', 'Hernández', 'Nguyen', 'Pham', 'Kowalski', 'Novak', 'Okonkwo', 'Reilly', 'Moreno', 'Flores', 'Schmidt', 'Walsh', 'Duarte', 'Kelly', 'Santos', 'Mendoza', 'Brennan', 'Lopez'];
