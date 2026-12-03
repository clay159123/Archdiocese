import type { CathedralDesign, CathedralOption, CathedralSlot, CathedralStyle } from './options';

// Windows, chapels, and the furnishings of devotion and the sacraments. Sources: Sacrosanctum Concilium (SC)
// 122-125; General Instruction of the Roman Missal (GIRM) 318; Code of Canon Law (c.) 858, 964; Christian
// Initiation, General Introduction (CI) 18-25; Enchiridion of Indulgences (1999), grant 13; Built of Living
// Stones (BLS, USCCB 2000).
// rule: LAW (required, or the only permitted form), CUSTOM (traditional, optional), US (United States practice).

export type WindowsKey =
  | 'glass'
  | 'aisleWindows'
  | 'clerestory'
  | 'eastWindow'
  | 'roseSubject'
  | 'marian'
  | 'shrines'
  | 'statuary'
  | 'stations'
  | 'font'
  | 'fontPlace'
  | 'ambry'
  | 'confessionals';

const o = (
  id: string, label: string, cost: number, beauty: number, description: string, rule: 'LAW' | 'CUSTOM' | 'US', suits?: CathedralStyle[], note?: string,
): CathedralOption => ({ id, label, cost, beauty, description, rule, suits, note });

const TRADITIONAL: CathedralStyle[] = ['gothic', 'romanesque', 'renaissance', 'baroque', 'neoclassical', 'mission', 'byzantine'];

/** Glass and window subjects are priced for a cathedral of 1,500 seats and scale with the building. */
export const GLASS_SCALED: WindowsKey[] = ['glass', 'aisleWindows', 'clerestory'];

