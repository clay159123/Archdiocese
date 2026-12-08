import type { SeePatron } from '../../data/sees';
import type { Arms } from '../../types';
import type { CathedralDesign } from '../../data/cathedral/options';
import type { DesignItem } from '../../data/cathedral/shopDesign';
import { Shield } from '../ArmsSvg';

// Previews of the cathedral shop's own items: a rosary, a holy card, a medal, the guidebook. viewBox 0 0 200 200.

const GOLD = '#d4af37';
const GOLD_DARK = '#8a6d1a';
const SILVER = '#c9ccd1';
const SILVER_DARK = '#7d838c';

interface Ctx {
  /** The see's patron, who takes Saint Clare's place on medals and cards. */
  patron?: SeePatron;
  cathedral: CathedralDesign;
  arms: Arms;
  /** The cathedral's title is a mystery or title of Our Lady. */
  marian: boolean;
  name: string;
}

/** Small pictures used on the cards, medals, and centerpieces. */
function Motif({ kind, x, y, s, ctx, mono }: { kind: string; x: number; y: number; s: number; ctx: Ctx; mono?: string }) {
  const c = (color: string) => mono ?? color;
  switch (kind) {
    case 'facade': {
      const towers = ctx.cathedral.towers;
      return (
        <g fill={c('#efe6d2')} stroke={mono ? '#0005' : '#8a7d62'} strokeWidth={0.6}>
          <path d={`M${x - 12 * s},${y + 14 * s} V${y - 2 * s} L${x},${y - 14 * s} L${x + 12 * s},${y - 2 * s} V${y + 14 * s} Z`} />
          {(towers === 'twin' || towers === 'spire') && [-1, 1].map((d) => (
            <path key={d} d={`M${x + d * 16 * s - 4 * s},${y + 14 * s} V${y - 10 * s} L${x + d * 16 * s},${y - 22 * s} L${x + d * 16 * s + 4 * s},${y - 10 * s} V${y + 14 * s} Z`} />
          ))}
          {towers === 'dome' && <path d={`M${x - 9 * s},${y - 8 * s} A${9 * s},${9 * s} 0 0 1 ${x + 9 * s},${y - 8 * s} Z`} />}
          <path d={`M${x - 3 * s},${y + 14 * s} V${y + 5 * s} A${3 * s},${3 * s} 0 0 1 ${x + 3 * s},${y + 5 * s} V${y + 14 * s} Z`} fill={c('#5a3a1f')} />
          <circle cx={x} cy={y - 2 * s} r={3 * s} fill={c('#2c5a9a')} />
        </g>
      );
    }
    case 'rose':
      // Struck in metal, the rose is an outline in relief
      if (mono) {
        return (
          <g fill="none" stroke={mono} strokeWidth={0.9}>
            <circle cx={x} cy={y} r={14 * s} strokeWidth={1.4} />
            {Array.from({ length: 12 }, (_, i) => {
              const a = (i * Math.PI) / 6;
              return <circle key={i} cx={x + Math.cos(a) * 9 * s} cy={y + Math.sin(a) * 9 * s} r={3 * s} />;
            })}
            <circle cx={x} cy={y} r={4 * s} />
          </g>
        );
      }
      return (
        <g>
          <circle cx={x} cy={y} r={14 * s} fill={c('#1d3f8f')} stroke={c('#8a7d62')} strokeWidth={1.2 * s} />
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i * Math.PI) / 6;
            return <circle key={i} cx={x + Math.cos(a) * 9 * s} cy={y + Math.sin(a) * 9 * s} r={3 * s} fill={c(['#a3171b', '#d9a520', '#2f6b2f'][i % 3])} />;
          })}
          <circle cx={x} cy={y} r={4 * s} fill={c('#a3171b')} />
        </g>
      );
    case 'title':
    case 'miraculous':
      return ctx.marian || kind === 'miraculous' ? (
        <g>
          <path d={`M${x - 6 * s},${y + 14 * s} L${x - 4 * s},${y - 6 * s} Q${x},${y - 9 * s} ${x + 4 * s},${y - 6 * s} L${x + 6 * s},${y + 14 * s} Z`} fill={c('#f3eee4')} stroke="#0003" strokeWidth={0.4} />
          <path d={`M${x - 5 * s},${y - 7 * s} Q${x - 8 * s},${y + 4 * s} ${x - 6 * s},${y + 14 * s} L${x - 2 * s},${y + 14 * s} Q${x - 2 * s},${y} ${x + 4 * s},${y - 7 * s} Z`} fill={c('#2c5a9a')} />
          <circle cx={x} cy={y - 10 * s} r={3 * s} fill={c('#e9c9a8')} />
          {[-1, 1].map((d) => <path key={d} d={`M${x + d * 4 * s},${y - 2 * s} l${d * 5 * s},${3 * s}`} stroke={c(GOLD)} strokeWidth={0.8} />)}
          {Array.from({ length: 9 }, (_, i) => <circle key={i} cx={x - 8 * s + i * 2 * s} cy={y - 14 * s - Math.sin((i / 8) * Math.PI) * 2 * s} r={0.6 * s} fill={c(GOLD)} />)}
        </g>
      ) : (
        <g>
          <path d={`M${x - 1.5 * s},${y - 14 * s} h${3 * s} v${28 * s} h${-3 * s} Z M${x - 9 * s},${y - 7 * s} h${18 * s} v${3 * s} h${-18 * s} Z`} fill={c(GOLD)} stroke={c(GOLD_DARK)} strokeWidth={0.4} />
          <circle cx={x} cy={y - 5.5 * s} r={6 * s} fill="none" stroke={c(GOLD)} strokeWidth={0.8} />
        </g>
      );
    case 'clare': {
      // The see's patron: Saint Clare in the brown habit and black veil of the Poor Clares, holding the monstrance with
      // which she turned back the soldiers; or another patron in his habit or vestment, with what he is shown holding.
      const p = ctx.patron;
      const robe = p?.robe ?? '#7a5634';
      const holds = p?.holds ?? 'monstrance';
      return (
        <g>
          <path d={`M${x - 7 * s},${y + 14 * s} L${x - 5 * s},${y - 6 * s} Q${x},${y - 9 * s} ${x + 5 * s},${y - 6 * s} L${x + 7 * s},${y + 14 * s} Z`} fill={c(robe)} />
          {p?.female !== false && holds === 'monstrance' ? (
            <path d={`M${x - 4 * s},${y - 7 * s} Q${x},${y - 15 * s} ${x + 4 * s},${y - 7 * s} L${x + 5 * s},${y - 2 * s} H${x - 5 * s} Z`} fill={c('#2b2b2b')} />
          ) : (
            <circle cx={x} cy={y - 9 * s} r={4.2 * s} fill="none" stroke={c(GOLD)} strokeWidth={0.6 * s} />
          )}
          <circle cx={x} cy={y - 9 * s} r={2.6 * s} fill={c('#e9c9a8')} />
          {holds === 'monstrance' && (
            <g>
              <circle cx={x + 3 * s} cy={y - 1 * s} r={3.2 * s} fill="none" stroke={c(GOLD)} strokeWidth={1 * s} />
              <path d={`M${x + 3 * s},${y + 2 * s} v${5 * s}`} stroke={c(GOLD)} strokeWidth={1 * s} />
            </g>
          )}
          {holds === 'crozier' && <path d={`M${x + 5 * s},${y + 13 * s} V${y - 10 * s} q${0},${-3 * s} ${-2.5 * s},${-3 * s} q${-2 * s},${0} ${-2 * s},${2 * s}`} stroke={c(GOLD)} strokeWidth={0.9 * s} fill="none" />}
          {holds === 'lily' && (
            <g>
              <path d={`M${x + 3 * s},${y + 6 * s} V${y - 8 * s}`} stroke={c('#3f7a3f')} strokeWidth={0.7 * s} />
              {[-8, -5].map((dy) => <circle key={dy} cx={x + 3 * s} cy={y + dy * s} r={1.4 * s} fill={c('#f6f3ea')} />)}
            </g>
          )}
          {holds === 'book' && <rect x={x - 1 * s} y={y - 3 * s} width={6 * s} height={4.5 * s} fill={c('#f3ead6')} stroke={c(GOLD_DARK)} strokeWidth={0.4 * s} />}
          {holds === 'cross' && <path d={`M${x + 3 * s},${y + 5 * s} V${y - 7 * s} M${x + 0.5 * s},${y - 4 * s} H${x + 5.5 * s}`} stroke={c('#5a3a22')} strokeWidth={1 * s} />}
        </g>
      );
    }
    case 'arms':
      return (
        <g transform={`translate(${x - 12 * s},${y - 14 * s}) scale(${(24 * s) / 100})`}>
          <Shield arms={ctx.arms} w={100} h={120} />
        </g>
      );
    case 'bell':
      return <path d={`M${x - 3 * s},${y - 10 * s} Q${x - 4 * s},${y + 2 * s} ${x - 10 * s},${y + 10 * s} H${x + 10 * s} Q${x + 4 * s},${y + 2 * s} ${x + 3 * s},${y - 10 * s} Q${x},${y - 12 * s} ${x - 3 * s},${y - 10 * s} Z`} fill={c('#8a6a3a')} />;
    case 'inscription':
      return (
        <g fill={c('#5b4a33')} fontFamily="Georgia, serif" textAnchor="middle">
          <text x={x} y={y - 3 * s} fontSize={3.6 * s}>{ctx.name.toUpperCase().slice(0, 22)}</text>
          <text x={x} y={y + 4 * s} fontSize={3.2 * s}>PORT SAINT CLARE</text>
        </g>
      );
    default:
      return null;
  }
}

