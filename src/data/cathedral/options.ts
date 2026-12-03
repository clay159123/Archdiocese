// The new cathedral: design choices for the building as a whole.
// Costs are 2020s US estimates. Recent American cathedrals give the scale: Our Lady of the Angels,
// Los Angeles (2002, about 3,000 seats) and Christ the Light, Oakland (2008, about 1,350 seats) each cost
// around $190 million including land and furnishings.

export type CathedralStyle = 'gothic' | 'romanesque' | 'renaissance' | 'baroque' | 'neoclassical' | 'mission' | 'byzantine' | 'modern';

import { SANCTUARY_SLOTS, type SanctuaryKey } from './sanctuary';
import { WINDOWS_SLOTS, type WindowsKey } from './windows';
import { MUSIC_SLOTS, type MusicKey } from './music';

export type CathedralKey =
  | SanctuaryKey
  | WindowsKey
  | MusicKey
  | 'site'
  | 'architect'
  | 'style'
  | 'ornament'
  | 'plan'
  | 'size'
  | 'towers'
  | 'material'
  | 'roof'
  | 'rose'
  | 'portal'
  | 'statues'
  | 'choir'
  | 'chapels'
  | 'sacristy'
  | 'crypt'
  | 'residence'
  | 'forecourt';

export type CathedralDesign = Record<CathedralKey, string> & { title: string; naming: string };

export interface CathedralOption {
  id: string;
  label: string;
  description: string;
  /** Dollars, or for style, material, and plan, a multiplier on the cost of the building. */
  cost: number;
  /** Quality, 0-10. */
  beauty: number;
  /** The styles this choice belongs to; outside them it is unusual and lowers harmony. */
  suits?: CathedralStyle[];
  note?: string;
  /** Styles in which this choice does not exist at all; it is hidden there. */
  excludes?: CathedralStyle[];
  /** For the sanctuary: LAW (a required item, in a permitted form), CUSTOM, or US (United States practice). */
  rule?: 'LAW' | 'CUSTOM' | 'US';
}

export interface CathedralSlot {
  key: CathedralKey;
  label: string;
  help: string;
  options: CathedralOption[];
  /** Shown only when this holds (the rose window's subject, only with a rose window). */
  showIf?: (d: CathedralDesign) => boolean;
}

const o = (
  id: string, label: string, cost: number, beauty: number, description: string, suits?: CathedralStyle[], note?: string,
): CathedralOption => ({ id, label, cost, beauty, description, suits, note });

const ALL: CathedralStyle[] = ['gothic', 'romanesque', 'renaissance', 'baroque', 'neoclassical', 'mission', 'byzantine', 'modern'];

export const STYLE_NAMES: Record<CathedralStyle, string> = {
  gothic: 'Gothic Revival',
  romanesque: 'Romanesque Revival',
  renaissance: 'Renaissance',
  baroque: 'Baroque',
  neoclassical: 'Neoclassical',
  mission: 'Spanish Mission',
  byzantine: 'Byzantine Revival',
  modern: 'Modern',
};

