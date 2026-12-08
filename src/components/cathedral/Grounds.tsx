import type { CathedralDesign, CathedralStyle } from '../../data/cathedral/options';

// The buildings beside the cathedral as seen from the front: the residence and offices to the right, the
// cloister and a free-standing baptistery to the left, and the plaza or atrium before the doors. Drawn at the
// fixed scale of the people at the steps (a person is about 10 units tall), so they show the cathedral's size.
// Where there is not room in the frame, a group is drawn smaller and set back, as if farther away.

interface Wall {
  fill: string;
  line: string;
}

const GROUND = 300;
const PANE = '#5d6b7a';

function roofFor(style: CathedralStyle) {
  return style === 'mission' || style === 'romanesque' || style === 'renaissance' || style === 'byzantine' ? '#b5603a' : style === 'modern' ? '#6f6c66' : '#55606b';
}

/** A house or office: walls, rows of windows, and a gabled, hipped, or flat roof. */
function Building({ x, w, h, floors, wall, roof, kind, pattern }: { x: number; w: number; h: number; floors: number; wall: Wall; roof: string; kind: 'gable' | 'hip' | 'flat'; pattern: string }) {
  const y = GROUND - h;
  const cols = Math.max(2, Math.round(w / 13));
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={wall.fill} stroke={wall.line} />
      <rect x={x} y={y} width={w} height={h} fill={`url(#${pattern})`} />
      {Array.from({ length: floors }, (_, f) =>
        Array.from({ length: cols }, (_, c) => (
          <rect key={`${f}-${c}`} x={x + (w / cols) * (c + 0.5) - 2.2} y={y + (h / floors) * (f + 0.3)} width="4.4" height={(h / floors) * 0.45} fill={PANE} stroke={wall.line} strokeWidth="0.4" />
        )),
      )}
      <rect x={x + w / 2 - 3.5} y={GROUND - 9} width="7" height="9" fill="#6b4523" />
      {kind === 'gable' && <path d={`M${x - 3},${y} L${x + w / 2},${y - 16} L${x + w + 3},${y} Z`} fill={roof} />}
      {kind === 'hip' && <path d={`M${x - 3},${y} L${x + w * 0.22},${y - 12} H${x + w * 0.78} L${x + w + 3},${y} Z`} fill={roof} />}
      {kind === 'flat' && <rect x={x - 2} y={y - 4} width={w + 4} height="4" fill={wall.fill} stroke={wall.line} />}
    </g>
  );
}

/** A cloister seen from outside: an arcaded walk under a lean-to roof, a garden wall at the end. */
function Cloister({ x, w, wall, roof, style }: { x: number; w: number; wall: Wall; roof: string; style: CathedralStyle }) {
  const h = 26;
  const bays = Math.max(3, Math.round(w / 12));
  const bw = w / bays;
  const pointed = style === 'gothic';
  return (
    <g>
      <path d={`M${x - 2},${GROUND - h} L${x + 4},${GROUND - h - 10} H${x + w - 4} L${x + w + 2},${GROUND - h} Z`} fill={roof} />
      <rect x={x} y={GROUND - h} width={w} height={h} fill={wall.fill} stroke={wall.line} />
      {Array.from({ length: bays }, (_, i) => {
        const bx = x + i * bw + 2.5;
        const ow = bw - 5;
        const top = GROUND - h + 6;
        return (
          <path
            key={i}
            d={pointed
              ? `M${bx},${GROUND} V${top + ow * 0.5} Q${bx},${top} ${bx + ow / 2},${top} Q${bx + ow},${top} ${bx + ow},${top + ow * 0.5} V${GROUND} Z`
              : `M${bx},${GROUND} V${top + ow / 2} A${ow / 2},${ow / 2} 0 0 1 ${bx + ow},${top + ow / 2} V${GROUND} Z`}
            fill="#4f5a3f"
          />
        );
      })}
      {/* The garden glimpsed through the arches */}
      <rect x={x} y={GROUND - 7} width={w} height="3" fill="#6f8a55" opacity="0.6" />
    </g>
  );
}

