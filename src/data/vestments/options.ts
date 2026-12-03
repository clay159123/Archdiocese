import type { DesignKey, RuleKind, VestmentDesign } from '../../types';

export type { DesignKey, VestmentDesign };

// Design choices for vestments, with costs (US dollars, approximate commission prices) and
// 0-10 ratings for beauty and durability. Every option here is permitted; the notes say why.
// GIRM 343-344: vestments may be made of natural fabrics proper to the region or worthy artificial
// ones; their beauty should come from the material and the form rather than lavish ornament.

export interface VestOption {
  id: string;
  label: string;
  description: string;
  /** For cuts and decorations: dollars. For fabric and embroidery: a multiplier on cost. */
  cost: number;
  beauty: number;
  durability: number;
  rule: RuleKind;
  note?: string;
}

export interface ChoiceSlot {
  key: DesignKey;
  label: string;
  /** Short explanation shown above the options. */
  help: string;
  options: VestOption[];
}

const o = (
  id: string, label: string, cost: number, beauty: number, durability: number, description: string,
  note?: string, rule: RuleKind = 'CUSTOM',
): VestOption => ({ id, label, cost, beauty, durability, description, note, rule });

export const SLOTS: Record<DesignKey, ChoiceSlot> = {
  chasubleCut: {
    key: 'chasubleCut',
    label: 'Chasuble cut',
    help: 'Every historical cut is permitted. The cut changes how the vestment hangs and moves.',
    options: [
      o('gothic', 'Gothic', 1800, 7, 6, 'Full and conical, falling in folds from the shoulders nearly to the ankles. Revived in the 19th century from medieval models.'),
      o('roman', 'Roman (fiddleback)', 1500, 7, 8, 'Stiffened front and back panels cut away at the arms, the shape that prevailed from the 17th to the 20th century. The stiff interlining wears well.'),
      o('borromean', 'Borromean', 1700, 7, 7, 'Fuller than the Roman cut, covering the shoulders and upper arms, following St. Charles Borromeo’s Instructions on church furnishings (1577).'),
      o('spanish', 'Spanish', 1600, 6, 8, 'A broad, stiffened cut with a rounded front panel, traditional in Spain and Latin America.'),
      o('monastic', 'Monastic', 2000, 6, 6, 'Very full and long, of soft fabric with little ornament, in the manner of many monasteries.'),
    ],
  },
  dalmaticCut: {
    key: 'dalmaticCut',
    label: 'Dalmatic cut',
    help: 'The dalmatic is the deacon’s vestment, matching the chasuble in color and fabric.',
    options: [
      o('gothic', 'Gothic', 1400, 7, 6, 'Long, with full sleeves, worn with the Gothic chasuble.'),
      o('roman', 'Roman', 1200, 7, 8, 'Shorter and stiffened, with short sleeves and open sides, matching the Roman chasuble.'),
    ],
  },
  stoleShape: {
    key: 'stoleShape',
    label: 'Stole shape',
    help: 'The stole matches the chasuble or dalmatic. Its shape is a matter of style.',
    options: [
      o('straight', 'Straight', 300, 6, 7, 'A band of even width throughout.'),
      o('spade', 'Spade-ended (Roman)', 350, 7, 7, 'Flared ends in the Roman manner, often with a cross at each end.'),
    ],
  },
  fabric: {
    key: 'fabric',
    label: 'Fabric',
    help: 'One fabric for the whole matching set: chasuble, dalmatic, and stoles. GIRM 343 permits natural fabrics or worthy artificial ones.',
    options: [
      o('damask', 'Silk damask', 1.0, 8, 6, 'Silk woven with a pattern that shows in the play of light. The classic choice.'),
      o('brocade', 'Silk brocade', 1.4, 9, 7, 'Heavier silk with raised patterns woven in metallic thread. The most splendid, and the most costly.'),
      o('moire', 'Moiré silk', 1.1, 7, 5, 'Silk with a watered, rippling sheen. Beautiful but marks easily.'),
      o('wool', 'Wool', 0.7, 6, 8, 'Fine wool, matte and warm-hanging. Durable and dignified.'),
      o('polyester', 'Polyester blend', 0.3, 3, 7, 'Inexpensive and easy to clean. Permitted if worthy (GIRM 343), but looks and drapes cheaply.', 'Permitted, but the least beautiful.'),
    ],
  },
  orphrey: {
    key: 'orphrey',
    label: 'Orphreys (decorative bands)',
    help: 'The bands of contrasting fabric or embroidery on the chasuble. Shown on the front.',
    options: [
      o('y-cross', 'Y-cross', 400, 7, 7, 'Bands rising from the center to each shoulder, common on Gothic chasubles.'),
      o('column', 'Column', 300, 6, 7, 'A single vertical band, the usual front of a Roman chasuble.'),
      o('latin-cross', 'Latin cross', 450, 7, 7, 'A vertical band crossed by a horizontal bar at the breast.'),
      o('tau', 'Tau cross', 350, 6, 7, 'A T-shaped band across the shoulders and down the front.'),
      o('none', 'None', 0, 4, 7, 'Plain, letting the fabric speak for itself.'),
    ],
  },
  symbol: {
    key: 'symbol',
    label: 'Embroidered symbol',
    help: 'A sacred symbol on the front of the chasuble.',
    options: [
      o('none', 'None', 0, 5, 7, 'No symbol.'),
      o('ihs', 'IHS', 250, 7, 7, 'The first letters of the Holy Name of Jesus in Greek.'),
      o('chi-rho', 'Chi-Rho', 250, 7, 7, 'The first two Greek letters of “Christ.”'),
      o('cross', 'Cross', 150, 6, 7, 'A simple cross.'),
      o('sacred-heart', 'Sacred Heart', 400, 8, 7, 'The Heart of Jesus, crowned with thorns and surmounted by a cross.'),
      o('marian', 'Marian monogram', 300, 7, 7, 'The letter M beneath a cross: the Blessed Virgin at the foot of the Cross.'),
    ],
  },
  embroidery: {
    key: 'embroidery',
    label: 'Embroidery work',
    help: 'How the bands and symbol are made. Multiplies the cost of the decoration.',
    options: [
      o('machine', 'Machine embroidery', 1.0, 4, 7, 'Fast and inexpensive; flat and uniform.'),
      o('applique', 'Appliqué', 1.6, 6, 6, 'Shapes of fabric sewn on and outlined in cord.'),
      o('goldwork', 'Hand goldwork', 4.0, 10, 8, 'Metallic thread laid and couched by hand. Months of work by skilled embroiderers, and it lasts for generations.'),
    ],
  },
  albStyle: {
    key: 'albStyle',
    label: 'Alb',
    help: 'The alb is white linen or a worthy substitute (GIRM 336).',
    options: [
      o('plain', 'Plain linen', 200, 5, 7, 'Simple and modest.'),
      o('pleated', 'Pleated linen', 350, 6, 7, 'Fine pleats from the yoke, hanging gracefully.'),
      o('lace', 'Lace hem and cuffs', 900, 8, 4, 'A band of lace at the hem and sleeves, traditional for solemn occasions. Delicate.'),
      o('deep-lace', 'Deep lace', 1600, 9, 3, 'Lace reaching to the knee, in the Baroque manner. Very delicate.'),
    ],
  },
  amice: {
    key: 'amice',
    label: 'Amice',
    help: 'White linen around the neck.',
    options: [
      o('plain', 'Plain', 40, 5, 7, 'A simple linen rectangle.'),
      o('apparel', 'With apparel', 180, 7, 6, 'With an embroidered band (apparel) that shows as a collar above the chasuble, in the medieval manner.'),
    ],
  },
  cincture: {
    key: 'cincture',
    label: 'Cincture',
    help: 'The cord at the waist (GIRM 336).',
    options: [
      o('white', 'White rope', 40, 5, 8, 'The traditional white cord.'),
      o('color', 'Color of the day', 60, 6, 7, 'Matching the liturgical color.'),
      o('gold', 'Gold', 120, 7, 7, 'Gold cord with tassels, for solemn use.'),
    ],
  },
  mitreStyle: {
    key: 'mitreStyle',
    label: 'Mitre style',
    help: 'Which mitre (simple, gold-embroidered, or precious) is worn depends on the day. This is its shape.',
    options: [
      o('gothic', 'Gothic', 2500, 8, 8, 'Moderate height with straight, steep sides, after medieval examples.'),
      o('baroque', 'Baroque', 3500, 8, 7, 'Tall, with curved sides, as worn from the 17th to the 19th century.'),
      o('modern', 'Low modern', 1500, 6, 8, 'Low and simple, common since the 1960s.'),
    ],
  },
  crosier: {
    key: 'crosier',
    label: 'Crosier',
    help: 'The pastoral staff.',
    options: [
      o('wood', 'Carved wood', 800, 6, 6, 'Carved wood with a simple crook.'),
      o('silver', 'Silver, Gothic crook', 3000, 8, 9, 'Silver with a crook enclosing a small figure, after Gothic models.'),
      o('gilt', 'Gilt bronze, spiral crook', 6000, 9, 9, 'Gilt bronze with a Romanesque spiral crook.'),
    ],
  },
  pectoralCross: {
    key: 'pectoralCross',
    label: 'Pectoral cross',
    help: 'Worn under the chasuble at Mass, so it shows only before vesting and in choir dress.',
    options: [
      o('wood', 'Wood', 150, 5, 6, 'A simple wooden cross.'),
      o('silver', 'Silver', 600, 6, 9, 'Plain silver.'),
      o('gold', 'Gold', 1500, 8, 9, 'Gold, the traditional choice.'),
      o('jeweled', 'Gold with stones', 4000, 10, 9, 'Gold set with amethysts. Often a gift, or inherited from a predecessor.'),
    ],
  },
  ring: {
    key: 'ring',
    label: 'Episcopal ring',
    help: 'Worn on the ring finger of the right hand.',
    options: [
      o('silver', 'Silver', 400, 5, 8, 'Plain silver.'),
      o('gold', 'Gold', 800, 7, 9, 'Plain gold, often with an engraved image or coat of arms.'),
      o('amethyst', 'Gold with amethyst', 1500, 9, 9, 'Gold set with an amethyst, the traditional bishop’s stone.'),
    ],
  },
};

export const DEFAULT_DESIGN: VestmentDesign = {
  chasubleCut: 'gothic',
  dalmaticCut: 'gothic',
  stoleShape: 'straight',
  fabric: 'polyester',
  orphrey: 'y-cross',
  symbol: 'none',
  embroidery: 'machine',
  albStyle: 'plain',
  amice: 'plain',
  cincture: 'white',
  mitreStyle: 'modern',
  crosier: 'wood',
  pectoralCross: 'silver',
  ring: 'gold',
};

export function option(key: DesignKey, design: VestmentDesign): VestOption {
  const slot = SLOTS[key];
  return slot.options.find((x) => x.id === design[key]) ?? slot.options[0];
}
