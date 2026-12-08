import type { Tincture } from '../types';

// The archdioceses you may be sent to (5g-2). Fictional sees (and San Antonio, a real one, with the game's own parishes and clergy), each with its own parishes, people, and finances.
// The five parish slots keep the same clergy in every see; a see renames them and changes their size and language.
// Principal patron of a diocese: a Feast in the diocese (UNLYC 59, no. 8); the anniversary of the dedication of the
// cathedral likewise (a Solemnity in the cathedral itself).

export type Slot = 'cathedral' | 'st-brigid' | 'st-joseph' | 'ol-guadalupe' | 'st-therese';

export interface SeeParish {
  name: string;
  families: number;
  attendance: number;
  condition: number;
  /** The language of many of its people; a pastor who speaks it does better. */
  language?: string;
}

/** The principal patron: as the calendar names him, and as the shop and the bells show him. */
export interface SeePatron {
  id: string;
  title: string;
  month: number;
  day: number;
  replaces?: string;
  /** "Saint Clare", and the bell's name, "Clare". */
  saint: string;
  bell: string;
  female?: boolean;
  /** For the image on holy cards and medals: the color of the habit or vestment, and what the saint holds. */
  robe: string;
  holds: 'monstrance' | 'crozier' | 'lily' | 'book' | 'cross';
}

/** Port Saint Clare's patron, for saves from before the sees. */
export const DEFAULT_PATRON: SeePatron = { id: 'clare', title: 'St. Clare, Virgin, Principal Patron of the Archdiocese', month: 7, day: 11, replaces: 'clare', saint: 'Saint Clare', bell: 'Clare', female: true, robe: '#7a5634', holds: 'monstrance' };

export interface SeePreset {
  id: string;
  city: string;
  region: string;
  blurb: string;
  gain: string;
  cost: string;
  /** Skills that matter most here (shown as advice; their effects come with 5g-3). */
  favors: string[];
  /** The title of the old cathedral, now the pro-cathedral: e.g. "the Immaculate Conception". */
  proCathedral: string;
  /** Its dedication anniversary. 0 = January. */
  dedication: { month: number; day: number };
  patron: SeePatron;
  arms: { field: Tincture; charge: string; tincture: Tincture; blazon: string };
  treasury: number;
  /** What an attending family gives, against Port Saint Clare's; and what a parish costs to run. */
  giving: number;
  costs: number;
  faith: number;
  engagement: number;
  parishes: Record<Slot, SeeParish>;
}