export const WINDOWS_SLOTS: Record<WindowsKey, CathedralSlot> = {
  glass: {
    key: 'glass',
    label: 'Stained glass',
    help: 'How the windows are made. The subjects of each set of windows are chosen below. Whatever the glass, sacred art should be worthy and serve the liturgy (SC 122-124).',
    options: [
      o('tinted', 'Colored glass in patterns', 1_500_000, 5, 'Machine-made colored glass in leaded patterns, with the subjects shown as simple symbols rather than painted figures.', 'CUSTOM'),
      o('painted', 'Painted glass from a church studio', 5_000_000, 7, 'Figures painted on glass and fired, set in lead by an established church studio.', 'CUSTOM'),
      o('dalle', 'Dalle de verre', 6_000_000, 7, 'Thick slabs of colored glass, chipped so they sparkle, set in concrete: the glass of the 20th century.', 'CUSTOM', ['modern', 'mission']),
      o('antique', 'Mouth-blown antique glass', 10_000_000, 9, 'Hand-blown glass of uneven thickness, deep in color, painted and leaded as in the Middle Ages.', 'CUSTOM', TRADITIONAL),
      o('master', 'A master studio', 18_000_000, 10, 'A renowned studio designs every window as one program: antique glass, fine painting, borders touched with silver stain and gold.', 'CUSTOM', TRADITIONAL),
    ],
  },
  aisleWindows: {
    key: 'aisleWindows',
    label: 'Windows of the aisles',
    help: 'The low windows along the aisles, where people see them close up. Traditionally they teach: a story told window by window.',
    options: [
      o('geometric', 'Patterns, no subjects', 0, 5, 'Colored patterns without figures.', 'CUSTOM', ['modern', 'neoclassical']),
      o('saints', 'Saints of the Americas', 300_000, 7, 'Saint Juan Diego, Saint Kateri Tekakwitha, Saint Rose of Lima, Saint Elizabeth Ann Seton, Saint Frances Cabrini, Saint Junípero Serra, and others.', 'CUSTOM'),
      o('rosary', 'The Mysteries of the Rosary', 300_000, 8, 'The twenty mysteries, Joyful, Luminous, Sorrowful, and Glorious, one window each.', 'CUSTOM'),
      o('life', 'The life of Christ', 400_000, 8, 'From the Annunciation to the Ascension, in medallions to be read from the bottom up.', 'CUSTOM'),
      o('typology', 'The Old Testament and the New', 500_000, 9, 'Each window pairs a scene of the Old Testament with the one it foreshadows: the sacrifice of Isaac with the Crucifixion, Jonah with the Resurrection.', 'CUSTOM', ['gothic', 'romanesque']),
    ],
  },
  clerestory: {
    key: 'clerestory',
    label: 'High windows (clerestory)',
    help: 'The windows high in the walls of the nave, seen from far below: large single figures read best.',
    options: [
      o('grisaille', 'Grisaille', 0, 5, 'Pale grey-white glass with painted leaves and a colored border, letting in the most light.', 'CUSTOM'),
      o('apostles', 'Apostles and prophets', 250_000, 8, 'The prophets on one side and the apostles on the other, each standing tall under a canopy.', 'CUSTOM', TRADITIONAL),
      o('doctors', 'Doctors of the Church', 250_000, 8, 'Saint Augustine, Saint Thomas Aquinas, Saint Teresa of Ávila, Saint Thérèse, and the other Doctors.', 'CUSTOM', TRADITIONAL),
      o('angels', 'The nine choirs of angels', 300_000, 8, 'Seraphim, cherubim, thrones, dominions, virtues, powers, principalities, archangels, and angels.', 'CUSTOM'),
    ],
  },
  eastWindow: {
    key: 'eastWindow',
    label: 'Window over the sanctuary',
    help: 'The great window above or behind the altar, the first thing seen on entering.',
    options: [
      o('light', 'Light and color', 0, 6, 'An abstract window of light, deepening toward the altar.', 'CUSTOM', ['modern']),
      o('crucifixion', 'The Crucifixion', 200_000, 8, 'Christ on the Cross between Mary and Saint John.', 'CUSTOM'),
      o('titular', 'The cathedral’s title', 200_000, 8, 'The mystery or saint the cathedral is named for.', 'CUSTOM'),
      o('pentecost', 'Pentecost', 200_000, 8, 'The Holy Spirit descending as a dove and tongues of fire on Mary and the apostles.', 'CUSTOM'),
      o('majesty', 'Christ in Majesty', 250_000, 9, 'Christ enthroned in glory, surrounded by the symbols of the four evangelists.', 'CUSTOM', TRADITIONAL),
    ],
  },
  roseSubject: {
    key: 'roseSubject',
    label: 'The rose window',
    help: 'The subject of the rose window over the main doors. At Chartres the west rose shows the Last Judgment, seen as the faithful leave.',
    showIf: (d) => d.rose === 'yes',
    options: [
      o('geometric', 'Tracery and color', 0, 6, 'Petals of color without figures.', 'CUSTOM'),
      o('virgin', 'The Virgin and Child', 150_000, 9, 'Our Lady with the Child at the center, prophets and kings in the petals.', 'CUSTOM'),
      o('creation', 'The days of Creation', 150_000, 8, 'God the Creator at the center and the works of the six days around him.', 'CUSTOM'),
      o('judgment', 'The Last Judgment', 200_000, 9, 'Christ the Judge at the center, the dead rising and the angels with the instruments of the Passion around him.', 'CUSTOM'),
      o('majesty', 'Christ and the elders', 200_000, 9, 'Christ in glory with the twenty-four elders of the Apocalypse.', 'CUSTOM'),
    ],
  },
  marian: {
    key: 'marian',
    label: 'Lady Chapel or Marian shrine',
    help: 'Every Catholic church has a place to honor the Mother of God. With chapels on the plan, it is the Lady Chapel; without them, a shrine in the nave.',
    options: [
      o('immaculate', 'The Immaculate Conception', 100_000, 8, 'Our Lady standing on the crescent moon, crowned with twelve stars: patroness of the United States.', 'CUSTOM'),
      o('perpetual', 'Our Lady of Perpetual Help', 100_000, 7, 'A copy of the Byzantine icon kept in Rome, with its novena.', 'CUSTOM', ['byzantine', 'romanesque', 'modern', 'renaissance']),
      o('rosary', 'Our Lady of the Rosary', 120_000, 8, 'Our Lady holding the Child and the rosary.', 'CUSTOM'),
      o('guadalupe', 'Our Lady of Guadalupe', 150_000, 9, 'A copy of the image on Saint Juan Diego’s tilma, surrounded by rays: patroness of the Americas.', 'CUSTOM', ['mission', 'baroque', 'modern', 'romanesque', 'gothic', 'renaissance', 'neoclassical']),
      o('sorrows', 'Our Lady of Sorrows', 300_000, 9, 'A Pietà: Mary holding her Son taken down from the Cross.', 'CUSTOM', TRADITIONAL),
    ],
  },
  shrines: {
    key: 'shrines',
    label: 'Other chapels and shrines',
    help: 'The other devotions of the cathedral, in its side chapels or, without them, at shrines along the aisles.',
    options: [
      o('joseph', 'Saint Joseph and the Sacred Heart', 150_000, 7, 'The two shrines found in almost every American church.', 'CUSTOM'),
      o('mercy', 'Divine Mercy and Saint Joseph', 150_000, 7, 'The image of the Divine Mercy given to Saint Faustina, and Saint Joseph.', 'CUSTOM'),
      o('americas', 'Saints of the Americas', 250_000, 8, 'Shrines to the saints of this continent, for the peoples of the archdiocese.', 'CUSTOM'),
      o('local', 'The archdiocese’s own', 300_000, 8, 'Its patron, its first missionaries and martyrs, and a book of the names of its dead priests.', 'CUSTOM'),
      o('souls', 'A chapel of the Holy Souls', 350_000, 8, 'A chapel for prayer for the dead, with a book of names, beside the entrance to the crypt.', 'CUSTOM'),
    ],
  },
  statuary: {
    key: 'statuary',
    label: 'Statues and images',
    help: 'Images of the saints are kept in churches, but in moderate number and in right order, so that they do not draw attention from the liturgy or encourage questionable devotion (SC 125; GIRM 318).',
    options: [
      o('plaster', 'Painted plaster', 80_000, 5, 'Statues from a church-goods catalog, painted in soft colors.', 'CUSTOM'),
      o('icons', 'Painted icons', 300_000, 8, 'Icons written in egg tempera and gold leaf instead of statues.', 'CUSTOM', ['byzantine', 'modern', 'romanesque']),
      o('wood', 'Carved and painted wood', 400_000, 8, 'Statues carved in linden wood and painted, from the workshops of the Val Gardena.', 'CUSTOM', ['gothic', 'romanesque', 'baroque', 'mission', 'renaissance']),
      o('bronze', 'Bronze', 700_000, 8, 'Cast bronze, dark with gilded highlights.', 'CUSTOM', ['modern', 'neoclassical', 'gothic', 'renaissance']),
      o('marble', 'Carrara marble', 900_000, 9, 'White marble carved in Italy.', 'CUSTOM', ['renaissance', 'baroque', 'neoclassical', 'gothic']),
    ],
  },
  stations: {
    key: 'stations',
    label: 'Stations of the Cross',
    help: 'Fourteen stations along the walls, for the Way of the Cross. The indulgence is gained at stations lawfully erected, and what makes a station is its wooden cross; the pictures are only aids (Enchiridion of Indulgences, grant 13).',
    options: [
      o('crosses', 'Fourteen wooden crosses', 15_000, 5, 'Fourteen plain wooden crosses, numbered: all the law requires.', 'LAW', ['modern', 'mission']),
      o('plaster', 'Painted plaster reliefs', 60_000, 6, 'Catalog reliefs, each under its cross.', 'LAW'),
      o('paintings', 'Painted panels', 150_000, 7, 'Fourteen paintings on wood, each under its cross.', 'LAW'),
      o('wood', 'Carved wood reliefs', 250_000, 8, 'Carved and painted reliefs, each under its cross.', 'LAW', ['gothic', 'romanesque', 'baroque', 'mission', 'renaissance']),
      o('bronze', 'Bronze reliefs', 350_000, 8, 'Cast bronze reliefs, each under its cross.', 'LAW', ['modern', 'neoclassical', 'gothic', 'renaissance']),
      o('mosaic', 'Mosaics', 400_000, 9, 'Each station in glass mosaic on a gold ground.', 'LAW', ['byzantine', 'romanesque', 'modern']),
    ],
  },
  font: {
    key: 'font',
    label: 'Baptismal font',
    help: 'Every parish church must have a font (c. 858), and the cathedral, the mother church, above all. It may be fixed and is to be beautiful; it may let water flow; the American bishops ask that it allow the immersion of infants and the pouring of water over adults (CI 21-25; BLS 66-69).',
    options: [
      o('pedestal', 'A basin on a pedestal', 40_000, 5, 'A stone bowl on a pedestal, for baptism by pouring.', 'LAW'),
      o('infant', 'Immersion of infants', 250_000, 7, 'A large octagonal font for immersing infants, with water flowing into a lower basin. Eight sides for the eighth day, the day of the Resurrection.', 'US'),
      o('pool', 'Immersion of adults', 600_000, 9, 'A cruciform pool with steps down into it, fed from an upper basin of flowing water, for the immersion of adults at the Easter Vigil.', 'US'),
    ],
  },
  fontPlace: {
    key: 'fontPlace',
    label: 'Where the font stands',
    help: 'The baptistery may be within the church or apart from it. Where it stands near the entrance, every visitor passes it and can bless himself with the water (CI 25; BLS 69).',
    options: [
      o('entrance', 'By the entrance', 0, 7, 'In the narthex or just inside the main doors.', 'LAW'),
      o('aisle', 'At the head of the center aisle', 0, 7, 'In the nave in line with the altar, so that the way from the font leads to the altar.', 'US', ['modern', 'mission']),
      o('chapel', 'A baptistery chapel', 1_200_000, 8, 'A chapel of its own beside the entrance, reserved for baptism.', 'LAW'),
      o('separate', 'A baptistery building', 4_000_000, 10, 'An eight-sided baptistery standing apart before the church, as at Florence and Pisa.', 'LAW', ['romanesque', 'byzantine', 'renaissance']),
    ],
  },
  ambry: {
    key: 'ambry',
    label: 'Ambry for the holy oils',
    help: 'The oils the archbishop blesses at the Chrism Mass (the oil of catechumens, the oil of the sick, and the sacred chrism) are kept in a secure and worthy ambry, usually near the font (BLS 117-119).',
    options: [
      o('niche', 'A niche with a glass door', 15_000, 5, 'A niche in the wall, locked, with the three vessels visible.', 'US'),
      o('cabinet', 'A carved cabinet', 60_000, 7, 'A carved wooden ambry, its doors painted with the symbols of the oils.', 'US'),
      o('bronze', 'Bronze set in stone', 150_000, 8, 'A bronze ambry set into the wall of the baptistery, the vessels of silver.', 'US'),
    ],
  },
  confessionals: {
    key: 'confessionals',
    label: 'Confessionals',
    help: 'There must always be confessionals with a fixed grille between penitent and confessor, in an open place, for those who wish to use them (c. 964 §2). In the United States a room may also offer the choice to confess face to face.',
    options: [
      o('booths', 'Confessionals with a grille', 120_000, 6, 'Wooden confessionals: the priest in the middle, a penitent on either side behind a grille.', 'LAW'),
      o('rooms', 'Reconciliation rooms', 250_000, 6, 'Rooms with a fixed grille and kneeler, and a chair beside it for those who prefer to confess face to face.', 'US'),
      o('carved', 'Carved confessionals', 500_000, 8, 'Grand carved confessionals along the aisles, as in the churches of Rome.', 'LAW', ['baroque', 'renaissance', 'gothic', 'neoclassical']),
      o('chapel', 'A chapel of reconciliation', 900_000, 8, 'A chapel with confessionals and reconciliation rooms around it, for the crowds of Lent and Advent.', 'US'),
    ],
  },
};

/** Whether a choice applies to the design at all (the rose window's subject, only if there is a rose window). */
export function windowsSlotShown(key: string, d: CathedralDesign): boolean {
  const slot = (WINDOWS_SLOTS as Record<string, CathedralSlot>)[key];
  return !slot?.showIf || slot.showIf(d);
}
