import type { CathedralOption } from './options';

// The life of the cathedral once it is dedicated: how it is kept, opened, sung, and prayed in. Each choice
// has a weekly cost (in `cost`) and its effects, figured in engine/cathedralLife.ts.

export type LifeKey = 'upkeep' | 'visitors' | 'music' | 'hours';

export interface LifeOption extends CathedralOption {
  /** What it does, in a line for the card. */
  effect: string;
}

export interface LifeSlot {
  key: LifeKey;
  label: string;
  help: string;
  options: LifeOption[];
}

const o = (id: string, label: string, cost: number, beauty: number, description: string, effect: string): LifeOption => ({ id, label, cost, beauty, description, effect });

export const LIFE_SLOTS: Record<LifeKey, LifeSlot> = {
  upkeep: {
    key: 'upkeep',
    label: 'Upkeep',
    help: 'Keeping a great church sound costs about one percent of its cost each year: roofs, pointing, glass, heating, the organ’s tuning, insurance. The goods of the Church are to be cared for with diligence (c. 1284). The weekly cost here scales with what the cathedral cost to build.',
    options: [
      o('deferred', 'Deferred', 0.004, 3, 'Only what cannot wait. The stone darkens, the gutters overflow, and the repairs grow costlier later.', 'Condition falls about 6 a year'),
      o('standard', 'Standard care', 0.01, 6, 'A maintenance staff and a yearly survey; the building holds its own.', 'Condition falls slowly, about 1.5 a year'),
      o('conservation', 'A conservation program', 0.016, 9, 'Masons, glaziers, and an organ curator on staff: the cathedral grows more beautiful with age.', 'Condition rises about 2.5 a year'),
    ],
  },
  visitors: {
    key: 'visitors',
    label: 'Visitors and pilgrims',
    help: 'A cathedral is the mother church of every Catholic in the archdiocese, and a place many others come to see. Visitors leave offerings and light candles; some return to the faith.',
    options: [
      o('open', 'Doors open', 500, 5, 'Open from early morning to evening, with an usher and a candle stand.', 'Visitors give about $1.50 each'),
      o('tours', 'Tours and a shop', 3_500, 7, 'Trained docents leading tours, and a shop (choose what it sells below).', 'About 60% more visitors; $2 more each, plus the shop'),
      o('pilgrims', 'A pilgrim program', 7_000, 9, 'Guides, a pilgrim office, a pilgrim Mass each day, groups welcomed from every parish, and the shop.', 'Visitors more than double; $2.50 more each, plus the shop; Engagement and Faith up'),
    ],
  },
  music: {
    key: 'music',
    label: 'Music',
    help: 'The treasure of sacred music is to be preserved and fostered with great care; choirs are to be diligently promoted, especially in cathedral churches (SC 114).',
    options: [
      o('volunteer', 'A volunteer choir', 300, 5, 'Parishioners who rehearse on Thursday evenings, led by a part-time director.', 'A little Faith'),
      o('concerts', 'A concert series', 4_000, 7, 'Organ recitals and choral concerts that fill the nave with people who rarely come to Mass.', 'Engagement up; tickets bring in about $3,000 a week'),
      o('professional', 'A professional choir', 9_000, 9, 'A full-time organist and director, and a paid choir that sings every Sunday and feast.', 'Faith up; more visitors; more vocations'),
    ],
  },
  hours: {
    key: 'hours',
    label: 'Masses and prayer',
    help: 'The cathedral’s liturgy should be a model for the whole diocese (Ceremonial of Bishops 44-46).',
    options: [
      o('sunday', 'Sunday Masses', 0, 4, 'Mass on Sunday and holy days; the doors locked on weekday evenings.', 'No added effect'),
      o('daily', 'Daily Mass and confessions', 2_500, 7, 'Mass three times a day, confessions every day at noon, and Vespers on Sunday.', 'Faith up; more vocations'),
      o('adoration', 'Perpetual adoration', 4_000, 9, 'Daily Mass and confessions, and the Blessed Sacrament exposed day and night in its chapel, with adorers signed up for every hour.', 'Faith up most; the most vocations'),
    ],
  },
};

export const DEFAULT_LIFE: Record<LifeKey, string> = { upkeep: 'standard', visitors: 'open', music: 'volunteer', hours: 'sunday' };

/** What the cathedral shop can sell, with its weekly cost of stock and staff and what it earns per visitor. */
export interface ShopItem {
  id: string;
  label: string;
  description: string;
  /** Weekly cost of stock and staff. */
  cost: number;
  /** Net earned per visitor. */
  perVisitor: number;
  /** Only with a professional choir (recordings). */
  needs?: 'professional';
}

export const SHOP_ITEMS: ShopItem[] = [
  { id: 'cards', label: 'Holy cards', description: 'Prayer cards of the saints, and of the cathedral’s own title.', cost: 50, perVisitor: 0.1 },
  { id: 'candles', label: 'Votive candles', description: 'Candles to take home, and to light at the shrines.', cost: 100, perVisitor: 0.25 },
  { id: 'guide', label: 'Guidebook and postcards', description: 'The cathedral’s history, its windows explained, and postcards of the facade.', cost: 150, perVisitor: 0.3 },
  { id: 'medals', label: 'Medals', description: 'The Miraculous Medal, Saint Benedict, Saint Christopher, and a medal of the cathedral.', cost: 150, perVisitor: 0.2 },
  { id: 'recordings', label: 'Recordings of the choir', description: 'The cathedral choir and organ on disc and to download.', cost: 100, perVisitor: 0.2, needs: 'professional' },
  { id: 'monastic', label: 'Goods made by monks and nuns', description: 'Caramels, honey, soap, and fruitcake from contemplative communities, who live by the work of their hands.', cost: 200, perVisitor: 0.25 },
  { id: 'rosaries', label: 'Rosaries', description: 'From simple cord rosaries to silver ones, and rosaries made by the cathedral’s volunteers.', cost: 300, perVisitor: 0.3 },
  { id: 'books', label: 'Books and Bibles', description: 'Bibles, missals, the Catechism, the lives of the saints, and books for children.', cost: 400, perVisitor: 0.4 },
  { id: 'icons', label: 'Icons and statues', description: 'Icons written by hand, and statues for the home.', cost: 500, perVisitor: 0.35 },
];

export const SHOP_NOTE =
  'Items are sold unblessed, and a priest blesses them on request without charge: a blessing may never be sold (that would be simony).';
