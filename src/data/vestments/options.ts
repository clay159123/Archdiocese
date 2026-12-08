import type { Appearance, AppearanceKey, ClericalOrder, DesignKey, RuleKind, VestmentDesign } from '../../types';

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
  /**
   * How festive (+2) or restrained (-2) the choice is. What fits depends on the color:
   * splendor for Christmas and Easter, restraint for Advent and Lent (GIRM 305, 313).
   * Undefined for linens and insignia, which are worn in every season.
   */
  mood?: number;
  /** Only these clerics may use it (e.g. a red lace lining is traditionally a prelate's). */
  onlyFor?: ClericalOrder[];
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
      o('spanish', 'Spanish', 1600, 7, 8, 'A broad, stiffened cut with a rounded front panel, traditional in Spain and Latin America.'),
      o('monastic', 'Monastic', 2000, 7, 6, 'Very full and long, of soft fabric with little ornament, in the manner of many monasteries.'),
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
      o('straight', 'Straight', 300, 7, 7, 'A band of even width throughout.'),
      o('spade', 'Spade-ended (Roman)', 350, 7, 7, 'Flared ends in the Roman manner, often with a cross at each end.'),
    ],
  },
  fabric: {
    key: 'fabric',
    label: 'Fabric',
    help: 'One fabric for the whole matching set: chasuble, dalmatic, and stoles. GIRM 343 permits natural fabrics or worthy artificial ones.',
    options: [
      o('damask', 'Silk damask', 1.0, 8, 6, 'Silk woven with a pattern that shows in the play of light. The classic choice.'),
      o('brocade', 'Silk brocade', 1.4, 8, 7, 'Heavier silk with raised patterns woven in metallic thread. The most splendid, and the most costly.'),
      o('moire', 'Moiré silk', 1.1, 7.5, 5, 'Silk with a watered, rippling sheen. Beautiful but marks easily.'),
      o('wool', 'Wool', 0.7, 7.5, 8, 'Fine wool, matte and warm-hanging. Durable and dignified.'),
      o('polyester', 'Polyester blend', 0.3, 3, 7, 'Inexpensive and easy to clean. Permitted if worthy (GIRM 343), but looks and drapes cheaply.', 'Permitted, but the least beautiful.'),
    ],
  },
  orphrey: {
    key: 'orphrey',
    label: 'Orphreys (decorative bands)',
    help: 'The bands of contrasting fabric or embroidery on the chasuble. Shown on the front.',
    options: [
      o('y-cross', 'Y-cross', 400, 7, 7, 'Bands rising from the center to each shoulder, common on Gothic chasubles.'),
      o('column', 'Column', 300, 7, 7, 'A single vertical band, the usual front of a Roman chasuble.'),
      o('latin-cross', 'Latin cross', 450, 7, 7, 'A vertical band crossed by a horizontal bar at the breast.'),
      o('tau', 'Tau cross', 350, 7, 7, 'A T-shaped band across the shoulders and down the front.'),
      o('none', 'None', 0, 7, 7, 'Plain, letting the fabric speak for itself.'),
    ],
  },
  symbol: {
    key: 'symbol',
    label: 'Embroidered symbol',
    help: 'A sacred symbol on the front of the chasuble.',
    options: [
      o('none', 'None', 0, 7, 7, 'No symbol.'),
      o('ihs', 'IHS', 250, 7, 7, 'The first letters of the Holy Name of Jesus in Greek.'),
      o('chi-rho', 'Chi-Rho', 250, 7, 7, 'The first two Greek letters of “Christ.”'),
      o('cross', 'Cross', 150, 7, 7, 'A simple cross.'),
      o('sacred-heart', 'Sacred Heart', 400, 7, 7, 'The Heart of Jesus, crowned with thorns and surmounted by a cross.'),
      o('marian', 'Marian monogram', 300, 7, 7, 'The letter M beneath a cross: the Blessed Virgin at the foot of the Cross.'),
      {
        ...o('arms', 'Your coat of arms', 500, 7, 7, 'Your arms as Archbishop, embroidered on the front. Designed in the Coat of Arms tab.'),
        onlyFor: ['archbishop'],
      },
    ],
  },
  embroidery: {
    key: 'embroidery',
    label: 'Embroidery work',
    help: 'How the bands and symbol are made. Multiplies the cost of the decoration.',
    options: [
      o('machine', 'Machine embroidery', 1.0, 6, 7, 'Fast and inexpensive; flat and uniform.'),
      o('applique', 'Appliqué', 1.6, 7, 6, 'Shapes of fabric sewn on and outlined in cord.'),
      o('goldwork', 'Hand goldwork', 4.0, 8, 8, 'Metallic thread laid and couched by hand. Months of work by skilled embroiderers, and it lasts for generations.'),
    ],
  },
  choirLace: {
    key: 'choirLace',
    label: 'Surplice and rochet',
    help: 'The white garments of choir dress: the surplice for priests and deacons, the rochet for the bishop.',
    options: [
      o('plain', 'Plain linen', 180, 5, 7, 'Simple and serviceable.'),
      o('edged', 'A lace edge', 450, 7, 5, 'A narrow band of lace at the hem and sleeves.'),
      o('deep', 'Deep lace', 1200, 9, 3, 'Lace from the hem to the knee and on the sleeves, in the Roman manner. Delicate.'),
    ],
  },
  albStyle: {
    key: 'albStyle',
    label: 'Alb',
    help: 'The alb is white linen or a worthy substitute (GIRM 336).',
    options: [
      o('plain', 'Plain linen', 200, 6, 7, 'Simple and modest.'),
      o('pleated', 'Pleated linen', 350, 7, 7, 'Fine pleats from the yoke, hanging gracefully.'),
      o('lace', 'Lace hem and cuffs', 900, 8, 4, 'A band of lace at the hem and sleeves, traditional for solemn occasions. Delicate.'),
      o('deep-lace', 'Deep lace', 1600, 8, 3, 'Lace reaching to the knee, in the Baroque manner. Very delicate.'),
    ],
  },
  amice: {
    key: 'amice',
    label: 'Amice',
    help: 'White linen around the neck.',
    options: [
      o('plain', 'Plain', 40, 6, 7, 'A simple linen rectangle.'),
      o('apparel', 'With apparel', 180, 7, 6, 'With an embroidered band (apparel) that shows as a collar above the chasuble, in the medieval manner.'),
    ],
  },
  cincture: {
    key: 'cincture',
    label: 'Cincture',
    help: 'The cord at the waist (GIRM 336).',
    options: [
      o('white', 'White rope', 40, 6, 8, 'The traditional white cord.'),
      o('color', 'Color of the day', 60, 7, 7, 'Matching the liturgical color.'),
      o('gold', 'Gold', 120, 7, 7, 'Gold cord with tassels, for solemn use.'),
    ],
  },
  mitreStyle: {
    key: 'mitreStyle',
    label: 'Mitre style',
    help: 'Which mitre (simple, gold-embroidered, or precious) is worn depends on the day. This is its shape.',
    options: [
      o('gothic', 'Gothic', 2500, 7, 8, 'Moderate height with straight, steep sides, after medieval examples.'),
      o('baroque', 'Baroque', 3500, 7, 7, 'Tall, with curved sides, as worn from the 17th to the 19th century.'),
      o('modern', 'Low modern', 1500, 7, 8, 'Low and simple, common since the 1960s.'),
    ],
  },
  crosier: {
    key: 'crosier',
    label: 'Crosier',
    help: 'The pastoral staff.',
    options: [
      o('wood', 'Carved wood', 800, 7, 6, 'Carved wood with a simple crook.'),
      o('silver', 'Silver, Gothic crook', 3000, 8, 9, 'Silver with a crook enclosing a small figure, after Gothic models.'),
      o('gilt', 'Gilt bronze, spiral crook', 6000, 8, 9, 'Gilt bronze with a Romanesque spiral crook.'),
    ],
  },
  pectoralCross: {
    key: 'pectoralCross',
    label: 'Pectoral cross',
    help: 'Worn under the chasuble at Mass, so it shows only before vesting and in choir dress.',
    options: [
      o('wood', 'Wood', 150, 6, 6, 'A simple wooden cross.'),
      o('silver', 'Silver', 600, 7, 9, 'Plain silver.'),
      o('gold', 'Gold', 1500, 8, 9, 'Gold, the traditional choice.'),
      o('jeweled', 'Gold with stones', 4000, 8, 9, 'Gold set with amethysts. Often a gift, or inherited from a predecessor.'),
    ],
  },
  orphreyColor: {
    key: 'orphreyColor',
    label: 'Trim color',
    help: 'The color of the orphreys, edging, embroidered symbol, and stole crosses. Gold is traditional; a contrasting color or a darker tone of the same color is also common.',
    options: [
      o('gold', 'Gold', 0, 7, 7, 'Gold bands, the most traditional.'),
      o('silver', 'Silver', 0, 7, 7, 'Silver bands, cooler and quieter. Common on white and violet.'),
      o('contrast', 'Contrasting color', 100, 7, 7, 'Bands in a contrasting fabric: red on white, ivory on green or violet, and so on.'),
      o('tonal', 'Tone on tone', 50, 7, 7, 'Bands in a deeper shade of the same color. Restrained and modern.'),
    ],
  },
  edging: {
    key: 'edging',
    label: 'Edging',
    help: 'The trim along the edges of the chasuble, dalmatic, and stole.',
    options: [
      o('none', 'None', 0, 7, 6, 'A plain hem.'),
      o('cord', 'Cord', 80, 7, 7, 'A twisted cord in the orphrey color.'),
      o('galloon', 'Galloon braid', 150, 7, 8, 'A woven metallic braid (galloon), in the orphrey color. Protects the edges.'),
      o('fringe', 'Gold fringe', 220, 7, 5, 'Short metallic fringe along the hem, in the Baroque and Spanish manner. Snags easily.'),
    ],
  },
  stoleEnds: {
    key: 'stoleEnds',
    label: 'Stole ends',
    help: 'How the ends of the stole are finished.',
    options: [
      o('fringe', 'Fringe', 60, 7, 5, 'Metallic fringe across each end, the most traditional.'),
      o('tassel', 'Tassels', 80, 7, 6, 'A tassel at each end.'),
      o('plain', 'Plain', 0, 7, 8, 'A plain hem.'),
    ],
  },
  stoleEmblem: {
    key: 'stoleEmblem',
    label: 'Near the ends',
    help: 'What is embroidered near the ends of the stole. A cross is usual; a bishop may have his arms.',
    options: [
      o('cross', 'Crosses', 0, 7, 7, 'A small cross near each end, the usual choice.'),
      o('none', 'Nothing', 0, 7, 7, 'Plain ends.'),
      {
        ...o('arms', 'Your coat of arms', 400, 7, 7, 'Your arms embroidered near each end, as many bishops have. A custom, not a rule.'),
        onlyFor: ['archbishop'],
      },
    ],
  },
  laceUnderlay: {
    key: 'laceUnderlay',
    label: 'Lining under the lace',
    help: 'What shows through a lace alb. Only visible with a lace alb.',
    options: [
      o('none', 'None (the cassock shows)', 0, 7, 7, 'The black cassock shows through the lace.'),
      o('color', 'Color of the day', 150, 7, 6, 'A silk lining in the color of the day, so the lace takes on the color of the season.'),
      { ...o('red', 'Red silk', 150, 7.5, 6, 'A red silk lining under the lace, traditionally a prelate’s.', 'Traditionally only for bishops and cardinals.'), onlyFor: ['archbishop'] },
    ],
  },
  copeHood: {
    key: 'copeHood',
    label: 'Cope hood (on the back)',
    help: 'The hood or shield hanging at the back of the cope, often richly embroidered. Shown in the small back view.',
    options: [
      o('shield', 'Gothic shield', 900, 7, 7, 'A flat, pointed shield, the descendant of the medieval hood, embroidered with a scene or symbol.'),
      o('round', 'Rounded (Roman)', 800, 7, 7, 'A broad rounded shield, often edged with fringe, in the Roman manner.'),
      o('hood', 'True hood', 600, 7, 7, 'A soft hood that could be raised, as on early copes. Simple and monastic.'),
      { ...o('arms', 'Shield with your arms', 1200, 7, 7, 'A shield embroidered with your coat of arms.'), onlyFor: ['archbishop'] },
    ],
  },
  morse: {
    key: 'morse',
    label: 'Morse (clasp)',
    help: 'The clasp that holds the cope closed across the chest.',
    options: [
      o('cloth', 'Cloth band', 60, 7, 6, 'A band of the same fabric, fastened with hooks.'),
      o('silver', 'Silver clasp', 900, 7, 9, 'A worked silver clasp.'),
      o('gilt', 'Gilt and enamel', 2200, 8, 9, 'A gilt clasp set with enamel, in the medieval manner.'),
    ],
  },
  veilStyle: {
    key: 'veilStyle',
    label: 'Humeral veil',
    help: 'White silk, worn over the shoulders; the minister holds the monstrance through it, so that it is Christ, not the minister, who blesses.',
    options: [
      o('plain', 'Plain silk with a cross', 300, 6, 7, 'White silk with a small embroidered cross at the center.'),
      o('ihs', 'Embroidered IHS', 600, 7, 7, 'The Holy Name embroidered at the center, with a simple border.'),
      o('goldwork', 'Goldwork rays', 2400, 8, 8, 'A monstrance with rays in hand goldwork, and gold borders.'),
    ],
  },
  frontal: {
    key: 'frontal',
    label: 'Altar frontal',
    help: 'The altar must be covered with at least one white cloth (GIRM 304). A frontal (antependium) in the color of the day is a permitted custom, and very visible.',
    options: [
      o('none', 'White cloth only', 0, 6, 8, 'The white altar cloth hanging over the front, with no colored frontal.'),
      o('plain', 'Plain frontal', 900, 7, 7, 'A frontal in the color of the day, edged with a simple band.'),
      o('paneled', 'Paneled frontal', 1800, 7, 7, 'Divided into panels by orphreys, with a cross at the center.'),
      o('embroidered', 'Embroidered frontal', 5200, 8, 8, 'Richly embroidered in goldwork with a central symbol.'),
      o('arms', 'Frontal with your arms', 5600, 8, 8, 'Embroidered in goldwork with your coat of arms at the center, as in many cathedrals.'),
    ],
  },
  chaliceVeil: {
    key: 'chaliceVeil',
    label: 'Chalice veil',
    help: 'The chalice is covered with a veil, which may be of the color of the day or white (GIRM 118).',
    options: [
      o('color', 'Color of the day', 150, 7, 7, 'Matching the vestments, with a small cross.'),
      o('white', 'White', 120, 7, 7, 'White, which may be used in any season.'),
      o('lace', 'White with lace', 260, 7, 5, 'White silk edged with lace.'),
    ],
  },
  burse: {
    key: 'burse',
    label: 'Burse',
    help: 'A stiff square case for the corporal, laid on the veiled chalice. A custom, not required.',
    options: [
      o('none', 'None', 0, 6, 8, 'The corporal is carried folded.'),
      o('matching', 'Matching burse', 140, 7, 7, 'A burse matching the chalice veil, with a cross.'),
    ],
  },
  ring: {
    key: 'ring',
    label: 'Episcopal ring',
    help: 'Worn on the ring finger of the right hand.',
    options: [
      o('silver', 'Silver', 400, 6, 8, 'Plain silver.'),
      o('gold', 'Gold', 800, 7, 9, 'Plain gold, often with an engraved image or coat of arms.'),
      o('amethyst', 'Gold with amethyst', 1500, 8, 9, 'Gold set with an amethyst, the traditional bishop’s stone.'),
      o('arms', 'Gold, engraved with your arms', 1200, 8, 9, 'A gold signet ring engraved with your coat of arms.'),
    ],
  },
};

