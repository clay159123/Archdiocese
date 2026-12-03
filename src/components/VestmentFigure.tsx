import { useId } from 'react';
import type { GarmentId, LiturgicalColor, MitreKind, VestmentDesign, Vesting } from '../types';
import { DEFAULT_DESIGN } from '../data/vestments/options';

// Layered paper-doll figure, drawn front-on in vesting order. viewBox: 200 x 440 (y from -20).
// Every design choice changes the drawing: cut, fabric texture, orphreys, symbol, embroidery,
// lace, mitre shape, crosier, and so on.

export const FABRIC: Record<LiturgicalColor, string> = {
  white: '#f4eedd',
  red: '#a3191c',
  green: '#2c6a34',
  violet: '#56287d',
  rose: '#d48aa8',
  black: '#1f1f1f',
  gold: '#c9a227',
  none: '#f4eedd',
};

const GOLD = '#d4af37';
const GOLD_DARK = '#8a6d1a';
const SILVER = '#c4c8cc';
const LINEN = '#fbfaf6';
const LINEN_EDGE = '#d6cfbd';
const SKIN = '#e9c6a3';
const BLACK = '#1b1b1b';
const OUTLINE = 'rgba(80, 60, 20, 0.35)';

function trimFor(color: LiturgicalColor): string {
  if (color === 'gold') return '#7d6216';
  if (color === 'white') return '#c99a2e';
  return GOLD;
}

/** Ids for SVG defs, unique per figure on the page. */
type Ids = ReturnType<typeof makeIds>;
function makeIds(uid: string) {
  const base = `vf${uid.replace(/[^a-zA-Z0-9]/g, '')}`;
  return {
    fabric: `${base}-fabric`,
    shade: `${base}-shade`,
    sheen: `${base}-sheen`,
    gold: `${base}-gold`,
    couching: `${base}-couching`,
    lace: `${base}-lace`,
    clip: (name: string) => `${base}-clip-${name}`,
  };
}
const url = (id: string) => `url(#${id})`;

function Defs({ ids, fabric }: { ids: Ids; fabric: string }) {
  return (
    <defs>
      {/* Fabric texture, drawn over the base color. */}
      <pattern id={ids.fabric} width={fabric === 'moire' ? 40 : 22} height={fabric === 'moire' ? 10 : 22} patternUnits="userSpaceOnUse">
        {fabric === 'damask' && (
          <g fill="#fff" fillOpacity="0.13">
            <path d="M11,2 Q15,7 11,11 Q7,7 11,2 Z M11,11 Q15,15 11,20 Q7,15 11,11 Z M2,11 Q7,7 11,11 Q7,15 2,11 Z M20,11 Q15,7 11,11 Q15,15 20,11 Z" />
            <circle cx="0" cy="0" r="2" />
            <circle cx="22" cy="22" r="2" />
            <circle cx="0" cy="22" r="2" />
            <circle cx="22" cy="0" r="2" />
          </g>
        )}
        {fabric === 'brocade' && (
          <g fill={GOLD} fillOpacity="0.55">
            <path d="M11,3 Q14,8 11,10 Q8,8 11,3 Z M7,9 Q11,11 9,15 Q6,13 7,9 Z M15,9 Q11,11 13,15 Q16,13 15,9 Z" />
            <rect x="10.2" y="10" width="1.6" height="9" />
            <circle cx="0" cy="0" r="1.6" />
            <circle cx="22" cy="0" r="1.6" />
            <circle cx="0" cy="22" r="1.6" />
            <circle cx="22" cy="22" r="1.6" />
          </g>
        )}
        {fabric === 'moire' && (
          <path d="M0,5 Q10,0 20,5 T40,5 M0,9 Q10,4 20,9 T40,9" stroke="#fff" strokeOpacity="0.2" strokeWidth="1" fill="none" />
        )}
        {fabric === 'wool' && (
          <g stroke="#000" strokeOpacity="0.1" strokeWidth="0.6">
            <path d="M0,4 L22,4 M0,10 L22,10 M0,16 L22,16 M4,0 L4,22 M15,0 L15,22" />
          </g>
        )}
      </pattern>
      {/* Folds and shading across the body. */}
      <linearGradient id={ids.shade} x1="0" x2="200" y1="0" y2="0" gradientUnits="userSpaceOnUse">
        <stop offset="0.1" stopColor="#000" stopOpacity="0.28" />
        <stop offset="0.35" stopColor="#000" stopOpacity="0" />
        <stop offset="0.65" stopColor="#000" stopOpacity="0" />
        <stop offset="0.9" stopColor="#000" stopOpacity="0.28" />
      </linearGradient>
      {/* A flat, plastic shine for synthetic fabric. */}
      <linearGradient id={ids.sheen} x1="40" x2="160" y1="90" y2="360" gradientUnits="userSpaceOnUse">
        <stop offset="0.3" stopColor="#fff" stopOpacity="0" />
        <stop offset="0.45" stopColor="#fff" stopOpacity="0.32" />
        <stop offset="0.55" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={ids.gold} x1="0" x2="200" y1="0" y2="30" gradientUnits="userSpaceOnUse" spreadMethod="reflect">
        <stop offset="0" stopColor="#f6dc7a" />
        <stop offset="0.05" stopColor="#b8892b" />
        <stop offset="0.1" stopColor="#f2d36b" />
      </linearGradient>
      <pattern id={ids.couching} width="4" height="4" patternUnits="userSpaceOnUse">
        <path d="M0,4 L4,0" stroke={GOLD_DARK} strokeWidth="0.6" />
      </pattern>
      {/* Lace: open-work, so what is underneath shows through. */}
      <pattern id={ids.lace} width="12" height="12" patternUnits="userSpaceOnUse">
        <circle cx="6" cy="6" r="3.6" fill="none" stroke={LINEN} strokeWidth="1.8" />
        <path d="M0,0 L12,12 M12,0 L0,12" stroke={LINEN} strokeWidth="0.9" />
        <circle cx="0" cy="0" r="1.6" fill={LINEN} />
        <circle cx="12" cy="0" r="1.6" fill={LINEN} />
        <circle cx="0" cy="12" r="1.6" fill={LINEN} />
        <circle cx="12" cy="12" r="1.6" fill={LINEN} />
      </pattern>
    </defs>
  );
}

