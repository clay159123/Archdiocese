import { useId } from 'react';
import type { CathedralDesign } from '../../data/cathedral/options';
import { WINDOWS_SLOTS } from '../../data/cathedral/windows';

// The windows and chapels: one window of each set (aisle, clerestory, over the sanctuary, and the rose), and
// below them the Marian shrine, a Station, the font, the ambry, and a confessional. viewBox 0 0 400 340.

const GOLD = '#d4af37';
const LEAD = '#2b2622';
const STONE = '#cfc6b0';
const STONE_DARK = '#9d9378';
const INK = '#5b4a33';

type Palette = { blue: string; red: string; gold: string; green: string; purple: string; white: string; ground: string[] };
const PALETTES: Record<string, Palette> = {
  tinted: { blue: '#8fb4d6', red: '#d99a8c', gold: '#e8d48e', green: '#a9c79a', purple: '#b6a2cc', white: '#f1ede0', ground: ['#c9dbe8', '#e8e0c0', '#d8e6cf', '#e9d2cb'] },
  painted: { blue: '#3f6fb5', red: '#b8433a', gold: '#d9b04a', green: '#4f8a4a', purple: '#7d5aa6', white: '#efe9d8', ground: ['#4f7fc0', '#6f97cf', '#c45c4f', '#5d9a58'] },
  dalle: { blue: '#2c63c9', red: '#d0352a', gold: '#f0b21f', green: '#2f9a55', purple: '#7b3fb0', white: '#f6f0dc', ground: ['#2c63c9', '#f0b21f', '#d0352a', '#3a7be0'] },
  antique: { blue: '#1d3f8f', red: '#a3171b', gold: '#d9a520', green: '#2f6b2f', purple: '#5b2a7a', white: '#efe6cc', ground: ['#1d3f8f', '#24489c', '#a3171b', '#1a3780'] },
  master: { blue: '#17358a', red: '#9c1218', gold: '#e2b42a', green: '#2a6a35', purple: '#552073', white: '#f3eacd', ground: ['#17358a', '#1f42a0', '#9c1218', '#14307c'] },
};

const label = (key: keyof typeof WINDOWS_SLOTS, id: string) => WINDOWS_SLOTS[key].options.find((x) => x.id === id)?.label ?? '';

function Caption({ x, y, title, sub }: { x: number; y: number; title: string; sub: string }) {
  return (
    <g fontFamily="Georgia, serif" textAnchor="middle">
      <text x={x} y={y} fontSize="7" fill={INK} fontWeight="bold">{title}</text>
      <text x={x} y={y + 8} fontSize="6" fill="#7a6a50" fontStyle="italic">{sub}</text>
    </g>
  );
}

/** The outline of a window in the style: pointed, round-arched, or square-headed. */
function windowPath(style: string, x: number, y: number, w: number, h: number) {
  if (style === 'modern') return `M${x},${y} h${w} v${h} h${-w} Z`;
  if (style === 'gothic') return `M${x},${y + h} V${y + w * 0.75} Q${x},${y} ${x + w / 2},${y} Q${x + w},${y} ${x + w},${y + w * 0.75} V${y + h} Z`;
  return `M${x},${y + h} V${y + w / 2} A${w / 2},${w / 2} 0 0 1 ${x + w},${y + w / 2} V${y + h} Z`;
}

/** A standing saint: robe, mantle, halo. */
function Saint({ x, y, s, p, robe, mantle, wings, veil }: { x: number; y: number; s: number; p: Palette; robe: string; mantle: string; wings?: boolean; veil?: boolean }) {
  return (
    <g stroke={LEAD} strokeWidth={0.5}>
      {wings && <path d={`M${x},${y - 14 * s} q${-9 * s},${-2 * s} ${-8 * s},${10 * s} q${4 * s},${-3 * s} ${8 * s},${-4 * s} Z M${x},${y - 14 * s} q${9 * s},${-2 * s} ${8 * s},${10 * s} q${-4 * s},${-3 * s} ${-8 * s},${-4 * s} Z`} fill={p.gold} />}
      <circle cx={x} cy={y - 17 * s} r={3.6 * s} fill={p.gold} />
      <path d={`M${x - 4 * s},${y} L${x - 3 * s},${y - 13 * s} Q${x},${y - 15 * s} ${x + 3 * s},${y - 13 * s} L${x + 4 * s},${y} Z`} fill={robe} />
      <path d={`M${x - 3.2 * s},${y - 12 * s} Q${x - 5 * s},${y - 5 * s} ${x - 4 * s},${y} L${x - 1 * s},${y} Q${x - 2 * s},${y - 7 * s} ${x + 2 * s},${y - 12 * s} Z`} fill={mantle} />
      <circle cx={x} cy={y - 16.5 * s} r={2 * s} fill={veil ? p.white : '#e9c9a8'} />
      {veil && <circle cx={x} cy={y - 16.2 * s} r={1.2 * s} fill="#e9c9a8" stroke="none" />}
    </g>
  );
}

