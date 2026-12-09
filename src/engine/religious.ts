import type { GameState } from '../types';
import { religiousOf, religiousWeek } from './religiousFx';
export { religiousOf, religiousWeek };
import { CONTEMPLATIVES, FOUNDERS, SITES, contemplativeOf, type ReligiousKind, type SiteKind } from '../data/religious';
import { addLog, clamp, formatMoney } from './log';
import { bump, openEvent, registerEvent, registerOpener, registerScheduled, schedule } from './events';
import { randomRange } from './rng';
import { holderOf } from './curia';
import { optionOf } from './synod';
import { queueDoc } from './letters';

// Religious life, part one (10a): contemplative communities, one of monks and one of nuns. A house is founded only with
// your written consent (c. 609 §1), and a monastery of nuns also with the Holy See's permission (c. 609 §2); the order
// itself decides whether to come. Founders become an autonomous house as vocations come, and, in orders governed so,
// an abbey whose abbot or abbess you bless. They have a rightful autonomy of life and governance (c. 586): you govern
// their public worship and the care of souls (c. 678), consent to a change of their work (c. 612), receive the
// financial report of a monastery of nuns (c. 637), and visit it (c. 628 §2; Cor orans, 2018).

export type HouseStage = 'founding' | 'priory' | 'abbey';
export interface ReligiousHouse { order: string; site: SiteKind; founded: number; members: number; stage: HouseStage; name: string }
export interface Invitation { order: string; site: SiteKind; week: number; answer: number }
export interface Religious { houses: Partial<Record<ReligiousKind, ReligiousHouse>>; invites: Partial<Record<ReligiousKind, Invitation>>; declined?: string[] }

const withRel = (s: GameState, r: Religious): GameState => ({ ...s, religious: r });

const HOUSE_NAMES = ['Our Lady of the Valley', 'St. Joseph', 'the Holy Cross', 'Our Lady of Peace', 'St. Michael', 'the Annunciation', 'Christ the King', 'the Most Holy Trinity'];

/** Why this order cannot be invited now, with this site; or null. */
export function inviteBlocked(s: GameState, orderId: string, site: SiteKind): string | null {
  const o = contemplativeOf(orderId);
  if (!o) return 'Unknown order.';
  const r = religiousOf(s);
  if (r.houses[o.kind]) return `There is already a community of ${o.kind} in the archdiocese.`;
  if (r.invites[o.kind]) return `An invitation to ${o.kind === 'monks' ? 'monks' : 'nuns'} is already awaiting an answer.`;
  if (site === 'church' && !(s.mergedFrom ?? []).length) return 'There is no old church left by a merger.';
  if (site === 'church' && o.rural) return `${o.name} need the countryside; an old city church will not do.`;
  if (site === 'gift' && s.resources.engagement < 55) return 'No benefactor comes forward yet (engagement 55 or more).';
  if (s.resources.treasury < SITES[site].cost) return `The treasury cannot pay ${formatMoney(SITES[site].cost)}.`;
  return null;
}

/** How likely the order is to come: the archdiocese's faith, the site, the Archbishop's own order, your Delegate, and,
 *  for those of the books of 1962, your policy for that Mass. */
export function acceptChance(s: GameState, orderId: string, site: SiteKind): number {
  const o = contemplativeOf(orderId)!;
  let p = 0.3 + s.resources.faith / 200 + (site === 'gift' ? 0.1 : site === 'land' ? 0.05 : 0);
  if (o.affinity && s.archbishop?.order === o.affinity) p += 0.25;
  if (holderOf(s, 'consecratedLife')) p += 0.1;
  if (o.form1962) p += optionOf(s, 'latin-policy') === 'generous' ? 0.15 : optionOf(s, 'latin-policy') === 'restrictive' ? -0.25 : 0;
  if (religiousOf(s).declined?.includes(orderId)) p -= 0.15;
  return clamp(p, 0.05, 0.95);
}

