import type { Appearance, Archbishop, GameState, HabitInfo } from '../types';
import {
  AGE_MAX, AGE_MIN, BACKGROUNDS, BIRTHPLACES, BISHOP_SEMINARIES, BISHOP_SKILLS, BISHOP_TRAITS, DEFAULT_LOOK, DEGREES, MOTTOS, ORDERS, PATRONS,
  pointsForAge, SKILL_MAX, SKILL_MIN, stepCost, type BishopSkill, type Skills6,
} from '../data/archbishop';
import { APPEARANCE } from '../data/vestments/options';
import { dn, toYMD } from './calendar/dates';
import { addLog, clamp } from './log';
import { isPriest } from './clergy';

// You, the Archbishop (5g): building him, and what follows from it.

export const INSTALLED = 2025;

export const backgroundOf = (a: Archbishop) => BACKGROUNDS.find((b) => b.id === a.background) ?? BACKGROUNDS[0];
export const orderOf = (a: Archbishop) => ORDERS.find((o) => o.id === a.order);
export const patronOf = (a: Archbishop) => PATRONS.find((p) => p.id === a.patron);

export function defaultArchbishop(): Archbishop {
  const bg = BACKGROUNDS[0];
  return {
    given: 'Thomas', surname: 'Callahan', born: INSTALLED - 58, birthplace: 'boston', seminary: 'nac', degrees: ['STL'], background: bg.id,
    skills: { ...bg.skills }, traits: ['shepherd', 'impatient'], patron: 'thomas', motto: 'Fiat voluntas tua', installed: INSTALLED,
  };
}

/** His age in a given year. */
export const ageIn = (a: Archbishop, year: number) => year - a.born;

/** Points to spend: by his age when installed, plus any test-mode extras. */
export const budget = (a: Archbishop) => pointsForAge(ageIn(a, a.installed)) + (a.bonusPoints ?? 0);

/** What his skills and degrees have cost, against his background's starting skills; lowering a skill gives points back. */
export function spent(a: Archbishop): number {
  const base = backgroundOf(a).skills;
  let n = 0;
  for (const { id } of BISHOP_SKILLS) {
    for (let v = base[id] + 1; v <= a.skills[id]; v++) n += stepCost(v);
    for (let v = a.skills[id]; v < base[id]; v++) n -= stepCost(v + 1);
  }
  for (const d of a.degrees) n += DEGREES.find((x) => x.id === d)?.cost ?? 0;
  return n;
}

/** His skills with the bonuses of his seminary and degrees, at most 10. */
export function effectiveSkills(a: Archbishop): Skills6 {
  const out = { ...a.skills };
  const add = (b?: Partial<Skills6>) => {
    for (const [k, v] of Object.entries(b ?? {})) out[k as BishopSkill] = Math.min(SKILL_MAX, out[k as BishopSkill] + (v ?? 0));
  };
  add(BISHOP_SEMINARIES.find((s) => s.id === a.seminary)?.bonus);
  for (const d of a.degrees) add(DEGREES.find((x) => x.id === d)?.bonus);
  // Practice in his own duties (Stage 12): +1 for every 10 points, up to +2.
  const p: Partial<Skills6> = {};
  for (const [k, v] of Object.entries(a.practice ?? {})) p[k as BishopSkill] = Math.min(2, Math.floor((v ?? 0) / 10));
  add(p);
  return out;
}

export function languagesOf(a: Archbishop): string[] {
  const set = new Set(['English', 'Latin']);
  for (const l of BIRTHPLACES.find((b) => b.id === a.birthplace)?.languages ?? []) set.add(l);
  for (const l of BISHOP_SEMINARIES.find((s) => s.id === a.seminary)?.languages ?? []) set.add(l);
  for (const l of backgroundOf(a).languages ?? []) set.add(l);
  return [...set];
}

/** Ordained a priest at 27 (29 for a religious, after his years of vows); a bishop some years before coming here. */
export function datesOf(a: Archbishop) {
  const priest = a.born + (a.order ? 29 : 27);
  const yearsBishop = backgroundOf(a).yearsBishop;
  return { priest, bishop: a.installed - yearsBishop, installed: a.installed };
}