/** A piece of colored fabric: base color, texture, shading, and an edge. */
function Cloth({ d, color, fabric, ids }: { d: string; color: LiturgicalColor; fabric: string; ids: Ids }) {
  return (
    <g>
      <path d={d} fill={FABRIC[color]} />
      {fabric !== 'polyester' && <path d={d} fill={url(ids.fabric)} />}
      <path d={d} fill={url(ids.shade)} opacity={fabric === 'wool' ? 0.6 : 1} />
      {fabric === 'polyester' && <path d={d} fill={url(ids.sheen)} />}
      <path d={d} fill="none" stroke={OUTLINE} />
    </g>
  );
}

/** Embroidered bands. Machine work is flat; appliqué has a cord outline; goldwork is raised and shimmers. */
function Bands({ d, width, color, work, ids }: { d: string; width: number; color: LiturgicalColor; work: string; ids: Ids }) {
  if (!d) return null;
  const trim = trimFor(color);
  if (work === 'goldwork') {
    return (
      <g fill="none" strokeLinejoin="round">
        <path d={d} stroke={GOLD_DARK} strokeWidth={width + 2.5} />
        <path d={d} stroke={url(ids.gold)} strokeWidth={width} />
        <path d={d} stroke={url(ids.couching)} strokeWidth={width} />
        <path d={d} stroke="#fff3c4" strokeOpacity="0.7" strokeWidth="0.8" />
      </g>
    );
  }
  if (work === 'applique') {
    return (
      <g fill="none" strokeLinejoin="round">
        <path d={d} stroke="#4a3608" strokeWidth={width + 2.5} />
        <path d={d} stroke={trim} strokeWidth={width} />
        <path d={d} stroke="#000" strokeOpacity="0.18" strokeWidth={width * 0.35} />
      </g>
    );
  }
  return <path d={d} stroke={trim} strokeWidth={width} fill="none" strokeLinejoin="round" />;
}

function Base() {
  // Clerical shirt, collar, and trousers: what a cleric wears before vesting.
  return (
    <g>
      <path d="M70,200 L130,200 L130,404 L104,404 L100,250 L96,404 L70,404 Z" fill="#26262b" />
      <path d="M72,90 L128,90 L134,206 L66,206 Z" fill="#202024" />
      <path d="M72,94 L58,96 L40,252 L56,256 L74,140 Z M128,94 L142,96 L160,252 L144,256 L126,140 Z" fill="#202024" />
      <path d="M72,94 L74,140 M128,94 L126,140" stroke="#000" strokeOpacity="0.4" />
      <path d="M100,98 L100,200" stroke="#000" strokeOpacity="0.4" />
      <path d="M86,84 Q100,92 114,84 L114,91 Q100,99 86,91 Z" fill="#111" />
      <rect x="97" y="88" width="6" height="6" fill="#fff" />
      <rect x="66" y="198" width="68" height="6" fill="#111" />
    </g>
  );
}

