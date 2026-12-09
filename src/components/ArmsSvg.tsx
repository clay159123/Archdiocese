import { useId } from 'react';
import type { Arms, Tincture } from '../types';
import { CHARGES, SEE_ARMS, TINCTURES } from '../data/heraldry';

// Heraldic drawing. A charge is drawn in a unit box from -20 to 20, centered on 0,0.

const INK = '#222';

export function Charge({ id, tincture }: { id: string; tincture: Tincture }) {
  const fill = TINCTURES[tincture].css;
  const common = { fill, stroke: INK, strokeWidth: 0.9, strokeLinejoin: 'round' as const };
  switch (id) {
    case 'cross':
      return <path {...common} d="M-3,-20 h6 v11 h10 v6 h-10 v23 h-6 v-23 h-10 v-6 h10 Z" />;
    case 'mullet': {
      const pts = Array.from({ length: 10 }, (_, i) => {
        const r = i % 2 === 0 ? 19 : 7.5;
        const a = (Math.PI / 5) * i - Math.PI / 2;
        return `${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a) + 1).toFixed(1)}`;
      });
      return <polygon {...common} points={pts.join(' ')} />;
    }
    case 'fleur':
      return (
        <g {...common}>
          <path d="M0,-20 C7,-12 6,-3 0,5 C-6,-3 -7,-12 0,-20 Z" />
          <path d="M-2,2 C-8,-6 -19,-6 -17,3 C-16,8 -10,9 -8,5 C-10,8 -8,11 -4,8 Z" />
          <path d="M2,2 C8,-6 19,-6 17,3 C16,8 10,9 8,5 C10,8 8,11 4,8 Z" />
          <rect x="-9" y="5" width="18" height="4" rx="1" />
          <path d="M-3,9 L0,19 L3,9 Z" />
        </g>
      );
    case 'crescent':
      return <path {...common} d="M-15.5,-2 A16,16 0 1 0 15.5,-2 A17,17 0 0 1 -15.5,-2 Z" />;
    case 'heart':
      return <path {...common} d="M0,16 C-18,4 -17,-14 -7,-14 C-3,-14 0,-11 0,-8 C0,-11 3,-14 7,-14 C17,-14 18,4 0,16 Z" />;
    case 'crown':
      return (
        <g {...common}>
          <path d="M-16,8 L-17,-8 L-9,1 L0,-14 L9,1 L17,-8 L16,8 Z" />
          <rect x="-16" y="8" width="32" height="6" />
          <circle cx="0" cy="-15" r="2" />
          <circle cx="-17" cy="-9" r="1.8" />
          <circle cx="17" cy="-9" r="1.8" />
        </g>
      );
    case 'escallop':
      return (
        <g {...common}>
          <path d="M0,17 L-17,-3 Q-12,-17 0,-17 Q12,-17 17,-3 Z" />
          <path d="M0,17 L-10,-14 M0,17 L-4,-16 M0,17 L4,-16 M0,17 L10,-14" fill="none" />
          <path d="M-5,13 L-9,18 L9,18 L5,13" />
        </g>
      );
    case 'book':
      return (
        <g {...common}>
          <path d="M-19,-11 Q-9,-15 0,-11 Q9,-15 19,-11 L19,12 Q9,8 0,12 Q-9,8 -19,12 Z" />
          <path d="M0,-11 L0,12 M-15,-6 L-4,-7 M-15,-1 L-4,-2 M4,-7 L15,-6 M4,-2 L15,-1" fill="none" />
        </g>
      );
    case 'key':
      return (
        <g {...common}>
          <path d="M0,-20 A7,7 0 1 1 -0.1,-20 Z M0,-16 A3,3 0 1 0 0.1,-16 Z" fillRule="evenodd" />
          <rect x="-2" y="-7" width="4" height="26" />
          <path d="M2,10 h7 v4 h-3 v2 h3 v3 h-7 Z" />
        </g>
      );
    case 'anchor':
      return (
        <g {...common}>
          <circle cx="0" cy="-16" r="3.5" fill="none" strokeWidth="2.5" stroke={fill} />
          <rect x="-2" y="-13" width="4" height="29" />
          <rect x="-10" y="-9" width="20" height="3.5" />
          <path d="M-15,4 Q-13,17 0,17 Q13,17 15,4 L17,8 L13,5 Q11,13 0,13 Q-11,13 -13,5 L-17,8 Z" />
        </g>
      );
    case 'tower':
      return (
        <g {...common}>
          <path d="M-12,-14 h6 v4 h4 v-4 h4 v4 h4 v-4 h6 v8 h-2 v24 h-20 v-24 h-2 Z" />
          <path d="M-4,18 v-8 a4,4 0 0 1 8,0 v8 Z" fill={INK} />
          <rect x="-2" y="-2" width="4" height="5" fill={INK} />
        </g>
      );
    case 'rose':
      return (
        <g {...common}>
          {Array.from({ length: 5 }, (_, i) => {
            const a = (Math.PI * 2 * i) / 5 - Math.PI / 2;
            return <circle key={i} cx={(10 * Math.cos(a)).toFixed(1)} cy={(10 * Math.sin(a)).toFixed(1)} r="8.5" />;
          })}
          <circle cx="0" cy="0" r="6" fill={TINCTURES.or.css} />
        </g>
      );
    case 'monstrance':
      return (
        <g {...common}>
          {Array.from({ length: 16 }, (_, i) => {
            const a = (Math.PI * 2 * i) / 16;
            return (
              <line key={i} x1={(8 * Math.cos(a)).toFixed(1)} y1={(-6 + 8 * Math.sin(a)).toFixed(1)}
                x2={(15 * Math.cos(a)).toFixed(1)} y2={(-6 + 15 * Math.sin(a)).toFixed(1)} stroke={fill} strokeWidth="2.2" />
            );
          })}
          <circle cx="0" cy="-6" r="8" />
          <circle cx="0" cy="-6" r="4" fill="#fff" />
          <rect x="-1.5" y="2" width="3" height="12" />
          <path d="M-8,19 L-4,13 L4,13 L8,19 Z" />
        </g>
      );
    default:
      return null;
  }
}