/** A free-standing octagonal baptistery with a dome. */
function Baptistery({ x, wall, roof }: { x: number; wall: Wall; roof: string }) {
  const w = 44;
  const h = 40;
  return (
    <g>
      <path d={`M${x + 4},${GROUND - h} A${w / 2 - 4},${18} 0 0 1 ${x + w - 4},${GROUND - h} Z`} fill={roof} />
      <rect x={x + w / 2 - 3} y={GROUND - h - 24} width="6" height="6" fill={wall.fill} stroke={wall.line} />
      <rect x={x} y={GROUND - h} width={w} height={h} fill={wall.fill} stroke={wall.line} />
      <path d={`M${x + w * 0.25},${GROUND - h} V${GROUND} M${x + w * 0.75},${GROUND - h} V${GROUND}`} stroke={wall.line} />
      {[0.12, 0.5, 0.88].map((f) => (
        <path key={f} d={`M${x + w * f - 3},${GROUND - h + 18} v-6 a3,3 0 0 1 6,0 v6 Z`} fill={PANE} />
      ))}
      <path d={`M${x + w / 2 - 5},${GROUND} v-12 a5,5 0 0 1 10,0 v12 Z`} fill="#6b4523" />
    </g>
  );
}

/** Behind the people and the front: the side buildings. */
export function SideBuildings({ d, x0, x1, tw, wall, pattern, left, right, built = [] }: { d: CathedralDesign; x0: number; x1: number; tw: number; wall: Wall; pattern: string; left: number; right: number; built?: string[] }) {
  const style = d.style as CathedralStyle;
  const roof = roofFor(style);
  const out: JSX.Element[] = [];

  // Right: the rectory, the archbishop's residence, and the chancery.
  const rx = x1 + (d.towers === 'twin' ? tw * 0.6 : 0) + (d.towers === 'campanile' ? 18 + tw * 0.8 : 0) + 10;
  const houses: { w: number; h: number; floors: number; kind: 'gable' | 'hip' | 'flat' }[] = [];
  if (d.residence !== 'none') houses.push({ w: 52, h: 38, floors: 2, kind: style === 'modern' ? 'flat' : 'gable' });
  if (d.residence === 'residence' || d.residence === 'close') houses.push({ w: 64, h: 46, floors: 3, kind: style === 'modern' ? 'flat' : 'hip' });
  if (d.residence === 'close') houses.push({ w: 76, h: 52, floors: 3, kind: 'flat' }, { w: 48, h: 30, floors: 1, kind: style === 'modern' ? 'flat' : 'gable' });
  // Buildings added since the dedication: the museum, the pilgrim center, the choir school.
  if (built.includes('museum')) houses.push({ w: 70, h: 40, floors: 2, kind: 'flat' });
  if (built.includes('pilgrim')) houses.push({ w: 84, h: 30, floors: 1, kind: style === 'modern' ? 'flat' : 'gable' });
  if (built.includes('choirSchool')) houses.push({ w: 60, h: 46, floors: 3, kind: style === 'modern' ? 'flat' : 'hip' });
  if (houses.length) {
    const need = houses.reduce((s, h) => s + h.w + 6, 0);
    const k = Math.min(1, (right - rx - 4) / need);
    let x = 0;
    out.push(
      <g key="right" transform={`translate(${rx},${GROUND - (1 - k) * 14}) scale(${k}) translate(0,${-GROUND})`}>
        {houses.map((h, i) => {
          const el = <Building key={i} x={x} w={h.w} h={h.h} floors={h.floors} kind={h.kind} wall={wall} roof={roof} pattern={pattern} />;
          x += h.w + 6;
          return el;
        })}
        {d.residence === 'close' && <rect x={-4} y={GROUND - 8} width={x} height="8" fill={wall.fill} stroke={wall.line} />}
      </g>,
    );
  }

  // Left: the cloister and a free-standing baptistery.
  const lx = x0 - (d.towers === 'twin' ? tw * 0.6 : 0) - 10;
  const items: { w: number; draw: (x: number) => JSX.Element }[] = [];
  if (d.forecourt === 'cloister') items.push({ w: 96, draw: (x) => <Cloister key="cl" x={x} w={96} wall={wall} roof={roof} style={style} /> });
  if (d.fontPlace === 'separate') items.push({ w: 44, draw: (x) => <Baptistery key="bp" x={x} wall={wall} roof={roof} /> });
  if (items.length) {
    const need = items.reduce((s, i) => s + i.w + 8, 0);
    const k = Math.min(1, (lx - left - 4) / need);
    let x = 0;
    out.push(
      <g key="left" transform={`translate(${lx},${GROUND - (1 - k) * 14}) scale(${k}) translate(0,${-GROUND})`}>
        {items.map((it) => {
          x -= it.w + 8;
          return it.draw(x + 8);
        })}
      </g>,
    );
  }
  return <g>{out}</g>;
}