const BEAD: Record<string, Record<string, string>> = {
  glass: { blue: '#3f6fd0', red: '#b22a3a', clear: '#dfe9ef', black: '#2b2b33', white: '#f6f3ea' },
  crystal: { blue: '#8fb8f0', red: '#e07a8a', clear: '#f4f8fb', black: '#555a66', white: '#ffffff' },
};

function Rosary({ d, ctx }: { d: Record<string, string>; ctx: Ctx }) {
  const bead = d.beads === 'wood' ? '#8a5a32' : d.beads === 'lapis' ? '#1f3f8f' : d.beads === 'silver' ? SILVER : (BEAD[d.beads]?.[d.color] ?? '#3f6fd0');
  const shine = d.beads === 'crystal' || d.beads === 'glass' || d.beads === 'silver';
  const metal = d.crucifix === 'silver' || d.beads === 'silver' ? SILVER : GOLD;
  const metalDark = metal === SILVER ? SILVER_DARK : GOLD_DARK;
  const link = d.linking === 'cord' ? '#5a3a1f' : metal;
  // The loop: five decades of ten, an Our Father bead between each
  const cx = 100;
  const cy = 70;
  const beads: { x: number; y: number; big: boolean }[] = [];
  const n = 54;
  for (let i = 0; i < n; i++) {
    const a = Math.PI / 2 + 0.25 + (i / (n - 1)) * (Math.PI * 2 - 0.5);
    beads.push({ x: cx + Math.cos(a) * 64, y: cy + Math.sin(a) * 52, big: i % 11 === 10 });
  }
  const centerY = cy + 58;
  return (
    <g>
      <path d={`M${beads[0].x},${beads[0].y} ${beads.map((b) => `L${b.x},${b.y}`).join(' ')} L${cx},${centerY} Z`} fill="none" stroke={link} strokeWidth={d.linking === 'cord' ? 1.6 : 0.7} strokeDasharray={d.linking === 'chain' ? '1.2 0.8' : undefined} />
      <line x1={cx} y1={centerY} x2={cx} y2={centerY + 50} stroke={link} strokeWidth={d.linking === 'cord' ? 1.6 : 0.7} strokeDasharray={d.linking === 'chain' ? '1.2 0.8' : undefined} />
      {beads.map((b, i) => (
        <g key={i}>
          <circle cx={b.x} cy={b.y} r={b.big ? 4 : 2.8} fill={bead} stroke="#0004" strokeWidth="0.4" />
          {shine && <circle cx={b.x - 0.9} cy={b.y - 0.9} r={b.big ? 1.2 : 0.8} fill="#fff" opacity="0.7" />}
        </g>
      ))}
      {[centerY + 12, centerY + 18, centerY + 24, centerY + 30].map((y, i) => (
        <circle key={y} cx={cx} cy={y} r={i === 0 ? 4 : 2.8} fill={bead} stroke="#0004" strokeWidth="0.4" />
      ))}
      <circle cx={cx} cy={centerY + 37} r="4" fill={bead} stroke="#0004" strokeWidth="0.4" />
      {/* The centerpiece */}
      <ellipse cx={cx} cy={centerY} rx="8" ry="10" fill={metal} stroke={metalDark} strokeWidth="0.6" />
      <Motif kind={d.center === 'cathedral' ? 'facade' : d.center} x={cx} y={centerY} s={0.42} ctx={ctx} mono={metalDark} />
      {/* The crucifix */}
      <g>
        <path d={`M${cx - 2},${centerY + 43} h4 v24 h-4 Z M${cx - 9},${centerY + 49} h18 v4 h-18 Z`} fill={metal} stroke={metalDark} strokeWidth="0.5" />
        {d.crucifix !== 'cross' && (
          <g stroke="#e9c9a8" strokeWidth="1.2" fill="none" strokeLinecap="round">
            <path d={`M${cx - 7},${centerY + 50.5} Q${cx},${centerY + 52} ${cx + 7},${centerY + 50.5}`} />
            <path d={`M${cx},${centerY + 51} V${centerY + 63}`} />
          </g>
        )}
        {d.crucifix === 'benedict' && <circle cx={cx} cy={centerY + 51} r="3" fill={metal} stroke={metalDark} strokeWidth="0.5" />}
      </g>
    </g>
  );
}