function Cassock({ bishop }: { bishop: boolean }) {
  return (
    <g>
      <path d="M72,92 L128,92 L150,404 L50,404 Z" fill={BLACK} />
      <path d="M72,94 L58,96 L40,252 L56,256 L74,140 Z M128,94 L142,96 L160,252 L144,256 L126,140 Z" fill={BLACK} />
      <path d="M72,94 L74,140 M128,94 L126,140" stroke="#000" />
      <path d="M86,84 Q100,92 114,84 L114,91 Q100,99 86,91 Z" fill={BLACK} />
      <rect x="97" y="88" width="6" height="5" fill="#fff" />
      {bishop ? (
        <g>
          <path d="M86,91 Q100,99 114,91" stroke="#b0183a" strokeWidth="1.5" fill="none" />
          <line x1="100" y1="95" x2="100" y2="404" stroke="#b0183a" strokeWidth="1.5" />
          {Array.from({ length: 31 }, (_, i) => <circle key={i} cx="100" cy={98 + i * 10} r="1.6" fill="#b0183a" />)}
        </g>
      ) : (
        Array.from({ length: 31 }, (_, i) => <circle key={i} cx="100" cy={98 + i * 10} r="1.3" fill="#3a3a3a" />)
      )}
    </g>
  );
}

function Amice({ apparel, color, ids }: { apparel: boolean; color: LiturgicalColor; ids: Ids }) {
  return (
    <g>
      <path d="M80,82 Q100,90 120,82 L126,98 Q100,108 74,98 Z" fill={LINEN} stroke={LINEN_EDGE} />
      {apparel && <Apparel color={color} ids={ids} />}
    </g>
  );
}

/** The amice's embroidered band, which shows as a stiff collar above the chasuble. */
function Apparel({ color, ids }: { color: LiturgicalColor; ids: Ids }) {
  const d = 'M78,80 Q100,90 122,80 L124,89 Q100,100 76,89 Z';
  return (
    <g>
      <path d={d} fill={FABRIC[color]} stroke={GOLD_DARK} strokeWidth="1" />
      <path d={d} fill={url(ids.couching)} opacity="0.5" />
      <path d="M80,84 Q100,94 120,84" stroke={GOLD} strokeWidth="1.4" fill="none" strokeDasharray="3 2" />
    </g>
  );
}

const ALB_BODY = 'M70,90 Q100,98 130,90 L148,398 Q100,404 52,398 Z';
const ALB_SLEEVES = 'M70,92 L57,96 L38,248 L58,254 L74,136 Z M130,92 L143,96 L162,248 L142,254 L126,136 Z';

function Alb({ style, ids }: { style: string; ids: Ids }) {
  const laceTop = style === 'deep-lace' ? 250 : style === 'lace' ? 352 : 999;
  const cuffTop = style === 'deep-lace' ? 196 : style === 'lace' ? 222 : 999;
  const folds =
    style === 'pleated'
      ? Array.from({ length: 13 }, (_, i) => 64 + i * 6).map((x) => `M${100 + (x - 100) * 0.35},104 L${x},396`).join(' ')
      : 'M88,200 L80,396 M112,200 L120,396 M100,210 L100,400';
  return (
    <g>
      <clipPath id={ids.clip('alb-linen')}>
        <rect x="0" y="-20" width="200" height={laceTop + 20} />
      </clipPath>
      <clipPath id={ids.clip('alb-lace')}>
        <rect x="0" y={laceTop} width="200" height="440" />
      </clipPath>
      <clipPath id={ids.clip('sleeve-linen')}>
        <rect x="0" y="-20" width="200" height={cuffTop + 20} />
      </clipPath>
      <clipPath id={ids.clip('sleeve-lace')}>
        <rect x="0" y={cuffTop} width="200" height="440" />
      </clipPath>
      <g clipPath={url(ids.clip('sleeve-linen'))}>
        <path d={ALB_SLEEVES} fill={LINEN} stroke={LINEN_EDGE} />
      </g>
      <g clipPath={url(ids.clip('alb-linen'))}>
        <path d={ALB_BODY} fill={LINEN} stroke={LINEN_EDGE} />
        <path d={folds} stroke={LINEN_EDGE} strokeWidth={style === 'pleated' ? 0.8 : 1} fill="none" />
      </g>
      {laceTop < 999 && (
        <g>
          <g clipPath={url(ids.clip('sleeve-lace'))}>
            <path d={ALB_SLEEVES} fill={url(ids.lace)} />
            <path d={ALB_SLEEVES} fill="none" stroke={LINEN} strokeWidth="1.5" />
          </g>
          <g clipPath={url(ids.clip('alb-lace'))}>
            <path d={ALB_BODY} fill={url(ids.lace)} />
            <path d={ALB_BODY} fill="none" stroke={LINEN} strokeWidth="1.5" />
          </g>
          <path d={`M${52 + (398 - laceTop) * 0.058},${laceTop} L${148 - (398 - laceTop) * 0.058},${laceTop}`} stroke={LINEN} strokeWidth="3" />
          <path d={`M${52 + (398 - laceTop) * 0.058},${laceTop + 2} L${148 - (398 - laceTop) * 0.058},${laceTop + 2}`} stroke={LINEN_EDGE} strokeWidth="0.6" />
        </g>
      )}
    </g>
  );
}

