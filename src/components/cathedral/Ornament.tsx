import type { CathedralStyle } from '../../data/cathedral/options';

// Ornament by style and level. Each style grows grander in its own way: Gothic gains buttresses, pinnacles,
// gables over the doors, a gallery of kings, and flying buttresses; Romanesque arcades and deep archivolts;
// Renaissance pilasters, paired columns, and a balustrade of statues; Baroque gilded statues along the
// skyline; and so on. Drawn in three layers: behind the front, on the front, and on top of everything.

export interface Geo {
  style: CathedralStyle;
  level: number; // 0 plain, 1 rich, 2 magnificent
  x0: number;
  x1: number;
  W: number;
  eave: number;
  apex: number;
  hs: number;
  tw: number;
  towers: string;
  towerTop: number;
  doorW: number;
  doorH: number;
  wall: { fill: string; line: string };
  roof: string;
  /** Fill for windows: plain glass, or stained glass at the richer levels. */
  glass: string;
}

const GOLD = '#d4af37';
const GOLD_DARK = '#8a6d1a';
const SHADOW = '#00000026';

function Statue({ x, y, s = 1, fill = '#e2d5b6' }: { x: number; y: number; s?: number; fill?: string }) {
  return (
    <g fill={fill} stroke="#6f6047" strokeWidth="0.45">
      <path d={`M${x - 2.4 * s},${y} L${x - 2 * s},${y - 9 * s} Q${x},${y - 10.5 * s} ${x + 2 * s},${y - 9 * s} L${x + 2.4 * s},${y} Z`} />
      <circle cx={x} cy={y - 11.5 * s} r={2 * s} />
    </g>
  );
}

function Pinnacle({ x, y, h, g }: { x: number; y: number; h: number; g: Geo }) {
  return (
    <g>
      <path d={`M${x - 3},${y} L${x},${y - h} L${x + 3},${y} Z`} fill={g.wall.fill} stroke={g.wall.line} strokeWidth="0.6" />
      {g.level >= 2 && [0.3, 0.55, 0.8].map((f) => (
        <path key={f} d={`M${x - 3 * (1 - f) - 1.5},${y - h * f} l1.5,-1.5 M${x + 3 * (1 - f) + 1.5},${y - h * f} l-1.5,-1.5`} stroke={g.wall.line} strokeWidth="0.7" />
      ))}
      <circle cx={x} cy={y - h - 1} r="1" fill={g.wall.line} />
    </g>
  );
}

/** Behind the front: flying buttresses, side domes, a portico arcade. */
export function OrnamentBack({ g }: { g: Geo }) {
  const { style, level, x0, x1, W, eave, hs, wall, roof } = g;
  if (level === 0) return null;
  if (style === 'gothic' && level >= 2) {
    // Flying buttresses along the nave, seen beyond the towers.
    const side = g.towers === 'twin' ? g.tw * 0.6 : 0;
    return (
      <g>
        {[-1, 1].map((dir) => {
          const edge = dir < 0 ? x0 - side : x1 + side;
          const pier = edge + dir * 26;
          return (
            <g key={dir}>
              <rect x={pier - 4} y={eave - 6} width="8" height={300 - eave + 6} fill={wall.fill} stroke={wall.line} strokeWidth="0.6" />
              <Pinnacle x={pier} y={eave - 6} h={22} g={g} />
              <path d={`M${pier},${eave + 4} Q${pier - dir * 10},${eave - 2} ${edge - dir * 2},${eave + 18} L${edge - dir * 2},${eave + 24} Q${pier - dir * 8},${eave + 6} ${pier},${eave + 12} Z`} fill={wall.fill} stroke={wall.line} strokeWidth="0.6" />
              <path d={`M${pier},${eave + 40} Q${pier - dir * 10},${eave + 34} ${edge - dir * 2},${eave + 52} L${edge - dir * 2},${eave + 58} Q${pier - dir * 8},${eave + 42} ${pier},${eave + 48} Z`} fill={wall.fill} stroke={wall.line} strokeWidth="0.6" />
            </g>
          );
        })}
      </g>
    );
  }
  if (style === 'byzantine' && level >= 2) {
    // A cluster of domes behind the front.
    return (
      <g>
        {[-1, 1].map((dir) => (
          <g key={dir}>
            <rect x={200 + dir * W * 0.36 - W * 0.08} y={eave - 40 * hs} width={W * 0.16} height={40 * hs} fill={wall.fill} stroke={wall.line} />
            <path d={`M${200 + dir * W * 0.36 - W * 0.1},${eave - 40 * hs} A${W * 0.1},${W * 0.1} 0 0 1 ${200 + dir * W * 0.36 + W * 0.1},${eave - 40 * hs} Z`} fill={roof} />
            <path d={`M${200 + dir * W * 0.36},${eave - 40 * hs - W * 0.1} v-8 M${200 + dir * W * 0.36 - 3},${eave - 44 * hs - W * 0.1} h6`} stroke={GOLD} strokeWidth="1.4" />
          </g>
        ))}
      </g>
    );
  }
  if (style === 'mission' && level >= 1) {
    // An arcaded corridor (convento) beside the church.
    const y = 300 - 46 * hs;
    return (
      <g>
        <rect x={x1 + (g.towers === 'twin' ? g.tw * 0.6 : 0)} y={y} width={W * 0.55} height={300 - y} fill={wall.fill} stroke={wall.line} />
        <rect x={x1 + (g.towers === 'twin' ? g.tw * 0.6 : 0) - 2} y={y - 5} width={W * 0.55 + 4} height="6" fill={roof} />
        {Array.from({ length: 5 }, (_, i) => {
          const ax = x1 + (g.towers === 'twin' ? g.tw * 0.6 : 0) + 6 + i * W * 0.1;
          return <path key={i} d={`M${ax},300 V${y + 18} A${W * 0.035},${W * 0.035} 0 0 1 ${ax + W * 0.07},${y + 18} V300 Z`} fill="#4a3a2e" />;
        })}
      </g>
    );
  }
  return null;
}

