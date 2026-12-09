import { createContext, useContext, useId } from 'react';
import type { Appearance, Arms, GarmentId, LiturgicalColor, MitreKind, VestmentDesign, Vesting, HabitInfo } from '../types';
import { APPEARANCE, DEFAULT_APPEARANCE, DEFAULT_DESIGN } from '../data/vestments/options';
import { DEFAULT_ARMS } from '../data/heraldry';
import { Shield } from './ArmsSvg';

// Layered paper-doll figure, drawn front-on in vesting order. viewBox: 200 x 440 (y from -20).
// Every design choice changes the drawing: cut, fabric texture, orphreys, symbol, embroidery,
// lace, mitre shape, crosier, and so on.

export { trimFor };
export const FABRIC: Record<LiturgicalColor, string> = {
  white: '#f4eedd',
  red: '#a3191c',
  green: '#2c6a34',
  violet: '#56287d',
  rose: '#d48aa8',
  black: '#1f1f1f',
  gold: '#c9a227',
  none: '#f4eedd',
};

const GOLD = '#d4af37';
const GOLD_DARK = '#8a6d1a';
const SILVER = '#c4c8cc';
const LINEN = '#fbfaf6';
const LINEN_EDGE = '#d6cfbd';
const SKIN = '#e9c6a3';
const BLACK = '#1b1b1b';
const OUTLINE = 'rgba(80, 60, 20, 0.35)';

function trimFor(color: LiturgicalColor): string {
  if (color === 'gold') return '#7d6216';
  if (color === 'white') return '#c99a2e';
  return GOLD;
}

const CONTRAST: Record<LiturgicalColor, string> = {
  white: '#a3191c', red: '#f1e8d0', green: '#f1e8d0', violet: '#f1e8d0', rose: '#56287d', black: '#c4c8cc', gold: '#a3191c', none: '#c99a2e',
};

function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.round(c * (1 - amount)).toString(16).padStart(2, '0');
  return `#${f(n >> 16)}${f((n >> 8) & 255)}${f(n & 255)}`;
}

/** The color of the orphreys and edging, and whether they are metallic thread. */
export interface Band {
  fill: string;
  metal: 'gold' | 'silver' | null;
}
export function bandFor(color: LiturgicalColor, orphreyColor: string): Band {
  if (orphreyColor === 'silver') return { fill: color === 'white' ? '#9aa1a8' : SILVER, metal: 'silver' };
  if (orphreyColor === 'contrast') return { fill: CONTRAST[color], metal: null };
  if (orphreyColor === 'tonal') return { fill: shade(FABRIC[color], color === 'white' ? 0.16 : 0.38), metal: null };
  return { fill: trimFor(color), metal: 'gold' };
}

/** Ids for SVG defs, unique per figure on the page. */
type Ids = ReturnType<typeof makeIds>;
function makeIds(uid: string) {
  const base = `vf${uid.replace(/[^a-zA-Z0-9]/g, '')}`;
  return {
    fabric: `${base}-fabric`,
    shade: `${base}-shade`,
    sheen: `${base}-sheen`,
    gold: `${base}-gold`,
    silver: `${base}-silver`,
    couching: `${base}-couching`,
    lace: `${base}-lace`,
    clip: (name: string) => `${base}-clip-${name}`,
  };
}
const url = (id: string) => `url(#${id})`;

function Defs({ ids, fabric }: { ids: Ids; fabric: string }) {
  return (
    <defs>
      {/* Fabric texture, drawn over the base color. */}
      <pattern id={ids.fabric} width={fabric === 'moire' ? 40 : 22} height={fabric === 'moire' ? 10 : 22} patternUnits="userSpaceOnUse">
        {fabric === 'damask' && (
          <g fill="#fff" fillOpacity="0.13">
            <path d="M11,2 Q15,7 11,11 Q7,7 11,2 Z M11,11 Q15,15 11,20 Q7,15 11,11 Z M2,11 Q7,7 11,11 Q7,15 2,11 Z M20,11 Q15,7 11,11 Q15,15 20,11 Z" />
            <circle cx="0" cy="0" r="2" />
            <circle cx="22" cy="22" r="2" />
            <circle cx="0" cy="22" r="2" />
            <circle cx="22" cy="0" r="2" />
          </g>
        )}
        {fabric === 'brocade' && (
          <g fill={GOLD} fillOpacity="0.55">
            <path d="M11,3 Q14,8 11,10 Q8,8 11,3 Z M7,9 Q11,11 9,15 Q6,13 7,9 Z M15,9 Q11,11 13,15 Q16,13 15,9 Z" />
            <rect x="10.2" y="10" width="1.6" height="9" />
            <circle cx="0" cy="0" r="1.6" />
            <circle cx="22" cy="0" r="1.6" />
            <circle cx="0" cy="22" r="1.6" />
            <circle cx="22" cy="22" r="1.6" />
          </g>
        )}
        {fabric === 'moire' && (
          <path d="M0,5 Q10,0 20,5 T40,5 M0,9 Q10,4 20,9 T40,9" stroke="#fff" strokeOpacity="0.2" strokeWidth="1" fill="none" />
        )}
        {fabric === 'wool' && (
          <g stroke="#000" strokeOpacity="0.1" strokeWidth="0.6">
            <path d="M0,4 L22,4 M0,10 L22,10 M0,16 L22,16 M4,0 L4,22 M15,0 L15,22" />
          </g>
        )}
      </pattern>
      {/* Folds and shading across the body. */}
      <linearGradient id={ids.shade} x1="0" x2="200" y1="0" y2="0" gradientUnits="userSpaceOnUse">
        <stop offset="0.1" stopColor="#000" stopOpacity="0.28" />
        <stop offset="0.35" stopColor="#000" stopOpacity="0" />
        <stop offset="0.65" stopColor="#000" stopOpacity="0" />
        <stop offset="0.9" stopColor="#000" stopOpacity="0.28" />
      </linearGradient>
      {/* A flat, plastic shine for synthetic fabric. */}
      <linearGradient id={ids.sheen} x1="40" x2="160" y1="90" y2="360" gradientUnits="userSpaceOnUse">
        <stop offset="0.3" stopColor="#fff" stopOpacity="0" />
        <stop offset="0.45" stopColor="#fff" stopOpacity="0.32" />
        <stop offset="0.55" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={ids.gold} x1="0" x2="200" y1="0" y2="30" gradientUnits="userSpaceOnUse" spreadMethod="reflect">
        <stop offset="0" stopColor="#f6dc7a" />
        <stop offset="0.05" stopColor="#b8892b" />
        <stop offset="0.1" stopColor="#f2d36b" />
      </linearGradient>
      <linearGradient id={ids.silver} x1="0" x2="200" y1="0" y2="30" gradientUnits="userSpaceOnUse" spreadMethod="reflect">
        <stop offset="0" stopColor="#f2f4f6" />
        <stop offset="0.05" stopColor="#8d949b" />
        <stop offset="0.1" stopColor="#e3e6e9" />
      </linearGradient>
      <pattern id={ids.couching} width="4" height="4" patternUnits="userSpaceOnUse">
        <path d="M0,4 L4,0" stroke={GOLD_DARK} strokeWidth="0.6" />
      </pattern>
      {/* Lace: open-work, so what is underneath shows through. */}
      <pattern id={ids.lace} width="12" height="12" patternUnits="userSpaceOnUse">
        <circle cx="6" cy="6" r="3.6" fill="none" stroke={LINEN} strokeWidth="1.8" />
        <path d="M0,0 L12,12 M12,0 L0,12" stroke={LINEN} strokeWidth="0.9" />
        <circle cx="0" cy="0" r="1.6" fill={LINEN} />
        <circle cx="12" cy="0" r="1.6" fill={LINEN} />
        <circle cx="0" cy="12" r="1.6" fill={LINEN} />
        <circle cx="12" cy="12" r="1.6" fill={LINEN} />
      </pattern>
    </defs>
  );
}

/** A piece of colored fabric: base color, texture, shading, and an edge. */
function Cloth({ d, color, fabric, ids }: { d: string; color: LiturgicalColor; fabric: string; ids: Ids }) {
  return (
    <g>
      <path d={d} fill={FABRIC[color]} />
      {fabric !== 'polyester' && <path d={d} fill={url(ids.fabric)} />}
      <path d={d} fill={url(ids.shade)} opacity={fabric === 'wool' ? 0.6 : 1} />
      {fabric === 'polyester' && <path d={d} fill={url(ids.sheen)} />}
      <path d={d} fill="none" stroke={OUTLINE} />
    </g>
  );
}

/** Embroidered bands. Machine work is flat; appliqué has a cord outline; goldwork is raised and shimmers. */
function Bands({ d, width, band, work, ids }: { d: string; width: number; band: Band; work: string; ids: Ids }) {
  if (!d) return null;
  if (work === 'goldwork') {
    // Metallic thread laid over the band; on a colored band, gold couching outlines it.
    const thread = band.metal === 'silver' ? url(ids.silver) : band.metal === 'gold' ? url(ids.gold) : band.fill;
    return (
      <g fill="none" strokeLinejoin="round">
        <path d={d} stroke={band.metal === 'silver' ? '#6d737a' : GOLD_DARK} strokeWidth={width + 2.5} />
        {!band.metal && <path d={d} stroke={GOLD} strokeWidth={width + 1.2} />}
        <path d={d} stroke={thread} strokeWidth={width - (band.metal ? 0 : 1)} />
        <path d={d} stroke={url(ids.couching)} strokeWidth={width} opacity={band.metal ? 1 : 0.6} />
        <path d={d} stroke="#fff3c4" strokeOpacity="0.6" strokeWidth="0.8" />
      </g>
    );
  }
  if (work === 'applique') {
    return (
      <g fill="none" strokeLinejoin="round">
        <path d={d} stroke="#3a2a08" strokeWidth={width + 2.5} />
        <path d={d} stroke={band.fill} strokeWidth={width} />
        <path d={d} stroke="#000" strokeOpacity="0.15" strokeWidth={width * 0.35} />
      </g>
    );
  }
  return <path d={d} stroke={band.fill} strokeWidth={width} fill="none" strokeLinejoin="round" />;
}

/**
 * Trim along a garment's edges, drawn inside its clip so only the inner half shows.
 * Fringe hangs from the hem (the part of the outline below hemY).
 */
