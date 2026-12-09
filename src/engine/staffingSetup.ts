import { hireAllDirectors } from './institutions';
import type { Appearance, Cleric, ClericKind, ClericRole, GameState, Parish } from '../types';
import { candidates, appoint } from './curia';
import { OFFICES, type CuriaOffice } from '../data/clergy/curia';
import { isPriest, titleOf } from './clergy';
import { addLog } from './log';
import { constituteAll } from './councils';

// "Nobody in office": a third way to begin (Dec 2026). Before the first week, every church and every office of the
// curia is vacant. You staff them from the archdiocese's own clergy, the priests offered to you, and men you create;
// or let the game fill what you leave. Each church needs a pastor (or the cathedral its rector) before you begin
// (c. 515 §1, c. 519; a pastor must be a priest, c. 521 §1).

const YEAR = 2026;

const look = (skin: string, hair: string, hairStyle: string, beard = 'none', glasses = 'none'): Appearance => ({ skin, hair, hairStyle, beard, glasses });

function person(id: string, name: string, kind: ClericKind, age: number, ordainedAt: number, skills: [number, number, number, number],
  languages: string[], appearance: Appearance, traits: string[], extra: Partial<Cleric>): Cleric {
  const [preaching, administration, pastoral, liturgy] = skills;
  return {
    id, name, kind, status: 'active', born: YEAR - age, ordained: YEAR - age + ordainedAt,
    skills: { preaching, administration, pastoral, liturgy }, languages, degrees: [], health: 88, morale: 72,
    traits, known: [], appearance, assignment: { role: 'none', since: YEAR }, history: [], ...extra,
  };
}

/** Clergy offered to a new Archbishop who staffs everything himself, besides the archdiocese's own. Fictional people. */
export const OFFERED_CLERGY: Cleric[] = [
  person('ferraro', 'Marco Ferraro', 'diocesan', 45, 28, [6, 8, 6, 7], ['English', 'Italian', 'Latin'], look('light', 'brown', 'parted', 'none', 'rect'), ['scholar'], {
    degrees: ['JCL'], known: ['scholar'], history: [{ year: 2009, text: 'Ordained a priest' }, { year: 2025, text: 'Licentiate in canon law, Rome; home and awaiting an assignment' }],
  }),
  person('burke', 'Aquinas Burke', 'religious', 52, 30, [9, 6, 6, 8], ['English', 'Latin'], look('fair', 'gray', 'receding', 'none', 'round'), ['devout'], {
    community: 'Order of Preachers (Dominicans)', postnominal: 'OP', known: ['devout'],
    history: [{ year: 2004, text: 'Ordained a priest for the Dominicans' }, { year: 2025, text: 'Offered by his provincial to serve in the archdiocese' }],
  }),
  person('osei', 'Kwame Osei', 'extern', 37, 29, [8, 5, 8, 6], ['English', 'Twi', 'French'], look('dark', 'black', 'short', 'short'), ['youth'], {
    community: 'a diocese in Ghana', agreementUntil: 2031, history: [{ year: 2018, text: 'Ordained a priest in Ghana' }, { year: 2025, text: 'Lent by his bishop for five years' }],
  }),
  person('lopez', 'Ricardo López', 'permanent-deacon', 55, 47, [6, 7, 7, 6], ['English', 'Spanish'], look('olive', 'gray', 'short', 'short', 'rect'), ['charity'], {
    wife: 'Elena', known: ['charity'], history: [{ year: 2018, text: 'Ordained a permanent deacon, with his wife Elena’s consent' }],
  }),
];

/** Everyone in active ministry stands down from his post; the retired keep their homes. */
export function vacateAll(clergy: Cleric[]): Cleric[] {
  return [
    ...clergy.map((c) => (c.status === 'active' ? { ...c, assignment: { role: 'none' as ClericRole, since: YEAR } } : c)),
    ...OFFERED_CLERGY.map((c) => ({ ...c, history: [...c.history] })),
  ];
}

/** The head of a church: its rector (the cathedral) or pastor. */
export const headRole = (p: Parish): ClericRole => (p.id === 'cathedral' ? 'rector' : 'pastor');

export const isDeacon = (c: Cleric) => c.kind === 'permanent-deacon' || c.kind === 'transitional-deacon';

