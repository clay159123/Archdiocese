import { Forecourt, SideBuildings } from './Grounds';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import type { CathedralDesign, CathedralStyle } from '../../data/cathedral/options';
import { OrnamentBack, OrnamentFront, OrnamentTop, type Geo } from './Ornament';

// The west front of the new cathedral, drawn from the design. viewBox 0 0 400 330; ground at y = 300.

const WALL: Record<string, { fill: string; line: string }> = {
  limestone: { fill: '#e9e1cd', line: '#cbbf9f' },
  sandstone: { fill: '#d7b483', line: '#b8925f' },
  granite: { fill: '#b9b7b1', line: '#93918b' },
  marble: { fill: '#f4f1ea', line: '#d9d3c6' },
  brick: { fill: '#a65638', line: '#7e3d26' },
  stucco: { fill: '#f3eadb', line: '#ddd0b8' },
  concrete: { fill: '#c9c7c1', line: '#a9a7a1' },
};
const ROOF: Record<string, string> = { slate: '#4b5660', copper: '#b87333', tile: '#b25a35', lead: '#878d93' };
const PATINA = '#5fa38d';

/** Copper starts bright and weathers to a green patina over about 25 years. */
function roofColor(roof: string, age: number): string {
  const base = ROOF[roof] ?? ROOF.slate;
  if (roof !== 'copper') return base;
  const t = Math.max(0, Math.min(1, age / 25));
  const mix = (a: string, b: string, i: number) =>
    Math.round(parseInt(a.slice(1 + i * 2, 3 + i * 2), 16) * (1 - t) + parseInt(b.slice(1 + i * 2, 3 + i * 2), 16) * t)
      .toString(16).padStart(2, '0');
  return `#${mix(base, PATINA, 0)}${mix(base, PATINA, 1)}${mix(base, PATINA, 2)}`;
}
const GLASS = '#30496e';
const GOLD = '#d4af37';
const DOOR = '#5a3a22';

const WIDTH: Record<string, number> = { '800': 150, '1500': 190, '2500': 230, '4000': 265, '6000': 280, '10000': 292 };
const HEIGHT: Record<string, number> = { '800': 0.82, '1500': 0.92, '2500': 1, '4000': 1.06, '6000': 1.12, '10000': 1.18 };

function Cross({ x, y, s = 1, color = GOLD }: { x: number; y: number; s?: number; color?: string }) {
  return <path d={`M${x},${y - 12 * s} v${12 * s} M${x - 4 * s},${y - 8 * s} h${8 * s}`} stroke={color} strokeWidth={1.8 * s} />;
}

/** A doorway: pointed, round, or square-headed. */
/** A carved statue of a saint: robe, mantle falling in a fold, head, and halo. `h` is its height. */
export function StatueFig({ x, base, h, gilt }: { x: number; base: number; h: number; gilt?: boolean }) {
  const fill = gilt ? '#d4af37' : '#e8dcc0';
  const line = gilt ? '#8a6d1a' : '#8f7f62';
  const w = h * 0.28;
  return (
    <g fill={fill} stroke={line} strokeWidth="0.45">
      <path d={`M${x - w / 2},${base} L${x - w * 0.36},${base - h * 0.72} Q${x},${base - h * 0.8} ${x + w * 0.36},${base - h * 0.72} L${x + w / 2},${base} Z`} />
      <path d={`M${x - w * 0.36},${base - h * 0.7} Q${x - w * 0.1},${base - h * 0.4} ${x + w * 0.3},${base - h * 0.15}`} fill="none" />
      <path d={`M${x - w * 0.1},${base} V${base - h * 0.3}`} fill="none" strokeWidth="0.3" />
      <circle cx={x} cy={base - h * 0.84} r={h * 0.11} fill="none" strokeWidth="0.35" />
      <circle cx={x} cy={base - h * 0.84} r={h * 0.08} />
    </g>
  );
}

const JAMB_STYLES = ['gothic', 'romanesque'];

/**
 * A doorway. Sculpture: plain (doors only), simple (a carved tympanum), or rich. Rich portals follow the
 * style: Gothic and Romanesque doors are deeply recessed, with statues on the jambs and carved bands in the
 * arch; classical styles frame the door with columns and a pediment; Byzantine sets a mosaic over it.
 */
