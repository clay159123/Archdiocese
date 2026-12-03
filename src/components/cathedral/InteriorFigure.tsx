import { useId } from 'react';
import type { CathedralDesign, CathedralStyle } from '../../data/cathedral/options';

// Looking up the nave to the sanctuary. A simple one-point perspective: the near end of the nave fills the
// frame and the sanctuary arch is at the far end. viewBox 0 0 400 330.

const GOLD = '#d4af37';
const GOLD_DARK = '#8a6d1a';
const WOOD = '#7a5230';

const STONE: Record<string, { wall: string; line: string }> = {
  limestone: { wall: '#ece5d3', line: '#c9bea0' },
  sandstone: { wall: '#e2c9a0', line: '#b8956a' },
  granite: { wall: '#cfcdc7', line: '#9b9993' },
  marble: { wall: '#f4f1ea', line: '#d4cdbf' },
  brick: { wall: '#efe4cf', line: '#c8b08c' },
  stucco: { wall: '#f6efe2', line: '#ddd0b8' },
  concrete: { wall: '#dcdad4', line: '#b2b0aa' },
};
const ALTAR_STONE: Record<string, string> = { wood: '#8a5a32', limestone: '#e7ddc6', granite: '#a9a7a2', marble: 'MARBLE' };
/** Furnishings in marble are veined and outlined darker, so they stand out from a pale wall behind them. */
const EDGE = '#6f6656';

// Depth of each column along the nave, from the near end (0) to the sanctuary arch (1).
const DEPTHS = [0.05, 0.42, 0.63, 0.76, 0.85, 0.91, 0.955];
const FAR = { x0: 120, x1: 280, top: 50, floor: 236 };
const wallX = (f: number, side: -1 | 1) => (side < 0 ? FAR.x0 * f : 400 - (400 - FAR.x1) * f);
const ceilY = (f: number) => FAR.top * f;
const floorY = (f: number) => 330 - (330 - FAR.floor) * f;

function Candle({ x, y, h, gilt }: { x: number; y: number; h: number; gilt: boolean }) {
  const metal = gilt ? GOLD : '#a88a3c';
  const stick = h * 0.45;
  return (
    <g>
      {/* Brass candlestick: foot, shaft with a knop, and drip pan */}
      <path d={`M${x - 4},${y} L${x - 1.6},${y - 3} H${x + 1.6} L${x + 4},${y} Z`} fill={metal} stroke={GOLD_DARK} strokeWidth="0.5" />
      <rect x={x - 1.3} y={y - stick} width="2.6" height={stick - 2} fill={metal} stroke={GOLD_DARK} strokeWidth="0.5" />
      <ellipse cx={x} cy={y - stick * 0.55} rx="2.2" ry="1.2" fill={metal} stroke={GOLD_DARK} strokeWidth="0.4" />
      <rect x={x - 3.2} y={y - stick - 1.2} width="6.4" height="1.6" fill={metal} stroke={GOLD_DARK} strokeWidth="0.4" />
      {/* The candle: ivory beeswax, outlined so it shows against pale stone */}
      <rect x={x - 1.6} y={y - h} width="3.2" height={h - stick - 1} fill="#fff8e4" stroke="#9c8a62" strokeWidth="0.6" />
      <circle cx={x} cy={y - h - 3.5} r="4.5" fill="#ffd36b" opacity="0.28" />
      <path d={`M${x},${y - h - 7} q2.6,3.6 0,6.4 q-2.6,-2.8 0,-6.4`} fill="#f5a623" stroke="#d9771a" strokeWidth="0.4" />
      <path d={`M${x},${y - h - 4.5} q1,1.6 0,3 q-1,-1.4 0,-3`} fill="#fff2b0" />
    </g>
  );
}

/** The sanctuary lamp: a brass lamp on three chains, a red glass, and a small flame inside. */
function SanctuaryLamp({ x, top, y, s = 1 }: { x: number; top: number; y: number; s?: number }) {
  return (
    <g>
      <path d={`M${x},${top} V${y - 8 * s} M${x},${y - 8 * s} L${x - 4 * s},${y} M${x},${y - 8 * s} L${x + 4 * s},${y}`} stroke="#6b5a3a" strokeWidth={0.5} fill="none" />
      <path d={`M${x - 5 * s},${y} H${x + 5 * s} Q${x + 4 * s},${y + 6 * s} ${x},${y + 8 * s} Q${x - 4 * s},${y + 6 * s} ${x - 5 * s},${y} Z`} fill={GOLD} stroke={GOLD_DARK} strokeWidth="0.5" />
      <path d={`M${x - 2.6 * s},${y - 0.5} h${5.2 * s} l${-0.6 * s},${-4 * s} h${-4 * s} Z`} fill="#9e1b24" stroke="#5a0f14" strokeWidth="0.4" />
      <path d={`M${x},${y - 6.5 * s} q${0.9 * s},${1.3 * s} 0,${2.4 * s} q${-0.9 * s},${-1.1 * s} 0,${-2.4 * s}`} fill="#ffcf6b" />
      <circle cx={x} cy={y + 8 * s} r={1 * s} fill={GOLD_DARK} />
    </g>
  );
}