function HolyCard({ d, ctx }: { d: Record<string, string>; ctx: Ctx }) {
  const x = 45;
  const y = 12;
  const w = 110;
  const h = 170;
  const prayer: Record<string, string> = { title: `A prayer to ${ctx.marian ? 'Our Lady' : 'the title'}`, vocations: 'A prayer for vocations', anima: 'Anima Christi', history: 'The history of the cathedral' };
  return (
    <g>
      {/* The back, peeking out behind */}
      <rect x={x + 10} y={y + 8} width={w} height={h} fill="#f6f1e4" stroke="#c9bea0" />
      <text x={100} y={196} textAnchor="middle" fontSize="6" fill="#7a6a50" fontStyle="italic" fontFamily="Georgia, serif">On the back: {prayer[d.prayer]}</text>
      {/* The front */}
      {d.border === 'lace' ? (
        <g>
          <rect x={x} y={y} width={w} height={h} fill="#fbf8f0" stroke="#d8ccb0" />
          {Array.from({ length: 14 }, (_, i) => Array.from({ length: 22 }, (_, j) => {
            const edge = i < 2 || i > 11 || j < 2 || j > 19;
            return edge ? <circle key={`${i}-${j}`} cx={x + 4 + i * 7.7} cy={y + 4 + j * 7.6} r="1.8" fill="#e8dfcc" stroke="#cfc3a8" strokeWidth="0.3" /> : null;
          }))}
        </g>
      ) : (
        <rect x={x} y={y} width={w} height={h} fill="#fbf8f0" stroke={d.border === 'gilt' ? GOLD : '#d8ccb0'} strokeWidth={d.border === 'gilt' ? 3 : 1} />
      )}
      <rect x={x + 16} y={y + 18} width={w - 32} height={h - 66} fill={d.image === 'rose' ? '#11224a' : '#dfe8f0'} stroke={d.border === 'gilt' ? GOLD_DARK : '#c9bea0'} />
      <Motif kind={d.image} x={x + w / 2} y={y + 18 + (h - 66) / 2} s={1.6} ctx={ctx} />
      <text x={x + w / 2} y={y + h - 34} textAnchor="middle" fontSize="6.5" fill="#5b4a33" fontFamily="Georgia, serif" fontWeight="bold">
        {d.image === 'clare' ? ctx.patron?.saint ?? 'Saint Clare' : d.image === 'arms' ? 'Arms of the Archbishop' : d.image === 'rose' ? 'The Rose Window' : d.image === 'title' ? ctx.name.replace(/^.*? of /, '') : ctx.name}
      </text>
      <text x={x + w / 2} y={y + h - 24} textAnchor="middle" fontSize="5" fill="#7a6a50" fontFamily="Georgia, serif" fontStyle="italic">pray for us</text>
    </g>
  );
}