function Portal({ x, w, h, shape, sculpture, style = 'gothic' }: { x: number; w: number; h: number; shape: 'pointed' | 'round' | 'square'; sculpture: string; style?: string }) {
  const y = 300;
  const top = y - h;
  const outline = (hw: number, t: number) =>
    shape === 'pointed'
      ? `M${x - hw},${y} V${t + hw} Q${x - hw},${t} ${x},${t - hw * 0.3} Q${x + hw},${t} ${x + hw},${t + hw} V${y} Z`
      : shape === 'round'
        ? `M${x - hw},${y} V${t + hw} A${hw},${hw} 0 0 1 ${x + hw},${t + hw} V${y} Z`
        : `M${x - hw},${y} V${t} H${x + hw} V${y} Z`;
  const d = outline(w / 2, top);
  const tympanumY = shape === 'square' ? top + w * 0.1 : top + w * 0.5;
  const rich = sculpture === 'rich';
  const jambs = rich && JAMB_STYLES.includes(style);
  const classical = rich && !jambs && style !== 'byzantine';
  // A deep, splayed doorway for jamb statues: the embrasure is wider than the door by `splay` each side.
  const splay = jambs ? Math.max(7, w * 0.26) : w * 0.09;
  return (
    <g>
      {/* Recessed frame, with carved bands (archivolts) for a sculpted portal */}
      <path d={outline(w / 2 + splay, top - splay * 0.6)} fill="#00000026" />
      {jambs && [0.33, 0.66].map((f) => (
        <path key={f} d={outline(w / 2 + splay * f, top - splay * 0.6 * f)} fill="none" stroke="#00000030" strokeWidth="0.8" />
      ))}
      {jambs &&
        [-1, 1].map((side) => {
          const sx = x + side * (w / 2 + splay * 0.5);
          return (
            <g key={side}>
              <rect x={sx - splay * 0.42} y={y - h * 0.2} width={splay * 0.84} height={h * 0.2} fill="#00000018" />
              <rect x={sx - splay * 0.4} y={y - h * 0.22} width={splay * 0.8} height="1.6" fill="#d8ccb0" />
              <StatueFig x={sx} base={y - h * 0.22} h={Math.min(h * 0.5, splay * 3.4)} />
              <path d={`M${sx - splay * 0.4},${y - h * 0.22 - Math.min(h * 0.5, splay * 3.4) - 1} h${splay * 0.8} l${-splay * 0.4},${-splay * 0.5} Z`} fill="#d8ccb0" stroke="#8f7f62" strokeWidth="0.4" />
            </g>
          );
        })}
      {classical && (
        <g fill="#efe6d2" stroke="#8f7f62" strokeWidth="0.5">
          {[-1, 1].map((side) => (
            <rect key={side} x={x + side * (w / 2 + 3) - 1.8} y={top - 2} width="3.6" height={h + 2} />
          ))}
          <rect x={x - w / 2 - 6} y={top - 7} width={w + 12} height="5" />
          {style === 'baroque' ? (
            <g>
              <path d={`M${x - w / 2 - 7},${top - 7} Q${x - w * 0.3},${top - 7 - w * 0.4} ${x - w * 0.14},${top - 7 - w * 0.3} V${top - 7} Z M${x + w / 2 + 7},${top - 7} Q${x + w * 0.3},${top - 7 - w * 0.4} ${x + w * 0.14},${top - 7 - w * 0.3} V${top - 7} Z`} />
              <ellipse cx={x} cy={top - 7 - w * 0.28} rx={w * 0.13} ry={w * 0.17} fill="#d4af37" stroke="#8a6d1a" />
              <path d={`M${x},${top - 7 - w * 0.4} v${w * 0.22} M${x - w * 0.06},${top - 7 - w * 0.31} h${w * 0.12}`} stroke="#8a6d1a" strokeWidth="0.8" />
            </g>
          ) : (
            <g>
              <path d={`M${x - w / 2 - 7},${top - 7} L${x},${top - 7 - w * 0.32} L${x + w / 2 + 7},${top - 7} Z`} />
              <StatueFig x={x} base={top - 8} h={w * 0.22} />
            </g>
          )}
        </g>
      )}
      <path d={d} fill={DOOR} stroke="#2e1d10" strokeWidth="0.8" />
      {shape !== 'square' && <path d={`M${x - w / 2},${tympanumY} H${x + w / 2}`} stroke="#2e1d10" strokeWidth="1.2" />}
      <path d={`M${x},${tympanumY + 2} V${y}`} stroke="#2e1d10" strokeWidth="0.8" />
      {rich && style === 'byzantine' && shape !== 'square' && (
        <path d={`M${x - w / 2 + 1},${tympanumY} V${top + w / 2} A${w / 2 - 1},${w / 2 - 1} 0 0 1 ${x + w / 2 - 1},${top + w / 2} V${tympanumY} Z`} fill="#d4af37" />
      )}
      {sculpture !== 'plain' && shape !== 'square' && (
        <g>
          {/* Christ in glory in the tympanum, in an almond-shaped mandorla; saints beside him on richer portals */}
          <path d={`M${x},${tympanumY - w * 0.42} Q${x + w * 0.16},${tympanumY - w * 0.2} ${x},${tympanumY - 1} Q${x - w * 0.16},${tympanumY - w * 0.2} ${x},${tympanumY - w * 0.42} Z`} fill={style === 'byzantine' && rich ? '#7a2a2a' : '#d9ccb0'} stroke="#8f7f62" strokeWidth="0.4" />
          <StatueFig x={x} base={tympanumY - 2} h={w * 0.34} gilt={style === 'byzantine' && rich} />
          {rich && [-1, 1].map((side) => <StatueFig key={side} x={x + side * w * 0.26} base={tympanumY - 1} h={w * 0.2} gilt={style === 'byzantine'} />)}
        </g>
      )}
    </g>
  );
}

function RoseWindow({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r + 3} fill="#00000022" />
      <circle cx={x} cy={y} r={r} fill={GLASS} stroke="#8a7d62" strokeWidth="1.5" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (Math.PI * 2 * i) / 12;
        return <line key={i} x1={x} y1={y} x2={x + r * Math.cos(a)} y2={y + r * Math.sin(a)} stroke="#c9b98f" strokeWidth="1" />;
      })}
      <circle cx={x} cy={y} r={r * 0.3} fill="#a3191c" stroke="#c9b98f" />
      <circle cx={x} cy={y} r={r * 0.7} fill="none" stroke="#c9b98f" strokeWidth="0.8" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (Math.PI * 2 * (i + 0.5)) / 12;
        return <circle key={i} cx={x + r * 0.5 * Math.cos(a)} cy={y + r * 0.5 * Math.sin(a)} r={r * 0.09} fill={i % 2 ? '#d4af37' : '#2c6a34'} />;
      })}
    </g>
  );
}

