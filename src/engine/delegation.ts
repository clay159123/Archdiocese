import { seeOf } from './province';
const provinceSeeOrder = (s: GameState, id: unknown) => seeOf(s, id)?.order ?? 50;
import { directorHolder } from './institutions';
import type { AgencyId } from '../data/institutions';
import type { GameEvent, GameState, Matter } from '../types';
import { addLog, clamp, formatMoney } from './log';
import { randomRange } from './rng';
import { decideEvent, eventDef } from './events';
import { decideMatter, MATTERS, matterName } from './clergyLife';
import { decideRetirement } from './honors';
import { decideMove } from './assignments';
import { decide as decideProject, eventFor } from './cathedralProject';
import { holderName, holderOf, type Holder } from './curia';
import { titleOf } from './clergy';
import { acceptApplicant, refuseApplicant } from './seminary';
import { accept as acceptDeacon, decline as declineDeacon } from './diaconate';
import type { CuriaOffice } from '../data/clergy/curia';

// Delegation: as a real archbishop does, you may hand whole kinds of business to your curia. "Ask me" brings each
// decision to you; "Delegate" lets the officer decide (as well as his gifts allow; with no one in the office, it comes
// to you); "Usual course" takes the ordinary choice at once. Some things are always yours: abuse allegations, penal
// decrees, the merger of parishes, what you propose to Rome; and anything above the sum you set.

export type DelegationMode = 'ask' | 'delegate' | 'auto';
export type DelegationKey = 'religious' | 'synod' | 'province' | 'tribunal' | 'schools' | 'charities' | 'cemeteries' | 'health' | 'parishes' | 'routine' | 'calendar' | 'clergy' | 'funerals' | 'retirements' | 'personnel' | 'admin' | 'cathedral' | 'applicants' | 'formation' | 'diaconate';

