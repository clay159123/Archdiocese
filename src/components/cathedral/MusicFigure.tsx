import type { CathedralDesign } from '../../data/cathedral/options';
import { MUSIC_SLOTS, inscriptionText } from '../../data/cathedral/music';

// The organ, the bells in their belfry, and the cornerstone. viewBox 0 0 400 340.

const GOLD = '#d4af37';
const GOLD_DARK = '#8a6d1a';
const PIPE = '#c9ccd1';
const PIPE_DARK = '#7d838c';
const INK = '#5b4a33';

const label = (key: keyof typeof MUSIC_SLOTS, id: string) => MUSIC_SLOTS[key].options.find((x) => x.id === id)?.label ?? '';

function Caption({ x, y, title, lines }: { x: number; y: number; title: string; lines: string[] }) {
  return (
    <g fontFamily="Georgia, serif" textAnchor="middle">
      <text x={x} y={y} fontSize="7.5" fill={INK} fontWeight="bold">{title}</text>
      {lines.map((l, i) => <text key={i} x={x} y={y + 9 + i * 7.5} fontSize="6.2" fill="#7a6a50" fontStyle="italic">{l}</text>)}
    </g>
  );
}

/** A row of pipes standing on a line, tallest in the middle (a "flat") or rising to one side. */
function Pipes({ x0, x1, base, tall, short, n, mitre }: { x0: number; x1: number; base: number; tall: number; short: number; n: number; mitre?: boolean }) {
  const w = (x1 - x0) / n;
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const t = n === 1 ? 1 : 1 - Math.abs(i - (n - 1) / 2) / ((n - 1) / 2);
        const h = short + (tall - short) * (mitre ? t : 1 - t * 0.15);
        const x = x0 + i * w + w * 0.12;
        const pw = w * 0.76;
        return (
          <g key={i}>
            <rect x={x} y={base - h} width={pw} height={h} fill={PIPE} stroke={PIPE_DARK} strokeWidth="0.4" />
            <rect x={x + pw * 0.15} y={base - h} width={pw * 0.25} height={h} fill="#eef0f3" opacity="0.7" />
            {/* The mouth, and the foot tapering below it */}
            <path d={`M${x},${base - h * 0.18} L${x + pw / 2},${base - h * 0.14} L${x + pw},${base - h * 0.18}`} fill="none" stroke={PIPE_DARK} strokeWidth="0.5" />
            <rect x={x + pw * 0.2} y={base - h * 0.2} width={pw * 0.6} height={pw * 0.35} fill="#2b2b33" />
          </g>
        );
      })}
    </g>
  );
}

