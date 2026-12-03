import type { CathedralOption, CathedralSlot, CathedralStyle } from './options';

// The sanctuary and the interior of the new cathedral. Sources: General Instruction of the Roman Missal
// (GIRM) 295-318; Ceremonial of Bishops (CE) 42-54; Built of Living Stones (USCCB, 2000).
// rule: LAW (required, or the only permitted form), CUSTOM (traditional, optional), US (United States practice).

export type SanctuaryKey =
  | 'altar'
  | 'altarForm'
  | 'relics'
  | 'canopy'
  | 'reredos'
  | 'crucifix'
  | 'candles'
  | 'cathedra'
  | 'cathedraPlace'
  | 'ambo'
  | 'tabernacle'
  | 'rail'
  | 'floor'
  | 'ceiling';

const o = (
  id: string, label: string, cost: number, beauty: number, description: string, rule: 'LAW' | 'CUSTOM' | 'US', suits?: CathedralStyle[], note?: string,
): CathedralOption => ({ id, label, cost, beauty, description, rule, suits, note });

export const SANCTUARY_SLOTS: Record<SanctuaryKey, CathedralSlot> = {
  altar: {
    key: 'altar',
    label: 'Altar',
    help: 'The altar is the center of the church: fixed, so that it can be dedicated, and standing free of the wall, so that the priest can walk around it and celebrate facing the people (GIRM 298-299). By tradition its table is of natural stone; in the United States other worthy, solid materials are permitted (GIRM 301).',
    options: [
      o('wood', 'Hardwood', 120_000, 6, 'A fixed altar of carved hardwood, as the bishops of the United States permit.', 'US', ['modern', 'mission', 'romanesque']),
      o('limestone', 'Limestone', 250_000, 7, 'A solid block of pale limestone.', 'LAW', ['gothic', 'romanesque', 'renaissance', 'neoclassical', 'mission']),
      o('granite', 'Granite', 350_000, 8, 'Polished granite, nearly indestructible.', 'LAW', ['gothic', 'romanesque', 'neoclassical', 'modern']),
      o('marble', 'Marble', 600_000, 9, 'White marble, the traditional stone of altars.', 'LAW', ['renaissance', 'baroque', 'neoclassical', 'byzantine', 'gothic']),
    ],
  },
  altarForm: {
    key: 'altarForm',
    label: 'Form of the altar',
    help: 'The shape of the altar and its carving.',
    options: [
      o('block', 'A simple block', 0, 6, 'A plain table on a solid base.', 'CUSTOM', ['modern', 'mission', 'romanesque']),
      o('columns', 'Table on columns', 150_000, 7, 'The table resting on short columns, after early Christian altars.', 'CUSTOM', ['romanesque', 'byzantine', 'renaissance', 'neoclassical', 'gothic']),
      o('carved', 'Carved front', 300_000, 8, 'The front carved with the Lamb of God and the evangelists.', 'CUSTOM', ['gothic', 'romanesque', 'baroque', 'renaissance']),
      o('sarcophagus', 'Sarcophagus altar', 400_000, 8, 'Curved like an ancient tomb, recalling the martyrs over whose graves the first altars stood.', 'CUSTOM', ['baroque', 'renaissance', 'neoclassical']),
    ],
  },
  relics: {
    key: 'relics',
    label: 'Relics beneath the altar',
    help: 'The tradition of placing relics of saints, even of non-martyrs, beneath the altar is kept, provided they are authentic and of a size that shows they are parts of human bodies. They go under the altar, not in the table (GIRM 302).',
    options: [
      o('none', 'None', 0, 6, 'No relics: an altar may be dedicated without them.', 'CUSTOM'),
      o('martyr', 'Relics of a martyr', 40_000, 8, 'Authenticated relics of a martyr of the early Church, placed beneath the altar at the dedication.', 'CUSTOM'),
      o('patron', 'Relics of the patron saint', 60_000, 9, 'Relics of the cathedral’s or the city’s patron, obtained through the Holy See.', 'CUSTOM'),
    ],
  },
  canopy: {
    key: 'canopy',
    label: 'Canopy over the altar',
    help: 'A baldacchino or ciborium: a canopy on columns marking the altar as the heart of the church. Optional.',
    options: [
      o('none', 'None', 0, 5, 'The altar stands open.', 'CUSTOM'),
      o('suspended', 'Suspended canopy', 400_000, 7, 'A light canopy hanging over the altar from the ceiling.', 'CUSTOM', ['modern', 'mission']),
      o('ciborium', 'Stone ciborium', 1_500_000, 8, 'A canopy of carved stone on four columns, as in the old Roman basilicas.', 'CUSTOM', ['romanesque', 'byzantine', 'gothic', 'renaissance', 'neoclassical']),
      o('baldacchino', 'Bronze baldacchino', 4_000_000, 10, 'A soaring canopy on twisted columns of gilded bronze, after Bernini’s at Saint Peter’s.', 'CUSTOM', ['baroque', 'renaissance']),
    ],
  },
  reredos: {
    key: 'reredos',
    label: 'Behind the altar',
    help: 'What fills the wall of the apse behind the altar and the cathedra.',
    options: [
      o('plain', 'A plain wall', 0, 4, 'The apse wall left bare.', 'CUSTOM', ['modern', 'mission']),
      o('window', 'A great window', 600_000, 8, 'A tall window of stained glass filling the apse with colored light.', 'CUSTOM', ['gothic', 'modern']),
      o('triptych', 'Painted altarpiece', 900_000, 8, 'A painted and gilded altarpiece of three panels.', 'CUSTOM', ['gothic', 'renaissance', 'romanesque']),
      o('mosaic', 'Apse mosaic', 2_000_000, 9, 'The half-dome of the apse covered in gold mosaic: Christ in glory over the saints.', 'CUSTOM', ['byzantine', 'romanesque', 'modern']),
      o('screen', 'Carved reredos', 2_500_000, 9, 'A towering screen of carved stone, tier on tier of saints in niches.', 'CUSTOM', ['gothic', 'romanesque']),
      o('retablo', 'Gilded retablo', 3_000_000, 10, 'A great gilded altarpiece of carved and painted saints, in the Spanish manner.', 'CUSTOM', ['baroque', 'mission']),
    ],
  },
  crucifix: {
    key: 'crucifix',
    label: 'Crucifix',
    help: 'There must be a cross with the figure of Christ crucified on the altar or near it, clearly visible to the people (GIRM 308).',
    options: [
      o('processional', 'Processional cross beside the altar', 20_000, 6, 'The cross carried in the entrance procession, set in a stand beside the altar.', 'LAW'),
      o('altar', 'Standing crucifix on the altar', 40_000, 7, 'A crucifix at the center of the altar, with the candles around it.', 'LAW'),
      o('suspended', 'Suspended crucifix', 150_000, 8, 'A large crucifix hanging above the altar.', 'LAW'),
      o('rood', 'Great rood', 400_000, 9, 'A towering crucifix on a beam across the sanctuary arch, with Mary and Saint John.', 'LAW', ['gothic', 'romanesque']),
    ],
  },
  candles: {
    key: 'candles',
    label: 'Candlesticks',
    help: 'Candles on or near the altar: two at least; four or six on Sundays and holy days; seven when the diocesan bishop celebrates (GIRM 117, 307).',
    options: [
      o('floor', 'Standing candlesticks beside the altar', 30_000, 6, 'Tall candlesticks on the floor around the altar, leaving the table clear.', 'LAW'),
      o('altar', 'Candlesticks on the altar', 50_000, 7, 'Candlesticks on the altar, around the crucifix (the arrangement often seen at papal Masses).', 'LAW'),
      o('gilt', 'Gilt candlesticks on the altar', 180_000, 9, 'Tall gilt-bronze candlesticks on the altar, a matching set of seven.', 'LAW', ['baroque', 'renaissance', 'gothic', 'neoclassical', 'byzantine']),
    ],
  },
  cathedra: {
    key: 'cathedra',
    label: 'The cathedra',
    help: 'Your chair, which makes this church a cathedral: a single chair, fixed, placed where all can see it and where you are seen to preside. It is not to have a canopy, though historic ones are kept (CE 42, 47).',
    options: [
      o('wood', 'Carved wood', 60_000, 6, 'A fine chair of carved wood with your arms.', 'LAW', ['modern', 'mission', 'romanesque', 'gothic']),
      o('stone', 'Carved stone', 180_000, 8, 'A chair of carved stone, raised on steps, like the ancient cathedrae of Rome.', 'LAW', ['romanesque', 'gothic', 'byzantine']),
      o('marble', 'Marble with inlay', 350_000, 9, 'Marble inlaid with colored stone, your arms on the back.', 'LAW', ['renaissance', 'baroque', 'neoclassical', 'byzantine']),
    ],
  },
  cathedraPlace: {
    key: 'cathedraPlace',
    label: 'Where the cathedra stands',
    help: 'The cathedra should show the bishop presiding over the whole assembly (CE 47).',
    options: [
      o('side', 'To one side of the sanctuary', 0, 6, 'On the left of the sanctuary, facing across it.', 'LAW'),
      o('apse', 'At the center of the apse', 0, 8, 'Behind the altar, at the head of the church, as in the ancient basilicas.', 'LAW'),
    ],
  },
  ambo: {
    key: 'ambo',
    label: 'Ambo',
    help: 'The place from which the word of God is proclaimed: fixed, dignified, and so placed that the reader is easily seen and heard (GIRM 309).',
    options: [
      o('wood', 'Wood', 40_000, 6, 'A carved wooden ambo.', 'LAW', ['modern', 'mission', 'gothic', 'romanesque']),
      o('stone', 'Stone', 120_000, 7, 'A stone ambo matching the altar.', 'LAW'),
      o('marble', 'Marble with mosaic', 250_000, 9, 'A raised marble ambo with mosaic panels, as in the old Roman churches.', 'LAW', ['byzantine', 'romanesque', 'renaissance', 'baroque', 'neoclassical']),
    ],
  },
  tabernacle: {
    key: 'tabernacle',
    label: 'Tabernacle',
    help: 'Immovable, solid, opaque, and locked, in a prominent and worthy place: in the sanctuary apart from the altar of celebration, or in a chapel suited to prayer (GIRM 314-315). In cathedrals a chapel separate from the main body of the church is recommended (CE 49). A lamp burns before it always (GIRM 316).',
    options: [
      o('side', 'In the sanctuary, to one side', 60_000, 6, 'On a stone pillar to the right of the sanctuary, with its lamp.', 'LAW'),
      o('center', 'In the sanctuary, behind the altar', 120_000, 7, 'At the center of the apse behind the altar, as in many churches. Then the cathedra stands to the side.', 'LAW', undefined, 'Then the cathedra must stand to one side.'),
      o('chapel', 'In a Blessed Sacrament chapel', 400_000, 9, 'In its own chapel off the sanctuary, a quiet place for prayer, as the Ceremonial recommends for cathedrals.', 'LAW', undefined, 'Recommended for cathedrals (CE 49).'),
    ],
  },
  rail: {
    key: 'rail',
    label: 'Communion rail',
    help: 'A low rail at the edge of the sanctuary, where the faithful may kneel for Communion. Permitted, not required; in the United States the norm is to receive standing, though no one may be refused for kneeling.',
    options: [
      o('none', 'None', 0, 6, 'The sanctuary opens directly onto the nave.', 'US'),
      o('wood', 'Wooden rail', 80_000, 7, 'A carved wooden rail with gates.', 'CUSTOM', ['mission', 'gothic', 'romanesque']),
      o('marble', 'Marble balustrade', 300_000, 8, 'A marble balustrade across the sanctuary.', 'CUSTOM', ['baroque', 'renaissance', 'neoclassical', 'gothic', 'byzantine']),
    ],
  },
  floor: {
    key: 'floor',
    label: 'Floor',
    help: 'The floor of the nave and the sanctuary.',
    options: [
      o('terrazzo', 'Terrazzo', 1_000_000, 5, 'Polished terrazzo, durable and plain.', 'CUSTOM', ['modern', 'mission']),
      o('tile', 'Clay tile', 1_200_000, 6, 'Warm terracotta tile.', 'CUSTOM', ['mission', 'romanesque', 'byzantine']),
      o('stone', 'Stone flags', 2_000_000, 7, 'Large flagstones, worn smooth over the years.', 'CUSTOM', ['gothic', 'romanesque', 'renaissance', 'neoclassical']),
      o('cosmati', 'Inlaid marble (Cosmati)', 4_500_000, 10, 'Geometric patterns of colored marble, as in the medieval Roman basilicas.', 'CUSTOM', ['romanesque', 'byzantine', 'renaissance', 'baroque', 'gothic']),
    ],
  },
  ceiling: {
    key: 'ceiling',
    label: 'Ceiling',
    help: 'The roof seen from inside.',
    options: [
      o('timber', 'Open timber roof', 1_500_000, 6, 'Wooden trusses and beams.', 'CUSTOM', ['mission', 'romanesque', 'modern', 'gothic']),
      o('barrel', 'Coffered barrel vault', 4_000_000, 8, 'A rounded vault of coffered panels.', 'CUSTOM', ['renaissance', 'neoclassical', 'baroque', 'romanesque']),
      o('rib', 'Stone rib vault', 6_000_000, 9, 'Pointed stone vaults on ribs springing from the columns.', 'CUSTOM', ['gothic']),
      o('painted', 'Painted vault', 8_000_000, 10, 'A vault painted with heaven opening above the faithful.', 'CUSTOM', ['baroque', 'renaissance', 'neoclassical']),
      o('mosaic', 'Gold mosaic vault', 9_000_000, 10, 'Vaults and domes covered with gold mosaic.', 'CUSTOM', ['byzantine']),
    ],
  },
};

export const RULE_LABEL: Record<string, string> = { LAW: 'Required', CUSTOM: 'Custom', US: 'US practice' };