export const DELEGATION: { key: DelegationKey; label: string; office?: CuriaOffice; agency?: AgencyId; modes: DelegationMode[]; tip: string }[] = [
  { key: 'religious', label: 'Religious communities: disputes, families, requests for your consent, reports', office: 'consecratedLife', modes: ['ask', 'delegate', 'auto'], tip: 'Delegated: the Delegate for Consecrated Life answers as the law intends, respecting their autonomy (c. 586). Inviting an order is always yours.' },
  { key: 'synod', label: 'A diocesan synod: its agenda, when the listening sessions are done', office: 'chancellor', modes: ['ask', 'delegate'], tip: 'Delegated: the Chancellor (or the Moderator), as secretary of the synod, sets the agenda from what the faithful raised, if you have not within the month. Signing its decrees is always yours (c. 466).' },
  { key: 'province', label: 'The province: administrators for vacant sees, reports of abuses, visitations', office: 'vicarGeneral', modes: ['ask', 'delegate', 'auto'], tip: 'Delegated: the Vicar General advises and acts in your name. Usual course: the former Vicar General as administrator, a fraternal word, no visitation. The episcopal lists (c. 377) are always yours.' },
  { key: 'tribunal', label: 'The appeal tribunal: a backlog of appeals from the suffragans', office: 'judicialVicar', modes: ['ask', 'delegate', 'auto'], tip: 'Delegated: the Judicial Vicar decides. Usual course: the appeals wait.' },
  { key: 'schools', label: 'Schools: religion teachers to approve (c. 805), a school that is struggling', agency: 'schools', modes: ['ask', 'delegate', 'auto'], tip: 'Delegated: the Superintendent decides, as well as her gifts allow. Opening or closing a school by your own decision is always yours.' },
  { key: 'charities', label: 'Catholic Charities: grants with strings, disasters', agency: 'charities', modes: ['ask', 'delegate', 'auto'], tip: 'Delegated: the Executive Director decides. Usual course: decline what compromises the Church; a second collection in a disaster.' },
  { key: 'cemeteries', label: 'Cemeteries: a columbarium, neglected grounds', agency: 'cemeteries', modes: ['ask', 'delegate', 'auto'], tip: 'Delegated: the Director of Cemeteries decides.' },
  { key: 'health', label: 'Health care: hospital partnerships under the Ethical and Religious Directives', agency: 'health', modes: ['ask', 'delegate', 'auto'], tip: 'Delegated: your Delegate for Health Care decides; she will insist on the Directives.' },
  { key: 'parishes', label: 'New neighborhoods: a new parish, a mission chapel, or the nearest parish', office: 'vicarGeneral', modes: ['ask', 'delegate', 'auto'], tip: 'Delegated: the Vicar General founds a parish when a priest is free and the treasury allows, or builds a chapel. Usual course: the nearest parish takes them. Merging parishes is always yours.' },
  { key: 'routine', label: 'Routine business: loans, Mass times, gifts, letters, invitations', office: 'vicarGeneral', modes: ['ask', 'delegate', 'auto'], tip: 'The everyday business of the see.' },
  { key: 'calendar', label: 'The year’s liturgies and duties: homilies, Confirmations, visitation, jubilees', modes: ['ask', 'auto'], tip: 'These are yours to celebrate; “usual course” makes the ordinary choices for you.' },
  { key: 'clergy', label: 'Your priests’ illnesses, burnout, leave, recalls, agreements', office: 'vicarGeneral', modes: ['ask', 'delegate', 'auto'], tip: 'A request to leave the priesthood still comes to you.' },
  { key: 'funerals', label: 'Funerals of the clergy', office: 'vicarGeneral', modes: ['ask', 'delegate', 'auto'], tip: 'Delegated, the Vicar General celebrates them.' },
  { key: 'retirements', label: 'Resignations offered at 75', office: 'vicarGeneral', modes: ['ask', 'delegate', 'auto'], tip: 'The usual course: accepted from July 1.' },
  { key: 'personnel', label: 'The Personnel Board’s proposals each March', office: 'vicarGeneral', modes: ['ask', 'delegate', 'auto'], tip: 'Delegated or usual: the board’s list is accepted as proposed.' },
  { key: 'admin', label: 'Administrative crises: roofs, fire, theft, sales, lawsuits', office: 'financeOfficer', modes: ['ask', 'delegate'], tip: 'Above your limit, or needing Rome, they still come to you.' },
  { key: 'cathedral', label: 'The building project’s decisions', office: 'financeOfficer', modes: ['ask', 'delegate'], tip: 'Your Finance Officer weighs cost against beauty.' },
  { key: 'formation', label: 'Seminarians’ evaluations, summers, and troubles', modes: ['ask', 'delegate', 'auto'], tip: 'Delegated: the seminary’s rector decides, as he recommends. Calling a man to orders is always yours.' },
  { key: 'diaconate', label: 'The permanent diaconate: applications and candidates’ troubles', modes: ['ask', 'delegate', 'auto'], tip: 'Delegated: the program’s director decides. Calling a man to orders is always yours.' },
  { key: 'applicants', label: 'Applications to the seminary', office: 'vocations', modes: ['ask', 'delegate', 'auto'], tip: 'Delegated: the Vocations Director accepts the promising, asks the doubtful to wait. Usual course: all are accepted.' },
];

export const PRESETS: Record<'all' | 'balanced' | 'most', { label: string; modes: Partial<Record<DelegationKey, DelegationMode>> }> = {
  all: { label: 'I decide everything', modes: {} },
  balanced: { label: 'Balanced', modes: { routine: 'delegate', retirements: 'ask', personnel: 'ask', funerals: 'ask', clergy: 'ask', calendar: 'ask', admin: 'ask', cathedral: 'ask', applicants: 'ask' } },
  most: { label: 'Delegate all I can', modes: { diaconate: 'delegate', formation: 'delegate', routine: 'delegate', calendar: 'auto', clergy: 'delegate', funerals: 'delegate', retirements: 'delegate', personnel: 'delegate', admin: 'delegate', cathedral: 'delegate', applicants: 'delegate' } },
};

