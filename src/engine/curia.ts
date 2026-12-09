import { popeLeaning } from './pope';
import { religiousWeek } from './religiousFx';
import { lawFx } from './synod';
import { archbishopFx } from './archbishopEffects';
import type { Cleric, GameState } from '../types';
import { DEFAULT_CURIA, LAY_CANDIDATES, OFFICES, type CuriaOffice, type LayPerson } from '../data/clergy/curia';
import { toYMD } from './calendar/dates';
import { isPriest, parishRef, roleLabel, titleOf } from './clergy';
import { addLog, clamp } from './log';

// The curia: who holds each office, whether he or she may, and what the office does.

export const startingCuria = () => ({ ...DEFAULT_CURIA });

export type Holder = { kind: 'cleric'; cleric: Cleric } | { kind: 'lay'; person: LayPerson };

export function holderOf(state: GameState, office: CuriaOffice): Holder | undefined {
  const id = state.curia?.[office];
  if (!id) return undefined;
  const cleric = state.clergy.find((c) => c.id === id && c.status === 'active');
  if (cleric) return { kind: 'cleric', cleric };
  const person = LAY_CANDIDATES.find((p) => p.id === id);
  return person ? { kind: 'lay', person } : undefined;
}

export const holderName = (h: Holder) => (h.kind === 'cleric' ? titleOf(h.cleric) : `${h.person.name}, ${h.person.credentials}`);
const skill = (h: Holder | undefined, k: 'administration' | 'finance') =>
  !h ? 0 : h.kind === 'lay' ? h.person[k] : k === 'finance' ? h.cleric.skills.administration : h.cleric.skills.administration;

/** Whether someone may hold an office, and why not. */
export function eligible(state: GameState, office: CuriaOffice, id: string): string | null {
  const info = OFFICES.find((o) => o.id === office)!;
  const lay = LAY_CANDIDATES.find((p) => p.id === id);
  if (lay) {
    if (!info.lay) return 'This office is for a priest.';
    return null;
  }
  const c = state.clergy.find((x) => x.id === id);
  if (!c || c.status !== 'active') return 'He is not in active ministry.';
  const age = toYMD(state.weekStart).year - c.born;
  const degree = c.degrees.some((d) => ['JCL', 'JCD', 'STL', 'STD'].includes(d));
  const canonist = c.degrees.some((d) => d === 'JCL' || d === 'JCD');
  switch (office) {
    case 'vicarGeneral':
      if (!isPriest(c)) return 'The Vicar General must be a priest (c. 478).';
      if (age < 30) return 'He must be at least 30 (c. 478).';
      if (!degree && c.skills.administration < 8) return 'He needs a licentiate or doctorate in canon law or theology, or to be truly expert (c. 478).';
      return null;
    case 'moderator':
    case 'vocations':
      return isPriest(c) ? null : 'This office is for a priest.';
    case 'judicialVicar':
      if (!isPriest(c)) return 'The Judicial Vicar must be a priest (c. 1420).';
      if (age < 30) return 'He must be at least 30 (c. 1420).';
      if (!canonist) return 'He needs a doctorate or licentiate in canon law (c. 1420).';
      if (state.curia?.vicarGeneral === id) return 'Ordinarily he is not the Vicar General (c. 1420 §1).';
      return null;
    default:
      return null;
  }
}

