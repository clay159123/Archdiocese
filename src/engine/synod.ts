import type { GameState } from '../types';
import { LAWS, lawDef, type LawFx } from '../data/laws';
import { addLog, clamp, formatMoney } from './log';
import { bump } from './events';
import { councilsOf, leaningOf } from './councils';
import { toYMD } from './calendar/dates';
import { holderName, holderOf } from './curia';

// The diocesan synod and the archdiocese's particular laws (9e). You call a synod after hearing the Presbyteral Council
// (c. 461); the faithful are heard; you set the agenda; the members discuss freely (c. 465) and give a consultative vote;
// you alone sign its decrees (c. 466) and send them to the bishops' conference (c. 467). You may suspend or dissolve it
// (c. 468). Outside a synod you may legislate by decree (c. 391), but such laws are received less warmly. Laws passed
// against the synod's vote stir backlash in proportion to the opposition.

export interface LawState { option: string; by: 'synod' | 'decree'; since: number }

export interface Synod {
  stage: 'listening' | 'agenda' | 'sessions' | 'decrees';
  called: number;
  /** When the current stage ends. */
  until: number;
  /** What the faithful raised in the listening sessions: laws, most pressing first. */
  concerns: { law: string; why: string }[];
  /** The laws put to the synod, with the option proposed for each. */
  agenda: { law: string; option: string }[];
  /** The consultative vote on each: share in favor among priests, religious, and laity. */
  votes?: Record<string, { priests: number; religious: number; laity: number }>;
}

export const SYNOD_COST = 150_000;
export const SYNOD_GAP_WEEKS = 52 * 5;
export const AGENDA_MAX = 6;
const W = 7;

export const lawsOf = (s: GameState): Record<string, LawState> => s.laws ?? {};
export const optionOf = (s: GameState, id: string): string => lawsOf(s)[id]?.option ?? lawDef(id)!.options[0].id;

/** All the laws' weekly effects together. */
export function lawFx(s: GameState): Required<LawFx> {
  const out: Required<LawFx> = { income: 1, expenses: 0, engagement: 0, faith: 0, morale: 0, attendance: 0, vocations: 1, enrollment: 1 };
  for (const l of LAWS) {
    const o = l.options.find((x) => x.id === optionOf(s, l.id));
    if (!o) continue;
    const f = o.fx;
    out.income *= f.income ?? 1;
    out.vocations *= f.vocations ?? 1;
    out.enrollment *= f.enrollment ?? 1;
    out.expenses += f.expenses ?? 0;
    out.engagement += f.engagement ?? 0;
    out.faith += f.faith ?? 0;
    out.morale += f.morale ?? 0;
    out.attendance += f.attendance ?? 0;
  }
  return out;
}

/** Why a synod cannot be called now, or null. */
export function synodBlocked(s: GameState): string | null {
  if (s.synod) return 'A synod is already under way.';
  if (s.lastSynod !== undefined && s.weekStart - s.lastSynod < SYNOD_GAP_WEEKS * W) return `The last synod closed ${Math.floor((s.weekStart - s.lastSynod) / (52 * W))} years ago; wait five years between synods.`;
  if (s.resources.treasury < SYNOD_COST) return `A synod costs about ${formatMoney(SYNOD_COST)}; the treasury cannot pay it now.`;
  return null;
}

/** The secretary of the synod: the Chancellor, or the Moderator of the Curia. */
export const synodSecretary = (s: GameState) => holderOf(s, 'chancellor') ?? holderOf(s, 'moderator');