function Crucifix({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g>
      <rect x={x - 1.2 * s} y={y} width={2.4 * s} height={24 * s} fill={GOLD} />
      <rect x={x - 8 * s} y={y + 5 * s} width={16 * s} height={2.2 * s} fill={GOLD} />
      <path d={`M${x},${y + 6 * s} q-1,6 0,11 q1,-6 0,-11 Z M${x - 6.5 * s},${y + 6 * s} Q${x},${y + 7.5 * s} ${x + 6.5 * s},${y + 6 * s}`} stroke="#c99a72" strokeWidth={1.4 * s} fill="#c99a72" />
      <circle cx={x} cy={y + 5 * s} r={1.4 * s} fill="#c99a72" />
    </g>
  );
}

function Figure({ x, y, s, fill }: { x: number; y: number; s: number; fill: string }) {
  return (
    <g fill={fill} stroke="#00000033" strokeWidth="0.3">
      <path d={`M${x - 2.5 * s},${y} L${x - 2 * s},${y - 10 * s} Q${x},${y - 11.5 * s} ${x + 2 * s},${y - 10 * s} L${x + 2.5 * s},${y} Z`} />
      <circle cx={x} cy={y - 12.5 * s} r={2 * s} />
    </g>
  );
}

/**
 * The insignia of a minor basilica: the umbraculum, a half-open canopy in the papal colors of red and gold, and
 * the tintinnabulum, a small bell in a frame on a pole, once rung to herald the Pope (Domus Ecclesiae, 1989).
 */
function Umbraculum({ x, base, s = 1 }: { x: number; base: number; s?: number }) {
  const top = base - 86 * s;
  const rim = base - 62 * s;
  const half = 16 * s;
  const gores = 6;
  return (
    <g>
      <rect x={x - 0.9 * s} y={top + 4 * s} width={1.8 * s} height={base - top - 4 * s} fill={GOLD} stroke={GOLD_DARK} strokeWidth="0.3" />
      {Array.from({ length: gores }, (_, i) => {
        const a = x - half + (i * 2 * half) / gores;
        const b = x - half + ((i + 1) * 2 * half) / gores;
        return <path key={i} d={`M${x},${top} L${a},${rim} L${b},${rim} Z`} fill={i % 2 ? GOLD : '#a3191c'} stroke={GOLD_DARK} strokeWidth="0.3" />;
      })}
      {/* The scalloped valance, its lappets alternating in the two colors */}
      {Array.from({ length: gores }, (_, i) => {
        const a = x - half + (i * 2 * half) / gores;
        const w = (2 * half) / gores;
        return <path key={`v${i}`} d={`M${a},${rim} h${w} v${3 * s} a${w / 2},${w / 2} 0 0 1 ${-w},0 Z`} fill={i % 2 ? '#a3191c' : GOLD} stroke={GOLD_DARK} strokeWidth="0.3" />;
      })}
      <circle cx={x} cy={top - 1.5 * s} r={2 * s} fill={GOLD} stroke={GOLD_DARK} strokeWidth="0.3" />
      <path d={`M${x},${top - 9 * s} v${6 * s} M${x - 2 * s},${top - 7 * s} h${4 * s}`} stroke={GOLD} strokeWidth={0.9 * s} />
      <rect x={x - 4 * s} y={base - 2 * s} width={8 * s} height={2 * s} fill={GOLD_DARK} />
    </g>
  );
}

function Tintinnabulum({ x, base, s = 1 }: { x: number; base: number; s?: number }) {
  const top = base - 80 * s;
  return (
    <g>
      <rect x={x - 0.9 * s} y={top + 18 * s} width={1.8 * s} height={base - top - 18 * s} fill={GOLD} stroke={GOLD_DARK} strokeWidth="0.3" />
      {/* The frame, the bell hanging in it, and the cross above */}
      <path d={`M${x - 7 * s},${top + 19 * s} V${top + 6 * s} A${7 * s},${6 * s} 0 0 1 ${x + 7 * s},${top + 6 * s} V${top + 19 * s} Z`} fill="none" stroke={GOLD} strokeWidth={1.4 * s} />
      <path d={`M${x - 1.5 * s},${top + 7 * s} Q${x - 2 * s},${top + 12 * s} ${x - 4 * s},${top + 15 * s} H${x + 4 * s} Q${x + 2 * s},${top + 12 * s} ${x + 1.5 * s},${top + 7 * s} Z`} fill={GOLD_DARK} stroke="#5a4410" strokeWidth="0.3" />
      <path d={`M${x},${top - 6 * s} v${7 * s} M${x - 2.4 * s},${top - 3.5 * s} h${4.8 * s}`} stroke={GOLD} strokeWidth={0.9 * s} />
      {/* The papal keys on a small shield below */}
      <path d={`M${x - 4 * s},${top + 22 * s} h${8 * s} v${5 * s} q0,${4 * s} ${-4 * s},${5 * s} q${-4 * s},${-1 * s} ${-4 * s},${-5 * s} Z`} fill="#a3191c" stroke={GOLD_DARK} strokeWidth="0.3" />
      <path d={`M${x - 2.4 * s},${top + 24 * s} L${x + 2.4 * s},${top + 29 * s} M${x + 2.4 * s},${top + 24 * s} L${x - 2.4 * s},${top + 29 * s}`} stroke={GOLD} strokeWidth={0.7 * s} />
      <rect x={x - 4 * s} y={base - 2 * s} width={8 * s} height={2 * s} fill={GOLD_DARK} />
    </g>
  );
}