/** Before the doors: the plaza paving, or the low arcade of an atrium with its gate. */
export function Forecourt({ d, x0, x1, doorW, wall, pattern, left, right }: { d: CathedralDesign; x0: number; x1: number; doorW: number; wall: Wall; pattern: string; left: number; right: number }) {
  if (d.forecourt === 'plaza') {
    return (
      <g>
        <path d={`M${x0 - 40},${GROUND + 8} L${Math.max(left, x0 - 110)},330 H${Math.min(right, x1 + 110)} L${x1 + 40},${GROUND + 8} Z`} fill="#ddd3bc" />
        {[0.3, 0.6].map((f) => (
          <line key={f} x1={x0 - 40 - 70 * f} x2={x1 + 40 + 70 * f} y1={GROUND + 8 + 22 * f} y2={GROUND + 8 + 22 * f} stroke="#c2b69a" />
        ))}
      </g>
    );
  }
  if (d.forecourt === 'atrium') {
    const h = 30;
    const ax0 = x0 - 20;
    const ax1 = x1 + 20;
    const gate = Math.max(doorW * 1.4, 24);
    const bays = Math.max(4, Math.round((ax1 - ax0) / 16));
    const bw = (ax1 - ax0) / bays;
    const gatePath = `M${200 - gate / 2},${GROUND} V${GROUND - h + 2 + gate / 2} A${gate / 2},${gate / 2} 0 0 1 ${200 + gate / 2},${GROUND - h + 2 + gate / 2} V${GROUND} Z`;
    const screen = `M${ax0},${GROUND} V${GROUND - h} H${ax1} V${GROUND} Z ${gatePath}`;
    return (
      <g>
        <path d={`M${ax0 - 3},${GROUND - h} L${ax0 + 4},${GROUND - h - 8} H${ax1 - 4} L${ax1 + 3},${GROUND - h} Z`} fill={roofFor(d.style as CathedralStyle)} />
        {/* The wall, with the gate cut out of it so the doors of the cathedral show through. */}
        <path d={screen} fillRule="evenodd" fill={wall.fill} stroke={wall.line} />
        <path d={screen} fillRule="evenodd" fill={`url(#${pattern})`} />
        {Array.from({ length: bays }, (_, i) => {
          const bx = ax0 + i * bw + 3;
          const ow = bw - 6;
          if (Math.abs(bx + ow / 2 - 200) < gate / 2) return null;
          return <path key={i} d={`M${bx},${GROUND} V${GROUND - h + 8 + ow / 2} A${ow / 2},${ow / 2} 0 0 1 ${bx + ow},${GROUND - h + 8 + ow / 2} V${GROUND} Z`} fill="#4f5a3f" opacity="0.85" />;
        })}
        {/* The gate, with the facade seen through it */}
        <path d={gatePath} fill="none" stroke={wall.line} strokeWidth="1.5" />
        <path d={`M${200 - gate / 2 - 4},${GROUND - h - 4} L200,${GROUND - h - 16} L${200 + gate / 2 + 4},${GROUND - h - 4} Z`} fill={wall.fill} stroke={wall.line} />
      </g>
    );
  }
  return null;
}