export const CATHEDRAL_SLOTS: Record<CathedralKey, CathedralSlot> = {
  ...SANCTUARY_SLOTS,
  ...WINDOWS_SLOTS,
  ...MUSIC_SLOTS,
  site: {
    key: 'site',
    label: 'Site',
    help: 'Where the cathedral will stand. The site shapes the cost, how many people pass it each day, and how large it can be.',
    options: [
      o('downtown', 'A downtown block', 18_000_000, 8, 'In the heart of the city, near offices, courts, and transit. Expensive land, but seen by everyone.'),
      o('pro-cathedral', 'Beside the pro-cathedral', 2_000_000, 6, 'On land the archdiocese already owns next to the old church. Cheap, but cramped: no more than 1,500 seats.', undefined, 'Limits the cathedral to 1,500 seats.'),
      o('donated', 'Donated land at the edge of downtown', 0, 5, 'A benefactor offers a large lot a short drive from the center. Free, but less visible.'),
      o('hill', 'A hill above the harbor', 8_000_000, 9, 'A landmark site seen from across the city and the water. Costly foundations and access roads.'),
    ],
  },
  architect: {
    key: 'architect',
    label: 'Architect',
    help: 'The firm that designs the cathedral and oversees its building. Their fee is a share of the construction cost.',
    options: [
      o('local', 'A local firm', 0.06, 5, 'A respected local firm that has built schools and parish churches. Affordable; less experience with a building of this scale.'),
      o('traditional', 'A traditional church architect', 0.09, 8, 'A firm known for new churches in historic styles, with craftsmen in stone, wood, and glass.', ['gothic', 'romanesque', 'renaissance', 'baroque', 'neoclassical', 'mission', 'byzantine']),
      o('modern', 'A contemporary architect', 0.08, 8, 'An award-winning modern firm, at home with concrete, glass, and light.', ['modern']),
      o('renowned', 'A world-renowned architect', 0.12, 9, 'An internationally famous name. Brings attention and pilgrims, and a fee to match.'),
    ],
  },
  style: {
    key: 'style',
    label: 'Architectural style',
    help: 'The Church has no official style: “every age” may build in its own (Sacrosanctum Concilium 123). The style sets the character of everything else.',
    options: [
      o('gothic', 'Gothic Revival', 1.4, 9, 'Pointed arches, rib vaults, tall windows of stained glass, and spires reaching up: the most familiar image of a cathedral.'),
      o('romanesque', 'Romanesque Revival', 1.2, 8, 'Round arches, thick walls, and solid towers: strong, calm, and earthy.'),
      o('renaissance', 'Renaissance', 1.35, 8, 'Classical proportion and harmony: columns, pediments, and a great dome over the crossing.'),
      o('baroque', 'Baroque', 1.5, 9, 'Movement and splendor: curving facades, gilded altars, and light pouring from a dome.'),
      o('neoclassical', 'Neoclassical', 1.3, 8, 'A temple front of columns and a pediment, restrained and dignified, as in many early American cathedrals.'),
      o('mission', 'Spanish Mission', 0.9, 7, 'White stucco walls, red tile roofs, arcades, and bell towers, after the missions of California and the Southwest.'),
      o('byzantine', 'Byzantine Revival', 1.3, 8, 'Domes, round arches, striped masonry, and interiors glowing with mosaic.'),
      o('modern', 'Modern', 1.0, 7, 'Contemporary forms in concrete, glass, and wood, shaped by light; often built around the assembly.'),
    ],
  },
  ornament: {
    key: 'ornament',
    label: 'Ornament',
    help: 'How richly the building is carved and decorated, in the manner of its style. Each style grows grander in its own way.',
    options: [
      o('plain', 'Plain', 0.9, 5, 'The style in its simplest form: clean walls and few details.'),
      o('rich', 'Rich', 1.05, 7, 'The style’s characteristic details: buttresses and tracery, arcades, pilasters, bells, or carved bands.'),
      o('magnificent', 'Magnificent', 1.3, 10, 'The style at its fullest: flying buttresses and a gallery of kings; arcaded galleries; statues along the skyline; gilding, mosaics, or a carved frontispiece. Takes years longer.'),
    ],
  },
  plan: {
    key: 'plan',
    label: 'Floor plan',
    help: 'The shape of the building on the ground. It decides how the people gather around the altar.',
    options: [
      o('latin-cross', 'Latin cross', 1.0, 8, 'A long nave crossed by transepts, with the sanctuary at the head: the shape of the cross.', ['gothic', 'romanesque', 'renaissance', 'baroque', 'neoclassical']),
      o('basilica', 'Basilica', 0.95, 8, 'A long hall with side aisles behind rows of columns and an apse at the end, as in the early Roman basilicas.', ['romanesque', 'renaissance', 'neoclassical', 'mission', 'byzantine', 'modern']),
      o('centralized', 'Centralized', 1.1, 8, 'A round, octagonal, or Greek-cross plan gathered under a central dome.', ['renaissance', 'baroque', 'byzantine', 'modern']),
      o('fan', 'Fan-shaped', 0.9, 6, 'Seating spread in a wide arc around the altar, so that everyone is close to it.', ['modern'], 'Brings people close to the altar; loses the long procession of the traditional plans.'),
    ],
  },
  size: {
    key: 'size',
    label: 'Size',
    help: 'Seats for the faithful. The cathedral must hold the great diocesan liturgies: the Chrism Mass, ordinations, and the Easter Vigil.',
    options: [
      o('800', '800 seats', 800, 6, 'A modest cathedral, full on most Sundays. Too small for the largest diocesan celebrations.'),
      o('1500', '1,500 seats', 1500, 8, 'A typical American cathedral.'),
      o('2500', '2,500 seats', 2500, 8, 'A large cathedral for great celebrations.'),
      o('4000', '4,000 seats', 4000, 7, 'One of the largest churches in the country. Hard to fill and costly to keep.'),
      o('6000', '6,000 seats', 6000, 7, 'A great national church, a destination for pilgrims. Decades of building, and a congregation to grow into.'),
      o('10000', '10,000 seats', 10000, 7, 'Among the largest churches in the world, like the National Shrine of the Immaculate Conception in Washington. A project for generations.'),
    ],
  },
  choir: {
    key: 'choir',
    label: 'Choir and organ',
    help: 'Where the choir sings and the organ stands. The organ itself (its size and stops) is chosen in part 4e.',
    options: [
      o('gallery', 'Choir gallery over the entrance', 1_500_000, 6, 'A loft above the main doors for the choir and the organ, as in most American churches.'),
      o('chancel', 'Choir in the chancel', 3_000_000, 8, 'Carved choir stalls facing each other between the nave and the sanctuary, with the organ beside them, as in the great cathedrals.', ['gothic', 'romanesque', 'renaissance', 'baroque', 'neoclassical', 'byzantine']),
      o('both', 'Gallery and chancel, two organs', 6_000_000, 10, 'A great gallery organ over the doors and a second organ with the choir stalls in the chancel.', ['gothic', 'romanesque', 'renaissance', 'baroque', 'neoclassical']),
    ],
  },
  chapels: {
    key: 'chapels',
    label: 'Side chapels',
    help: 'Chapels for prayer, devotion, and smaller Masses: the Lady Chapel, chapels of saints, a chapel of reconciliation. Their altars, glass, and saints are chosen in part 4c.',
    options: [
      o('none', 'None', 0, 4, 'No side chapels.'),
      o('two', 'Two chapels', 3_000_000, 6, 'A chapel on each side, for Our Lady and the patron saint.'),
      o('four', 'Four chapels', 7_000_000, 8, 'Four chapels opening off the transepts and aisles.'),
      o('chevet', 'A ring of chapels around the apse', 15_000_000, 10, 'An ambulatory walkway behind the sanctuary with chapels radiating from it (a chevet), as at Chartres and Notre-Dame.', ['gothic', 'romanesque']),
    ],
  },
  sacristy: {
    key: 'sacristy',
    label: 'Sacristy',
    help: 'Where vestments, vessels, and books are kept and the clergy vest.',
    options: [
      o('simple', 'A sacristy', 500_000, 6, 'One sacristy with cabinets for vestments and vessels.'),
      o('large', 'Sacristies and treasury', 2_000_000, 8, 'A vesting sacristy, a working sacristy, and a treasury to keep and display the cathedral’s heirloom vestments, chalices, and reliquaries.'),
    ],
  },
  crypt: {
    key: 'crypt',
    label: 'Crypt',
    help: 'Beneath the sanctuary. Diocesan bishops may be buried in their cathedral (c. 1242).',
    options: [
      o('none', 'None', 0, 5, 'No crypt.'),
      o('burial', 'Burial crypt', 4_000_000, 7, 'A vaulted crypt where the archbishops of the see will rest.'),
      o('church', 'Crypt church', 10_000_000, 9, 'A church beneath the sanctuary, with its own altar, the tombs of the archbishops, and room for weekday Masses.'),
    ],
  },
  residence: {
    key: 'residence',
    label: 'Clergy residence and offices',
    help: 'Buildings beside the cathedral. Without them the clergy go on living at the pro-cathedral’s rectory.',
    options: [
      o('none', 'None', 0, 4, 'The clergy live at the old pro-cathedral rectory.'),
      o('rectory', 'A rectory', 3_000_000, 6, 'A house for the rector and the cathedral’s priests.'),
      o('residence', 'Rectory and archbishop’s residence', 8_000_000, 8, 'The rectory, and a residence for you beside your cathedral.'),
      o('close', 'A cathedral close', 20_000_000, 10, 'Rectory, archbishop’s residence, chancery offices, and a parish hall, gathered around a garden.'),
    ],
  },
  forecourt: {
    key: 'forecourt',
    label: 'Forecourt and cloister',
    help: 'The approach to the doors, and an enclosed garden beside the church.',
    options: [
      o('none', 'None', 0, 4, 'The doors open onto the street.'),
      o('plaza', 'A plaza', 2_000_000, 6, 'A paved plaza before the doors where crowds gather after Mass.'),
      o('atrium', 'An atrium', 6_000_000, 8, 'A colonnaded court with a fountain before the doors, as at the early Roman basilicas.', ['romanesque', 'byzantine', 'renaissance', 'neoclassical', 'baroque', 'modern']),
      o('cloister', 'A cloister', 8_000_000, 9, 'A garden enclosed by arcaded walks beside the church, for quiet and processions.', ['gothic', 'romanesque', 'mission']),
    ],
  },
  towers: {
    key: 'towers',
    label: 'Towers',
    help: 'Towers carry the bells and mark the cathedral on the skyline.',
    options: [
      o('twin', 'Twin towers', 14_000_000, 9, 'Two towers framing the main doors, the classic cathedral front.', ['gothic', 'romanesque', 'baroque', 'neoclassical', 'mission']),
      o('single', 'A single tower', 7_000_000, 7, 'One great tower over the main entrance.', ['gothic', 'romanesque', 'mission', 'modern']),
      o('spire', 'A central spire', 6_000_000, 8, 'A slender spire rising over the crossing.', ['gothic']),
      o('dome', 'A great dome', 12_000_000, 9, 'A dome on a drum over the crossing, seen for miles.', ['renaissance', 'baroque', 'neoclassical', 'byzantine']),
      o('campanile', 'A campanile', 6_000_000, 7, 'A free-standing bell tower beside the church, as in Italy.', ['romanesque', 'byzantine', 'renaissance', 'modern']),
      o('none', 'No towers', 0, 4, 'The bells, if any, hang in a simple frame.', ['modern', 'mission']),
    ],
  },
  material: {
    key: 'material',
    label: 'Walls',
    help: 'What the walls are built of. Stone lasts for centuries; it also costs the most.',
    options: [
      o('limestone', 'Limestone', 1.1, 8, 'Pale, finely cut stone, the material of many great cathedrals.', ['gothic', 'romanesque', 'renaissance', 'baroque', 'neoclassical']),
      o('sandstone', 'Sandstone', 1.05, 7, 'Warm, golden-brown stone.', ['gothic', 'romanesque', 'mission']),
      o('granite', 'Granite', 1.25, 8, 'Hard, grey, and nearly everlasting.', ['gothic', 'romanesque', 'neoclassical']),
      o('marble', 'Marble', 1.5, 9, 'White marble, gleaming and costly.', ['renaissance', 'baroque', 'neoclassical', 'byzantine']),
      o('brick', 'Brick', 0.9, 6, 'Red brick, with stone trim.', ['romanesque', 'gothic', 'byzantine', 'modern']),
      o('stucco', 'Stucco', 0.8, 5, 'Smooth white plaster over masonry.', ['mission', 'baroque', 'byzantine']),
      o('concrete', 'Architectural concrete', 0.85, 6, 'Fine concrete, cast in bold forms.', ['modern']),
    ],
  },
  roof: {
    key: 'roof',
    label: 'Roof',
    help: 'The roof, and the caps of the towers, spires, and dome.',
    options: [
      o('slate', 'Slate', 1.0, 7, 'Dark grey slate, durable and traditional.', ['gothic', 'romanesque', 'neoclassical']),
      o('copper', 'Copper', 1.3, 8, 'Bright copper when new, weathering over twenty years or so to a green patina.', ['gothic', 'baroque', 'renaissance', 'neoclassical', 'modern', 'byzantine']),
      o('tile', 'Red clay tile', 0.9, 7, 'Terracotta tile, warm and southern.', ['mission', 'romanesque', 'renaissance', 'byzantine']),
      o('lead', 'Lead', 1.2, 7, 'Grey lead, as on many European cathedrals and domes.', ['gothic', 'baroque', 'renaissance', 'byzantine']),
    ],
  },
  rose: {
    key: 'rose',
    label: 'Rose window',
    help: 'A great round window of stained glass over the main doors.',
    options: [
      o('yes', 'A rose window', 1_500_000, 9, 'A round window of tracery and stained glass, glowing in the evening sun.', ['gothic', 'romanesque']),
      o('no', 'No rose window', 0, 6, 'A plainer facade.', ALL),
    ],
  },
  portal: {
    key: 'portal',
    label: 'Doors and sculpture',
    help: 'The main doors, and the carving over them (the tympanum).',
    options: [
      o('plain', 'Plain doors', 300_000, 5, 'Fine wooden doors without carving above.', ALL),
      o('simple', 'Carved tympanum', 1_000_000, 7, 'A carved relief of Christ in glory over the central door.', ['gothic', 'romanesque', 'renaissance', 'baroque', 'neoclassical', 'byzantine', 'mission']),
      o('rich', 'Sculpted portals', 4_000_000, 9, 'All three doorways framed with figures of saints, prophets, and the Last Judgment.', ['gothic', 'romanesque', 'baroque']),
    ],
  },
  statues: {
    key: 'statues',
    label: 'Statues on the facade',
    help: 'Figures of saints in niches across the front.',
    options: [
      o('none', 'None', 0, 5, 'No statues.', ALL),
      o('few', 'A few', 800_000, 7, 'The patron saints of the cathedral and archdiocese.', ['gothic', 'romanesque', 'renaissance', 'baroque', 'neoclassical', 'mission']),
      o('many', 'A gallery of saints', 3_000_000, 8, 'A row of apostles and saints across the facade.', ['gothic', 'baroque', 'renaissance']),
    ],
  },
};

