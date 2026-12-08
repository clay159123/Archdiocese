import type { Cleric } from '../../types';
import { Head } from '../VestmentFigure';

// A head-and-shoulders portrait in the paper-doll style, in the dress proper to each: the clerical collar, a
// Franciscan habit, a Monsignor's piped cassock, or, for a permanent deacon, ordinary clothes.

const BACKGROUND: Record<string, string> = {
  diocesan: '#e7e0d0',
  religious: '#e8dcc8',
  extern: '#e0e4d4',
  'permanent-deacon': '#dfe4ea',
  'transitional-deacon': '#e7e0d0',
};

function Dress({ c }: { c: Cleric }) {
  const shoulders = 'M62,114 Q64,90 86,84 L100,88 L114,84 Q136,90 138,114 Z';
  if (c.kind === 'religious') {
    // The brown habit and its hood, lying around the shoulders
    return (
      <g>
        <path d={shoulders} fill="#6b4a2e" />
        <path d="M80,86 Q100,100 120,86 Q122,94 116,98 Q100,106 84,98 Q78,94 80,86 Z" fill="#5a3d25" stroke="#3e2a18" strokeWidth="0.6" />
        <path d="M100,98 V114" stroke="#3e2a18" strokeWidth="0.6" />
      </g>
    );
  }
  if (c.kind === 'permanent-deacon') {
    // Most US dioceses direct permanent deacons to wear ordinary clothes: a suit and tie
    return (
      <g>
        <path d={shoulders} fill="#2c3446" />
        <path d="M90,85 L100,104 L110,85 L106,84 L100,88 L94,84 Z" fill="#f4f1ea" />
        <path d="M98,89 L102,89 L103,104 L100,108 L97,104 Z" fill="#7a2a3a" />
        <path d="M90,85 L97,100 M110,85 L103,100" stroke="#1e2432" strokeWidth="1" />
      </g>
    );
  }
  if (c.monsignor) {
    // The black cassock with piping and buttons: amaranth red for a Prelate of Honor (as for a bishop), purple for a
    // Chaplain of His Holiness, the rank given to diocesan priests since 2013.
    const piping = c.monsignorRank === 'prelate' ? '#b0203f' : '#6b2d8a';
    return (
      <g>
        <path d={shoulders} fill="#1d1d22" />
        <path d="M88,84 Q100,90 112,84 L112,87 Q100,93 88,87 Z" fill="#1d1d22" stroke={piping} strokeWidth="0.8" />
        <path d="M100,90 V114" stroke={piping} strokeWidth="0.8" />
        {[95, 101, 107, 113].map((y) => <circle key={y} cx="100" cy={y} r="0.9" fill={piping} />)}
        <rect x="98" y="85.5" width="4" height="2.5" fill="#fff" />
      </g>
    );
  }
  // The clerical shirt and Roman collar
  return (
    <g>
      <path d={shoulders} fill="#1f1f24" />
      <path d="M88,84 Q100,89 112,84 L112,87 Q100,92 88,87 Z" fill="#26262c" stroke="#111" strokeWidth="0.5" />
      <rect x="97.5" y="86" width="5" height="3.2" fill="#fbfbf8" />
    </g>
  );
}

export default function Portrait({ c, size = 64 }: { c: Cleric; size?: number }) {
  return (
    <svg viewBox="62 30 76 84" width={size} height={size * (84 / 76)} className="portrait" role="img" aria-label={`Portrait of ${c.name}`}>
      <rect x="62" y="30" width="76" height="84" rx="6" fill={BACKGROUND[c.kind] ?? '#e7e0d0'} />
      <Head look={c.appearance} />
      <Dress c={c} />
    </svg>
  );
}