function Edging({ d, kind, band, clip, hemY, ids }: { d: string; kind: string; band: Band; clip: string; hemY: number; ids: Ids }) {
  const metal = band.metal === 'silver' ? url(ids.silver) : band.metal === 'gold' ? url(ids.gold) : band.fill;
  if (kind === 'none') return <path d={d} fill="none" stroke={OUTLINE} />;
  if (kind === 'cord') {
    return (
      <g clipPath={url(clip)} fill="none">
        <path d={d} stroke={band.fill} strokeWidth="3.4" />
        <path d={d} stroke="#000" strokeOpacity="0.35" strokeWidth="3.4" strokeDasharray="1 1.6" />
      </g>
    );
  }
  const galloon = (
    <g clipPath={url(clip)} fill="none">
      <path d={d} stroke={metal} strokeWidth="7" />
      <path d={d} stroke="#000" strokeOpacity="0.25" strokeWidth="7" strokeDasharray="0.8 2.2" />
    </g>
  );
  if (kind === 'galloon') return galloon;
  const hem = ids.clip(`hem-${hemY}`);
  return (
    <g>
      {galloon}
      <clipPath id={hem}>
        <rect x="0" y={hemY} width="200" height="200" />
      </clipPath>
      <g clipPath={url(hem)} fill="none">
        <path d={d} stroke={metal} strokeWidth="9" strokeDasharray="0.9 1.3" />
      </g>
    </g>
  );
}

/** A permanent deacon's ordinary clothes: dark suit, white shirt, tie. */
function Suit() {
  return (
    <g>
      <path d="M70,200 L130,200 L130,404 L104,404 L100,250 L96,404 L70,404 Z" fill="#33363d" />
      <path d="M72,90 L128,90 L134,214 L66,214 Z" fill="#3a3e46" />
      <path d="M72,94 L58,96 L40,252 L56,256 L74,140 Z M128,94 L142,96 L160,252 L144,256 L126,140 Z" fill="#3a3e46" />
      <path d="M88,86 L100,128 L112,86 Z" fill="#f4f4f2" />
      <path d="M86,84 L94,92 L100,88 L106,92 L114,84 L112,88 L100,96 L88,88 Z" fill="#f4f4f2" stroke="#c9c9c4" strokeWidth="0.5" />
      <path d="M98,92 L102,92 L104,124 L100,130 L96,124 Z" fill="#7a1f2b" />
      <path d="M88,86 L100,128 L84,150 L74,100 Z M112,86 L100,128 L116,150 L126,100 Z" fill="#32353c" stroke="#00000044" strokeWidth="0.6" />
      <circle cx="100" cy="160" r="1.6" fill="#1f2126" />
      <circle cx="100" cy="182" r="1.6" fill="#1f2126" />
    </g>
  );
}

function Base({ suit = false }: { suit?: boolean }) {
  if (suit) return <Suit />;
  // Clerical shirt, collar, and trousers: what a cleric wears before vesting.
  return (
    <g>
      <path d="M70,200 L130,200 L130,404 L104,404 L100,250 L96,404 L70,404 Z" fill="#26262b" />
      <path d="M72,90 L128,90 L134,206 L66,206 Z" fill="#202024" />
      <path d="M72,94 L58,96 L40,252 L56,256 L74,140 Z M128,94 L142,96 L160,252 L144,256 L126,140 Z" fill="#202024" />
      <path d="M72,94 L74,140 M128,94 L126,140" stroke="#000" strokeOpacity="0.4" />
      <path d="M100,98 L100,200" stroke="#000" strokeOpacity="0.4" />
      <path d="M86,84 Q100,92 114,84 L114,91 Q100,99 86,91 Z" fill="#111" />
      <rect x="97" y="88" width="6" height="6" fill="#fff" />
      <rect x="66" y="198" width="68" height="6" fill="#111" />
    </g>
  );
}

function Cassock({ bishop, piping, fill = BLACK }: { bishop: boolean; piping?: string; fill?: string }) {
  return (
    <g>
      <path d="M72,92 L128,92 L150,404 L50,404 Z" fill={fill} />
      <path d="M72,94 L58,96 L40,252 L56,256 L74,140 Z M128,94 L142,96 L160,252 L144,256 L126,140 Z" fill={fill} />
      <path d="M72,94 L74,140 M128,94 L126,140" stroke="#000" />
      <path d="M86,84 Q100,92 114,84 L114,91 Q100,99 86,91 Z" fill={fill} />
      <rect x="97" y="88" width="6" height="5" fill="#fff" />
      {bishop || piping ? (
        <g>
          <path d="M86,91 Q100,99 114,91" stroke={piping ?? '#b0183a'} strokeWidth="1.5" fill="none" />
          <line x1="100" y1="95" x2="100" y2="404" stroke={piping ?? '#b0183a'} strokeWidth="1.5" />
          {Array.from({ length: 31 }, (_, i) => <circle key={i} cx="100" cy={98 + i * 10} r="1.6" fill={piping ?? '#b0183a'} />)}
        </g>
      ) : (
        Array.from({ length: 31 }, (_, i) => <circle key={i} cx="100" cy={98 + i * 10} r="1.3" fill="#3a3a3a" />)
      )}
    </g>
  );
}

/**
 * A religious bishop's habit. It is cut on exactly the cassock's outline, so beneath the alb, surplice, or rochet
 * nothing of it shows; the hood, cord or belt, and scapular are drawn only when nothing covers them.
 */
function Habit({ h, covered }: { h: HabitInfo; covered: boolean }) {
  const light = parseInt(h.color.slice(1, 3), 16) > 180;
  const edge = light ? '#bdb5a4' : '#00000066';
  const fold = light ? '#d9d2c2' : '#ffffff22';
  const scap = h.scapularColor ?? h.color;
  return (
    <g>
      {/* Beneath the alb its hem is drawn a little shorter, so not a thread of it shows below the vestments. */}
      {/* It starts at the shoulders' very top (y 89), so the clerical shirt drawn beneath never shows beside the neck. */}
      <path d={covered ? 'M70,89 L130,89 L148,388 L52,388 Z' : 'M70,89 L130,89 L150,404 L50,404 Z'} fill={h.color} />
      <path d="M71,89 L57,94 L40,252 L56,256 L74,140 Z M129,89 L143,94 L160,252 L144,256 L126,140 Z" fill={h.color} stroke={edge} strokeWidth="0.8" />
      <path d="M70,89 L50,404 M130,89 L150,404" stroke={edge} strokeWidth="0.8" />
      <path d="M86,84 Q100,92 114,84 L114,91 Q100,99 86,91 Z" fill={h.color} stroke={edge} strokeWidth="0.6" />
      {!covered && (
        <g>
          {/* Folds of the heavy cloth */}
          <path d="M84,214 L78,400 M116,214 L122,400 M100,214 L100,402" stroke={fold} strokeWidth="1.2" fill="none" />
          {/* Girded at the waist */}
          {h.belt === 'cord' && (
            <g stroke="#ece7da" strokeWidth="2.6" fill="none" strokeLinecap="round">
              <path d="M72,200 Q100,207 128,200" />
              <path d="M114,204 Q116,250 112,300" />
              {[236, 256, 276].map((y) => <circle key={y} cx={114.5 - (y - 236) / 30} cy={y} r="2.4" fill="#ece7da" stroke="none" />)}
            </g>
          )}
          {h.belt === 'leather' && <path d="M72,198 Q100,205 128,198 L128,204 Q100,211 72,204 Z" fill="#1c1712" />}
          {h.belt === 'cincture' && (
            <g>
              <path d="M72,198 Q100,205 128,198 L128,203 Q100,210 72,203 Z" fill="#141414" />
              {/* The rosary at the belt */}
              {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={78 + Math.sin(i / 2) * 2} cy={208 + i * 6} r="1.3" fill="#3a2a1a" />)}
              <path d="M77,282 V292 M73,286 H81" stroke="#3a2a1a" strokeWidth="1.5" />
            </g>
          )}
          {/* The scapular hangs over the belt. */}
          {h.scapular && (
            <g>
              <path d="M84,96 L116,96 L118,396 L82,396 Z" fill={scap} stroke={edge} strokeWidth="0.8" />
              <path d="M100,100 V394" stroke={fold} strokeWidth="0.8" />
            </g>
          )}
          {/* The order's cloak, open in front; it hangs from beneath the caped hood, which covers the shoulders */}
          {h.cloak && (
            <g>
              <path d="M86,100 L62,100 L50,112 L34,398 L86,398 L89,122 Z" fill={h.cloak} stroke={parseInt(h.cloak.slice(1, 3), 16) > 180 ? '#bdb5a4' : '#000'} strokeWidth="0.8" />
              <path d="M114,100 L138,100 L150,112 L166,398 L114,398 L111,122 Z" fill={h.cloak} stroke={parseInt(h.cloak.slice(1, 3), 16) > 180 ? '#bdb5a4' : '#000'} strokeWidth="0.8" />
              <path d="M58,150 L46,396 M142,150 L154,396 M72,140 L64,396 M128,140 L136,396" stroke={parseInt(h.cloak.slice(1, 3), 16) > 180 ? '#d9d2c2' : '#ffffff1f'} strokeWidth="1" fill="none" />
            </g>
          )}
          {/* The hood: on a short cape that covers both shoulders, or lying alone at the neck */}
          {(() => {
            const fill = h.cloak && h.cloakHood ? h.cloak : scap;
            const pale = parseInt(fill.slice(1, 3), 16) > 180;
            const line = pale ? '#c9c1b0' : fill === '#16161a' || parseInt(fill.slice(1, 3), 16) < 40 ? '#3a3a40' : '#00000055';
            return h.capuce === 'cape' ? (
              <g>
                <path d="M86,85 Q100,94 114,85 L131,88 Q149,92 151,108 Q147,118 130,122 Q114,125 106,131 Q102,134 100,134 Q98,134 94,131 Q86,125 70,122 Q53,118 49,108 Q51,92 69,88 Z" fill={fill} stroke={line} strokeWidth="0.7" />
                {/* The hood itself, folded at the back of the neck, shows as a soft roll around the collar */}
                <path d="M84,86 Q100,98 116,86" stroke={line} strokeWidth="0.9" fill="none" />
                <path d="M72,106 Q76,114 80,121 M128,106 Q124,114 120,121 M60,100 Q62,108 64,118 M140,100 Q138,108 136,118" stroke={line} strokeWidth="0.6" fill="none" />
              </g>
            ) : (
              <g>
                <path d="M80,89 Q100,106 120,89 Q129,96 122,104 Q100,120 78,104 Q71,96 80,89 Z" fill={fill} stroke={line} strokeWidth="0.7" />
                <path d="M86,96 Q100,108 114,96" stroke={line} strokeWidth="0.6" fill="none" />
              </g>
            );
          })()}
        </g>
      )}
    </g>
  );
}

