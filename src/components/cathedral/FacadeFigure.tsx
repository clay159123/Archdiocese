import { useId } from 'react';
import type { CathedralDesign, CathedralStyle } from '../../data/cathedral/options';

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
const ROOF: Record<string, string> = { slate: '#4b5660', copper: '#5fa38d', tile: '#b25a35', lead: '#878d93' };
const GLASS = '#30496e';
const GOLD = '#d4af37';
const DOOR = '#5a3a22';

const WIDTH: Record<string, number> = { '800': 150, '1500': 190, '2500': 230, '4000': 265, '6000': 280, '10000': 292 };
const HEIGHT: Record<string, number> = { '800': 0.82, '1500': 0.92, '2500': 1, '4000': 1.06, '6000': 1.12, '10000': 1.18 };

function Cross({ x, y, s = 1, color = GOLD }: { x: number; y: number; s?: number; color?: string }) {
  return <path d={`M${x},${y - 12 * s} v${12 * s} M${x - 4 * s},${y - 8 * s} h${8 * s}`} stroke={color} strokeWidth={1.8 * s} />;
}

/** A doorway: pointed, round, or square-headed. */
function Portal({ x, w, h, shape, sculpture }: { x: number; w: number; h: number; shape: 'pointed' | 'round' | 'square'; sculpture: string }) {
  const y = 300;
  const top = y - h;
  const d =
    shape === 'pointed'
      ? `M${x - w / 2},${y} V${top + w * 0.5} Q${x - w / 2},${top} ${x},${top - w * 0.15} Q${x + w / 2},${top} ${x + w / 2},${top + w * 0.5} V${y} Z`
      : shape === 'round'
        ? `M${x - w / 2},${y} V${top + w / 2} A${w / 2},${w / 2} 0 0 1 ${x + w / 2},${top + w / 2} V${y} Z`
        : `M${x - w / 2},${y} V${top} H${x + w / 2} V${y} Z`;
  const tympanumY = shape === 'square' ? top + w * 0.1 : top + w * 0.5;
  return (
    <g>
      {/* Recessed frame */}
      <path d={d} fill="#00000022" transform={`translate(${x}, ${y}) scale(1.18) translate(${-x}, ${-y})`} />
      <path d={d} fill={DOOR} stroke="#2e1d10" strokeWidth="0.8" />
      {shape !== 'square' && <path d={`M${x - w / 2},${tympanumY} H${x + w / 2}`} stroke="#2e1d10" strokeWidth="1.2" />}
      <path d={`M${x},${tympanumY + 2} V${y}`} stroke="#2e1d10" strokeWidth="0.8" />
      {sculpture !== 'plain' && shape !== 'square' && (
        <g fill="#e8dcc0" stroke="#a8977a" strokeWidth="0.4">
          {/* Christ in glory in the tympanum, with figures on either side for richer portals */}
          <ellipse cx={x} cy={tympanumY - w * 0.18} rx={w * 0.09} ry={w * 0.16} />
          <circle cx={x} cy={tympanumY - w * 0.37} r={w * 0.05} />
          {sculpture === 'rich' && (
            <>
              <ellipse cx={x - w * 0.25} cy={tympanumY - w * 0.08} rx={w * 0.05} ry={w * 0.09} />
              <ellipse cx={x + w * 0.25} cy={tympanumY - w * 0.08} rx={w * 0.05} ry={w * 0.09} />
            </>
          )}
        </g>
      )}
      {sculpture === 'rich' && (
        <g fill="#e8dcc0" stroke="#a8977a" strokeWidth="0.4">
          {/* Jamb figures */}
          {[-1, 1].map((side) =>
            [0, 1].map((i) => (
              <rect key={`${side}${i}`} x={x + side * (w / 2 + 2 + i * 5) - 2} y={y - h * 0.62} width="4" height={h * 0.45} rx="2" />
            )),
          )}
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

/** A tower shaft with openings and a cap in the style. */
function Tower({ x, w, top, style, wall, roof, pattern }: { x: number; w: number; top: number; style: CathedralStyle; wall: { fill: string; line: string }; roof: string; pattern: string }) {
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
          <path d={`M${x - 2},${top} L${cx},${top - w * 2.1} L${x + w + 2},${top} Z`} fill={roof} stroke="#00000033" />
          {[x, x + w].map((px) => <path key={px} d={`M${px - 3},${top} L${px},${top - 18} L${px + 3},${top} Z`} fill={wall.fill} stroke={wall.line} />)}
          <Cross x={cx} y={top - w * 2.1} />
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
      {style !== 'modern' && <path d={opening(top + 60)} fill={GLASS} />}
      <rect x={x - 1} y={top} width={w + 2} height="3" fill={wall.line} />
      {cap}
    </g>
  );
}

export default function FacadeFigure({ d }: { d: CathedralDesign }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const style = d.style as CathedralStyle;
  const wall = WALL[d.material] ?? WALL.limestone;
  const roof = ROOF[d.roof] ?? ROOF.slate;
  const W = WIDTH[d.size] ?? 190;
  const hs = HEIGHT[d.size] ?? 1;
  const x0 = 200 - W / 2;
  const x1 = 200 + W / 2;
  const eave = 300 - 130 * hs;
  const pattern = `${uid}-wall`;
  const sky = `${uid}-sky`;
  const tw = W * 0.24;
  const towerTop = eave - 70 * hs;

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
  const statueCount = d.statues === 'many' ? 7 : d.statues === 'few' ? 3 : 0;
  const statueY = eave - 4;

  // Zoom out so the tallest part (spires, dome, tower) fits, keeping the proportions: a huge cathedral looks huge.
  const tallest = Math.min(
    0,
    d.towers === 'twin' || d.towers === 'single' ? towerTop - (d.towers === 'single' ? 40 * hs : 0) - tw * (style === 'gothic' ? 2.1 : 1.1) - 20 : 0,
    d.towers === 'dome' ? eave - 95 * hs - W * 0.3 - 40 : 0,
    d.towers === 'spire' ? apex - 150 * hs - 20 : 0,
    d.towers === 'campanile' ? towerTop - 30 * hs - tw * 0.8 * (style === 'gothic' ? 2.1 : 1.1) - 20 : 0,
  );
  const vbH = 330 - tallest;
  const vbW = (vbH * 400) / 330;
  return (
    <svg viewBox={`${200 - vbW / 2} ${tallest} ${vbW} ${vbH}`} className="cathedral-figure" role="img" aria-label="The west front of the new cathedral">
      <defs>
        <linearGradient id={sky} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#bcd3e8" />
          <stop offset="1" stopColor="#f4efe2" />
        </linearGradient>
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
        <path d={`M194,${eave + 22} V${eave - 6} ${portalShape === 'pointed' ? 'Q194,' + (eave - 18) + ' 200,' + (eave - 22) + ' Q206,' + (eave - 18) + ' 206,' + (eave - 6) : 'A6,6 0 0 1 206,' + (eave - 6)} V${eave + 22} Z`} fill={GLASS} />
      ) : null}

      {/* Statues in niches */}
      {statueCount > 0 && (
        <g>
          {Array.from({ length: statueCount }, (_, i) => {
            const sx = x0 + (W * (i + 1)) / (statueCount + 1);
            return (
              <g key={i}>
                <path d={`M${sx - 5},${statueY} V${statueY - 20} A5,5 0 0 1 ${sx + 5},${statueY - 20} V${statueY} Z`} fill="#00000022" />
                <ellipse cx={sx} cy={statueY - 9} rx="2.6" ry="8" fill="#efe6d0" />
                <circle cx={sx} cy={statueY - 19} r="2.2" fill="#efe6d0" />
              </g>
            );
          })}
        </g>
      )}

      {/* Doors */}
      <Portal x={200} w={doorW * 1.25} h={doorH} shape={portalShape} sculpture={d.portal} />
      <Portal x={200 - W * 0.3} w={doorW} h={doorH * 0.8} shape={portalShape} sculpture={d.portal === 'rich' ? 'simple' : 'plain'} />
      <Portal x={200 + W * 0.3} w={doorW} h={doorH * 0.8} shape={portalShape} sculpture={d.portal === 'rich' ? 'simple' : 'plain'} />

      {/* Towers */}
      {d.towers === 'twin' && (
        <>
          <Tower x={x0 - tw * 0.6} w={tw} top={towerTop} style={style} wall={wall} roof={roof} pattern={pattern} />
          <Tower x={x1 - tw * 0.4} w={tw} top={towerTop} style={style} wall={wall} roof={roof} pattern={pattern} />
        </>
      )}
      {d.towers === 'single' && <Tower x={200 - tw / 2} w={tw} top={towerTop - 40 * hs} style={style} wall={wall} roof={roof} pattern={pattern} />}
      {d.towers === 'campanile' && <Tower x={x1 + 18} w={tw * 0.8} top={towerTop - 30 * hs} style={style} wall={wall} roof={roof} pattern={pattern} />}

      {/* People at the steps, always the same size: they show how big the cathedral is. */}
      <g fill="#3b3a44">
        {[x0 - 14, 200 + W * 0.12, 200 + W * 0.17, x1 + 10].map((px, i) => (
          <g key={i}>
            <circle cx={px} cy={300 - 9.2} r="1.4" />
            <path d={`M${px - 1.6},${300} L${px - 1.4},${300 - 7.5} Q${px},${300 - 8.6} ${px + 1.4},${300 - 7.5} L${px + 1.6},${300} Z`} />
          </g>
        ))}
      </g>
      {/* A cross on the front */}
      {style !== 'renaissance' && style !== 'baroque' && d.towers !== 'single' && (
        <Cross x={200} y={style === 'mission' ? eave - 75 * hs : style === 'byzantine' ? eave - W * 0.32 : style === 'modern' ? eave - 80 * hs : apex} s={1.2} color={style === 'modern' ? '#3a3a3a' : GOLD} />
      )}
      {(style === 'renaissance' || style === 'baroque') && <Cross x={200} y={eave - 70 * hs - 28 * hs - (style === 'baroque' ? 10 : 0)} s={1.2} />}
    </svg>
  );
}
