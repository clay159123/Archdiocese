import { useId } from 'react';
import type { Arms } from '../types';
import type { Seal } from '../engine/letters';
import { Shield } from './ArmsSvg';
import { DEFAULT_ARMS } from '../data/heraldry';

// The Archbishop's seal (12b), as an impression in wax: one color throughout, the matrix pressed into a puddle of wax.
// Everything on the face (rims, legend, emblem) is drawn as a height map (light is high, dark is low) and lit from the
// upper left, so it reads as relief in the wax. The arms appear only as relief: no heraldic tinctures survive in wax.

const WAX = { red: '#a8201f', black: '#2b2726', green: '#2f6a36' } as const;

/** A puddle of wax, a little irregular: round for a round seal, oval for a pointed one. */
const PUDDLE = 'M80,4 C112,2 150,22 156,58 C164,92 160,140 140,166 C120,192 92,198 70,196 C38,194 10,172 6,140 C0,104 2,62 20,34 C34,14 54,5 80,4 Z';
const PUDDLE_OVAL = 'M80,3 C114,4 138,40 142,92 C146,140 126,192 84,197 C44,200 18,160 16,108 C14,56 40,2 80,3 Z';

export default function SealSvg({ seal, arms, size = 140 }: { seal: Seal; arms?: Arms; size?: number }) {
  const id = useId().replace(/:/g, '');
  const wax = WAX[seal.wax];
  const vesica = seal.shape === 'vesica';
  const face = vesica ? 'M80,22 C122,52 122,148 80,178 C38,148 38,52 80,22 Z' : 'M80,28 a72,72 0 1,0 0.01,0 Z';
  const rim = vesica ? 'M80,28 C116,56 116,144 80,172 C44,144 44,56 80,28 Z' : 'M80,34 a66,66 0 1,0 0.01,0 Z';
  const inner = vesica ? 'M80,46 C104,68 104,132 80,154 C56,132 56,68 80,46 Z' : 'M80,52 a48,48 0 1,0 0.01,0 Z';
  const text = vesica ? 'M80,36 C110,60 110,140 80,164 C50,140 50,60 80,36 Z' : 'M80,42 a58,58 0 1,1 -0.01,0 Z';
  const fontSize = Math.min(9, (vesica ? 240 : 330) / (Math.max(1, seal.legend.length) * 0.66));
  return (
    <svg viewBox="0 0 160 200" width={size * 0.8} height={size} className="seal" role="img" aria-label="Your seal, pressed in wax">
      <defs>
        {/* The wax itself: a little glossy, darker at the edges where it thins. */}
        <radialGradient id={`${id}-wax`} cx="42%" cy="38%" r="70%">
          <stop offset="0%" stopColor={wax} stopOpacity="1" />
          <stop offset="80%" stopColor={wax} />
          <stop offset="100%" stopColor="#000" stopOpacity="0.55" />
        </radialGradient>
        {/* Relief: luminance becomes height; lit from the upper left; tinted the wax's own color. */}
        <filter id={`${id}-relief`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feColorMatrix in="SourceGraphic" type="luminanceToAlpha" result="height" />
          <feGaussianBlur in="height" stdDeviation="0.7" result="soft" />
          <feDiffuseLighting in="soft" surfaceScale="3.2" diffuseConstant="1.15" lightingColor="#ffffff" result="lit">
            <feDistantLight azimuth="225" elevation="48" />
          </feDiffuseLighting>
          <feSpecularLighting in="soft" surfaceScale="3.2" specularConstant="0.5" specularExponent="18" lightingColor="#ffffff" result="shine">
            <feDistantLight azimuth="225" elevation="48" />
          </feSpecularLighting>
          <feFlood floodColor={wax} result="tint" />
          <feBlend in="lit" in2="tint" mode="multiply" result="colored" />
          <feComposite in="shine" in2="colored" operator="arithmetic" k1="0" k2="0.35" k3="1" k4="0" />
        </filter>
        <clipPath id={`${id}-face`}><path d={face} /></clipPath>
        <path id={`${id}-legend`} d={text} />
      </defs>

      {/* The puddle, and the face pressed into it */}
      <path d={vesica ? PUDDLE_OVAL : PUDDLE} fill={`url(#${id}-wax)`} />
      <path d={face} fill="none" stroke="#000" strokeOpacity="0.35" strokeWidth="3" transform="translate(1,1.5)" />

      {/* The face, as a height map: mid-gray ground, the raised parts white */}
      <g clipPath={`url(#${id}-face)`} filter={`url(#${id}-relief)`}>
        <path d={face} fill="#7a7a7a" />
        <path d={rim} fill="none" stroke="#fff" strokeWidth={seal.border === 'single' ? 1.6 : 2.2} />
        {seal.border === 'double' && <path d={inner} fill="none" stroke="#fff" strokeWidth="1.4" />}
        {seal.border === 'beaded' && <path d={inner} fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="0.1 4.2" strokeLinecap="round" />}
        {seal.border === 'single' && <path d={inner} fill="none" stroke="#fff" strokeWidth="0.8" />}
        <text fontSize={fontSize} fill="#fff" fontFamily="Georgia, serif" fontWeight="bold" letterSpacing="0.3">
          <textPath href={`#${id}-legend`} startOffset="2%">{seal.legend}</textPath>
        </text>
        <g transform="translate(80,100)">
          {seal.center === 'arms' && (
            // The arms in relief: their tinctures become heights, so the charges stand out from the field.
            <g transform={vesica ? 'translate(-13,-15.6) scale(0.26)' : 'translate(-21,-26) scale(0.42)'}>
              <Shield arms={arms ?? DEFAULT_ARMS} />
            </g>
          )}
          {seal.center === 'chi-rho' && <text textAnchor="middle" y={vesica ? 11 : 14} fontSize={vesica ? 34 : 44} fill="#fff" fontFamily="Georgia, serif">☧</text>}
          {seal.center === 'lamb' && (
            // The Lamb of God, lying down, with the banner of the Resurrection.
            <g fill="#fff" transform={vesica ? 'scale(0.72)' : undefined}>
              <path d="M-20,12 C-22,2 -14,-4 -4,-3 C4,-6 12,-4 14,2 C18,4 19,10 16,13 Z" />
              {[-16, -9, -2, 5, 11].map((x) => <circle key={x} cx={x} cy={-2 + (x % 2 ? 1 : 0)} r="3.2" />)}
              <path d="M13,1 C14,-6 20,-9 24,-6 C27,-3 26,2 22,4 Z" />
              <path d="M21,-7 l-3,-4 l4,1 Z" />
              <ellipse cx="-12" cy="14" rx="6" ry="2.2" /><ellipse cx="6" cy="14" rx="6" ry="2.2" />
              <path d="M-14,-4 L-6,-30" stroke="#fff" strokeWidth="1.8" fill="none" />
              <path d="M-8.5,-30 h5 M-6,-32.5 v5" stroke="#fff" strokeWidth="1.6" fill="none" />
              <path d="M-6.6,-27 L6,-23 L-0.5,-20 L5,-16 L-8.2,-19 Z" />
            </g>
          )}
          {seal.center === 'patron' && (
            // Your patron saint: a standing figure, haloed, hands open in blessing.
            <g fill="#fff" transform={vesica ? 'scale(0.8)' : undefined}>
              <circle cx="0" cy="-21" r="10" fill="none" stroke="#fff" strokeWidth="1.6" />
              <circle cx="0" cy="-21" r="5.5" />
              <path d="M-5,-14 C-9,-12 -11,-6 -11,0 L-14,26 C-6,29 6,29 14,26 L11,0 C11,-6 9,-12 5,-14 Z" />
              <path d="M-10,-6 C-16,-2 -19,4 -18,8 L-14,8 C-14,4 -12,0 -9,-2 Z M10,-6 C16,-2 19,4 18,8 L14,8 C14,4 12,0 9,-2 Z" />
              <circle cx="-17" cy="9.5" r="2.4" /><circle cx="17" cy="9.5" r="2.4" />
              <path d="M-12,26 L-9,30 L9,30 L12,26 Z" />
            </g>
          )}
        </g>
      </g>
    </svg>
  );
}