/** How well someone suits an office, 0-10: what the office needs most. */
export function suitability(state: GameState, office: CuriaOffice, id: string): number {
  const lay = LAY_CANDIDATES.find((p) => p.id === id);
  const c = state.clergy.find((x) => x.id === id);
  const admin = lay ? lay.administration : c?.skills.administration ?? 0;
  const degrees = lay ? [lay.credentials] : c?.degrees ?? [];
  const canonist = degrees.some((d) => d === 'JCL' || d === 'JCD');
  const graduate = degrees.some((d) => ['JCL', 'JCD', 'STL', 'STD'].includes(d));
  const year = toYMD(state.weekStart).year;
  const years = c ? year - c.ordained : 0;
  let v = 0;
  switch (office) {
    case 'vicarGeneral':
      v = admin * 0.55 + (c?.skills.pastoral ?? 0) * 0.2 + (graduate ? 1.5 : 0) + (years >= 15 ? 1 : 0);
      break;
    case 'moderator':
      v = admin * 0.9 + (graduate ? 0.5 : 0) + (c?.traits.includes('builder') ? 0.5 : 0);
      break;
    case 'judicialVicar':
      v = (canonist ? 4 : 0) + admin * 0.4 + (degrees.includes('JCD') ? 1 : 0) + (c?.traits.includes('scholar') ? 1 : 0);
      break;
    case 'chancellor':
      v = admin * 0.8 + (canonist ? 2 : 0);
      break;
    case 'financeOfficer':
      v = lay ? lay.finance * 0.8 + lay.administration * 0.2 : admin * 0.7 - (c?.traits.includes('finances') ? 2 : 0);
      break;
    case 'consecratedLife':
      v = admin * 0.5 + (lay?.sister ? 3 : 0) + (c?.kind === 'religious' ? 2.5 : 0) + (c ? c.skills.pastoral * 0.3 : 1);
      break;
    case 'vocations':
      v = c ? c.skills.pastoral * 0.4 + c.skills.preaching * 0.3 + (c.traits.includes('youth') ? 2.5 : 0) + (year - c.born < 45 ? 1 : 0) : 0;
      break;
  }
  if (c?.traits.includes('abrasive')) v -= 1;
  return Math.round(clamp(v, 0, 10) * 10) / 10;
}

export interface Candidate {
  id: string;
  name: string;
  lay: boolean;
  blocked: string | null;
  suitability: number;
  /** What he or she does now. */
  now: string[];
  /** What naming him or her here would do. */
  effect: string | null;
  /** Holds this office already. */
  current: boolean;
}

const officeLabel = (o: CuriaOffice) => OFFICES.find((x) => x.id === o)!.label;

/** Every person who could be named, best first, with what they do now and what the appointment would change. */
export function candidates(state: GameState, office: CuriaOffice): Candidate[] {
  const clergy: Candidate[] = state.clergy.filter((c) => c.status === 'active').map((c) => {
    const held = officesOf(state, c.id).filter((o) => o !== office);
    const parish = parishRef(state.parishes.find((p) => p.id === c.assignment.parishId)?.name);
    const pastor = c.assignment.role === 'pastor' || c.assignment.role === 'rector';
    const effects: string[] = [];
    if (held.length) effects.push(`A priest may hold several offices: he keeps ${held.map(officeLabel).join(' and ')}.`);
    if (pastor) effects.push(`He stays pastor of ${parish}, with less time for the parish.`);
    return {
      id: c.id, name: titleOf(c), lay: false, blocked: eligible(state, office, c.id), suitability: suitability(state, office, c.id),
      now: [roleLabel(c, state.parishes), ...held.map(officeLabel)], effect: effects.join(' ') || null, current: state.curia?.[office] === c.id,
    };
  });
  const lay: Candidate[] = OFFICES.find((o) => o.id === office)!.lay
    ? LAY_CANDIDATES.map((p) => {
        const held = (Object.keys(state.curia ?? {}) as CuriaOffice[]).filter((k) => state.curia?.[k] === p.id && k !== office);
        return {
          id: p.id, name: `${p.name}, ${p.credentials}`, lay: true, blocked: null, suitability: suitability(state, office, p.id),
          now: state.curia?.[office] === p.id ? [officeLabel(office), ...held.map(officeLabel)] : held.length ? held.map(officeLabel) : [`Not on staff (${'$'}${p.salary.toLocaleString('en-US')} a week if named)`],
          effect: held.length ? `A lay officer holds one office at a time: this leaves ${held.map(officeLabel).join(' and ')} vacant.` : null,
          current: state.curia?.[office] === p.id,
        };
      })
    : [];
  const all = [...clergy, ...lay];
  return [...all.filter((c) => !c.blocked).sort((a, b) => b.suitability - a.suitability), ...all.filter((c) => c.blocked)];
}

