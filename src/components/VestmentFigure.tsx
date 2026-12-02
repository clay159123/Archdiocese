import type { ChasubleStyle, GarmentId, LiturgicalColor, MitreKind, Vesting } from '../types';

// Layered paper-doll figure, drawn front-on in vesting order. viewBox: 200 x 440 (y from -20).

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
const LINEN = '#fbfaf6';
const LINEN_EDGE = '#d6cfbd';
const SKIN = '#e9c6a3';
const OUTLINE = 'rgba(80, 60, 20, 0.35)';

function orphreyFor(color: LiturgicalColor): string {
  if (color === 'gold') return '#7d6216';
  if (color === 'white') return '#c99a2e';
  return GOLD;
}

function Cassock({ bishop }: { bishop: boolean }) {
  return (
    <g>
      <path d="M72,92 L128,92 L150,404 L50,404 Z" fill="#1b1b1b" />
      <path d="M72,94 L58,96 L40,252 L56,256 L74,140 Z M128,94 L142,96 L160,252 L144,256 L126,140 Z" fill="#1b1b1b" />
      {bishop && (
        <g>
          <line x1="100" y1="92" x2="100" y2="404" stroke="#b0183a" strokeWidth="1.5" />
          {Array.from({ length: 30 }, (_, i) => <circle key={i} cx="100" cy={98 + i * 10} r="1.6" fill="#b0183a" />)}
        </g>
      )}
    </g>
  );
}

function Amice() {
  return <path d="M80,82 Q100,90 120,82 L126,98 Q100,108 74,98 Z" fill={LINEN} stroke={LINEN_EDGE} />;
}

function Alb() {
  return (
    <g fill={LINEN} stroke={LINEN_EDGE}>
      <path d="M70,90 Q100,98 130,90 L148,398 Q100,404 52,398 Z" />
      <path d="M70,92 L57,96 L38,248 L58,254 L74,136 Z" />
      <path d="M130,92 L143,96 L162,248 L142,254 L126,136 Z" />
      <path d="M88,200 L80,396 M112,200 L120,396 M100,210 L100,400" stroke={LINEN_EDGE} fill="none" />
    </g>
  );
}

function Cincture() {
  return (
    <g stroke="#cfc8b6" strokeWidth="3" fill="none">
      <path d="M66,198 Q100,206 134,198" />
      <path d="M97,203 Q94,250 92,296 M103,203 Q106,250 108,296" />
      <circle cx="92" cy="300" r="3.5" fill="#e8e2d2" />
      <circle cx="108" cy="300" r="3.5" fill="#e8e2d2" />
    </g>
  );
}

function PectoralCross() {
  return (
    <g>
      <path d="M86,92 Q100,130 114,92" stroke={GOLD} strokeWidth="1.5" fill="none" />
      <path d="M97,128 h6 v8 h8 v6 h-8 v16 h-6 v-16 h-8 v-6 h8 Z" fill={GOLD} stroke="#8a6d1a" strokeWidth="0.8" />
    </g>
  );
}

function Stole({ color, deacon }: { color: LiturgicalColor; deacon: boolean }) {
  const fill = FABRIC[color];
  const trim = orphreyFor(color);
  if (deacon) {
    // Over the deacon's left shoulder (the viewer's right), across to his right hip.
    return (
      <g>
        <path d="M122,88 L136,96 L80,246 L68,238 Z" fill={fill} stroke={trim} strokeWidth="1.2" />
        <path d="M70,242 L62,280 L72,282 L78,246 Z M78,246 L82,284 L92,280 L84,244 Z" fill={fill} stroke={trim} />
        <path d="M100,160 v10 M95,165 h10" stroke={trim} strokeWidth="2" />
      </g>
    );
  }
  return (
    <g fill={fill} stroke={trim} strokeWidth="1.2">
      <path d="M88,84 L97,86 L95,330 L82,330 Z" />
      <path d="M112,84 L103,86 L105,330 L118,330 Z" />
      <path d="M88.5,312 v12 M84,318 h9 M111.5,312 v12 M107,318 h9" stroke={trim} strokeWidth="2" />
      <path d="M82,330 v6 M86,330 v6 M90,330 v6 M94,330 v6 M106,330 v6 M110,330 v6 M114,330 v6 M118,330 v6" stroke={trim} />
    </g>
  );
}

