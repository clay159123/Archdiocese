import type { Cleric, GameState } from '../types';
import type { ActiveCommunity, Active } from './activeFx';
import { activeStateOf, activeWeek } from './activeFx';
export { activeStateOf, activeWeek };
import { ACTIVE_ORDERS, WORKS, activeOf, type WorkKind } from '../data/activeOrders';
import { addLog, clamp, formatMoney } from './log';
import { bump, openEvent, registerEvent, registerOpener } from './events';
import { randomRange } from './rng';
import { holderOf } from './curia';
import { titleOf } from './clergy';
import { queueDoc } from './letters';
import { DEFAULT_APPEARANCE } from '../data/vestments/options';

// Religious life, part two (10b): active orders and societies, one community per kind of work, serving by written
// agreement with you (c. 681 §2). A parish entrusted to a clerical institute has its pastor presented by the order's
// superior (c. 520, 682 §1). Either side may end the agreement, with notice.

export type { ActiveCommunity, ActiveInvite, Active } from './activeFx';

const withActive = (s: GameState, a: Active): GameState => ({ ...s, active: a });

export function activeBlocked(s: GameState, orderId: string, parishId?: string): string | null {
  const o = activeOf(orderId);
  if (!o) return 'Unknown order.';
  const a = activeStateOf(s);
  if (a.communities[o.work]) return `${WORKS[o.work].label} is already entrusted to the ${activeOf(a.communities[o.work]!.order)?.name}. End that agreement first.`;
  if (a.invites[o.work]) return 'An invitation for this work is awaiting an answer.';
  if (o.work === 'parish' && (!parishId || parishId === 'cathedral' || !s.parishes.some((p) => p.id === parishId && !p.church))) return 'Choose a parish to entrust to them (not the cathedral).';
  if (o.work === 'schools' && !Object.keys(s.institutions?.schools ?? { cathedral: 1 }).length) return 'There are no parish schools.';
  if (s.resources.treasury < o.start) return `They need a house: ${formatMoney(o.start)}, which the treasury cannot pay.`;
  return null;
}

export function activeChance(s: GameState, orderId: string): number {
  const o = activeOf(orderId)!;
  let p = 0.35 + s.resources.faith / 200;
  if (o.affinity && s.archbishop?.order === o.affinity) p += 0.25;
  if (holderOf(s, 'consecratedLife')) p += 0.1;
  return clamp(p, 0.05, 0.95);
}

/** You write to the provincial, offering a written agreement (c. 681 §2). */
export function inviteActive(s: GameState, orderId: string, parishId?: string): GameState {
  if (activeBlocked(s, orderId, parishId)) return s;
  const o = activeOf(orderId)!;
  const a = activeStateOf(s);
  const [roll, seed] = randomRange(s.rngSeed, 0, 1);
  const next = withActive({ ...s, rngSeed: seed, resources: { ...s.resources, treasury: s.resources.treasury - o.start } },
    { ...a, invites: { ...a.invites, [o.work]: { order: orderId, parishId, week: s.weekStart + 10 * 7, answer: roll } } });
  const where = o.work === 'parish' ? ` to take ${s.parishes.find((p) => p.id === parishId)?.name}` : ` for ${WORKS[o.work].label.toLowerCase()}`;
  return addLog(next, `You write to the superiors of the ${o.name}${where}, proposing a written agreement (c. 681 §2). Their answer will take about ten weeks.`);
}

const COMMUNITY: Record<string, string> = {
  ofm: 'Order of Friars Minor (Franciscans)', cap: 'Order of Friars Minor Capuchin (Capuchins)', op: 'Order of Preachers (Dominicans)',
  ocarm: 'Order of Carmelites', sj: 'Society of Jesus (Jesuits)', cssr: 'Congregation of the Most Holy Redeemer (Redemptorists)',
};

function newPriest(s: GameState, o: ReturnType<typeof activeOf> & object, name: string, role: 'pastor' | 'vicar', parishId: string, i: number): Cleric {
  const year = new Date(s.weekStart * 86_400_000).getUTCFullYear();
  const [p, a, pa, l] = o.priests!.skills;
  const age = role === 'pastor' ? 54 : 36;
  return {
    id: `${o.id}-${role}-${s.weekStart}-${i}`, name, kind: 'religious', status: 'active', born: year - age, ordained: year - age + 29,
    community: COMMUNITY[o.id] ?? o.name, postnominal: o.postnominal,
    skills: { preaching: role === 'pastor' ? p : p - 1, administration: role === 'pastor' ? a : a - 1, pastoral: pa, liturgy: l },
    languages: ['English', 'Latin'], degrees: [], health: 88, morale: 78, traits: [o.priests!.trait], known: [o.priests!.trait],
    appearance: { ...DEFAULT_APPEARANCE.priest, beard: i % 2 ? 'short' : 'none' },
    assignment: { parishId, role, since: year },
    history: [{ year, text: `${role === 'pastor' ? 'Presented as pastor' : 'Sent as parochial vicar'} by his provincial, under the agreement with the archdiocese` }],
  };
}