/** The youngest he can be, for his background: a bishop at 35 or older (c. 378 §1). */
export const minAge = (a: Archbishop) => Math.max(AGE_MIN, 35 + backgroundOf(a).yearsBishop);

/** Whatever keeps him from being named: empty if all is well. */
export function problems(a: Archbishop): string[] {
  const out: string[] = [];
  const age = ageIn(a, a.installed);
  if (!a.given.trim() || !a.surname.trim()) out.push('Give him a name.');
  if (age < minAge(a)) out.push(`A bishop must be at least 35 when ordained (c. 378 §1); with ${backgroundOf(a).yearsBishop} years as a bishop, he must be at least ${minAge(a)}.`);
  if (age > AGE_MAX) out.push(`At most ${AGE_MAX}: a bishop offers his resignation at 75 (c. 401 §1).`);
  if (backgroundOf(a).religiousOnly && !a.order) out.push('Only a religious can have been provincial of his order.');
  if (spent(a) > budget(a)) out.push(`He has spent ${spent(a) - budget(a)} points more than he has.`);
  const strengths = a.traits.filter((t) => BISHOP_TRAITS.find((x) => x.id === t)?.kind === 'strength').length;
  const weak = a.traits.filter((t) => BISHOP_TRAITS.find((x) => x.id === t)?.kind === 'weakness').length;
  if (strengths < 1 || strengths > 2) out.push('Choose one or two strengths.');
  if (weak !== 1) out.push('Choose one weakness: no man is without one.');
  const sk = effectiveSkills(a);
  const sacred = a.degrees.some((d) => DEGREES.find((x) => x.id === d)?.sacred);
  if (!sacred && sk.preaching + sk.governance < 13) out.push('Without a licentiate or doctorate in Scripture, theology, or canon law, he must be truly expert in them (c. 378 §1): preaching and governance together at least 13.');
  for (const d of a.degrees) {
    const req = DEGREES.find((x) => x.id === d)?.requires;
    if (req && !a.degrees.includes(req)) out.push(`A ${d} requires the ${req} first.`);
  }
  if (!a.motto.trim()) out.push('Choose a motto.');
  return out;
}

/** "Thomas Callahan", or for a religious "Bonaventure Callahan, OFM". */
export function nameOf(a: Archbishop): string {
  const o = orderOf(a);
  return `${o && a.religiousName?.trim() ? a.religiousName.trim() : a.given} ${a.surname}${o ? `, ${o.postnominal}` : ''}`;
}

/** "The Most Reverend Thomas Callahan" */
export const styleOf = (a: Archbishop) => (a.cardinal ? `His Eminence ${a.given} Cardinal ${a.surname}` : `The Most Reverend ${nameOf(a)}`);

/** Keeps a choice within bounds; used by the creator. */
export function setSkill(a: Archbishop, k: BishopSkill, v: number): Archbishop {
  return { ...a, skills: { ...a.skills, [k]: clamp(Math.round(v), SKILL_MIN, SKILL_MAX) } };
}

/** A new background resets the skills to its own. */
export function setBackground(a: Archbishop, id: string): Archbishop {
  const bg = BACKGROUNDS.find((b) => b.id === id);
  if (!bg) return a;
  const age = Math.max(ageIn(a, a.installed), 35 + bg.yearsBishop);
  return { ...a, background: id, skills: { ...bg.skills }, born: a.installed - age };
}

function validLook(look?: Appearance): Appearance | undefined {
  if (!look) return undefined;
  const ok = (Object.keys(APPEARANCE) as (keyof Appearance)[]).every((k) => APPEARANCE[k].options.some((o) => o.id === look[k]));
  return ok ? look : undefined;
}

/**
 * Sets him up: at the start of a new game (with his first effects on the archdiocese), for an older save (no effects),
 * or, later, his name, motto, patron, and look only.
 */