export const SHIELD_PATH = (w: number, h: number) => `M0,0 H${w} V${h * 0.5} Q${w},${h * 0.88} ${w / 2},${h} Q0,${h * 0.88} 0,${h * 0.5} Z`;

/** One coat (a field, its division, and its charges) filling a w x h box. */
function Coat({ arms, w, h }: { arms: Arms; w: number; h: number }) {
  const t = (x: Tincture) => TINCTURES[x].css;
  const second = t(arms.second);
  const div: Record<string, JSX.Element | null> = {
    plain: null,
    'per-pale': <rect x={w / 2} y="0" width={w / 2} height={h} fill={second} />,
    'per-fess': <rect x="0" y={h / 2} width={w} height={h / 2} fill={second} />,
    'per-bend': <polygon points={`0,0 ${w},${h} 0,${h}`} fill={second} />,
    quarterly: (
      <g fill={second}>
        <rect x={w / 2} y="0" width={w / 2} height={h / 2} />
        <rect x="0" y={h / 2} width={w / 2} height={h / 2} />
      </g>
    ),
    chevron: (
      <polygon
        points={`0,${h * 0.72} ${w / 2},${h * 0.34} ${w},${h * 0.72} ${w},${h * 0.9} ${w / 2},${h * 0.52} 0,${h * 0.9}`}
        fill={second}
        stroke={INK}
        strokeWidth="0.6"
      />
    ),
    chief: <rect x="0" y="0" width={w} height={h * 0.28} fill={second} stroke={INK} strokeWidth="0.6" />,
  };
  const top = arms.division === 'chief' ? h * 0.28 : 0;
  const midY = arms.division === 'chief' ? top + (h - top) * 0.42 : h * 0.45;
  const unit = Math.min(w, h - top);
  const places: [number, number, number][] =
    arms.count === 3
      ? arms.division === 'chevron'
        ? [[w * 0.25, h * 0.25, unit * 0.27], [w * 0.75, h * 0.25, unit * 0.27], [w * 0.5, h * 0.72, unit * 0.27]]
        : [[w * 0.3, midY - unit * 0.2, unit * 0.3], [w * 0.7, midY - unit * 0.2, unit * 0.3], [w * 0.5, midY + unit * 0.22, unit * 0.3]]
      : [[w / 2, arms.division === 'chevron' ? h * 0.24 : midY, unit * (arms.division === 'chevron' ? 0.38 : 0.62)]];
  return (
    <g>
      <rect x="0" y="0" width={w} height={h} fill={t(arms.field)} />
      {div[arms.division]}
      {places.map(([x, y, size], i) => (
        <g key={i} transform={`translate(${x},${y}) scale(${(size / 40).toFixed(3)})`}>
          <Charge id={arms.charge} tincture={arms.chargeTincture} />
        </g>
      ))}
    </g>
  );
}