function Dalmatic({ color }: { color: LiturgicalColor }) {
  const fill = FABRIC[color];
  const trim = orphreyFor(color);
  return (
    <g>
      <path d="M66,90 Q100,98 134,90 L142,326 L58,326 Z" fill={fill} stroke={OUTLINE} />
      <path d="M66,92 L36,150 L52,176 L72,126 Z M134,92 L164,150 L148,176 L128,126 Z" fill={fill} stroke={OUTLINE} />
      <g fill={trim}>
        <rect x="78" y="94" width="8" height="232" />
        <rect x="114" y="94" width="8" height="232" />
        <rect x="78" y="272" width="44" height="8" />
        <rect x="78" y="140" width="44" height="8" />
        <path d="M36,150 L52,176 L56,170 L41,145 Z M164,150 L148,176 L144,170 L159,145 Z" />
      </g>
    </g>
  );
}

function Chasuble({ color, style }: { color: LiturgicalColor; style: ChasubleStyle }) {
  const fill = FABRIC[color];
  const trim = orphreyFor(color);
  if (style === 'roman') {
    return (
      <g>
        <path d="M86,84 Q70,86 68,104 L66,176 Q78,198 72,238 L66,334 Q100,344 134,334 L128,238 Q122,198 134,176 L132,104 Q130,86 114,84 Z" fill={fill} stroke={trim} strokeWidth="1.5" />
        <path d="M91,88 L109,88 L110,338 L90,338 Z" fill={trim} />
        <path d="M95,92 L105,92 L106,334 L94,334 Z" fill={fill} opacity="0.35" />
      </g>
    );
  }
  return (
    <g>
      <path d="M88,82 Q58,84 34,122 Q26,142 30,164 L40,332 Q100,362 160,332 L170,164 Q174,142 166,122 Q142,84 112,82 Z" fill={fill} stroke={OUTLINE} />
      <path d="M70,92 L100,150 L130,92" stroke={trim} strokeWidth="10" fill="none" strokeLinejoin="round" />
      <path d="M100,148 L100,346" stroke={trim} strokeWidth="10" />
      <path d="M40,332 Q100,362 160,332" stroke={trim} strokeWidth="2" fill="none" />
      <path d="M58,170 Q62,260 64,330 M142,170 Q138,260 136,330" stroke="#000" strokeOpacity="0.12" strokeWidth="2" fill="none" />
    </g>
  );
}

function Pallium() {
  const cross = (x: number, y: number, s = 5) => (
    <path key={`${x}-${y}`} d={`M${x},${y - s} v${2 * s} M${x - s},${y} h${2 * s}`} stroke="#111" strokeWidth="2.2" />
  );
  return (
    <g>
      <ellipse cx="100" cy="96" rx="32" ry="13" stroke="#f8f6f0" strokeWidth="7" fill="none" />
      <rect x="96" y="106" width="8" height="96" fill="#f8f6f0" />
      <rect x="96" y="198" width="8" height="8" fill="#111" />
      {cross(100, 128)}
      {cross(100, 170)}
      {cross(72, 98, 3.5)}
      {cross(128, 98, 3.5)}
      <circle cx="100" cy="110" r="2" fill={GOLD} />
    </g>
  );
}

function Zucchetto() {
  return <path d="M83,44 Q100,30 117,44 Q100,40 83,44 Z" fill="#6b2d8a" stroke="#4d1f63" />;
}

