import type { Arms, LiturgicalColor, VestmentDesign } from '../types';
import { Shield } from './ArmsSvg';
import { FABRIC, trimFor } from './VestmentFigure';

// The cathedral altar as dressed for Mass in a given color: the white altar cloth (GIRM 304),
// an optional frontal, the crucifix (GIRM 308) and candles (GIRM 117), and the credence table with
// the chalice covered by its veil (GIRM 118).

const GOLD = '#d4af37';
const GOLD_DARK = '#8a6d1a';
const STONE = '#d9d2c3';
const LINEN = '#fbfaf6';

function Candle({ x, base, h }: { x: number; base: number; h: number }) {
  return (
    <g>
      <path d={`M${x - 6},${base} L${x + 6},${base} L${x + 3},${base - 6} L${x + 1.5},${base - h * 0.45} L${x + 4},${base - h * 0.5} L${x - 4},${base - h * 0.5} L${x - 1.5},${base - h * 0.45} L${x - 3},${base - 6} Z`} fill={GOLD} stroke={GOLD_DARK} strokeWidth="0.6" />
      <rect x={x - 2.2} y={base - h} width="4.4" height={h * 0.5} fill="#fffdf2" stroke="#d8d0b8" strokeWidth="0.5" />
      <path d={`M${x},${base - h - 9} Q${x + 3},${base - h - 3} ${x},${base - h} Q${x - 3},${base - h - 3} ${x},${base - h - 9} Z`} fill="#f6b73c" />
    </g>
  );
}

interface Props {
  color: LiturgicalColor;
  design: VestmentDesign;
  candles: number;
  arms?: Arms;
}

