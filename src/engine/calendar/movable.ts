import type { Candidate } from './candidate';
import type { YearContext } from './yearContext';

const GRC = 'General Roman Calendar (Roman Missal, 3rd ed.)';

function lord(id: string, title: string, level: number, color: Candidate['color'], extra: Partial<Candidate> = {}): Candidate {
  return {
    id, title, level, color,
    kind: level <= 4 ? 'SOLEMNITY' : 'FEAST',
    altColors: [], isLord: true, temporal: false, notes: [], source: GRC, ...extra,
  };
}

/** Movable celebrations of one civil year, keyed by day number. */
export function movableCelebrations(ctx: YearContext): Map<number, Candidate[]> {
  const e = ctx.easter;
  const s = ctx.settings;
  const list: [number, Candidate][] = [
    [ctx.epiphany, { ...lord('epiphany', 'The Epiphany of the Lord', 2, 'white'), kind: 'SOLEMNITY' }],
    [ctx.baptism, lord('baptism', 'The Baptism of the Lord', 5, 'white')],
    [ctx.ascension, {
      ...lord('ascension', 'The Ascension of the Lord', 2, 'white'),
      kind: 'SOLEMNITY',
      notes: s.ascensionOnSunday
        ? ['Transferred to the Seventh Sunday of Easter, as in most US ecclesiastical provinces.']
        : [],
    }],
    [e + 50, {
      id: 'mary-mother-church', title: 'The Blessed Virgin Mary, Mother of the Church', kind: 'MEMORIAL',
      level: 10, color: 'white', altColors: [], isLord: false, temporal: false, notes: [],
      source: 'Congregation for Divine Worship, decree of February 11, 2018',
    }],
    [e + 56, lord('trinity', 'The Most Holy Trinity', 3, 'white')],
    [s.corpusChristiOnSunday ? e + 63 : e + 60, lord('corpus-christi', 'The Most Holy Body and Blood of Christ (Corpus Christi)', 3, 'white')],
    [e + 68, lord('sacred-heart', 'The Most Sacred Heart of Jesus', 3, 'white')],
    [e + 69, {
      id: 'immaculate-heart', title: 'The Immaculate Heart of the Blessed Virgin Mary', kind: 'MEMORIAL',
      level: 10, color: 'white', altColors: [], isLord: false, temporal: false,
      notes: [], source: GRC,
    }],
    [ctx.christTheKing, lord('christ-the-king', 'Our Lord Jesus Christ, King of the Universe', 3, 'white')],
    [ctx.holyFamily, lord('holy-family', 'The Holy Family of Jesus, Mary, and Joseph', 5, 'white')],
  ];
  const map = new Map<number, Candidate[]>();
  for (const [n, c] of list) map.set(n, [...(map.get(n) ?? []), c]);
  return map;
}
