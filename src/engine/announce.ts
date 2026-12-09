import type { GameState } from '../types';
import { titularOf } from '../data/cardinal';
import { contemplativeOf } from '../data/religious';
import { activeOf, WORKS, type WorkKind } from '../data/activeOrders';
import { activeStateOf } from './activeFx';
import { eventDef } from './events';
import { isCrisis } from './crisisKinds';
import { lawDef } from '../data/laws';
import { dicasteryOf } from '../data/rome';
import { taskTitle } from '../data/rome';

// Big moments (a red hat, an ordination, a community arriving) shown as a card you must see, not only a line in the
// Chancery Log. Found by comparing the archdiocese before and after each week, so every system is covered.

export type AnnounceGo = 'rite' | 'rome-scene' | 'conclave' | 'agenda' | 'rome' | 'religious' | 'parishes' | 'synod' | 'vestments' | 'arms';
export interface Announcement { id: string; title: string; text: string; go?: AnnounceGo; goLabel?: string; tone?: 'good' | 'bad' }

export const announcementsOn = (s: GameState) => !s.announceOff;

function push(s: GameState, a: Omit<Announcement, 'id'>): GameState {
  const id = `${s.weekStart}-${(s.announcements ?? []).length}-${a.title}`;
  return { ...s, announcements: [...(s.announcements ?? []), { ...a, id }] };
}

const RITE: Record<string, { title: string; text: string }> = {
  ordination: { title: 'The ordinations', text: 'You ordain your new priests at the cathedral. Celebrate the rite yourself, or let it take its course.' },
  dedication: { title: 'The new cathedral is dedicated', text: 'The new cathedral is dedicated to God. Celebrate the rite yourself, or let it take its course.' },
  abbatial: { title: 'The blessing of an abbot', text: 'The new abbey awaits the blessing of its first superior, at your hands.' },
  possession: { title: 'Your titular church in Rome', text: 'The day has come to take possession of your titular church.' },
  funeral: { title: 'Your predecessor has died', text: 'The Archbishop Emeritus has died. Celebrate his funeral at the cathedral; he will be laid in the tomb he chose, or one you design for him (Cathedral tab).' },
  farewell: { title: 'The Holy Father accepts your resignation', text: 'It takes effect in four weeks. Celebrate your farewell Mass at the cathedral, or let it take its course.' },
};