function Cincture({ kind, color }: { kind: string; color: LiturgicalColor }) {
  const cord = kind === 'gold' ? GOLD : kind === 'color' ? FABRIC[color] : '#e8e2d2';
  const edge = kind === 'gold' ? GOLD_DARK : kind === 'color' ? '#00000055' : '#cfc8b6';
  return (
    <g fill="none" strokeLinecap="round">
      <g stroke={edge} strokeWidth="4.5">
        <path d="M66,198 Q100,206 134,198" />
        <path d="M97,203 Q94,250 92,296 M103,203 Q106,250 108,296" />
      </g>
      <g stroke={cord} strokeWidth="3">
        <path d="M66,198 Q100,206 134,198" />
        <path d="M97,203 Q94,250 92,296 M103,203 Q106,250 108,296" />
      </g>
      <path d="M88,298 L86,316 M92,298 L92,318 M96,298 L98,316 M104,298 L102,316 M108,298 L108,318 M112,298 L114,316" stroke={cord} strokeWidth="1.4" />
      <circle cx="92" cy="298" r="4" fill={cord} stroke={edge} />
      <circle cx="108" cy="298" r="4" fill={cord} stroke={edge} />
    </g>
  );
}

function PectoralCross({ kind }: { kind: string }) {
  const metal = kind === 'wood' ? '#7a5230' : kind === 'silver' ? SILVER : GOLD;
  const edge = kind === 'wood' ? '#4a3018' : kind === 'silver' ? '#7d8288' : GOLD_DARK;
  const cord = kind === 'wood' ? '#6b2d8a' : metal;
  return (
    <g>
      <path d="M86,92 Q100,130 114,92" stroke={cord} strokeWidth={kind === 'wood' ? 2 : 1.5} fill="none" />
      <path d="M97,128 h6 v8 h8 v6 h-8 v16 h-6 v-16 h-8 v-6 h8 Z" fill={metal} stroke={edge} strokeWidth="0.8" />
      {kind === 'jeweled' && (
        <g fill="#7b3fa0" stroke="#3d1552" strokeWidth="0.4">
          <circle cx="100" cy="139" r="2.2" />
          <circle cx="100" cy="131" r="1.3" />
          <circle cx="100" cy="152" r="1.3" />
          <circle cx="91.5" cy="139" r="1.3" />
          <circle cx="108.5" cy="139" r="1.3" />
        </g>
      )}
    </g>
  );
}

function Stole({ color, deacon, shape, fabric, ids }: { color: LiturgicalColor; deacon: boolean; shape: string; fabric: string; ids: Ids }) {
  const trim = trimFor(color);
  const spade = shape === 'spade';
  if (deacon) {
    const band = 'M122,88 L136,96 L80,246 L68,238 Z';
    const ends = spade
      ? 'M70,242 L56,290 L77,292 L78,246 Z M78,246 L80,294 L100,290 L84,244 Z'
      : 'M70,242 L62,280 L72,282 L78,246 Z M78,246 L82,284 L92,280 L84,244 Z';
    return (
      <g>
        <Cloth d={`${band} ${ends}`} color={color} fabric={fabric} ids={ids} />
        <path d={band} fill="none" stroke={trim} strokeWidth="1.2" />
        <path d={ends} fill="none" stroke={trim} strokeWidth="1.2" />
        <path d="M100,160 v10 M95,165 h10" stroke={trim} strokeWidth="2" />
        {spade && <path d="M66,272 v10 M61,277 h10 M89,274 v10 M84,279 h10" stroke={trim} strokeWidth="1.8" />}
      </g>
    );
  }
  const d = spade
    ? 'M88,84 L97,86 L96,290 Q99,312 98,336 L76,336 Q78,312 84,290 Z M112,84 L103,86 L104,290 Q101,312 102,336 L124,336 Q122,312 116,290 Z'
    : 'M88,84 L97,86 L95,330 L82,330 Z M112,84 L103,86 L105,330 L118,330 Z';
  const crossY = spade ? 314 : 318;
  return (
    <g>
      <Cloth d={d} color={color} fabric={fabric} ids={ids} />
      <path d={d} fill="none" stroke={trim} strokeWidth="1.2" />
      <path d={`M87.5,${crossY - 7} v14 M81,${crossY} h13 M112.5,${crossY - 7} v14 M106,${crossY} h13`} stroke={trim} strokeWidth="2" />
      {!spade && <path d="M82,330 v6 M86,330 v6 M90,330 v6 M94,330 v6 M106,330 v6 M110,330 v6 M114,330 v6 M118,330 v6" stroke={trim} />}
      {spade && <path d="M77,336 h21 M102,336 h21" stroke={trim} strokeWidth="2" />}
    </g>
  );
}