export function headOf(state: GameState, p: Parish): Cleric | undefined {
  return state.clergy.find((c) => c.status === 'active' && c.assignment.parishId === p.id && c.assignment.role === headRole(p));
}

/** Churches still without a pastor or rector. */
export function vacantChurches(state: GameState): Parish[] {
  return state.parishes.filter((p) => !headOf(state, p));
}

/** Why he can't take this post, or null. */
export function postProblem(c: Cleric, role: ClericRole): string | null {
  if (c.status !== 'active') return 'He is not in active ministry.';
  if ((role === 'pastor' || role === 'rector' || role === 'vicar') && !isPriest(c)) return 'Only a priest can be pastor, rector, or parochial vicar (c. 521 §1, c. 546).';
  if (role === 'deacon' && !isDeacon(c)) return 'This post is for a deacon.';
  return null;
}

/** Puts him in a post during setup, at once. A church's head is replaced if there was one; vicars and deacons add up. */
export function setPost(state: GameState, clericId: string, parishId: string | undefined, role: ClericRole): GameState {
  const c = state.clergy.find((x) => x.id === clericId);
  if (!c) return state;
  if (role !== 'none' && postProblem(c, role)) return state;
  const clergy = state.clergy.map((x) => {
    if (x.id === clericId) return { ...x, assignment: { parishId: role === 'none' ? undefined : parishId, role, since: YEAR } };
    // The one he replaces stands down.
    if ((role === 'pastor' || role === 'rector') && x.assignment.parishId === parishId && x.assignment.role === role) {
      return { ...x, assignment: { role: 'none' as ClericRole, since: YEAR } };
    }
    return x;
  });
  return { ...state, clergy };
}

export interface NewClericSpec {
  name: string;
  kind: 'diocesan' | 'religious' | 'extern' | 'permanent-deacon';
  age: number;
  skills: { preaching: number; administration: number; pastoral: number; liturgy: number };
  languages: string[];
  traits: string[];
  degree?: string;
  community?: string;
  wife?: string;
  appearance: Appearance;
}

/** Skill points to share among the four skills of a man you create: about what the archdiocese's priests have. */
export const SKILL_POINTS = 27;

export function specProblems(s: NewClericSpec): string[] {
  const out: string[] = [];
  if (s.name.trim().split(/\s+/).length < 2) out.push('Give him a given name and a surname.');
  const total = Object.values(s.skills).reduce((a, b) => a + b, 0);
  if (total > SKILL_POINTS) out.push(`Use at most ${SKILL_POINTS} skill points (${total} now).`);
  if (Object.values(s.skills).some((v) => v < 1 || v > 10)) out.push('Each skill is from 1 to 10.');
  if (s.kind === 'permanent-deacon') {
    if (s.wife && s.age < 36) out.push('A married man is ordained a permanent deacon at 35 or older (c. 1031 §2), so he is at least 36.');
    if (!s.wife && s.age < 26) out.push('An unmarried permanent deacon is ordained at 25 or older (c. 1031 §2).');
  } else if (s.age < 26) out.push('A priest is ordained at 25 or older (c. 1031 §1), so he is at least 26.');
  if (s.age > 74) out.push('At 75 a pastor offers his resignation (c. 538 §3): choose a man under 75.');
  if (s.kind === 'religious' && !s.community?.trim()) out.push('Name his religious institute.');
  if (s.traits.length > 2) out.push('Choose up to two traits.');
  return out;
}