/** What happened this week that you should not miss. */
export function announceChanges(before: GameState, after: GameState): GameState {
  if (!announcementsOn(after) || !after.archbishop) return after;
  let s = after;
  const madeCardinal = !before.archbishop?.cardinal && !!after.archbishop.cardinal;
  if (madeCardinal) {
    const t = titularOf(after.archbishop.cardinal!.title);
    s = push(s, {
      title: 'You are created a cardinal',
      text: `In St. Peter’s Basilica the Holy Father has created you a Cardinal Priest of the Holy Roman Church, of the Title of ${t?.name ?? 'a church in Rome'}. You are now His Eminence. Your arms bear the red galero; your choir dress is scarlet. Celebrate the consistory, or let it take its course.`,
      go: 'rite', goLabel: 'Celebrate the consistory', tone: 'good',
    });
  }
  const rite = after.duties?.pendingRite;
  if (!madeCardinal && rite && (!before.duties?.pendingRite || before.duties.pendingRite.kind !== rite.kind)) {
    const r = RITE[rite.kind];
    if (r) s = push(s, { ...r, title: rite.kind === 'abbatial' && rite.abbess ? 'The blessing of an abbess' : r.title, go: 'rite', goLabel: 'Celebrate the rite', tone: 'good' });
  }
  if (!(before.events ?? []).some((e) => e.kind === 'cardinal-named') && (after.events ?? []).some((e) => e.kind === 'cardinal-named')) {
    s = push(s, { title: 'Your name is read in Rome', text: 'At the Angelus the Holy Father has announced a consistory, and read your name among the new cardinals. Decide who goes to Rome with you.', go: 'agenda', goLabel: 'To your agenda', tone: 'good' });
  }
  for (const k of ['monks', 'nuns'] as const) {
    const h0 = before.religious?.houses[k];
    const h1 = after.religious?.houses[k];
    if (!h0 && h1) s = push(s, { title: `The ${contemplativeOf(h1.order)?.name ?? k} arrive`, text: `The founders of ${h1.name} have come to the archdiocese. A house of prayer is founded.`, go: 'religious', goLabel: 'See religious life', tone: 'good' });
    else if (h0 && h1 && h1.stage === 'abbey' && h0.stage !== 'abbey') s = push(s, { title: `${h1.name} becomes an abbey`, text: 'The community has grown enough to be raised to an abbey, and will elect its first superior.', go: 'religious', goLabel: 'See religious life', tone: 'good' });
  }
  const a0 = activeStateOf(before).communities;
  const a1 = activeStateOf(after).communities;
  for (const w of Object.keys(a1) as WorkKind[]) {
    const c = a1[w];
    if (c && !a0[w]) s = push(s, { title: `The ${activeOf(c.order)?.name ?? 'community'} accept`, text: `${WORKS[w].label} is now entrusted to them by written agreement. ${WORKS[w].about}`, go: 'religious', goLabel: 'See religious life', tone: 'good' });
  }
  for (const w of Object.keys(a0) as WorkKind[]) {
    const c = a0[w];
    if (c && !a1[w]) s = push(s, { title: `The ${activeOf(c.order)?.name ?? 'community'} withdraw`, text: `Their agreement for ${WORKS[w].label.toLowerCase()} has ended.${w === 'parish' ? ' The parish will need a diocesan pastor.' : ''}`, go: 'religious', goLabel: 'See religious life', tone: 'bad' });
  }
  // A cardinal's duties (11b).
  const r0: Partial<import('./cardinal').Rome> = before.rome ?? {};
  const r1: Partial<import('./cardinal').Rome> = after.rome ?? {};
  if (!r0.dicasteries && r1.dicasteries) s = push(s, { title: 'Named to the dicasteries', text: `The Holy Father names you a member of the ${r1.dicasteries.map((d) => dicasteryOf(d)?.name).join(' and the ')}. Each meets in plenary about once a year; you will be summoned.`, go: 'rome', goLabel: 'See Rome', tone: 'good' });
  if (r1.task && r1.task.kind !== 'congregation' && (!r0.task || r0.task.week !== r1.task.week)) {
    const hosting = r1.task.kind === 'visit' && r1.task.ref === 'host';
    s = push(s, {
      title: hosting ? 'The Holy Father arrives' : r1.task.kind === 'visit' ? 'You join the Holy Father' : 'You leave for Rome',
      text: hosting ? `${taskTitle(r1.task)}: the day you have prepared for.` : `${taskTitle(r1.task)}. The vicar general and the curia carry the see by your delegation until you return.`,
      go: 'rome-scene', goLabel: hosting ? 'Welcome him' : 'Take your place', tone: 'good',
    });
  }
  const had0 = new Set((before.events ?? []).map((e) => e.id));
  for (const ev of after.events ?? []) {
    if ((ev.kind === 'rome-summons' || ev.kind === 'rome-synod' || ev.kind === 'papal-visit') && !had0.has(ev.id)) {
      const def = eventDef(ev.kind)!;
      s = push(s, { title: def.title(ev, after), text: def.text(ev, after), go: 'agenda', goLabel: 'Decide it now', tone: 'good' });
    }
  }
  // Seventy-five and eighty (11d).
  const m0 = before.myResignation ?? {};
  const m1 = after.myResignation ?? {};
  if (!m0.coadjutor?.here && m1.coadjutor?.here) s = push(s, { title: 'Your coadjutor', text: `The Holy Father names Bishop ${m1.coadjutor.given} ${m1.coadjutor.surname} coadjutor archbishop, with the right of succession (c. 403 §3). As your vicar general he takes a share of the work: two decisions each week.`, tone: 'good' });
  if (!m0.eighty && m1.eighty) s = push(s, { title: 'Your eightieth year', text: 'You cease to belong to the dicasteries and no longer vote in a conclave (Ingravescentem aetatem; UDG 33). You remain a cardinal.', go: 'rome', goLabel: 'See Rome' });
  // The See of Peter (11c).
  if (!r0.vacancy && r1.vacancy) {
    const cardinal = !!after.archbishop.cardinal;
    s = push(s, {
      title: r1.vacancy.cause === 'death' ? 'The Holy Father has died' : 'The Holy Father has resigned',
      text: `The Apostolic See is vacant. ${cardinal ? `You leave for Rome for the General Congregations${r1.vacancy.elector ? ' and the conclave' : ' (over eighty, you do not vote)'}; the curia carries the see.` : 'The cardinals gather in Rome; in about two weeks the electors enter the conclave. Your people pray for the election.'}`,
      go: cardinal ? 'rome-scene' : 'rome', goLabel: cardinal ? 'Speak at the General Congregations' : 'See Rome', tone: 'bad',
    });
  }
  if (!r0.vacancy?.conclave && r1.vacancy?.conclave && r1.vacancy.elector) s = push(s, { title: 'Extra omnes', text: 'The doors of the Sistine Chapel close. The conclave begins, and you are in it.', go: 'conclave', goLabel: 'Enter the Sistine Chapel', tone: 'good' });
  if (r0.vacancy && !r1.vacancy && r1.pope?.name && !after.ended) s = push(s, { title: `Habemus Papam: ${r1.pope.name}`, text: after.log[0]?.text ?? '', go: 'rome', goLabel: 'See Rome', tone: 'good' });
  // A crisis opens.
  const had = new Set((before.events ?? []).map((e) => e.id));
  for (const ev of after.events ?? []) {
    if (had.has(ev.id) || !isCrisis(ev.kind)) continue;
    const def = eventDef(ev.kind);
    if (def) s = push(s, { title: def.title(ev, after), text: def.text(ev, after), go: 'agenda', goLabel: 'Decide it now', tone: 'bad' });
  }
  // The synod's decrees await your signature; or, a year unsigned, it closes with what its members supported.
  if (before.synod?.stage !== 'decrees' && after.synod?.stage === 'decrees') {
    s = push(s, { title: 'The synod’s decrees await your signature', text: `The sessions have closed with the members’ consultative vote on each proposal (${after.synod.agenda.map((a) => lawDef(a.law)?.title).filter(Boolean).join('; ')}). You alone are the legislator (c. 466): sign what you will promulgate.`, go: 'synod', goLabel: 'Go to the synod', tone: 'good' });
  }
  if (before.synod && !after.synod && after.lastSynod === after.weekStart) {
    s = push(s, { title: 'The synod closes', text: 'A year has passed without your signature: the synod closes with the decrees its members supported, now the law of the archdiocese.', go: 'synod', goLabel: 'See the laws', tone: 'good' });
  }
  const p0 = new Set(before.parishes.map((p) => p.id));
  for (const p of after.parishes) if (!p0.has(p.id) && !p.church) s = push(s, { title: `${p.name} is founded`, text: 'A new parish is erected in the archdiocese.', go: 'parishes', goLabel: 'See the parishes', tone: 'good' });
  return s;
}

export const dismissAnnouncement = (s: GameState, id?: string): GameState => ({ ...s, announcements: id ? (s.announcements ?? []).filter((a) => a.id !== id) : [] });