export default function AltarFigure({ color, design, candles, arms }: Props) {
  const rich = design.frontal === 'embroidered' || design.frontal === 'arms';
  const fabric = FABRIC[color];
  const trim = trimFor(color);
  const top = 150;
  const side = Math.floor(candles / 2);
  const xs = Array.from({ length: side }, (_, i) => 60 + i * 26);
  const veil = design.chaliceVeil === 'color' ? fabric : '#fbf8ef';
  return (
    <svg viewBox="0 0 320 270" className="altar-figure" role="img" aria-label={`Altar dressed in ${color}`}>
      <rect x="0" y="0" width="320" height="270" fill="#f4ecdb" />
      <rect x="0" y="238" width="320" height="32" fill="#d8cdb6" />
      <rect x="20" y="232" width="230" height="8" fill="#c9bea6" />

      {/* Candles: the seventh, when the diocesan bishop celebrates, stands behind the crucifix. */}
      {candles % 2 === 1 && <Candle x={135} base={top} h={64} />}
      {xs.map((x) => <Candle key={`l${x}`} x={x} base={top} h={44 + (x - 60) / 4} />)}
      {xs.map((x) => <Candle key={`r${x}`} x={270 - x} base={top} h={44 + (x - 60) / 4} />)}

      {/* Crucifix */}
      <g>
        <rect x="132" y="84" width="6" height="66" fill={GOLD} stroke={GOLD_DARK} strokeWidth="0.6" />
        <rect x="120" y="96" width="30" height="5" fill={GOLD} stroke={GOLD_DARK} strokeWidth="0.6" />
        <path d="M135,99 q-2,10 0,22 q2,-12 0,-22 Z M124,98.5 Q135,101 146,98.5" stroke="#c99a72" strokeWidth="2.2" fill="#c99a72" />
        <circle cx="135" cy="96" r="2.4" fill="#c99a72" />
        <path d="M128,150 L131,140 L139,140 L142,150 Z" fill={GOLD} stroke={GOLD_DARK} strokeWidth="0.6" />
      </g>

      {/* Altar: stone, covered with a white cloth hanging at the ends */}
      <rect x="40" y={top} width="190" height="84" fill={STONE} stroke="#b9b09c" />
      <rect x="36" y={top - 4} width="198" height="7" fill={LINEN} stroke="#d6cfbd" />
      <path d={`M36,${top + 3} L36,${top + 60} L44,${top + 60} L44,${top + 3} M226,${top + 3} L226,${top + 60} L234,${top + 60} L234,${top + 3}`} fill={LINEN} stroke="#d6cfbd" />

      {design.frontal === 'none' && (
        <g>
          <path d={`M44,${top + 3} L226,${top + 3} L226,${top + 16} L44,${top + 16} Z`} fill={LINEN} stroke="#d6cfbd" />
          <path d={`M60,${top + 34} h150 M60,${top + 58} h150`} stroke="#c3b9a3" />
          <path d={`M135,${top + 30} v20 M127,${top + 37} h16`} stroke="#b3a88f" strokeWidth="3" />
        </g>
      )}
      {design.frontal !== 'none' && (
        <g>
          <rect x="46" y={top + 10} width="178" height="72" fill={fabric} stroke="#00000033" />
          <rect x="46" y={top + 10} width="178" height="72" fill="none" stroke={rich ? GOLD : trim} strokeWidth={rich ? 6 : 3} />
          <path d={`M44,${top + 3} L226,${top + 3} L226,${top + 13} L44,${top + 13} Z`} fill={LINEN} stroke="#d6cfbd" />
          {rich && <path d={`M44,${top + 13} h182`} stroke={GOLD} strokeWidth="3" strokeDasharray="1 1.5" />}
        </g>
      )}
      {design.frontal === 'paneled' && (
        <g stroke={trim} strokeWidth="7">
          <path d={`M105,${top + 13} V${top + 82} M165,${top + 13} V${top + 82}`} />
          <path d={`M135,${top + 30} v34 M122,${top + 42} h26`} strokeWidth="5" />
        </g>
      )}
      {design.frontal === 'arms' && arms && (
        <g>
          <path d={`M60,${top + 22} q8,-6 16,0 q8,6 16,0 M178,${top + 22} q8,-6 16,0 q8,6 16,0 M60,${top + 72} q8,-6 16,0 q8,6 16,0 M178,${top + 72} q8,-6 16,0 q8,6 16,0`} stroke={GOLD} strokeWidth="1.6" fill="none" />
          <g transform={`translate(118,${top + 20}) scale(0.34)`}>
            <Shield arms={arms} />
          </g>
        </g>
      )}
      {design.frontal === 'embroidered' && (
        <g>
          {Array.from({ length: 16 }, (_, i) => {
            const a = (Math.PI * 2 * i) / 16;
            return <line key={i} x1={135 + 14 * Math.cos(a)} y1={top + 46 + 14 * Math.sin(a)} x2={135 + 26 * Math.cos(a)} y2={top + 46 + 26 * Math.sin(a)} stroke={GOLD} strokeWidth="2" />;
          })}
          <circle cx="135" cy={top + 46} r="14" fill={fabric} stroke={GOLD} strokeWidth="2.5" />
          <text x="135" y={top + 51} textAnchor="middle" fontFamily="Georgia, serif" fontWeight="bold" fontSize="12" fill={GOLD}>IHS</text>
          <path d={`M60,${top + 22} q8,-6 16,0 q8,6 16,0 M178,${top + 22} q8,-6 16,0 q8,6 16,0 M60,${top + 72} q8,-6 16,0 q8,6 16,0 M178,${top + 72} q8,-6 16,0 q8,6 16,0`} stroke={GOLD} strokeWidth="1.6" fill="none" />
        </g>
      )}

      {/* Credence table with the veiled chalice (GIRM 118) */}
      <g>
        <rect x="256" y="186" width="52" height="5" fill={LINEN} stroke="#d6cfbd" />
        <rect x="260" y="191" width="44" height="47" fill="#a8875e" stroke="#7a5f3e" />
        <path d={`M268,186 L270,178 Q282,${design.chaliceVeil === 'lace' ? 150 : 152} 294,178 L296,186 Z`} fill={veil} stroke="#00000033" />
        {design.chaliceVeil === 'lace' && <path d="M268,186 L296,186" stroke="#fff" strokeWidth="3" strokeDasharray="1.2 1" />}
        <path d="M282,160 v12 M277,165 h10" stroke={design.chaliceVeil === 'color' ? trim : GOLD} strokeWidth="1.6" />
        {design.burse === 'matching' && (
          <g>
            <rect x="268" y="147" width="28" height="7" rx="1" fill={veil} stroke="#00000044" />
            <path d="M268,152 h6 M266,150 v4" stroke={GOLD} strokeWidth="1" />
          </g>
        )}
      </g>
    </svg>
  );
}
