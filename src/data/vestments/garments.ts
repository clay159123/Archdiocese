import type { GarmentDef, GarmentId } from '../../types';

// Vestments of the Roman Rite (Ordinary Form). Sources: General Instruction of the Roman Missal
// (GIRM) 335-347; Ceremonial of Bishops (CE) 56-62. Vesting prayers are the traditional prayers of
// the Missale Romanum in a common English translation; in the current Missal they may be said but
// are not required.

export const PRAYER_SOURCE = 'Traditional vesting prayer (Missale Romanum); optional in the current Missal';

export const GARMENTS: Record<GarmentId, GarmentDef> = {
  fascia: {
    id: 'fascia',
    name: 'Sash (fascia)',
    description: 'A broad silk sash worn around the waist over the cassock, with fringed ends hanging at the left. Violet for bishops and for Monsignors.',
    source: 'Ut sive sollicite (1969)',
  },
  surplice: {
    id: 'surplice',
    name: 'Surplice',
    description: 'A white tunic with wide sleeves, reaching to the knee or below, worn over the cassock by clergy and servers in choir and for sacraments outside Mass.',
    source: 'GIRM 339',
  },
  rochet: {
    id: 'rochet',
    name: 'Rochet',
    description: 'A white linen tunic with narrow sleeves, often trimmed with lace, proper to bishops and certain prelates in choir dress.',
    source: 'CE 1199',
  },
  mozzetta: {
    id: 'mozzetta',
    name: 'Mozzetta',
    description: 'A short cape reaching the elbows, buttoned in front. A bishop wears the violet mozzetta over the rochet within his own diocese.',
    source: 'CE 1199; Ut sive sollicite (1969)',
  },
  biretta: {
    id: 'biretta',
    name: 'Biretta',
    description: 'A square cap with three ridges and a tuft, worn by clergy in choir: violet for a bishop, black for priests and deacons.',
    source: 'Ut sive sollicite (1969); CE 1199',
  },
  cassock: {
    id: 'cassock',
    name: 'Cassock',
    description:
      'The ankle-length garment of clerics. Not itself a liturgical vestment; customarily worn beneath the alb. Its color and piping show rank: black for deacons and priests; black with amaranth-red piping for bishops.',
    source: 'Ut sive sollicite (1969); c. 284',
  },
  amice: {
    id: 'amice',
    name: 'Amice',
    description:
      'A rectangle of white linen worn around the neck and shoulders. Required when the alb does not completely cover the ordinary clothing at the neck.',
    meaning: 'The helmet of salvation (Eph 6:17).',
    prayer: 'Place, O Lord, on my head the helmet of salvation, that I may overcome the assaults of the devil.',
    source: 'GIRM 336',
  },
  alb: {
    id: 'alb',
    name: 'Alb',
    description:
      'The long white tunic common to all ordained and instituted ministers. It recalls the white garment received at Baptism.',
    meaning: 'Purity of soul; the baptismal garment.',
    prayer:
      'Purify me, O Lord, and cleanse my heart; that, being made white in the Blood of the Lamb, I may come to eternal joy.',
    source: 'GIRM 336',
  },
  cincture: {
    id: 'cincture',
    name: 'Cincture',
    description:
      'A cord tied around the waist to gather the alb, unless the alb is made to fit without one. Usually white, sometimes in the color of the day.',
    meaning: 'Chastity and self-restraint.',
    prayer:
      'Gird me, O Lord, with the cincture of purity, and quench in my loins the fire of concupiscence; that the virtue of continence and chastity may abide in me.',
    source: 'GIRM 336',
  },
  'pectoral-cross': {
    id: 'pectoral-cross',
    name: 'Pectoral Cross',
    description:
      'The cross worn on the breast by a bishop. At Mass it is worn under the chasuble (and dalmatic), not over it.',
    source: 'CE 61',
  },
  stole: {
    id: 'stole',
    name: 'Stole',
    description:
      'The sign of ordained ministry, in the color of the day. A priest or bishop wears it around the neck, hanging down in front. A deacon wears it over his left shoulder, drawn across the chest to the right side, where it is fastened.',
    meaning: 'The robe of immortality lost by our first parents.',
    prayer:
      'Restore to me, O Lord, the stole of immortality, which I lost through the transgression of my first parents; and, unworthy as I am to approach Thy sacred mysteries, may I nevertheless gain eternal joy.',
    source: 'GIRM 340',
  },
  dalmatic: {
    id: 'dalmatic',
    name: 'Dalmatic',
    description:
      'The proper vestment of the deacon, a tunic with sleeves, in the color of the day. It may be omitted out of necessity or a lesser degree of solemnity. A bishop may wear one under his chasuble at more solemn celebrations.',
    meaning: 'Joy and justice; the deacon’s service.',
    source: 'GIRM 338; CE 56',
  },
  chasuble: {
    id: 'chasuble',
    name: 'Chasuble',
    description:
      'The vestment proper to the priest celebrant at Mass, worn over the alb and stole, in the color of the day.',
    meaning: 'Charity, and the yoke of Christ.',
    prayer:
      'O Lord, who hast said, “My yoke is sweet and My burden light,” grant that I may so carry it as to merit Thy grace.',
    source: 'GIRM 337',
  },
  pallium: {
    id: 'pallium',
    name: 'Pallium',
    description:
      'A band of white lamb’s wool with black crosses, worn over the chasuble by a metropolitan archbishop within his own ecclesiastical province. It is blessed by the Pope on June 29 and placed on the new archbishop in his archdiocese.',
    meaning: 'Communion with the Successor of Peter; the shepherd carrying the lost sheep.',
    source: 'CE 62; Pontificale Romanum',
  },
  zucchetto: {
    id: 'zucchetto',
    name: 'Zucchetto',
    description:
      'The skullcap. A bishop’s is violet. At Mass he wears it under the mitre, removing it from the Preface until after Communion.',
    source: 'Ut sive sollicite (1969); CE',
  },
  mitre: {
    id: 'mitre',
    name: 'Mitre',
    description:
      'The bishop’s liturgical headdress. Only one mitre is used in a given celebration, simple or ornate according to the character of the celebration.',
    meaning: 'The helmet of salvation; the two horns recall the two Testaments.',
    source: 'CE 60',
  },
  crosier: {
    id: 'crosier',
    name: 'Crosier',
    description:
      'The pastoral staff, the sign of the bishop’s office as shepherd. He uses it within his own territory, or elsewhere with the local bishop’s consent.',
    source: 'CE 59',
  },
  ring: {
    id: 'ring',
    name: 'Episcopal Ring',
    description: 'The sign of the bishop’s fidelity to, and nuptial bond with, the Church, his bride. Always worn.',
    source: 'CE 58',
  },
  cope: {
    id: 'cope',
    name: 'Cope',
    description:
      'A long semicircular cloak, open in front and fastened across the chest with a clasp (morse), with a hood or shield at the back. Worn by the priest in processions and other sacred actions, at solemn Lauds and Vespers, and at Benediction; the bishop wears it at Vespers with mitre and crosier.',
    meaning: 'Originally a rain cloak (pluviale) for outdoor processions; a vestment of solemnity outside Mass.',
    source: 'GIRM 341; General Instruction of the Liturgy of the Hours 255; Ceremonial of Bishops 66, 192',
  },
  'humeral-veil': {
    id: 'humeral-veil',
    name: 'Humeral veil',
    description:
      'A long white shawl worn over the shoulders. At Benediction the priest or deacon holds the monstrance through its ends, so his hands do not touch it.',
    meaning: 'It is Christ in the Blessed Sacrament who blesses, not the minister.',
    source: 'Holy Communion and Worship of the Eucharist outside Mass 92; c. 943',
  },
};