function Mitre({ kind }: { kind: MitreKind }) {
  const body = kind === 'pretiosa' ? '#d8b23e' : '#f6f2e6';
  const band = kind === 'simplex' ? 'none' : '#c79d2b';
  return (
    <g>
      <path d="M80,48 L80,22 Q88,2 100,-10 Q112,2 120,22 L120,48 Z" fill={body} stroke="#b89a4a" strokeWidth="1" />
      {kind !== 'simplex' && (
        <g fill={band}>
          <rect x="80" y="40" width="40" height="8" />
          <path d="M96,40 L96,-4 Q100,-8 104,-4 L104,40 Z" />
        </g>
      )}
      {kind === 'pretiosa' && (
        <g>
          <circle cx="100" cy="18" r="2.5" fill="#a3191c" />
          <circle cx="100" cy="30" r="2" fill="#2c4f9a" />
          <circle cx="88" cy="44" r="1.8" fill="#2c6a34" />
          <circle cx="112" cy="44" r="1.8" fill="#2c6a34" />
        </g>
      )}
    </g>
  );
}

function Crosier() {
  return (
    <g stroke={GOLD} fill="none" strokeLinecap="round">
      <line x1="160" y1="44" x2="160" y2="404" strokeWidth="4" />
      <path d="M160,46 Q160,6 178,6 Q194,8 192,26 Q190,40 176,38 Q168,36 170,26" strokeWidth="4" />
      <circle cx="160" cy="60" r="5" fill={GOLD} />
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

function Hands({ ring }: { ring: boolean }) {
  return (
    <g fill={SKIN}>
      <ellipse cx="46" cy="258" rx="8" ry="10" />
      <ellipse cx="154" cy="258" rx="8" ry="10" />
      {ring && <circle cx="45" cy="262" r="2.4" fill="none" stroke={GOLD} strokeWidth="1.8" />}
    </g>
  );
}

interface Props {
  vesting: Vesting;
  style: ChasubleStyle;
  /** Show only the first N garments (for vesting step by step). */
  step?: number;
  highlight?: GarmentId | null;
  title?: string;
}

export default function VestmentFigure({ vesting, style, step, highlight, title }: Props) {
  const shown = vesting.garments.slice(0, step ?? vesting.garments.length);
  const has = (id: GarmentId) => shown.some((g) => g.id === id);
  const colorOf = (id: GarmentId) => shown.find((g) => g.id === id)?.color ?? vesting.color;
  const deacon = vesting.order === 'deacon';

  const layer: Record<GarmentId, () => JSX.Element | null> = {
    cassock: () => <Cassock bishop={vesting.order === 'archbishop'} />,
    zucchetto: () => (has('mitre') ? null : <Zucchetto />),
    amice: () => <Amice />,
    alb: () => <Alb />,
    cincture: () => <Cincture />,
    'pectoral-cross': () => <PectoralCross />,
    stole: () => <Stole color={colorOf('stole')} deacon={deacon} />,
    dalmatic: () => <Dalmatic color={colorOf('dalmatic')} />,
    chasuble: () => <Chasuble color={colorOf('chasuble')} style={style} />,
    pallium: () => <Pallium />,
    mitre: () => (vesting.mitre ? <Mitre kind={vesting.mitre} /> : null),
    crosier: () => null,
    ring: () => null,
  };

  return (
    <svg viewBox="0 -20 200 440" className="vestment-figure" role="img" aria-label={title ?? `${vesting.order} vested for ${vesting.occasion}`}>
      <ellipse cx="80" cy="410" rx="16" ry="6" fill="#111" />
      <ellipse cx="120" cy="410" rx="16" ry="6" fill="#111" />
      {has('crosier') && <Crosier />}
      {!has('cassock') && <path d="M74,92 L126,92 L140,404 L60,404 Z" fill="#cfc6b3" />}
      {shown.map((g) => (
        <g key={g.id} className={highlight === g.id ? 'garment highlighted' : 'garment'}>
          {g.id !== 'zucchetto' && g.id !== 'mitre' && layer[g.id]()}
        </g>
      ))}
      <Head />
      {has('zucchetto') && layer.zucchetto()}
      {has('mitre') && layer.mitre()}
      <Hands ring={has('ring')} />
    </svg>
  );
}