/** You write to the order's superiors (c. 609 §1). Nuns need Rome's permission too, so their answer takes longer. */
export function invite(s: GameState, orderId: string, site: SiteKind): GameState {
  if (inviteBlocked(s, orderId, site)) return s;
  const o = contemplativeOf(orderId)!;
  const r = religiousOf(s);
  const weeks = o.kind === 'nuns' ? 26 : 13;
  const [roll, seed] = randomRange(s.rngSeed, 0, 1);
  const inv: Invitation = { order: orderId, site, week: s.weekStart + weeks * 7, answer: roll };
  const next = withRel({ ...s, rngSeed: seed, resources: { ...s.resources, treasury: s.resources.treasury - SITES[site].cost } }, { ...r, invites: { ...r.invites, [o.kind]: inv } });
  return addLog(queueDoc(next, 'foundation', `Letter of consent: a house of ${o.name} (c. 609 §1)`, { name: o.name }),
    `You write to the superiors of the ${o.name}, offering ${SITES[site].label.toLowerCase()} and your written consent to a foundation (c. 609 §1)${o.kind === 'nuns' ? '; a monastery of nuns needs the Holy See’s permission as well (c. 609 §2)' : ''}. Their answer will take ${o.kind === 'nuns' ? 'about six months' : 'about three months'}.`);
}

/** Each week: answers, vocations, growth, and now and then a question of their autonomy. */
export function advanceReligious(state: GameState): GameState {
  let seed = state.rngSeed;
  const rnd = () => {
    const [v, n] = randomRange(seed, 0, 1);
    seed = n;
    return v;
  };
  let s = state;
  let r = religiousOf(s);
  for (const kind of ['monks', 'nuns'] as ReligiousKind[]) {
    const inv = r.invites[kind];
    if (inv && s.weekStart >= inv.week) {
      const o = contemplativeOf(inv.order)!;
      const invites = { ...r.invites, [kind]: undefined };
      if (inv.answer < acceptChance(s, inv.order, inv.site)) {
        const name = `${o.kind === 'monks' ? (o.abbey ? 'Priory' : 'Charterhouse') : 'Monastery'} of ${HOUSE_NAMES[Math.floor(rnd() * HOUSE_NAMES.length)]}`;
        const house: ReligiousHouse = { order: o.id, site: inv.site, founded: s.weekStart, members: FOUNDERS, stage: 'founding', name };
        r = { ...r, invites, houses: { ...r.houses, [kind]: house } };
        s = addLog(bump(withRel(s, r), { faith: 1, engagement: 0.5 }), `The ${o.name} accept: ${FOUNDERS} ${kind === 'monks' ? 'monks' : 'nuns'} arrive to found the ${name}, living by ${o.rule}. Their bell rings for the first Office.`, 'good');
        // A community of the books of 1962 is a place the Mass of 1962 is offered.
        if (o.form1962) s = { ...s, latinMass: { ...(s.latinMass ?? { sites: [] }), sites: [...(s.latinMass?.sites ?? []).filter((x) => x.id !== 'monastery'), { id: 'monastery', place: 'convent', label: name, families: 25, since: s.weekStart }] } };
      } else {
        r = { ...r, invites, declined: [...(r.declined ?? []), inv.order] };
        s = addLog(withRel(s, r), `The ${o.name} decline, with thanks: they have not the members to found a house now. You may invite them again, or another order.`);
      }
    }
    const h = r.houses[kind];
    if (!h) continue;
    const o = contemplativeOf(h.order)!;
    // Vocations come where the faith is alive; now and then a member dies or leaves.
    let members = h.members;
    if (rnd() < (s.resources.faith / 50) / 22) members += 1;
    if (rnd() < 1 / 180) members = Math.max(1, members - 1);
    let stage = h.stage;
    if (stage === 'founding' && members >= 8) {
      stage = 'priory';
      s = addLog(s, `The ${h.name} becomes an autonomous house (sui iuris), no longer dependent on its founding community.`, 'good');
    }
    if (stage === 'priory' && o.abbey && members >= 14) {
      stage = 'abbey';
      const elect = kind === 'monks' ? 'their first abbot' : 'their first abbess';
      s = addLog(s, `The ${h.name} is raised to an abbey. The community elects ${elect}; the blessing is yours to give.`, 'good');
      if (!s.duties?.pendingRite) s = { ...s, duties: { ...s.duties, pendingRite: { kind: 'abbatial', week: s.weekStart, names: h.name, abbess: kind === 'nuns' } } };
    }
    const name = stage === 'abbey' && h.stage !== 'abbey' ? h.name.replace(/^(Priory|Monastery)/, 'Abbey') : h.name;
    r = { ...r, houses: { ...r.houses, [kind]: { ...h, members, stage, name } } };
    s = withRel(s, r);
    // Now and then, a question of their autonomy, or of your part in their life.
    if (!(s.events ?? []).some((e) => e.kind.startsWith('religious-')) && rnd() < 1 / 45) {
      const kinds = ['religious-election', 'religious-family', 'religious-apostolate', ...(kind === 'nuns' ? ['religious-report'] : []), ...(members < 6 && kind === 'nuns' ? ['religious-aging'] : [])];
      s = openEvent(s, { kind: kinds[Math.floor(rnd() * kinds.length)], week: s.weekStart, due: s.weekStart + 21, data: { house: kind } });
    }
  }
  return { ...s, rngSeed: seed };
}

