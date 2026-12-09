import type { Cleric, GameState } from '../types';
import { isPriest, titleOf } from './clergy';
import { addLog } from './log';
import { FINANCE_CANDIDATES, type CouncilLay } from '../data/councils';

// The councils of the archdiocese (9a). The Finance Council (c. 492), the Presbyteral Council (c. 495-501), the College
// of Consultors (c. 502), and, if you choose, the Pastoral Council (c. 511-514). Where the law asks for their consent,
// their vote binds you (c. 127 §1); where it asks only for their counsel, you must hear them and may decide otherwise
// (c. 127 §2). Votes are by absolute majority (c. 119). Each member votes by his caution and his independence: a
// deferential council passes what you bring, bad deals included; an independent one refuses imprudent proposals, and
// sometimes good ones, but benefactors trust its oversight.

export type Body = 'finance' | 'presbyteral' | 'consultors';
export type Seat = 'office' | 'elected' | 'appointed';

export interface Councils {
  finance: string[];
  presbyteral: { id: string; seat: Seat }[];
  consultors: string[];
  /** A Pastoral Council has been established (c. 511: "to the extent pastoral circumstances suggest"). */
  pastoral?: boolean;
}

export const FINANCE_MIN = 3;
export const FINANCE_MAX = 7;
export const CONSULTORS_MIN = 6;
export const CONSULTORS_MAX = 12;

export const BODY_NAMES: Record<Body, string> = { finance: 'Finance Council', presbyteral: 'Presbyteral Council', consultors: 'College of Consultors' };

const activePriest = (s: GameState, id: string) => {
  const c = s.clergy.find((x) => x.id === id);
  return c && c.status === 'active' && isPriest(c) ? c : undefined;
};

/** How the priests esteem a brother, for their elections. */
function esteem(c: Cleric): number {
  return c.skills.pastoral + c.skills.preaching + Math.min(4, (2026 - c.ordained) / 6) + c.morale / 25 - (c.traits.includes('abrasive') ? 3 : 0);
}

/** The size of the Presbyteral Council: about two-thirds of the active priests, from six to nine. */
export function presbyteralSize(s: GameState): number {
  const priests = s.clergy.filter((c) => c.status === 'active' && isPriest(c)).length;
  return Math.max(Math.min(6, priests), Math.min(9, Math.round(priests * 0.7)));
}

/**
 * The councils as they stand: members who have died, retired, or left are gone; the Vicar General sits by office; and
 * the priests fill their elected seats themselves (c. 499: about half are freely elected by the priests).
 */
export function councilsOf(s: GameState): Councils {
  const raw: Councils = s.councils ?? defaultCouncils(s);
  const vg = s.curia?.vicarGeneral && activePriest(s, s.curia.vicarGeneral) ? s.curia.vicarGeneral : undefined;
  let presbyteral = raw.presbyteral.filter((m) => activePriest(s, m.id) && m.seat !== 'office');
  if (vg) presbyteral = [{ id: vg, seat: 'office' as Seat }, ...presbyteral.filter((m) => m.id !== vg)];
  const elect = Math.ceil(presbyteralSize(s) / 2);
  if (raw.presbyteral.length || s.councils === undefined) {
    const candidates = s.clergy.filter((c) => c.status === 'active' && isPriest(c) && !presbyteral.some((m) => m.id === c.id)).sort((a, b) => esteem(b) - esteem(a));
    while (presbyteral.filter((m) => m.seat === 'elected').length < elect && candidates.length) presbyteral.push({ id: candidates.shift()!.id, seat: 'elected' });
  }
  return {
    finance: raw.finance.filter((id) => FINANCE_CANDIDATES.some((p) => p.id === id)),
    presbyteral,
    consultors: raw.consultors.filter((id) => presbyteral.some((m) => m.id === id)),
    pastoral: raw.pastoral,
  };
}

/** The councils of a see when you arrive: your predecessor's appointments, and the priests' elected members. */
export function defaultCouncils(s: GameState): Councils {
  const size = presbyteralSize(s);
  const vg = s.curia?.vicarGeneral && activePriest(s, s.curia.vicarGeneral) ? s.curia.vicarGeneral : undefined;
  const priests = s.clergy.filter((c) => c.status === 'active' && isPriest(c) && c.id !== vg).sort((a, b) => esteem(b) - esteem(a));
  const elect = Math.ceil(size / 2);
  const presbyteral: Councils['presbyteral'] = [
    ...(vg ? [{ id: vg, seat: 'office' as Seat }] : []),
    ...priests.slice(0, elect).map((c) => ({ id: c.id, seat: 'elected' as Seat })),
  ];
  for (const c of priests.slice(elect)) {
    if (presbyteral.length >= size) break;
    presbyteral.push({ id: c.id, seat: 'appointed' });
  }
  return {
    finance: FINANCE_CANDIDATES.filter((p) => p.starting).map((p) => p.id),
    presbyteral,
    consultors: presbyteral.slice(0, CONSULTORS_MAX).map((m) => m.id),
    pastoral: false,
  };
}