function Amice({ apparel, color, ids }: { apparel: boolean; color: LiturgicalColor; ids: Ids }) {
  return (
    <g>
      <path d="M80,82 Q100,90 120,82 L126,98 Q100,108 74,98 Z" fill={LINEN} stroke={LINEN_EDGE} />
      {apparel && <Apparel color={color} ids={ids} />}
    </g>
  );
}

/** The amice's embroidered band, which shows as a stiff collar above the chasuble. */
/** The amice as seen above the vestments: a white collar around the neck. */
function AmiceCollar() {
  return <path d="M84,82 Q100,91 116,82 L118,88 Q100,98 82,88 Z" fill={LINEN} stroke={LINEN_EDGE} />;
}

function Apparel({ color, ids }: { color: LiturgicalColor; ids: Ids }) {
  const d = 'M78,80 Q100,90 122,80 L124,89 Q100,100 76,89 Z';
  return (
    <g>
      <path d={d} fill={FABRIC[color]} stroke={GOLD_DARK} strokeWidth="1" />
      <path d={d} fill={url(ids.couching)} opacity="0.5" />
      <path d="M80,84 Q100,94 120,84" stroke={GOLD} strokeWidth="1.4" fill="none" strokeDasharray="3 2" />
    </g>
  );
}

const ALB_BODY = 'M70,90 Q100,98 130,90 L148,398 Q100,404 52,398 Z';
const ALB_SLEEVES = 'M70,92 L57,96 L38,248 L58,254 L74,136 Z M130,92 L143,96 L162,248 L142,254 L126,136 Z';

function Alb({ style, underlay, ids }: { style: string; underlay: string | null; ids: Ids }) {
  const laceTop = style === 'deep-lace' ? 250 : style === 'lace' ? 352 : 999;
  const cuffTop = style === 'deep-lace' ? 196 : style === 'lace' ? 222 : 999;
  const folds =
    style === 'pleated'
      ? Array.from({ length: 13 }, (_, i) => 64 + i * 6).map((x) => `M${100 + (x - 100) * 0.35},104 L${x},396`).join(' ')
      : 'M88,200 L80,396 M112,200 L120,396 M100,210 L100,400';
  return (
    <g>
      <clipPath id={ids.clip('alb-linen')}>
        <rect x="0" y="-20" width="200" height={laceTop + 20} />
      </clipPath>
      <clipPath id={ids.clip('alb-lace')}>
        <rect x="0" y={laceTop} width="200" height="440" />
      </clipPath>
      <clipPath id={ids.clip('sleeve-linen')}>
        <rect x="0" y="-20" width="200" height={cuffTop + 20} />
      </clipPath>
      <clipPath id={ids.clip('sleeve-lace')}>
        <rect x="0" y={cuffTop} width="200" height="440" />
      </clipPath>
      <g clipPath={url(ids.clip('sleeve-linen'))}>
        <path d={ALB_SLEEVES} fill={LINEN} stroke={LINEN_EDGE} />
      </g>
      <g clipPath={url(ids.clip('alb-linen'))}>
        <path d={ALB_BODY} fill={LINEN} stroke={LINEN_EDGE} />
        <path d={folds} stroke={LINEN_EDGE} strokeWidth={style === 'pleated' ? 0.8 : 1} fill="none" />
      </g>
      {laceTop < 999 && (
        <g>
          <g clipPath={url(ids.clip('sleeve-lace'))}>
            {underlay && <path d={ALB_SLEEVES} fill={underlay} />}
            <path d={ALB_SLEEVES} fill={url(ids.lace)} />
            <path d={ALB_SLEEVES} fill="none" stroke={LINEN} strokeWidth="1.5" />
          </g>
          <g clipPath={url(ids.clip('alb-lace'))}>
            {underlay && <path d={ALB_BODY} fill={underlay} />}
            <path d={ALB_BODY} fill={url(ids.lace)} />
            <path d={ALB_BODY} fill="none" stroke={LINEN} strokeWidth="1.5" />
          </g>
          <path d={`M${52 + (398 - laceTop) * 0.058},${laceTop} L${148 - (398 - laceTop) * 0.058},${laceTop}`} stroke={LINEN} strokeWidth="3" />
          <path d={`M${52 + (398 - laceTop) * 0.058},${laceTop + 2} L${148 - (398 - laceTop) * 0.058},${laceTop + 2}`} stroke={LINEN_EDGE} strokeWidth="0.6" />
        </g>
      )}
    </g>
  );
}

function Cincture({ kind, color }: { kind: string; color: LiturgicalColor }) {
  const cord = kind === 'gold' ? GOLD : kind === 'color' ? FABRIC[color] : '#e8e2d2';
  const edge = kind === 'gold' ? GOLD_DARK : kind === 'color' ? '#00000055' : '#cfc8b6';
  return (
    <g fill="none" strokeLinecap="round">
      <g stroke={edge} strokeWidth="4.5">
        <path d="M66,198 Q100,206 134,198" />
        <path d="M97,203 Q94,250 92,296 M103,203 Q106,250 108,296" />
      </g>
      <g stroke={cord} strokeWidth="3">
        <path d="M66,198 Q100,206 134,198" />
        <path d="M97,203 Q94,250 92,296 M103,203 Q106,250 108,296" />
      </g>
      <path d="M88,298 L86,316 M92,298 L92,318 M96,298 L98,316 M104,298 L102,316 M108,298 L108,318 M112,298 L114,316" stroke={cord} strokeWidth="1.4" />
      <circle cx="92" cy="298" r="4" fill={cord} stroke={edge} />
      <circle cx="108" cy="298" r="4" fill={cord} stroke={edge} />
    </g>
  );
}

function PectoralCross({ kind, low = false }: { kind: string; low?: boolean }) {
  const metal = kind === 'wood' ? '#7a5230' : kind === 'silver' ? SILVER : GOLD;
  const edge = kind === 'wood' ? '#4a3018' : kind === 'silver' ? '#7d8288' : GOLD_DARK;
  const cord = kind === 'wood' ? '#6b2d8a' : metal;
  // Under a cope it hangs on a longer cord, below the morse.
  return (
    <g>
      <path d={low ? 'M86,92 Q100,220 114,92' : 'M86,92 Q100,130 114,92'} stroke={cord} strokeWidth={kind === 'wood' ? 2 : 1.5} fill="none" />
      <g transform={low ? 'translate(0,30)' : undefined}>
      <path d="M97,128 h6 v8 h8 v6 h-8 v16 h-6 v-16 h-8 v-6 h8 Z" fill={metal} stroke={edge} strokeWidth="0.8" />
      {kind === 'jeweled' && (
        <g fill="#7b3fa0" stroke="#3d1552" strokeWidth="0.4">
          <circle cx="100" cy="139" r="2.2" />
          <circle cx="100" cy="131" r="1.3" />
          <circle cx="100" cy="152" r="1.3" />
          <circle cx="91.5" cy="139" r="1.3" />
          <circle cx="108.5" cy="139" r="1.3" />
        </g>
      )}
      </g>
    </g>
  );
}

/** Fringe or tassels hanging from a stole end, between two points. */
function StoleEnd({ x1, y1, x2, y2, kind, band }: { x1: number; y1: number; x2: number; y2: number; kind: string; band: Band }) {
  if (kind === 'plain') return null;
  if (kind === 'tassel') {
    const x = (x1 + x2) / 2, y = (y1 + y2) / 2;
    return (
      <g stroke={band.fill} fill={band.fill}>
        <line x1={x} y1={y} x2={x} y2={y + 5} strokeWidth="1.2" />
        <circle cx={x} cy={y + 6} r="2.2" />
        <path d={`M${x - 3},${y + 8} L${x - 4},${y + 16} M${x},${y + 8} L${x},${y + 17} M${x + 3},${y + 8} L${x + 4},${y + 16}`} strokeWidth="1.1" />
      </g>
    );
  }
  const n = Math.max(3, Math.round(Math.hypot(x2 - x1, y2 - y1) / 2.6));
  const lines = Array.from({ length: n + 1 }, (_, i) => {
    const x = x1 + ((x2 - x1) * i) / n, y = y1 + ((y2 - y1) * i) / n;
    return `M${x.toFixed(1)},${y.toFixed(1)} v6`;
  }).join(' ');
  return <path d={lines} stroke={band.fill} strokeWidth="1" />;
}

