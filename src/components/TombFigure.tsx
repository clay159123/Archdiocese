import { useId } from 'react';
import { Shield } from './ArmsSvg';
import { TOMB_STONES, epitaph, type Interred, type TombDesign } from '../engine/tomb';

// A tomb, drawn in front elevation (a floor slab from above): the stone, the arms, the emblem, and the epitaph.

const SCARLET = '#b3121c';

function Galero({ x, y, color, scale = 1 }: { x: number; y: number; color: string; scale?: number }) {
  const tassels = (side: -1 | 1) => [1, 2, 3, 4, 5].flatMap((n, row) => Array.from({ length: n }, (_, i) => (
    <circle key={`${side}-${row}-${i}`} cx={x + side * (26 + row * 4) * scale + (i - (n - 1) / 2) * 6 * scale * -side} cy={y + (14 + row * 8) * scale} r={1.6 * scale} fill={color} />
  )));
  return (
    <g>
      <ellipse cx={x} cy={y} rx={24 * scale} ry={4 * scale} fill={color} />
      <path d={`M${x - 13 * scale},${y} Q${x - 12 * scale},${y - 11 * scale} ${x},${y - 12 * scale} Q${x + 12 * scale},${y - 11 * scale} ${x + 13 * scale},${y} Z`} fill={color} />
      <path d={`M${x - 18 * scale},${y + 2 * scale} Q${x - 26 * scale},${y + 8 * scale} ${x - 26 * scale},${y + 12 * scale} M${x + 18 * scale},${y + 2 * scale} Q${x + 26 * scale},${y + 8 * scale} ${x + 26 * scale},${y + 12 * scale}`} stroke={color} fill="none" strokeWidth={0.8 * scale} />
      {tassels(-1)}
      {tassels(1)}
    </g>
  );
}

export default function TombFigure({ d, p }: { d: TombDesign; p: Interred }) {
  const id = useId().replace(/:/g, '');
  const st = TOMB_STONES[d.stone];
  const lines = epitaph(d, p);
  const carved = d.arms === 'carved';
  // Where the arms and the text go, by the form of the tomb.
  const box = d.kind === 'slab' ? { x: 70, y: 18, w: 160, h: 236 } : d.kind === 'wall' ? { x: 86, y: 96, w: 128, h: 124 } : { x: 60, y: 160, w: 180, h: 70 };
  const armsAt = d.kind === 'slab' ? { x: 128, y: 52, w: 44, h: 54 } : d.kind === 'wall' ? { x: 131, y: 40, w: 38, h: 46 } : { x: 136, y: d.kind === 'effigy' ? 92 : 96, w: 28, h: 34 };
  const showArms = d.arms !== 'none' && !(d.kind === 'effigy');
  const textTop = d.kind === 'slab' ? 126 : box.y + 12;
  const room = d.kind === 'slab' ? 92 : box.h - 16;
  const size = Math.min(9, (box.w - 12) / (Math.max(...lines.map((l) => l.length)) * 0.62), room / (lines.length * 1.5));
  const top = textTop + size;
  const hat = carved ? st.ink : SCARLET;
  return (
    <svg viewBox="0 0 300 270" className="tomb-figure" role="img" aria-label="Tomb">
      <defs>
        <filter id={`${id}-carve`}><feColorMatrix type="saturate" values="0" /><feComponentTransfer><feFuncA type="linear" slope="0.75" /></feComponentTransfer></filter>
      </defs>
      {d.kind === 'slab' && (
        <g>
          <rect x="60" y="8" width="180" height="256" fill={st.fill} stroke={st.edge} strokeWidth="2" />
          <rect x="68" y="16" width="164" height="240" fill="none" stroke={st.ink} strokeOpacity="0.5" />
        </g>
      )}
      {d.kind === 'wall' && (
        <g>
          <rect x="40" y="14" width="220" height="250" fill="#e6dccb" stroke="#bfb39b" />
          <path d="M70,264 L70,90 Q150,10 230,90 L230,264 Z" fill={st.fill} stroke={st.edge} strokeWidth="2" />
          <rect x="86" y="96" width="128" height="124" fill={st.fill} stroke={st.ink} strokeOpacity="0.6" />
          <rect x="62" y="226" width="176" height="14" fill={st.edge} />
        </g>
      )}
      {(d.kind === 'sarcophagus' || d.kind === 'effigy') && (
        <g>
          <rect x="30" y="236" width="240" height="26" fill={st.edge} />
          <rect x="44" y="150" width="212" height="88" fill={st.fill} stroke={st.edge} strokeWidth="2" />
          <rect x="60" y="160" width="180" height="70" fill="none" stroke={st.ink} strokeOpacity="0.45" />
          {d.kind === 'sarcophagus' ? (
            <path d="M36,150 L150,112 L264,150 Z" fill={st.fill} stroke={st.edge} strokeWidth="2" />
          ) : (
            <g>
              <rect x="36" y="138" width="228" height="12" fill={st.fill} stroke={st.edge} strokeWidth="2" />
              {/* The effigy: he lies in vestments, the mitre at his head, the crozier at his side, his hands joined. */}
              <path d="M70,138 Q72,118 96,116 L220,118 Q240,120 242,138 Z" fill={st.fill} stroke={st.edge} />
              <path d="M58,136 L62,112 L72,104 L82,112 L84,136 Z" fill={st.fill} stroke={st.edge} />
              <ellipse cx="94" cy="126" rx="10" ry="8" fill={st.fill} stroke={st.edge} />
              <path d="M140,118 L146,110 L152,118" fill="none" stroke={st.edge} />
              <path d="M104,140 L236,112" stroke={st.ink} strokeOpacity="0.6" strokeWidth="1.5" />
              <path d="M236,112 q6,-6 2,-10 q-5,-3 -7,2" fill="none" stroke={st.ink} strokeOpacity="0.6" strokeWidth="1.5" />
              <path d="M170,118 L180,124 L190,118" fill="none" stroke={st.edge} />
            </g>
          )}
        </g>
      )}
      {/* The emblem: incised above the text, or at the head of the slab. */}
      {d.emblem !== 'none' && (
        d.emblem === 'cross'
          ? <path d={d.kind === 'slab' ? 'M150,224 v24 M142,232 h16' : d.kind === 'wall' ? 'M150,24 v14 M144,29 h12' : 'M150,241 v17 M144,247 h12'} stroke={st.ink} strokeWidth="2" fill="none" />
          : <text x="150" y={d.kind === 'slab' ? 246 : d.kind === 'wall' ? 254 : 258} textAnchor="middle" fontSize="16" fill={st.ink}>☧</text>
      )}
      {showArms && (
        <g>
          {p.cardinal && <Galero x={armsAt.x + armsAt.w / 2} y={armsAt.y - 6} color={hat} scale={armsAt.w / 50} />}
          <g transform={`translate(${armsAt.x},${armsAt.y})`} filter={carved ? `url(#${id}-carve)` : undefined}>
            <Shield arms={p.arms} w={armsAt.w} h={armsAt.h} />
          </g>
        </g>
      )}
      <text x="150" y={top} textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontSize={size} fill={st.ink} letterSpacing="0.5">
        {lines.map((l, i) => <tspan key={i} x="150" dy={i === 0 ? 0 : size * 1.5}>{l}</tspan>)}
      </text>
    </svg>
  );
}