/** What the faithful raise in the listening sessions, from the state of the archdiocese. */
export function concernsOf(s: GameState): Synod['concerns'] {
  const out: Synod['concerns'] = [];
  const add = (law: string, why: string) => { if (!out.some((c) => c.law === law)) out.push({ law, why }); };
  const active = s.clergy.filter((c) => c.status === 'active');
  const morale = active.reduce((n, c) => n + c.morale, 0) / Math.max(1, active.length);
  const condition = s.parishes.reduce((n, p) => n + p.condition, 0) / Math.max(1, s.parishes.length);
  const seminarians = (s.seminary?.seminarians ?? []).length;
  if (morale < 68) { add('retreat', `Priests are tired: their morale averages ${Math.round(morale)}.`); add('day-off', 'Priests say they never rest.'); add('sunday-masses', 'Some priests say four or five Masses every Sunday.'); }
  if (seminarians < 4) { add('youth-office', `Only ${seminarians} men in the seminary; the young are not being reached.`); add('adoration', 'Many ask for more places to pray before the Blessed Sacrament.'); }
  if (condition < 60) add('stewardship', `The churches are wearing out (average condition ${Math.round(condition)}).`);
  if (s.resources.engagement < 55) { add('parish-councils', 'The laity feel unheard in their parishes.'); add('missions', 'Parishes feel tired; people ask for renewal.'); }
  if (s.resources.faith < 55) { add('missions', 'Many have drifted from the sacraments.'); add('sacred-music', 'People ask for more reverent, beautiful liturgy.'); }
  if ((s.latinMass?.sites ?? []).length) add('latin-policy', 'Families attached to the Mass of 1962 ask for a clear policy.');
  if (s.institutions && Object.values(s.institutions.schools).some((x) => x.enrollment < x.capacity * 0.6)) add('tuition-fund', 'Families say the parish schools cost too much.');
  add('catechists', 'Parents ask that religion be taught well in the schools.');
  add('marriage-prep', 'Pastors worry that couples come to marriage unprepared.');
  add('confirmation', 'Catechists ask about the age of Confirmation.');
  add('baptism-prep', 'Some parents bring their children for Baptism without knowing the faith.');
  add('charities-tithe', 'Many ask that every parish share with the poor.');
  add('pastor-terms', 'Some parishes have had the same pastor for decades.');
  return out.filter((c) => lawDef(c.law));
}

export function callSynod(s: GameState): GameState {
  if (synodBlocked(s)) return s;
  const c = councilsOf(s);
  const heard = c.presbyteral.length ? 'After hearing the Presbyteral Council (c. 461), you' : 'You';
  const synod: Synod = { stage: 'listening', called: s.weekStart, until: s.weekStart + 26 * W, concerns: [], agenda: [] };
  return addLog(bump({ ...s, synod }, { treasury: -SYNOD_COST, engagement: 1 }), `${heard} convoke a diocesan synod. For six months every parish holds listening sessions; then you will set its agenda.`, 'good');
}

/** You set the agenda: the laws the synod will discuss, and the change proposed for each. */
export function setAgenda(s: GameState, agenda: Synod['agenda']): GameState {
  const y = s.synod;
  if (!y || y.stage !== 'agenda') return s;
  const items = agenda.filter((a) => lawDef(a.law)?.options.some((o) => o.id === a.option) && a.option !== optionOf(s, a.law)).slice(0, AGENDA_MAX);
  if (!items.length) return s;
  return addLog({ ...s, synod: { ...y, agenda: items, stage: 'sessions', until: s.weekStart + 20 * W } }, `The synod's agenda is set: ${items.map((a) => lawDef(a.law)!.title.toLowerCase()).join('; ')}. Its sessions open, over five months.`);
}

/** The members' consultative vote (c. 466): each group by its leaning, the priests by who sits on the Presbyteral Council. */
export function voteOn(s: GameState, law: string, option: string): { priests: number; religious: number; laity: number } {
  const d = lawDef(law)!;
  const base = d.leanings;
  // Proposing the second change of a three-way law (e.g. restrictive) reverses the groups' leanings.
  const sign = d.options.findIndex((o) => o.id === option) >= 2 ? -1 : 1;
  const c = councilsOf(s);
  const trad = c.presbyteral.filter((m) => s.clergy.find((x) => x.id === m.id)?.traits.includes('traditional')).length / Math.max(1, c.presbyteral.length);
  let priests = base.priests * sign;
  if (law === 'latin-policy') priests = (option === 'generous' ? 1 : -1) * (trad * 2 - 0.3);
  // Deferential priests lean your way: they assume you want what you propose.
  const deference = c.presbyteral.reduce((n, m) => n + (1 - leaningOf(s, m.id, m.seat).independence), 0) / Math.max(1, c.presbyteral.length);
  const share = (x: number, lean: number) => Math.round(clamp(0.5 + x * 0.4 + lean, 0.05, 0.95) * 100) / 100;
  const laity = law === 'latin-policy' ? (option === 'generous' ? 0.1 : -0.1) : base.laity * sign;
  // Lay members chosen by your Pastoral Council (c. 463 §1 5°) come already used to working with you.
  return { priests: share(priests, (deference - 0.5) * 0.2), religious: share(base.religious * sign, 0), laity: share(laity, c.pastoral ? 0.05 : 0) };
}

export const supportOf = (v: { priests: number; religious: number; laity: number }) => Math.round(((v.priests * 2 + v.religious + v.laity * 2) / 5) * 100) / 100;

