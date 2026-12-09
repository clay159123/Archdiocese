import type { GameState, LiturgicalDay } from '../types';
import { liturgicalDay } from './calendar';
import { toYMD } from './calendar/dates';
import { vestFor, defaultSolemn } from './vestments';
import { GARMENTS } from '../data/vestments/garments';
import { addLog, clamp } from './log';
import { effectiveSkills } from './archbishop';
import { parishRef, titleOf } from './clergy';
import { habitInfo } from './archbishop';

// The Archbishop's own duties (Stage 12): short scenes in text, as in the old text adventures. Each is built from the
// state of the game when it begins, played through structured choices, and ends with an outcome in the simulation.
// Practice slowly raises his own skills (up to +2 each). Each kind of duty can be played, played only on great
// occasions, or left to take its course from his skills.

export type DutyKind = 'mass' | 'letters' | 'confession' | 'questions' | 'teaching' | 'rites' | 'rome';
export type DutyMode = 'play' | 'important' | 'auto';

export const DUTY_NAMES: Record<DutyKind, string> = {
  mass: 'Celebrating Mass', letters: 'Letters and decrees', confession: 'Hearing confessions', questions: 'Questions about the faith', teaching: 'Teaching', rites: 'The great rites', rome: 'A cardinal’s duties in Rome',
};
/** Built so far; the rest come in 12b-12d. */
export const DUTIES_BUILT: DutyKind[] = ['mass', 'letters', 'confession', 'questions', 'teaching', 'rites', 'rome'];

/** `text`: for a document being drawn up, the words this choice adds to it. */
export interface SceneChoice { label: string; score?: number; note?: string; next?: string; text?: string }
/** `hint`: what the Hint button explains here; without one, it names the best choice and why. */
export interface SceneNode { text: string; choices: SceneChoice[]; hint?: string }
export interface Scene {
  kind: DutyKind;
  title: string;
  nodes: Record<string, SceneNode>;
  node: string;
  score: number;
  max: number;
  /** What has happened so far, as the player reads it. */
  transcript: string[];
  data: Record<string, string | number>;
  /** A document being drawn up in the scene: its lines so far. */
  doc?: string[];
  done?: boolean;
  outcome?: string;
}

export const dutyMode = (s: GameState, k: DutyKind): DutyMode => s.duties?.modes?.[k] ?? 'play';

/** Practice: every 10 points of a skill's practice adds 1, up to 2. */
export const PRACTICE_STEP = 10;
export const PRACTICE_MAX = 2;
export function practiceBonus(s: GameState, skill: string): number {
  return Math.min(PRACTICE_MAX, Math.floor(((s.archbishop?.practice as Record<string, number> | undefined)?.[skill] ?? 0) / PRACTICE_STEP));
}

function practise(s: GameState, skill: 'preaching' | 'liturgy' | 'pastoral' | 'administration' | 'governance' | 'diplomacy', points: number): GameState {
  if (!s.archbishop) return s;
  const before = practiceBonus(s, skill);
  const practice = { ...s.archbishop.practice, [skill]: (s.archbishop.practice?.[skill] ?? 0) + points };
  const next: GameState = { ...s, archbishop: { ...s.archbishop, practice } };
  return practiceBonus(next, skill) > before ? addLog(next, `Practice tells: your ${skill} grows (+${practiceBonus(next, skill)} from practice).`, 'good') : next;
}