// ---- Questions of autonomy, and of your part ----

const house = (s: GameState, kind: unknown) => religiousOf(s).houses[(kind === 'nuns' ? 'nuns' : 'monks') as ReligiousKind];
const hname = (s: GameState, kind: unknown) => house(s, kind)?.name ?? 'the monastery';

for (const k of ['religious-election', 'religious-family', 'religious-apostolate', 'religious-report', 'religious-aging']) {
  registerOpener(k, (s) => {
    const kind = religiousOf(s).houses.nuns ? 'nuns' : 'monks';
    return openEvent(s, { kind: k, week: s.weekStart, due: s.weekStart + 21, data: { house: kind } });
  });
}

registerEvent({
  kind: 'religious-election', category: 'admin',
  title: (ev, s) => `A dispute at the ${hname(s, ev.data?.house)}`,
  text: (ev, s) => `Some members of the ${hname(s, ev.data?.house)} write to you: they dislike the superior their community has elected, and ask you to set the election aside and name another.`,
  options: () => [
    { id: 'respect', label: 'Respect their autonomy; refer them to their own superiors', detail: 'Their governance is theirs (c. 586); you will pray for them.' },
    { id: 'impose', label: 'Name the superior yourself', detail: 'It is not yours to do.' },
    { id: 'ignore', label: 'Do not answer', detail: 'They are left feeling unheard.' },
  ],
  fallback: () => 'respect',
  apply: (s, ev, choice) => {
    if (choice === 'impose') return addLog(bump(s, { faith: -0.5, engagement: -0.5 }), `You try to name the superior of the ${hname(s, ev.data?.house)}. Their order appeals; you have overstepped the autonomy the law gives them (c. 586), and the community resents it.`, 'bad');
    if (choice === 'ignore') return addLog(s, 'You do not answer; the dispute simmers, then passes.');
    return addLog(bump(s, { faith: 0.2 }), `You write that the governance of the ${hname(s, ev.data?.house)} is their own (c. 586), commend them to their superiors, and promise your prayers. Peace returns.`, 'good');
  },
});

registerEvent({
  kind: 'religious-family', category: 'admin',
  title: () => 'A novice’s parents',
  text: (ev, s) => `The parents of a young ${ev.data?.house === 'nuns' ? 'woman who has entered' : 'man who has entered'} the ${hname(s, ev.data?.house)} come to you in distress: they want you to order the community to send their child home.`,
  options: () => [
    { id: 'listen', label: 'Listen to them, and explain their child’s freedom', detail: 'An adult freely tests a vocation; you may offer to visit.' },
    { id: 'order', label: 'Tell the superior to send the novice home', detail: 'Not yours to command, and not the novice’s will.' },
  ],
  fallback: () => 'listen',
  apply: (s, ev, choice) => choice === 'order'
    ? addLog(bump(s, { faith: -0.4 }), `You ask the ${hname(s, ev.data?.house)} to send the novice home. They decline, rightly; the novice is free, and the community is not yours to command (c. 586).`, 'bad')
    : addLog(bump(s, { engagement: 0.3 }), 'You listen long to the parents and explain that their child is free to test a vocation; you offer to visit with them. They leave calmer.', 'good'),
});