/** The shield: the see's arms impaled with the archbishop's own (see on the dexter, the viewer's left). */
export function Shield({ arms, w = 100, h = 120, impaled = true }: { arms: Arms; w?: number; h?: number; impaled?: boolean }) {
  const clip = `shield${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const seeArms = arms.see ?? SEE_ARMS;
  const see: Arms = { ...arms, field: seeArms.field, division: 'plain', charge: seeArms.charge, chargeTincture: seeArms.tincture, count: 1 };
  return (
    <g>
      <clipPath id={clip}>
        <path d={SHIELD_PATH(w, h)} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        {impaled ? (
          <>
            <Coat arms={see} w={w / 2} h={h} />
            <g transform={`translate(${w / 2},0)`}>
              <Coat arms={arms} w={w / 2} h={h} />
            </g>
            <line x1={w / 2} y1="0" x2={w / 2} y2={h} stroke={INK} strokeWidth="0.8" />
          </>
        ) : (
          <Coat arms={arms} w={w} h={h} />
        )}
      </g>
      <path d={SHIELD_PATH(w, h)} fill="none" stroke={INK} strokeWidth="1.2" />
    </g>
  );
}

const GALERO = '#2e6b30';
const SCARLET = '#b3121c';

/** An archbishop's full achievement: galero with ten tassels a side, double-barred cross, shield, pallium, motto. */
/** A cardinal's: the red galero with fifteen tassels a side. */
export function Achievement({ arms, pallium = true, cardinal = false }: { arms: Arms; pallium?: boolean; cardinal?: boolean }) {
  const GALERO_ = cardinal ? SCARLET : GALERO;
  const tassels = (side: -1 | 1) =>
    (cardinal ? [1, 2, 3, 4, 5] : [1, 2, 3, 4]).flatMap((n, row) =>
      Array.from({ length: n }, (_, i) => {
        const x = 150 + side * (78 + row * 7) + (i - (n - 1) / 2) * 15 * side * -1;
        const y = 92 + row * (cardinal ? 19 : 22);
        return (
          <g key={`${side}-${row}-${i}`}>
            <circle cx={x} cy={y} r="3.2" fill={GALERO_} />
            <path d={`M${x - 3.5},${y + 2} L${x},${y + 13} L${x + 3.5},${y + 2} Z`} fill={GALERO_} />
          </g>
        );
      }),
    );
  const cords = (side: -1 | 1) => (
    <path
      d={`M${150 + side * 52},48 C${150 + side * 70},60 ${150 + side * 78},70 ${150 + side * 78},88 M${150 + side * 78},88 L${150 + side * 70},110 M${150 + side * 78},88 L${150 + side * 92},110`}
      stroke={GALERO_}
      strokeWidth="1.6"
      fill="none"
    />
  );
  return (
    <svg viewBox="0 0 300 360" className="achievement" role="img" aria-label="Coat of arms">
      {/* The archiepiscopal cross, with two bars, behind the shield. */}
      <g fill={TINCTURES.or.css} stroke="#8a6d1a" strokeWidth="0.8">
        <rect x="146.5" y="36" width="7" height="290" />
        <rect x="134" y="54" width="32" height="6" />
        <rect x="124" y="70" width="52" height="6" />
      </g>
      {/* Galero */}
      <ellipse cx="150" cy="44" rx="58" ry="9" fill={GALERO_} />
      <path d="M118,44 Q120,20 150,18 Q180,20 182,44 Z" fill={GALERO_} />
      <path d="M122,40 Q150,46 178,40" stroke={cardinal ? "#7a0c12" : "#1f4d21"} fill="none" />
      {cords(-1)}
      {cords(1)}
      {tassels(-1)}
      {tassels(1)}
      <g transform="translate(95,88)">
        <Shield arms={arms} w={110} h={134} />
      </g>
      {pallium && (
        <g>
          <path d="M120,230 Q150,250 180,230" stroke="#f3f1ea" strokeWidth="7" fill="none" />
          <path d="M120,230 Q150,250 180,230" stroke="#bdb6a6" strokeWidth="0.8" fill="none" />
          <rect x="146" y="240" width="8" height="44" fill="#f3f1ea" stroke="#bdb6a6" strokeWidth="0.8" />
          <rect x="146" y="280" width="8" height="6" fill={INK} />
          <path d="M150,252 v8 M146,256 h8 M150,266 v8 M146,270 h8 M132,236 v6 M129,239 h6 M168,236 v6 M165,239 h6" stroke={INK} strokeWidth="1.6" />
        </g>
      )}
      {/* Motto */}
      <path d="M60,300 Q60,292 70,294 L230,294 Q240,292 240,300 L240,318 Q240,326 230,324 L70,324 Q60,326 60,318 Z" fill="#fbf6e8" stroke="#8a6d1a" />
      <path d="M60,300 L48,296 L54,309 L48,322 L60,318 M240,300 L252,296 L246,309 L252,322 L240,318" fill="#efe5cc" stroke="#8a6d1a" />
      <text x="150" y="314" textAnchor="middle" fontFamily="Georgia, serif" fontSize={arms.motto.length > 26 ? 10 : 13} fontVariant="small-caps" fill="#3a2a10">
        {arms.motto}
      </text>
    </svg>
  );
}

const NAME: Record<Tincture, string> = { or: 'Or', argent: 'Argent', gules: 'Gules', azure: 'Azure', vert: 'Vert', purpure: 'Purpure', sable: 'Sable' };
const PLURAL: Record<string, string> = {
  cross: 'Latin crosses', mullet: 'mullets', fleur: 'fleurs-de-lis', crescent: 'crescents', heart: 'hearts', crown: 'crowns',
  escallop: 'escallops', book: 'books open', key: 'keys', anchor: 'anchors', tower: 'towers', rose: 'roses',
};
const SINGLE: Record<string, string> = {
  cross: 'a Latin cross', mullet: 'a mullet', fleur: 'a fleur-de-lis', crescent: 'a crescent', heart: 'a heart', crown: 'a crown',
  escallop: 'an escallop', book: 'a book open', key: 'a key', anchor: 'an anchor', tower: 'a tower', rose: 'a rose',
};

/** The arms written in heraldic language (blazon). */
export function blazon(a: Arms): string {
  const field = {
    plain: NAME[a.field],
    'per-pale': `Per pale ${NAME[a.field]} and ${NAME[a.second]}`,
    'per-fess': `Per fess ${NAME[a.field]} and ${NAME[a.second]}`,
    'per-bend': `Per bend ${NAME[a.field]} and ${NAME[a.second]}`,
    quarterly: `Quarterly ${NAME[a.field]} and ${NAME[a.second]}`,
    chevron: `${NAME[a.field]}, a chevron ${NAME[a.second]}`,
    chief: NAME[a.field],
  }[a.division];
  const charges = a.count === 3 ? `three ${PLURAL[a.charge]}` : SINGLE[a.charge];
  if (a.division === 'chevron') {
    return a.count === 3
      ? `${NAME[a.field]}, a chevron ${NAME[a.second]} between ${charges} ${NAME[a.chargeTincture]}.`
      : `${NAME[a.field]}, a chevron ${NAME[a.second]}, in chief ${charges} ${NAME[a.chargeTincture]}.`;
  }
  if (a.division === 'chief') return `${field}, ${charges} ${NAME[a.chargeTincture]}, a chief ${NAME[a.second]}.`;
  return `${field}, ${charges} ${NAME[a.chargeTincture]}.`;
}

export const chargeName = (id: string) => CHARGES.find((c) => c.id === id)?.name ?? id;