/** On the front: buttresses, arcades, pilasters, columns, carving. Drawn over the walls, before the doors. */
export function OrnamentFront({ g }: { g: Geo }) {
  const { style, level, x0, x1, W, eave, hs, wall } = g;
  if (level === 0) return null;
  const parts: JSX.Element[] = [];
  const bays = [x0 + W * 0.2, x1 - W * 0.2];
  switch (style) {
    case 'gothic': {
      // Buttresses between the doors, with pinnacles.
      bays.forEach((bx, i) => {
        parts.push(
          <g key={`b${i}`}>
            <path d={`M${bx - 5},300 V${eave + 30} L${bx - 3},${eave + 20} V${eave} H${bx + 3} V${eave + 20} L${bx + 5},${eave + 30} V300 Z`} fill={wall.fill} stroke={wall.line} strokeWidth="0.7" />
            <path d={`M${bx},300 V${eave} H${bx + 3} V${eave + 20} L${bx + 5},${eave + 30} V300 Z`} fill="#00000024" />
            <path d={`M${bx - 6},${eave + 60} h12 M${bx - 6},${eave + 110} h12`} stroke={wall.line} strokeWidth="1.2" />
            <Pinnacle x={bx} y={eave} h={level >= 2 ? 30 : 18} g={g} />
          </g>,
        );
      });
      // Blind tracery under the gable.
      parts.push(
        <g key="tracery" fill="none" stroke={wall.line} strokeWidth="0.7">
          {Array.from({ length: 8 }, (_, i) => {
            const ax = x0 + W * 0.1 + i * W * 0.1;
            return <path key={i} d={`M${ax},${eave + 34} V${eave + 26} Q${ax},${eave + 20} ${ax + W * 0.05},${eave + 18} Q${ax + W * 0.1},${eave + 20} ${ax + W * 0.1},${eave + 26} V${eave + 34}`} />;
          })}
        </g>,
      );
      // Tall stained-glass lancets above the side doors.
      [-0.3, 0.3].forEach((f) => {
        const lx = 200 + W * f;
        const bottom = 300 - g.doorH * 0.8 - (level >= 2 ? 30 : 12);
        const top = bottom - 46 * hs;
        parts.push(
          <g key={`lan${f}`}>
            {[-4.5, 4.5].map((dx) => (
              <path key={dx} d={`M${lx + dx - 3.5},${bottom} V${top + 8} Q${lx + dx - 3.5},${top + 2} ${lx + dx},${top} Q${lx + dx + 3.5},${top + 2} ${lx + dx + 3.5},${top + 8} V${bottom} Z`} fill={g.glass} stroke="#5a4a30" strokeWidth="0.8" />
            ))}
          </g>,
        );
      });
      if (level >= 2) {
        // Gargoyles on the buttresses and at the corners of the gable.
        [...bays.map((bx) => ({ x: bx, y: eave + 26, dir: bx < 200 ? -1 : 1 })), { x: x0 + 2, y: eave + 2, dir: -1 }, { x: x1 - 2, y: eave + 2, dir: 1 }].forEach((gg, i) => {
          parts.push(
            <g key={`garg${i}`}>
              <path d={`M${gg.x},${gg.y} l${gg.dir * 12},2 l${-gg.dir * 2},4 l${-gg.dir * 10},-2 Z`} fill="#6b6253" stroke="#3a3328" strokeWidth="0.6" />
              <circle cx={gg.x + gg.dir * 12} cy={gg.y + 2.5} r="2" fill="#6b6253" stroke="#3a3328" strokeWidth="0.5" />
            </g>,
          );
        });
        // Statues climbing the gable, and a gilded statue of Our Lady at its peak.
        [0.25, 0.5, 0.75].forEach((t) => {
          parts.push(<Statue key={`gl${t}`} x={x0 + (200 - x0) * t + 4} y={eave - (eave - g.apex) * t - 1} s={0.8} />);
          parts.push(<Statue key={`gr${t}`} x={x1 - (x1 - 200) * t - 4} y={eave - (eave - g.apex) * t - 1} s={0.8} />);
        });
        parts.push(<Statue key="madonna" x={200} y={g.apex - 2} s={1.6} fill={GOLD} />);
        // Gallery of kings: a row of statues in niches across the front.
        parts.push(
          <g key="kings">
            <rect x={x0 + 4} y={eave + 34} width={W - 8} height="20" fill="#00000040" />
            <rect x={x0 + 4} y={eave + 54} width={W - 8} height="2" fill={wall.line} />
            {Array.from({ length: Math.round(W / 14) }, (_, i) => (
              <Statue key={i} x={x0 + 10 + i * ((W - 20) / Math.max(1, Math.round(W / 14) - 1))} y={eave + 53} s={0.9} />
            ))}
          </g>,
        );
        // Gables over the doors (gablets), with crockets.
        [-0.3, 0, 0.3].forEach((f) => {
          const cx = 200 + W * f;
          const w = (f === 0 ? g.doorW * 1.25 : g.doorW) * 1.25;
          const top = 300 - (f === 0 ? g.doorH : g.doorH * 0.8) - w * 0.9;
          parts.push(
            <g key={`gab${f}`}>
              <path d={`M${cx - w / 2},${top + w * 0.75} L${cx},${top} L${cx + w / 2},${top + w * 0.75}`} fill="none" stroke={wall.line} strokeWidth="1.6" />
              {[0.25, 0.5, 0.75].map((t) => (
                <g key={t} stroke={wall.line} strokeWidth="0.9">
                  <path d={`M${cx - (w / 2) * (1 - t)},${top + w * 0.75 * (1 - t)} l-2,-2`} />
                  <path d={`M${cx + (w / 2) * (1 - t)},${top + w * 0.75 * (1 - t)} l2,-2`} />
                </g>
              ))}
              <path d={`M${cx},${top} v-5 M${cx - 2},${top - 3} h4`} stroke={wall.line} strokeWidth="1" />
            </g>,
          );
        });
      }
      break;
    }
    case 'romanesque': {
      // Corbel table under the gable, and blind arcades.
      parts.push(
        <g key="corbel" fill="none" stroke={wall.line} strokeWidth="0.8">
          {Array.from({ length: Math.round(W / 9) }, (_, i) => {
            const ax = x0 + i * 9;
            return <path key={i} d={`M${ax},${eave + 4} A4.5,4.5 0 0 1 ${ax + 9},${eave + 4}`} />;
          })}
        </g>,
      );
      bays.forEach((bx, i) => parts.push(<rect key={`l${i}`} x={bx - 2.5} y={eave + 6} width="5" height={300 - eave - 6} fill={wall.line} opacity="0.5" />));
      if (level >= 2) {
        // Gold mosaic in the lunette over the main door.
        parts.push(
          <path key="lun" d={`M${200 - g.doorW * 0.62},${300 - g.doorH + g.doorW * 0.62} A${g.doorW * 0.62},${g.doorW * 0.62} 0 0 1 ${200 + g.doorW * 0.62},${300 - g.doorH + g.doorW * 0.62} Z`} fill={GOLD} stroke={GOLD_DARK} />,
        );
        // A dwarf gallery: an open arcade on columns across the front, and deep archivolts at the doors.
        const gy = eave + 26;
        parts.push(
          <g key="gallery">
            <rect x={x0 + 6} y={gy - 12} width={W - 12} height="16" fill="#3b332c" />
            {Array.from({ length: Math.round(W / 12) + 1 }, (_, i) => {
              const ax = x0 + 6 + i * ((W - 12) / Math.round(W / 12));
              return (
                <g key={i}>
                  <rect x={ax - 1.2} y={gy - 8} width="2.4" height="12" fill={wall.fill} />
                  <path d={`M${ax},${gy - 8} A${(W - 12) / Math.round(W / 12) / 2},5 0 0 1 ${ax + (W - 12) / Math.round(W / 12)},${gy - 8}`} fill="none" stroke={wall.fill} strokeWidth="2" />
                </g>
              );
            })}
          </g>,
        );
        [-0.3, 0, 0.3].forEach((f) => {
          const cx = 200 + W * f;
          const w = f === 0 ? g.doorW * 1.25 : g.doorW;
          const h = f === 0 ? g.doorH : g.doorH * 0.8;
          parts.push(
            <g key={`arch${f}`} fill="none" stroke={wall.line} strokeWidth="1.2">
              {[1.35, 1.6, 1.85].map((k) => (
                <path key={k} d={`M${cx - (w * k) / 2},300 V${300 - h + w / 2} A${(w * k) / 2},${(w * k) / 2} 0 0 1 ${cx + (w * k) / 2},${300 - h + w / 2} V300`} />
              ))}
            </g>,
          );
        });
      }
      break;
    }
    case 'renaissance':
    case 'baroque': {
      // Pilasters (or engaged columns) dividing the lower storey into bays, with an entablature.
      const cols = level >= 2 ? [0.06, 0.12, 0.34, 0.4, 0.6, 0.66, 0.88, 0.94] : [0.08, 0.37, 0.63, 0.92];
      parts.push(
        <g key="cols">
          {cols.map((f) => (
            <g key={f}>
              <rect x={x0 + W * f - 3} y={eave + 4} width="6" height={300 - eave - 4} fill={wall.fill} stroke={wall.line} strokeWidth="0.6" />
              <rect x={x0 + W * f + 1} y={eave + 8} width="2" height={300 - eave - 8} fill="#00000022" />
              <rect x={x0 + W * f - 4} y={eave + 4} width="8" height="4" fill={wall.fill} stroke={wall.line} strokeWidth="0.6" />
            </g>
          ))}
          <rect x={x0 - 2} y={eave - 2} width={W + 4} height="7" fill={wall.fill} stroke={wall.line} strokeWidth="0.8" />
        </g>,
      );
      // Niches with statues in the upper storey.
      [-1, 1].forEach((dir) => {
        const nx = 200 + dir * W * 0.16;
        parts.push(
          <g key={`n${dir}`}>
            <path d={`M${nx - 5},${eave - 18} V${eave - 40} A5,5 0 0 1 ${nx + 5},${eave - 40} V${eave - 18} Z`} fill={SHADOW} />
            <Statue x={nx} y={eave - 19} s={1.1} />
          </g>,
        );
      });
      if (style === 'baroque') {
        // A broken, curved pediment over the main door.
        const top = 300 - g.doorH - 18;
        parts.push(
          <path key="ped" d={`M${200 - g.doorW},${top + 10} Q${200 - g.doorW * 0.9},${top - 6} ${200 - g.doorW * 0.25},${top - 2} M${200 + g.doorW * 0.25},${top - 2} Q${200 + g.doorW * 0.9},${top - 6} ${200 + g.doorW},${top + 10}`} fill="none" stroke={wall.line} strokeWidth="2.4" />,
        );
        if (level >= 2) {
          // Gilded cornices.
          parts.push(<rect key="gilt" x={x0 - 2} y={eave - 2} width={W + 4} height="2" fill={GOLD} />);
          // A gilded cartouche over the door.
          parts.push(
            <g key="cart">
              <ellipse cx={200} cy={top - 8} rx="7" ry="9" fill={GOLD} stroke={GOLD_DARK} />
              <path d={`M200,${top - 13} v10 M196,${top - 9} h8`} stroke={GOLD_DARK} strokeWidth="1.2" />
            </g>,
          );
        }
      }
      if (level >= 2) {
        // Round windows (oculi) and a balustrade on the lower storey.
        parts.push(
          <g key="bal">
            {Array.from({ length: Math.round(W / 6) }, (_, i) => (
              <rect key={i} x={x0 + 2 + i * 6} y={eave - 9} width="2.4" height="7" rx="1" fill={wall.fill} stroke={wall.line} strokeWidth="0.4" />
            ))}
            <rect x={x0} y={eave - 11} width={W} height="2.5" fill={wall.line} />
          </g>,
        );
      }
      break;
    }
    case 'neoclassical': {
      // A frieze, and acroteria at the corners of the pediment.
      const pedY = eave - 26 * hs;
      parts.push(
        <g key="frieze">
          {Array.from({ length: Math.round((W * 0.84) / 10) }, (_, i) => (
            <rect key={i} x={x0 + W * 0.08 + i * 10 + 2} y={eave + 9} width="3" height="6" fill={wall.line} opacity="0.6" />
          ))}
          <Statue x={x0 + W * 0.1} y={eave + 8} s={0.8} />
          <Statue x={x1 - W * 0.1} y={eave + 8} s={0.8} />
        </g>,
      );
      if (level >= 2) {
        // Sculpture in the pediment, and statues on top.
        parts.push(
          <g key="tymp">
            {[-0.26, -0.13, 0, 0.13, 0.26].map((f) => (
              <Statue key={f} x={200 + W * f} y={eave + 7} s={1.15 - Math.abs(f) * 2} />
            ))}
            <Statue x={200} y={pedY - 1} s={1.5} />
            <Statue x={x0 + W * 0.09} y={eave + 7} s={1.2} />
            <Statue x={x1 - W * 0.09} y={eave + 7} s={1.2} />
          </g>,
        );
      }
      break;
    }
    case 'mission': {
      // Bells in the parapet, and scrolls.
      parts.push(
        <g key="bells">
          {[-0.12, 0.12].map((f) => (
            <g key={f}>
              <path d={`M${200 + W * f - 6},${eave - 20 * hs} v-12 a6,6 0 0 1 12,0 v12 Z`} fill="#3a2f28" />
              <path d={`M${200 + W * f - 3},${eave - 22 * hs} q3,-8 6,0 Z`} fill={GOLD} />
            </g>
          ))}
        </g>,
      );
      if (level >= 2) {
        // A carved frontispiece around the main door, in the Spanish Baroque (Churrigueresque) manner.
        const top = 300 - g.doorH - 34;
        parts.push(
          <g key="retablo">
            <rect x={200 - g.doorW * 1.3} y={top} width={g.doorW * 2.6} height={300 - top} fill="#d9c08f" stroke="#a88b56" />
            {[-1.1, -0.85, 0.85, 1.1].map((f) => (
              <path key={f} d={`M${200 + g.doorW * f},300 V${top + 6} M${200 + g.doorW * f - 3},${top + 20} h6 M${200 + g.doorW * f - 3},${top + 40} h6 M${200 + g.doorW * f - 2.5},${top + 60} l5,4`} stroke="#a88b56" strokeWidth="1.6" />
            ))}
            <path d={`M${200 - g.doorW * 0.6},${top + 14} Q200,${top - 10} ${200 + g.doorW * 0.6},${top + 14}`} fill="none" stroke="#a88b56" strokeWidth="2" />
            <Statue x={200} y={top + 26} s={1.1} fill="#f3ead4" />
          </g>,
        );
      }
      break;
    }
    case 'byzantine': {
      // Arcaded bands of small round-headed windows.
      parts.push(
        <g key="arcade">
          {Array.from({ length: Math.round(W / 16) }, (_, i) => {
            const ax = x0 + 8 + i * 16;
            return <path key={i} d={`M${ax},${eave + 30} V${eave + 20} A4,4 0 0 1 ${ax + 8},${eave + 20} V${eave + 30} Z`} fill={g.glass} />;
          })}
        </g>,
      );
      if (level >= 2) {
        // Gold mosaics in the lunettes over the doors.
        [-0.3, 0, 0.3].forEach((f) => {
          const cx = 200 + W * f;
          const w = f === 0 ? g.doorW * 1.25 : g.doorW;
          const h = f === 0 ? g.doorH : g.doorH * 0.8;
          parts.push(
            <g key={`mos${f}`}>
              <path d={`M${cx - w / 2},${300 - h + w / 2} A${w / 2},${w / 2} 0 0 1 ${cx + w / 2},${300 - h + w / 2} Z`} fill={GOLD} stroke={GOLD_DARK} />
              <Statue x={cx} y={300 - h + w / 2} s={w / 30} fill="#6b2d8a" />
            </g>,
          );
        });
        parts.push(<path key="apsemos" d={`M${200 - W * 0.36},${eave} A${W * 0.36},${W * 0.24} 0 0 1 ${200 + W * 0.36},${eave}`} fill="none" stroke={GOLD} strokeWidth="3" />);
      }
      break;
    }
    case 'modern': {
      // Sculptural fins, and at the highest level a great cross of light through the front.
      parts.push(
        <g key="fins" fill={wall.line} opacity="0.6">
          {[0.06, 0.94].map((f) => <rect key={f} x={x0 + W * f - 2} y={eave} width="4" height={300 - eave} />)}
        </g>,
      );
      if (level >= 2) {
        // The front rises to a point 80 units above the eave; the cross runs from near the top to the doors.
        const top = eave - 62 * hs;
        const bottom = 300 - g.doorH - 10;
        parts.push(
          <g key="cross">
            <rect x={200 - 7} y={top - 3} width="14" height={bottom - top + 6} fill="#fff3b0" opacity="0.5" />
            <rect x={200 - 4.5} y={top} width="9" height={bottom - top} fill="#fffbe6" stroke="#e8d27a" />
            <rect x={200 - W * 0.2} y={top + (bottom - top) * 0.25} width={W * 0.4} height="9" fill="#fffbe6" stroke="#e8d27a" />
          </g>,
        );
      }
      break;
    }
  }
  return <g>{parts}</g>;
}