/** Choices that do not exist in some styles at all. They are hidden when such a style is chosen. */
const EXCLUDES: Partial<Record<CathedralKey, Record<string, CathedralStyle[]>>> = {
  rose: { yes: ['baroque', 'neoclassical', 'modern', 'mission'] },
  plan: {
    fan: ['gothic', 'romanesque', 'renaissance', 'baroque', 'neoclassical', 'mission', 'byzantine'],
    centralized: ['gothic', 'mission'],
  },
  towers: { spire: ['byzantine', 'mission', 'neoclassical'], dome: ['mission'] },
  portal: { rich: ['modern', 'mission'] },
  statues: { many: ['modern'] },
  ceiling: { rib: ['byzantine', 'renaissance', 'baroque', 'neoclassical', 'mission', 'modern'], painted: ['modern'] },
  canopy: { baldacchino: ['modern'] },
  reredos: { screen: ['modern', 'neoclassical'], retablo: ['modern'] },
  crucifix: { rood: ['modern', 'baroque', 'neoclassical'] },
  floor: { cosmati: ['modern'] },
  confessionals: { carved: ['modern'] },
  fontPlace: { separate: ['modern', 'mission'] },
  chapels: { chevet: ['renaissance', 'baroque', 'neoclassical', 'mission', 'byzantine', 'modern'] },
};
for (const [key, byId] of Object.entries(EXCLUDES)) {
  for (const opt of CATHEDRAL_SLOTS[key as CathedralKey].options) {
    if (byId![opt.id]) opt.excludes = byId![opt.id];
  }
}