export function appoint(state: GameState, office: CuriaOffice, id: string | null): GameState {
  const info = OFFICES.find((o) => o.id === office);
  if (!info) return state;
  if (id && eligible(state, office, id)) return state;
  // A lay person serves in one office at a time.
  const curia = { ...state.curia };
  if (id && LAY_CANDIDATES.some((p) => p.id === id)) {
    for (const k of Object.keys(curia) as CuriaOffice[]) if (curia[k] === id) delete curia[k];
  }
  if (id) curia[office] = id;
  else delete curia[office];
  const s = { ...state, curia };
  const h = id ? holderOf(s, office) : undefined;
  return addLog(s, h ? `You name ${holderName(h)} ${info.label}.${office === 'financeOfficer' ? ' You hear the College of Consultors and the Finance Council first, as c. 494 requires; the term is five years.' : ''}` : `The office of ${info.label} is left vacant.`);
}

/** How many decisions you can make each week: two with a capable Vicar General. */
export function decisionsPerWeek(state: GameState): number {
  // In Rome (11b), no decisions of the week at home.
  if (state.rome?.away && state.weekStart < state.rome.away.until) return 0;
  // A coadjutor, your vicar general, is another pair of hands (11d).
  if (state.myResignation?.coadjutor?.here) return 2;
  return skill(holderOf(state, 'vicarGeneral'), 'administration') >= 6 ? 2 : 1;
}

/** Multiplier on the chancery's weekly overhead, from the Moderator. */
export function overheadFactor(state: GameState): number {
  // A reforming Pope makes every chancery leaner (11c).
  if (popeLeaning(state) === 'reformer') return overheadInner(state) * 0.95;
  return overheadInner(state);
}
function overheadInner(state: GameState): number {
  const a = skill(holderOf(state, 'moderator'), 'administration');
  return a ? 1 - (a - 5) * 0.05 : 1.05;
}

/** Multiplier on all expenses, from the Finance Officer. */
export function expenseFactor(state: GameState): number {
  const f = skill(holderOf(state, 'financeOfficer'), 'finance');
  return f ? 1 - (f - 5) * 0.012 : 1.03;
}

/** Added to the endowment's yearly return, from the Finance Officer. */
export function endowmentBonus(state: GameState): number {
  const f = skill(holderOf(state, 'financeOfficer'), 'finance');
  return f >= 8 ? 0.005 : 0;
}

/** Weeks saved on petitions to the Holy See, from the Chancellor. */
export function petitionWeeksSaved(state: GameState): number {
  // The Chancellor's work, and your own standing in Rome (5g-3).
  return (skill(holderOf(state, 'chancellor'), 'administration') >= 7 ? 2 : holderOf(state, 'chancellor') ? 1 : 0) + archbishopFx(state).petitionWeeks;
}

/** Weekly change to Engagement from the tribunal. */
export function tribunalEngagement(state: GameState): number {
  return holderOf(state, 'judicialVicar') ? 0.003 : -0.003;
}

/** Multiplier on vocation inquiries, from the Vocations Director. */
export function vocationsFactor(state: GameState): number {
  const h = holderOf(state, 'vocations');
  // A former seminary rector draws vocations himself (5g-3).
  // ... and the archdiocese's laws: adoration, a youth office (9e).
  const rector = (state.archbishop?.background === 'rector' ? 1.15 : 1) * lawFx(state).vocations * religiousWeek(state).vocations;
  if (!h || h.kind !== 'cleric') return rector;
  return (1.2 + (h.cleric.skills.pastoral - 5) * 0.05 + (h.cleric.traits.includes('youth') ? 0.3 : 0)) * rector;
}

/** Lay salaries paid each week. */
export function curiaSalaries(state: GameState): number {
  return (Object.keys(state.curia ?? {}) as CuriaOffice[]).reduce((sum, k) => {
    const h = holderOf(state, k);
    return sum + (h?.kind === 'lay' ? h.person.salary : 0);
  }, 0);
}

/** The offices a cleric holds. */
export function officesOf(state: GameState, id: string): CuriaOffice[] {
  return (Object.keys(state.curia ?? {}) as CuriaOffice[]).filter((k) => state.curia?.[k] === id);
}
