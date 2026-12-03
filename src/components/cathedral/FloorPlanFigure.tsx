import type { CathedralDesign } from '../../data/cathedral/options';

// An overhead plan of the new cathedral, with the altar at the top (traditionally the east) and the main
// doors at the bottom. viewBox 0 0 320 440.

const SCALE: Record<string, number> = { '800': 0.74, '1500': 0.86, '2500': 1, '4000': 1.12, '6000': 1.22, '10000': 1.32 };
const WALL = '#3d3428';
const FLOOR = '#f6f0e2';
const SANCTUARY = '#efe1bf';
const PEW = '#c9b48c';

function Label({ x, y, children, size = 7 }: { x: number; y: number; children: string; size?: number }) {
  return (
    <text x={x} y={y} textAnchor="middle" fontSize={size} fill="#6b5a40" fontFamily="Georgia, serif" fontStyle="italic">
      {children}
    </text>
  );
}

/** Altar, cathedra behind it, and the ambo to one side. */
function Sanctuary({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g>
      <rect x={x - 10 * s} y={y - 5 * s} width={20 * s} height={10 * s} fill="#fff" stroke={WALL} strokeWidth="1" />
      <path d={`M${x - 4 * s},${y - 22 * s} h${8 * s} v${7 * s} h${-8 * s} Z M${x - 5 * s},${y - 24 * s} h${10 * s}`} fill="#8b1a1a" stroke="#8b1a1a" />
      <rect x={x - 26 * s} y={y + 6 * s} width={6 * s} height={6 * s} fill="#fff" stroke={WALL} />
      <Label x={x} y={y + 18 * s} size={6}>altar</Label>
      <Label x={x} y={y - 27 * s} size={6}>cathedra</Label>
      <Label x={x - 23 * s} y={y + 19 * s} size={5}>ambo</Label>
    </g>
  );
}

function Pews({ x, y0, y1, w, gap = 12 }: { x: number; y0: number; y1: number; w: number; gap?: number }) {
  const rows = Math.max(0, Math.floor((y1 - y0) / 7));
  return (
    <g stroke={PEW} strokeWidth="2">
      {Array.from({ length: rows }, (_, i) => {
        const y = y0 + i * 7;
        return (
          <g key={i}>
            <line x1={x - w / 2} x2={x - gap / 2} y1={y} y2={y} />
            <line x1={x + gap / 2} x2={x + w / 2} y1={y} y2={y} />
          </g>
        );
      })}
    </g>
  );
}

