import { useId } from 'react';
import type { Arms } from '../types';
import type { Seal } from '../engine/letters';
import { Shield } from './ArmsSvg';
import { DEFAULT_ARMS } from '../data/heraldry';

// The Archbishop's seal (12b): a pointed oval (vesica), as clergy have long used, or a round seal; the legend around
// the edge, and at the center his arms or a sacred sign. Drawn as pressed in wax.

const WAX = { red: ['#a3191c', '#6e0f12'], black: ['#2a2a2a', '#0e0e0e'], green: ['#2c6a34', '#173d1d'] } as const;

export default function SealSvg({ seal, arms, size = 140 }: { seal: Seal; arms?: Arms; size?: number }) {
  const id = useId().replace(/:/g, '');
  const [fill, dark] = WAX[seal.wax];
  const vesica = seal.shape === 'vesica';
  const w = vesica ? 120 : 160;
  const outer = vesica ? 'M80,8 C130,40 130,160 80,192 C30,160 30,40 80,8 Z' : 'M80,20 a80,80 0 1,0 0.01,0 Z';
  const ring = vesica ? 'M80,22 C120,50 120,150 80,178 C40,150 40,50 80,22 Z' : 'M80,34 a66,66 0 1,0 0.01,0 Z';
  const text = vesica ? 'M80,30 C114,56 114,144 80,170 C46,144 46,56 80,30 Z' : 'M80,40 a60,60 0 1,1 -0.01,0 Z';
  return (
    <svg viewBox={`${vesica ? 20 : 0} 0 ${w} 200`} width={size * (w / 200)} height={size} className="seal" role="img" aria-label="Your seal">
      <defs>
        <radialGradient id={`${id}-wax`} cx="40%" cy="35%" r="75%">
          <stop offset="0%" stopColor={fill} />
          <stop offset="100%" stopColor={dark} />
        </radialGradient>
        <path id={`${id}-legend`} d={text} />
      </defs>
      <path d={outer} fill={`url(#${id}-wax)`} stroke={dark} strokeWidth="3" />
      <path d={ring} fill="none" stroke="#ffffff55" strokeWidth={seal.border === 'double' ? 2 : 1} />
      {seal.border === 'double' && <path d={outer} fill="none" stroke="#ffffff44" strokeWidth="1" transform="translate(80,100) scale(0.96) translate(-80,-100)" />}
      {seal.border === 'beaded' && <path d={ring} fill="none" stroke="#ffffff66" strokeWidth="2.5" strokeDasharray="0.5 4" strokeLinecap="round" />}
      {/* The lettering shrinks to fit the legend all the way round. */}
      <text fontSize={Math.min(9, (vesica ? 255 : 340) / (Math.max(1, seal.legend.length) * 0.66))} fill="#ffffffcc" fontFamily="Georgia, serif" letterSpacing="0.3">
        <textPath href={`#${id}-legend`} startOffset="2%">{seal.legend}</textPath>
      </text>
      <g transform={vesica ? 'translate(80,100)' : 'translate(80,100)'} fill="#ffffffaa" stroke="#ffffffaa">
        {seal.center === 'arms' && (
          <g transform="translate(-22,-27) scale(0.45)" opacity="0.85">
            <Shield arms={arms ?? DEFAULT_ARMS} />
          </g>
        )}
        {seal.center === 'chi-rho' && <text textAnchor="middle" y="14" fontSize="44" stroke="none" fontFamily="Georgia, serif">☧</text>}
        {seal.center === 'lamb' && (
          <g stroke="none">
            <ellipse cx="0" cy="6" rx="18" ry="10" />
            <circle cx="16" cy="-4" r="6" />
            <rect x="-14" y="14" width="3" height="10" /><rect x="8" y="14" width="3" height="10" />
            <path d="M-4,-4 v-26 M-10,-24 h12" stroke="#ffffffaa" strokeWidth="2" fill="none" />
          </g>
        )}
        {seal.center === 'patron' && (
          <g stroke="none">
            <circle cx="0" cy="-16" r="7" />
            <path d="M-12,24 L-8,-6 L8,-6 L12,24 Z" />
            <circle cx="0" cy="-16" r="11" fill="none" stroke="#ffffffaa" strokeWidth="1.2" />
          </g>
        )}
      </g>
    </svg>
  );
}