/**
 * The body of the church behind the front, shaped by the plan: transept wings for a Latin cross, side aisles
 * for a basilica, a round body under a dome for a centralized plan, a wide wedge for a fan. Shaded a little,
 * since it stands further back.
 */
function Massing({ plan, x0, x1, W, eave, hs, wall, roof, style, pattern }: {
  plan: string; x0: number; x1: number; W: number; eave: number; hs: number; style: CathedralStyle;
  wall: { fill: string; line: string }; roof: string; pattern: string;
}) {
  const block = (d: string, key: string) => (
    <g key={key}>
      <path d={d} fill={wall.fill} stroke={wall.line} />
      <path d={d} fill={`url(#${pattern})`} />
      <path d={d} fill="#00000022" />
    </g>
  );
  if (plan === 'latin-cross') {
    // Transept wings reaching out beyond the front on both sides, with their roofs.
    const reach = W * 0.42;
    const wy = eave + 22 * hs;
    const ridge = eave - (style === 'gothic' ? 40 : 18) * hs;
    return (
      <g>
        <path d={`M${x0 - reach},${wy} L200,${ridge} L${x1 + reach},${wy} Z`} fill={roof} stroke="#00000033" />
        {block(`M${x0 - reach},300 V${wy} H${x1 + reach} V300 Z`, 'wings')}
        {/* Tall windows in the transept walls */}
        {[x0 - reach * 0.62, x0 - reach * 0.25, x1 + reach * 0.25, x1 + reach * 0.62].map((wx) => (
          <path key={wx} d={style === 'gothic'
            ? `M${wx - 5},${300 - 40 * hs} V${wy + 22} Q${wx - 5},${wy + 12} ${wx},${wy + 9} Q${wx + 5},${wy + 12} ${wx + 5},${wy + 22} V${300 - 40 * hs} Z`
            : `M${wx - 5},${300 - 40 * hs} V${wy + 20} A5,5 0 0 1 ${wx + 5},${wy + 20} V${300 - 40 * hs} Z`} fill="#2e3f5e" />
        ))}
        {style === 'gothic' && [x0 - reach, x0 - reach * 0.44, x1 + reach * 0.44, x1 + reach].map((bx) => (
          <path key={bx} d={`M${bx - 4},300 V${wy + 4} L${bx},${wy - 14} L${bx + 4},${wy + 4} V300 Z`} fill={wall.fill} stroke={wall.line} />
        ))}
      </g>
    );
  }
  if (plan === 'basilica') {
    // Lower side aisles with lean-to roofs.
    const aw = W * 0.2;
    const top = eave + 45 * hs;
    return (
      <g>
        {[-1, 1].map((dir) => {
          const inner = dir < 0 ? x0 : x1;
          const outer = inner + dir * aw;
          return (
            <g key={dir}>
              <path d={`M${outer - dir * 2},${top + 6} L${inner},${top - 16 * hs} L${inner},${top} Z`} fill={roof} />
              {block(`M${outer},300 V${top + 4} L${inner},${top - 10 * hs} V300 Z`, `a${dir}`)}
              {[0.3, 0.7].map((f) => {
                const wx = inner + dir * aw * f;
                return <path key={f} d={`M${wx - 4},${300 - 30 * hs} V${top + 22} A4,4 0 0 1 ${wx + 4},${top + 22} V${300 - 30 * hs} Z`} fill="#2e3f5e" />;
              })}
            </g>
          );
        })}
      </g>
    );
  }
  if (plan === 'centralized') {
    // A wide round body with a low dome, behind the front.
    const r = W * 0.78;
    const top = eave - 10 * hs;
    return (
      <g>
        <path d={`M${200 - r},${top} A${r},${r * 0.45} 0 0 1 ${200 + r},${top} Z`} fill={roof} stroke="#00000033" />
        {block(`M${200 - r},300 V${top} H${200 + r} V300 Z`, 'drum')}
        {Array.from({ length: 6 }, (_, i) => {
          const wx = 200 - r + 14 + i * ((2 * r - 28) / 5);
          return Math.abs(wx - 200) > W / 2 + 6 ? <path key={i} d={`M${wx - 4},${300 - 50 * hs} V${top + 26} A4,4 0 0 1 ${wx + 4},${top + 26} V${300 - 50 * hs} Z`} fill="#2e3f5e" /> : null;
        })}
      </g>
    );
  }
  if (plan === 'fan') {
    // A broad, low wedge spreading out behind the front.
    const reach = W * 0.55;
    return (
      <g>
        <path d={`M${x0 - reach},${eave + 52 * hs} L200,${eave - 6 * hs} L${x1 + reach},${eave + 52 * hs} L${x1 + reach},${eave + 58 * hs} L200,${eave} L${x0 - reach},${eave + 58 * hs} Z`} fill={roof} />
        {block(`M${x0 - reach},300 V${eave + 56 * hs} L200,${eave + 2} L${x1 + reach},${eave + 56 * hs} V300 Z`, 'fan')}
        {[-1, 1].map((dir) => (
          <rect key={dir} x={dir < 0 ? x0 - reach + 10 : x1 + 10} y={eave + 70 * hs} width={reach - 20} height="8" fill="#2e3f5e" />
        ))}
      </g>
    );
  }
  return null;
}