function Organ({ d }: { d: CathedralDesign }) {
  const cx = 95;
  const floor = 258;
  if (d.organ === 'digital') {
    return (
      <g>
        {/* Speaker grilles in the wall, and the console */}
        {[40, 150].map((x) => (
          <g key={x}>
            <rect x={x - 22} y={60} width="44" height="90" fill="#cfc6b0" stroke="#9d9378" />
            {Array.from({ length: 14 }, (_, i) => <line key={i} x1={x - 18} x2={x + 18} y1={66 + i * 6} y2={66 + i * 6} stroke="#8f8670" />)}
          </g>
        ))}
        <Console x={cx} floor={floor} manuals={3} />
      </g>
    );
  }
  const size = d.organ === 'restored' ? 'medium' : d.organSize;
  const scale = { small: 0.62, medium: 0.78, large: 0.9, grand: 1 }[size] ?? 0.78;
  const top = floor - 40 - 180 * scale;
  const half = 38 + 44 * scale;
  const caseFill = d.organCase === 'gilded' ? GOLD : d.organCase === 'carved' ? '#6b4523' : '#8a5a32';
  const caseLine = d.organCase === 'gilded' ? GOLD_DARK : '#3b2614';
  const showCase = d.organCase !== 'exposed';
  const pipeBase = floor - 40;
  const n = { small: 5, medium: 7, large: 9, grand: 11 }[size] ?? 7;
  return (
    <g>
      {showCase && (
        <g>
          {/* The case: a central tower, two flats, two side towers */}
          <rect x={cx - half} y={top + 20} width={half * 2} height={pipeBase - top - 20 + 12} fill={caseFill} stroke={caseLine} />
          <rect x={cx - 14 * scale - 10} y={top} width={(14 * scale + 10) * 2} height={30} fill={caseFill} stroke={caseLine} />
          {d.organCase === 'carved' && (
            <g fill={caseFill} stroke={caseLine} strokeWidth="0.6">
              {[cx - half, cx - 24 * scale - 10, cx + 24 * scale + 10, cx + half].map((x) => (
                <path key={x} d={`M${x - 4},${top + 22} L${x},${top - 6} L${x + 4},${top + 22} Z`} />
              ))}
              <path d={`M${cx - 6},${top} L${cx},${top - 28} L${cx + 6},${top} Z`} />
            </g>
          )}
          {d.organCase === 'gilded' && (
            <g>
              <path d={`M${cx - half - 4},${top + 22} Q${cx},${top - 8} ${cx + half + 4},${top + 22}`} fill="none" stroke={GOLD_DARK} strokeWidth="2" />
              {[-1, 1].map((s) => (
                <g key={s} fill="#f3ead4" stroke={GOLD_DARK} strokeWidth="0.5">
                  {/* Angels with trumpets on the side towers */}
                  <circle cx={cx + s * (half - 8)} cy={top + 4} r="3" />
                  <path d={`M${cx + s * (half - 8) - 4},${top + 20} L${cx + s * (half - 8) - 3},${top + 7} H${cx + s * (half - 8) + 3} L${cx + s * (half - 8) + 4},${top + 20} Z`} />
                  <path d={`M${cx + s * (half - 8)},${top + 3} l${s * 14},${-6}`} stroke={GOLD} strokeWidth="1.4" />
                  <path d={`M${cx + s * (half - 8) - s * 3},${top + 9} q${-s * 9},${-6} ${-s * 6},${6}`} fill="#fffdf2" />
                </g>
              ))}
              <circle cx={cx} cy={top - 6} r="5" fill={GOLD} stroke={GOLD_DARK} />
            </g>
          )}
          {d.organCase === 'simple' && <rect x={cx - half - 3} y={top + 16} width={half * 2 + 6} height="5" fill={caseFill} stroke={caseLine} />}
        </g>
      )}
      {/* Facade pipes: the center tower, the flats, and the side towers */}
      <Pipes x0={cx - 14 * scale - 6} x1={cx + 14 * scale + 6} base={pipeBase} tall={pipeBase - top - 6} short={pipeBase - top - 30} n={3} mitre />
      <Pipes x0={cx - half + 18} x1={cx - 14 * scale - 8} base={pipeBase} tall={(pipeBase - top) * 0.62} short={(pipeBase - top) * 0.4} n={n} />
      <Pipes x0={cx + 14 * scale + 8} x1={cx + half - 18} base={pipeBase} tall={(pipeBase - top) * 0.62} short={(pipeBase - top) * 0.4} n={n} />
      <Pipes x0={cx - half + 2} x1={cx - half + 17} base={pipeBase} tall={(pipeBase - top) * 0.78} short={(pipeBase - top) * 0.7} n={2} />
      <Pipes x0={cx + half - 17} x1={cx + half - 2} base={pipeBase} tall={(pipeBase - top) * 0.78} short={(pipeBase - top) * 0.7} n={2} />
      {size === 'grand' && (
        // Trumpets mounted horizontally ("en chamade"), seen end-on: a row of flared bells facing the nave
        <g>
          <rect x={cx - 46} y={pipeBase - 64} width="92" height="5" fill={caseFill} stroke={caseLine} />
          {Array.from({ length: 11 }, (_, i) => (
            <g key={i}>
              <circle cx={cx - 40 + i * 8} cy={pipeBase - 70} r="3.6" fill={GOLD} stroke={GOLD_DARK} strokeWidth="0.5" />
              <circle cx={cx - 40 + i * 8} cy={pipeBase - 70} r="1.4" fill="#5a4410" />
            </g>
          ))}
        </g>
      )}
      {showCase && <rect x={cx - half} y={pipeBase} width={half * 2} height="12" fill={caseFill} stroke={caseLine} />}
      <Console x={cx} floor={floor} manuals={{ small: 2, medium: 3, large: 4, grand: 5 }[size] ?? 3} />
    </g>
  );
}