const DALMATIC: Record<string, { d: string; clavi: string; bars: string; cuffs: string }> = {
  gothic: {
    d: 'M66,90 Q100,98 134,90 L144,340 L56,340 Z M66,92 L34,170 L54,188 L74,128 Z M134,92 L166,170 L146,188 L126,128 Z',
    clavi: 'M82,94 L82,340 M118,94 L118,340',
    bars: 'M78,148 L122,148 M78,290 L122,290',
    cuffs: 'M36,165 L55,182 M164,165 L145,182',
  },
  roman: {
    d: 'M70,90 Q100,98 130,90 L136,300 L64,300 Z M70,92 L48,126 L62,140 L74,118 Z M130,92 L152,126 L138,140 L126,118 Z',
    clavi: 'M82,94 L82,300 M118,94 L118,300',
    bars: 'M78,140 L122,140 M78,268 L122,268',
    cuffs: 'M50,123 L63,136 M150,123 L137,136',
  },
};

function Dalmatic({ color, cut, fabric, work, ids }: { color: LiturgicalColor; cut: string; fabric: string; work: string; ids: Ids }) {
  const s = DALMATIC[cut] ?? DALMATIC.gothic;
  const clip = ids.clip('dalmatic');
  return (
    <g>
      <clipPath id={clip}>
        <path d={s.d} />
      </clipPath>
      <Cloth d={s.d} color={color} fabric={fabric} ids={ids} />
      <g clipPath={url(clip)}>
        <Bands d={`${s.clavi} ${s.bars} ${s.cuffs}`} width={7} color={color} work={work} ids={ids} />
      </g>
      {cut === 'roman' && <path d="M64,300 L66,262 M136,300 L134,262" stroke="#000" strokeOpacity="0.35" />}
    </g>
  );
}

const CHASUBLE: Record<string, string> = {
  gothic: 'M88,82 Q58,84 34,122 Q26,142 30,164 L40,332 Q100,362 160,332 L170,164 Q174,142 166,122 Q142,84 112,82 Z',
  roman: 'M86,84 Q70,86 68,104 L66,176 Q78,198 72,238 L66,334 Q100,344 134,334 L128,238 Q122,198 134,176 L132,104 Q130,86 114,84 Z',
  borromean: 'M86,84 Q58,86 52,110 L52,182 Q62,204 58,244 L56,342 Q100,352 144,342 L142,244 Q138,204 148,182 L148,110 Q142,86 114,84 Z',
  spanish: 'M86,84 Q60,86 56,108 L58,172 Q72,192 64,232 L60,300 Q62,352 100,354 Q138,352 140,300 L136,232 Q128,192 142,172 L144,108 Q140,86 114,84 Z',
  monastic: 'M88,82 Q50,84 24,128 Q14,152 20,184 L32,376 Q100,398 168,376 L180,184 Q186,152 176,128 Q150,84 112,82 Z',
};

const ORPHREY: Record<string, { d: string; width: number }> = {
  'y-cross': { d: 'M64,88 L100,152 L136,88 M100,150 L100,400', width: 11 },
  column: { d: 'M100,80 L100,400', width: 20 },
  'latin-cross': { d: 'M100,80 L100,400 M40,172 L160,172', width: 12 },
  tau: { d: 'M50,100 Q100,116 150,100 M100,108 L100,400', width: 11 },
  none: { d: '', width: 0 },
};

/** Where the symbol sits: on the column, below the orphrey crossing. */
const SYMBOL_Y = 228;