/** A tower shaft with openings and a cap in the style. */
function Tower({ x, w, top, style, wall, roof, pattern, level = 1, glass = GLASS }: { x: number; w: number; top: number; style: CathedralStyle; wall: { fill: string; line: string }; roof: string; pattern: string; level?: number; glass?: string }) {
  const spireH = w * (1.7 + 0.4 * level);
  const y = 300;
  const cx = x + w / 2;
  const opening = (oy: number) =>
    style === 'gothic'
      ? `M${cx - w * 0.15},${oy + 26} V${oy + 8} Q${cx - w * 0.15},${oy} ${cx},${oy - 3} Q${cx + w * 0.15},${oy} ${cx + w * 0.15},${oy + 8} V${oy + 26} Z`
      : style === 'modern'
        ? `M${cx - w * 0.06},${oy + 30} V${oy - 4} H${cx + w * 0.06} V${oy + 30} Z`
        : `M${cx - w * 0.15},${oy + 26} V${oy + 8} A${w * 0.15},${w * 0.15} 0 0 1 ${cx + w * 0.15},${oy + 8} V${oy + 26} Z`;
  let cap: JSX.Element;
  switch (style) {
    case 'gothic':
      cap = (
        <g>
          <path d={`M${x - 2},${top} L${cx},${top - spireH} L${x + w + 2},${top} Z`} fill={roof} stroke="#00000033" />
          {level >= 2 && (
            <g>
              {/* An openwork spire: tracery bands and crockets climbing the edges */}
              {[0.2, 0.4, 0.6, 0.8].map((f) => (
                <path key={f} d={`M${x - 2 + (w / 2 + 2) * f},${top - spireH * f} H${x + w + 2 - (w / 2 + 2) * f}`} stroke="#d9cfb5" strokeWidth="1.2" />
              ))}
              {Array.from({ length: 9 }, (_, i) => {
                const f = (i + 1) / 10;
                return (
                  <g key={i} stroke={wall.line} strokeWidth="1.2">
                    <path d={`M${x - 2 + (w / 2 + 2) * f},${top - spireH * f} l-3,-2`} />
                    <path d={`M${x + w + 2 - (w / 2 + 2) * f},${top - spireH * f} l3,-2`} />
                  </g>
                );
              })}
            </g>
          )}
          {[x, x + w].map((px) => <path key={px} d={`M${px - 3},${top} L${px},${top - 18 - 8 * level} L${px + 3},${top} Z`} fill={wall.fill} stroke={wall.line} />)}
          <Cross x={cx} y={top - spireH} s={level >= 2 ? 1.5 : 1} />
        </g>
      );
      break;
    case 'romanesque':
      cap = (
        <g>
          <path d={`M${x - 2},${top} L${cx},${top - w * 0.7} L${x + w + 2},${top} Z`} fill={roof} stroke="#00000033" />
          <Cross x={cx} y={top - w * 0.7} />
        </g>
      );
      break;
    case 'baroque':
      cap = (
        <g>
          <path d={`M${x + 2},${top} Q${x - 4},${top - w * 0.5} ${cx},${top - w * 0.7} Q${x + w + 4},${top - w * 0.5} ${x + w - 2},${top} Z`} fill={roof} stroke="#00000033" />
          <rect x={cx - 3} y={top - w * 0.95} width="6" height={w * 0.25} fill={roof} />
          <circle cx={cx} cy={top - w * 0.98} r="4" fill={roof} />
          <Cross x={cx} y={top - w * 1.02} />
        </g>
      );
      break;
    case 'modern':
      cap = (
        <g>
          <rect x={x} y={top - 4} width={w} height="4" fill={wall.line} />
          <Cross x={cx} y={top - 4} s={1.4} color="#3a3a3a" />
        </g>
      );
      break;
    default:
      // Renaissance, neoclassical, mission, byzantine: a small domed cupola.
      cap = (
        <g>
          <rect x={x + w * 0.15} y={top - w * 0.35} width={w * 0.7} height={w * 0.35} fill={wall.fill} stroke={wall.line} />
          <path d={`M${x + w * 0.12},${top - w * 0.35} A${w * 0.38},${w * 0.4} 0 0 1 ${x + w * 0.88},${top - w * 0.35} Z`} fill={roof} stroke="#00000033" />
          <Cross x={cx} y={top - w * 0.75} />
        </g>
      );
  }
  return (
    <g>
      <rect x={x} y={top} width={w} height={y - top} fill={wall.fill} stroke={wall.line} />
      <rect x={x} y={top} width={w} height={y - top} fill={`url(#${pattern})`} />
      <path d={opening(top + 14)} fill="#2b2b33" />
      {style !== 'modern' && <path d={opening(top + 60)} fill={glass} stroke={level >= 1 ? '#5a4a30' : 'none'} strokeWidth="0.8" />}
      {style !== 'modern' && level >= 1 && <path d={opening(top + 106)} fill={glass} stroke="#5a4a30" strokeWidth="0.8" />}
      {style === 'gothic' && level >= 2 && [x, x + w].map((gx, i) => (
        // Gargoyles at the corners of the tower
        <path key={i} d={`M${gx},${top + 6} l${i ? 9 : -9},2 l${i ? -2 : 2},3 l${i ? -7 : 7},-1 Z`} fill="#6b6253" stroke="#3a3328" strokeWidth="0.5" />
      ))}
      <rect x={x - 1} y={top} width={w + 2} height="3" fill={wall.line} />
      {cap}
    </g>
  );
}