registerEvent({
  kind: 'religious-apostolate', category: 'admin',
  title: (ev, s) => `The ${hname(s, ev.data?.house)} asks your consent`,
  text: (ev, s) => `The ${hname(s, ev.data?.house)} would like to open a small retreat center for the young. A change in the work for which a house was founded needs your consent (c. 612).`,
  options: () => [
    { id: 'consent', label: 'Consent', detail: 'More guests and vocations; a little less silence for them.' },
    { id: 'decline', label: 'Decline', detail: 'Their founding purpose stays as it was.' },
  ],
  fallback: () => 'consent',
  apply: (s, ev, choice) => choice === 'consent'
    ? addLog(bump(s, { engagement: 1 }), `You consent (c. 612): the ${hname(s, ev.data?.house)} opens its doors to young people on retreat.`, 'good')
    : addLog(s, `You decline; the ${hname(s, ev.data?.house)} keeps to its founding purpose.`),
});

registerEvent({
  kind: 'religious-report', category: 'admin',
  title: () => 'A monastery’s financial report',
  text: (_ev, s) => `The ${hname(s, 'nuns')}, an autonomous monastery of nuns, sends you its yearly financial report, as the law requires (c. 637).`,
  options: () => [
    { id: 'review', label: 'Review it with your Finance Officer', detail: 'A little help where it is needed.' },
    { id: 'file', label: 'File it', detail: 'Received, unread.' },
  ],
  fallback: () => 'review',
  apply: (s, _ev, choice) => choice === 'review'
    ? addLog(bump(s, { faith: 0.1 }), `You review the report of the ${hname(s, 'nuns')}; their roof needs work, and a benefactor is found.`)
    : addLog(s, 'The report is filed.'),
});

registerEvent({
  kind: 'religious-aging', category: 'admin',
  title: () => 'A community growing old',
  text: (_ev, s) => `The ${hname(s, 'nuns')} has only ${house(s, 'nuns')?.members ?? 'a few'} nuns, most of them elderly. Under Cor orans (2018), a monastery that can no longer live its life is helped by affiliation with another, through the Holy See; suppressing it is Rome’s to decide, not yours.`,
  options: () => [
    { id: 'affiliate', label: 'Ask the Holy See for an affiliation with a thriving monastery', detail: 'Help, and perhaps new members.' },
    { id: 'close', label: 'Close the monastery yourself', detail: 'Not within your power.' },
    { id: 'wait', label: 'Wait', detail: 'They carry on as they can.' },
  ],
  fallback: () => 'affiliate',
  apply: (s, _ev, choice) => {
    if (choice === 'close') return addLog(bump(s, { faith: -0.5 }), 'You cannot suppress a monastery of nuns; that belongs to the Holy See (Cor orans). Your letter only grieves them.', 'bad');
    if (choice === 'wait') return addLog(s, 'The nuns carry on as they can.');
    return addLog(schedule(s, { week: s.weekStart + 20 * 7, kind: 'religious-affiliated', data: {} }), 'You ask the Dicastery for Consecrated Life for an affiliation (Cor orans).');
  },
});
registerScheduled('religious-affiliated', (s) => {
  const r = religiousOf(s);
  const h = r.houses.nuns;
  if (!h) return s;
  return addLog(withRel(s, { ...r, houses: { ...r.houses, nuns: { ...h, members: h.members + 4 } } }), `Rome affiliates the ${h.name} with a thriving monastery, which sends four nuns to strengthen it.`, 'good');
});

export { CONTEMPLATIVES };