function Medallion({ x, y, r, p, fill }: { x: number; y: number; r: number; p: Palette; fill: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={fill} stroke={LEAD} strokeWidth="1.2" />
      <circle cx={x - r * 0.3} cy={y + r * 0.1} r={r * 0.22} fill={p.gold} stroke={LEAD} strokeWidth="0.4" />
      <path d={`M${x + r * 0.05},${y + r * 0.7} L${x + r * 0.15},${y - r * 0.2} L${x + r * 0.55},${y - r * 0.2} L${x + r * 0.6},${y + r * 0.7} Z`} fill={p.red} stroke={LEAD} strokeWidth="0.4" />
    </g>
  );
}

/** The leaded background: small panes in the ground colors, finer for the better studios. */
function Ground({ x, y, w, h, glass, p, grisaille }: { x: number; y: number; w: number; h: number; glass: string; p: Palette; grisaille?: boolean }) {
  const cell = glass === 'dalle' ? 9 : glass === 'master' ? 4.5 : glass === 'antique' ? 5 : 7;
  const cells: JSX.Element[] = [];
  for (let i = 0; i * cell < w; i++) {
    for (let j = 0; j * cell < h; j++) {
      const k = (i * 7 + j * 13 + ((i * j) % 5)) % p.ground.length;
      const fill = grisaille ? ((i + j) % 2 ? '#e7e4da' : '#d9d6cb') : p.ground[k];
      if (glass === 'dalle') {
        const jx = ((i * 5 + j * 3) % 4) - 2;
        cells.push(<path key={`${i}-${j}`} d={`M${x + i * cell + jx},${y + j * cell} l${cell - 2},${1} l${-1},${cell - 1} l${-cell + 3},${-1} Z`} fill={fill} />);
      } else {
        cells.push(<rect key={`${i}-${j}`} x={x + i * cell} y={y + j * cell} width={cell} height={cell} fill={fill} />);
      }
    }
  }
  return (
    <g>
      {glass === 'dalle' && <rect x={x} y={y} width={w} height={h} fill="#6f6c66" />}
      {cells}
      {glass !== 'dalle' && (
        <g stroke={LEAD} strokeWidth={glass === 'tinted' ? 0.9 : 0.5} opacity="0.75">
          {Array.from({ length: Math.ceil(w / cell) }, (_, i) => <line key={`v${i}`} x1={x + i * cell} x2={x + i * cell} y1={y} y2={y + h} />)}
          {Array.from({ length: Math.ceil(h / cell) }, (_, j) => <line key={`h${j}`} x1={x} x2={x + w} y1={y + j * cell} y2={y + j * cell} />)}
        </g>
      )}
      {grisaille && <rect x={x + 1.5} y={y} width={w - 3} height={h} fill="none" stroke={p.red} strokeWidth="2.5" />}
      {glass === 'master' && <rect x={x + 1} y={y} width={w - 2} height={h} fill="none" stroke={GOLD} strokeWidth="1.6" />}
    </g>
  );
}