/** `age`: years since the cathedral was finished (copper roofs turn green). */
export default function FacadeFigure({ d, age = 0, built, condition = 100, crowd = 0, added: built2 = [] }: { d: CathedralDesign; age?: number; built?: number; condition?: number; crowd?: number; added?: string[] }) {
  // The top of the finished building, measured once drawn, so construction can rise to it.
  const contentRef = useRef<SVGGElement>(null);
  const [topY, setTopY] = useState(-170);
  useLayoutEffect(() => {
    const el = contentRef.current;
    if (!el || built === undefined) return;
    try {
      setTopY(el.getBBox().y);
    } catch {
      /* not rendered */
    }
  });
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const style = d.style as CathedralStyle;
  const wall = WALL[d.material] ?? WALL.limestone;
  const roof = roofColor(d.roof, age);
  const W = WIDTH[d.size] ?? 190;
  const hs = HEIGHT[d.size] ?? 1;
  const x0 = 200 - W / 2;
  const x1 = 200 + W / 2;
  const eave = 300 - 130 * hs;
  const pattern = `${uid}-wall`;
  const sky = `${uid}-sky`;
  const tw = W * 0.24;
  const level = d.ornament === 'magnificent' ? 2 : d.ornament === 'plain' ? 0 : 1;
  // Grander buildings have taller towers.
  const towerTop = eave - (52 + 22 * level) * hs;

  // The top of the front, by style.
  const apexH: Record<CathedralStyle, number> = { gothic: 85, romanesque: 45, renaissance: 0, baroque: 0, neoclassical: 30, mission: 0, byzantine: 0, modern: 0 };
  const apex = eave - apexH[style] * hs;
  let front: JSX.Element;
  if (style === 'renaissance' || style === 'baroque') {
    // Two storeys: the upper narrower, joined by volutes, with a pediment.
    const uw = W * 0.5;
    const ux0 = 200 - uw / 2;
    const ux1 = 200 + uw / 2;
    const utop = eave - 70 * hs;
    const ped = utop - 28 * hs;
    front = (
      <g>
        <rect x={x0} y={eave} width={W} height={300 - eave} />
        <rect x={ux0} y={utop} width={uw} height={eave - utop} />
        <path d={`M${x0 + W * 0.08},${eave} Q${ux0 - 4},${eave - 4} ${ux0},${utop + 20} L${ux0},${eave} Z M${x1 - W * 0.08},${eave} Q${ux1 + 4},${eave - 4} ${ux1},${utop + 20} L${ux1},${eave} Z`} />
        {style === 'baroque' ? (
          <path d={`M${ux0 - 4},${utop} Q${200},${ped - 18} ${ux1 + 4},${utop} L${ux1 - 8},${utop} Q${200},${ped - 4} ${ux0 + 8},${utop} Z`} />
        ) : (
          <path d={`M${ux0 - 4},${utop} L200,${ped} L${ux1 + 4},${utop} Z`} />
        )}
      </g>
    );
  } else if (style === 'mission') {
    // A curved parapet (espadaña) with bell openings.
    const top = eave - 75 * hs;
    front = (
      <path
        d={`M${x0},300 V${eave} Q${x0 + W * 0.12},${eave - 4} ${x0 + W * 0.2},${eave - 30 * hs} Q${x0 + W * 0.3},${top + 10} 200,${top} Q${x1 - W * 0.3},${top + 10} ${x1 - W * 0.2},${eave - 30 * hs} Q${x1 - W * 0.12},${eave - 4} ${x1},${eave} V300 Z`}
      />
    );
  } else if (style === 'byzantine') {
    front = <path d={`M${x0},300 V${eave} A${W / 2},${W * 0.32} 0 0 1 ${x1},${eave} V300 Z`} />;
  } else if (style === 'modern') {
    front = <path d={`M${x0},300 V${eave + 20} L200,${eave - 80 * hs} L${x1},${eave + 20} V300 Z`} />;
  } else {
    front = <path d={`M${x0},300 V${eave} L200,${apex} L${x1},${eave} V300 Z`} />;
  }

  const portalShape = style === 'gothic' ? 'pointed' : style === 'neoclassical' || style === 'modern' ? 'square' : 'round';
  const doorH = 90 * hs;
  const doorW = W * 0.16;
  const statueTiers = d.statues === 'many' ? 2 : d.statues === 'few' ? 1 : 0;

  const geo: Geo = {
    style, level, glass: level >= 1 ? `url(#${uid}-glass)` : GLASS,
    x0, x1, W, eave, apex, hs, tw, towers: d.towers, towerTop, doorW, doorH, wall, roof,
  };
  // One fixed scale for every design, room enough for the largest: a small cathedral looks small, a huge one
  // towers over the people at its steps.
  const tallest = -170;
  const vbH = 330 - tallest;
  const vbW = (vbH * 400) / 330;
  const content = (
    <g ref={contentRef}>
      {/* Behind the front: a dome or a crossing spire */}
      {d.towers === 'dome' && (
        <g>
          <rect x={200 - W * 0.28} y={eave - 95 * hs} width={W * 0.56} height={60 * hs} fill={wall.fill} stroke={wall.line} />
          {Array.from({ length: 5 }, (_, i) => (
            <rect key={i} x={200 - W * 0.24 + i * W * 0.11} y={eave - 85 * hs} width={W * 0.04} height={30 * hs} fill={GLASS} />
          ))}
          <path d={`M${200 - W * 0.3},${eave - 95 * hs} A${W * 0.3},${W * 0.3} 0 0 1 ${200 + W * 0.3},${eave - 95 * hs} Z`} fill={roof} stroke="#00000033" />
          <rect x={196} y={eave - 95 * hs - W * 0.3 - 16} width="8" height="16" fill={wall.fill} stroke={wall.line} />
          <Cross x={200} y={eave - 95 * hs - W * 0.3 - 16} />
        </g>
      )}
      {d.towers === 'spire' && (
        <g>
          <rect x={192} y={apex - 40} width="16" height="40" fill={wall.fill} stroke={wall.line} />
          <path d={`M188,${apex - 40} L200,${apex - 150 * hs} L212,${apex - 40} Z`} fill={roof} />
          <Cross x={200} y={apex - 150 * hs} />
        </g>
      )}
      {style === 'byzantine' && d.towers !== 'dome' && (
        <path d={`M${200 - W * 0.22},${eave - W * 0.26} A${W * 0.22},${W * 0.2} 0 0 1 ${200 + W * 0.22},${eave - W * 0.26} Z`} fill={roof} />
      )}

      <SideBuildings d={d} x0={x0} x1={x1} tw={tw} wall={wall} pattern={pattern} left={200 - vbW / 2} right={200 + vbW / 2} built={built2} />
      <Massing plan={d.plan} x0={x0} x1={x1} W={W} eave={eave} hs={hs} wall={wall} roof={roof} style={style} pattern={pattern} />
      <OrnamentBack g={geo} />

      {/* The front */}
      <g fill={wall.fill} stroke={wall.line} strokeWidth="1">
        {front}
      </g>
      <g fill={`url(#${pattern})`}>{front}</g>
      {style === 'byzantine' && (
        <g stroke="#b5603a" strokeOpacity="0.5" strokeWidth="3">
          {[0.4, 0.6, 0.8].map((f) => <line key={f} x1={x0} x2={x1} y1={eave + (300 - eave) * f} y2={eave + (300 - eave) * f} />)}
        </g>
      )}
      {style === 'neoclassical' && (
        <g>
          {/* Portico: columns and a pediment */}
          <path d={`M${x0 + W * 0.08},${eave + 8} L200,${eave - 26 * hs} L${x1 - W * 0.08},${eave + 8} Z`} fill={wall.fill} stroke={wall.line} />
          <rect x={x0 + W * 0.08} y={eave + 8} width={W * 0.84} height="8" fill={wall.fill} stroke={wall.line} />
          {Array.from({ length: 6 }, (_, i) => (
            <rect key={i} x={x0 + W * 0.11 + i * W * 0.148} y={eave + 16} width={W * 0.05} height={300 - eave - 16} fill="#f6f2e8" stroke={wall.line} />
          ))}
        </g>
      )}
      {style === 'modern' && (
        <g fill={GLASS} opacity="0.85">
          {Array.from({ length: 7 }, (_, i) => (
            <rect key={i} x={200 - W * 0.3 + i * W * 0.09} y={eave - 30 * hs + Math.abs(3 - i) * 14 * hs} width={W * 0.05} height={300 - doorH - 6 - (eave - 30 * hs + Math.abs(3 - i) * 14 * hs)} />
          ))}
        </g>
      )}
      {style === 'mission' && (
        <g fill="#3a2f28">
          <path d={`M194,${eave - 55 * hs} v12 a6,6 0 0 1 12,0 v-12 a6,6 0 0 0 -12,0 Z`} />
          <circle cx="200" cy={eave - 35 * hs} r="3" fill={GOLD} />
        </g>
      )}

      {/* Rose window, or a simpler window above the main door */}
      {d.rose === 'yes' ? (
        <RoseWindow x={200} y={style === 'gothic' ? eave - 10 * hs : eave + 8} r={W * (style === 'gothic' ? 0.17 : 0.13)} />
      ) : style !== 'modern' && style !== 'neoclassical' ? (
        <path d={`M194,${eave + 22} V${eave - 6} ${portalShape === 'pointed' ? 'Q194,' + (eave - 18) + ' 200,' + (eave - 22) + ' Q206,' + (eave - 18) + ' 206,' + (eave - 6) : 'A6,6 0 0 1 206,' + (eave - 6)} V${eave + 22} Z`} fill={geo.glass} stroke="#5a4a30" strokeWidth="0.6" />
      ) : null}

      <OrnamentFront g={geo} />

      {/* Statues in niches on the solid wall between the doors (never across a window): one tier for a few,
          two for a gallery of saints. A Neoclassical front sets them on the portico instead. */}
      {statueTiers > 0 && (
        <g>
          {style === 'neoclassical'
            ? (statueTiers === 1 ? [x0 + W * 0.1, 200, x1 - W * 0.1] : [x0 + W * 0.1, x0 + W * 0.25, 200, x1 - W * 0.25, x1 - W * 0.1]).map((sx, i) => (
                <g key={i}>
                  <StatueFig x={sx} base={sx === 200 ? eave - 26 * hs : eave + 8} h={22} />
                  {/* On the sloping pediment, the statues between corner and apex stand on its line */}
                </g>
              ))
            : Array.from({ length: statueTiers }, (_, t) => t).flatMap((t) =>
                [-0.44, -0.165, 0.165, 0.44].map((f) => {
                  // A sculpted portal brings its own statues beside the main door; the niches beside it then
                  // stand higher, clear of them.
                  const sx = 200 + W * f;
                  const lift = d.portal === 'rich' && Math.abs(f) < 0.2 ? doorH * 0.12 : 0;
                  const base = 300 - doorH * (t === 0 ? 0.42 : 0.04) - 2 - (t === 0 ? lift : 0);
                  if (t === 1 && lift) return null;
                  return (
                    <g key={`${t}${f}`}>
                      <path d={`M${sx - 5},${base} V${base - 20} A5,5 0 0 1 ${sx + 5},${base - 20} V${base} Z`} fill="#00000030" />
                      <rect x={sx - 5.5} y={base} width="11" height="2.5" fill={wall.line} />
                      <StatueFig x={sx} base={base} h={21} />
                    </g>
                  );
                }),
              )}
        </g>
      )}


      {/* Doors */}
      <Portal x={200} w={doorW * 1.25} h={doorH} shape={portalShape} sculpture={d.portal} style={style} />
      <Portal x={200 - W * 0.3} w={doorW} h={doorH * 0.8} shape={portalShape} sculpture={d.portal === 'rich' ? 'simple' : 'plain'} style={style} />
      <Portal x={200 + W * 0.3} w={doorW} h={doorH * 0.8} shape={portalShape} sculpture={d.portal === 'rich' ? 'simple' : 'plain'} style={style} />

      {/* Towers */}
      {d.towers === 'twin' && (
        <>
          <Tower x={x0 - tw * 0.6} w={tw} top={towerTop} style={style} wall={wall} roof={roof} pattern={pattern} level={level} glass={geo.glass} />
          <Tower x={x1 - tw * 0.4} w={tw} top={towerTop} style={style} wall={wall} roof={roof} pattern={pattern} level={level} glass={geo.glass} />
        </>
      )}
      {d.towers === 'single' && <Tower x={200 - tw / 2} w={tw} top={towerTop - 40 * hs} style={style} wall={wall} roof={roof} pattern={pattern} level={level} glass={geo.glass} />}
      {d.towers === 'campanile' && <Tower x={x1 + 18} w={tw * 0.8} top={towerTop - 30 * hs} style={style} wall={wall} roof={roof} pattern={pattern} level={level} glass={geo.glass} />}

      <OrnamentTop g={geo} />


      <Forecourt d={d} x0={x0} x1={x1} doorW={doorW} wall={wall} pattern={pattern} left={200 - vbW / 2} right={200 + vbW / 2} />

      {/* People at the steps, always the same size: they show how big the cathedral is. */}
      <g fill="#3b3a44">
        {[x0 - 14, 200 + W * 0.12, 200 + W * 0.17, x1 + 10].map((px, i) => (
          <g key={i}>
            <circle cx={px} cy={300 - 9.2} r="1.4" />
            <path d={`M${px - 1.6},${300} L${px - 1.4},${300 - 7.5} Q${px},${300 - 8.6} ${px + 1.4},${300 - 7.5} L${px + 1.6},${300} Z`} />
          </g>
        ))}
      </g>
      {/* Visitors and pilgrims: more people at the doors the more come each week */}
      {crowd > 0 && (
        <g fill="#4a4650">
          {Array.from({ length: Math.min(60, Math.round(crowd / 200)) }, (_, i) => {
            const px = x0 - 50 + ((i * 53) % (W + 100));
            const py = 302 + ((i * 37) % 22);
            const k = 0.9 + ((i * 7) % 5) * 0.06;
            const tone = ['#4a4650', '#7a3b3b', '#3b5a7a', '#5a6a3b', '#6b5a4a'][i % 5];
            return (
              <g key={i} fill={tone}>
                <circle cx={px} cy={py - 9.2 * k} r={1.4 * k} fill="#d9b48f" />
                <path d={`M${px - 1.6 * k},${py} L${px - 1.4 * k},${py - 7.5 * k} Q${px},${py - 8.6 * k} ${px + 1.4 * k},${py - 7.5 * k} L${px + 1.6 * k},${py} Z`} />
              </g>
            );
          })}
        </g>
      )}
      {/* A cross on the front */}
      {style !== 'renaissance' && style !== 'baroque' && d.towers !== 'single' && (
        <Cross s={level >= 2 ? 1.7 : 1.2} x={200} y={style === 'mission' ? eave - 75 * hs : style === 'byzantine' ? eave - W * 0.32 : style === 'modern' ? eave - 80 * hs : apex} color={style === 'modern' ? '#3a3a3a' : GOLD} />
      )}
      {(style === 'renaissance' || style === 'baroque') && <Cross x={200} y={eave - 70 * hs - 28 * hs - (style === 'baroque' ? 10 : 0)} s={1.2} />}
    </g>
  );
  // How high the building stands: nothing above the foundations at first, then the walls, the roof, and
  // last the towers, up to the top of the drawing measured from the finished design.
  const shown = built === undefined ? 1 : built < 0.12 ? 0.02 : built < 0.44 ? 0.02 + ((built - 0.12) / 0.32) * 0.53 : built < 0.6 ? 0.55 + ((built - 0.44) / 0.16) * 0.17 : built < 0.72 ? 0.72 + ((built - 0.6) / 0.12) * 0.28 : 1;
  const buildY = 300 - (300 - topY) * shown;
  const craneTop = Math.max(tallest + 10, Math.min(buildY - 50, topY - 10));
  return (
    <svg viewBox={`${200 - vbW / 2} ${tallest} ${vbW} ${vbH}`} className="cathedral-figure" role="img" aria-label="The west front of the new cathedral">
      <defs>
        <linearGradient id={sky} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#bcd3e8" />
          <stop offset="1" stopColor="#f4efe2" />
        </linearGradient>
        {/* Stained glass: small panes of jewel colors */}
        <pattern id={`${uid}-glass`} width="6" height="8" patternUnits="userSpaceOnUse">
          <rect width="6" height="8" fill="#23407a" />
          <rect x="0" y="0" width="3" height="4" fill="#a3191c" />
          <rect x="3" y="4" width="3" height="4" fill="#d4a017" />
          <rect x="3" y="0" width="3" height="4" fill="#2f6f9f" />
          <rect x="0" y="4" width="3" height="4" fill="#2c6a34" opacity="0.8" />
          <path d="M0,0 H6 V8 H0 Z M3,0 V8 M0,4 H6" stroke="#2a2418" strokeWidth="0.5" fill="none" />
        </pattern>
        <pattern id={pattern} width={d.material === 'brick' ? 10 : 18} height={d.material === 'brick' ? 5 : 10} patternUnits="userSpaceOnUse">
          {d.material === 'concrete' || d.material === 'stucco' ? (
            <path d="M0,10 H18" stroke={wall.line} strokeOpacity="0.25" strokeWidth="0.4" />
          ) : d.material === 'marble' ? (
            <path d="M0,3 Q6,6 12,2 T18,5" stroke={wall.line} strokeOpacity="0.6" strokeWidth="0.4" fill="none" />
          ) : (
            <path d={d.material === 'brick' ? 'M0,5 H10 M5,0 V2.5 M0,2.5 H10 M0,2.5 V5' : 'M0,10 H18 M9,0 V5 M0,5 H18 M0,5 V10'} stroke={wall.line} strokeWidth="0.5" fill="none" />
          )}
        </pattern>
      </defs>
      <rect x={200 - vbW / 2} y={tallest} width={vbW} height={vbH} fill={`url(#${sky})`} />
      <rect x={200 - vbW / 2} y="300" width={vbW} height="30" fill="#b9ad92" />
      <rect x={x0 - 30} y="300" width={W + 60} height="8" fill="#d8ccb0" />

      {built === undefined ? (
        // A neglected building darkens and stains as its condition falls.
        <g style={condition < 99 ? { filter: `brightness(${0.7 + 0.3 * (condition / 100)}) sepia(${(1 - condition / 100) * 0.7})` } : undefined}>{content}</g>
      ) : (
        <>
          {/* Under construction: what is built in full, the rest a faint outline, scaffolding at the line */}
          <g opacity="0.14">{content}</g>
          <defs>
            <clipPath id={`${uid}-built`}>
              <rect x={200 - vbW / 2} y={buildY} width={vbW} height={330 - buildY} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${uid}-built)`}>{content}</g>
          {built < 0.995 && (
            <g stroke="#7a6446" strokeWidth="0.8">
              {Array.from({ length: Math.ceil((W + tw * 1.4) / 9) + 1 }, (_, i) => {
                const x = x0 - tw * 0.7 + i * 9;
                return <line key={`v${i}`} x1={x} x2={x} y1={Math.max(buildY - 12, tallest)} y2={300} opacity={0.8} />;
              })}
              {Array.from({ length: Math.ceil((300 - buildY + 12) / 9) }, (_, j) => {
                const y = buildY - 12 + j * 9;
                return <line key={`h${j}`} x1={x0 - tw * 0.7} x2={x1 + tw * 0.7} y1={y} y2={y} strokeWidth="1.2" />;
              })}
              {/* A tower crane */}
              <g stroke="#c9a227" strokeWidth="2">
                <line x1={x1 + tw + 26} x2={x1 + tw + 26} y1={300} y2={craneTop} />
                <line x1={x1 + tw - 60} x2={x1 + tw + 46} y1={craneTop + 4} y2={craneTop + 4} />
                <line x1={x1 + tw + 26} x2={x1 + tw - 20} y1={craneTop - 10} y2={craneTop + 4} strokeWidth="1" />
                <line x1={x1 + tw - 40} x2={x1 + tw - 40} y1={craneTop + 4} y2={buildY - 8} strokeWidth="0.6" stroke="#444" />
                <rect x={x1 + tw + 34} y={craneTop + 2} width="10" height="7" fill="#777" stroke="none" />
              </g>
            </g>
          )}
        </>
      )}
    </svg>
  );
}