export const emptyCouncils = (): Councils => ({ finance: [], presbyteral: [], consultors: [], pastoral: false });

export interface Leaning {
  name: string;
  /** -1 bold (ready to spend and build) to +1 cautious. */
  caution: number;
  /** 0 deferential to the Archbishop to 1 independent. */
  independence: number;
  /** Whether you know how he leans: lay members you interviewed; priests once their character has shown. */
  known: boolean;
  about: string;
}

export function leaningOf(s: GameState, id: string, seat?: Seat): Leaning {
  const lay = FINANCE_CANDIDATES.find((p) => p.id === id);
  if (lay) return { name: `${lay.name}, ${lay.credentials}`, caution: lay.caution, independence: lay.independence, known: true, about: lay.about };
  const c = s.clergy.find((x) => x.id === id);
  if (!c) return { name: id, caution: 0, independence: 0.5, known: false, about: '' };
  const t = (x: string) => c.traits.includes(x);
  const caution = (t('builder') ? -0.5 : 0) + (t('workaholic') ? -0.2 : 0) + (t('scholar') ? 0.25 : 0) + (t('finances') ? 0.3 : 0) + (t('traditional') ? 0.15 : 0) + (c.skills.administration >= 8 ? 0.15 : 0);
  const independence = Math.min(1, Math.max(0, 0.35 + (t('abrasive') ? 0.4 : 0) + (t('scholar') ? 0.15 : 0) + (c.morale < 50 ? 0.2 : 0) + (seat === 'elected' ? 0.15 : seat === 'appointed' ? -0.1 : 0)));
  const known = c.known.length > 0;
  return { name: titleOf(c), caution: Math.max(-1, Math.min(1, caution)), independence, known, about: '' };
}

export const cautionLabel = (x: number) => (x <= -0.3 ? 'bold' : x >= 0.3 ? 'cautious' : 'measured');
export const independenceLabel = (x: number) => (x >= 0.6 ? 'independent' : x <= 0.3 ? 'deferential' : 'his own man at times');

/** A fixed jitter per member and proposal, so the same question always gets the same answer. */
function jitter(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000 - 0.5;
}

export interface Vote { body: Body; yes: string[]; no: string[]; constituted: boolean; passed: boolean }
export interface Outcome { passed: boolean; votes: Vote[]; summary: string }

/** Members of a body, with the seats of the presbyteral council (for leanings). */
function membersOf(c: Councils, body: Body): { id: string; seat?: Seat }[] {
  if (body === 'finance') return c.finance.map((id) => ({ id }));
  if (body === 'presbyteral') return c.presbyteral;
  return c.consultors.map((id) => ({ id, seat: c.presbyteral.find((m) => m.id === id)?.seat }));
}

/** Whether a body can act: the Finance Council needs three members (c. 492 §1), the College of Consultors six (c. 502 §1). */
export function constituted(c: Councils, body: Body): boolean {
  if (body === 'finance') return c.finance.length >= FINANCE_MIN;
  if (body === 'consultors') return c.consultors.length >= CONSULTORS_MIN;
  return c.presbyteral.length >= 3;
}

/**
 * Asks the bodies for their consent to a proposal of a given imprudence (0 sound to 1 reckless). Each body decides by
 * absolute majority; the proposal passes only if every body consents.
 */
export function seekConsent(s: GameState, key: string, risk: number, bodies: Body[] = ['finance', 'consultors']): Outcome {
  const c = councilsOf(s);
  const votes: Vote[] = bodies.map((body) => {
    const ok = constituted(c, body);
    const yes: string[] = [];
    const no: string[] = [];
    for (const m of membersOf(c, body)) {
      const l = leaningOf(s, m.id, m.seat);
      // A deferential member follows the Archbishop, though not into ruin; an independent one follows his own judgment
      // of the risk, which a bold man tolerates more than a cautious one.
      const tolerance = 0.55 - 0.3 * l.caution;
      const score = (1 - l.independence) * (0.85 - 1.5 * Math.max(0, risk - 0.7)) + l.independence * (0.5 + tolerance - risk) + jitter(`${key}:${m.id}`) * (0.1 + 0.2 * l.independence);
      (score > 0.5 ? yes : no).push(m.id);
    }
    return { body, yes, no, constituted: ok, passed: ok && yes.length > (yes.length + no.length) / 2 };
  });
  const passed = votes.every((v) => v.passed);
  const summary = votes
    .map((v) => (v.constituted ? `${BODY_NAMES[v.body]} ${v.yes.length}–${v.no.length}` : `the ${BODY_NAMES[v.body]} is not constituted`))
    .join('; ');
  return { passed, votes, summary };
}