/** Splendor (+) or restraint (-) of each colored-vestment choice. */
const MOOD: Partial<Record<DesignKey, Record<string, number>>> = {
  // Cuts are a matter of taste, except that the monastic cut is suited to restraint.
  chasubleCut: { gothic: 0, roman: 0, borromean: 0, spanish: 0, monastic: -1.5 },
  dalmaticCut: { gothic: 0, roman: 0 },
  stoleShape: { straight: 0, spade: 0 },
  fabric: { damask: 0.5, brocade: 2, moire: 1, wool: -2, polyester: 0 },
  orphrey: { 'y-cross': 0, column: -1, 'latin-cross': 0.5, tau: -0.5, none: -2 },
  symbol: { none: -1.5, ihs: 0.5, 'chi-rho': 0.5, cross: -0.5, 'sacred-heart': 1.5, marian: 1, arms: 1 },
  embroidery: { machine: 0, applique: 0, goldwork: 2 },
  orphreyColor: { gold: 1.5, silver: 0, contrast: 0.5, tonal: -1.5 },
  edging: { none: -1.5, cord: 0, galloon: 1, fringe: 2 },
  stoleEnds: { fringe: 1, tassel: 0, plain: -1 },
  // A shield embroidered with the archbishop's arms is the most splendid hood.
  copeHood: { shield: 0.5, round: 1, hood: -1.5, arms: 1.75 },
  morse: { cloth: -1, silver: 0, gilt: 1.5 },
  frontal: { none: -2, plain: -0.5, paneled: 0.5, embroidered: 2, arms: 1.75 },
  stoleEmblem: { cross: 0, none: -1.5, arms: 1 },
  chaliceVeil: { color: 0, white: 0, lace: 1.5 },
  burse: { none: -1, matching: 0.5 },
};
for (const [key, moods] of Object.entries(MOOD)) {
  for (const opt of SLOTS[key as DesignKey].options) opt.mood = moods![opt.id] ?? 0;
}