export default function FloorPlanFigure({ d }: { d: CathedralDesign }) {
  const s = SCALE[d.size] ?? 0.86;
  const front = 415;
  const cx = 160;
  let body: JSX.Element;
  let sanctuary = { x: cx, y: 120 };
  let crossing: { x: number; y: number; r: number } | null = null;
  let frontWidth = 0;
  // Where the entrance (narthex and doors) is: the front of the building.
  let entrance = front;

  if (d.plan === 'centralized') {
    const r = 118 * s;
    const cy = 245;
    frontWidth = 60 * s;
    sanctuary = { x: cx, y: cy };
    crossing = { x: cx, y: cy, r: r * 0.55 };
    const pts = Array.from({ length: 8 }, (_, i) => {
      const a = (Math.PI * 2 * i) / 8 + Math.PI / 8;
      return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
    }).join(' ');
    entrance = cy + r * 0.92 + 18;
    body = (
      <g>
        <polygon points={pts} fill={FLOOR} stroke={WALL} strokeWidth="3" />
        <circle cx={cx} cy={cy} r={r * 0.72} fill="none" stroke={WALL} strokeDasharray="2 4" />
        <circle cx={cx} cy={cy} r={r * 0.32} fill={SANCTUARY} stroke="#bfa877" />
        {/* Seating around the altar */}
        {[0.42, 0.5, 0.58, 0.66].map((f) => (
          <circle key={f} cx={cx} cy={cy} r={r * f} fill="none" stroke={PEW} strokeWidth="2" strokeDasharray="10 4" />
        ))}
        <Label x={cx + r * 0.86} y={cy}>ambulatory</Label>
      </g>
    );
  } else if (d.plan === 'fan') {
    const ay = 95;
    const len = 270 * s;
    const spread = 0.5;
    entrance = ay + len + 16;
    const left = { x: cx - len * Math.sin(spread), y: ay + len * Math.cos(spread) };
    const right = { x: cx + len * Math.sin(spread), y: ay + len * Math.cos(spread) };
    frontWidth = right.x - left.x;
    sanctuary = { x: cx, y: ay + 38 * s };
    body = (
      <g>
        <path d={`M${cx - 40 * s},${ay - 10} L${left.x},${left.y} A${len},${len} 0 0 0 ${right.x},${right.y} L${cx + 40 * s},${ay - 10} Z`} fill={FLOOR} stroke={WALL} strokeWidth="3" />
        <path d={`M${cx - 45 * s},${ay + 65 * s} A${60 * s},${40 * s} 0 0 0 ${cx + 45 * s},${ay + 65 * s} L${cx + 40 * s},${ay - 8} L${cx - 40 * s},${ay - 8} Z`} fill={SANCTUARY} stroke="#bfa877" />
        {[0.4, 0.5, 0.6, 0.7, 0.8, 0.9].map((f) => (
          <path key={f} d={`M${cx - len * f * Math.sin(spread * 0.92)},${ay + len * f * Math.cos(spread * 0.92)} A${len * f},${len * f} 0 0 0 ${cx + len * f * Math.sin(spread * 0.92)},${ay + len * f * Math.cos(spread * 0.92)}`} fill="none" stroke={PEW} strokeWidth="2" />
        ))}
      </g>
    );
  } else {
    // Latin cross and basilica: a nave with aisles, an apse at the head.
    const nw = 70 * s;
    const aw = 24 * s;
    const len = (d.plan === 'basilica' ? 270 : 200) * s;
    const naveTop = front - len;
    const outer = nw / 2 + aw;
    frontWidth = outer * 2;
    const parts: JSX.Element[] = [];
    // Nave and aisles
    parts.push(<rect key="nave" x={cx - outer} y={naveTop} width={outer * 2} height={len} fill={FLOOR} stroke={WALL} strokeWidth="3" />);
    if (d.plan === 'latin-cross') {
      const td = 64 * s;
      const tw = outer + 58 * s;
      const choir = 56 * s;
      parts.push(<rect key="transept" x={cx - tw} y={naveTop - td} width={tw * 2} height={td} fill={FLOOR} stroke={WALL} strokeWidth="3" />);
      parts.push(<rect key="choir" x={cx - nw / 2} y={naveTop - td - choir} width={nw} height={choir + 2} fill={SANCTUARY} stroke={WALL} strokeWidth="3" />);
      parts.push(<path key="apse" d={`M${cx - nw / 2},${naveTop - td - choir} A${nw / 2},${nw / 2} 0 0 1 ${cx + nw / 2},${naveTop - td - choir}`} fill={SANCTUARY} stroke={WALL} strokeWidth="3" />);
      parts.push(<rect key="cover" x={cx - nw / 2 + 1.5} y={naveTop - td - 2} width={nw - 3} height="6" fill={SANCTUARY} />);
      crossing = { x: cx, y: naveTop - td / 2, r: nw / 2 };
      sanctuary = { x: cx, y: naveTop - td - choir * 0.45 };
      parts.push(<Label key="lt" x={cx - tw + 26 * s} y={naveTop - td / 2 + 3}>transept</Label>);
      parts.push(<Label key="rt" x={cx + tw - 26 * s} y={naveTop - td / 2 + 3}>transept</Label>);
      parts.push(<Label key="cr" x={cx} y={naveTop - td / 2 + 3}>crossing</Label>);
      // Sacristy beside the choir
      parts.push(<rect key="sac" x={cx + nw / 2} y={naveTop - td - choir} width={44 * s} height={choir} fill="#ece3cf" stroke={WALL} strokeWidth="2" />);
      parts.push(<Label key="sl" x={cx + nw / 2 + 22 * s} y={naveTop - td - choir / 2 + 3} size={6}>sacristy</Label>);
    } else {
      parts.push(<path key="apse" d={`M${cx - nw / 2},${naveTop} A${nw / 2},${nw / 2} 0 0 1 ${cx + nw / 2},${naveTop}`} fill={SANCTUARY} stroke={WALL} strokeWidth="3" />);
      parts.push(<rect key="sanct" x={cx - nw / 2 + 1.5} y={naveTop + 1.5} width={nw - 3} height={50 * s} fill={SANCTUARY} />);
      sanctuary = { x: cx, y: naveTop + 14 * s };
      parts.push(<rect key="sac" x={cx + outer} y={naveTop} width={40 * s} height={55 * s} fill="#ece3cf" stroke={WALL} strokeWidth="2" />);
      parts.push(<Label key="sl" x={cx + outer + 20 * s} y={naveTop + 30 * s} size={6}>sacristy</Label>);
    }
    // Arcades between nave and aisles
    const colTop = d.plan === 'latin-cross' ? naveTop + 6 : naveTop + 56 * s;
    const cols = Math.floor((front - 26 - colTop) / (22 * s));
    for (let i = 0; i <= cols; i++) {
      const y = colTop + i * 22 * s;
      parts.push(<rect key={`cl${i}`} x={cx - nw / 2 - 2.5} y={y} width="5" height="5" fill={WALL} />);
      parts.push(<rect key={`cr${i}`} x={cx + nw / 2 - 2.5} y={y} width="5" height="5" fill={WALL} />);
    }
    parts.push(<Pews key="pews" x={cx} y0={(d.plan === 'latin-cross' ? naveTop : naveTop + 60 * s) + 10} y1={front - 30} w={nw - 8} />);
    parts.push(<Label key="nave" x={cx} y={front - 70 * s}>nave</Label>);
    parts.push(<Label key="al" x={cx - nw / 2 - aw / 2} y={front - 120 * s}>aisle</Label>);
    parts.push(<Label key="ar" x={cx + nw / 2 + aw / 2} y={front - 120 * s}>aisle</Label>);
    body = <g>{parts}</g>;
  }

  return (
    // The largest plans need more room above (the apse) and to the sides (the transepts).
    <svg viewBox={s > 1.15 ? '-40 -110 400 550' : '0 0 320 440'} className="cathedral-figure" role="img" aria-label="Floor plan of the new cathedral">
      <rect x="-40" y="-110" width="400" height="550" fill="#fbf8f0" />
      {/* Compass: the altar traditionally faces east */}
      <g transform="translate(290,30)">
        <path d="M0,-12 L4,2 L0,0 L-4,2 Z" fill="#8b1a1a" />
        <text x="0" y="12" textAnchor="middle" fontSize="7" fill="#6b5a40">E</text>
      </g>
      {/* Keyed by plan, so switching plans redraws the building from scratch. */}
      <g key={d.plan}>{body}</g>
      {crossing && (d.towers === 'dome' || d.plan === 'centralized') && (
        <circle cx={crossing.x} cy={crossing.y} r={crossing.r} fill="none" stroke="#8b1a1a" strokeDasharray="4 3" strokeWidth="1.2" />
      )}
      {crossing && d.towers === 'spire' && <rect x={crossing.x - 8} y={crossing.y - 8} width="16" height="16" fill="none" stroke="#8b1a1a" strokeDasharray="3 2" />}
      <Sanctuary x={sanctuary.x} y={sanctuary.y} s={s} />

      {/* Narthex and doors */}
      <rect x={cx - frontWidth / 2} y={entrance - 18} width={frontWidth} height="18" fill="#ece3cf" stroke={WALL} strokeWidth="2" />
      <Label x={cx} y={entrance - 6}>narthex</Label>
      {[-0.3, 0, 0.3].map((f) => (
        <rect key={f} x={cx + frontWidth * f - 6} y={entrance - 1} width="12" height="3" fill="#fbf8f0" />
      ))}
      {/* Baptistery near the entrance */}
      <circle cx={cx - frontWidth / 2 - 18} cy={entrance - 30} r="14" fill="#e3eef5" stroke={WALL} strokeWidth="2" />
      <circle cx={cx - frontWidth / 2 - 18} cy={entrance - 30} r="5" fill="#9cc3de" />
      <Label x={cx - frontWidth / 2 - 18} y={entrance - 10} size={6}>baptistery</Label>

      {/* Towers */}
      {d.towers === 'twin' && [-1, 1].map((side) => (
        <rect key={side} x={cx + side * (frontWidth / 2) - 18} y={entrance - 40} width="36" height="40" fill="#ddd2bb" stroke={WALL} strokeWidth="2.5" />
      ))}
      {d.towers === 'single' && <rect x={cx - 20} y={entrance - 42} width="40" height="42" fill="#ddd2bb" stroke={WALL} strokeWidth="2.5" />}
      {d.towers === 'campanile' && <rect x={cx + frontWidth / 2 + 22} y={entrance - 60} width="30" height="30" fill="#ddd2bb" stroke={WALL} strokeWidth="2.5" />}
      {(d.towers === 'twin' || d.towers === 'single' || d.towers === 'campanile') && (
        <Label x={d.towers === 'campanile' ? cx + frontWidth / 2 + 37 : d.towers === 'single' ? cx : cx + frontWidth / 2} y={d.towers === 'campanile' ? entrance - 64 : entrance - 44} size={6}>
          {d.towers === 'campanile' ? 'campanile' : 'tower'}
        </Label>
      )}
    </svg>
  );
}