/** The imprudence of spending `cost` against what can be had: 0 when well within means, 1 when far beyond. */
export const riskOf = (cost: number, means: number) => Math.max(0, Math.min(1, (cost / Math.max(1, means) - 0.6) / 0.9));

/** Benefactors trust a Finance Council that does its job: up to ±5% on what a campaign raises. */
export function trustFactor(s: GameState): number {
  const c = councilsOf(s);
  if (!constituted(c, 'finance')) return 0.93;
  const avg = c.finance.reduce((n, id) => n + leaningOf(s, id).independence, 0) / c.finance.length;
  return 0.95 + avg * 0.1;
}

/** The Pastoral Council's week: the laity heard draw closer; without one, they feel unheard. */
export function pastoralDrift(s: GameState): number {
  return councilsOf(s).pastoral ? 0.03 : -0.01;
}

/** Extra weeks for a public question (a sale, a merger) when the Pastoral Council is heard first. */
export const pastoralDelay = (s: GameState) => (councilsOf(s).pastoral ? 2 : 0);

// ---- Your changes ----

const withCouncils = (s: GameState, c: Councils): GameState => ({ ...s, councils: c });

export function addMember(s: GameState, body: Body, id: string): GameState {
  const c = councilsOf(s);
  if (body === 'finance') {
    const p = FINANCE_CANDIDATES.find((x) => x.id === id);
    if (!p || c.finance.includes(id) || c.finance.length >= FINANCE_MAX) return s;
    return addLog(withCouncils(s, { ...c, finance: [...c.finance, id] }), `You appoint ${p.name} to the Finance Council for five years (c. 492).`);
  }
  if (body === 'presbyteral') {
    const p = activePriest(s, id);
    if (!p || c.presbyteral.some((m) => m.id === id) || c.presbyteral.length >= presbyteralSize(s) + 2) return s;
    return addLog(withCouncils(s, { ...c, presbyteral: [...c.presbyteral, { id, seat: 'appointed' }] }), `You appoint ${titleOf(p)} to the Presbyteral Council (c. 497).`);
  }
  if (!c.presbyteral.some((m) => m.id === id) || c.consultors.includes(id) || c.consultors.length >= CONSULTORS_MAX) return s;
  return addLog(withCouncils(s, { ...c, consultors: [...c.consultors, id] }), `You name ${leaningOf(s, id).name} to the College of Consultors (c. 502).`);
}

/** Removes a member you appointed. Elected members serve out their term; the Vicar General sits by office. */
export function removeMember(s: GameState, body: Body, id: string): GameState {
  const c = councilsOf(s);
  if (body === 'finance') return withCouncils(s, { ...c, finance: c.finance.filter((x) => x !== id) });
  if (body === 'presbyteral') {
    const m = c.presbyteral.find((x) => x.id === id);
    if (!m || m.seat !== 'appointed') return s;
    return withCouncils(s, { ...c, presbyteral: c.presbyteral.filter((x) => x.id !== id), consultors: c.consultors.filter((x) => x !== id) });
  }
  return withCouncils(s, { ...c, consultors: c.consultors.filter((x) => x !== id) });
}

export function setPastoral(s: GameState, on: boolean): GameState {
  const c = councilsOf(s);
  if (!!c.pastoral === on) return s;
  return addLog(
    withCouncils(s, { ...c, pastoral: on }),
    on
      ? 'You establish a Pastoral Council of lay people, religious, and clergy from every parish, to study and advise on the pastoral life of the archdiocese (c. 511-512).'
      : 'You dissolve the Pastoral Council. Decisions will be quieter, and quicker.',
  );
}

/** The priests elect their members of a new Presbyteral Council (c. 499); the Vicar General sits by office. */
export function holdElection(s: GameState): GameState {
  const c = councilsOf(s);
  if (c.presbyteral.length) return s;
  const presbyteral = defaultCouncils(s).presbyteral.filter((m) => m.seat !== 'appointed');
  const names = presbyteral.filter((m) => m.seat === 'elected').map((m) => leaningOf(s, m.id).name);
  return addLog(withCouncils(s, { ...c, presbyteral }), `The priests elect their members of the Presbyteral Council: ${names.join(', ')}. Appoint the rest, and name the College of Consultors from among them.`);
}

/** Fills the councils for a new Archbishop who staffs everything himself: the usual appointments and the priests' elections. */
export function constituteAll(s: GameState): GameState {
  const c = councilsOf(s);
  const d = defaultCouncils(s);
  const finance = c.finance.length >= FINANCE_MIN ? c.finance : [...new Set([...c.finance, ...d.finance])].slice(0, 5);
  const presbyteral = c.presbyteral.length >= 3 ? c.presbyteral : d.presbyteral;
  const consultors = c.consultors.length >= CONSULTORS_MIN ? c.consultors : presbyteral.slice(0, CONSULTORS_MAX).map((m) => m.id);
  return withCouncils(s, { ...c, finance, presbyteral, consultors });
}

export type { CouncilLay };