/** What a window shows, drawn inside its outline. */
function Subject({ subject, x, y, w, h, p, d }: { subject: string; x: number; y: number; w: number; h: number; p: Palette; d: CathedralDesign }) {
  const cx = x + w / 2;
  const s = Math.min(w / 16, h / 40);
  // Under colored glass without painting, the subjects are symbols, not figures.
  const symbolic = d.glass === 'tinted' || d.glass === 'dalle';
  switch (subject) {
    case 'saints':
    case 'apostles':
    case 'doctors':
    case 'titular':
      if (symbolic) return <path d={`M${cx - 1.2 * s},${y + h * 0.3} h${2.4 * s} v${h * 0.4} h${-2.4 * s} Z M${cx - 5 * s},${y + h * 0.4} h${10 * s} v${2.4 * s} h${-10 * s} Z`} fill={p.gold} stroke={LEAD} strokeWidth="0.6" />;
      if (subject === 'titular' && d.title && /immaculate|assumption|mother|guadalupe|queen|star/.test(d.title)) {
        return <Saint x={cx} y={y + h * 0.85} s={s * 1.8} p={p} robe={p.white} mantle={p.blue} veil />;
      }
      return (
        <g>
          <Saint x={cx} y={y + h * 0.46} s={s * (subject === 'saints' ? 1.1 : 1.4)} p={p} robe={subject === 'doctors' ? p.red : p.white} mantle={subject === 'doctors' ? p.white : p.red} />
          {h > 70 && <Saint x={cx} y={y + h * 0.92} s={s * 1.1} p={p} robe={p.green} mantle={p.purple} veil={subject === 'saints'} />}
        </g>
      );
    case 'angels':
      return symbolic ? (
        <path d={`M${cx},${y + h * 0.45} q${-8 * s},${-6 * s} ${-6 * s},${6 * s} M${cx},${y + h * 0.45} q${8 * s},${-6 * s} ${6 * s},${6 * s}`} stroke={p.gold} strokeWidth={2 * s} fill="none" />
      ) : (
        <Saint x={cx} y={y + h * 0.7} s={s * 1.4} p={p} robe={p.white} mantle={p.gold} wings />
      );
    case 'rosary':
      return <g>{[0.15, 0.32, 0.49, 0.66, 0.83].map((f, i) => <Medallion key={f} x={cx} y={y + h * f} r={Math.min(w * 0.3, h * 0.07)} p={p} fill={[p.blue, p.white, p.red, p.gold, p.blue][i]} />)}</g>;
    case 'life':
      return <g>{[0.2, 0.47, 0.74].map((f, i) => <Medallion key={f} x={cx} y={y + h * f} r={Math.min(w * 0.38, h * 0.11)} p={p} fill={[p.red, p.blue, p.green][i]} />)}</g>;
    case 'typology':
      return (
        <g>
          {[0.2, 0.47, 0.74].flatMap((f, i) => [
            <Medallion key={`l${f}`} x={x + w * 0.28} y={y + h * f} r={Math.min(w * 0.2, h * 0.09)} p={p} fill={[p.green, p.purple, p.green][i]} />,
            <Medallion key={`r${f}`} x={x + w * 0.72} y={y + h * f} r={Math.min(w * 0.2, h * 0.09)} p={p} fill={[p.red, p.blue, p.red][i]} />,
          ])}
        </g>
      );
    case 'crucifixion':
      return (
        <g>
          <path d={`M${cx - 1.5 * s},${y + h * 0.18} h${3 * s} v${h * 0.6} h${-3 * s} Z M${cx - 9 * s},${y + h * 0.3} h${18 * s} v${3 * s} h${-18 * s} Z`} fill={symbolic ? p.gold : '#6b3f1f'} stroke={LEAD} strokeWidth="0.6" />
          {!symbolic && <path d={`M${cx},${y + h * 0.31} q-1.5,${h * 0.12} 0,${h * 0.2} q1.5,${-h * 0.08} 0,${-h * 0.2} M${cx - 8 * s},${y + h * 0.31} Q${cx},${y + h * 0.33} ${cx + 8 * s},${y + h * 0.31}`} stroke="#e9c9a8" strokeWidth={1.6 * s} fill="none" />}
          {!symbolic && <Saint x={cx - 9 * s} y={y + h * 0.9} s={s * 1.2} p={p} robe={p.white} mantle={p.blue} veil />}
          {!symbolic && <Saint x={cx + 9 * s} y={y + h * 0.9} s={s * 1.2} p={p} robe={p.green} mantle={p.red} />}
        </g>
      );
    case 'pentecost':
      return (
        <g>
          <path d={`M${cx},${y + h * 0.14} l${-7 * s},${-3 * s} l${7 * s},${7 * s} l${7 * s},${-7 * s} Z`} fill={p.white} stroke={LEAD} strokeWidth="0.6" />
          {Array.from({ length: 9 }, (_, i) => {
            const a = Math.PI * (0.2 + (0.6 * i) / 8);
            return <line key={i} x1={cx} y1={y + h * 0.16} x2={cx + Math.cos(a) * w * 0.45} y2={y + h * 0.16 + Math.sin(a) * h * 0.5} stroke={p.gold} strokeWidth="1.2" />;
          })}
          {[-0.3, -0.1, 0.1, 0.3].map((f) => <path key={f} d={`M${cx + w * f},${y + h * 0.62} q2,3 0,6 q-2,-3 0,-6`} fill="#f0752a" />)}
          {!symbolic && [-0.3, 0, 0.3].map((f, i) => <Saint key={f} x={cx + w * f} y={y + h * 0.92} s={s * 0.9} p={p} robe={[p.red, p.white, p.green][i]} mantle={[p.green, p.blue, p.red][i]} veil={i === 1} />)}
        </g>
      );
    case 'majesty':
      return (
        <g>
          <ellipse cx={cx} cy={y + h * 0.5} rx={w * 0.34} ry={h * 0.3} fill={p.gold} stroke={LEAD} strokeWidth="0.8" />
          {!symbolic && <Saint x={cx} y={y + h * 0.7} s={s * 1.4} p={p} robe={p.white} mantle={p.red} />}
          {[[0.16, 0.14], [0.84, 0.14], [0.16, 0.86], [0.84, 0.86]].map(([fx, fy]) => <circle key={`${fx}${fy}`} cx={x + w * fx} cy={y + h * fy} r={w * 0.09} fill={p.white} stroke={LEAD} strokeWidth="0.5" />)}
        </g>
      );
    case 'light':
      return <rect x={x} y={y + h * 0.15} width={w} height={h * 0.85} fill={`url(#lightfade)`} opacity="0.8" />;
    default:
      return null;
  }
}