function Console({ x, floor, manuals }: { x: number; floor: number; manuals: number }) {
  return (
    <g>
      <rect x={x - 26} y={floor - 30} width="52" height="30" fill="#6b4523" stroke="#3b2614" />
      {Array.from({ length: manuals }, (_, i) => (
        <g key={i}>
          <rect x={x - 20 + i * 1.5} y={floor - 26 + i * 3.2} width={40 - i * 3} height="2.6" fill="#f5f1e6" stroke="#3b2614" strokeWidth="0.3" />
        </g>
      ))}
      {[-1, 1].map((s) => Array.from({ length: 4 }, (_, i) => <circle key={`${s}${i}`} cx={x + s * 23} cy={floor - 26 + i * 4} r="1" fill="#f5f1e6" />))}
      <rect x={x - 22} y={floor - 3} width="44" height="3" fill="#3b2614" />
    </g>
  );
}

function Bell({ x, y, w, color = '#8a6a3a' }: { x: number; y: number; w: number; color?: string }) {
  const h = w * 0.95;
  const d = `M${x - w * 0.22},${y} Q${x - w * 0.26},${y + h * 0.55} ${x - w * 0.5},${y + h} H${x + w * 0.5} Q${x + w * 0.26},${y + h * 0.55} ${x + w * 0.22},${y} Q${x},${y - h * 0.12} ${x - w * 0.22},${y} Z`;
  return (
    <g>
      <rect x={x - w * 0.1} y={y - h * 0.16} width={w * 0.2} height={h * 0.12} fill="#5a4126" />
      <path d={d} fill={color} stroke="#4a3420" strokeWidth="0.6" />
      <path d={`M${x - w * 0.15},${y + h * 0.15} Q${x - w * 0.18},${y + h * 0.6} ${x - w * 0.36},${y + h * 0.9}`} stroke="#c9a46a" strokeWidth="1" fill="none" opacity="0.7" />
      <rect x={x - w * 0.5} y={y + h * 0.9} width={w} height={h * 0.1} fill="#5a4126" opacity="0.5" />
    </g>
  );
}

function Belfry({ d }: { d: CathedralDesign }) {
  const x0 = 210;
  const x1 = 300;
  const cx = (x0 + x1) / 2;
  return (
    <g>
      {/* A section through the bell chamber: walls, louvered openings, the frame */}
      <path d={`M${x0 - 8},258 V70 L${cx},30 L${x1 + 8},70 V258 Z`} fill="#e2d8c2" stroke="#9d9378" />
      <rect x={x0} y={78} width={x1 - x0} height={172} fill="#4a4036" />
      {[x0 + 4, x1 - 10].map((x) => Array.from({ length: 10 }, (_, i) => <rect key={`${x}${i}`} x={x} y={88 + i * 8} width="6" height="3" fill="#8f8670" />))}
      <rect x={x0} y={248} width={x1 - x0} height="4" fill="#6b4523" />
      {d.bells === 'none' && <text x={cx} y={170} textAnchor="middle" fontSize="7" fill="#d8ccb0" fontFamily="Georgia, serif" fontStyle="italic">empty belfry</text>}
      {d.bells === 'one' && <Bell x={cx} y={150} w={52} />}
      {d.bells === 'three' && (
        <g>
          <Bell x={cx} y={98} w={46} />
          <Bell x={cx - 24} y={190} w={34} />
          <Bell x={cx + 24} y={200} w={28} />
        </g>
      )}
      {d.bells === 'ring' && (
        <g>
          {/* Hung for change ringing, each on its wheel, hanging mouth down at rest */}
          {[0, 1].map((row) =>
            [0, 1, 2, 3].map((i) => {
              const w = 30 - (row * 4 + i) * 2.2;
              const x = x0 + 14 + i * 21;
              const y = 120 + row * 70;
              return (
                <g key={`${row}${i}`}>
                  <circle cx={x} cy={y + w * 0.48} r={Math.min(w * 0.55, 10)} fill="none" stroke="#a37a4a" strokeWidth="1.2" />
                  <Bell x={x} y={y} w={w} />
                </g>
              );
            }),
          )}
        </g>
      )}
      {d.bells === 'carillon' && (
        <g>
          {/* Forty-nine bells in tiers, the great bells below */}
          {[7, 7, 8, 9, 9, 9].map((n, row) =>
            Array.from({ length: n }, (_, i) => {
              const w = 18 - row * 2.2;
              const span = x1 - x0 - 10;
              return <Bell key={`${row}${i}`} x={x0 + 5 + (span * (i + 0.5)) / n} y={225 - row * 25} w={Math.min(w, span / n - 1)} color={row % 2 ? '#9a7a46' : '#8a6a3a'} />;
            }),
          )}
          <rect x={cx - 14} y={250} width="28" height="6" fill="#6b4523" />
        </g>
      )}
    </g>
  );
}