function Stole({ color, deacon, d: design, ids, arms }: { color: LiturgicalColor; deacon: boolean; d: VestmentDesign; ids: Ids; arms?: Arms }) {
  const emblem = design.stoleEmblem;
  const band = bandFor(color, design.orphreyColor);
  const spade = design.stoleShape === 'spade';
  const edge = design.edging === 'none' ? band.fill : band.metal === 'silver' ? SILVER : band.metal ? GOLD : band.fill;
  const ends = design.stoleEnds;
  if (deacon) {
    const strip = 'M122,88 L136,96 L80,246 L68,238 Z';
    const tails = spade
      ? 'M70,242 L56,290 L77,292 L78,246 Z M78,246 L80,294 L100,290 L84,244 Z'
      : 'M70,242 L62,280 L72,282 L78,246 Z M78,246 L82,284 L92,280 L84,244 Z';
    const bottoms = spade ? [[56, 290, 77, 292], [80, 294, 100, 290]] : [[62, 280, 72, 282], [82, 284, 92, 280]];
    return (
      <g>
        <Cloth d={`${strip} ${tails}`} color={color} fabric={design.fabric} ids={ids} />
        <path d={`${strip} ${tails}`} fill="none" stroke={edge} strokeWidth={design.edging === 'none' ? 1 : 1.8} />
        {emblem !== 'none' && <path d="M100,160 v10 M95,165 h10" stroke={band.fill} strokeWidth="2" />}
        {spade && emblem !== 'none' && <path d="M66,272 v10 M61,277 h10 M89,274 v10 M84,279 h10" stroke={band.fill} strokeWidth="1.8" />}
        {bottoms.map(([a, b, c, e]) => <StoleEnd key={a} x1={a} y1={b} x2={c} y2={e} kind={ends} band={band} />)}
      </g>
    );
  }
  const d = spade
    ? 'M88,84 L97,86 L96,290 Q99,312 98,336 L76,336 Q78,312 84,290 Z M112,84 L103,86 L104,290 Q101,312 102,336 L124,336 Q122,312 116,290 Z'
    : 'M88,84 L97,86 L95,330 L82,330 Z M112,84 L103,86 L105,330 L118,330 Z';
  const crossY = spade ? 314 : 318;
  const bottoms = spade ? [[76, 336, 98, 336], [102, 336, 124, 336]] : [[82, 330, 95, 330], [105, 330, 118, 330]];
  return (
    <g>
      <Cloth d={d} color={color} fabric={design.fabric} ids={ids} />
      <path d={d} fill="none" stroke={edge} strokeWidth={design.edging === 'none' ? 1 : 1.8} />
      {emblem === 'cross' && (
        <path d={`M87.5,${crossY - 7} v14 M81,${crossY} h13 M112.5,${crossY - 7} v14 M106,${crossY} h13`} stroke={band.fill} strokeWidth="2" />
      )}
      {emblem === 'arms' && [88.5, 111.5].map((x) => (
        <g key={x} transform={`translate(${x - 5.5},${crossY - 9}) scale(0.11)`}>
          <Shield arms={arms ?? DEFAULT_ARMS} />
        </g>
      ))}
      {bottoms.map(([a, b, c, e]) => <StoleEnd key={a} x1={a} y1={b} x2={c} y2={e} kind={ends} band={band} />)}
    </g>
  );
}

/** The body and sleeves are drawn separately: the sleeves lie over the body, as the arms do. */
const DALMATIC: Record<string, { body: string; sleeves: string; clavi: string; bars: string; cuffs: string; hem: number; cuffHem: number }> = {
  gothic: {
    // Long body; wide sleeves following the arm down to mid-forearm.
    body: 'M66,90 Q100,98 134,90 L144,340 L56,340 Z',
    sleeves: 'M67,90 L76,134 L70,208 Q53,214 36,206 L55,96 Z M133,90 L145,96 L164,206 Q147,214 130,208 L124,134 Z',
    clavi: 'M82,94 L82,340 M118,94 L118,340',
    bars: 'M78,148 L122,148 M78,290 L122,290',
    cuffs: 'M37,199 Q53,207 70,201 M163,199 Q147,207 130,201',
    hem: 326,
    cuffHem: 196,
  },
  roman: {
    // Shorter, stiffened body; short sleeves to just above the elbow.
    body: 'M70,90 Q100,98 130,90 L136,300 L64,300 Z',
    sleeves: 'M69,90 L76,120 L75,146 Q62,152 50,146 L57,96 Z M131,90 L143,96 L150,146 Q138,152 125,146 L124,120 Z',
    clavi: 'M82,94 L82,300 M118,94 L118,300',
    bars: 'M78,140 L122,140 M78,268 L122,268',
    cuffs: 'M51,140 Q62,146 75,140 M149,140 Q138,146 125,140',
    hem: 288,
    cuffHem: 138,
  },
};

function Dalmatic({ color, d: design, ids }: { color: LiturgicalColor; d: VestmentDesign; ids: Ids }) {
  const s = DALMATIC[design.dalmaticCut] ?? DALMATIC.gothic;
  const bodyClip = ids.clip('dalmatic-body');
  const sleeveClip = ids.clip('dalmatic-sleeves');
  const band = bandFor(color, design.orphreyColor);
  return (
    <g>
      <clipPath id={bodyClip}>
        <path d={s.body} />
      </clipPath>
      <clipPath id={sleeveClip}>
        <path d={s.sleeves} />
      </clipPath>
      <Cloth d={s.body} color={color} fabric={design.fabric} ids={ids} />
      <g clipPath={url(bodyClip)}>
        <Bands d={`${s.clavi} ${s.bars}`} width={7} band={band} work={design.embroidery} ids={ids} />
      </g>
      <Edging d={s.body} kind={design.edging} band={band} clip={bodyClip} hemY={s.hem} ids={ids} />
      {design.dalmaticCut === 'roman' && <path d="M64,300 L66,262 M136,300 L134,262" stroke="#000" strokeOpacity="0.35" />}
      <Cloth d={s.sleeves} color={color} fabric={design.fabric} ids={ids} />
      <g clipPath={url(sleeveClip)}>
        <Bands d={s.cuffs} width={7} band={band} work={design.embroidery} ids={ids} />
      </g>
      <Edging d={s.sleeves} kind={design.edging} band={band} clip={sleeveClip} hemY={s.cuffHem} ids={ids} />
    </g>
  );
}

const CHASUBLE: Record<string, string> = {
  gothic: 'M88,82 Q58,84 34,122 Q26,142 30,164 L40,332 Q100,362 160,332 L170,164 Q174,142 166,122 Q142,84 112,82 Z',
  roman: 'M86,84 Q70,86 68,104 L66,176 Q78,198 72,238 L66,334 Q100,344 134,334 L128,238 Q122,198 134,176 L132,104 Q130,86 114,84 Z',
  borromean: 'M86,84 Q58,86 52,110 L52,182 Q62,204 58,244 L56,342 Q100,352 144,342 L142,244 Q138,204 148,182 L148,110 Q142,86 114,84 Z',
  spanish: 'M86,84 Q60,86 56,108 L58,172 Q72,192 64,232 L60,300 Q62,352 100,354 Q138,352 140,300 L136,232 Q128,192 142,172 L144,108 Q140,86 114,84 Z',
  monastic: 'M88,82 Q50,84 24,128 Q14,152 20,184 L32,376 Q100,398 168,376 L180,184 Q186,152 176,128 Q150,84 112,82 Z',
};

/** Below this line the outline is the hem, where fringe hangs. */
const CHASUBLE_HEM: Record<string, number> = { gothic: 318, roman: 326, borromean: 334, spanish: 318, monastic: 362 };

const ORPHREY: Record<string, { d: string; width: number }> = {
  'y-cross': { d: 'M64,88 L100,152 L136,88 M100,150 L100,400', width: 11 },
  column: { d: 'M100,80 L100,400', width: 20 },
  'latin-cross': { d: 'M100,80 L100,400 M40,172 L160,172', width: 12 },
  tau: { d: 'M50,100 Q100,116 150,100 M100,108 L100,400', width: 11 },
  none: { d: '', width: 0 },
};

/** Where the symbol sits: on the column, below the orphrey crossing. */
const SYMBOL_Y = 228;

function Symbol({ kind, color, band, work, ids, arms }: { kind: string; color: LiturgicalColor; band: Band; work: string; ids: Ids; arms?: Arms }) {
  if (kind === 'none') return null;
  const ink = work === 'goldwork' && band.metal ? url(band.metal === 'silver' ? ids.silver : ids.gold) : band.fill;
  const edge = work === 'applique' ? '#4a3608' : work === 'goldwork' ? GOLD_DARK : 'none';
  const y = SYMBOL_Y;
  return (
    <g>
      <circle cx="100" cy={y} r="17" fill={FABRIC[color]} stroke={ink} strokeWidth="2" />
      {work !== 'machine' && <circle cx="100" cy={y} r="19" fill="none" stroke={edge} strokeWidth="1" />}
      {kind === 'arms' && (
        <g transform={`translate(89.5,${y - 12.5}) scale(0.21)`}>
          <Shield arms={arms ?? DEFAULT_ARMS} />
        </g>
      )}
      {kind === 'ihs' && (
        <g>
          <text x="100" y={y + 5} textAnchor="middle" fontFamily="Georgia, serif" fontWeight="bold" fontSize="13" fill={ink} stroke={edge} strokeWidth="0.4">IHS</text>
          <path d={`M100,${y - 14} v7 M97,${y - 11} h6`} stroke={ink} strokeWidth="1.6" />
        </g>
      )}
      {kind === 'chi-rho' && (
        <g stroke={ink} strokeWidth="2.4" fill="none" strokeLinecap="round">
          <path d={`M90,${y - 8} L110,${y + 10} M110,${y - 8} L90,${y + 10}`} />
          <path d={`M100,${y - 12} L100,${y + 13} M100,${y - 12} Q109,${y - 12} 109,${y - 6} Q109,${y} 100,${y}`} />
        </g>
      )}
      {kind === 'cross' && <path d={`M100,${y - 12} v24 M91,${y - 4} h18`} stroke={ink} strokeWidth="3.5" />}
      {kind === 'sacred-heart' && (
        <g>
          <path d={`M100,${y - 13} v8 M96.5,${y - 10} h7`} stroke={ink} strokeWidth="1.6" />
          <path d={`M97,${y - 5} Q100,${y - 11} 103,${y - 5}`} stroke="#e0741e" strokeWidth="2" fill="none" />
          <path
            d={`M100,${y + 12} C86,${y + 2} 87,${y - 6} 94,${y - 5} C97,${y - 5} 100,${y - 2} 100,${y} C100,${y - 2} 103,${y - 5} 106,${y - 5} C113,${y - 6} 114,${y + 2} 100,${y + 12} Z`}
            fill="#b3202a"
            stroke={ink}
            strokeWidth="1"
          />
          <path d={`M90,${y + 1} Q100,${y + 5} 110,${y + 1}`} stroke="#3a5a1a" strokeWidth="1.3" fill="none" strokeDasharray="1.5 1" />
        </g>
      )}
      {kind === 'marian' && (
        <g>
          <path d={`M100,${y - 14} v9 M95,${y - 11} h10 M91,${y - 5} h18`} stroke={ink} strokeWidth="1.6" />
          <text x="100" y={y + 11} textAnchor="middle" fontFamily="Georgia, serif" fontWeight="bold" fontSize="17" fill={ink} stroke={edge} strokeWidth="0.4">M</text>
        </g>
      )}
    </g>
  );
}