function Window({ x, y, w, h, subject, d, uid, grisaille }: { x: number; y: number; w: number; h: number; subject: string; d: CathedralDesign; uid: string; grisaille?: boolean }) {
  const p = PALETTES[d.glass] ?? PALETTES.painted;
  const path = windowPath(d.style, x, y, w, h);
  const id = `${uid}-w${x}`;
  return (
    <g>
      <defs>
        <clipPath id={id}><path d={path} /></clipPath>
      </defs>
      <path d={path} fill="none" stroke={STONE} strokeWidth="7" />
      <g clipPath={`url(#${id})`}>
        <Ground x={x} y={y} w={w} h={h} glass={d.glass} p={p} grisaille={grisaille} />
        <Subject subject={subject} x={x} y={y} w={w} h={h} p={p} d={d} />
        {d.style === 'gothic' && w > 40 && <path d={`M${x + w / 2},${y + w * 0.4} V${y + h}`} stroke={STONE} strokeWidth="3" />}
      </g>
      <path d={path} fill="none" stroke={STONE_DARK} strokeWidth="1" />
    </g>
  );
}

function Rose({ cx, cy, r, d, uid }: { cx: number; cy: number; r: number; d: CathedralDesign; uid: string }) {
  const p = PALETTES[d.glass] ?? PALETTES.painted;
  const symbolic = d.glass === 'tinted' || d.glass === 'dalle';
  const petals = 12;
  const center: Record<string, JSX.Element | null> = {
    geometric: <circle cx={cx} cy={cy} r={r * 0.28} fill={p.red} />,
    virgin: symbolic ? <path d={`M${cx - r * 0.12},${cy} a${r * 0.12},${r * 0.12} 0 1 1 ${r * 0.24},0 l${-r * 0.12},${r * 0.18} Z`} fill={p.blue} /> : <Saint x={cx} y={cy + r * 0.24} s={r / 36} p={p} robe={p.white} mantle={p.blue} veil />,
    creation: <g><circle cx={cx} cy={cy} r={r * 0.2} fill={p.gold} />{Array.from({ length: 12 }, (_, i) => <line key={i} x1={cx} y1={cy} x2={cx + Math.cos((i * Math.PI) / 6) * r * 0.28} y2={cy + Math.sin((i * Math.PI) / 6) * r * 0.28} stroke={p.gold} strokeWidth="1.5" />)}</g>,
    judgment: symbolic ? <path d={`M${cx - 1.5},${cy - r * 0.2} h3 v${r * 0.4} h-3 Z M${cx - r * 0.12},${cy - r * 0.06} h${r * 0.24} v3 h${-r * 0.24} Z`} fill={p.gold} /> : <Saint x={cx} y={cy + r * 0.24} s={r / 36} p={p} robe={p.red} mantle={p.white} />,
    majesty: <g><ellipse cx={cx} cy={cy} rx={r * 0.17} ry={r * 0.26} fill={p.gold} />{!symbolic && <Saint x={cx} y={cy + r * 0.2} s={r / 44} p={p} robe={p.white} mantle={p.red} />}</g>,
  };
  const id = `${uid}-rose`;
  return (
    <g>
      <defs>
        <clipPath id={id}><circle cx={cx} cy={cy} r={r} /></clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>
        <Ground x={cx - r} y={cy - r} w={r * 2} h={r * 2} glass={d.glass} p={p} />
        {Array.from({ length: petals }, (_, i) => {
          const a = (i * Math.PI * 2) / petals;
          const px = cx + Math.cos(a) * r * 0.62;
          const py = cy + Math.sin(a) * r * 0.62;
          return <circle key={i} cx={px} cy={py} r={r * 0.2} fill={[p.red, p.blue, p.gold][i % 3]} stroke={LEAD} strokeWidth="0.6" />;
        })}
        <circle cx={cx} cy={cy} r={r * 0.36} fill={p.blue} stroke={STONE} strokeWidth="2.5" />
        {center[d.roseSubject] ?? null}
      </g>
      {Array.from({ length: petals }, (_, i) => {
        const a = (i * Math.PI * 2) / petals + Math.PI / petals;
        return <line key={i} x1={cx + Math.cos(a) * r * 0.36} y1={cy + Math.sin(a) * r * 0.36} x2={cx + Math.cos(a) * r} y2={cy + Math.sin(a) * r} stroke={STONE} strokeWidth="2.2" />;
      })}
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={STONE} strokeWidth="6" />
      <circle cx={cx} cy={cy} r={r + 3} fill="none" stroke={STONE_DARK} strokeWidth="1" />
    </g>
  );
}

