// The suffragan dioceses of each see's ecclesiastical province (9d). San Antonio's are the real dioceses of the
// Province of San Antonio; the other sees' are invented. Every bishop is fictional: no living bishop is portrayed.
// `families`: registered Catholic families, roughly to scale.

export type BishopStyle = 'zealous' | 'steady' | 'lax' | 'ailing';

export interface SuffraganDef {
  id: string;
  name: string;
  families: number;
  bishop: { name: string; age: number; style: BishopStyle };
}

const D = (id: string, name: string, families: number, bishop: string, age: number, style: BishopStyle): SuffraganDef =>
  ({ id, name, families, bishop: { name: bishop, age, style } });

export const PROVINCES: Record<string, SuffraganDef[]> = {
  'san-antonio': [
    D('amarillo', 'Diocese of Amarillo', 14_000, 'Bishop Martin Kessler', 63, 'steady'),
    D('dallas', 'Diocese of Dallas', 160_000, 'Bishop Raymond Cortez', 68, 'zealous'),
    D('el-paso', 'Diocese of El Paso', 120_000, 'Bishop Hugo Serrano', 59, 'steady'),
    D('fort-worth', 'Diocese of Fort Worth', 110_000, 'Bishop Gerald Whitcomb', 72, 'lax'),
    D('laredo', 'Diocese of Laredo', 60_000, 'Bishop Ernesto Villalobos', 74, 'ailing'),
    D('lubbock', 'Diocese of Lubbock', 22_000, 'Bishop Owen McCrae', 55, 'zealous'),
    D('san-angelo', 'Diocese of San Angelo', 18_000, 'Bishop Felix Romero', 66, 'steady'),
  ],
  'port-saint-clare': [
    D('harrowgate', 'Diocese of Harrowgate', 24_000, 'Bishop Alan Pryce', 64, 'steady'),
    D('st-brendans-point', 'Diocese of St. Brendan’s Point', 11_000, 'Bishop Cormac Duffy', 73, 'lax'),
    D('calloway', 'Diocese of Calloway', 17_000, 'Bishop Nathaniel Ives', 57, 'zealous'),
  ],
  kingsbridge: [
    D('ashford', 'Diocese of Ashford', 30_000, 'Bishop Lawrence Hale', 70, 'steady'),
    D('millbrook', 'Diocese of Millbrook', 21_000, 'Bishop Desmond Rourke', 74, 'ailing'),
    D('westerly', 'Diocese of Westerly', 16_000, 'Bishop Paul Fairbanks', 61, 'lax'),
    D('granite-falls', 'Diocese of Granite Falls', 9_000, 'Bishop Simon Albrecht', 52, 'zealous'),
  ],
  'new-bremen': [
    D('prairie-rapids', 'Diocese of Prairie Rapids', 12_000, 'Bishop Walter Brandauer', 67, 'steady'),
    D('linden', 'Diocese of Linden', 8_000, 'Bishop Theodore Kuhn', 75, 'ailing'),
    D('cedar-bend', 'Diocese of Cedar Bend', 10_000, 'Bishop Gregory Lindqvist', 58, 'lax'),
  ],
  'mission-bay': [
    D('san-lucas', 'Diocese of San Lucas', 40_000, 'Bishop Ricardo Montoya', 62, 'zealous'),
    D('redwood-valley', 'Diocese of Redwood Valley', 14_000, 'Bishop Ian Mackay', 71, 'lax'),
    D('harbor-point', 'Diocese of Harbor Point', 26_000, 'Bishop Joseph Tanaka', 66, 'steady'),
    D('sierra-vista', 'Diocese of Sierra Vista', 19_000, 'Bishop Andrés Fuentes', 54, 'steady'),
  ],
};

/** For new bishops: fictional names the Pope may appoint. */
export const NEW_BISHOPS = [
  'Bishop Michael Ferrante', 'Bishop Stephen Oduya', 'Bishop Thomas Reinholt', 'Bishop Daniel Castellanos', 'Bishop Peter Nakashima',
  'Bishop John Mulcahy', 'Bishop Luis Arredondo', 'Bishop Andrew Kowalczyk', 'Bishop Matthew Delacroix', 'Bishop James Okonkwo',
];

export const STYLE_INFO: Record<BishopStyle, { label: string; order: number }> = {
  zealous: { label: 'zealous', order: 75 },
  steady: { label: 'steady', order: 62 },
  lax: { label: 'lax', order: 40 },
  ailing: { label: 'in failing health', order: 50 },
};