function Cornerstone({ d, title, archbishop, year }: { d: CathedralDesign; title: string; archbishop: string; year: number }) {
  const x0 = 310;
  const x1 = 396;
  const top = 170;
  const fill = d.cornerstone === 'plain' ? '#9a9890' : d.cornerstone === 'rome' ? '#efe6d2' : '#e2d6b8';
  const ink = d.cornerstone === 'plain' ? '#e9e7e0' : '#5b4a33';
  const lines = inscriptionText(d, title, archbishop, year);
  return (
    <g>
      {/* The wall it is set in */}
      <defs>
        <clipPath id="wallclip"><rect x="306" y="100" width="94" height="158" /></clipPath>
      </defs>
      <g clipPath="url(#wallclip)">
        {Array.from({ length: 7 }, (_, r) => Array.from({ length: 4 }, (_, c) => (
          <rect key={`${r}${c}`} x={306 + c * 33 - (r % 2) * 16} y={108 + r * 25} width="32" height="24" fill="#d8ccb0" stroke="#b5a98c" />
        )))}
      </g>
      <rect x={x0} y={top} width={x1 - x0} height="64" fill={fill} stroke="#6f6656" strokeWidth="1.2" />
      {d.cornerstone !== 'plain' && <path d={`M${(x0 + x1) / 2},${top + 5} v13 M${(x0 + x1) / 2 - 5},${top + 10} h10`} stroke={ink} strokeWidth="1.4" />}
      {d.cornerstone === 'carved' && <path d={`M${x1 - 16},${top + 5} h10 v7 q0,6 -5,8 q-5,-2 -5,-8 Z`} fill="#2c5a8a" stroke={ink} strokeWidth="0.5" />}
      {d.cornerstone === 'rome' && (
        <g stroke={GOLD_DARK} strokeWidth="1.2">
          <line x1={x1 - 17} y1={top + 18} x2={x1 - 7} y2={top + 6} />
          <line x1={x1 - 7} y1={top + 18} x2={x1 - 17} y2={top + 6} />
        </g>
      )}
      {lines.map((l, i) => (
        <text key={i} x={(x0 + x1) / 2} y={top + 31 + i * 9} textAnchor="middle" fontSize={Math.min(5.2, (x1 - x0 - 8) / (l.length * 0.62))} fill={ink} fontFamily="Georgia, serif" letterSpacing="0.3">{l}</text>
      ))}
      {d.capsule === 'capsule' && (
        <g>
          <rect x={x0 + 18} y={top + 66} width={x1 - x0 - 36} height="16" fill="#8a8f96" stroke="#555" strokeDasharray="2 1.5" />
          <text x={(x0 + x1) / 2} y={top + 76} textAnchor="middle" fontSize="4.5" fill="#fff">time capsule</text>
        </g>
      )}
    </g>
  );
}

export default function MusicFigure({ d, title, archbishop, year, bellPatron }: { d: CathedralDesign; title: string; archbishop: string; year: number; bellPatron?: string }) {
  const organName = d.organ === 'pipe' ? `${label('organSize', d.organSize)}, ${label('organCase', d.organCase).toLowerCase()}` : label('organ', d.organ);
  return (
    <svg viewBox="0 0 400 340" className="cathedral-figure" role="img" aria-label="The organ, the bells, and the cornerstone">
      <rect width="400" height="340" fill="#f3eee2" />
      <rect y="258" width="400" height="82" fill="#ebe4d3" />
      <Organ d={d} />
      <Belfry d={d} />
      <Cornerstone d={d} title={title} archbishop={archbishop} year={year} />
      <Caption x={95} y={276} title="Organ" lines={[organName, d.organ === 'pipe' && d.choir === 'both' ? 'and a second organ in the chancel' : ''].filter(Boolean)} />
      <Caption x={255} y={276} title="Bells" lines={[label('bells', d.bells), d.bells === 'none' ? '' : `the great bell: “${d.bellName === 'clare' && bellPatron ? bellPatron : label('bellName', d.bellName)}”`].filter(Boolean)} />
      <Caption x={352} y={276} title="Cornerstone" lines={[label('cornerstone', d.cornerstone), d.capsule === 'capsule' ? 'with a time capsule' : '']} />
      <Caption x={200} y={318} title="At the dedication" lines={[label('dedicationMusic', d.dedicationMusic)]} />
    </svg>
  );
}