// ---- Statues, by material ----
function statueColors(material: string, robe: string, mantle: string) {
  switch (material) {
    case 'marble': return { robe: '#f4f1ea', mantle: '#ece7dc', skin: '#f4f1ea', trim: '#d8d2c4' };
    case 'bronze': return { robe: '#6b4e2e', mantle: '#5a4126', skin: '#6b4e2e', trim: GOLD };
    case 'wood': return { robe, mantle, skin: '#e2b98f', trim: GOLD };
    default: return { robe: '#f3ede4', mantle: mantle === '#1d3f8f' ? '#a9c3e3' : '#cfe0ef', skin: '#f2d6c0', trim: '#e8d9a8' };
  }
}

function MarianShrine({ x, y, d }: { x: number; y: number; d: CathedralDesign }) {
  const icon = d.statuary === 'icons' || d.marian === 'perpetual';
  const niche = `M${x - 26},${y} V${y - 58} A26,26 0 0 1 ${x + 26},${y - 58} V${y} Z`;
  if (icon) {
    return (
      <g>
        <path d={niche} fill="#efe4c8" stroke={STONE_DARK} />
        <rect x={x - 17} y={y - 72} width="34" height="46" fill={GOLD} stroke="#8a6d1a" strokeWidth="1.5" />
        <circle cx={x - 3} cy={y - 58} r="4" fill="#e1b98b" />
        <path d={`M${x - 13},${y - 28} Q${x - 14},${y - 58} ${x - 3},${y - 64} Q${x + 10},${y - 58} ${x + 9},${y - 28} Z`} fill={d.marian === 'perpetual' ? '#5b2a2a' : '#1d3f8f'} />
        <circle cx={x - 3} cy={y - 58} r="3.6" fill="#c9966b" />
        <circle cx={x + 5} cy={y - 47} r="2.6" fill="#c9966b" />
        <path d={`M${x + 2},${y - 44} q4,6 6,12 l-6,0 Z`} fill="#3f6a3a" />
        <rect x={x - 22} y={y - 14} width="44" height="12" fill="#d8ccb0" stroke={STONE_DARK} />
      </g>
    );
  }
  const blue = '#1d3f8f';
  let figure: JSX.Element;
  if (d.marian === 'sorrows') {
    const c = statueColors(d.statuary, '#5a2a5a', blue);
    figure = (
      <g>
        <path d={`M${x - 14},${y - 14} Q${x - 16},${y - 44} ${x - 2},${y - 48} Q${x + 12},${y - 44} ${x + 12},${y - 14} Z`} fill={c.mantle} stroke="#0003" />
        <circle cx={x - 2} cy={y - 50} r="5" fill={c.skin} />
        <path d={`M${x - 18},${y - 26} Q${x - 4},${y - 22} ${x + 16},${y - 30} l1,4 Q${x - 4},${y - 16} ${x - 18},${y - 22} Z`} fill={c.skin} stroke="#0003" />
        <circle cx={x - 19} cy={y - 26} r="3.5" fill={c.skin} />
      </g>
    );
  } else {
    const guad = d.marian === 'guadalupe';
    const c = statueColors(d.statuary, guad ? '#d9877f' : d.marian === 'rosary' ? '#f2ece0' : '#f2ece0', guad ? '#2e7f74' : blue);
    figure = (
      <g>
        {guad && Array.from({ length: 16 }, (_, i) => {
          const a = -Math.PI / 2 + ((i - 7.5) / 8) * Math.PI * 0.95;
          return <line key={i} x1={x} y1={y - 36} x2={x + Math.cos(a) * 30} y2={y - 36 + Math.sin(a) * 34} stroke={GOLD} strokeWidth="1.2" />;
        })}
        <path d={`M${x - 9},${y - 12} L${x - 6},${y - 52} Q${x},${y - 56} ${x + 6},${y - 52} L${x + 9},${y - 12} Z`} fill={c.robe} stroke="#0003" />
        <path d={`M${x - 7},${y - 54} Q${x - 13},${y - 30} ${x - 10},${y - 12} L${x - 4},${y - 12} Q${x - 4},${y - 34} ${x + 6},${y - 52} Z`} fill={c.mantle} stroke="#0003" />
        <circle cx={x} cy={y - 58} r="4.5" fill={c.skin} />
        <path d={`M${x - 5},${y - 58} Q${x},${y - 66} ${x + 5},${y - 58} L${x + 5},${y - 52} L${x - 5},${y - 52} Z`} fill={c.mantle} opacity="0.9" />
        {d.marian === 'immaculate' && <path d={`M${x - 11},${y - 11} Q${x},${y - 4} ${x + 11},${y - 11} Q${x},${y - 8} ${x - 11},${y - 11}`} fill={c.trim} stroke={c.trim} />}
        {d.marian === 'immaculate' && Array.from({ length: 7 }, (_, i) => <circle key={i} cx={x - 9 + i * 3} cy={y - 66 - Math.sin((i / 6) * Math.PI) * 3} r="0.9" fill={GOLD} />)}
        {d.marian === 'rosary' && <g><circle cx={x + 3} cy={y - 40} r="3" fill={c.skin} /><path d={`M${x - 3},${y - 30} q3,10 6,0`} fill="none" stroke="#6b4e2e" strokeWidth="0.8" strokeDasharray="0.8 0.8" /></g>}
      </g>
    );
  }
  return (
    <g>
      <path d={niche} fill={d.statuary === 'bronze' ? '#e8dfcc' : '#cdd9ea'} stroke={STONE_DARK} />
      {figure}
      <rect x={x - 22} y={y - 12} width="44" height="12" fill="#d8ccb0" stroke={STONE_DARK} />
      {[-17, -11, 11, 17].map((dx) => (
        <g key={dx}>
          <rect x={x + dx - 1} y={y - 20} width="2" height="8" fill="#fffdf2" stroke="#0002" strokeWidth="0.3" />
          <path d={`M${x + dx},${y - 24} q1.5,2 0,4 q-1.5,-2 0,-4`} fill="#f6b73c" />
        </g>
      ))}
    </g>
  );
}