function Chasuble({ color, d: design, ids, arms }: { color: LiturgicalColor; d: VestmentDesign; ids: Ids; arms?: Arms }) {
  const d = CHASUBLE[design.chasubleCut] ?? CHASUBLE.gothic;
  const o = ORPHREY[design.orphrey] ?? ORPHREY['y-cross'];
  const clip = ids.clip('chasuble');
  const full = design.chasubleCut === 'gothic' || design.chasubleCut === 'monastic';
  const band = bandFor(color, design.orphreyColor);
  return (
    <g>
      <clipPath id={clip}>
        <path d={d} />
      </clipPath>
      <Cloth d={d} color={color} fabric={design.fabric} ids={ids} />
      <g clipPath={url(clip)}>
        {full && (
          <path d="M58,170 Q62,260 64,350 M142,170 Q138,260 136,350 M78,190 Q80,280 80,370 M122,190 Q120,280 120,370" stroke="#000" strokeOpacity="0.13" strokeWidth="2" fill="none" />
        )}
        <Bands d={o.d} width={o.width} band={band} work={design.embroidery} ids={ids} />
      </g>
      <Edging d={d} kind={design.edging} band={band} clip={clip} hemY={CHASUBLE_HEM[design.chasubleCut] ?? 320} ids={ids} />
      <Symbol kind={design.symbol} color={color} band={band} work={design.embroidery} ids={ids} arms={arms} />
    </g>
  );
}

const WOOL = '#f8f6f0';
const WOOL_EDGE = '#cfc9bb';

/**
 * The back of the pallium's ring, resting on the shoulders. Seen from the front it disappears behind
 * the neck and collar, so only the parts over the shoulders are drawn.
 */
function PalliumBack({ ids }: { ids: Ids }) {
  const clip = ids.clip('pallium-back');
  return (
    <g fill="none">
      <clipPath id={clip}>
        <rect x="0" y="-20" width="94" height="440" />
        <rect x="106" y="-20" width="94" height="440" />
      </clipPath>
      <g clipPath={url(clip)}>
        <path d="M66,94 Q100,72 134,94" stroke={WOOL_EDGE} strokeWidth="8" />
        <path d="M66,94 Q100,72 134,94" stroke={WOOL} strokeWidth="6.5" />
      </g>
    </g>
  );
}

/** The front of the ring, across the chest, and the pendant hanging down the front (CE 62). */
function Pallium() {
  const cross = (x: number, y: number, s = 4.5) => (
    <path key={`${x}-${y}`} d={`M${x},${y - s} v${2 * s} M${x - s},${y} h${2 * s}`} stroke="#111" strokeWidth="2" />
  );
  return (
    <g>
      <g fill="none">
        <path d="M66,94 Q100,128 134,94" stroke={WOOL_EDGE} strokeWidth="8" />
        <path d="M66,94 Q100,128 134,94" stroke={WOOL} strokeWidth="6.5" />
      </g>
      <rect x="95.5" y="110" width="9" height="94" fill={WOOL} stroke={WOOL_EDGE} strokeWidth="0.8" />
      <rect x="95.5" y="198" width="9" height="8" fill="#111" />
      {cross(100, 140)}
      {cross(100, 178)}
      {cross(76, 104, 3)}
      {cross(124, 104, 3)}
      {/* Pins at the front and on the left shoulder (the viewer's right); the third is at the back. */}
      <circle cx="100" cy="114" r="1.6" fill={GOLD} stroke={GOLD_DARK} strokeWidth="0.4" />
      <circle cx="124" cy="108" r="1.6" fill={GOLD} stroke={GOLD_DARK} strokeWidth="0.4" />
    </g>
  );
}

const COPE = 'M98,84 Q66,84 46,108 Q28,134 26,200 L24,398 Q52,404 80,400 L88,150 Q90,110 98,92 Z ' +
  'M102,84 Q134,84 154,108 Q172,134 174,200 L176,398 Q148,404 120,400 L112,150 Q110,110 102,92 Z';
const COPE_BANDS = 'M54,104 Q74,88 95,90 Q88,112 85,150 L77,402 M146,104 Q126,88 105,90 Q112,112 115,150 L123,402';

function Cope({ color, d: design, ids }: { color: LiturgicalColor; d: VestmentDesign; ids: Ids }) {
  const clip = ids.clip('cope');
  const band = bandFor(color, design.orphreyColor);
  const metal = design.morse === 'silver' ? SILVER : GOLD;
  return (
    <g>
      <clipPath id={clip}>
        <path d={COPE} />
      </clipPath>
      <Cloth d={COPE} color={color} fabric={design.fabric} ids={ids} />
      <g clipPath={url(clip)}>
        <path d="M44,150 Q40,280 44,396 M156,150 Q160,280 156,396 M62,130 Q60,260 60,398 M138,130 Q140,260 140,398" stroke="#000" strokeOpacity="0.12" strokeWidth="2" fill="none" />
        <Bands d={COPE_BANDS} width={13} band={band} work={design.embroidery} ids={ids} />
      </g>
      <Edging d={COPE} kind={design.edging} band={band} clip={clip} hemY={384} ids={ids} />
      {/* Morse */}
      {design.morse === 'cloth' && <rect x="84" y="120" width="32" height="10" rx="2" fill={band.fill} stroke="#00000055" />}
      {design.morse !== 'cloth' && (
        <g>
          <rect x="82" y="116" width="36" height="17" rx="5" fill={metal} stroke={design.morse === 'silver' ? '#6d737a' : GOLD_DARK} />
          {design.morse === 'silver' && <path d="M88,124.5 h24 M100,119 v11" stroke="#6d737a" strokeWidth="1.2" />}
          {design.morse === 'gilt' && (
            <g>
              <path d="M100,117 q6,0 6,7.5 q0,7.5 -6,7.5 q-6,0 -6,-7.5 q0,-7.5 6,-7.5 Z" fill="#2c4f9a" stroke={GOLD_DARK} />
              <circle cx="100" cy="124.5" r="3" fill="#a3191c" />
              <circle cx="87" cy="124.5" r="2" fill="#2c6a34" />
              <circle cx="113" cy="124.5" r="2" fill="#2c6a34" />
            </g>
          )}
        </g>
      )}
    </g>
  );
}

/** The back of the cope, with its hood or shield, as a small inset. */
function CopeBack({ color, d: design, arms }: { color: LiturgicalColor; d: VestmentDesign; arms?: Arms }) {
  const band = bandFor(color, design.orphreyColor);
  const hood: Record<string, JSX.Element> = {
    shield: <path d="M14,6 H46 V20 Q46,34 30,42 Q14,34 14,20 Z" />,
    round: <path d="M12,6 H48 Q48,36 30,40 Q12,36 12,6 Z" />,
    hood: <path d="M16,6 Q30,2 44,6 Q46,24 30,32 Q14,24 16,6 Z" />,
    arms: <path d="M14,6 H46 V20 Q46,34 30,42 Q14,34 14,20 Z" />,
  };
  const shape = hood[design.copeHood] ?? hood.shield;
  return (
    <g transform="translate(2,-16) scale(0.95)">
      <rect x="0" y="-2" width="60" height="70" rx="5" fill="#fffdf8" stroke="#d6c79f" />
      <text x="30" y="64" textAnchor="middle" fontSize="7" fill="#7a6a58" fontFamily="Georgia, serif">back</text>
      <path d="M8,4 Q30,0 52,4 L56,54 Q30,60 4,54 Z" fill={FABRIC[color]} stroke={OUTLINE} />
      <path d="M8,4 Q30,0 52,4" stroke={band.fill} strokeWidth="4" fill="none" />
      <g fill={FABRIC[color]} stroke={band.fill} strokeWidth="2">{shape}</g>
      {design.copeHood === 'arms' && (
        <g transform="translate(22,9) scale(0.16)">
          <Shield arms={arms ?? DEFAULT_ARMS} />
        </g>
      )}
      {design.copeHood !== 'arms' && design.copeHood !== 'hood' && (
        <path d="M30,12 v16 M24,18 h12" stroke={band.fill} strokeWidth="2" />
      )}
      {design.copeHood === 'round' && design.edging === 'fringe' && <path d="M12,6 Q12,36 30,40 Q48,36 48,6" stroke={band.fill} strokeWidth="3" strokeDasharray="0.8 1.2" fill="none" />}
    </g>
  );
}

const VEIL = 'M56,98 Q100,114 144,98 L148,172 Q132,236 108,242 L92,242 Q68,236 52,172 Z';

function HumeralVeil({ style, ids }: { style: string; ids: Ids }) {
  const gold = style === 'goldwork';
  const clip = ids.clip('veil');
  const motif = (x: number) => {
    if (style === 'ihs') {
      return <text x={x} y="214" textAnchor="middle" fontFamily="Georgia, serif" fontWeight="bold" fontSize="8" fill={GOLD}>IHS</text>;
    }
    if (gold) {
      return (
        <g>
          {Array.from({ length: 12 }, (_, i) => {
            const a = (Math.PI * 2 * i) / 12;
            return <line key={i} x1={x + 4 * Math.cos(a)} y1={210 + 4 * Math.sin(a)} x2={x + 9 * Math.cos(a)} y2={210 + 9 * Math.sin(a)} stroke={url(ids.gold)} strokeWidth="1.6" />;
          })}
          <circle cx={x} cy="210" r="3.5" fill={url(ids.gold)} />
        </g>
      );
    }
    return <path d={`M${x},204 v12 M${x - 4},208 h8`} stroke={GOLD} strokeWidth="1.4" />;
  };
  return (
    <g>
      <clipPath id={clip}>
        <path d={VEIL} />
      </clipPath>
      <path d={VEIL} fill="#fbf8ef" stroke={LINEN_EDGE} />
      <path d={VEIL} fill={url(ids.fabric)} opacity="0.5" />
      <g clipPath={url(clip)} fill="none">
        <path d={VEIL} stroke={gold ? url(ids.gold) : GOLD} strokeWidth={gold ? 9 : style === 'ihs' ? 5 : 3} />
        <path d="M70,120 Q74,170 80,236 M130,120 Q126,170 120,236" stroke="#000" strokeOpacity="0.08" strokeWidth="2" />
      </g>
      {motif(76)}
      {motif(124)}
    </g>
  );
}