/** Each week: answers; and now and then, a provincial who must ask about withdrawing. */
export function advanceActive(state: GameState): GameState {
  let s = state;
  let a = activeStateOf(s);
  for (const work of Object.keys(a.invites) as WorkKind[]) {
    const inv = a.invites[work];
    if (!inv || s.weekStart < inv.week) continue;
    const o = activeOf(inv.order)!;
    const invites = { ...a.invites, [work]: undefined };
    if (inv.answer >= activeChance(s, inv.order)) {
      a = { ...a, invites };
      s = addLog(withActive(bump(s, { treasury: o.start }), a), `The ${o.name} decline, with regret: they have not the members to send now.${o.start ? ' The house is not needed; its cost is returned.' : ''}`);
      continue;
    }
    const community = { order: o.id, since: s.weekStart, parishId: inv.parishId } as ActiveCommunity;
    if (work === 'parish' && o.priests && inv.parishId) {
      // Their pastor is presented by the provincial (c. 520, 682 §1); your pastor there is freed for another post.
      const year = new Date(s.weekStart * 86_400_000).getUTCFullYear();
      const pastor = newPriest(s, o, o.priests.pastor, 'pastor', inv.parishId, 0);
      const vicar = newPriest(s, o, o.priests.vicar, 'vicar', inv.parishId, 1);
      const freed = s.clergy.find((c) => c.status === 'active' && c.assignment.parishId === inv.parishId && c.assignment.role === 'pastor');
      s = { ...s, clergy: [...s.clergy.map((c) => (c.id === freed?.id ? { ...c, assignment: { role: 'none' as const, since: year } } : c)), pastor, vicar] };
      community.clergy = [pastor.id, vicar.id];
      if (freed) s = addLog(s, `${titleOf(freed)} hands over the parish and is free for another post (Clergy, Assignments).`);
    }
    a = { ...a, invites, communities: { ...a.communities, [work]: community } };
    s = withActive(s, a);
    s = queueDoc(s, 'foundation', `Agreement with the ${o.name} (c. 681 §2)`, { name: o.name });
    s = addLog(bump(s, { faith: 0.5, engagement: 1 }), `The ${o.name} (${o.postnominal}) accept: ${o.work === 'parish' ? `Fr. ${o.priests!.pastor}, ${o.postnominal}, is presented as pastor of ${s.parishes.find((p) => p.id === inv.parishId)?.name}, with Fr. ${o.priests!.vicar}, ${o.postnominal}` : 'they come. ' + WORKS[o.work].about}${o.work === 'parish' ? '.' : ''} The agreement is on your desk.`, 'good');
  }
  // Now and then a provincial, short of men or sisters, must ask whether to withdraw.
  const [v, seed] = randomRange(s.rngSeed, 0, 1);
  s = { ...s, rngSeed: seed };
  const works = (Object.keys(a.communities) as WorkKind[]).filter((w) => a.communities[w]);
  if (works.length && !(s.events ?? []).some((e) => e.kind === 'active-withdraw') && v < works.length / 300) {
    s = openEvent(s, { kind: 'active-withdraw', week: s.weekStart, due: s.weekStart + 28, data: { work: works[Math.floor(v * 300) % works.length] } });
  }
  return s;
}

/** You end the agreement, with notice: they go, and a parish needs a diocesan pastor again. */
export function endAgreement(s: GameState, work: WorkKind, why = 'You end the agreement'): GameState {
  const a = activeStateOf(s);
  const c = a.communities[work];
  if (!c) return s;
  const o = activeOf(c.order)!;
  const leaving = new Set(c.clergy ?? []);
  const clergy = s.clergy.map((x) => (leaving.has(x.id) && x.status === 'active' ? { ...x, leaving: { week: s.weekStart + 4 * 7, why: 'recalled by his provincial at the end of the agreement' } } : x));
  const next = withActive({ ...s, clergy }, { ...a, communities: { ...a.communities, [work]: undefined } });
  return addLog(bump(next, { engagement: -1 }), `${why} with the ${o.name}: ${o.work === 'parish' ? 'their priests leave in four weeks, and the parish will need a diocesan pastor' : 'they leave'}. The people miss them.`, 'bad');
}

registerOpener('active-withdraw', (s) => {
  const w = (Object.keys(activeStateOf(s).communities) as WorkKind[])[0];
  return w ? openEvent(s, { kind: 'active-withdraw', week: s.weekStart, due: s.weekStart + 28, data: { work: w } }) : s;
});

registerEvent({
  kind: 'active-withdraw', category: 'admin',
  title: (ev, s) => `The ${activeOf(activeStateOf(s).communities[ev.data?.work as WorkKind]?.order ?? '')?.name ?? 'community'} may withdraw`,
  text: (ev, s) => {
    const o = activeOf(activeStateOf(s).communities[ev.data?.work as WorkKind]?.order ?? '');
    return `The provincial of the ${o?.name ?? 'community'} writes: they are short of members, and must consider withdrawing from the archdiocese within the year.`;
  },
  options: () => [
    { id: 'plead', label: 'Write to the provincial, asking them to stay', detail: 'Often enough; a word on what they mean to the people.' },
    { id: 'support', label: `Offer support for their house (${formatMoney(60_000)})`, detail: 'Makes it easier for them to stay.' },
    { id: 'release', label: 'Thank them, and let them go', detail: 'The agreement ends.' },
  ],
  fallback: () => 'plead',
  apply: (s, ev, choice, rnd) => {
    const w = ev.data?.work as WorkKind;
    if (choice === 'release') return endAgreement(s, w, 'With thanks you release them from the agreement');
    if (choice === 'support') return addLog(bump(s, { treasury: -60_000 }), 'With your support for their house, the provincial agrees to stay.', 'good');
    return rnd() < 0.65 ? addLog(s, 'Moved by your letter, the provincial finds a way to stay.', 'good') : endAgreement(s, w, 'The provincial cannot spare them; the agreement ends');
  },
});

export { ACTIVE_ORDERS };