function Station({ x, y, d }: { x: number; y: number; d: CathedralDesign }) {
  const plaque: Record<string, { fill: string; stroke: string } | null> = {
    crosses: null,
    plaster: { fill: '#efe8da', stroke: '#c9bea0' },
    paintings: { fill: '#7a4b2a', stroke: GOLD },
    wood: { fill: '#9a6a3c', stroke: '#6b4523' },
    bronze: { fill: '#6b4e2e', stroke: GOLD },
    mosaic: { fill: GOLD, stroke: '#8a6d1a' },
  };
  const pl = plaque[d.stations];
  return (
    <g>
      <path d={`M${x - 2},${y - 72} h4 v14 h-4 Z M${x - 7},${y - 68} h14 v3 h-14 Z`} fill="#6b4523" />
      {pl && (
        <g>
          <rect x={x - 18} y={y - 54} width="36" height="40" rx={d.stations === 'mosaic' ? 0 : 2} fill={pl.fill} stroke={pl.stroke} strokeWidth="2" />
          <path d={`M${x - 10},${y - 18} L${x + 8},${y - 44} l3,2 L${x - 7},${y - 16} Z`} fill={d.stations === 'bronze' ? '#a07a4a' : '#5a3a1f'} />
          <circle cx={x - 6} cy={y - 34} r="3" fill={d.stations === 'bronze' ? '#a07a4a' : d.stations === 'plaster' ? '#d9a88a' : '#e9c9a8'} />
          <path d={`M${x - 9},${y - 18} L${x - 8},${y - 30} L${x - 3},${y - 30} L${x - 2},${y - 18} Z`} fill={d.stations === 'bronze' ? '#8a6a3a' : '#a3171b'} />
          <circle cx={x + 8} cy={y - 26} r="2.4" fill={d.stations === 'bronze' ? '#a07a4a' : '#e9c9a8'} />
          <path d={`M${x + 5},${y - 16} l1.5,-8 h3 l1.5,8 Z`} fill={d.stations === 'bronze' ? '#8a6a3a' : '#1d3f8f'} />
        </g>
      )}
      <text x={x} y={pl ? y - 4 : y - 48} textAnchor="middle" fontSize="6" fill={INK} fontFamily="Georgia, serif">XII</text>
    </g>
  );
}