/** Adds a man you created to the clergy. You made him, so you know his traits. */
export function createCleric(state: GameState, s: NewClericSpec): GameState {
  if (specProblems(s).length) return state;
  const deacon = s.kind === 'permanent-deacon';
  const ordainedAt = deacon ? Math.max(s.wife ? 35 : 25, Math.min(s.age - 3, 45)) : Math.max(25, Math.min(s.age - 1, 28));
  const born = YEAR - s.age;
  const id = `custom-${state.clergy.length}-${s.name.toLowerCase().replace(/[^a-z]/g, '')}`.slice(0, 40);
  const community = s.kind === 'religious' ? s.community?.trim() : s.kind === 'extern' ? s.community?.trim() || 'another diocese' : undefined;
  const c: Cleric = {
    id, name: s.name.trim(), kind: s.kind, status: 'active', born, ordained: born + ordainedAt,
    skills: { ...s.skills }, languages: s.languages.includes('English') ? s.languages : ['English', ...s.languages],
    degrees: s.degree ? [s.degree] : [], health: 88, morale: 75, traits: [...s.traits], known: [...s.traits], appearance: s.appearance,
    assignment: { role: 'none', since: YEAR },
    history: [{ year: born + ordainedAt, text: deacon ? `Ordained a permanent deacon${s.wife ? `, with his wife ${s.wife}’s consent` : ''}` : `Ordained a priest${s.kind === 'religious' ? ` for the ${community}` : ''}` }],
    ...(community ? { community } : {}),
    ...(s.kind === 'extern' ? { agreementUntil: YEAR + 5 } : {}),
    ...(deacon && s.wife ? { wife: s.wife } : {}),
  };
  return addLog({ ...state, clergy: [...state.clergy, c] }, `${titleOf(c)} joins the clergy of the archdiocese.`);
}

const free = (state: GameState) => state.clergy.filter((c) => c.status === 'active' && c.assignment.role === 'none');
const fit = (c: Cleric, p: Parish) => c.skills.pastoral + c.skills.administration + c.skills.preaching / 2 + (p.language && c.languages.includes(p.language) ? 6 : 0);

/** Fills every post you left empty: a pastor or rector for each church, then vicars where the families are many, the
 *  deacons, and the offices of the curia. What you chose is kept. */
export function fillTheRest(state: GameState): GameState {
  let s = state;
  // Heads of churches, the largest first.
  for (const p of [...s.parishes].sort((a, b) => b.families - a.families)) {
    if (headOf(s, p)) continue;
    const pick = free(s).filter(isPriest).sort((a, b) => fit(b, p) - fit(a, p))[0];
    if (pick) s = setPost(s, pick.id, p.id, headRole(p));
  }
  // Vicars: the spare priests go where the families per priest are most.
  for (;;) {
    const spare = free(s).filter(isPriest);
    if (!spare.length) break;
    const load = (p: Parish) => p.families / (1 + s.clergy.filter((c) => c.status === 'active' && c.assignment.parishId === p.id && isPriest(c)).length);
    const p = [...s.parishes].filter((x) => x.families > 0).sort((a, b) => load(b) - load(a))[0];
    if (!p) break;
    const pick = spare.sort((a, b) => fit(b, p) - fit(a, p))[0];
    s = setPost(s, pick.id, p.id, 'vicar');
  }
  // Deacons: each to the church with fewest deacons, the cathedral first.
  for (const d of free(s).filter(isDeacon)) {
    const count = (p: Parish) => s.clergy.filter((c) => c.assignment.parishId === p.id && c.assignment.role === 'deacon').length;
    const p = [...s.parishes].sort((a, b) => count(a) - count(b) || (a.id === 'cathedral' ? -1 : 1))[0];
    s = setPost(s, d.id, p.id, 'deacon');
  }
  // The curia: the most suitable eligible candidate for each vacant office.
  for (const o of OFFICES) {
    if (s.curia?.[o.id]) continue;
    // Spread the offices: someone who holds none, unless nobody else qualifies (a lay officer holds only one).
    const held = new Set(Object.values(s.curia ?? {}));
    const list = candidates(s, o.id).filter((c) => !c.blocked && !(c.lay && held.has(c.id)));
    const best = list.find((c) => !held.has(c.id)) ?? list[0];
    if (best) s = appoint(s, o.id as CuriaOffice, best.id);
  }
  // The councils: the usual appointments, and the priests elect their members.
  // The agencies' directors (9c), and the councils.
  return constituteAll(hireAllDirectors(s));
}

/** Ends setup and begins the first week; only when every church has its pastor or rector. */
export function finishSetup(state: GameState): GameState {
  if (!state.staffingSetup || vacantChurches(state).length) return state;
  const filled = OFFICES.filter((o) => state.curia?.[o.id]).length;
  const { staffingSetup: _done, ...rest } = state;
  void _done;
  return addLog(rest, `You have staffed the archdiocese yourself: every church has its pastor, and ${filled} of the ${OFFICES.length} offices of the curia are filled.`, 'good');
}