export const DEFAULT_LIMIT = 250_000;
/** While you are in Rome (11b), what you would decide goes to those you delegated it to. */
const awayMode = (s: GameState, m: DelegationMode): DelegationMode => (m === 'ask' && s.rome?.away && s.weekStart < s.rome.away.until ? 'delegate' : m);
export const modeOf = (s: GameState, k: DelegationKey): DelegationMode => s.delegation?.modes?.[k] ?? 'ask';
export const limitOf = (s: GameState) => s.delegation?.limit ?? DEFAULT_LIMIT;

const ROUTINE = new Set(['hall-loan', 'mass-time', 'naming', 'letter', 'concert', 'invite', 'interview']);
const CALENDAR = new Set(['chrism', 'election', 'confirmation', 'pallium', 'adlimina', 'visitation', 'redmass', 'jubilee']);
const ADMIN = new Set(['roof', 'fire', 'asbestos', 'embezzlement', 'sale', 'lawsuit']);

/** Which delegation an event falls under; none for what is always yours. */
function eventKey(kind: string): DelegationKey | undefined {
  if (kind === 'neighborhood') return 'parishes';
  if (kind.startsWith('religious-') || kind === 'active-withdraw') return 'religious';
  if (kind === 'province-administrator' || kind === 'province-abuse' || kind === 'province-visitation') return 'province';
  if (kind === 'tribunal-backlog') return 'tribunal';
  if (kind === 'religion-teacher' || kind === 'school-struggles') return 'schools';
  if (kind === 'grant-strings' || kind === 'disaster') return 'charities';
  if (kind === 'columbarium' || kind === 'cemetery-neglect') return 'cemeteries';
  if (kind === 'hospital-partnership') return 'health';
  if (ROUTINE.has(kind)) return 'routine';
  if (CALENDAR.has(kind)) return 'calendar';
  if (ADMIN.has(kind)) return 'admin';
  if (kind === 'evaluation' || kind === 'seminarian-life') return 'formation';
  if (kind === 'deacon-life') return 'diaconate';
  return undefined;
}

/** What a capable officer would choose; the usual course otherwise. */
const WISE: Record<string, (ev: GameEvent, s: GameState) => string> = {
  'active-withdraw': () => 'plead',
  'religious-election': () => 'respect', 'religious-family': () => 'listen', 'religious-apostolate': () => 'consent', 'religious-report': () => 'review', 'religious-aging': () => 'affiliate',
  'province-administrator': () => 'pastor', 'province-abuse': (ev, s) => (provinceSeeOrder(s, ev.data?.see) < 35 ? 'rome' : 'fraternal'),
  'province-visitation': () => 'visit', 'tribunal-backlog': (_ev, s) => (s.resources.treasury > 300_000 ? 'auditor' : 'neighbors'),
  'religion-teacher': (ev) => (ev.data?.variant === 'dissent' ? 'meet' : 'formation'),
  'school-struggles': (_ev, s) => (s.resources.treasury > 500_000 ? 'aid' : 'regional'),
  'grant-strings': () => 'negotiate', disaster: () => 'collection', 'cemetery-neglect': () => 'restore',
  columbarium: (_ev, s) => (s.resources.treasury > 1_200_000 ? 'build' : 'later'), 'hospital-partnership': () => 'insist',
  neighborhood: (_ev, s) => (s.clergy.some((c) => c.status === 'active' && ['vicar', 'residence', 'none'].includes(c.assignment.role) && ['diocesan', 'religious', 'extern'].includes(c.kind)) && s.resources.treasury > 300_000 ? 'found' : s.resources.treasury > 400_000 ? 'chapel' : 'attach'),
  'hall-loan': () => 'half', 'mass-time': () => 'add', naming: () => 'yes', letter: () => 'reply', concert: () => 'sacred', invite: () => 'send', interview: () => 'statement',
  roof: (_ev, s) => (s.resources.treasury > 400_000 ? 'replace' : 'appeal'), fire: () => 'rebuild', asbestos: () => 'remove',
  embezzlement: (ev) => (ev.step ? 'controls' : 'police'), sale: (ev) => (ev.step ? 'seek' : 'counter'), lawsuit: () => 'mediate',
};