function Medal({ d, ctx }: { d: Record<string, string>; ctx: Ctx }) {
  const metal = { aluminum: '#d9dde2', bronze: '#b0783a', silver: SILVER, gilt: GOLD }[d.metal] ?? SILVER;
  const dark = { aluminum: '#9aa2ab', bronze: '#6b4523', silver: SILVER_DARK, gilt: GOLD_DARK }[d.metal] ?? SILVER_DARK;
  const shape = (x: number, y: number, r: number) =>
    d.shape === 'round'
      ? <circle cx={x} cy={y} r={r} fill={metal} stroke={dark} strokeWidth="1.2" />
      : d.shape === 'shield'
        ? <path d={`M${x - r},${y - r} H${x + r} V${y} Q${x + r},${y + r * 0.9} ${x},${y + r * 1.2} Q${x - r},${y + r * 0.9} ${x - r},${y} Z`} fill={metal} stroke={dark} strokeWidth="1.2" />
        : <ellipse cx={x} cy={y} rx={r * 0.8} ry={r} fill={metal} stroke={dark} strokeWidth="1.2" />;
  return (
    <g>
      {[{ x: 68, side: d.front, label: 'Front' }, { x: 145, side: d.back, label: 'Back' }].map(({ x, side, label }) => (
        <g key={label}>
          <circle cx={x} cy={52} r="4" fill="none" stroke={dark} strokeWidth="1.4" />
          {shape(x, 100, 42)}
          <Motif kind={side} x={x} y={100} s={1.5} ctx={ctx} mono={side === 'arms' ? undefined : dark} />
          <text x={x} y={170} textAnchor="middle" fontSize="7" fill="#7a6a50" fontFamily="Georgia, serif">{label}</text>
        </g>
      ))}
    </g>
  );
}

