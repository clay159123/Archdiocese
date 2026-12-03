import { useId } from 'react';
import type { CathedralDesign } from '../../data/cathedral/options';
import { WINDOWS_SLOTS } from '../../data/cathedral/windows';

// The windows and chapels: one window of each set (aisle, clerestory, over the sanctuary, and the rose), and
// below them the Marian shrine, a Station, the font, the ambry, and a confessional. viewBox 0 0 400 340.

const GOLD = '#d4af37';
const LEAD = '#2b2622';
const STONE = '#cfc6b0';
const STONE_DARK = '#9d9378';
const GOLD_DARK = '#8a6d1a';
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

/** Splits text into lines of about `max` characters, at spaces. */
function wrap(text: string, max: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    if (line && (line + ' ' + word).length > max) {
      lines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines;
}

/** A title and its choice beneath a drawing, wrapped to the space it has. */
function Caption({ x, y, title, sub, width = 76 }: { x: number; y: number; title: string; sub: string; width?: number }) {
  const lines = wrap(sub, Math.floor(width / 3.1));
  return (
    <g fontFamily="Georgia, serif" textAnchor="middle">
      <text x={x} y={y} fontSize="7" fill={INK} fontWeight="bold">{title}</text>
      {lines.map((l, i) => (
        <text key={i} x={x} y={y + 8 + i * 7} fontSize="6" fill="#7a6a50" fontStyle="italic">{l}</text>
      ))}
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

/** What a window shows, drawn inside its outline and sized to fit below the arch. */
function Subject({ subject, x, y, w, h, p, d }: { subject: string; x: number; y: number; w: number; h: number; p: Palette; d: CathedralDesign }) {
  const cx = x + w / 2;
  // The usable field: below where the arch begins to curve, inside a margin.
  const top = y + (d.style === 'modern' ? 5 : w * 0.45);
  const bottom = y + h - 4;
  const avail = bottom - top;
  /** The scale of a standing figure (about 21 units tall and `wide` wide at scale 1) to fit a space. */
  const fit = (space: number, wide = 9, room = w - 8) => Math.min(space / 22, room / wide);
  // Under colored glass without painting, the subjects are symbols, not figures.
  const symbolic = d.glass === 'tinted' || d.glass === 'dalle';
  const crossSymbol = (cy: number, size: number) => (
    <path d={`M${cx - size * 0.12},${cy - size / 2} h${size * 0.24} v${size} h${-size * 0.24} Z M${cx - size * 0.4},${cy - size * 0.22} h${size * 0.8} v${size * 0.22} h${-size * 0.8} Z`} fill={p.gold} stroke={LEAD} strokeWidth="0.6" />
  );
  const medallions = (n: number, fills: string[], xs = [cx]) => {
    const r = Math.min((w - 10) / (2 * xs.length) - 1, avail / (2 * n) - 1.5);
    return xs.flatMap((mx, j) =>
      Array.from({ length: n }, (_, i) => <Medallion key={`${j}-${i}`} x={mx} y={top + (avail * (i + 0.5)) / n} r={r} p={p} fill={fills[(i + j) % fills.length]} />),
    );
  };
  switch (subject) {
    case 'saints':
    case 'apostles':
    case 'doctors': {
      if (symbolic) return crossSymbol(top + avail / 2, Math.min(w * 0.6, avail * 0.4));
      const two = avail > w * 1.8;
      const space = two ? avail / 2 : avail;
      const k = fit(space - 2);
      const robe = subject === 'doctors' ? p.red : p.white;
      const mantle = subject === 'doctors' ? p.white : p.red;
      return (
        <g>
          <Saint x={cx} y={top + space} s={k} p={p} robe={robe} mantle={mantle} />
          {two && <Saint x={cx} y={bottom} s={k} p={p} robe={p.green} mantle={p.purple} veil={subject === 'saints'} />}
        </g>
      );
    }
    case 'titular': {
      if (symbolic) return crossSymbol(top + avail / 2, Math.min(w * 0.6, avail * 0.4));
      const marian = /immaculate|assumption|mother|guadalupe|queen|star/.test(d.title);
      return <Saint x={cx} y={bottom} s={fit(avail - 2)} p={p} robe={marian ? p.white : p.red} mantle={marian ? p.blue : p.gold} veil={marian} />;
    }
    case 'angels': {
      if (symbolic) {
        const k = Math.min(w, avail) * 0.3;
        return <path d={`M${cx},${top + avail * 0.5} q${-k},${-k * 0.7} ${-k * 0.8},${k * 0.7} M${cx},${top + avail * 0.5} q${k},${-k * 0.7} ${k * 0.8},${k * 0.7}`} stroke={p.gold} strokeWidth="2.5" fill="none" />;
      }
      return <Saint x={cx} y={bottom} s={fit(avail - 2, 19)} p={p} robe={p.white} mantle={p.gold} wings />;
    }
    case 'rosary':
      return <g>{medallions(5, [p.blue, p.white, p.red, p.gold])}</g>;
    case 'life':
      return <g>{medallions(3, [p.red, p.blue, p.green])}</g>;
    case 'typology':
      return <g>{medallions(3, [p.green, p.red, p.purple, p.blue], [x + w * 0.28, x + w * 0.72])}</g>;
    case 'crucifixion': {
      const crossTop = top + 2;
      const crossH = avail * (symbolic ? 0.9 : 0.62);
      const arm = Math.min(w * 0.36, crossH * 0.45);
      const k = fit(avail * 0.4, 9, w * 0.42);
      return (
        <g>
          <path d={`M${cx - 1.6},${crossTop} h3.2 v${crossH} h-3.2 Z M${cx - arm},${crossTop + crossH * 0.18} h${arm * 2} v3 h${-arm * 2} Z`} fill={symbolic ? p.gold : '#6b3f1f'} stroke={LEAD} strokeWidth="0.6" />
          {!symbolic && (
            <g stroke="#e9c9a8" fill="none" strokeLinecap="round">
              <path d={`M${cx - arm * 0.85},${crossTop + crossH * 0.2} Q${cx},${crossTop + crossH * 0.24} ${cx + arm * 0.85},${crossTop + crossH * 0.2}`} strokeWidth="1.6" />
              <path d={`M${cx},${crossTop + crossH * 0.22} V${crossTop + crossH * 0.6}`} strokeWidth="2.4" />
              <circle cx={cx} cy={crossTop + crossH * 0.16} r="2" fill="#e9c9a8" stroke="none" />
            </g>
          )}
          {!symbolic && <Saint x={cx - w * 0.25} y={bottom} s={k} p={p} robe={p.white} mantle={p.blue} veil />}
          {!symbolic && <Saint x={cx + w * 0.25} y={bottom} s={k} p={p} robe={p.green} mantle={p.red} />}
        </g>
      );
    }
    case 'pentecost': {
      const doveY = top + 6;
      const k = fit(avail * 0.42, 9, w / 3 - 2);
      return (
        <g>
          {Array.from({ length: 9 }, (_, i) => {
            const a = Math.PI * (0.2 + (0.6 * i) / 8);
            return <line key={i} x1={cx} y1={doveY} x2={cx + Math.cos(a) * w * 0.45} y2={doveY + Math.sin(a) * avail * 0.45} stroke={p.gold} strokeWidth="1.2" />;
          })}
          <path d={`M${cx},${doveY + 3} l${-7},${-4} l${4},${0} l${3},${-3} l${3},${3} l${4},${0} Z`} fill={p.white} stroke={LEAD} strokeWidth="0.6" />
          {[-0.3, 0, 0.3].map((f) => <path key={f} d={`M${cx + w * f},${top + avail * 0.48} q2.4,3.4 0,6.4 q-2.4,-3 0,-6.4`} fill="#f0752a" stroke={LEAD} strokeWidth="0.3" />)}
          {!symbolic && [-0.3, 0, 0.3].map((f, i) => <Saint key={f} x={cx + w * f} y={bottom} s={k} p={p} robe={[p.red, p.white, p.green][i]} mantle={[p.green, p.blue, p.red][i]} veil={i === 1} />)}
        </g>
      );
    }
    case 'majesty': {
      const ey = top + avail * 0.5;
      const ry = avail * 0.36;
      const rx = Math.min(w * 0.3, ry * 0.68);
      const er = Math.min(w * 0.1, avail * 0.07);
      return (
        <g>
          <ellipse cx={cx} cy={ey} rx={rx} ry={ry} fill={p.gold} stroke={LEAD} strokeWidth="0.8" />
          {symbolic ? crossSymbol(ey, ry) : <Saint x={cx} y={ey + ry * 0.85} s={fit(ry * 1.7, 9, rx * 2 - 2)} p={p} robe={p.white} mantle={p.red} />}
          {[[x + er + 4, top + er + 2], [x + w - er - 4, top + er + 2], [x + er + 4, bottom - er], [x + w - er - 4, bottom - er]].map(([ex, ey2]) => (
            <circle key={`${ex}${ey2}`} cx={ex} cy={ey2} r={er} fill={p.white} stroke={LEAD} strokeWidth="0.5" />
          ))}
        </g>
      );
    }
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

/** A small figure for reliefs and statues, colored for its material. */
function Person({ x, y, s, robe, mantle, skin, veil }: { x: number; y: number; s: number; robe: string; mantle: string; skin: string; veil?: boolean }) {
  return (
    <g stroke="#0003" strokeWidth="0.4">
      <path d={`M${x - 3 * s},${y} L${x - 2.3 * s},${y - 10 * s} Q${x},${y - 11.5 * s} ${x + 2.3 * s},${y - 10 * s} L${x + 3 * s},${y} Z`} fill={robe} />
      <path d={`M${x - 2.6 * s},${y - 10 * s} Q${x - 4 * s},${y - 4 * s} ${x - 3 * s},${y} L${x - 0.6 * s},${y} Q${x - 1.4 * s},${y - 6 * s} ${x + 2 * s},${y - 9.6 * s} Z`} fill={mantle} />
      <circle cx={x} cy={y - 12.6 * s} r={2 * s} fill={skin} />
      {veil && <path d={`M${x - 2.4 * s},${y - 11 * s} Q${x - 2.6 * s},${y - 15.4 * s} ${x},${y - 15.2 * s} Q${x + 2.6 * s},${y - 15.4 * s} ${x + 2.4 * s},${y - 11 * s}`} fill={mantle} />}
    </g>
  );
}

function MarianShrine({ x, y, d }: { x: number; y: number; d: CathedralDesign }) {
  const icon = d.statuary === 'icons' || d.marian === 'perpetual';
  const blue = '#1d3f8f';
  const back = d.marian === 'guadalupe' ? '#e7d8a8' : '#c9d6ea';
  let figure: JSX.Element;
  if (icon) {
    figure = (
      <g>
        <rect x={x - 16} y={y - 74} width="32" height="42" fill={GOLD} stroke="#8a6d1a" strokeWidth="1.5" />
        <rect x={x - 13} y={y - 71} width="26" height="36" fill="#c9a43a" />
        <path d={`M${x - 11},${y - 35} Q${x - 12},${y - 60} ${x - 2},${y - 64} Q${x + 9},${y - 60} ${x + 8},${y - 35} Z`} fill={d.marian === 'perpetual' ? '#4a1f2a' : blue} />
        <circle cx={x - 2} cy={y - 60} r="3.6" fill="#c9966b" />
        <path d={`M${x - 6},${y - 61} Q${x - 2},${y - 67} ${x + 2},${y - 61}`} fill="none" stroke="#4a1f2a" strokeWidth="2" />
        <circle cx={x + 4} cy={y - 51} r="2.6" fill="#c9966b" />
        <path d={`M${x + 1},${y - 48} q4,5 5,11 h-6 Z`} fill="#2f5a3a" />
        <circle cx={x - 2} cy={y - 60} r="5.4" fill="none" stroke="#fff0b0" strokeWidth="0.8" />
        <path d={`M${x - 14},${y - 70} l4,4 M${x + 14},${y - 70} l-4,4`} stroke="#8a6d1a" strokeWidth="0.8" />
      </g>
    );
  } else if (d.marian === 'sorrows') {
    const c = statueColors(d.statuary, '#5a2a5a', blue);
    figure = (
      <g stroke="#0003" strokeWidth="0.5">
        <path d={`M${x - 15},${y - 22} Q${x - 17},${y - 50} ${x - 2},${y - 55} Q${x + 13},${y - 50} ${x + 13},${y - 22} Z`} fill={c.mantle} />
        <circle cx={x - 2} cy={y - 56} r="4.6" fill={c.skin} />
        <path d={`M${x - 7},${y - 57} Q${x - 2},${y - 64} ${x + 3},${y - 57} L${x + 4},${y - 50} L${x - 8},${y - 50} Z`} fill={c.mantle} />
        {/* Her Son across her knees */}
        <path d={`M${x - 20},${y - 33} Q${x - 4},${y - 28} ${x + 16},${y - 38} l1,4 Q${x - 4},${y - 22} ${x - 20},${y - 28} Z`} fill={c.skin} />
        <path d={`M${x - 8},${y - 31} h10 l-1,4 h-8 Z`} fill={d.statuary === 'marble' ? '#e9e4d8' : '#f3eee4'} />
        <circle cx={x - 21} cy={y - 31} r="3.4" fill={c.skin} />
        <rect x={x - 16} y={y - 22} width="30" height="6" fill={c.trim} opacity="0.7" />
      </g>
    );
  } else {
    const guad = d.marian === 'guadalupe';
    const c = statueColors(d.statuary, guad ? '#d9877f' : '#f2ece0', guad ? '#2e7f74' : blue);
    figure = (
      <g>
        {guad && Array.from({ length: 18 }, (_, i) => {
          const a = -Math.PI / 2 + ((i - 8.5) / 9) * Math.PI * 0.95;
          return <line key={i} x1={x} y1={y - 42} x2={x + Math.cos(a) * 26} y2={y - 42 + Math.sin(a) * 34} stroke={GOLD} strokeWidth="1.2" />;
        })}
        <g stroke="#0003" strokeWidth="0.5">
          <path d={`M${x - 9},${y - 20} L${x - 6},${y - 58} Q${x},${y - 62} ${x + 6},${y - 58} L${x + 9},${y - 20} Z`} fill={c.robe} />
          <path d={`M${x - 7},${y - 60} Q${x - 13},${y - 38} ${x - 10},${y - 20} L${x - 4},${y - 20} Q${x - 4},${y - 40} ${x + 6},${y - 58} Z`} fill={c.mantle} />
          <path d={`M${x - 3},${y - 48} l3,-4 l3,4`} fill="none" stroke={c.skin} strokeWidth="1.5" />
          <circle cx={x} cy={y - 63} r="4.4" fill={c.skin} />
          <path d={`M${x - 5},${y - 63} Q${x},${y - 71} ${x + 5},${y - 63} L${x + 6},${y - 56} L${x - 6},${y - 56} Z`} fill={c.mantle} opacity="0.95" />
        </g>
        {guad && Array.from({ length: 6 }, (_, i) => <circle key={i} cx={x - 7 + (i % 3) * 3} cy={y - 50 + Math.floor(i / 3) * 10} r="0.8" fill={GOLD} />)}
        {d.marian === 'immaculate' && (
          <g>
            <path d={`M${x - 12},${y - 21} Q${x},${y - 13} ${x + 12},${y - 21} Q${x},${y - 17} ${x - 12},${y - 21}`} fill={c.trim} stroke={GOLD_DARK} strokeWidth="0.4" />
            {Array.from({ length: 12 }, (_, i) => {
              const a = Math.PI * (1.1 + (0.8 * i) / 11);
              return <circle key={i} cx={x + Math.cos(a) * 9} cy={y - 64 + Math.sin(a) * 8} r="0.9" fill={GOLD} />;
            })}
          </g>
        )}
        {d.marian === 'rosary' && (
          <g>
            <circle cx={x + 3} cy={y - 47} r="3" fill={c.skin} stroke="#0003" strokeWidth="0.4" />
            <path d={`M${x - 1},${y - 44} q2,10 5,14`} fill="none" stroke="#6b4e2e" strokeWidth="0.9" strokeDasharray="0.9 0.9" />
            <path d={`M${x + 3},${y - 30} v3 M${x + 1.6},${y - 29} h2.8`} stroke="#6b4e2e" strokeWidth="0.6" />
          </g>
        )}
      </g>
    );
  }
  return (
    <g>
      {/* Niche with a molded frame and keystone */}
      <path d={`M${x - 30},${y - 6} V${y - 62} A30,30 0 0 1 ${x + 30},${y - 62} V${y - 6} Z`} fill="#e2d8c2" stroke={STONE_DARK} />
      <path d={`M${x - 25},${y - 14} V${y - 62} A25,25 0 0 1 ${x + 25},${y - 62} V${y - 14} Z`} fill={back} stroke={STONE_DARK} strokeWidth="0.6" />
      <path d={`M${x - 3},${y - 92} h6 l-1,6 h-4 Z`} fill="#d8ccb0" stroke={STONE_DARK} strokeWidth="0.6" />
      {figure}
      {/* Pedestal and the stand of votive candles before it */}
      <rect x={x - 12} y={y - 22} width="24" height="8" fill="#d8ccb0" stroke={STONE_DARK} />
      <rect x={x - 26} y={y - 10} width="52" height="10" fill="#4a3424" stroke="#2b1d12" />
      {[0, 1].map((row) =>
        Array.from({ length: 7 }, (_, i) => (
          <g key={`${row}-${i}`}>
            <rect x={x - 23 + i * 7 + row * 2} y={y - 14 + row * 5} width="4.4" height="4.6" fill={i % 3 === 1 ? '#3f6fb5' : '#a3171b'} stroke="#2b1d12" strokeWidth="0.3" />
            <path d={`M${x - 20.8 + i * 7 + row * 2},${y - 17 + row * 5} q1,1.3 0,2.4 q-1,-1.1 0,-2.4`} fill="#ffcf6b" />
          </g>
        )),
      )}
      {/* Flowers on either side */}
      {[-1, 1].map((sd) => (
        <g key={sd}>
          <path d={`M${x + sd * 20},${y - 22} l-2,-6 h4 Z`} fill="#c9b48c" stroke={STONE_DARK} strokeWidth="0.4" />
          {[-2, 0, 2].map((dx) => <circle key={dx} cx={x + sd * 20 + dx} cy={y - 30 - Math.abs(dx)} r="1.8" fill={dx === 0 ? '#f4f1ea' : '#e58aa0'} />)}
        </g>
      ))}
    </g>
  );
}

function Station({ x, y, d }: { x: number; y: number; d: CathedralDesign }) {
  const kinds: Record<string, { frame: string; ground: string; robe: string; mantle: string; skin: string; wood: string }> = {
    plaster: { frame: '#d8ccb0', ground: '#efe8da', robe: '#f3ede4', mantle: '#a9c3e3', skin: '#f2d6c0', wood: '#b79a6e' },
    paintings: { frame: GOLD, ground: '#3a4d6a', robe: '#efe6cc', mantle: '#1d3f8f', skin: '#e9c9a8', wood: '#5a3a1f' },
    wood: { frame: '#6b4523', ground: '#a8794a', robe: '#c79a64', mantle: '#8a5a32', skin: '#d8b088', wood: '#6b4523' },
    bronze: { frame: GOLD, ground: '#5a4126', robe: '#8a6a3a', mantle: '#7a5a30', skin: '#a07a4a', wood: '#4a3420' },
    mosaic: { frame: '#8a6d1a', ground: GOLD, robe: '#efe6cc', mantle: '#1d3f8f', skin: '#e9c9a8', wood: '#5a3a1f' },
  };
  const k = kinds[d.stations];
  return (
    <g>
      {/* The wooden cross that makes the station */}
      <path d={`M${x - 2},${y - 92} h4 v16 h-4 Z M${x - 7},${y - 88} h14 v3.5 h-14 Z`} fill="#6b4523" stroke="#3b2614" strokeWidth="0.4" />
      {k ? (
        <g>
          <rect x={x - 24} y={y - 72} width="48" height="54" rx={d.stations === 'mosaic' ? 0 : 1.5} fill={k.frame} stroke="#0004" />
          <rect x={x - 20} y={y - 68} width="40" height="46" fill={k.ground} />
          {d.stations === 'mosaic' && <path d={`M${x - 20},${y - 60} h40 M${x - 20},${y - 50} h40 M${x - 20},${y - 40} h40 M${x - 20},${y - 30} h40`} stroke="#b8932a" strokeWidth="0.3" />}
          {/* Station XII: Jesus dies on the Cross, with Mary and John */}
          <path d={`M${x - 1.4},${y - 66} h2.8 v40 h-2.8 Z M${x - 11},${y - 60} h22 v2.6 h-22 Z`} fill={k.wood} />
          <path d={`M${x - 10},${y - 58.6} Q${x},${y - 57} ${x + 10},${y - 58.6}`} stroke={k.skin} strokeWidth="1.5" fill="none" />
          <path d={`M${x},${y - 58} V${y - 40}`} stroke={k.skin} strokeWidth="2.2" />
          <circle cx={x} cy={y - 61} r="1.8" fill={k.skin} />
          <path d={`M${x - 2},${y - 49} h4 v3 h-4 Z`} fill={d.stations === 'bronze' ? k.robe : '#f3eee4'} />
          <Person x={x - 12} y={y - 23} s={1.5} robe={k.robe} mantle={k.mantle} skin={k.skin} veil />
          <Person x={x + 12} y={y - 23} s={1.5} robe={d.stations === 'bronze' || d.stations === 'wood' ? k.robe : '#3f7a3f'} mantle={d.stations === 'bronze' || d.stations === 'wood' ? k.mantle : '#a3171b'} skin={k.skin} />
          <rect x={x - 20} y={y - 23} width="40" height="1.5" fill="#0002" />
        </g>
      ) : null}
      <rect x={x - 9} y={y - (k ? 16 : 72)} width="18" height="8" fill="#efe8da" stroke={STONE_DARK} strokeWidth="0.6" />
      <text x={x} y={y - (k ? 10 : 66)} textAnchor="middle" fontSize="6" fill={INK} fontFamily="Georgia, serif">XII</text>
    </g>
  );
}

function PaschalCandle({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <path d={`M${x - 6},${y} L${x - 2},${y - 5} H${x + 2} L${x + 6},${y} Z`} fill={GOLD} stroke={GOLD_DARK} strokeWidth="0.5" />
      <rect x={x - 1.5} y={y - 38} width="3" height="33" fill={GOLD} stroke={GOLD_DARK} strokeWidth="0.5" />
      <rect x={x - 5} y={y - 40} width="10" height="2.4" fill={GOLD} stroke={GOLD_DARK} strokeWidth="0.4" />
      <rect x={x - 3} y={y - 70} width="6" height="30" fill="#fff8e4" stroke="#9c8a62" strokeWidth="0.6" />
      <path d={`M${x},${y - 66} v9 M${x - 2.2},${y - 63} h4.4`} stroke="#a3171b" strokeWidth="1" />
      <text x={x} y={y - 51} textAnchor="middle" fontSize="2.6" fill="#a3171b">A Ω</text>
      <circle cx={x} cy={y - 74} r="4" fill="#ffd36b" opacity="0.3" />
      <path d={`M${x},${y - 78} q2.4,3.4 0,6 q-2.4,-2.6 0,-6`} fill="#f5a623" />
    </g>
  );
}

function Font({ x, y, d }: { x: number; y: number; d: CathedralDesign }) {
  const water = '#9cc3de';
  const stone = '#e2d8c2';
  let font: JSX.Element;
  if (d.font === 'pedestal') {
    font = (
      <g stroke={STONE_DARK} strokeWidth="0.7">
        <path d={`M${x - 16},${y - 44} Q${x - 14},${y - 28} ${x},${y - 27} Q${x + 14},${y - 28} ${x + 16},${y - 44} Z`} fill={stone} />
        <path d={`M${x - 15},${y - 38} Q${x},${y - 33} ${x + 15},${y - 38}`} fill="none" />
        <ellipse cx={x} cy={y - 44} rx="16" ry="3.2" fill={water} />
        <path d={`M${x - 3},${y - 27} h6 l1,18 h-8 Z`} fill={stone} />
        <rect x={x - 11} y={y - 9} width="22" height="4" fill={stone} />
        <rect x={x - 13} y={y - 5} width="26" height="5" fill={stone} />
      </g>
    );
  } else if (d.font === 'infant') {
    font = (
      <g stroke={STONE_DARK} strokeWidth="0.7">
        {/* Upper octagonal bowl on a column, overflowing into a lower basin */}
        <path d={`M${x - 14},${y - 52} h28 v14 l-4,3 h-20 l-4,-3 Z`} fill={stone} />
        <path d={`M${x - 7},${y - 52} v17 M${x + 7},${y - 52} v17`} />
        <ellipse cx={x} cy={y - 52} rx="14" ry="3" fill={water} />
        <path d={`M${x + 14},${y - 49} q6,2 6,18`} stroke={water} strokeWidth="2" fill="none" />
        <rect x={x - 5} y={y - 35} width="10" height="14" fill={stone} />
        <path d={`M${x - 28},${y - 21} h56 v15 l-4,4 h-48 l-4,-4 Z`} fill={stone} />
        <path d={`M${x - 14},${y - 21} v19 M${x + 14},${y - 21} v19`} />
        <ellipse cx={x} cy={y - 21} rx="28" ry="4" fill={water} />
        <path d={`M${x - 8},${y - 21} q4,-1.5 8,0 q4,1.5 8,0`} stroke="#ffffffaa" fill="none" />
      </g>
    );
  } else {
    font = (
      <g stroke={STONE_DARK} strokeWidth="0.7">
        {/* Upper basin pouring into a cruciform pool with steps */}
        <path d={`M${x - 9},${y - 60} h18 v9 l-3,2 h-12 l-3,-2 Z`} fill={stone} />
        <ellipse cx={x} cy={y - 60} rx="9" ry="2.2" fill={water} />
        <rect x={x - 3} y={y - 49} width="6" height="20" fill={stone} />
        <path d={`M${x + 9},${y - 56} q5,3 4,22`} stroke={water} strokeWidth="2.4" fill="none" />
        <path d={`M${x - 36},${y - 22} h72 l-6,18 h-60 Z`} fill="#cfc4aa" />
        <path d={`M${x - 31},${y - 20} h62 l-4,12 h-54 Z`} fill={water} />
        <path d={`M${x - 31},${y - 20} l3,4 h8 l2,4 h8 M${x + 31},${y - 20} l-3,4 h-8 l-2,4 h-8`} fill="none" />
        <path d={`M${x - 4},${y - 20} v12 M${x + 4},${y - 20} v12 M${x - 12},${y - 16} h24`} stroke="#ffffffaa" strokeWidth="1.4" />
      </g>
    );
  }
  return (
    <g>
      {font}
      {/* Outside Easter time the Paschal candle stands by the font. */}
      <PaschalCandle x={x - (d.font === 'pool' ? 44 : 30)} y={y} />
    </g>
  );
}

function Ambry({ x, y, d }: { x: number; y: number; d: CathedralDesign }) {
  const silver = '#d7dadd';
  const vessels = (
    <g>
      {['OS', 'SC', 'OI'].map((t, i) => {
        const vx = x - 11 + i * 11;
        return (
          <g key={t}>
            <path d={`M${vx - 4},${y - 24} q0,-9 1.5,-11 h5 q1.5,2 1.5,11 Z`} fill={silver} stroke="#6f7478" strokeWidth="0.5" />
            <rect x={vx - 1.6} y={y - 38} width="3.2" height="3" fill={silver} stroke="#6f7478" strokeWidth="0.4" />
            <path d={`M${vx},${y - 41} v3 M${vx - 1.2},${y - 40} h2.4`} stroke="#6f7478" strokeWidth="0.5" />
            <rect x={vx - 3.4} y={y - 31} width="6.8" height="4" fill="#fff" stroke="#6f7478" strokeWidth="0.3" />
            <text x={vx} y={y - 28.2} textAnchor="middle" fontSize="3" fill="#3b2f1e">{t}</text>
          </g>
        );
      })}
      <rect x={x - 17} y={y - 24} width="34" height="2" fill="#9b8b70" />
    </g>
  );
  if (d.ambry === 'cabinet') {
    return (
      <g>
        <path d={`M${x - 20},${y - 54} h40 v38 h-40 Z`} fill="#6b4523" stroke="#3b2614" />
        <path d={`M${x - 22},${y - 58} h44 l-3,4 h-38 Z`} fill="#8a5a32" stroke="#3b2614" />
        <path d={`M${x},${y - 66} v8 M${x - 3},${y - 63} h6`} stroke={GOLD} strokeWidth="1.4" />
        <rect x={x - 17} y={y - 50} width="34" height="30" fill="#efe4c8" />
        <g transform={`translate(0,${-4})`}>{vessels}</g>
        {/* Open doors, painted with the symbols of the oils */}
        {[-1, 1].map((sd) => (
          <g key={sd}>
            <path d={`M${x + sd * 20},${y - 54} l${sd * 10},3 v32 l${-sd * 10},3 Z`} fill="#8a5a32" stroke="#3b2614" />
            <circle cx={x + sd * 25} cy={y - 36} r="3" fill={GOLD} />
          </g>
        ))}
        <rect x={x - 21} y={y - 16} width="42" height="4" fill="#8a5a32" stroke="#3b2614" />
      </g>
    );
  }
  if (d.ambry === 'bronze') {
    return (
      <g>
        <rect x={x - 26} y={y - 70} width="52" height="66" fill="#ddd2bb" stroke={STONE_DARK} />
        <path d={`M${x - 20},${y - 18} V${y - 48} A20,14 0 0 1 ${x + 20},${y - 48} V${y - 18} Z`} fill="#6b4e2e" stroke={GOLD} strokeWidth="1.6" />
        <path d={`M${x - 17},${y - 20} V${y - 47} A17,11 0 0 1 ${x + 17},${y - 47} V${y - 20} Z`} fill="#3a2a1a" />
        <g transform={`translate(0,${-2})`}>{vessels}</g>
        <path d={`M${x - 17},${y - 20} V${y - 47} A17,11 0 0 1 ${x + 17},${y - 47} V${y - 20}`} fill="none" stroke={GOLD} strokeDasharray="1 2" strokeWidth="0.6" />
        <text x={x} y={y - 8} textAnchor="middle" fontSize="4" fill="#6b4e2e" fontFamily="Georgia, serif">OLEA SANCTA</text>
      </g>
    );
  }
  return (
    <g>
      <path d={`M${x - 20},${y - 14} V${y - 46} A20,16 0 0 1 ${x + 20},${y - 46} V${y - 14} Z`} fill="#ddd2bb" stroke={STONE_DARK} />
      <path d={`M${x - 17},${y - 17} V${y - 45} A17,13 0 0 1 ${x + 17},${y - 45} V${y - 17} Z`} fill="#efe4c8" stroke={STONE_DARK} strokeWidth="0.6" />
      <g transform={`translate(0,${4})`}>{vessels}</g>
      {/* The glass door with its lock */}
      <path d={`M${x - 17},${y - 17} V${y - 45} A17,13 0 0 1 ${x + 17},${y - 45} V${y - 17} Z`} fill="#bcd3e833" stroke="#8a9aa8" />
      <rect x={x + 13} y={y - 32} width="2" height="4" fill="#8a6d1a" />
      <rect x={x - 22} y={y - 14} width="44" height="4" fill="#d8ccb0" stroke={STONE_DARK} />
    </g>
  );
}

function Confessional({ x, y, d }: { x: number; y: number; d: CathedralDesign }) {
  if (d.confessionals === 'rooms' || d.confessionals === 'chapel') {
    const chapel = d.confessionals === 'chapel';
    const doors = chapel ? [-24, -8, 8, 24] : [-14, 14];
    return (
      <g>
        <rect x={x - 36} y={y - 58} width="72" height="58" fill="#e9e1cf" stroke={STONE_DARK} />
        {chapel && <path d={`M${x - 38},${y - 58} L${x},${y - 74} L${x + 38},${y - 58} Z`} fill="#ddd3bb" stroke={STONE_DARK} />}
        {chapel && <path d={`M${x},${y - 72} v-8 M${x - 3},${y - 77} h6`} stroke={GOLD} strokeWidth="1.2" />}
        {doors.map((dx, i) => (
          <g key={dx}>
            <rect x={x + dx - 6.5} y={y - 38} width="13" height="38" fill="#8a5a32" stroke="#5a3a1f" />
            <rect x={x + dx - 4} y={y - 35} width="8" height="12" fill="#bcd3e8" stroke="#5a3a1f" strokeWidth="0.5" />
            <path d={`M${x + dx - 4},${y - 29} h8 M${x + dx},${y - 35} v12`} stroke="#5a3a1f" strokeWidth="0.4" />
            <circle cx={x + dx + 4} cy={y - 18} r="0.9" fill={GOLD} />
            {/* The light shows whether the room is free */}
            <circle cx={x + dx} cy={y - 43} r="2" fill={i % 2 ? '#c84b3a' : '#5aa05a'} stroke="#0004" strokeWidth="0.4" />
            <rect x={x + dx - 5} y={y - 50} width="10" height="3.6" fill="#fff" stroke="#5a3a1f" strokeWidth="0.3" />
            <text x={x + dx} y={y - 47.4} textAnchor="middle" fontSize="2.4" fill="#3b2f1e">Fr. —</text>
          </g>
        ))}
        {!chapel && <text x={x} y={y - 52} textAnchor="middle" fontSize="3.6" fill="#5b4a33" fontFamily="Georgia, serif">grille or face to face</text>}
      </g>
    );
  }
  const carved = d.confessionals === 'carved';
  const wood = carved ? '#5a3a1f' : '#8a5a32';
  const trim = carved ? GOLD : '#5a3a1f';
  return (
    <g>
      <rect x={x - 34} y={y - 52} width="68" height="52" fill={wood} stroke="#3b2614" />
      {/* Cornice and, if carved, a crowning pediment with a cross */}
      <rect x={x - 37} y={y - 56} width="74" height="5" fill={wood} stroke={trim} strokeWidth="0.8" />
      {carved && (
        <g>
          <path d={`M${x - 26},${y - 56} Q${x - 14},${y - 74} ${x},${y - 70} Q${x + 14},${y - 74} ${x + 26},${y - 56} Z`} fill={wood} stroke={GOLD} />
          <path d={`M${x},${y - 82} v12 M${x - 4},${y - 78} h8`} stroke={GOLD} strokeWidth="1.6" />
          {[-30, 30].map((dx) => <circle key={dx} cx={x + dx} cy={y - 60} r="2.6" fill={GOLD} />)}
        </g>
      )}
      {/* The priest's door in the middle, with a grille window and his name */}
      <path d={`M${x - 10},${y} V${y - 40} A10,8 0 0 1 ${x + 10},${y - 40} V${y} Z`} fill="#6b4523" stroke={trim} />
      <rect x={x - 5} y={y - 38} width="10" height="9" fill="#2b1d12" />
      <path d={`M${x - 5},${y - 35} h10 M${x - 5},${y - 32} h10 M${x - 2.5},${y - 38} v9 M${x + 2.5},${y - 38} v9`} stroke={trim} strokeWidth="0.5" />
      <rect x={x - 6} y={y - 24} width="12" height="3.4" fill="#efe8da" />
      <text x={x} y={y - 21.6} textAnchor="middle" fontSize="2.4" fill="#3b2f1e">Fr. —</text>
      <circle cx={x} cy={y - 48} r="1.8" fill="#5aa05a" stroke="#0004" strokeWidth="0.4" />
      {/* The penitents' sides: curtains, with the grille between */}
      {[-22, 22].map((dx) => (
        <g key={dx}>
          <rect x={x + dx - 10} y={y - 44} width="20" height="44" fill="#7a1f1f" />
          <path d={`M${x + dx - 10},${y - 44} q3,22 0,44 M${x + dx - 4},${y - 44} q3,22 0,44 M${x + dx + 3},${y - 44} q3,22 0,44`} stroke="#4a1010" fill="none" strokeWidth="0.7" />
          <rect x={x + dx - 11} y={y - 46} width="22" height="2" fill={trim} />
          <rect x={x + dx - 10} y={y - 4} width="20" height="4" fill="#5a3a1f" />
        </g>
      ))}
      {carved && [-34, -10, 10, 34].map((dx) => <rect key={dx} x={x + dx - 1.2} y={y - 52} width="2.4" height="52" fill={GOLD} opacity="0.8" />)}
    </g>
  );
}

export default function WindowsFigure({ d }: { d: CathedralDesign }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const place: Record<string, string> = { entrance: 'By the entrance', aisle: 'At the head of the aisle', chapel: 'In a baptistery chapel', separate: 'In its own baptistery' };
  const base = 302;
  return (
    <svg viewBox="0 0 400 360" className="cathedral-figure" role="img" aria-label="The windows and chapels of the new cathedral">
      <defs>
        <linearGradient id="lightfade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="1" stopColor="#ffe9a8" stopOpacity="0.9" />
        </linearGradient>
      </defs>
      <rect width="400" height="360" fill="#f3eee2" />
      <rect y="184" width="400" height="176" fill="#ebe4d3" />

      <Window x={24} y={30} w={42} h={112} subject={d.aisleWindows} d={d} uid={uid} />
      <Caption x={45} y={156} title="Aisles" sub={label('aisleWindows', d.aisleWindows)} width={78} />
      <Window x={104} y={16} w={52} h={74} subject={d.clerestory} d={d} uid={uid} grisaille={d.clerestory === 'grisaille'} />
      <Window x={110} y={98} w={40} h={44} subject={d.clerestory} d={d} uid={`${uid}b`} grisaille={d.clerestory === 'grisaille'} />
      <Caption x={130} y={156} title="Clerestory" sub={label('clerestory', d.clerestory)} width={78} />
      <Window x={190} y={12} w={66} h={130} subject={d.eastWindow} d={d} uid={uid} />
      <Caption x={223} y={156} title="Over the sanctuary" sub={label('eastWindow', d.eastWindow)} width={84} />
      {d.rose === 'yes' ? (
        <>
          <Rose cx={330} cy={80} r={56} d={d} uid={uid} />
          <Caption x={330} y={156} title="Rose window" sub={label('roseSubject', d.roseSubject)} width={100} />
        </>
      ) : (
        <g>
          <rect x={290} y={40} width="80" height="80" fill="none" stroke="#c9bea0" strokeDasharray="4 3" />
          <text x={330} y={84} textAnchor="middle" fontSize="7" fill="#9b8b70" fontFamily="Georgia, serif" fontStyle="italic">no rose window</text>
        </g>
      )}

      <MarianShrine x={42} y={base} d={d} />
      <Caption x={42} y={base + 14} title={d.chapels === 'none' ? 'Marian shrine' : 'Lady Chapel'} sub={label('marian', d.marian)} width={78} />
      <Station x={120} y={base} d={d} />
      <Caption x={120} y={base + 14} title="Stations" sub={label('stations', d.stations)} width={70} />
      <Font x={204} y={base} d={d} />
      <Caption x={196} y={base + 14} title="Font" sub={`${label('font', d.font)}. ${place[d.fontPlace] ?? ''}`} width={90} />
      <Ambry x={280} y={base} d={d} />
      <Caption x={280} y={base + 14} title="Ambry" sub={label('ambry', d.ambry)} width={66} />
      <Confessional x={354} y={base} d={d} />
      <Caption x={354} y={base + 14} title="Confession" sub={label('confessionals', d.confessionals)} width={74} />
    </svg>
  );
}