export const SEES: SeePreset[] = [
  {
    id: 'port-saint-clare', city: 'Port Saint Clare', region: 'A harbor city',
    blurb: 'A mid-sized harbor city: old parishes and new immigrants, a modest treasury, a little of everything.',
    gain: 'Balanced: no great strength is needed, and no great weakness is punished.', cost: 'No particular advantage either.',
    favors: ['A little of everything'],
    proCathedral: 'the Immaculate Conception', dedication: { month: 8, day: 24 },
    patron: DEFAULT_PATRON,
    arms: { field: 'azure', charge: 'monstrance', tincture: 'or', blazon: 'Azure, a monstrance Or: St. Clare’s emblem' },
    giving: 1, costs: 1, treasury: 250_000, faith: 50, engagement: 45,
    parishes: {
      cathedral: { name: 'Pro-Cathedral of the Immaculate Conception', families: 3200, attendance: 26, condition: 72 },
      'st-brigid': { name: 'St. Brigid Parish', families: 1400, attendance: 21, condition: 58 },
      'st-joseph': { name: 'St. Joseph the Worker Parish', families: 2100, attendance: 19, condition: 64 },
      'ol-guadalupe': { name: 'Our Lady of Guadalupe Parish', families: 2600, attendance: 31, condition: 49, language: 'Spanish' },
      'st-therese': { name: 'St. Thérèse of Lisieux Parish', families: 900, attendance: 17, condition: 81 },
    },
  },
  {
    id: 'kingsbridge', city: 'Kingsbridge', region: 'An old northeastern see',
    blurb: 'An old mill city of grand churches built by Irish, Polish, and Italian immigrants. The buildings are vast and failing; the pews are emptying; old endowments remain.',
    gain: 'Money in the bank and large, loyal parishes with long memories.', cost: 'Crumbling buildings, low Mass attendance, and shrinking parishes that cost more than they give. Rewards administration and governance.',
    favors: ['Administration', 'Governance', 'Polish'],
    proCathedral: 'Saint Patrick', dedication: { month: 4, day: 17 },
    patron: { id: 'patrick', title: 'St. Patrick, Bishop, Principal Patron of the Archdiocese', month: 2, day: 17, replaces: 'patrick', saint: 'Saint Patrick', bell: 'Patrick', robe: '#2f6b3a', holds: 'crozier' },
    arms: { field: 'vert', charge: 'cross', tincture: 'or', blazon: 'Vert, a Latin cross Or: the faith St. Patrick brought to Ireland' },
    giving: 1.45, costs: 0.9, treasury: 650_000, faith: 44, engagement: 38,
    parishes: {
      cathedral: { name: 'Pro-Cathedral of Saint Patrick', families: 4200, attendance: 14, condition: 52 },
      'st-brigid': { name: 'St. Francis of Assisi Parish', families: 1600, attendance: 13, condition: 47 },
      'st-joseph': { name: 'St. Stanislaus Kostka Parish', families: 1500, attendance: 16, condition: 55, language: 'Polish' },
      'ol-guadalupe': { name: 'Holy Rosary Parish', families: 2300, attendance: 22, condition: 41, language: 'Spanish' },
      'st-therese': { name: 'St. Columba Parish', families: 800, attendance: 11, condition: 60 },
    },
  },
  {
    id: 'san-antonio', city: 'San Antonio', region: 'San Antonio, Texas: a growing Sun Belt see',
    blurb: 'A real archdiocese, named for St. Anthony of Padua in 1691: the Spanish missions, a young and mostly Hispanic people, Masses that overflow, and never enough priests. (Its parishes and clergy here are the game’s own.)',
    gain: 'Full churches, young families, and rising faith.', cost: 'Little money, overworked priests, and Spanish needed everywhere. Rewards pastoral care and preaching.',
    favors: ['Pastoral care', 'Preaching', 'Spanish'],
    proCathedral: 'San Fernando', dedication: { month: 10, day: 11 },
    patron: { id: 'anthony-padua', title: 'St. Anthony of Padua, Priest and Doctor, Principal Patron of the Archdiocese', month: 5, day: 13, replaces: 'anthony-padua', saint: 'Saint Anthony of Padua', bell: 'Anthony', robe: '#6b4a2e', holds: 'lily' },
    arms: { field: 'gules', charge: 'cross', tincture: 'or', blazon: 'simplified here as Gules, a cross Or; the archdiocese’s own arms bear a great cross with the Tau of St. Anthony' },
    giving: 0.58, costs: 1, treasury: 120_000, faith: 56, engagement: 50,
    parishes: {
      cathedral: { name: 'Pro-Cathedral of San Fernando', families: 4600, attendance: 33, condition: 68, language: 'Spanish' },
      'st-brigid': { name: 'St. Francis of Assisi Parish', families: 2400, attendance: 34, condition: 66, language: 'Spanish' },
      'st-joseph': { name: 'St. Joseph Parish', families: 3100, attendance: 29, condition: 72 },
      'ol-guadalupe': { name: 'Our Lady of Guadalupe Parish', families: 4200, attendance: 41, condition: 55, language: 'Spanish' },
      'st-therese': { name: 'Holy Family Parish', families: 1800, attendance: 27, condition: 88 },
    },
  },
  {
    id: 'new-bremen', city: 'New Bremen', region: 'A rural midwestern see',
    blurb: 'Farm towns and steeples across the prairie, settled by German Catholics; a meatpacking town now full of Mexican families. Small parishes, deep faith, long drives.',
    gain: 'The strongest faith and Mass attendance, and buildings kept with care.', cost: 'Small collections and priests spread thin over great distances. Rewards pastoral care for the priests.',
    favors: ['Pastoral care', 'Liturgy', 'Spanish'],
    proCathedral: 'Saint Boniface', dedication: { month: 9, day: 8 },
    patron: { id: 'boniface', title: 'St. Boniface, Bishop and Martyr, Principal Patron of the Archdiocese', month: 5, day: 5, replaces: 'boniface', saint: 'Saint Boniface', bell: 'Boniface', robe: '#9b2230', holds: 'book' },
    arms: { field: 'gules', charge: 'book', tincture: 'argent', blazon: 'Gules, an open book Argent: the Gospel St. Boniface held up against the sword' },
    giving: 0.94, costs: 0.9, treasury: 180_000, faith: 60, engagement: 52,
    parishes: {
      cathedral: { name: 'Pro-Cathedral of Saint Boniface', families: 1500, attendance: 36, condition: 80 },
      'st-brigid': { name: 'St. Clare Parish', families: 600, attendance: 38, condition: 70 },
      'st-joseph': { name: 'Sts. Peter and Paul Parish', families: 700, attendance: 41, condition: 76 },
      'ol-guadalupe': { name: 'Our Lady of Guadalupe Parish', families: 900, attendance: 35, condition: 52, language: 'Spanish' },
      'st-therese': { name: 'St. Isidore Parish', families: 400, attendance: 46, condition: 68 },
    },
  },
  {
    id: 'mission-bay', city: 'Mission Bay', region: 'A western coastal see',
    blurb: 'A costly, crowded coastal city that grew up around an old Franciscan mission. Mass is said in a dozen languages; many have drifted away; there is money for those who can find it.',
    gain: 'Wealthy donors and a treasury to match; communities of many peoples.', cost: 'Low Mass attendance and faith, and parishes whose pastors must speak their people’s language. Rewards diplomacy and languages.',
    favors: ['Diplomacy', 'Preaching', 'Vietnamese, Tagalog, Spanish'],
    proCathedral: 'Saint Mary of the Assumption', dedication: { month: 9, day: 15 },
    patron: { id: 'junipero-serra', title: 'St. Junípero Serra, Priest, Principal Patron of the Archdiocese', month: 6, day: 1, replaces: 'junipero-serra', saint: 'Saint Junípero Serra', bell: 'Junípero', robe: '#5f5a52', holds: 'cross' },
    arms: { field: 'azure', charge: 'anchor', tincture: 'or', blazon: 'Azure, an anchor Or: hope, and the harbor' },
    giving: 1.34, costs: 1.2, treasury: 420_000, faith: 40, engagement: 40,
    parishes: {
      cathedral: { name: 'Pro-Cathedral of Saint Mary of the Assumption', families: 3600, attendance: 17, condition: 62 },
      'st-brigid': { name: 'Old Mission San Buenaventura Parish', families: 1500, attendance: 18, condition: 54, language: 'Spanish' },
      'st-joseph': { name: 'St. Lorenzo Ruiz Parish', families: 1300, attendance: 27, condition: 70, language: 'Tagalog' },
      'ol-guadalupe': { name: 'Our Lady of Guadalupe Parish', families: 2400, attendance: 28, condition: 50, language: 'Spanish' },
      'st-therese': { name: 'Our Lady of La Vang Parish', families: 1100, attendance: 31, condition: 74, language: 'Vietnamese' },
    },
  },
];

export const seeById = (id?: string) => SEES.find((s) => s.id === id) ?? SEES[0];

/** The names the starting clergy's records use for each parish, in Port Saint Clare. */
export const ORIGINAL_NAMES: [string, Slot | 'see'][] = [
  ['Archdiocese of Port Saint Clare', 'see'],
  ['St. Joseph the Worker', 'st-joseph'],
  ['St. Thérèse of Lisieux', 'st-therese'],
  ['St. Thérèse', 'st-therese'],
  ['St. Brigid', 'st-brigid'],
  ['Our Lady of Guadalupe', 'ol-guadalupe'],
];