export function setArchbishop(state: GameState, a: Archbishop, mode: 'new' | 'setup' | 'edit', look?: Appearance): GameState {
  const prev = state.archbishop;
  let next = a;
  if (mode === 'edit') {
    if (!prev) return state;
    next = { ...prev, given: a.given, surname: a.surname, religiousName: a.religiousName, patron: a.patron, motto: a.motto, choirHabit: a.choirHabit, cloakInChoir: a.cloakInChoir };
    if (!next.given.trim() || !next.surname.trim() || !next.motto.trim()) return state;
  } else if (problems(a).length) {
    return state;
  }
  const appearance = validLook(look);
  let s: GameState = {
    ...state,
    archbishop: next,
    arms: { ...state.arms, motto: next.motto },
    designs: appearance ? { ...state.designs, appearance: { ...state.designs.appearance, archbishop: appearance } } : state.designs,
  };
  if (mode === 'new') {
    const bg = backgroundOf(next);
    const from = BIRTHPLACES.find((b) => b.id === next.birthplace);
    const morale = bg.start?.clergyMorale ?? 0;
    // A son of the archdiocese has old frictions: the priest he once clashed with remembers.
    const grudge = bg.id === 'native' ? (s.clergy.find((c) => c.traits.includes('abrasive') && isPriest(c)) ?? s.clergy.find((c) => isPriest(c) && c.status === 'active' && c.id !== 'doyle'))?.id : undefined;
    s = {
      ...s,
      clergy: s.clergy.map((c) => (isPriest(c) && c.status === 'active' ? { ...c, morale: clamp(c.morale + morale + (c.id === grudge ? -12 : 0), 0, 100) } : c)),
      resources: {
        ...s.resources,
        faith: clamp(s.resources.faith + (bg.start?.faith ?? 0), 0, 100),
        engagement: clamp(s.resources.engagement + (bg.start?.engagement ?? 0) + (from?.start?.engagement ?? 0), 0, 100),
      },
      log: s.log.map((e) => (e.id === 0 ? { ...e, text: `${styleOf(next)} is installed as Archbishop of ${s.archdioceseName.replace(/^Archdiocese of /, '')}. His motto: ${next.motto}. The new year, 2026, begins this week with the Solemnity of Mary, the Holy Mother of God.` } : e)),
    };
  } else if (mode === 'setup') {
    s = addLog(s, `You are ${styleOf(next)}, Archbishop of ${s.archdioceseName.replace(/^Archdiocese of /, '')}. Motto: ${next.motto}.`);
  }
  return s;
}

/** Each week: his patron's feast is his name day. */
export function advanceArchbishop(state: GameState): GameState {
  const a = state.archbishop;
  const p = a && patronOf(a);
  if (!p) return state;
  const year = toYMD(state.weekStart).year;
  const day = dn(year, p.month, p.day);
  if (day < state.weekStart || day > state.weekStart + 6) return state;
  const s = { ...state, clergy: state.clergy.map((c) => (isPriest(c) && c.status !== 'retired' ? { ...c, morale: clamp(c.morale + 1, 0, 100) } : c)) };
  return addLog(s, `The feast of ${p.name}, your patron: your name day. Your priests send their greetings, and some come to dinner.`, 'good');
}

/** His habit, if he is a religious whose order wears one: for the vestments and his portrait. In choir, his order's cloak too. */
export function habitInfo(state: GameState, rite?: string): HabitInfo | undefined {
  const a = state.archbishop;
  const o = a && orderOf(a);
  if (!a || !o?.habit) return undefined;
  return { color: o.habit, label: o.habitLabel, order: o.postnominal, belt: o.belt, scapular: o.scapular, scapularColor: o.scapularColor, choir: a.choirHabit ?? true, cloak: rite === 'choir' && (a.choirHabit ?? true) && (a.cloakInChoir ?? true) ? o.cloak?.color : undefined, cloakHood: o.cloak?.hood, capuce: o.capuce };
}

export { DEFAULT_LOOK, MOTTOS };
