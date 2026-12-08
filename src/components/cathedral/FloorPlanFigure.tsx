import type { CathedralDesign } from '../../data/cathedral/options';

// An overhead plan of the new cathedral, with the altar at the top (traditionally the east) and the main
// doors at the bottom. One fixed scale for every design, with room around for chapels, the residence,
// and the forecourt.

const SCALE: Record<string, number> = { '800': 0.74, '1500': 0.86, '2500': 1, '4000': 1.12, '6000': 1.22, '10000': 1.32 };
const WALL = '#3d3428';
const FLOOR = '#f6f0e2';
const SANCTUARY = '#efe1bf';
const ROOM = '#ece3cf';
const PEW = '#c9b48c';
const GARDEN = '#cfe0b8';

function Label({ x, y, children, size = 7, anchor = 'middle' }: { x: number; y: number; children: string; size?: number; anchor?: 'start' | 'middle' | 'end' }) {
  return (
    <text x={x} y={y} textAnchor={anchor} fontSize={size} fill="#6b5a40" fontFamily="Georgia, serif" fontStyle="italic">
      {children}
    </text>
  );
}

/** Altar, the cathedra (behind it in the apse, or to the side), and the ambo. */
function Sanctuary({ x, y, s, cathedraSide }: { x: number; y: number; s: number; cathedraSide: boolean }) {
  const cx = cathedraSide ? x - 24 * s : x;
  const cy = cathedraSide ? y - 10 * s : y - 22 * s;
  return (
    <g>
      <rect x={x - 10 * s} y={y - 5 * s} width={20 * s} height={10 * s} fill="#fff" stroke={WALL} strokeWidth="1" />
      <path d={`M${cx - 4 * s},${cy} h${8 * s} v${7 * s} h${-8 * s} Z M${cx - 5 * s},${cy - 2 * s} h${10 * s}`} fill="#8b1a1a" stroke="#8b1a1a" />
      <rect x={x + 20 * s} y={y + 6 * s} width={6 * s} height={6 * s} fill="#fff" stroke={WALL} />
      <Label x={x} y={y + 18 * s} size={6}>altar</Label>
      {/* Beside the chair, inside the walls: to the right in the apse, to the left at the side. */}
      <Label x={cathedraSide ? cx - 6 * s : cx + 6 * s} y={cy + 4 * s} size={6} anchor={cathedraSide ? 'end' : 'start'}>cathedra</Label>
      <Label x={x + 23 * s} y={y + 19 * s} size={5}>ambo</Label>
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

/** A small apsidal chapel opening outward from a wall in direction (dx, dy). */
function Chapel({ x, y, dx, dy, s, label }: { x: number; y: number; dx: number; dy: number; s: number; label?: string }) {
  const r = 13 * s;
  const ang = Math.atan2(dy, dx);
  const px = -Math.sin(ang);
  const py = Math.cos(ang);
  const a = { x: x + px * r, y: y + py * r };
  const b = { x: x - px * r, y: y - py * r };
  return (
    <g>
      <path d={`M${a.x},${a.y} A${r},${r} 0 0 0 ${b.x},${b.y} Z`} fill={label ? '#f3e7c4' : SANCTUARY} stroke={WALL} strokeWidth="2" />
      <circle cx={x + dx * r * 0.5} cy={y + dy * r * 0.5} r={1.8 * s} fill={WALL} />
      {label && (
        <Label x={x + dx * (r + 3)} y={y + dy * (r + 4) + (Math.abs(dx) > 0.5 ? 2 : 0)} size={5} anchor={dx > 0.5 ? 'start' : dx < -0.5 ? 'end' : 'middle'}>
          {label}
        </Label>
      )}
    </g>
  );
}

interface Spot {
  x: number;
  y: number;
  dx: number;
  dy: number;
}

export default function FloorPlanFigure({ d, added = [] }: { d: CathedralDesign; added?: string[] }) {
  const s = SCALE[d.size] ?? 0.86;
  const front = 415;
  const cx = 160;
  let body: JSX.Element;
  let sanctuary = { x: cx, y: 120 };
  let crossing: { x: number; y: number; r: number } | null = null;
  let frontWidth = 0;
  let entrance = front;
  // Places for chapels, the apse (for a ring of chapels), the chancel (for choir stalls), the sacristy, and
  // the outer edges of the church (for the residence and cloister).
  let spots: Spot[] = [];
  let apse: { x: number; y: number; r: number } | null = null;
  let chancel: { x0: number; x1: number; y0: number; y1: number } | null = null;
  let sacristy = { x: cx + 40, y: 100, w: 40 * s, h: 50 * s };
  let edge = { left: cx - 60, right: cx + 60, top: 60 };
  const extra: JSX.Element[] = [];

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
    // Chapels on the diagonal sides of the octagon.
    // Chapels on the faces of the octagon: the two eastern diagonals first, then north and south.
    spots = [1.75, 1.25, 1, 0].map((k) => {
      const a = Math.PI * k;
      return { x: cx + r * 0.924 * Math.cos(a), y: cy + r * 0.924 * Math.sin(a), dx: Math.cos(a), dy: Math.sin(a) };
    });
    apse = { x: cx, y: cy - r * 0.9, r: r * 0.25 };
    chancel = { x0: cx - r * 0.3, x1: cx + r * 0.3, y0: cy - r * 0.62, y1: cy - r * 0.4 };
    sacristy = { x: cx + r * 0.55, y: cy - r * 1.05, w: 40 * s, h: 34 * s };
    edge = { left: cx - r, right: cx + r, top: cy - r };
    body = (
      <g>
        <polygon points={pts} fill={FLOOR} stroke={WALL} strokeWidth="3" />
        <circle cx={cx} cy={cy} r={r * 0.72} fill="none" stroke={WALL} strokeDasharray="2 4" />
        <circle cx={cx} cy={cy} r={r * 0.32} fill={SANCTUARY} stroke="#bfa877" />
        {/* Seats in rings around the altar on three sides, open toward the apse in the east (the top). */}
        {[0.4, 0.47, 0.54, 0.61, 0.68].map((f) => {
          const R = r * f;
          const a0 = -Math.PI / 6;
          const a1 = (7 * Math.PI) / 6;
          return <path key={f} d={`M${cx + R * Math.cos(a0)},${cy + R * Math.sin(a0)} A${R},${R} 0 1 1 ${cx + R * Math.cos(a1)},${cy + R * Math.sin(a1)}`} fill="none" stroke={PEW} strokeWidth="2" strokeDasharray="10 4" />;
        })}
        <Label x={cx + r + 4} y={cy + 2} anchor="start">ambulatory</Label>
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
    spots = [0.3, 0.6].flatMap((f) => [
      { x: cx - 40 * s - (left.x - cx + 40 * s) * -f, y: ay + (left.y - ay) * f, dx: -1, dy: 0 },
      { x: cx + 40 * s + (right.x - cx - 40 * s) * f, y: ay + (right.y - ay) * f, dx: 1, dy: 0 },
    ]);
    chancel = { x0: cx + 30 * s, x1: cx + 60 * s, y0: ay + 30 * s, y1: ay + 70 * s };
    sacristy = { x: cx + 40 * s, y: ay - 10 - 34 * s, w: 44 * s, h: 34 * s };
    edge = { left: left.x, right: right.x, top: ay - 10 };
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
    parts.push(<rect key="nave" x={cx - outer} y={naveTop} width={outer * 2} height={len} fill={FLOOR} stroke={WALL} strokeWidth="3" />);
    if (d.plan === 'latin-cross') {
      const td = 64 * s;
      const tw = outer + 58 * s;
      const stalls = d.choir === 'chancel' || d.choir === 'both';
      const choir = (stalls ? 84 : 56) * s;
      const choirTop = naveTop - td - choir;
      parts.push(<rect key="transept" x={cx - tw} y={naveTop - td} width={tw * 2} height={td} fill={FLOOR} stroke={WALL} strokeWidth="3" />);
      parts.push(<rect key="choir" x={cx - nw / 2} y={choirTop} width={nw} height={choir + 2} fill={SANCTUARY} stroke={WALL} strokeWidth="3" />);
      parts.push(<path key="apse" d={`M${cx - nw / 2},${choirTop} A${nw / 2},${nw / 2} 0 0 1 ${cx + nw / 2},${choirTop}`} fill={SANCTUARY} stroke={WALL} strokeWidth="3" />);
      parts.push(<rect key="cover" x={cx - nw / 2 + 1.5} y={naveTop - td - 2} width={nw - 3} height="6" fill={SANCTUARY} />);
      // Seats in the transepts, facing the crossing.
      [-1, 1].forEach((dir) => {
        const xs = Array.from({ length: Math.max(0, Math.floor((tw - nw / 2 - 26 * s) / 7)) }, (_, i) => cx + dir * (nw / 2 + 10 + i * 7));
        parts.push(
          <g key={`tp${dir}`} stroke={PEW} strokeWidth="2">
            {xs.map((x) => (
              <g key={x}>
                <line x1={x} x2={x} y1={naveTop - td + 8} y2={naveTop - td / 2 - 5} />
                <line x1={x} x2={x} y1={naveTop - td / 2 + 5} y2={naveTop - 8} />
              </g>
            ))}
          </g>,
        );
      });
      crossing = { x: cx, y: naveTop - td / 2, r: nw / 2 };
      sanctuary = { x: cx, y: choirTop + 25 * s };
      apse = { x: cx, y: choirTop, r: nw / 2 };
      chancel = { x0: cx - nw / 2 + 3, x1: cx + nw / 2 - 3, y0: choirTop + 56 * s, y1: naveTop - td - 2 };
      sacristy = { x: cx + nw / 2, y: choirTop, w: 44 * s, h: choir };
      // Chapels on the east side of the transepts, then on the aisles.
      spots = [
        { x: cx - tw + 22 * s, y: naveTop - td, dx: 0, dy: -1 },
        { x: cx + tw - 22 * s, y: naveTop - td, dx: 0, dy: -1 },
        { x: cx - outer, y: naveTop + len * 0.45, dx: -1, dy: 0 },
        { x: cx + outer, y: naveTop + len * 0.45, dx: 1, dy: 0 },
      ];
      edge = { left: cx - tw, right: cx + tw, top: choirTop - nw / 2 };
      parts.push(<Label key="lt" x={cx - tw + 4} y={naveTop - 4} anchor="start">transept</Label>);
      parts.push(<Label key="rt" x={cx + tw - 4} y={naveTop - 4} anchor="end">transept</Label>);
    } else {
      parts.push(<path key="apse" d={`M${cx - nw / 2},${naveTop} A${nw / 2},${nw / 2} 0 0 1 ${cx + nw / 2},${naveTop}`} fill={SANCTUARY} stroke={WALL} strokeWidth="3" />);
      parts.push(<rect key="sanct" x={cx - nw / 2 + 1.5} y={naveTop + 1.5} width={nw - 3} height={50 * s} fill={SANCTUARY} />);
      sanctuary = { x: cx, y: naveTop + 14 * s };
      apse = { x: cx, y: naveTop, r: nw / 2 };
      chancel = { x0: cx - nw / 2 + 3, x1: cx + nw / 2 - 3, y0: naveTop + 36 * s, y1: naveTop + 60 * s };
      sacristy = { x: cx + outer, y: naveTop, w: 40 * s, h: 55 * s };
      spots = [0.38, 0.68].flatMap((f) => [
        { x: cx - outer, y: naveTop + len * f, dx: -1, dy: 0 },
        { x: cx + outer, y: naveTop + len * f, dx: 1, dy: 0 },
      ]);
      edge = { left: cx - outer, right: cx + outer, top: naveTop - nw / 2 };
    }
    const colTop = d.plan === 'latin-cross' ? naveTop + 6 : naveTop + 60 * s;
    const cols = Math.floor((front - 26 - colTop) / (22 * s));
    for (let i = 0; i <= cols; i++) {
      const y = colTop + i * 22 * s;
      parts.push(<rect key={`cl${i}`} x={cx - nw / 2 - 2.5} y={y} width="5" height="5" fill={WALL} />);
      parts.push(<rect key={`cr${i}`} x={cx + nw / 2 - 2.5} y={y} width="5" height="5" fill={WALL} />);
    }
    parts.push(<Pews key="pews" x={cx} y0={(d.plan === 'latin-cross' ? naveTop : naveTop + 64 * s) + 10} y1={front - 30} w={nw - 8} />);
    parts.push(<Label key="nave" x={cx} y={front - 70 * s}>nave</Label>);
    parts.push(<Label key="al" x={cx - nw / 2 - aw / 2} y={naveTop + len * 0.24} size={6}>aisle</Label>);
    parts.push(<Label key="ar" x={cx + nw / 2 + aw / 2} y={naveTop + len * 0.24} size={6}>aisle</Label>);
    body = <g>{parts}</g>;
  }

  // ---- Chapels ----
  const chapelCount = { none: 0, two: 2, four: 4, chevet: 0 }[d.chapels] ?? 0;
  const chapelSpots = spots.slice(0, chapelCount);
  // The Blessed Sacrament chapel, if the tabernacle is to be kept in one: the first chapel, or one of its own.
  const sacramentSpot = d.tabernacle === 'chapel' ? (chapelSpots[0] ?? spots[0]) : null;
  chapelSpots.forEach((p, i) => extra.push(<Chapel key={`ch${i}`} {...p} s={s} label={p === sacramentSpot ? 'Blessed Sacrament' : i === 1 ? 'Lady Chapel' : undefined} />));
  if (sacramentSpot && !chapelSpots.includes(sacramentSpot)) extra.push(<Chapel key="bs" {...sacramentSpot} s={s} label="Blessed Sacrament" />);
  if (d.chapels === 'chevet' && apse) {
    // An ambulatory around the apse, with five radiating chapels.
    const ra = apse.r + 16 * s;
    extra.push(
      <path key="amb" d={`M${apse.x - ra},${apse.y + 4} A${ra},${ra} 0 0 1 ${apse.x + ra},${apse.y + 4}`} fill="none" stroke={WALL} strokeWidth="3" />,
      <Label key="ambl" x={apse.x + ra + 30 * s} y={apse.y - ra * 0.2}>ambulatory</Label>,
    );
    [-0.9, -0.45, 0, 0.45, 0.9].forEach((k, i) => {
      const a = -Math.PI / 2 + k * (Math.PI / 2);
      extra.push(<Chapel key={`cv${i}`} x={apse.x + ra * Math.cos(a)} y={apse.y + ra * Math.sin(a)} dx={Math.cos(a)} dy={Math.sin(a)} s={s} label={i === 2 ? 'Lady Chapel' : undefined} />);
    });
  }

  // ---- Choir and organ ----
  if ((d.choir === 'chancel' || d.choir === 'both') && chancel) {
    const { x0, x1, y0, y1 } = chancel;
    extra.push(
      <g key="stalls" stroke="#8a6d4a" strokeWidth="1.6">
        {[x0 + 10, x0 + 14, x1 - 6, x1 - 2].map((x) => <line key={x} x1={x} x2={x} y1={y0} y2={y1} />)}
      </g>,
      <rect key="organ" x={x0} y={y0} width="7" height={Math.max(8, (y1 - y0) * 0.7)} fill="#b8892b" stroke={WALL} />,
      <Label key="ol" x={x0 + 1} y={y0 - 2} size={4.5} anchor="start">organ</Label>,
      <Label key="cl" x={(x0 + x1) / 2} y={y1 - 1} size={5}>choir</Label>,
    );
  }
  if (d.choir === 'gallery' || d.choir === 'both') {
    extra.push(
      <rect key="gal" x={cx - Math.max(frontWidth * 0.42, 46)} y={entrance - 42} width={Math.max(frontWidth * 0.84, 92)} height="22" fill="#fbf8f0" fillOpacity="0.85" stroke="#b8892b" strokeWidth="1.4" strokeDasharray="4 2" />,
      <Label key="gl" x={cx} y={entrance - 28} size={5.5}>organ and choir loft (above)</Label>,
    );
  }

  // ---- Crypt (below the sanctuary, dashed) ----
  if (d.crypt !== 'none') {
    extra.push(
      <rect key="crypt" x={sanctuary.x - 32 * s} y={sanctuary.y - 26 * s} width={64 * s} height={46 * s} fill="none" stroke="#7a5a8a" strokeWidth="1.4" strokeDasharray="3 3" />,
      <Label key="cryl" x={sanctuary.x + 46 * s} y={sanctuary.y + 22 * s} size={5}>{d.crypt === 'church' ? 'crypt church (below)' : 'crypt (below)'}</Label>,
    );
  }

  // ---- Sacristy ----
  extra.push(
    <rect key="sac" x={sacristy.x} y={sacristy.y} width={sacristy.w} height={sacristy.h} fill={ROOM} stroke={WALL} strokeWidth="2" />,
    <Label key="sacl" x={sacristy.x + sacristy.w / 2} y={sacristy.y + sacristy.h / 2 + 2} size={6}>sacristy</Label>,
  );
  const treasuryH = d.plan === 'latin-cross' ? sacristy.h - 18 * s : sacristy.h;
  if (d.sacristy === 'large') {
    extra.push(
      // Kept clear of the chapel on the east side of a transept, which opens just below it.
      <rect key="tre" x={sacristy.x + sacristy.w} y={sacristy.y} width={sacristy.w * 0.8} height={treasuryH} fill="#efe0b8" stroke={WALL} strokeWidth="2" />,
      <Label key="trel" x={sacristy.x + sacristy.w * 1.4} y={sacristy.y + treasuryH / 2 + 2} size={6}>treasury</Label>,
    );
  }

  // ---- Residence and offices, beside the church ----
  const rx = Math.max(edge.right, sacristy.x + sacristy.w * (d.sacristy === 'large' ? 1.8 : 1)) + 18;
  const ry = 170;
  const building = (x: number, y: number, w: number, h: number, label: string, key: string) => (
    <g key={key}>
      <rect x={x} y={y} width={w} height={h} fill={ROOM} stroke={WALL} strokeWidth="2" />
      <Label x={x + w / 2} y={y + h / 2 + 2} size={5.5}>{label}</Label>
    </g>
  );
  if (d.residence === 'close') {
    extra.push(
      <rect key="garden" x={rx + 6} y={ry + 34} width="66" height="60" fill={GARDEN} stroke="#8aa070" />,
      building(rx, ry, 78, 32, 'rectory', 'r1'),
      building(rx, ry + 96, 78, 32, 'archbishop’s residence', 'r2'),
      building(rx + 74, ry + 34, 30, 60, 'chancery', 'r3'),
      building(rx + 6, ry + 132, 66, 26, 'parish hall', 'r4'),
    );
  } else if (d.residence === 'residence') {
    extra.push(building(rx, ry, 70, 34, 'rectory', 'r1'), building(rx, ry + 44, 70, 40, 'archbishop’s residence', 'r2'));
  } else if (d.residence === 'rectory') {
    extra.push(building(rx, ry, 70, 34, 'rectory', 'r1'));
  }

  const resW0 = d.residence === 'close' ? 104 : d.residence === 'none' ? 0 : 70;
  // ---- Buildings added since the dedication, in a column beyond the residence ----
  const ax = rx + (resW0 ? resW0 + 14 : 0);
  const addedRooms = [
    added.includes('museum') && { label: 'museum and treasury', h: 40 },
    added.includes('pilgrim') && { label: 'pilgrim center', h: 34 },
    added.includes('choirSchool') && { label: 'choir school', h: 44 },
  ].filter(Boolean) as { label: string; h: number }[];
  let ay = 170;
  for (const r of addedRooms) {
    extra.push(building(ax, ay, 66, r.h, r.label, `add-${r.label}`));
    ay += r.h + 10;
  }
  if (added.includes('mausoleum')) {
    extra.push(
      <rect key="maus" x={cx - frontWidth / 2 + 6} y={entrance - 150} width={frontWidth - 12} height="100" fill="none" stroke="#5a6a7a" strokeWidth="1.3" strokeDasharray="5 3" />,
      <Label key="mausl" x={cx} y={entrance - 54} size={5.5}>mausoleum (below)</Label>,
    );
  }

  // ---- Forecourt and cloister ----
  if (d.forecourt === 'plaza') {
    extra.push(
      <rect key="plaza" x={cx - frontWidth * 0.8} y={entrance + 2} width={frontWidth * 1.6} height="48" fill="#e6ddc8" stroke="#b8ab8e" />,
      <path key="pz" d={`M${cx - frontWidth * 0.8},${entrance + 18} h${frontWidth * 1.6} M${cx - frontWidth * 0.8},${entrance + 34} h${frontWidth * 1.6}`} stroke="#cfc3a8" />,
      <Label key="pl" x={cx} y={entrance + 44}>plaza</Label>,
    );
  } else if (d.forecourt === 'atrium') {
    const w = frontWidth * 1.1;
    extra.push(
      <rect key="atr" x={cx - w / 2} y={entrance + 2} width={w} height="70" fill={FLOOR} stroke={WALL} strokeWidth="2.5" />,
      <rect key="atg" x={cx - w / 2 + 12} y={entrance + 14} width={w - 24} height="46" fill={GARDEN} />,
      <circle key="fn" cx={cx} cy={entrance + 37} r="7" fill="#9cc3de" stroke={WALL} />,
      ...Array.from({ length: 8 }, (_, i) => <circle key={`ac${i}`} cx={cx - w / 2 + 12 + (i * (w - 24)) / 7} cy={entrance + 64} r="1.8" fill={WALL} />),
      <Label key="al" x={cx} y={entrance + 80}>atrium</Label>,
    );
  } else if (d.forecourt === 'cloister') {
    const size = 92 * s;
    const x = edge.left - size - 14;
    const y = 220;
    extra.push(
      <rect key="clo" x={x} y={y} width={size} height={size} fill={FLOOR} stroke={WALL} strokeWidth="2.5" />,
      <rect key="clg" x={x + 12} y={y + 12} width={size - 24} height={size - 24} fill={GARDEN} />,
      <circle key="clw" cx={x + size / 2} cy={y + size / 2} r="5" fill="#9cc3de" />,
      ...Array.from({ length: 6 }, (_, i) => (
        <g key={`cc${i}`} fill={WALL}>
          <circle cx={x + 12 + (i * (size - 24)) / 5} cy={y + 12} r="1.6" />
          <circle cx={x + 12 + (i * (size - 24)) / 5} cy={y + size - 12} r="1.6" />
          <circle cx={x + 12} cy={y + 12 + (i * (size - 24)) / 5} r="1.6" />
          <circle cx={x + size - 12} cy={y + 12 + (i * (size - 24)) / 5} r="1.6" />
        </g>
      )),
      <Label key="cll" x={x + size / 2} y={y + size + 12}>cloister</Label>,
    );
  }

  // Frame from just above the highest part of the church to just below the forecourt. The width (and so the
  // scale) is fixed for every design, so a bigger cathedral really looks bigger.
  const top = Math.min(140, (apse ? apse.y - apse.r - (d.chapels === 'chevet' ? 50 * s : 0) : edge.top) - 40, sacristy.y - 30);
  const bottom = entrance + (d.forecourt === 'atrium' ? 95 : d.forecourt === 'plaza' ? 65 : 30);
  const baptX = d.plan === 'centralized' ? cx - 118 * s * 0.6 - 22 : cx - frontWidth / 2 - 18;
  // Widen the frame, if need be, to hold everything drawn beside the church.
  const resW = (d.residence === 'close' ? 110 : d.residence === 'none' ? 0 : 76) + (addedRooms.length ? (resW0 ? 14 : 0) + 66 : 0);
  const xs = [
    -110, 430,
    edge.left - 40, edge.right + 40, baptX - 30,
    resW ? rx + resW + 8 : 0,
    sacristy.x + sacristy.w * (d.sacristy === 'large' ? 1.8 : 1) + 8,
    d.forecourt === 'cloister' ? edge.left - 92 * s - 30 : 0,
    d.forecourt === 'plaza' ? cx - frontWidth * 0.8 - 10 : 0,
    d.forecourt === 'plaza' ? cx + frontWidth * 0.8 + 10 : 0,
    d.towers === 'campanile' ? cx + frontWidth / 2 + 62 : 0,
    d.chapels === 'chevet' && apse ? apse.x + apse.r + 16 * s + 80 : 0,
  ];
  const vx0 = Math.min(...xs);
  const vx1 = Math.max(...xs);
  const vb = `${vx0} ${top} ${vx1 - vx0} ${bottom - top}`;
  return (
    <svg viewBox={vb} className="cathedral-figure" role="img" aria-label="Floor plan of the new cathedral">
      <rect x={vx0} y={top} width={vx1 - vx0} height={bottom - top} fill="#fbf8f0" />
      <g transform={`translate(${vx1 - 25},${top + 22})`}>
        <path d="M0,-12 L4,2 L0,0 L-4,2 Z" fill="#8b1a1a" />
        <text x="0" y="12" textAnchor="middle" fontSize="7" fill="#6b5a40">E</text>
      </g>
      {/* Keyed by plan, so switching plans redraws the building from scratch. */}
      <g key={d.plan}>
        {extra.filter((e) => String(e.key).startsWith('ch') || String(e.key).startsWith('cv') || e.key === 'bs')}
        {body}
        {extra.filter((e) => !(String(e.key).startsWith('ch') || String(e.key).startsWith('cv') || e.key === 'bs'))}
      </g>
      {crossing && (d.towers === 'dome' || d.plan === 'centralized') && (
        <circle cx={crossing.x} cy={crossing.y} r={crossing.r} fill="none" stroke="#8b1a1a" strokeDasharray="4 3" strokeWidth="1.2" />
      )}
      {crossing && d.towers === 'spire' && <rect x={crossing.x - 8} y={crossing.y - 8} width="16" height="16" fill="none" stroke="#8b1a1a" strokeDasharray="3 2" />}
      <Sanctuary x={sanctuary.x} y={sanctuary.y} s={s} cathedraSide={d.cathedraPlace === 'side'} />

      {/* Narthex and doors */}
      <rect x={cx - frontWidth / 2} y={entrance - 18} width={frontWidth} height="18" fill={ROOM} stroke={WALL} strokeWidth="2" />
      <Label x={cx} y={entrance - 6}>narthex</Label>
      {[-0.3, 0, 0.3].map((f) => (
        <rect key={f} x={cx + frontWidth * f - 6} y={entrance - 1} width="12" height="3" fill="#fbf8f0" />
      ))}
      {/* Baptistery near the entrance */}
      <circle cx={baptX} cy={entrance - 30} r="14" fill="#e3eef5" stroke={WALL} strokeWidth="2" />
      <circle cx={baptX} cy={entrance - 30} r="5" fill="#9cc3de" />
      <Label x={baptX} y={entrance - 10} size={6}>baptistery</Label>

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