/** Enacts a law: by the synod (with its vote) or by decree. Reception depends on how. */
function enact(s: GameState, law: string, option: string, by: 'synod' | 'decree', support?: number): GameState {
  const d = lawDef(law);
  const o = d?.options.find((x) => x.id === option);
  if (!d || !o || option === optionOf(s, law)) return s;
  const laws = { ...lawsOf(s), [law]: { option, by, since: s.weekStart } };
  let next: GameState = { ...s, laws };
  // Received warmly with the synod behind it; against its vote, backlash in proportion; by decree, coolly.
  if (by === 'synod') next = bump(next, { engagement: support !== undefined && support < 0.5 ? -(0.5 - support) * 8 : 0.4 });
  else next = bump(next, { engagement: -1.2 });
  return next;
}

/** You sign the decrees you choose (c. 466) and close the synod. */
export function promulgate(s: GameState, signed: string[]): GameState {
  const y = s.synod;
  if (!y || y.stage !== 'decrees') return s;
  let next = s;
  const lines: string[] = [];
  for (const a of y.agenda) {
    if (!signed.includes(a.law)) continue;
    const v = y.votes?.[a.law];
    const sup = v ? supportOf(v) : 0.5;
    next = enact(next, a.law, a.option, 'synod', sup);
    lines.push(`${lawDef(a.law)!.title.toLowerCase()}${sup < 0.5 ? ' (against the synod’s vote)' : ''}`);
  }
  const { synod: _done, ...rest } = next;
  void _done;
  const closed: GameState = { ...rest, lastSynod: s.weekStart };
  return addLog(
    bump(closed, { faith: 0.5 }),
    lines.length
      ? `You sign the synodal decrees (c. 466): ${lines.join('; ')}. The synod closes; its constitutions are published and sent to the bishops' conference (c. 467).`
      : 'You sign no decrees; the synod closes, its discussions recorded.',
    'good',
  );
}

/** You dissolve the synod (c. 468). */
export function dissolveSynod(s: GameState): GameState {
  if (!s.synod) return s;
  const { synod: _x, ...rest } = s;
  void _x;
  return addLog(bump({ ...rest, lastSynod: s.weekStart }, { engagement: -1.5 }), 'You dissolve the synod (c. 468). Its members are disappointed.', 'bad');
}

/** By your own decree, outside a synod (c. 391): at once, but received less warmly. */
export function decreeLaw(s: GameState, law: string, option: string): GameState {
  const next = enact(s, law, option, 'decree');
  if (next === s) return s;
  const o = lawDef(law)!.options.find((x) => x.id === option)!;
  return addLog(next, `By your decree (c. 391): ${lawDef(law)!.title.toLowerCase()}: ${o.label.toLowerCase()}. Without a synod, many hear of it first in the diocesan paper.`);
}

/** The synod's weeks: listening, then (if you delegated) the secretary's agenda, sessions, and the vote. */
export function advanceSynod(state: GameState, delegated: boolean): GameState {
  let s = state;
  // The laws' effect on the clergy's morale, every week.
  const m = lawFx(s).morale;
  if (m) s = { ...s, clergy: s.clergy.map((c) => (c.status === 'active' ? { ...c, morale: Math.round(clamp(c.morale + m, 0, 100) * 100) / 100 } : c)) };
  const y = s.synod;
  if (!y || s.weekStart < y.until) return s;
  if (y.stage === 'listening') {
    const concerns = concernsOf(s);
    return addLog({ ...s, synod: { ...y, stage: 'agenda', concerns, until: s.weekStart + 4 * W } }, `The listening sessions are done: ${concerns.length} concerns raised. Set the synod's agenda${delegated ? ', or the secretary will propose one within the month' : ''}.`);
  }
  if (y.stage === 'agenda' && delegated) {
    const sec = synodSecretary(s);
    const agenda = y.concerns.slice(0, 4).map((c) => ({ law: c.law, option: lawDef(c.law)!.options[1].id }));
    const next = setAgenda(s, agenda);
    return sec ? addLog(next, `${holderName(sec)}, secretary of the synod, set its agenda from what the faithful raised, as you delegated.`) : next;
  }
  if (y.stage === 'decrees') {
    // A year unsigned: the synod closes with the decrees its members supported.
    const supported = y.agenda.filter((a) => y.votes?.[a.law] && supportOf(y.votes[a.law]) >= 0.5).map((a) => a.law);
    return promulgate(addLog(s, 'A year has passed without your signature; the synod closes with the decrees its members supported.'), supported);
  }
  if (y.stage === 'sessions') {
    const votes: Synod['votes'] = {};
    for (const a of y.agenda) votes[a.law] = voteOn(s, a.law, a.option);
    return addLog({ ...s, synod: { ...y, votes, stage: 'decrees', until: s.weekStart + 52 * W } }, 'The synod’s sessions close with its consultative vote on each proposal. The decrees await your signature (c. 466).');
  }
  return s;
}

export const synodYear = (s: GameState) => (s.synod ? toYMD(s.synod.called).year : undefined);