/** On top of everything: statues along the skyline, crockets on spires, gilding. */
export function OrnamentTop({ g }: { g: Geo }) {
  const { style, level, x0, x1, W, eave, hs } = g;
  if (level < 2) return null;
  // A ring of columns around the drum of the dome, in the classical styles.
  const colonnade =
    g.towers === 'dome' && (style === 'renaissance' || style === 'baroque' || style === 'neoclassical') ? (
      <g>
        {Array.from({ length: 9 }, (_, i) => (
          <rect key={i} x={200 - W * 0.27 + i * W * 0.0675 - 1.5} y={eave - 95 * hs + 2} width="3" height={60 * hs - 4} fill={g.wall.fill} stroke={g.wall.line} strokeWidth="0.5" />
        ))}
        <rect x={200 - W * 0.29} y={eave - 97 * hs} width={W * 0.58} height="4" fill={g.wall.fill} stroke={g.wall.line} strokeWidth="0.6" />
      </g>
    ) : null;
  if (style === 'neoclassical') return colonnade;
  if (style === 'baroque' || style === 'renaissance') {
    // Statues along the skyline of the lower storey, and flaming urns.
    const xs = [x0 + 6, x0 + W * 0.2, x1 - W * 0.2, x1 - 6];
    return (
      <g>
        {colonnade}
        {xs.map((x, i) => (style === 'baroque' ? <Statue key={i} x={x} y={eave - 10} s={1.2} fill={i % 3 === 0 ? GOLD : '#efe6d0'} /> : <Statue key={i} x={x} y={eave - 10} s={1.1} />))}
        {style === 'baroque' && [x0 + W * 0.32, x1 - W * 0.32].map((x) => (
          <g key={x}>
            <path d={`M${x - 3},${eave - 70 * hs} h6 l-1,-6 h-4 Z`} fill={GOLD} />
            <path d={`M${x},${eave - 76 * hs} q3,-5 0,-9 q-3,4 0,9`} fill="#e0741e" />
          </g>
        ))}
      </g>
    );
  }
  if (style === 'gothic' && (g.towers === 'twin' || g.towers === 'single')) {
    // Tall pinnacles at the corners of the towers.
    const xs = g.towers === 'twin'
      ? [x0 - g.tw * 0.6, x0 + g.tw * 0.4, x1 - g.tw * 0.4, x1 + g.tw * 0.6]
      : [200 - g.tw / 2, 200 + g.tw / 2];
    const top = g.towers === 'twin' ? g.towerTop : g.towerTop - 40 * hs;
    return <g>{xs.map((x) => <Pinnacle key={x} x={x} y={top} h={34} g={g} />)}</g>;
  }
  return null;
}
