import type { Tincture } from '../../types';
import type { FormationDims } from '../../types';

// The archdiocese's own seminary (7c). Each diocese should have a major seminary where it can; otherwise it sends its
// men to another, or shares one with other dioceses, which needs the Holy See's approval (c. 237). A rector and
// spiritual directors (c. 239, priests); professors with a doctorate or licentiate from a university or faculty
// recognized by the Holy See (c. 253 §1).

export type SeminaryStage = 'propaedeutic' | 'college' | 'major';

export const SEMINARY_STAGES: { id: SeminaryStage; label: string; years: number[]; cost: number; weeks: number; upkeep: number; faculty: number; spiritual: number; tip: string }[] = [
  { id: 'propaedeutic', label: 'A propaedeutic house', years: [1], cost: 1_500_000, weeks: 26, upkeep: 3_000, faculty: 0, spiritual: 1, tip: 'The first year at home: prayer, Scripture, community, human maturity. Many dioceses now keep this year themselves and send men elsewhere after.' },
  { id: 'college', label: 'A college seminary', years: [2, 3], cost: 6_000_000, weeks: 52, upkeep: 8_000, faculty: 2, spiritual: 2, tip: 'Philosophy (the discipleship stage), with a college degree. Needs instructors in philosophy.' },
  { id: 'major', label: 'A major seminary', years: [4, 5, 6, 7], cost: 18_000_000, weeks: 78, upkeep: 16_000, faculty: 5, spiritual: 3, tip: 'Theology (the configuration stage) through ordination. A full faculty with ecclesiastical degrees.' },
];

export interface DesignOption {
  id: string;
  label: string;
  cost: number;
  /** What it adds to formation each year, at full quality. */
  adds: Partial<FormationDims>;
  tip: string;
}

export const SEMINARY_PATRONS = [
  'Saint John Vianney', 'Saint Charles Borromeo', 'Saint Joseph', 'Our Lady of the Angels', 'Saints Cyril and Methodius',
  'Saint Thomas Aquinas', 'Saint Francis de Sales', 'Saint Augustine', 'the Sacred Heart', 'Mary, Mother of the Church',
  'Saint Paul the Apostle', 'Saint John Paul II',
];

export const CHAPELS: DesignOption[] = [
  { id: 'simple', label: 'A simple chapel', cost: 0, adds: {}, tip: 'A plain room for prayer: it serves.' },
  { id: 'romanesque', label: 'Romanesque, with a crypt for adoration', cost: 600_000, adds: { spiritual: 0.3 }, tip: 'Round arches and quiet; a perpetual adoration chapel below.' },
  { id: 'gothic', label: 'Gothic, with choir stalls for the Hours', cost: 1_200_000, adds: { spiritual: 0.5 }, tip: 'Seminarians pray the Liturgy of the Hours facing one another, as in a monastery.' },
  { id: 'modern', label: 'Modern, full of light', cost: 700_000, adds: { spiritual: 0.3, human: 0.1 }, tip: 'Clean lines and daylight; welcoming to visitors and families.' },
];

export const LIBRARIES: DesignOption[] = [
  { id: 'modest', label: 'A modest library', cost: 0, adds: {}, tip: 'The essentials, and the internet.' },
  { id: 'fine', label: 'A fine theological library', cost: 800_000, adds: { intellectual: 0.4 }, tip: 'The Fathers, the councils, the great theologians: a place to study well.' },
  { id: 'great', label: 'A great research library, with rare books', cost: 2_500_000, adds: { intellectual: 0.7 }, tip: 'Scholars come to use it; your faculty write. Costly.' },
];

export const CAMPUSES: DesignOption[] = [
  { id: 'city', label: 'In the city, beside the cathedral', cost: 0, adds: { pastoral: 0.4 }, tip: 'The poor at the door, the hospitals, the parishes: pastoral formation all around.' },
  { id: 'suburb', label: 'A suburban campus', cost: 400_000, adds: { pastoral: 0.2, human: 0.2 }, tip: 'Space, sports fields, and the parishes close by.' },
  { id: 'rural', label: 'A quiet rural campus', cost: 900_000, adds: { spiritual: 0.3, human: 0.3 }, tip: 'Woods, a lake, silence: prayer and community life, farther from the parishes.' },
];

export interface SealDesign {
  field: Tincture;
  charge: string;
  tincture: Tincture;
  motto: string;
}

export const DEFAULT_SEAL: SealDesign = { field: 'azure', charge: 'book', tincture: 'or', motto: 'Veritas in caritate' };

/** Lay professors with ecclesiastical degrees, for hire: they teach and do not take a priest from a parish. */
export const LAY_INSTRUCTORS: { id: string; name: string; degree: string; subject: string; skill: number; salary: number }[] = [
  { id: 'li-carter', name: 'Dr. Helen Carter', degree: 'STD', subject: 'Moral theology', skill: 8, salary: 1_700 },
  { id: 'li-ruiz', name: 'Dr. Mateo Ruiz', degree: 'PhD (philosophy, pontifical faculty)', subject: 'Philosophy', skill: 7, salary: 1_500 },
  { id: 'li-obi', name: 'Dr. Grace Obi', degree: 'SSD', subject: 'Sacred Scripture', skill: 9, salary: 1_900 },
  { id: 'li-kowal', name: 'Dr. Adam Kowal', degree: 'PhD (philosophy, pontifical faculty)', subject: 'Metaphysics', skill: 6, salary: 1_300 },
  { id: 'li-brennan', name: 'Dr. Claire Brennan', degree: 'STL', subject: 'Church history', skill: 6, salary: 1_200 },
  { id: 'li-tanaka', name: 'Dr. Paul Tanaka', degree: 'STD', subject: 'Dogmatic theology', skill: 8, salary: 1_800 },
  { id: 'li-sister', name: 'Sr. Mary Agnes Doyle, OP', degree: 'STL', subject: 'Catechetics and spiritual theology', skill: 7, salary: 900 },
  { id: 'li-greene', name: 'Dr. Samuel Greene', degree: 'JCD', subject: 'Canon law', skill: 7, salary: 1_600 },
];

/** Degrees that count for a seminary professor (c. 253 §1). */
export const TEACHING_DEGREES = ['STL', 'STD', 'SSL', 'SSD', 'JCL', 'JCD', 'STB', 'PhL', 'PhD'];

/** Degrees a priest may be sent to Rome to earn, in two years. */
export const ROME_DEGREES: { id: string; label: string }[] = [
  { id: 'STL', label: 'STL: licentiate in sacred theology' },
  { id: 'SSL', label: 'SSL: licentiate in Sacred Scripture (the Biblicum)' },
  { id: 'JCL', label: 'JCL: licentiate in canon law' },
  { id: 'PhL', label: 'PhL: licentiate in philosophy' },
];