function Monstrance() {
  const cy = 176;
  return (
    <g>
      {Array.from({ length: 24 }, (_, i) => {
        const a = (Math.PI * 2 * i) / 24;
        const r2 = i % 2 === 0 ? 28 : 22;
        return <line key={i} x1={100 + 12 * Math.cos(a)} y1={cy + 12 * Math.sin(a)} x2={100 + r2 * Math.cos(a)} y2={cy + r2 * Math.sin(a)} stroke={GOLD} strokeWidth="2" />;
      })}
      <circle cx="100" cy={cy} r="12" fill={GOLD} stroke={GOLD_DARK} />
      <circle cx="100" cy={cy} r="7" fill="#fffef6" stroke={GOLD_DARK} strokeWidth="0.8" />
      <path d={`M100,${cy - 34} v8 M96,${cy - 31} h8`} stroke={GOLD} strokeWidth="2" />
      <rect x="97.5" y={cy + 12} width="5" height="34" fill={GOLD} stroke={GOLD_DARK} strokeWidth="0.6" />
      <ellipse cx="100" cy={cy + 30} rx="5" ry="3" fill={GOLD} stroke={GOLD_DARK} strokeWidth="0.6" />
      <path d={`M86,${cy + 58} L94,${cy + 46} L106,${cy + 46} L114,${cy + 58} Z`} fill={GOLD} stroke={GOLD_DARK} />
    </g>
  );
}

/** The violet sash, its fringed ends hanging at the left side. */
function Fascia() {
  const c = useContext(Prelate);
  return (
    <g>
      <path d="M66,196 Q100,204 134,196 L134,210 Q100,218 66,210 Z" fill={c.main} />
      <path d="M70,206 L66,276 L80,276 L80,208 Z M80,208 L82,268 L94,268 L90,210 Z" fill={c.ends} />
      {[68, 72, 76, 84, 88].map((x) => <line key={x} x1={x} y1={x < 80 ? 276 : 268} x2={x} y2={x < 80 ? 284 : 276} stroke={c.main} strokeWidth="1.2" />)}
    </g>
  );
}

/**
 * A white choir garment (surplice or rochet). Linen above; below the lace line, open-work lace through which the
 * black cassock shows, as real lace does. `laceTop` and `sleeveLaceTop` are where the lace begins (999 for none).
 */
function ChoirLinen({ body, edges, sleeves, laceTop, sleeveLaceTop, neck, ids, name }: {
  body: string; edges: string; sleeves: string; laceTop: number; sleeveLaceTop: number; neck: string; ids: Ids; name: string;
}) {
  const above = (y: number) => `M0,-40 H200 V${y} H0 Z`;
  const below = (y: number) => `M0,${y} H200 V440 H0 Z`;
  const cut = (label: string) => `${ids.lace}-${name}-${label}`;
  return (
    <g>
      <defs>
        <clipPath id={cut('body-linen')}><path d={above(laceTop)} /></clipPath>
        <clipPath id={cut('body-lace')}><path d={below(laceTop)} /></clipPath>
        <clipPath id={cut('sleeve-linen')}><path d={above(sleeveLaceTop)} /></clipPath>
        <clipPath id={cut('sleeve-lace')}><path d={below(sleeveLaceTop)} /></clipPath>
      </defs>
      {/* Sleeves first, then the body over them */}
      <g clipPath={`url(#${cut('sleeve-linen')})`}><path d={sleeves} fill={LINEN} stroke={LINEN_EDGE} /></g>
      {sleeveLaceTop < 999 && (
        <g clipPath={`url(#${cut('sleeve-lace')})`}>
          <path d={sleeves} fill={`url(#${ids.lace})`} />
          <path d={sleeves} fill="none" stroke={LINEN} strokeWidth="1.6" />
        </g>
      )}
      <g clipPath={`url(#${cut('body-linen')})`}>
        <path d={body} fill={LINEN} />
        {/* Only the body's outer edges: from the armpits down, and the hem, so no seam shows across the shoulder */}
        <path d={edges} fill="none" stroke={LINEN_EDGE} />
        {/* Soft folds falling from the yoke */}
        <path d="M86,120 L80,300 M100,118 L100,300 M114,120 L120,300" stroke={LINEN_EDGE} strokeWidth="0.8" fill="none" />
      </g>
      {laceTop < 999 && (
        <g clipPath={`url(#${cut('body-lace')})`}>
          <path d={body} fill={`url(#${ids.lace})`} />
          <path d={body} fill="none" stroke={LINEN} strokeWidth="1.6" />
        </g>
      )}
      {/* The band where linen meets lace */}
      {laceTop < 999 && <line x1="30" x2="170" y1={laceTop} y2={laceTop} stroke={LINEN} strokeWidth="2.5" clipPath={`url(#${cut('band')})`} />}
      <defs><clipPath id={cut('band')}><path d={body} /></clipPath></defs>
      {/* The neckline: a round yoke, low enough that the cassock's collar shows above it */}
      <path d={neck} fill="none" stroke={LINEN_EDGE} strokeWidth="1" />
    </g>
  );
}

/** The surplice: white, wide bell sleeves, to the knee. */
function Surplice({ lace, ids }: { lace: string; ids: Ids }) {
  // Shoulders wide enough to cover the cassock's, with a round yoke at the neck.
  const body = 'M84,90 Q100,100 116,90 L132,91 Q144,95 146,112 L154,300 L46,300 L54,112 Q56,95 68,91 Z';
  const sleeves =
    'M72,90 Q52,92 44,110 L24,232 Q46,242 72,236 L78,150 Z ' +
    'M128,90 Q148,92 156,110 L176,232 Q154,242 128,236 L122,150 Z';
  const laceTop = lace === 'deep' ? 232 : lace === 'edged' ? 284 : 999;
  const sleeveLaceTop = lace === 'deep' ? 200 : lace === 'edged' ? 222 : 999;
  return <ChoirLinen body={body} edges="M84,90 L68,91 M116,90 L132,91 M48.6,238 L46,300 L154,300 L151.4,238" sleeves={sleeves} laceTop={laceTop} sleeveLaceTop={sleeveLaceTop} neck="M84,90 Q100,100 116,90" ids={ids} name="surplice" />;
}

/** The rochet: white, narrow sleeves to the wrist, to the knee; lace is usual, and may reach the waist. */
function Rochet({ lace, ids }: { lace: string; ids: Ids }) {
  const body = 'M84,90 Q100,100 116,90 L130,91 Q140,95 140,112 L148,304 L52,304 L60,112 Q60,95 70,91 Z';
  const sleeves =
    'M72,90 Q56,92 52,104 L38,252 L60,256 L74,140 Z ' +
    'M128,90 Q144,92 148,104 L162,252 L140,256 L126,140 Z';
  const laceTop = lace === 'deep' ? 196 : lace === 'edged' ? 288 : 999;
  const sleeveLaceTop = lace === 'deep' ? 186 : lace === 'edged' ? 236 : 999;
  return <ChoirLinen body={body} edges="M84,90 L70,91 M116,90 L130,91 M58,150 L52,304 L148,304 L142,150" sleeves={sleeves} laceTop={laceTop} sleeveLaceTop={sleeveLaceTop} neck="M84,90 Q100,100 116,90" ids={ids} name="rochet" />;
}

/** The violet mozzetta: a cape to the elbows, buttoned down the front, below the cassock's collar. */
function Mozzetta() {
  const c = useContext(Prelate);
  return (
    <g>
      <path d="M84,89 Q100,99 116,89 L132,89 Q156,94 162,154 Q130,166 100,164 Q70,166 38,154 Q44,94 68,89 Z" fill={c.main} stroke={c.dark} />
      <path d="M84,89 Q100,99 116,89" fill="none" stroke={c.dark} strokeWidth="1.2" />
      <line x1="100" y1="96" x2="100" y2="164" stroke={c.dark} strokeWidth="1.2" />
      {Array.from({ length: 7 }, (_, i) => <circle key={i} cx="100" cy={102 + i * 9} r="1.4" fill="#b0183a" />)}
      <path d="M58,120 Q66,140 64,158 M142,120 Q134,140 136,158" stroke={c.dark} strokeWidth="0.6" fill="none" />
    </g>
  );
}

/** The biretta: a squarish cap; seen from the front, two of its curved ridges stand at the corners, and a tuft
 *  sits in the middle. */
function Biretta({ violet }: { violet: boolean }) {
  const c = useContext(Prelate);
  const fill = violet ? c.main : '#1b1b1b';
  const edge = violet ? c.dark : '#000';
  const tuft = violet ? c.tuft : '#2a2a2a';
  return (
    <g>
      {/* The cap, fitting the crown of the head */}
      <path d="M81,46 L83,33 Q100,30 117,33 L119,46 Q100,49 81,46 Z" fill={fill} stroke={edge} strokeWidth="0.6" />
      {/* Two ridges, curving up from the top edge at the corners */}
      <path d="M84,33 Q84,25 92,24 L93,31.5 Z" fill={fill} stroke={edge} strokeWidth="0.6" />
      <path d="M116,33 Q116,25 108,24 L107,31.5 Z" fill={fill} stroke={edge} strokeWidth="0.6" />
      {/* A cardinal's has no tuft. */}
      {!(violet && c.scarlet) && <circle cx="100" cy="29" r="2.8" fill={tuft} stroke={edge} strokeWidth="0.4" />}
    </g>
  );
}

/**
 * The zucchetto: a shallow skullcap on the crown. Its edges lie on the hair's outline, so it covers the top of every
 * hairstyle and no hair rises above it; hair shows only below it, at the temples.
 */
const ZUCCHETTO_HAIR = 'M82.6,44.5 Q82,33.8 100,33.4 Q118,33.8 117.4,44.5 Q100,38.6 82.6,44.5 Z';
/** On a bald or receding head, lower: hugging the scalp rather than resting on hair. */
const ZUCCHETTO_SCALP = 'M84.5,46.5 Q84,37.4 100,37 Q116,37.4 115.5,46.5 Q100,41.6 84.5,46.5 Z';
export const zucchettoPath = (hairStyle?: string) => (hairStyle === 'bald' || hairStyle === 'receding' ? ZUCCHETTO_SCALP : ZUCCHETTO_HAIR);