function Font({ x, y, d }: { x: number; y: number; d: CathedralDesign }) {
  const water = '#9cc3de';
  if (d.font === 'pedestal') {
    return (
      <g>
        <path d={`M${x - 16},${y - 40} Q${x},${y - 22} ${x + 16},${y - 40} Z`} fill="#e7ddc6" stroke={STONE_DARK} />
        <ellipse cx={x} cy={y - 40} rx="16" ry="3" fill={water} stroke={STONE_DARK} />
        <rect x={x - 3} y={y - 30} width="6" height="24" fill="#e7ddc6" stroke={STONE_DARK} />
        <rect x={x - 10} y={y - 6} width="20" height="6" fill="#e7ddc6" stroke={STONE_DARK} />
      </g>
    );
  }
  if (d.font === 'infant') {
    return (
      <g>
        <path d={`M${x - 14},${y - 44} h28 v14 h-28 Z`} fill="#ddd3bb" stroke={STONE_DARK} />
        <ellipse cx={x} cy={y - 44} rx="14" ry="3" fill={water} stroke={STONE_DARK} />
        <path d={`M${x + 14},${y - 38} q5,2 6,16`} stroke={water} strokeWidth="2" fill="none" />
        <path d={`M${x - 26},${y - 16} h52 v14 h-52 Z`} fill="#ddd3bb" stroke={STONE_DARK} />
        <ellipse cx={x} cy={y - 16} rx="26" ry="4" fill={water} stroke={STONE_DARK} />
        <rect x={x - 5} y={y - 30} width="10" height="14" fill="#ddd3bb" stroke={STONE_DARK} />
      </g>
    );
  }
  return (
    <g>
      <path d={`M${x - 8},${y - 52} h16 v8 h-16 Z`} fill="#ddd3bb" stroke={STONE_DARK} />
      <ellipse cx={x} cy={y - 52} rx="8" ry="2" fill={water} stroke={STONE_DARK} />
      <path d={`M${x},${y - 44} v18`} stroke={water} strokeWidth="2.5" />
      <path d={`M${x - 34},${y - 18} h68 l-8,12 h-52 Z`} fill="#cfc4aa" stroke={STONE_DARK} />
      <path d={`M${x - 30},${y - 17} h60 l-6,9 h-48 Z`} fill={water} />
      <path d={`M${x - 26},${y - 12} h10 M${x + 16},${y - 12} h10`} stroke={STONE_DARK} />
      <path d={`M${x - 3},${y - 18} v10 M${x + 3},${y - 18} v10 M${x - 8},${y - 15} h16`} stroke="#ffffffaa" strokeWidth="1.5" />
    </g>
  );
}

function Ambry({ x, y, d }: { x: number; y: number; d: CathedralDesign }) {
  const vessel = d.ambry === 'bronze' ? '#cfd3d6' : '#d8c27a';
  return (
    <g>
      {d.ambry === 'niche' && <path d={`M${x - 16},${y - 10} V${y - 40} A16,16 0 0 1 ${x + 16},${y - 40} V${y - 10} Z`} fill="#e3dccb" stroke={STONE_DARK} />}
      {d.ambry === 'cabinet' && <rect x={x - 18} y={y - 56} width="36" height="46" fill="#8a5a32" stroke="#5a3a1f" strokeWidth="1.5" />}
      {d.ambry === 'bronze' && (
        <g>
          <rect x={x - 22} y={y - 60} width="44" height="52" fill="#d8ccb0" stroke={STONE_DARK} />
          <path d={`M${x - 16},${y - 14} V${y - 42} A16,12 0 0 1 ${x + 16},${y - 42} V${y - 14} Z`} fill="#6b4e2e" stroke={GOLD} strokeWidth="1.5" />
        </g>
      )}
      {['OS', 'SC', 'OI'].map((t, i) => (
        <g key={t}>
          <path d={`M${x - 11 + i * 11 - 3.5},${y - 14} v-10 q3.5,-4 7,0 v10 Z`} fill={vessel} stroke="#0004" strokeWidth="0.5" />
          <text x={x - 11 + i * 11} y={y - 17} textAnchor="middle" fontSize="3.4" fill="#3b2f1e">{t}</text>
        </g>
      ))}
      {d.ambry === 'cabinet' && <path d={`M${x - 18},${y - 56} h18 v46 h-18 Z`} fill="#8a5a3266" stroke="#5a3a1f" />}
      {d.ambry === 'niche' && <path d={`M${x - 14},${y - 10} V${y - 40} A14,14 0 0 1 ${x + 14},${y - 40} V${y - 10} Z`} fill="#ffffff33" stroke="#9aa" />}
    </g>
  );
}