function Symbol({ kind, color, work, ids }: { kind: string; color: LiturgicalColor; work: string; ids: Ids }) {
  if (kind === 'none') return null;
  const ink = work === 'goldwork' ? url(ids.gold) : color === 'gold' ? '#5c470e' : GOLD;
  const edge = work === 'applique' ? '#4a3608' : work === 'goldwork' ? GOLD_DARK : 'none';
  const y = SYMBOL_Y;
  return (
    <g>
      <circle cx="100" cy={y} r="17" fill={FABRIC[color]} stroke={ink} strokeWidth="2" />
      {work !== 'machine' && <circle cx="100" cy={y} r="19" fill="none" stroke={edge} strokeWidth="1" />}
      {kind === 'ihs' && (
        <g>
          <text x="100" y={y + 5} textAnchor="middle" fontFamily="Georgia, serif" fontWeight="bold" fontSize="13" fill={ink} stroke={edge} strokeWidth="0.4">IHS</text>
          <path d={`M100,${y - 14} v7 M97,${y - 11} h6`} stroke={ink} strokeWidth="1.6" />
        </g>
      )}
      {kind === 'chi-rho' && (
        <g stroke={ink} strokeWidth="2.4" fill="none" strokeLinecap="round">
          <path d={`M90,${y - 8} L110,${y + 10} M110,${y - 8} L90,${y + 10}`} />
          <path d={`M100,${y - 12} L100,${y + 13} M100,${y - 12} Q109,${y - 12} 109,${y - 6} Q109,${y} 100,${y}`} />
        </g>
      )}
      {kind === 'cross' && <path d={`M100,${y - 12} v24 M91,${y - 4} h18`} stroke={ink} strokeWidth="3.5" />}
      {kind === 'sacred-heart' && (
        <g>
          <path d={`M100,${y - 13} v8 M96.5,${y - 10} h7`} stroke={ink} strokeWidth="1.6" />
          <path d={`M97,${y - 5} Q100,${y - 11} 103,${y - 5}`} stroke="#e0741e" strokeWidth="2" fill="none" />
          <path
            d={`M100,${y + 12} C86,${y + 2} 87,${y - 6} 94,${y - 5} C97,${y - 5} 100,${y - 2} 100,${y} C100,${y - 2} 103,${y - 5} 106,${y - 5} C113,${y - 6} 114,${y + 2} 100,${y + 12} Z`}
            fill="#b3202a"
            stroke={ink}
            strokeWidth="1"
          />
          <path d={`M90,${y + 1} Q100,${y + 5} 110,${y + 1}`} stroke="#3a5a1a" strokeWidth="1.3" fill="none" strokeDasharray="1.5 1" />
        </g>
      )}
      {kind === 'marian' && (
        <g>
          <path d={`M100,${y - 14} v9 M95,${y - 11} h10 M91,${y - 5} h18`} stroke={ink} strokeWidth="1.6" />
          <text x="100" y={y + 11} textAnchor="middle" fontFamily="Georgia, serif" fontWeight="bold" fontSize="17" fill={ink} stroke={edge} strokeWidth="0.4">M</text>
        </g>
      )}
    </g>
  );
}

function Chasuble({ color, d: design, ids }: { color: LiturgicalColor; d: VestmentDesign; ids: Ids }) {
  const d = CHASUBLE[design.chasubleCut] ?? CHASUBLE.gothic;
  const o = ORPHREY[design.orphrey] ?? ORPHREY['y-cross'];
  const clip = ids.clip('chasuble');
  const full = design.chasubleCut === 'gothic' || design.chasubleCut === 'monastic';
  return (
    <g>
      <clipPath id={clip}>
        <path d={d} />
      </clipPath>
      <Cloth d={d} color={color} fabric={design.fabric} ids={ids} />
      <g clipPath={url(clip)}>
        {full && (
          <path d="M58,170 Q62,260 64,350 M142,170 Q138,260 136,350 M78,190 Q80,280 80,370 M122,190 Q120,280 120,370" stroke="#000" strokeOpacity="0.13" strokeWidth="2" fill="none" />
        )}
        <Bands d={o.d} width={o.width} color={color} work={design.embroidery} ids={ids} />
        <path d={d} fill="none" stroke={trimFor(color)} strokeWidth={design.orphrey === 'none' ? 2 : 4} />
      </g>
      <Symbol kind={design.symbol} color={color} work={design.embroidery} ids={ids} />
    </g>
  );
}

const WOOL = '#f8f6f0';
const WOOL_EDGE = '#cfc9bb';

/** The back of the pallium's ring, resting on the shoulders behind the neck. Drawn beneath the collar and head. */
function PalliumBack() {
  return (
    <g fill="none">
      <path d="M66,94 Q100,72 134,94" stroke={WOOL_EDGE} strokeWidth="8" />
      <path d="M66,94 Q100,72 134,94" stroke={WOOL} strokeWidth="6.5" />
    </g>
  );
}

/** The front of the ring, across the chest, and the pendant hanging down the front (CE 62). */
function Pallium() {
  const cross = (x: number, y: number, s = 4.5) => (
    <path key={`${x}-${y}`} d={`M${x},${y - s} v${2 * s} M${x - s},${y} h${2 * s}`} stroke="#111" strokeWidth="2" />
  );
  return (
    <g>
      <g fill="none">
        <path d="M66,94 Q100,128 134,94" stroke={WOOL_EDGE} strokeWidth="8" />
        <path d="M66,94 Q100,128 134,94" stroke={WOOL} strokeWidth="6.5" />
      </g>
      <rect x="95.5" y="110" width="9" height="94" fill={WOOL} stroke={WOOL_EDGE} strokeWidth="0.8" />
      <rect x="95.5" y="198" width="9" height="8" fill="#111" />
      {cross(100, 140)}
      {cross(100, 178)}
      {cross(76, 104, 3)}
      {cross(124, 104, 3)}
      {/* Pins at the front and on the left shoulder (the viewer's right); the third is at the back. */}
      <circle cx="100" cy="114" r="1.6" fill={GOLD} stroke={GOLD_DARK} strokeWidth="0.4" />
      <circle cx="124" cy="108" r="1.6" fill={GOLD} stroke={GOLD_DARK} strokeWidth="0.4" />
    </g>
  );
}