function Zucchetto({ hairStyle }: { hairStyle?: string }) {
  const c = useContext(Prelate);
  const low = hairStyle === 'bald' || hairStyle === 'receding';
  const dy = low ? 3.6 : 0;
  return (
    <g>
      <path d={zucchettoPath(hairStyle)} fill={c.main} stroke={c.dark} />
      {/* The seams that meet at the stem */}
      <g transform={`translate(0,${dy})`}>
        <path d="M100,33.6 V38.8 M91.5,35 Q92,37.5 90.8,40.6 M108.5,35 Q108,37.5 109.2,40.6" stroke="#4d1f63" strokeWidth="0.45" fill="none" />
        <circle cx="100" cy="33.5" r="0.9" fill="#4d1f63" />
      </g>
    </g>
  );
}

const MITRE_SHAPE: Record<string, { d: string; top: number }> = {
  gothic: { d: 'M80,48 L80,22 Q88,2 100,-10 Q112,2 120,22 L120,48 Z', top: -10 },
  baroque: { d: 'M78,48 Q72,20 84,0 Q92,-12 100,-19 Q108,-12 116,0 Q128,20 122,48 Z', top: -19 },
  modern: { d: 'M82,48 L82,32 Q90,18 100,10 Q110,18 118,32 L118,48 Z', top: 10 },
};

function Mitre({ kind, style }: { kind: MitreKind; style: string }) {
  const shape = MITRE_SHAPE[style] ?? MITRE_SHAPE.gothic;
  const body = kind === 'pretiosa' ? '#d8b23e' : '#f6f2e6';
  const band = '#c79d2b';
  return (
    <g>
      <path d={shape.d} fill={body} stroke="#b89a4a" strokeWidth="1" />
      {kind === 'pretiosa' && <path d={shape.d} fill="none" stroke="#fff3c4" strokeOpacity="0.5" strokeWidth="0.8" transform="translate(0,2)" />}
      {kind !== 'simplex' && (
        <g fill={band} stroke="#8a6d1a" strokeWidth="0.5">
          <rect x="78" y="40" width="44" height="8" />
          <path d={`M96,40 L96,${shape.top + 6} Q100,${shape.top + 2} 104,${shape.top + 6} L104,40 Z`} />
        </g>
      )}
      {kind === 'pretiosa' && (
        <g>
          <circle cx="100" cy={(shape.top + 40) / 2} r="2.5" fill="#a3191c" />
          <circle cx="100" cy={(shape.top + 40) / 2 + 12} r="2" fill="#2c4f9a" />
          <circle cx="88" cy="44" r="1.8" fill="#2c6a34" />
          <circle cx="112" cy="44" r="1.8" fill="#2c6a34" />
        </g>
      )}
    </g>
  );
}

function Crosier({ kind }: { kind: string }) {
  if (kind === 'wood') {
    return (
      <g stroke="#7a5230" fill="none" strokeLinecap="round">
        <line x1="160" y1="40" x2="160" y2="404" strokeWidth="4.5" />
        <path d="M160,42 Q160,12 176,12 Q190,13 189,28 Q188,38 182,40" strokeWidth="4.5" />
        <path d="M160,250 L160,256" stroke="#4a3018" strokeWidth="5" />
      </g>
    );
  }
  const metal = kind === 'silver' ? SILVER : GOLD;
  const edge = kind === 'silver' ? '#7d8288' : GOLD_DARK;
  if (kind === 'silver') {
    // Gothic crook with leafy crockets, enclosing a small figure.
    return (
      <g strokeLinecap="round">
        <line x1="160" y1="44" x2="160" y2="404" stroke={metal} strokeWidth="4" />
        <path d="M160,46 Q158,4 180,4 Q198,6 196,26 Q194,42 178,40" stroke={metal} strokeWidth="4" fill="none" />
        {[[166, 10], [176, 3], [188, 6], [196, 16], [196, 30]].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="2.4" fill={metal} stroke={edge} strokeWidth="0.5" />
        ))}
        <path d="M178,22 v14 M174,26 h8" stroke={edge} strokeWidth="2" />
        <path d="M154,52 h12 l-2,14 h-8 Z" fill={metal} stroke={edge} />
      </g>
    );
  }
  // Gilt bronze, Romanesque spiral.
  return (
    <g strokeLinecap="round">
      <line x1="160" y1="44" x2="160" y2="404" stroke={metal} strokeWidth="4.5" />
      <path d="M160,46 Q158,2 182,2 Q200,4 198,22 Q196,38 180,36 Q168,34 170,24 Q172,16 180,17 Q186,18 185,24" stroke={metal} strokeWidth="4" fill="none" />
      <circle cx="160" cy="58" r="7" fill={metal} stroke={edge} />
      <circle cx="160" cy="58" r="2.5" fill="#a3191c" />
      <path d="M160,120 v6 M160,240 v6" stroke={edge} strokeWidth="5" />
    </g>
  );
}

const HAIR: Record<string, string> = {
  short: 'M81,56 Q82,36 100,36 Q118,36 119,56 Q114,44 100,44 Q86,44 81,56 Z',
  parted: 'M81,58 Q79,36 99,35 Q120,35 119,58 Q117,46 110,43 Q98,47 86,46 Q82,50 81,58 Z',
  // Receded at the temples; the corners stay inside the head (circle r=19 at 100,58) so no gap shows.
  receding: 'M81,57 Q82,38.5 100,38.5 Q118,38.5 119,57 Q117.5,50 115,47.5 L110.5,43.5 Q105,43.2 100,45.5 Q95,43.2 89.5,43.5 L85,47.5 Q82.5,50 81,57 Z',
  bald: 'M81,62 Q80,52 83,47 L85,59 Z M119,62 Q120,52 117,47 L115,59 Z',
};

export function Head({ look }: { look: Appearance }) {
  const opt = (k: keyof Appearance) => APPEARANCE[k].options.find((o) => o.id === look[k]);
  const skin = opt('skin')?.swatch ?? SKIN;
  const hair = opt('hair')?.swatch ?? '#6b5640';
  const dark = shade(skin, 0.35);
  return (
    <g>
      <rect x="93" y="72" width="14" height="14" fill={skin} />
      <circle cx="100" cy="58" r="19" fill={skin} />
      <ellipse cx="81.5" cy="60" rx="2.2" ry="4" fill={skin} />
      <ellipse cx="118.5" cy="60" rx="2.2" ry="4" fill={skin} />
      {look.hairStyle === 'bald' && <path d="M88,42 Q100,37 110,41" stroke="#fff" strokeOpacity="0.35" strokeWidth="2" fill="none" />}
      <path d={HAIR[look.hairStyle] ?? HAIR.short} fill={hair} />
      <path d="M90,53 q3,-1.5 6,0 M104,53 q3,-1.5 6,0" stroke={look.hair === 'white' ? '#bdb8ae' : hair} strokeWidth="1.2" fill="none" />
      <circle cx="93" cy="58" r="1.6" fill="#2a2018" />
      <circle cx="107" cy="58" r="1.6" fill="#2a2018" />
      <path d="M100,59 q-1.5,4 0.5,5" stroke={dark} strokeWidth="0.9" fill="none" />
      {look.beard === 'short' && (
        <path d="M82,60 Q84,76 100,78 Q116,76 118,60 Q116,70 108,71 Q100,69 92,71 Q84,70 82,60 Z M93,67 Q100,64 107,67 Q100,66.5 93,67 Z" fill={hair} opacity="0.85" />
      )}
      {look.beard === 'full' && (
        <path d="M81,56 Q80,86 100,88 Q120,86 119,56 Q116,70 108,70 Q100,67 92,70 Q84,70 81,56 Z M92,67 Q100,63 108,67 Q100,66 92,67 Z" fill={hair} />
      )}
      <path d="M95,68.5 Q100,71 105,68.5" stroke={look.beard === 'full' ? shade(hair, 0.4) : shade(skin, 0.3)} strokeWidth="1.2" fill="none" />
      {look.glasses === 'round' && (
        <g fill="#fff" fillOpacity="0.15" stroke="#2b2b2b" strokeWidth="1">
          <circle cx="93" cy="58" r="4.6" />
          <circle cx="107" cy="58" r="4.6" />
          <path d="M97.6,57.5 Q100,56 102.4,57.5 M88.4,57 L82,56 M111.6,57 L118,56" fill="none" />
        </g>
      )}
      {look.glasses === 'rect' && (
        <g fill="#fff" fillOpacity="0.15" stroke="#2b2b2b" strokeWidth="1.1">
          <rect x="87.5" y="54.5" width="10" height="7" rx="1.5" />
          <rect x="102.5" y="54.5" width="10" height="7" rx="1.5" />
          <path d="M97.5,57 L102.5,57 M87.5,56.5 L82,56 M112.5,56.5 L118,56" fill="none" />
        </g>
      )}
    </g>
  );
}

/**
 * The maniple, over the left forearm (the viewer's right), its two ends hanging together below the wrist.
 * Worn in the Missal of 1962.
 */
function Maniple({ color, d: design, ids }: { color: LiturgicalColor; d: VestmentDesign; ids: Ids }) {
  const band = bandFor(color, design.orphreyColor);
  const strip = 'M145,232 L159,235 L164,304 Q153,309 141,304 Z';
  const clip = ids.clip('maniple');
  return (
    <g>
      <clipPath id={clip}><path d={strip} /></clipPath>
      <Cloth d={strip} color={color} fabric={design.fabric} ids={ids} />
      {/* Where it passes over the forearm */}
      <path d="M142,236 Q152,242 162,240" stroke="#000" strokeOpacity="0.3" fill="none" />
      <Edging d={strip} kind={design.edging === 'none' ? 'galloon' : design.edging} band={band} clip={clip} hemY={300} ids={ids} />
      <path d="M153,284 v14 M147,290 h12" stroke={band.fill} strokeWidth="2.4" />
    </g>
  );
}

/** Buskins and sandals: silk slippers in the color of the day, a small cross worked on each. */
function Sandals({ color }: { color: LiturgicalColor }) {
  const trim = trimFor(color);
  return (
    <g>
      {[82, 118].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="408" rx="15" ry="6" fill={FABRIC[color]} stroke={trim} strokeWidth="1.4" />
          <path d={`M${x},404 v6 M${x - 3},406.5 h6`} stroke={trim} strokeWidth="1.2" />
        </g>
      ))}
    </g>
  );
}

/** The prelate's color: a bishop's violet, or a cardinal's scarlet (11a). */
const VIOLET_P = { main: '#6b2d8a', dark: '#4a1f60', ends: '#5e2779', tuft: '#8b3dab', scarlet: false };
const SCARLET_P = { main: '#b3121c', dark: '#7a0c12', ends: '#9a0f18', tuft: '#b3121c', scarlet: true };
const Prelate = createContext(VIOLET_P);