/** Whether a list applies to the design at all (the rose window's subject only with a rose window, and so on). */
export function slotShown(key: CathedralKey, d: CathedralDesign): boolean {
  const slot = CATHEDRAL_SLOTS[key];
  return !slot.showIf || slot.showIf(d);
}

/** The options a style allows in a list. */
export function allowedIn(key: CathedralKey, style: string): CathedralOption[] {
  return CATHEDRAL_SLOTS[key].options.filter((o) => !o.excludes?.includes(style as CathedralStyle));
}

/** The title of the cathedral. A church's title must be the Most Holy Trinity; Our Lord Jesus Christ, by a mystery of his life or a title already used in the liturgy; the Holy Spirit; the Blessed Virgin Mary, likewise; the holy angels; or a saint in the Roman Martyrology. A Blessed needs an indult from the Holy See. It cannot be changed after dedication (c. 1218; Rite of Dedication of a Church, ch. 2, 4). */
export const TITLES: { id: string; name: string; group: string }[] = [
  { id: 'trinity', name: 'the Most Holy Trinity', group: 'The Holy Trinity' },
  { id: 'christ-king', name: 'Christ the King', group: 'Our Lord Jesus Christ' },
  { id: 'sacred-heart', name: 'the Sacred Heart', group: 'Our Lord Jesus Christ' },
  { id: 'holy-name', name: 'the Holy Name of Jesus', group: 'Our Lord Jesus Christ' },
  { id: 'holy-cross', name: 'the Holy Cross', group: 'Our Lord Jesus Christ' },
  { id: 'transfiguration', name: 'the Transfiguration', group: 'Our Lord Jesus Christ' },
  { id: 'redeemer', name: 'the Most Holy Redeemer', group: 'Our Lord Jesus Christ' },
  { id: 'blessed-sacrament', name: 'the Blessed Sacrament', group: 'Our Lord Jesus Christ' },
  { id: 'holy-family', name: 'the Holy Family', group: 'Our Lord Jesus Christ' },
  { id: 'holy-spirit', name: 'the Holy Spirit', group: 'The Holy Spirit' },
  { id: 'immaculate-conception', name: 'the Immaculate Conception', group: 'The Blessed Virgin Mary' },
  { id: 'assumption', name: 'the Assumption', group: 'The Blessed Virgin Mary' },
  { id: 'mother-of-god', name: 'Mary, Mother of God', group: 'The Blessed Virgin Mary' },
  { id: 'guadalupe', name: 'Our Lady of Guadalupe', group: 'The Blessed Virgin Mary' },
  { id: 'our-lady-queen', name: 'Mary Our Queen', group: 'The Blessed Virgin Mary' },
  { id: 'star-of-the-sea', name: 'Our Lady, Star of the Sea', group: 'The Blessed Virgin Mary' },
  { id: 'st-michael', name: 'Saint Michael the Archangel', group: 'The Holy Angels' },
  { id: 'holy-angels', name: 'the Holy Angels', group: 'The Holy Angels' },
  { id: 'st-clare', name: 'Saint Clare', group: 'Saints' },
  { id: 'st-joseph', name: 'Saint Joseph', group: 'Saints' },
  { id: 'sts-peter-paul', name: 'Saints Peter and Paul', group: 'Saints' },
  { id: 'st-john-baptist', name: 'Saint John the Baptist', group: 'Saints' },
  { id: 'st-patrick', name: 'Saint Patrick', group: 'Saints' },
  { id: 'st-francis', name: 'Saint Francis of Assisi', group: 'Saints' },
  { id: 'st-james', name: 'Saint James', group: 'Saints' },
];

export const NAMINGS: { id: string; label: string; note: string }[] = [
  { id: 'cathedral', label: 'Cathedral of …', note: 'The usual form in the United States.' },
  { id: 'metropolitan', label: 'Metropolitan Cathedral of …', note: 'Marks it as the cathedral of the archdiocese at the head of the province.' },
  { id: 'archcathedral', label: 'Archcathedral of …', note: 'Used for archdiocesan cathedrals in some countries, such as Poland; rare in the United States.' },
];

/** A new design starts from the cheapest choice in every list (the first, if two cost the same). */
export const DEFAULT_CATHEDRAL: CathedralDesign = {
  title: 'immaculate-conception',
  naming: 'cathedral',
  ...(Object.fromEntries(
    (Object.keys(CATHEDRAL_SLOTS) as CathedralKey[]).map((k) => [
      k,
      CATHEDRAL_SLOTS[k].options.reduce((a, b) => (b.cost < a.cost ? b : a)).id,
    ]),
  ) as Record<CathedralKey, string>),
};