/** Large enough that it must come to you. */
function overLimit(ev: GameEvent, s: GameState): boolean {
  const d = ev.data ?? {};
  const sums = [d.amount, d.price, d.demand, d.cost, d.liability].map(Number).filter((n) => Number.isFinite(n) && n > 0);
  const roofOrFire = ev.kind === 'roof' || ev.kind === 'fire' ? (s.parishes.find((p) => p.id === d.parish)?.families ?? 0) * 120 + 400_000 : 0;
  return Math.max(0, ...sums, ev.kind === 'fire' ? roofOrFire * 0.3 : 0) > limitOf(s);
}

const MATTER_WISE: Record<string, (m: Matter, s: GameState) => string> = {
  illness: () => 'leave', burnout: () => 'sabbatical', discernment: () => 'counsel', recall: () => 'release', agreement: () => 'extend', funeral: () => 'delegate',
};

/** How likely the officer is to choose well: his administrative gifts. */
function quality(h: Holder | undefined): number {
  if (!h) return 0;
  const k = h.kind === 'lay' ? h.person.administration ?? h.person.finance ?? 5 : h.cleric.skills.administration;
  return clamp(0.45 + k * 0.05, 0.5, 0.95);
}

const by = (h: Holder) => (h.kind === 'cleric' ? titleOf(h.cleric) : holderName(h));