/** The cappa magna's train, spread on the floor behind him. */
function CappaTrain() {
  const c = useContext(Prelate);
  const CAPPA = c.main;
  const CAPPA_DARK = c.dark;
  return <path d="M26,392 Q100,382 174,392 L198,417 Q100,426 2,417 Z" fill={shade(CAPPA, 0.25)} stroke={CAPPA_DARK} />;
}

/** The cappa magna: a great violet mantle to the floor, open in front below the cape, under a hooded cape. */
function CappaMagna() {
  const c = useContext(Prelate);
  const CAPPA = c.main;
  const CAPPA_DARK = c.dark;
  return (
    <g>
      <path d="M84,90 Q50,94 40,150 L18,402 Q56,410 88,406 L92,214 Q96,150 100,98 Z" fill={CAPPA} stroke={CAPPA_DARK} />
      <path d="M116,90 Q150,94 160,150 L182,402 Q144,410 112,406 L108,214 Q104,150 100,98 Z" fill={CAPPA} stroke={CAPPA_DARK} />
      {/* Deep folds of wool */}
      <path d="M44,200 L32,400 M64,190 L60,404 M156,200 L168,400 M136,190 L140,404" stroke={CAPPA_DARK} strokeOpacity="0.55" fill="none" />
      {/* The hooded cape, closed in front, to below the elbows; lined with silk since 1969 */}
      <path d="M84,89 Q100,99 116,89 L134,89 Q166,96 170,176 Q134,190 100,188 Q66,190 30,176 Q34,96 66,89 Z" fill={CAPPA} stroke={CAPPA_DARK} />
      <path d="M30,176 Q66,190 100,188 Q134,190 170,176" fill="none" stroke="#b0183a" strokeWidth="1.2" />
      <path d="M84,89 Q100,99 116,89" fill="none" stroke={CAPPA_DARK} strokeWidth="1.2" />
      <path d="M54,124 Q62,152 60,182 M146,124 Q138,152 140,182" stroke={CAPPA_DARK} strokeWidth="0.6" fill="none" />
    </g>
  );
}

function Hands({ ring, look, glove }: { ring: string | null; look: Appearance; glove?: LiturgicalColor }) {
  const metal = ring === 'silver' ? SILVER : GOLD;
  const skin = APPEARANCE.skin.options.find((o) => o.id === look.skin)?.swatch ?? SKIN;
  const trim = glove ? trimFor(glove) : 'none';
  return (
    <g fill={glove ? FABRIC[glove] : skin}>
      <ellipse cx="46" cy="258" rx="8" ry="10" stroke={trim} />
      <ellipse cx="154" cy="258" rx="8" ry="10" stroke={trim} />
      {/* Pontifical gloves: a cross worked on the back of each, and the ring over the right glove */}
      {glove && <path d="M46,252 v9 M42.5,255.5 h7 M154,252 v9 M150.5,255.5 h7" stroke={trim} strokeWidth="1.3" />}
      {ring && <circle cx="45" cy="262" r="2.4" fill="none" stroke={metal} strokeWidth="1.8" />}
      {ring === 'amethyst' && <circle cx="45" cy="259.6" r="1.7" fill="#7b3fa0" stroke="#3d1552" strokeWidth="0.4" />}
    </g>
  );
}

interface Props {
  vesting: Vesting;
  design?: VestmentDesign;
  appearance?: Appearance;
  /** The archbishop's arms, for vestments embroidered with them. */
  arms?: Arms;
  /** The cope's design, if different from the set (e.g. a cope from the sacristy). */
  copeDesign?: VestmentDesign;
  /** Show only the first N garments (for vesting step by step). */
  step?: number;
  highlight?: GarmentId | null;
  title?: string;
  /** A Monsignor's rank, for the piping of his cassock. */
  monsignor?: 'prelate' | 'chaplain';
  /** A religious bishop's habit, in place of the cassock. */
  habit?: HabitInfo;
}

export default function VestmentFigure({ vesting, design = DEFAULT_DESIGN, appearance, arms, copeDesign, step, highlight, title, monsignor, habit }: Props) {
  const look = appearance ?? DEFAULT_APPEARANCE[vesting.order];
  const ids = makeIds(useId());
  const shown = vesting.garments.slice(0, step ?? vesting.garments.length);
  const has = (id: GarmentId) => shown.some((g) => g.id === id);
  const colorOf = (id: GarmentId) => shown.find((g) => g.id === id)?.color ?? vesting.color;
  const deacon = vesting.order === 'deacon';
  const outer: GarmentId = vesting.garments.some((g) => g.id === 'cope')
    ? 'cope'
    : vesting.garments.some((g) => g.id === 'chasuble' || g.id === 'dalmatic')
      ? (deacon ? 'dalmatic' : 'chasuble')
      : 'stole';
  const apparel = design.amice === 'apparel';

  const layer: Record<GarmentId, () => JSX.Element | null> = {
    cassock: () => habit && vesting.order === 'archbishop'
      ? <Habit h={habit} covered={shown.some((g) => ['alb', 'surplice', 'rochet', 'chasuble', 'dalmatic', 'cope'].includes(g.id))} />
      : <Cassock bishop={vesting.order === 'archbishop'} fill={vesting.scarlet === 'choir' ? '#a8111a' : undefined} piping={vesting.scarlet ? '#c8202a' : monsignor === 'chaplain' ? '#6b2d8a' : monsignor === 'prelate' ? '#b0183a' : undefined} />,
    fascia: () => <Fascia />,
    surplice: () => <Surplice lace={design.choirLace} ids={ids} />,
    rochet: () => <Rochet lace={design.choirLace} ids={ids} />,
    mozzetta: () => <Mozzetta />,
    biretta: () => null,
    zucchetto: () => null,
    amice: () => <Amice apparel={apparel} color={vesting.color} ids={ids} />,
    alb: () => (
      <Alb
        style={design.albStyle}
        underlay={design.laceUnderlay === 'color' ? FABRIC[vesting.color] : design.laceUnderlay === 'red' ? '#b0183a' : null}
        ids={ids}
      />
    ),
    cincture: () => <Cincture kind={design.cincture} color={vesting.color} />,
    'pectoral-cross': () => <PectoralCross kind={design.pectoralCross} low={vesting.garments.some((g) => g.id === 'cope')} />,
    stole: () => <Stole color={colorOf('stole')} deacon={deacon} d={design} ids={ids} arms={arms} />,
    dalmatic: () => <Dalmatic color={colorOf('dalmatic')} d={design} ids={ids} />,
    chasuble: () => <Chasuble color={colorOf('chasuble')} d={design} ids={ids} arms={arms} />,
    cope: () => <Cope color={colorOf('cope')} d={copeDesign ?? design} ids={ids} />,
    'humeral-veil': () => (
      <g>
        <HumeralVeil style={design.veilStyle} ids={ids} />
        <Monstrance />
      </g>
    ),
    pallium: () => <Pallium />,
    mitre: () => null,
    crosier: () => null,
    ring: () => null,
    // Drawn apart from the layers: the maniple and gloves over the hands, the sandals on the feet.
    maniple: () => null,
    gloves: () => null,
    buskins: () => null,
    // Beneath the dalmatic, which covers it.
    tunicle: () => null,
    'cappa-magna': () => <CappaMagna />,
  };

  return (
    <Prelate.Provider value={vesting.scarlet ? SCARLET_P : VIOLET_P}>
    <svg viewBox="0 -20 200 440" className="vestment-figure" role="img" aria-label={title ?? `${vesting.order} vested for ${vesting.occasion}`}>
      <Defs ids={ids} fabric={design.fabric} />
      <ellipse cx="100" cy="414" rx="70" ry="7" fill="#000" opacity="0.12" />
      {has('cappa-magna') && <CappaTrain />}
      {has('buskins') ? <Sandals color={colorOf('buskins')} /> : (
        <g>
          <ellipse cx="82" cy="408" rx="15" ry="6" fill="#111" />
          <ellipse cx="118" cy="408" rx="15" ry="6" fill="#111" />
        </g>
      )}
      {has('crosier') && <Crosier kind={design.crosier} />}
      <Base suit={deacon && !vesting.garments.some((g) => g.id === 'cassock')} />
      {shown.map((g) => (
        <g key={g.id} className={highlight === g.id ? 'garment highlighted' : 'garment'}>
          {layer[g.id]()}
          {g.id === outer && has('pallium') && <PalliumBack ids={ids} />}
          {/* Around the neck, above the outer vestment: the amice, with the pallium's ring passing behind it. */}
          {g.id === outer && has('amice') && (apparel ? <Apparel color={vesting.color} ids={ids} /> : <AmiceCollar />)}
          {/* The stole is tucked under the cincture, which holds it in place. */}
          {g.id === 'stole' && has('cincture') && <Cincture kind={design.cincture} color={vesting.color} />}
        </g>
      ))}
      <Head look={look} />
      {has('biretta') && (
        <g className={highlight === 'biretta' ? 'garment highlighted' : 'garment'}><Biretta violet={vesting.order === 'archbishop'} /></g>
      )}
      {has('zucchetto') && !has('mitre') && !has('biretta') && (
        <g className={highlight === 'zucchetto' ? 'garment highlighted' : 'garment'}><Zucchetto hairStyle={look.hairStyle} /></g>
      )}
      {has('mitre') && vesting.mitre && (
        <g className={highlight === 'mitre' ? 'garment highlighted' : 'garment'}><Mitre kind={vesting.mitre} style={design.mitreStyle} /></g>
      )}
      {/* At Benediction the hands are hidden under the humeral veil, holding the monstrance. */}
      {has('maniple') && (
        <g className={highlight === 'maniple' ? 'garment highlighted' : 'garment'}><Maniple color={colorOf('maniple')} d={design} ids={ids} /></g>
      )}
      {!has('humeral-veil') && <Hands ring={has('ring') ? design.ring : null} look={look} glove={has('gloves') ? colorOf('gloves') : undefined} />}
      {has('cope') && <CopeBack color={colorOf('cope')} d={copeDesign ?? design} arms={arms} />}
    </svg>
    </Prelate.Provider>
  );
}