export default function InteriorFigure({ d, basilica = false }: { d: CathedralDesign; basilica?: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const style = d.style as CathedralStyle;
  const stone = STONE[d.material] ?? STONE.limestone;
  const level = d.ornament === 'magnificent' ? 2 : d.ornament === 'plain' ? 0 : 1;
  const glass = level >= 1 ? `url(#${uid}-glass)` : '#c7d3e0';
  const arch: 'pointed' | 'round' | 'flat' = style === 'gothic' ? 'pointed' : style === 'neoclassical' || style === 'modern' ? 'flat' : 'round';
  const marble = `url(#${uid}-marble)`;
  const altarColor = (ALTAR_STONE[d.altar] ?? 'MARBLE') === 'MARBLE' ? marble : ALTAR_STONE[d.altar];
  const cx = 200;

  // ---- Side walls with their arcades and clerestory windows ----
  const sideWall = (side: -1 | 1) => {
    const near = side < 0 ? 0 : 400;
    const parts: JSX.Element[] = [
      <path key="w" d={`M${near},0 L${wallX(1, side)},${FAR.top} L${wallX(1, side)},${FAR.floor} L${near},330 Z`} fill={stone.wall} stroke={stone.line} />,
    ];
    for (let i = 0; i < DEPTHS.length - 1; i++) {
      const fa = DEPTHS[i];
      const fb = DEPTHS[i + 1];
      const xa = wallX(fa, side);
      const xb = wallX(fb, side);
      const ya = floorY(fa);
      const yb = floorY(fb);
      const springA = ya - (ya - ceilY(fa)) * 0.5;
      const springB = yb - (yb - ceilY(fb)) * 0.5;
      const mid = (xa + xb) / 2;
      const crown = (springA + springB) / 2 - Math.abs(xb - xa) * (arch === 'pointed' ? 0.75 : 0.45);
      const opening =
        arch === 'flat'
          ? `M${xa},${ya} L${xa},${springA} L${xb},${springB} L${xb},${yb} Z`
          : arch === 'pointed'
            ? `M${xa},${ya} L${xa},${springA} Q${xa},${crown + 4} ${mid},${crown} Q${xb},${crown + 4} ${xb},${springB} L${xb},${yb} Z`
            : `M${xa},${ya} L${xa},${springA} Q${xa},${crown} ${mid},${crown} Q${xb},${crown} ${xb},${springB} L${xb},${yb} Z`;
      parts.push(<path key={`a${i}`} d={opening} fill="#00000030" />);
      // Clerestory window above the arch
      const wy0 = ceilY(fa) + (springA - ceilY(fa)) * 0.18;
      const wy1 = ceilY(fa) + (springA - ceilY(fa)) * 0.55;
      const w = Math.abs(xb - xa) * 0.4;
      if (style === 'modern') {
        parts.push(<rect key={`c${i}`} x={mid - w * 0.15} y={wy0} width={w * 0.3} height={(springA - wy0) * 0.9} fill={glass} />);
      } else {
        parts.push(
          <path key={`c${i}`} d={`M${mid - w / 2},${wy1} V${wy0 + w * 0.4} ${arch === 'pointed' ? `Q${mid - w / 2},${wy0} ${mid},${wy0 - 2} Q${mid + w / 2},${wy0} ${mid + w / 2},${wy0 + w * 0.4}` : `Q${mid},${wy0 - w * 0.2} ${mid + w / 2},${wy0 + w * 0.4}`} V${wy1} Z`} fill={glass} stroke={stone.line} strokeWidth="0.6" />,
        );
      }
    }
    // Columns or piers
    for (const f of DEPTHS) {
      const x = wallX(f, side);
      const w = 9 * (1 - f) + 2;
      const top = floorY(f) - (floorY(f) - ceilY(f)) * 0.5;
      parts.push(<rect key={`p${f}`} x={x - w / 2} y={top} width={w} height={floorY(f) - top} fill={stone.wall} stroke={stone.line} strokeWidth="0.6" />);
      if (style === 'gothic') {
        // Shafts rising to the vault
        parts.push(<line key={`s${f}`} x1={x} y1={top} x2={x} y2={ceilY(f) + 2} stroke={stone.line} strokeWidth={1.2 * (1 - f) + 0.4} />);
      }
    }
    return <g>{parts}</g>;
  };

  // ---- Ceiling ----
  const ceilingPath = `M0,0 H400 L${FAR.x1},${FAR.top} H${FAR.x0} Z`;
  const ceilingFill =
    d.ceiling === 'timber' ? '#7a5634' : d.ceiling === 'painted' ? `url(#${uid}-sky)` : d.ceiling === 'mosaic' ? `url(#${uid}-gold)` : stone.wall;
  const ceilingLines: JSX.Element[] = [];
  for (const f of DEPTHS) {
    const y = ceilY(f);
    const xl = wallX(f, -1);
    const xr = wallX(f, 1);
    if (d.ceiling === 'timber') {
      ceilingLines.push(<path key={f} d={`M${xl},${y} L${cx},${y + 10 * (1 - f) + 2} L${xr},${y}`} stroke="#4a3220" strokeWidth={3 * (1 - f) + 1} fill="none" />);
    } else if (d.ceiling === 'rib') {
      const fn = DEPTHS[DEPTHS.indexOf(f) + 1];
      if (fn !== undefined) {
        ceilingLines.push(
          <path key={f} d={`M${xl},${y} L${wallX(fn, 1)},${ceilY(fn)} M${xr},${y} L${wallX(fn, -1)},${ceilY(fn)}`} stroke={stone.line} strokeWidth={2 * (1 - f) + 0.6} />,
        );
      }
      ceilingLines.push(<path key={`t${f}`} d={`M${xl},${y} Q${cx},${y + 14 * (1 - f)} ${xr},${y}`} stroke={stone.line} strokeWidth={1.6 * (1 - f) + 0.5} fill="none" />);
    } else if (d.ceiling === 'barrel') {
      ceilingLines.push(<path key={f} d={`M${xl},${y} Q${cx},${y + 22 * (1 - f)} ${xr},${y}`} stroke={stone.line} strokeWidth={2 * (1 - f) + 0.5} fill="none" />);
    }
  }
  if (d.ceiling === 'barrel') {
    [-0.6, -0.2, 0.2, 0.6].forEach((k) => ceilingLines.push(<line key={`b${k}`} x1={cx + k * 200} y1={0} x2={cx + k * 80} y2={FAR.top} stroke={stone.line} />));
  }

  // ---- Floor ----
  const floorPath = `M0,330 H400 L${FAR.x1},${FAR.floor} H${FAR.x0} Z`;
  const floorFill = { terrazzo: '#d9d4c8', tile: '#c4825a', stone: '#c9bfa8', cosmati: '#e9e2d0' }[d.floor] ?? '#d9d4c8';

  // ---- Sanctuary (behind the arch) ----
  const apseX0 = 136;
  const apseX1 = 264;
  const step = 228;
  const altar = { x0: cx - 26, x1: cx + 26, top: 202, bottom: step };
  const cathedraApse = d.cathedraPlace === 'apse';
  const tabCenter = d.tabernacle === 'center';
  const sanctuaryArch =
    arch === 'pointed'
      ? `M${FAR.x0},${FAR.floor} V${FAR.top + 60} Q${FAR.x0},${FAR.top + 2} ${cx},${FAR.top - 4} Q${FAR.x1},${FAR.top + 2} ${FAR.x1},${FAR.top + 60} V${FAR.floor}`
      : arch === 'round'
        ? `M${FAR.x0},${FAR.floor} V${FAR.top + 60} A${(FAR.x1 - FAR.x0) / 2},${62} 0 0 1 ${FAR.x1},${FAR.top + 60} V${FAR.floor}`
        : `M${FAR.x0},${FAR.floor} V${FAR.top} H${FAR.x1} V${FAR.floor}`;

  return (
    <svg viewBox="0 0 400 330" className="cathedral-figure" role="img" aria-label="Looking up the nave to the sanctuary">
      <defs>
        <pattern id={`${uid}-marble`} width="30" height="20" patternUnits="userSpaceOnUse">
          <rect width="30" height="20" fill="#fbfaf7" />
          <path d="M0,6 Q8,2 14,8 T30,5 M4,20 Q10,13 20,16 T30,12" stroke="#b7b2a8" strokeWidth="0.6" fill="none" />
        </pattern>
        <linearGradient id={`${uid}-apseShade`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#3b2f1e" stopOpacity="0.04" />
          <stop offset="1" stopColor="#3b2f1e" stopOpacity="0.2" />
        </linearGradient>
        <pattern id={`${uid}-glass`} width="6" height="8" patternUnits="userSpaceOnUse">
          <rect width="6" height="8" fill="#23407a" />
          <rect width="3" height="4" fill="#a3191c" />
          <rect x="3" y="4" width="3" height="4" fill="#d4a017" />
          <rect x="3" width="3" height="4" fill="#2f6f9f" />
          <path d="M0,0 H6 V8 H0 Z M3,0 V8 M0,4 H6" stroke="#2a2418" strokeWidth="0.5" fill="none" />
        </pattern>
        <linearGradient id={`${uid}-sky`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#8fb3dd" />
          <stop offset="0.7" stopColor="#f4e3b8" />
          <stop offset="1" stopColor="#e8c98a" />
        </linearGradient>
        <pattern id={`${uid}-gold`} width="5" height="5" patternUnits="userSpaceOnUse">
          <rect width="5" height="5" fill="#d9b44a" />
          <rect width="2.5" height="2.5" fill="#e8c860" />
        </pattern>
        <radialGradient id={`${uid}-light`} cx="0.5" cy="0.4" r="0.6">
          <stop offset="0" stopColor="#fff6d8" stopOpacity="0.6" />
          <stop offset="1" stopColor="#fff6d8" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* The apse: back wall of the sanctuary */}
      <rect x={FAR.x0} y={FAR.top - 6} width={FAR.x1 - FAR.x0} height={FAR.floor - FAR.top + 6} fill={stone.wall} />
      <path d={`M${apseX0},${step} V100 Q${cx},60 ${apseX1},100 V${step} Z`} fill={stone.wall} stroke={stone.line} />
      <path d={`M${apseX0},${step} V100 Q${cx},60 ${apseX1},100 V${step} Z`} fill={`url(#${uid}-apseShade)`} />
      {/* What fills the apse */}
      {d.reredos === 'window' && (
        <path d={`M${cx - 20},175 V95 ${arch === 'pointed' ? `Q${cx - 20},78 ${cx},72 Q${cx + 20},78 ${cx + 20},95` : `A20,20 0 0 1 ${cx + 20},95`} V175 Z`} fill={glass} stroke={stone.line} strokeWidth="1.2" />
      )}
      {d.reredos === 'mosaic' && (
        <g>
          <path d={`M${apseX0},150 V100 Q${cx},60 ${apseX1},100 V150 Z`} fill={`url(#${uid}-gold)`} />
          <ellipse cx={cx} cy={108} rx="11" ry="22" fill="#6b2d8a" stroke={GOLD_DARK} />
          <circle cx={cx} cy={84} r="6" fill="#e0b48a" stroke={GOLD_DARK} />
          <circle cx={cx} cy={84} r="9" fill="none" stroke="#fff3c4" strokeWidth="1.5" />
          {[-1, 1].map((s) => [0.35, 0.65].map((k) => (
            <Figure key={`${s}${k}`} x={cx + s * (apseX1 - cx) * k} y={142} s={1.2} fill="#f3ead4" />
          )))}
        </g>
      )}
      {d.reredos === 'triptych' && (
        <g>
          {[-1, 0, 1].map((k) => (
            <g key={k}>
              <rect x={cx - 15 + k * 34} y={k === 0 ? 92 : 102} width="30" height={k === 0 ? 62 : 52} fill={GOLD} stroke={GOLD_DARK} />
              <rect x={cx - 12 + k * 34} y={k === 0 ? 96 : 106} width="24" height={k === 0 ? 54 : 44} fill="#3a4d7a" />
              <Figure x={cx + k * 34} y={k === 0 ? 146 : 146} s={k === 0 ? 2.4 : 1.8} fill={k === 0 ? '#c43a3a' : '#e0c89a'} />
            </g>
          ))}
        </g>
      )}
      {(d.reredos === 'screen' || d.reredos === 'retablo') && (
        <g>
          <path d={`M${apseX0 + 4},${step - 26} V96 Q${cx},64 ${apseX1 - 4},96 V${step - 26} Z`} fill={d.reredos === 'retablo' ? `url(#${uid}-gold)` : stone.line} stroke={d.reredos === 'retablo' ? GOLD_DARK : '#8a7d62'} />
          {[0, 1, 2].map((row) =>
            Array.from({ length: 5 - row }, (_, i) => {
              const n = 5 - row;
              const x = apseX0 + 18 + ((apseX1 - apseX0 - 36) * (i + 0.5)) / n;
              const y = 196 - row * 34;
              return (
                <g key={`${row}${i}`}>
                  <path d={`M${x - 7},${y} V${y - 22} ${d.reredos === 'screen' ? `L${x},${y - 30} L${x + 7},${y - 22}` : `A7,7 0 0 1 ${x + 7},${y - 22}`} V${y} Z`} fill={d.reredos === 'retablo' ? '#6b3a1a' : '#00000030'} />
                  <Figure x={x} y={y - 1} s={1.5} fill={d.reredos === 'retablo' ? '#f0e2c0' : '#f3ecdc'} />
                </g>
              );
            }),
          )}
        </g>
      )}

      {/* Steps up to the sanctuary, and its floor */}
      <rect x={FAR.x0} y={step} width={FAR.x1 - FAR.x0} height={FAR.floor - step} fill={floorFill} />
      {[0, 3, 6].map((k) => <line key={k} x1={FAR.x0} x2={FAR.x1} y1={step + k} y2={step + k} stroke="#00000030" />)}

      {/* Cathedra */}
      {(() => {
        const color = d.cathedra === 'wood' ? WOOD : d.cathedra === 'marble' ? marble : '#d9d0bb';
        const [x, y, w] = cathedraApse ? [cx, 196, 20] : [152, 216, 14];
        return (
          <g>
            <rect x={x - w * 0.7} y={y + 2} width={w * 1.4} height="5" fill={stone.line} />
            <path d={`M${x - w / 2},${y} V${y - w * 1.6} Q${x},${y - w * 2} ${x + w / 2},${y - w * 1.6} V${y} Z`} fill={color} stroke={EDGE} strokeWidth="0.9" />
            <rect x={x - w / 2 - 2} y={y - w * 0.6} width={w + 4} height={w * 0.6} fill={color} stroke={EDGE} strokeWidth="0.9" />
            <rect x={x - 2.5} y={y - w * 1.45} width="5" height="6" fill="#8b1a1a" />
          </g>
        );
      })()}

      {/* Tabernacle */}
      {tabCenter && (
        <g>
          <rect x={cx - 12} y={170} width="24" height="18" fill={GOLD} stroke={GOLD_DARK} />
          <path d={`M${cx - 12},170 L${cx},160 L${cx + 12},170`} fill={GOLD} stroke={GOLD_DARK} />
          <path d={`M${cx},174 v10 M${cx - 4},178 h8`} stroke={GOLD_DARK} strokeWidth="1.4" />
          <rect x={cx - 16} y={188} width="32" height="12" fill={stone.line} />
        </g>
      )}
      {d.tabernacle === 'side' && (
        <g>
          <rect x={258} y={196} width="12" height={step - 196} fill={stone.line} stroke="#00000044" />
          <rect x={255} y={182} width="18" height="14" fill={GOLD} stroke={GOLD_DARK} />
          <path d="M264,185 v8 M261,188 h6" stroke={GOLD_DARK} strokeWidth="1.2" />
        </g>
      )}
      {/* Sanctuary lamp before the Blessed Sacrament */}
      {d.tabernacle !== 'chapel' && (() => {
        const lx = tabCenter ? cx + 26 : 264;
        return (
          <SanctuaryLamp x={lx} top={FAR.top} y={146} />
        );
      })()}

      {/* Canopy over the altar (back posts) */}
      {(d.canopy === 'ciborium' || d.canopy === 'baldacchino') && [cx - 22, cx + 22].map((x) => (
        <rect key={x} x={x - 1.5} y={150} width="3" height={altar.top - 150 + 6} fill={d.canopy === 'baldacchino' ? GOLD_DARK : stone.line} />
      ))}

      {/* The altar */}
      <g>
        <ellipse cx={cx} cy={altar.bottom + 1} rx={(altar.x1 - altar.x0) * 0.62} ry="3" fill="#00000030" />
        <rect x={altar.x0} y={altar.top} width={altar.x1 - altar.x0} height={altar.bottom - altar.top} fill={altarColor} stroke={EDGE} strokeWidth="0.9" />
        <rect x={altar.x0} y={altar.top} width="4" height={altar.bottom - altar.top} fill="#00000018" />
        {d.altarForm === 'columns' && [-0.8, -0.27, 0.27, 0.8].map((k) => (
          <rect key={k} x={cx + k * 24 - 2} y={altar.top + 4} width="4" height={altar.bottom - altar.top - 4} fill="#00000025" />
        ))}
        {d.altarForm === 'carved' && (
          <g fill="none" stroke="#00000045">
            <circle cx={cx} cy={(altar.top + altar.bottom) / 2 + 2} r="7" />
            {[-16, 16].map((dx) => <rect key={dx} x={cx + dx - 5} y={altar.top + 8} width="10" height="14" />)}
          </g>
        )}
        {d.altarForm === 'sarcophagus' && (
          <path d={`M${altar.x0},${altar.top + 4} Q${cx},${altar.top + 20} ${altar.x1},${altar.top + 4} M${altar.x0 + 3},${altar.bottom} Q${cx},${altar.bottom - 10} ${altar.x1 - 3},${altar.bottom}`} fill="none" stroke="#00000045" />
        )}
        {/* Altar cloth */}
        <rect x={altar.x0 - 2} y={altar.top - 3} width={altar.x1 - altar.x0 + 4} height="5" fill="#fbfaf6" stroke="#d6cfbd" strokeWidth="0.5" />
      </g>

      {/* Candles and crucifix */}
      {d.candles === 'floor'
        ? [cx - 36, cx - 31, cx + 31, cx + 36].map((x) => <Candle key={x} x={x} y={step} h={34} gilt={false} />)
        : Array.from({ length: d.candles === 'gilt' ? 6 : 4 }, (_, i) => {
            const n = d.candles === 'gilt' ? 6 : 4;
            const x = altar.x0 + 4 + (i < n / 2 ? i * 7 : (altar.x1 - altar.x0 - 8) - (n - 1 - i) * 7);
            return <Candle key={i} x={x} y={altar.top - 3} h={d.candles === 'gilt' ? 20 : 14} gilt={d.candles === 'gilt'} />;
          })}
      {d.crucifix === 'altar' && <Crucifix x={cx} y={altar.top - 30} s={1.1} />}
      {d.crucifix === 'processional' && (
        <g>
          <rect x={cx + 40} y={168} width="2" height={step - 168} fill={GOLD_DARK} />
          <Crucifix x={cx + 41} y={150} s={0.8} />
        </g>
      )}
      {d.crucifix === 'suspended' && (
        <g>
          <line x1={cx} y1={FAR.top} x2={cx} y2={96} stroke="#555" strokeWidth="0.5" />
          <Crucifix x={cx} y={96} s={1.9} />
        </g>
      )}

      {/* Canopy over the altar (front posts and roof) */}
      {d.canopy === 'ciborium' && (
        <g>
          {[cx - 30, cx + 30].map((x) => <rect key={x} x={x - 2.5} y={146} width="5" height={step - 146} fill={stone.wall} stroke={stone.line} />)}
          <rect x={cx - 34} y={138} width="68" height="9" fill={stone.wall} stroke={stone.line} />
          <path d={`M${cx - 34},138 L${cx},116 L${cx + 34},138 Z`} fill={stone.wall} stroke={stone.line} />
          <path d={`M${cx},116 v-8 M${cx - 3},111 h6`} stroke={GOLD} strokeWidth="1.4" />
        </g>
      )}
      {d.canopy === 'baldacchino' && (
        <g>
          {[cx - 32, cx + 32].map((x) => (
            <g key={x}>
              <path d={`M${x},${step} ${Array.from({ length: 8 }, (_, i) => `Q${x + (i % 2 ? -4 : 4)},${step - 11 * i - 5.5} ${x},${step - 11 * (i + 1)}`).join(' ')}`} stroke={GOLD_DARK} strokeWidth="5" fill="none" />
              <path d={`M${x},${step} ${Array.from({ length: 8 }, (_, i) => `Q${x + (i % 2 ? -4 : 4)},${step - 11 * i - 5.5} ${x},${step - 11 * (i + 1)}`).join(' ')}`} stroke={GOLD} strokeWidth="3" fill="none" />
            </g>
          ))}
          <rect x={cx - 38} y={132} width="76" height="10" fill={GOLD} stroke={GOLD_DARK} />
          <path d={`M${cx - 38},142 ${Array.from({ length: 8 }, () => `q4.75,6 9.5,0`).join(' ')}`} fill={GOLD} stroke={GOLD_DARK} strokeWidth="0.6" />
          <path d={`M${cx - 36},132 Q${cx - 30},112 ${cx - 12},110 M${cx + 36},132 Q${cx + 30},112 ${cx + 12},110`} stroke={GOLD_DARK} strokeWidth="3" fill="none" />
          <circle cx={cx} cy={106} r="5" fill={GOLD} stroke={GOLD_DARK} />
          <path d={`M${cx},101 v-9 M${cx - 3},96 h6`} stroke={GOLD} strokeWidth="1.6" />
        </g>
      )}
      {d.canopy === 'suspended' && (
        <g>
          <line x1={cx - 30} y1={FAR.top} x2={cx - 30} y2={130} stroke="#555" strokeWidth="0.5" />
          <line x1={cx + 30} y1={FAR.top} x2={cx + 30} y2={130} stroke="#555" strokeWidth="0.5" />
          <path d={`M${cx - 36},130 H${cx + 36} L${cx + 30},136 H${cx - 30} Z`} fill="#e8e2d2" stroke="#9b9585" />
        </g>
      )}

      {/* Ambo */}
      {(() => {
        const color = d.ambo === 'wood' ? WOOD : d.ambo === 'marble' ? marble : '#d9d0bb';
        return (
          <g stroke={EDGE} strokeWidth="0.8">
            {/* Steps up behind, the base, the body with its carved front, the ledge, and the slanted reading desk. */}
            <path d={`M150,${step + 6} h8 v-4 h-4 v-4 h-4 Z`} fill={color} />
            <rect x={128} y={step + 2} width="26" height="4" fill={color} />
            <path d={`M130,${step + 2} V200 H152 V${step + 2} Z`} fill={color} />
            <rect x={133} y={203} width="16" height={step - 203} fill="none" stroke={d.ambo === 'wood' ? '#4a2f18' : '#00000033'} />
            {d.ambo === 'marble' ? (
              <rect x={136} y={205} width="10" height="10" fill={`url(#${uid}-gold)`} stroke="none" />
            ) : (
              <path d={`M141,205 v10 M137,209 h8`} stroke={d.ambo === 'wood' ? '#c9a46a' : '#9b917c'} strokeWidth="1.2" />
            )}
            <rect x={128} y={198} width="26" height="3" fill={color} />
            <path d="M131,198 L134,192 H150 L153,198 Z" fill={color} />
            <path d="M136,194 L141,192.4 L146,194 L141,195.6 Z" fill="#a3171b" stroke="none" />
          </g>
        );
      })()}

      {/* The arch framing the sanctuary */}
      <path d={sanctuaryArch} fill="none" stroke={stone.line} strokeWidth="5" />

      {/* Ceiling, walls, floor of the nave */}
      <path d={ceilingPath} fill={ceilingFill} stroke={stone.line} />
      {d.ceiling === 'painted' && (
        <g fill="#fffaf0" opacity="0.8">
          <ellipse cx="140" cy="18" rx="26" ry="7" />
          <ellipse cx="260" cy="24" rx="30" ry="8" />
          <Figure x={200} y={30} s={1.6} fill="#f0d8a8" />
        </g>
      )}
      {ceilingLines}
      {sideWall(-1)}
      {sideWall(1)}
      <path d={floorPath} fill={floorFill} stroke={stone.line} />
      {d.floor === 'cosmati' && (
        // Cosmati work down the center aisle: a banded strip with roundels of porphyry, serpentine, and gold,
        // each drawn whole and in perspective.
        <g>
          <path d={`M170,330 L${cx - 14},${FAR.floor} H${cx + 14} L230,330 Z`} fill="#ece4d2" stroke="#7a2a2a" strokeWidth="1.5" />
          <path d={`M176,330 L${cx - 11},${FAR.floor} M224,330 L${cx + 11},${FAR.floor}`} stroke="#2c5a3a" strokeWidth="1" />
          {[0.1, 0.36, 0.55, 0.69, 0.79, 0.87].map((f) => {
            const half = 30 * (1 - f) + 14 * f;
            const y = floorY(f);
            const rx = half * 0.62;
            const ry = rx * (0.42 - f * 0.22);
            return (
              <g key={f}>
                <ellipse cx={cx} cy={y} rx={rx} ry={ry} fill="#7a2a2a" />
                <ellipse cx={cx} cy={y} rx={rx * 0.72} ry={ry * 0.72} fill="#d9b44a" />
                <ellipse cx={cx} cy={y} rx={rx * 0.55} ry={ry * 0.55} fill="#2c5a3a" />
                <ellipse cx={cx} cy={y} rx={rx * 0.25} ry={ry * 0.25} fill="#d9b44a" />
              </g>
            );
          })}
        </g>
      )}
      {(d.floor === 'tile' || d.floor === 'stone') && (
        <g stroke="#00000026" strokeWidth="0.7">
          {[0.12, 0.3, 0.5, 0.72].map((f) => <line key={f} x1={wallX(f, -1)} x2={wallX(f, 1)} y1={floorY(f)} y2={floorY(f)} />)}
          {[-0.6, -0.3, 0, 0.3, 0.6].map((k) => <line key={k} x1={cx + k * 260} y1={330} x2={cx + k * 80} y2={FAR.floor} />)}
        </g>
      )}

      {/* Communion rail */}
      {d.rail !== 'none' && (
        <g>
          <rect x={FAR.x0 - 16} y={244} width={(FAR.x1 - FAR.x0) / 2 + 6} height="4" fill={d.rail === 'wood' ? WOOD : '#f2eee6'} stroke="#00000044" />
          <rect x={cx + 10} y={244} width={(FAR.x1 - FAR.x0) / 2 + 6} height="4" fill={d.rail === 'wood' ? WOOD : '#f2eee6'} stroke="#00000044" />
          {Array.from({ length: 18 }, (_, i) => {
            const x = FAR.x0 - 14 + i * 11.5;
            return Math.abs(x - cx) < 10 ? null : <rect key={i} x={x} y={248} width="3" height="12" rx="1.2" fill={d.rail === 'wood' ? WOOD : '#f2eee6'} stroke="#00000033" strokeWidth="0.4" />;
          })}
          <rect x={FAR.x0 - 16} y={259} width={FAR.x1 - FAR.x0 + 32} height="3" fill={d.rail === 'wood' ? WOOD : '#f2eee6'} />
        </g>
      )}

      {d.crucifix === 'rood' && (
        <g>
          <rect x={FAR.x0} y={FAR.top + 34} width={FAR.x1 - FAR.x0} height="5" fill={WOOD} />
          <Crucifix x={cx} y={FAR.top - 6} s={1.7} />
          <Figure x={cx - 30} y={FAR.top + 34} s={1.5} fill="#2f4f8a" />
          <Figure x={cx + 30} y={FAR.top + 34} s={1.5} fill="#a3191c" />
        </g>
      )}

      {/* A minor basilica: its umbraculum and tintinnabulum stand at the head of the nave */}
      {basilica && (
        <g>
          <Umbraculum x={wallX(0.84, -1) + 18} base={floorY(0.84)} />
          <Tintinnabulum x={wallX(0.84, 1) - 18} base={floorY(0.84)} />
        </g>
      )}

      {/* Pews, in two blocks with the main aisle between */}
      {[0.08, 0.2, 0.32].map((f) => {
        const y = floorY(f) - 8;
        const xl = wallX(f, -1) + 22;
        const xr = wallX(f, 1) - 22;
        return (
          <g key={f} fill={WOOD} stroke="#3e2a18" strokeWidth="0.5">
            <rect x={xl} y={y} width={cx - 18 - xl} height={12 * (1 - f)} />
            <rect x={cx + 18} y={y} width={xr - cx - 18} height={12 * (1 - f)} />
          </g>
        );
      })}

      {/* A Blessed Sacrament chapel off the nave, with its lamp */}
      {d.tabernacle === 'chapel' && (
        <g>
          <path d={`M${wallX(0.66, 1)},${floorY(0.66)} V${floorY(0.66) - 40} Q${wallX(0.72, 1)},${floorY(0.7) - 56} ${wallX(0.76, 1)},${floorY(0.76) - 38} V${floorY(0.76)} Z`} fill="#3a2418" />
          <SanctuaryLamp x={wallX(0.71, 1)} top={floorY(0.71) - 48} y={floorY(0.71) - 30} s={0.7} />
        </g>
      )}

      <rect x="0" y="0" width="400" height="330" fill={`url(#${uid}-light)`} pointerEvents="none" />
    </svg>
  );
}