function Guidebook({ d, ctx }: { d: Record<string, string>; ctx: Ctx }) {
  const x = 50;
  const y = 14;
  const w = 104;
  const h = 150;
  const cover = d.binding === 'leather' ? '#6b2222' : d.binding === 'hard' ? '#2f4a3a' : '#f3eee2';
  const text = d.binding === 'paper' ? '#3b2f1e' : GOLD;
  return (
    <g>
      {/* Pages and spine */}
      <rect x={x + 4} y={y + 4} width={w} height={h} fill="#efe8da" stroke="#c9bea0" />
      <rect x={x} y={y} width={w} height={h} rx={d.binding === 'paper' ? 0 : 2} fill={cover} stroke="#0005" strokeWidth={d.binding === 'paper' ? 0.6 : 1.4} />
      <rect x={x} y={y} width="8" height={h} fill="#0002" />
      {d.binding === 'leather' && <rect x={x + 12} y={y + 6} width={w - 18} height={h - 12} fill="none" stroke={GOLD} strokeWidth="0.8" />}
      {/* The artwork */}
      <rect x={x + 18} y={y + 34} width={w - 30} height={74} fill={d.art === 'engraving' ? '#f4efe2' : d.art === 'watercolor' ? '#dbe7ef' : '#9fbcd8'} stroke="#0003" />
      {d.art === 'photo' && <rect x={x + 18} y={y + 92} width={w - 30} height={16} fill="#8a8172" />}
      {d.art === 'watercolor' && (
        <g opacity="0.55">
          <circle cx={x + 40} cy={y + 52} r="14" fill="#f2c9a0" />
          <circle cx={x + 78} cy={y + 60} r="18" fill="#c9dcb0" />
        </g>
      )}
      {d.art === 'engraving' && Array.from({ length: 12 }, (_, i) => <line key={i} x1={x + 18} x2={x + w - 12} y1={y + 38 + i * 6} y2={y + 38 + i * 6} stroke="#0002" strokeWidth="0.5" />)}
      <Motif kind="facade" x={x + 3 + w / 2} y={y + 76} s={1.6} ctx={ctx} mono={d.art === 'engraving' ? '#3b2f1e' : undefined} />
      {(() => {
        // The name on two lines: "Cathedral" above, "of the Immaculate Conception" below
        const m = ctx.name.match(/^(.*?) (of .*)$/);
        const [a, b] = m ? [m[1], m[2]] : [ctx.name, ''];
        return (
          <g fill={text} fontFamily="Georgia, serif" fontWeight="bold" textAnchor="middle">
            <text x={x + 4 + w / 2} y={y + 15} fontSize="7">{a}</text>
            <text x={x + 4 + w / 2} y={y + 25} fontSize={Math.min(6.5, 150 / Math.max(1, b.length))}>{b}</text>
          </g>
        );
      })()}
      <text x={x + 4 + w / 2} y={y + 126} textAnchor="middle" fontSize="6" fill={text} fontFamily="Georgia, serif" fontStyle="italic">A Guide for Visitors</text>
      <text x={x + 4 + w / 2} y={y + 138} textAnchor="middle" fontSize="5" fill={text} fontFamily="Georgia, serif">and Pilgrims</text>
    </g>
  );
}

export default function ShopItemFigure({ item, design, ctx }: { item: DesignItem; design: Record<string, string>; ctx: Ctx }) {
  return (
    <svg viewBox="0 0 200 200" className="shop-item-figure" role="img" aria-label={`Preview of the ${item}`}>
      <rect width="200" height="200" rx="8" fill="#f6f1e4" />
      {item === 'rosaries' && <Rosary d={design} ctx={ctx} />}
      {item === 'cards' && <HolyCard d={design} ctx={ctx} />}
      {item === 'medals' && <Medal d={design} ctx={ctx} />}
      {item === 'guide' && <Guidebook d={design} ctx={ctx} />}
    </svg>
  );
}