function Zucchetto() {
  return <path d="M83,44 Q100,30 117,44 Q100,40 83,44 Z" fill="#6b2d8a" stroke="#4d1f63" />;
}

const MITRE_SHAPE: Record<string, { d: string; top: number }> = {
  gothic: { d: 'M80,48 L80,22 Q88,2 100,-10 Q112,2 120,22 L120,48 Z', top: -10 },
  baroque: { d: 'M78,48 Q72,20 84,0 Q92,-12 100,-19 Q108,-12 116,0 Q128,20 122,48 Z', top: -19 },
  modern: { d: 'M82,48 L82,32 Q90,18 100,10 Q110,18 118,32 L118,48 Z', top: 10 },
};

function Mitre({ kind, style }: { kind: MitreKind; style: string }) {
  const shape = MITRE_SHAPE[style] ?? MITRE_SHAPE.gothic;
  const body = kind === 'pretiosa' ? '#d8b23e' : '#f6f2e6';
  const band = '#c79d2b';
  return (
    <g>
      <path d={shape.d} fill={body} stroke="#b89a4a" strokeWidth="1" />
      {kind === 'pretiosa' && <path d={shape.d} fill="none" stroke="#fff3c4" strokeOpacity="0.5" strokeWidth="0.8" transform="translate(0,2)" />}
      {kind !== 'simplex' && (
        <g fill={band} stroke="#8a6d1a" strokeWidth="0.5">
          <rect x="78" y="40" width="44" height="8" />
          <path d={`M96,40 L96,${shape.top + 6} Q100,${shape.top + 2} 104,${shape.top + 6} L104,40 Z`} />
        </g>
      )}
      {kind === 'pretiosa' && (
        <g>
          <circle cx="100" cy={(shape.top + 40) / 2} r="2.5" fill="#a3191c" />
          <circle cx="100" cy={(shape.top + 40) / 2 + 12} r="2" fill="#2c4f9a" />
          <circle cx="88" cy="44" r="1.8" fill="#2c6a34" />
          <circle cx="112" cy="44" r="1.8" fill="#2c6a34" />
        </g>
      )}
    </g>
  );
}

function Crosier({ kind }: { kind: string }) {
  if (kind === 'wood') {
    return (
      <g stroke="#7a5230" fill="none" strokeLinecap="round">
        <line x1="160" y1="40" x2="160" y2="404" strokeWidth="4.5" />
        <path d="M160,42 Q160,12 176,12 Q190,13 189,28 Q188,38 182,40" strokeWidth="4.5" />
        <path d="M160,250 L160,256" stroke="#4a3018" strokeWidth="5" />
      </g>
    );
  }
  const metal = kind === 'silver' ? SILVER : GOLD;
  const edge = kind === 'silver' ? '#7d8288' : GOLD_DARK;
  if (kind === 'silver') {
    // Gothic crook with leafy crockets, enclosing a small figure.
    return (
      <g strokeLinecap="round">
        <line x1="160" y1="44" x2="160" y2="404" stroke={metal} strokeWidth="4" />
        <path d="M160,46 Q158,4 180,4 Q198,6 196,26 Q194,42 178,40" stroke={metal} strokeWidth="4" fill="none" />
        {[[166, 10], [176, 3], [188, 6], [196, 16], [196, 30]].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="2.4" fill={metal} stroke={edge} strokeWidth="0.5" />
        ))}
        <path d="M178,22 v14 M174,26 h8" stroke={edge} strokeWidth="2" />
        <path d="M154,52 h12 l-2,14 h-8 Z" fill={metal} stroke={edge} />
      </g>
    );
  }
  // Gilt bronze, Romanesque spiral.
  return (
    <g strokeLinecap="round">
      <line x1="160" y1="44" x2="160" y2="404" stroke={metal} strokeWidth="4.5" />
      <path d="M160,46 Q158,2 182,2 Q200,4 198,22 Q196,38 180,36 Q168,34 170,24 Q172,16 180,17 Q186,18 185,24" stroke={metal} strokeWidth="4" fill="none" />
      <circle cx="160" cy="58" r="7" fill={metal} stroke={edge} />
      <circle cx="160" cy="58" r="2.5" fill="#a3191c" />
      <path d="M160,120 v6 M160,240 v6" stroke={edge} strokeWidth="5" />
    </g>
  );
}