/** How festive each color's vestments should be. */
export const COLOR_MOOD: Record<string, number> = { white: 2, gold: 2, red: 1, rose: 0.5, green: 0, violet: -1.5, black: -2, none: 0 };

export const MOOD_WORD = (m: number) =>
  m >= 1.5 ? 'Festive' : m >= 0.5 ? 'Rich' : m > -0.5 ? 'Versatile' : m > -1.5 ? 'Simple' : 'Restrained';

export const DEFAULT_DESIGN: VestmentDesign = {
  choirLace: 'plain',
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
  orphreyColor: 'gold',
  edging: 'none',
  stoleEnds: 'fringe',
  stoleEmblem: 'cross',
  laceUnderlay: 'none',
  copeHood: 'shield',
  morse: 'cloth',
  veilStyle: 'plain',
  frontal: 'none',
  chaliceVeil: 'color',
  burse: 'none',
};

// ---------- Appearance (cosmetic, no stats) ----------

export const APPEARANCE: Record<AppearanceKey, { label: string; options: { id: string; label: string; swatch?: string }[] }> = {
  skin: {
    label: 'Skin',
    options: [
      { id: 'fair', label: 'Fair', swatch: '#f3d9c2' },
      { id: 'light', label: 'Light', swatch: '#e9c6a3' },
      { id: 'olive', label: 'Olive', swatch: '#c99a72' },
      { id: 'brown', label: 'Brown', swatch: '#9c6b45' },
      { id: 'dark', label: 'Dark', swatch: '#64402a' },
    ],
  },
  hair: {
    label: 'Hair color',
    options: [
      { id: 'black', label: 'Black', swatch: '#1f1a17' },
      { id: 'brown', label: 'Brown', swatch: '#6b5640' },
      { id: 'auburn', label: 'Auburn', swatch: '#8a4a2a' },
      { id: 'blond', label: 'Blond', swatch: '#c9a45c' },
      { id: 'gray', label: 'Gray', swatch: '#9a958e' },
      { id: 'white', label: 'White', swatch: '#e6e3dc' },
    ],
  },
  hairStyle: {
    label: 'Hair',
    options: [
      { id: 'short', label: 'Short' },
      { id: 'parted', label: 'Side part' },
      { id: 'receding', label: 'Receding' },
      { id: 'bald', label: 'Bald' },
    ],
  },
  beard: {
    label: 'Beard',
    options: [
      { id: 'none', label: 'Clean-shaven' },
      { id: 'short', label: 'Short beard' },
      { id: 'full', label: 'Full beard' },
    ],
  },
  glasses: {
    label: 'Glasses',
    options: [
      { id: 'none', label: 'None' },
      { id: 'round', label: 'Round' },
      { id: 'rect', label: 'Rectangular' },
    ],
  },
};

export const DEFAULT_APPEARANCE: Record<ClericalOrder, Appearance> = {
  deacon: { skin: 'olive', hair: 'black', hairStyle: 'short', beard: 'none', glasses: 'none' },
  priest: { skin: 'light', hair: 'brown', hairStyle: 'parted', beard: 'none', glasses: 'rect' },
  archbishop: { skin: 'light', hair: 'gray', hairStyle: 'receding', beard: 'none', glasses: 'none' },
};

export function option(key: DesignKey, design: VestmentDesign): VestOption {
  const slot = SLOTS[key];
  return slot.options.find((x) => x.id === design[key]) ?? slot.options[0];
}