function Confessional({ x, y, d }: { x: number; y: number; d: CathedralDesign }) {
  if (d.confessionals === 'rooms' || d.confessionals === 'chapel') {
    const doors = d.confessionals === 'chapel' ? [-24, -8, 8, 24] : [-12, 12];
    return (
      <g>
        <rect x={x - 34} y={y - 52} width="68" height="52" fill="#e9e1cf" stroke={STONE_DARK} />
        {d.confessionals === 'chapel' && <path d={`M${x - 34},${y - 52} L${x},${y - 66} L${x + 34},${y - 52} Z`} fill="#ddd3bb" stroke={STONE_DARK} />}
        {doors.map((dx, i) => (
          <g key={dx}>
            <rect x={x + dx - 6} y={y - 34} width="12" height="34" fill="#8a5a32" stroke="#5a3a1f" />
            <circle cx={x + dx} cy={y - 40} r="2" fill={i % 2 ? '#c84b3a' : '#5aa05a'} />
          </g>
        ))}
      </g>
    );
  }
  const carved = d.confessionals === 'carved';
  const wood = carved ? '#5a3a1f' : '#8a5a32';
  return (
    <g>
      <rect x={x - 30} y={y - 46} width="60" height="46" fill={wood} stroke="#3b2614" />
      {carved && <path d={`M${x - 32},${y - 46} Q${x},${y - 70} ${x + 32},${y - 46} Z`} fill={wood} stroke={GOLD} />}
      {carved && <path d={`M${x - 4},${y - 60} h8 M${x},${y - 64} v8`} stroke={GOLD} strokeWidth="1.5" />}
      <rect x={x - 9} y={y - 40} width="18" height="40" fill="#6b4523" stroke={carved ? GOLD : '#3b2614'} />
      {[-21, 21].map((dx) => (
        <g key={dx}>
          <rect x={x + dx - 8} y={y - 40} width="16" height="40" fill="#7a1f1f" />
          <path d={`M${x + dx - 8},${y - 40} q4,20 0,40 M${x + dx},${y - 40} q3,20 0,40`} stroke="#5a1414" fill="none" />
        </g>
      ))}
      <rect x={x - 4} y={y - 34} width="8" height="10" fill="none" stroke={carved ? GOLD : '#c9b48c'} strokeDasharray="1 1" />
    </g>
  );
}

export default function WindowsFigure({ d }: { d: CathedralDesign }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const place: Record<string, string> = { entrance: 'by the entrance', aisle: 'at the head of the aisle', chapel: 'in a baptistery chapel', separate: 'in its own baptistery' };
  return (
    <svg viewBox="0 0 400 340" className="cathedral-figure" role="img" aria-label="The windows and chapels of the new cathedral">
      <defs>
        <linearGradient id="lightfade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="1" stopColor="#ffe9a8" stopOpacity="0.9" />
        </linearGradient>
      </defs>
      <rect width="400" height="340" fill="#f3eee2" />
      <rect y="170" width="400" height="170" fill="#ebe4d3" />

      <Window x={24} y={34} w={42} h={110} subject={d.aisleWindows} d={d} uid={uid} />
      <Caption x={45} y={156} title="Aisles" sub={label('aisleWindows', d.aisleWindows)} />
      <Window x={104} y={20} w={52} h={70} subject={d.clerestory} d={d} uid={uid} grisaille={d.clerestory === 'grisaille'} />
      <Window x={112} y={98} w={36} h={46} subject={d.clerestory} d={d} uid={`${uid}b`} grisaille={d.clerestory === 'grisaille'} />
      <Caption x={130} y={156} title="Clerestory" sub={label('clerestory', d.clerestory)} />
      <Window x={190} y={14} w={66} h={130} subject={d.eastWindow} d={d} uid={uid} />
      <Caption x={223} y={156} title="Over the sanctuary" sub={label('eastWindow', d.eastWindow)} />
      {d.rose === 'yes' ? (
        <>
          <Rose cx={330} cy={82} r={54} d={d} uid={uid} />
          <Caption x={330} y={156} title="Rose window" sub={label('roseSubject', d.roseSubject)} />
        </>
      ) : (
        <g>
          <rect x={290} y={40} width="80" height="80" fill="none" stroke="#c9bea0" strokeDasharray="4 3" />
          <text x={330} y={84} textAnchor="middle" fontSize="7" fill="#9b8b70" fontFamily="Georgia, serif" fontStyle="italic">no rose window</text>
        </g>
      )}

      <MarianShrine x={42} y={300} d={d} />
      <Caption x={42} y={315} title={d.chapels === 'none' ? 'Marian shrine' : 'Lady Chapel'} sub={label('marian', d.marian)} />
      <Station x={118} y={300} d={d} />
      <Caption x={118} y={315} title="Stations" sub={label('stations', d.stations)} />
      <Font x={196} y={300} d={d} />
      <Caption x={196} y={315} title="Font" sub={place[d.fontPlace] ?? ''} />
      <Ambry x={268} y={300} d={d} />
      <Caption x={268} y={315} title="Ambry" sub={label('ambry', d.ambry)} />
      <Confessional x={350} y={300} d={d} />
      <Caption x={350} y={315} title="Confession" sub={label('confessionals', d.confessionals)} />
    </svg>
  );
}