function Head() {
  return (
    <g>
      <rect x="93" y="72" width="14" height="14" fill={SKIN} />
      <circle cx="100" cy="58" r="19" fill={SKIN} />
      <path d="M81,56 Q82,36 100,36 Q118,36 119,56 Q114,44 100,44 Q86,44 81,56 Z" fill="#6b5640" />
      <circle cx="93" cy="58" r="1.6" fill="#3a2c20" />
      <circle cx="107" cy="58" r="1.6" fill="#3a2c20" />
      <path d="M95,67 Q100,70 105,67" stroke="#a0705a" strokeWidth="1.2" fill="none" />
    </g>
  );
}

function Hands({ ring }: { ring: string | null }) {
  const metal = ring === 'silver' ? SILVER : GOLD;
  return (
    <g fill={SKIN}>
      <ellipse cx="46" cy="258" rx="8" ry="10" />
      <ellipse cx="154" cy="258" rx="8" ry="10" />
      {ring && <circle cx="45" cy="262" r="2.4" fill="none" stroke={metal} strokeWidth="1.8" />}
      {ring === 'amethyst' && <circle cx="45" cy="259.6" r="1.7" fill="#7b3fa0" stroke="#3d1552" strokeWidth="0.4" />}
    </g>
  );
}

interface Props {
  vesting: Vesting;
  design?: VestmentDesign;
  /** Show only the first N garments (for vesting step by step). */
  step?: number;
  highlight?: GarmentId | null;
  title?: string;
}

export default function VestmentFigure({ vesting, design = DEFAULT_DESIGN, step, highlight, title }: Props) {
  const ids = makeIds(useId());
  const shown = vesting.garments.slice(0, step ?? vesting.garments.length);
  const has = (id: GarmentId) => shown.some((g) => g.id === id);
  const colorOf = (id: GarmentId) => shown.find((g) => g.id === id)?.color ?? vesting.color;
  const deacon = vesting.order === 'deacon';
  const outer: GarmentId = deacon ? 'dalmatic' : 'chasuble';
  const apparel = design.amice === 'apparel';

  const layer: Record<GarmentId, () => JSX.Element | null> = {
    cassock: () => <Cassock bishop={vesting.order === 'archbishop'} />,
    zucchetto: () => null,
    amice: () => <Amice apparel={apparel} color={vesting.color} ids={ids} />,
    alb: () => <Alb style={design.albStyle} ids={ids} />,
    cincture: () => <Cincture kind={design.cincture} color={vesting.color} />,
    'pectoral-cross': () => <PectoralCross kind={design.pectoralCross} />,
    stole: () => <Stole color={colorOf('stole')} deacon={deacon} shape={design.stoleShape} fabric={design.fabric} ids={ids} />,
    dalmatic: () => (
      <Dalmatic color={colorOf('dalmatic')} cut={design.dalmaticCut} fabric={design.fabric} work={design.embroidery} ids={ids} />
    ),
    chasuble: () => <Chasuble color={colorOf('chasuble')} d={design} ids={ids} />,
    pallium: () => <Pallium />,
    mitre: () => null,
    crosier: () => null,
    ring: () => null,
  };

  return (
    <svg viewBox="0 -20 200 440" className="vestment-figure" role="img" aria-label={title ?? `${vesting.order} vested for ${vesting.occasion}`}>
      <Defs ids={ids} fabric={design.fabric} />
      <ellipse cx="100" cy="414" rx="70" ry="7" fill="#000" opacity="0.12" />
      <ellipse cx="82" cy="408" rx="15" ry="6" fill="#111" />
      <ellipse cx="118" cy="408" rx="15" ry="6" fill="#111" />
      {has('crosier') && <Crosier kind={design.crosier} />}
      <Base />
      {shown.map((g) => (
        <g key={g.id} className={highlight === g.id ? 'garment highlighted' : 'garment'}>
          {layer[g.id]()}
          {g.id === outer && has('pallium') && <PalliumBack />}
          {g.id === outer && apparel && has('amice') && <Apparel color={vesting.color} ids={ids} />}
        </g>
      ))}
      <Head />
      {has('zucchetto') && !has('mitre') && (
        <g className={highlight === 'zucchetto' ? 'garment highlighted' : 'garment'}><Zucchetto /></g>
      )}
      {has('mitre') && vesting.mitre && (
        <g className={highlight === 'mitre' ? 'garment highlighted' : 'garment'}><Mitre kind={vesting.mitre} style={design.mitreStyle} /></g>
      )}
      <Hands ring={has('ring') ? design.ring : null} />
    </svg>
  );
}