/** Hands to the curia whatever you have delegated, and takes the usual course where you asked for it. */
export function applyDelegation(state: GameState): GameState {
  let seed = state.rngSeed;
  const rnd = () => {
    const [v, n] = randomRange(seed, 0, 1);
    seed = n;
    return v;
  };
  let s = state;
  const officer = (k: DelegationKey) => {
    const d = DELEGATION.find((x) => x.key === k);
    if (d?.agency) return directorHolder(s, d.agency);
    return d?.office ? holderOf(s, d.office) : undefined;
  };
  // A decision taken by delegation may bring its next step; keep going until nothing more is handled.
  for (let pass = 0; pass < 6; pass++) {
    let changed = false;
    for (const ev of s.events ?? []) {
      const key = eventKey(ev.kind);
      if (!key) continue;
      const mode = awayMode(s, modeOf(s, key));
      if (mode === 'ask') continue;
      const def = eventDef(ev.kind);
      if (!def) continue;
      if (mode === 'auto') {
        s = decideEvent(s, ev.id, def.fallback(ev, s));
        changed = true;
        continue;
      }
      if (key === 'formation' || key === 'diaconate') {
        // The seminary's rector: he follows his own recommendation.
        s = decideEvent(s, ev.id, def.fallback(ev, s));
        changed = true;
        continue;
      }
      const h = officer(key);
      if (!h || (key === 'admin' && overLimit(ev, s))) continue;
      const wise = WISE[ev.kind]?.(ev, s);
      const pick = wise && rnd() < quality(h) && def.options(ev, s).some((o) => o.id === wise && !o.disabled) ? wise : def.fallback(ev, s);
      const label = def.options(ev, s).find((o) => o.id === pick)?.label ?? pick;
      // Routine business is quiet: its own outcome is logged. Larger matters name who decided.
      s = key === 'routine' ? decideEvent(s, ev.id, pick) : addLog(decideEvent(s, ev.id, pick), `${def.title(ev, s)}: ${by(h)} decided, as you delegated: ${label.toLowerCase()}.`);
      changed = true;
    }
    for (const m of s.matters ?? []) {
      const key: DelegationKey = m.kind === 'funeral' ? 'funerals' : 'clergy';
      // A request to leave the priesthood is always yours.
      if (m.kind === 'laicization') continue;
      const mode = awayMode(s, modeOf(s, key));
      if (mode === 'ask') continue;
      const def = MATTERS[m.kind];
      if (mode === 'auto') {
        s = decideMatter(s, m.id, def.fallback);
        changed = true;
        continue;
      }
      const h = officer(key);
      if (!h) continue;
      const c = s.clergy.find((x) => x.id === m.clericId);
      const wise = MATTER_WISE[m.kind]?.(m, s);
      const ok = wise && def.options(c, s, m).some((o) => o.id === wise && !o.disabled);
      const pick = ok && rnd() < quality(h) ? wise! : def.fallback;
      s = addLog(decideMatter(s, m.id, pick), `${def.title(matterName(s, m))}: ${by(h)} decided, as you delegated.`);
      changed = true;
    }
    if (changed) continue;
    break;
  }
  // Resignations at 75: accepted from July 1.
  if (modeOf(s, 'retirements') !== 'ask' && (modeOf(s, 'retirements') === 'auto' || officer('retirements'))) {
    for (const r of (s.retirements ?? []).filter((x) => x.status === 'pending')) s = decideRetirement(s, r.clericId, 'july');
  }
  // The Personnel Board's proposals: accepted as proposed.
  if (modeOf(s, 'personnel') !== 'ask' && (modeOf(s, 'personnel') === 'auto' || officer('personnel')) && s.personnel && !s.personnel.done) {
    for (const mv of s.personnel.moves.filter((x) => x.status === 'pending' && x.source === 'board')) s = decideMove(s, mv.id, true);
  }
  // Applications to the seminary: the Vocations Director, or all accepted.
  const apps = s.seminary?.applicants ?? [];
  const vd = officer('applicants');
  if (apps.length && (modeOf(s, 'applicants') === 'auto' || (modeOf(s, 'applicants') === 'delegate' && vd))) {
    for (const a of apps) {
      const avg = (a.skills.preaching + a.skills.pastoral + a.skills.administration + a.skills.liturgy) / 4;
      const promising = avg >= 4.5 && !a.traits.includes('abrasive');
      // A good director sees more truly; a weaker one may misjudge either way.
      const judged = modeOf(s, 'applicants') === 'auto' ? true : rnd() < quality(vd) ? promising : !promising;
      s = judged ? acceptApplicant(s, a.id, 'kenrick') : refuseApplicant(s, a.id, true);
    }
    if (vd && modeOf(s, 'applicants') === 'delegate') s = addLog(s, `${by(vd)}, Vocations Director, reviewed the applications to the seminary, as you delegated.`);
  }
  // Applications to the permanent diaconate: the director, or all accepted.
  const dApps = s.diaconate?.applicants ?? [];
  const dirId = s.diaconate?.director;
  const dMode = modeOf(s, 'diaconate');
  if (dApps.length && (dMode === 'auto' || (dMode === 'delegate' && dirId))) {
    for (const a of dApps) {
      const avg = (a.skills.preaching + a.skills.pastoral + a.skills.administration + a.skills.liturgy) / 4;
      s = dMode === 'auto' || (avg >= 4.5 && !a.traits.includes('abrasive')) ? acceptDeacon(s, a.id) : declineDeacon(s, a.id);
    }
  }
  // The cathedral: the Finance Officer weighs it.
  const dec = s.cathedral.decision;
  const fo = officer('cathedral');
  if (dec && modeOf(s, 'cathedral') === 'delegate' && fo) {
    const opts = eventFor(dec).options(dec, s);
    const i = rnd() < quality(fo) ? 0 : opts.length - 1;
    s = addLog(decideProject(s, i), `The cathedral: ${by(fo)} decided, as you delegated: ${opts[i].label.toLowerCase()}.`);
  }
  return { ...s, rngSeed: seed };
}

export function setDelegation(s: GameState, key: DelegationKey | 'preset' | 'limit', value: string): GameState {
  const cur = s.delegation ?? { modes: {} };
  let next: GameState;
  if (key === 'preset') {
    const p = PRESETS[value as keyof typeof PRESETS];
    if (!p) return s;
    next = { ...s, delegation: { ...cur, modes: { ...p.modes } } };
  } else if (key === 'limit') {
    const n = Number(value);
    if (!(n >= 0)) return s;
    next = { ...s, delegation: { ...cur, limit: n } };
  } else {
    const d = DELEGATION.find((x) => x.key === key);
    if (!d || !d.modes.includes(value as DelegationMode)) return s;
    next = { ...s, delegation: { ...cur, modes: { ...cur.modes, [key]: value as DelegationMode } } };
  }
  // What is already waiting is handled under the new arrangement.
  return applyDelegation(next);
}

export const describeLimit = (s: GameState) => formatMoney(limitOf(s));