/** A deterministic shuffle, so a scene reads the same if reopened. */
function shuffle<T>(xs: T[], seed: number): T[] {
  const a = [...xs];
  let x = seed || 1;
  for (let i = a.length - 1; i > 0; i--) {
    x = (x * 1103515245 + 12345) & 0x7fffffff;
    const j = x % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---- 12a: Celebrating Mass ----

/** The Gloria: Sundays outside Advent and Lent, solemnities and feasts (GIRM 53). The Creed: Sundays and solemnities (GIRM 68). */
export const gloriaToday = (d: LiturgicalDay) => d.kind === 'SOLEMNITY' || d.kind === 'FEAST' || (d.weekday === 0 && d.season !== 'Advent' && d.season !== 'Lent' && d.season !== 'Paschal Triduum');
export const creedToday = (d: LiturgicalDay) => d.weekday === 0 || d.kind === 'SOLEMNITY';

const SEASON_THEME: Record<string, string> = {
  Advent: 'Keep watch: the Lord is coming',
  Christmas: 'The Word became flesh and dwelt among us',
  Lent: 'Return to the Lord with your whole heart',
  'Paschal Triduum': 'The Cross and the empty tomb',
  Easter: 'Christ is risen, and we are his witnesses',
  'Ordinary Time': 'Following Christ in the ordinary days of life',
};

export function homilyThemes(d: LiturgicalDay): { right: string; wrong: string[] } {
  const own = d.kind === 'SOLEMNITY' || d.kind === 'FEAST' ? `${d.title}: what it means for us` : SEASON_THEME[d.season] ?? SEASON_THEME['Ordinary Time'];
  const wrong = Object.entries(SEASON_THEME).filter(([k, v]) => k !== d.season && v !== own).map(([, v]) => v);
  return { right: own, wrong };
}

/** Mass at a parish this Sunday: vesting, the day's options, and the homily. */
export function buildMass(s: GameState, parishId: string): Scene {
  const p = s.parishes.find((x) => x.id === parishId) ?? s.parishes[0];
  const ymd = toYMD(s.weekStart);
  const day = liturgicalDay(ymd.year, ymd.month, ymd.day);
  const v = vestFor('archbishop', day, { solemn: defaultSolemn(day), chasubleStyle: 'gothic', habit: habitInfo(s, 'mass') });
  const order = v.garments.map((g) => g.id).filter((id) => !['cassock', 'zucchetto', 'ring', 'crosier', 'mitre'].includes(id));
  const pastor = s.clergy.find((c) => c.status === 'active' && c.assignment.parishId === p.id && (c.assignment.role === 'pastor' || c.assignment.role === 'rector'));
  const nodes: Record<string, SceneNode> = {};
  const seed = s.weekStart + p.id.length * 97;
  nodes.intro = {
    text: `${day.title}. You are to celebrate the Sunday Mass at ${parishRef(p.name)}${pastor ? `, where ${titleOf(pastor)} is ${pastor.assignment.role === 'rector' ? 'rector' : 'pastor'}` : ''}. ${p.families.toLocaleString('en-US')} families belong to the parish; about ${Math.round(p.attendance)}% come on Sunday. In the sacristy the vestments are laid out in ${v.color}.`,
    choices: [{ label: 'Go to the sacristy and vest', next: 'vest-0' }],
  };
  order.forEach((id, i) => {
    const pool = order.slice(i);
    const others = shuffle(pool.filter((x) => x !== id), seed + i).slice(0, 2);
    const extra = shuffle(['cope', 'dalmatic', 'humeral-veil', 'surplice'].filter((x) => !order.includes(x as never)), seed + i * 3)[0];
    const options = shuffle([id, ...others, ...(others.length < 2 && extra ? [extra] : [])], seed + i * 7);
    const name = (g: string) => GARMENTS[g as keyof typeof GARMENTS]?.name ?? g;
    const prayer = GARMENTS[id as keyof typeof GARMENTS]?.prayer;
    nodes[`vest-${i}`] = {
      text: i === 0 ? 'Over your cassock, which do you put on first?' : 'What next?',
      hint: 'The linens first, from the neck down: amice, alb, cincture. Then the pectoral cross and the stole; then the dalmatic (at a solemn Mass), the chasuble over all, and the pallium on top. Next here: the ' + (GARMENTS[id as keyof typeof GARMENTS]?.name ?? id).toLowerCase() + '.',
      choices: options.map((g) => g === id
        ? { label: name(g), score: 1, note: `You put on the ${name(g).toLowerCase()}${prayer ? `, praying: “${prayer}”` : '.'}`, next: i + 1 < order.length ? `vest-${i + 1}` : 'gloria' }
        : { label: name(g), score: 0, note: `The master of ceremonies hands you the ${name(id).toLowerCase()} instead: it comes first.`, next: i + 1 < order.length ? `vest-${i + 1}` : 'gloria' }),
    };
  });
  const g = gloriaToday(day);
  const c = creedToday(day);
  nodes.gloria = {
    text: 'Vested, you process in. After the Penitential Act, is the Gloria sung today?',
    hint: `The Gloria is sung on Sundays outside Advent and Lent, and on solemnities and feasts (GIRM 53). Today: ${day.title}, ${day.season}${day.kind === 'SOLEMNITY' || day.kind === 'FEAST' ? `, a ${day.kind.toLowerCase()}` : ''}.`,
    choices: [
      { label: 'Yes', score: g ? 1 : 0, note: g ? 'The Gloria is sung, as on Sundays outside Advent and Lent, and on solemnities and feasts (GIRM 53).' : 'The deacon whispers: not today, in this season (GIRM 53). You go straight to the Collect.', next: 'creed' },
      { label: 'No', score: g ? 0 : 1, note: g ? 'The choir stands ready; the master of ceremonies reminds you the Gloria is sung today (GIRM 53).' : 'Rightly omitted in this season (GIRM 53).', next: 'creed' },
    ],
  };
  nodes.creed = {
    text: 'After the homily, the Creed?',
    hint: `The Creed is said on Sundays and solemnities (GIRM 68). Today is ${day.weekday === 0 ? 'a Sunday' : 'not a Sunday'}${day.kind === 'SOLEMNITY' ? ', and a solemnity' : ''}.`,
    choices: [
      { label: 'Yes', score: c ? 1 : 0, note: c ? 'The Creed is said on Sundays and solemnities (GIRM 68).' : 'Not on a weekday that is no solemnity (GIRM 68); the deacon moves to the Prayer of the Faithful.', next: 'theme' },
      { label: 'No', score: c ? 0 : 1, note: c ? 'It is a Sunday or a solemnity: the Creed is said (GIRM 68).' : 'Rightly omitted (GIRM 68).', next: 'theme' },
    ],
  };
  const t = homilyThemes(day);
  const themes = shuffle([t.right, ...shuffle(t.wrong, seed).slice(0, 2)], seed + 11);
  nodes.theme = {
    text: `The Gospel is proclaimed. You go to the ambo to preach. What will you preach on?`,
    hint: `Preach on the day itself: ${day.kind === 'SOLEMNITY' || day.kind === 'FEAST' ? `the ${day.kind.toLowerCase()} of ${day.title}` : `a Sunday of ${day.season}`}.`,
    choices: themes.map((x) => (x === t.right
      ? { label: x, score: 2, note: 'The theme fits the day; the people follow you.', next: 'approach' }
      : { label: x, score: 0.5, note: 'A good theme, but not this day’s; some look puzzled.', next: 'approach' })),
  };
  const struggling = p.attendance < 22;
  nodes.approach = {
    hint: struggling ? `Only about ${Math.round(p.attendance)}% come on Sunday here: first draw them in, with a story or by speaking to their lives.` : 'A parish that comes faithfully is ready to be taught; speaking to their lives also serves well.',
    text: `How will you preach it to the people of ${parishRef(p.name)}${p.language ? `, many of whom speak ${p.language}` : ''}?`,
    choices: [
      { label: 'Teach the doctrine clearly', score: struggling ? 0.5 : 1, note: struggling ? 'Sound, but many here need first to be drawn in.' : 'They are hungry for it, and listen closely.', next: 'length' },
      { label: 'Speak to their lives, pastorally', score: struggling || p.language ? 1 : 0.8, note: 'You speak to their joys and burdens; heads nod.', next: 'length' },
      { label: 'Tell a story that opens the Gospel', score: struggling ? 1 : 0.7, note: 'The children listen, and so do their parents.', next: 'length' },
    ],
  };
  nodes.length = {
    text: 'How long?',
    hint: 'A Sunday homily of ten to twelve minutes is long enough to say something and short enough to be remembered.',
    choices: [
      { label: 'About eight minutes', score: 0.6, note: 'Brief and clear; some wished for more.', next: 'dismissal' },
      { label: 'About twelve minutes', score: 1, note: 'Long enough to say something, short enough to be remembered.', next: 'dismissal' },
      { label: 'Twenty-five minutes', score: 0, note: 'Eyes wander after fifteen; a child asks loudly if it is over.', next: 'dismissal' },
    ],
  };
  nodes.dismissal = {
    text: 'After Communion and the final blessing, the people gather on the steps.',
    choices: [
      { label: 'Stay and greet everyone', score: 1, note: 'You greet families for an hour; they will talk of it for weeks.' },
      { label: 'Greet a few, then go', score: 0.5, note: 'A few handshakes, and on to the next commitment.' },
    ],
  };
  const max = order.length + 2 + 2 + 1 + 1 + 1;
  return { kind: 'mass', title: `Mass at ${parishRef(p.name)}`, nodes, node: 'intro', score: 0, max, transcript: [nodes.intro.text], data: { parish: p.id } };
}

/** The outcome of a Mass, played or taken from his skills: the parish's attendance and the Faith rise with it. */
function massOutcome(s: GameState, parishId: string, ratio: number, played: boolean): GameState {
  const p = s.parishes.find((x) => x.id === parishId);
  if (!p) return s;
  const parishes = s.parishes.map((x) => (x.id === parishId ? { ...x, attendance: Math.round(clamp(x.attendance + ratio * 1.5, 0, 60) * 10) / 10 } : x));
  let next: GameState = { ...s, parishes, resources: { ...s.resources, faith: Math.round(clamp(s.resources.faith + ratio * 0.4, 0, 100) * 10) / 10 }, duties: { ...s.duties, lastVisit: { ...s.duties?.lastVisit, [parishId]: s.weekStart } } };
  const word = ratio >= 0.8 ? 'a Mass the parish will remember' : ratio >= 0.55 ? 'a good Mass' : 'a Mass with some stumbles';
  next = addLog(next, `${played ? 'You celebrate' : 'On your visit you celebrate'} Mass at ${parishRef(p.name)}: ${word}.`, ratio >= 0.55 ? 'good' : 'neutral');
  if (played) next = practise(practise(next, 'liturgy', 2), 'preaching', 2);
  return next;
}

// ---- Playing a scene ----

/** The next parish to visit: the one longest without a visit from you. */
export function nextVisit(s: GameState): string {
  const seen = s.duties?.lastVisit ?? {};
  return [...s.parishes].filter((p) => !p.church).sort((a, b) => (seen[a.id] ?? 0) - (seen[b.id] ?? 0))[0]?.id ?? s.parishes[0].id;
}

/** Other kinds of duty register how a scene is built and what it does when it ends (letters.ts, and the rest). */
const BUILDERS: Partial<Record<DutyKind, (s: GameState, target?: string) => Scene | null>> = {};
const OUTCOMES: Partial<Record<DutyKind, (s: GameState, sc: Scene, ratio: number) => GameState>> = {};
export function registerDuty(kind: DutyKind, build: (s: GameState, target?: string) => Scene | null, outcome: (s: GameState, sc: Scene, ratio: number) => GameState): void {
  BUILDERS[kind] = build;
  OUTCOMES[kind] = outcome;
}
export { practise };

export function startScene(s: GameState, kind: DutyKind, target?: string): GameState {
  if (s.scene && !s.scene.done) return s;
  if (kind === 'mass') return { ...s, scene: buildMass(s, target ?? nextVisit(s)) };
  const sc = BUILDERS[kind]?.(s, target);
  return sc ? { ...s, scene: sc } : s;
}

export function chooseInScene(s: GameState, index: number): GameState {
  const sc = s.scene;
  if (!sc || sc.done) return s;
  const node = sc.nodes[sc.node];
  const c = node?.choices[index];
  if (!c) return s;
  const transcript = [...sc.transcript, `> ${c.label}`, ...(c.note ? [c.note] : [])];
  const score = sc.score + (c.score ?? 0);
  const doc = c.text !== undefined ? [...(sc.doc ?? []), ...(c.text ? [c.text] : [])] : sc.doc;
  if (c.next && sc.nodes[c.next]) return { ...s, scene: { ...sc, node: c.next, score, doc, transcript: [...transcript, sc.nodes[c.next].text] } };
  // The end: the outcome in the simulation.
  const ratio = clamp(score / sc.max, 0, 1);
  let next: GameState = { ...s, scene: { ...sc, score, transcript, doc, done: true } };
  if (sc.kind === 'mass') next = massOutcome(next, String(sc.data.parish), ratio, true);
  else next = OUTCOMES[sc.kind]?.(next, next.scene!, ratio) ?? next;
  const outcome = next.log[0]?.text ?? '';
  return { ...next, scene: { ...next.scene!, outcome } };
}

export const closeScene = (s: GameState): GameState => {
  const { scene: _x, ...rest } = s;
  void _x;
  return rest;
};

/** Left to take its course: a monthly visit, its result from his preaching and liturgy. */
export function advanceDuties(state: GameState): GameState {
  if (!state.archbishop || state.staffingSetup) return state;
  let s = state;
  if (dutyMode(s, 'mass') !== 'play' && toYMD(s.weekStart).day <= 7) {
    const k = effectiveSkills(s.archbishop!);
    const ratio = clamp(0.35 + (k.preaching + k.liturgy) * 0.025, 0.3, 0.85);
    s = massOutcome(s, nextVisit(s), ratio * 0.8, false);
  }
  return s;
}

export function setDutyMode(s: GameState, k: DutyKind, m: DutyMode): GameState {
  return { ...s, duties: { ...s.duties, modes: { ...s.duties?.modes, [k]: m } } };
}
