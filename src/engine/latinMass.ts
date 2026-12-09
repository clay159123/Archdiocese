import { popeLeaning } from './pope';
import { optionOf } from './synod';
import type { GameState, LatinSite } from '../types';
import { addLog, clamp } from './log';
import { bump, cheer, openEvent, registerEvent, registerOpener, registerScheduled, schedule } from './events';
import { randomRange } from './rng';
import { isPriest, titleOf } from './clergy';
import { effectiveSkills } from './archbishop';
import { dn } from './calendar/dates';

// The Mass of the 1962 Missal (8a), under Traditionis custodes (2021): the diocesan bishop alone authorizes it (art. 2),
// for groups already attached to it, in places that are not parish churches, on days he sets, with a priest delegate
// (art. 3); not for new groups (art. 3 §6); a priest ordained after July 16, 2021 needs Rome's consent (art. 4), and a
// priest ordained before asks the bishop (art. 5). The 2023 rescript reserves to the Holy See the use of a parish church
// and the permission for newly ordained priests. Pope Leo XIV keeps the decree (Nov. 2026) and its dispensations; it is
// reported that Rome grants bishops two-year, renewable exemptions. The Fraternity of St. Peter and the Institute of
// Christ the King use the 1962 books by their own right, and may be invited to serve a church by agreement.

export const TC_DATE_YEAR = 2021;
const BASE_ODDS = 0.65;
/** A Pope who is a guardian of tradition grants readily (11c). */
const romeOdds = (s: GameState) => (popeLeaning(s) === 'tradition' ? 0.92 : BASE_ODDS);

export const latin = (s: GameState) => s.latinMass ?? { sites: [] };
const addSite = (s: GameState, site: LatinSite): GameState => ({ ...s, latinMass: { ...latin(s), sites: [...latin(s).sites.filter((x) => x.id !== site.id), site] } });
const dropSite = (s: GameState, id: string): GameState => ({ ...s, latinMass: { ...latin(s), sites: latin(s).sites.filter((x) => x.id !== id) } });

/** Churches that are not parish churches, where you may authorize it yourself. */
export function freeChurches(s: GameState): { id: string; label: string }[] {
  const out: { id: string; label: string }[] = [{ id: 'convent', label: 'the chapel of the Little Sisters of the Poor' }];
  const cath = s.parishes.find((p) => p.id === 'cathedral');
  if (cath?.church) out.push({ id: 'cathedral', label: `the ${cath.name}` });
  // Old churches kept as chapels after a merger.
  for (const id of s.mergedFrom ?? []) if (!id.startsWith('considered-')) out.push({ id: `chapel-${id}`, label: `the old church of ${id.replace(/-/g, ' ')}, now a chapel` });
  return out.filter((c) => !latin(s).sites.some((x) => x.place === c.id));
}

/** The archbishop's own tie to the old Mass: a member of the Fraternity or the Institute. */
const tradArchbishop = (s: GameState) => ['fssp', 'icksp'].includes(s.archbishop?.order ?? '');

/** Families attending the 1962 Mass, across the archdiocese. */
export const attached = (s: GameState) => latin(s).sites.reduce((n, x) => n + x.families, 0);

/** A delegate who can celebrate it: Latin, and ideally drawn to tradition. */
export function delegateProblem(s: GameState, id: string): string | null {
  const c = s.clergy.find((x) => x.id === id);
  if (!c || !isPriest(c) || c.status !== 'active') return 'A priest in active ministry.';
  if (!c.languages.includes('Latin')) return 'He must know Latin to celebrate it worthily.';
  if (c.ordained > TC_DATE_YEAR) return 'Ordained after July 2021: he needs Rome’s permission first (art. 4; 2023 rescript).';
  return null;
}

export function setDelegate(s: GameState, siteId: string, priestId: string): GameState {
  if (delegateProblem(s, priestId)) return s;
  const c = s.clergy.find((x) => x.id === priestId)!;
  const next = { ...s, latinMass: { ...latin(s), sites: latin(s).sites.map((x) => (x.id === siteId ? { ...x, priest: priestId } : x)) } };
  return addLog(cheer(next, c.traits.includes('traditional') ? 6 : 1, (id) => id === priestId), `${titleOf(c)} is named your delegate for the Mass of 1962 (Traditionis custodes, art. 3 §4).`);
}

export function endSite(s: GameState, id: string): GameState {
  const site = latin(s).sites.find((x) => x.id === id);
  if (!site) return s;
  return addLog(bump(dropSite(s, id), { engagement: -1.5 }), `You end the Mass of 1962 at ${site.label}. Its ${site.families} families grieve; some go to other dioceses.`, 'bad');
}

/** Authorize it at a church that is not a parish church: yours to decide (art. 3 §2). */
export function authorizeAt(s: GameState, place: string): GameState {
  const c = freeChurches(s).find((x) => x.id === place);
  if (!c) return s;
  // Even-handed: its families are grateful; some priests and parish councils are uneasy.
  const next = cheer(addSite(s, { id: `tlm-${place}`, place, label: c.label, families: 60, since: s.weekStart }), -1, (id) => !s.clergy.find((x) => x.id === id)?.traits.includes('traditional'));
  return addLog(next, `You authorize a Sunday Mass of 1962 at ${c.label} for the faithful attached to it. Some of your priests are uneasy.`, 'good');
}

/** Invite the Fraternity of St. Peter or the Institute of Christ the King to serve a church, by agreement. */
export function inviteSociety(s: GameState, society: 'fssp' | 'icksp', place: string): GameState {
  const c = freeChurches(s).find((x) => x.id === place);
  if (!c) return s;
  const name = society === 'fssp' ? 'the Priestly Fraternity of St. Peter' : 'the Institute of Christ the King';
  return addLog(cheer(addSite(s, { id: `tlm-${place}`, place, label: c.label, families: 120, since: s.weekStart, society }), -1, (id) => !s.clergy.find((x) => x.id === id)?.traits.includes('traditional')), `By agreement, ${name} will serve ${c.label}: daily Mass, confessions, and the old rites, by their own right. Their priests come at their own expense.`, 'good');
}

// ---- Requests (always yours) ----

registerEvent({
  kind: 'tlm-renewal',
  category: 'doctrine',
  title: (_ev, s) => `The Latin Mass at ${s.parishes.find((p) => p.id === 'st-therese')?.name ?? 'a parish'}`,
  text: (_ev, s) =>
    `Since 2007 a group of about 90 families has attended the Mass of 1962 at ${s.parishes.find((p) => p.id === 'st-therese')?.name ?? 'a parish'}, a parish church. Rome’s dispensation for it, granted in 2023, ends this spring. Under the 2023 rescript only the Holy See can allow it to stay in a parish church.`,
  options: (_ev, s) => [
    { id: 'rome', label: 'Ask Rome to renew it for two years', detail: 'Rome has been granting these more readily under Pope Leo, but may refuse.' },
    ...(freeChurches(s).length ? [{ id: 'move', label: `Move it to ${freeChurches(s)[0].label}`, detail: 'Yours to authorize: not a parish church. Some families will not follow.' }] : []),
    { id: 'end', label: 'Let it end', detail: 'The families must find the old Mass elsewhere, or not at all.' },
  ],
  fallback: () => 'rome',
  apply: (s, _ev, choice, rnd) => {
    const site: LatinSite = { id: 'tlm-st-therese', place: 'parish:st-therese', label: s.parishes.find((p) => p.id === 'st-therese')?.name ?? 'St. Thérèse', families: 90, since: dn(2007, 8, 14), priest: s.clergy.find((c) => c.traits.includes('traditional') && !delegateProblem(s, c.id))?.id };
    if (choice === 'end') return addLog(bump(s, { engagement: -1.2 }), 'You let the Mass of 1962 at St. Thérèse end. Its families grieve.', 'bad');
    if (choice === 'move') {
      const c = freeChurches(s)[0];
      return addLog(addSite(s, { ...site, id: `tlm-${c.id}`, place: c.id, label: c.label, families: 70 }), `The Mass of 1962 moves to ${c.label}. Most of its families follow.`);
    }
    const granted = rnd() < romeOdds(s) + (tradArchbishop(s) ? 0.1 : 0) + ((s.archbishop ? effectiveSkills(s.archbishop).diplomacy : 5) - 5) * 0.03;
    return addLog(schedule(addSite(s, site), { week: s.weekStart + 8 * 7, kind: 'tlm-rome', data: { site: site.id, granted: granted ? 1 : 0 } }), 'You ask the Dicastery for Divine Worship to renew the dispensation for St. Thérèse.');
  },
});

registerScheduled('tlm-rome', (s, e) => {
  const site = latin(s).sites.find((x) => x.id === e.data?.site);
  if (!site) return s;
  if (Number(e.data?.granted)) {
    const next = { ...s, latinMass: { ...latin(s), sites: latin(s).sites.map((x) => (x.id === site.id ? { ...x, until: s.weekStart + 104 * 7 } : x)) } };
    return addLog(next, `The Dicastery for Divine Worship grants the dispensation for ${site.label} for two years, renewable.`, 'good');
  }
  return addLog(bump(dropSite(s, site.id), { engagement: -1 }), `The Dicastery declines to extend the dispensation for ${site.label}. The Mass of 1962 there must end; you look for another church for its families.`, 'bad');
});

registerEvent({
  kind: 'tlm-priest',
  category: 'doctrine',
  title: (ev, s) => `${s.clergy.find((c) => c.id === ev.data?.priest)?.name ? titleOf(s.clergy.find((c) => c.id === ev.data?.priest)!) : 'A priest'} asks to celebrate the Mass of 1962`,
  text: (ev, s) => {
    const c = s.clergy.find((x) => x.id === ev.data?.priest);
    if (!c) return '';
    const after = c.ordained > TC_DATE_YEAR;
    return `${titleOf(c)} asks to celebrate the Mass of 1962${latin(s).sites.length ? ' for the faithful attached to it' : ''}. ${after ? 'Ordained after July 2021, he needs the Holy See’s permission, which you would ask for him (art. 4; 2023 rescript).' : 'Ordained before July 2021, he asks you (art. 5).'}${c.languages.includes('Latin') ? '' : ' He would need to learn Latin.'}`;
  },
  options: (ev, s) => {
    const c = s.clergy.find((x) => x.id === ev.data?.priest);
    const after = c ? c.ordained > TC_DATE_YEAR : false;
    return [
      { id: 'yes', label: after ? 'Ask Rome for him' : 'Grant it', detail: 'He may celebrate it where you have authorized it.' },
      { id: 'no', label: 'Decline', detail: 'He accepts it, with some sorrow.' },
    ];
  },
  // The usual course follows your policy for the Mass of 1962 (9e).
  fallback: (_ev, s) => (optionOf(s, 'latin-policy') === 'generous' ? 'yes' : 'no'),
  apply: (s, ev, choice, rnd) => {
    const c = s.clergy.find((x) => x.id === ev.data?.priest);
    if (!c) return s;
    if (choice === 'no') return addLog(cheer(s, -4, (id) => id === c.id), `You decline ${titleOf(c)}’s request.`);
    const after = c.ordained > TC_DATE_YEAR;
    if (after && rnd() > romeOdds(s)) return addLog(cheer(s, -2, (id) => id === c.id), `Rome declines permission for ${titleOf(c)} to celebrate the Mass of 1962.`);
    const next = { ...s, latinMass: { ...latin(s), priests: [...(latin(s).priests ?? []), c.id] } };
    return addLog(cheer(next, 6, (id) => id === c.id), `${titleOf(c)} may celebrate the Mass of 1962${after ? ', with the Holy See’s permission' : ''}.`, 'good');
  },
});

registerEvent({
  kind: 'tlm-group',
  category: 'doctrine',
  title: () => 'A new group asks for the Latin Mass',
  text: () => 'Young families from several parishes, about forty of them, write asking for a Sunday Mass of 1962. Traditionis custodes does not allow you to authorize new groups (art. 3 §6); you may welcome them to an existing Mass, or ask Rome.',
  options: (_ev, s) => [
    ...(latin(s).sites.length ? [{ id: 'welcome', label: `Welcome them to the Mass at ${latin(s).sites[0].label}`, detail: 'Within the law; the Mass grows.' }] : []),
    { id: 'rome', label: 'Ask Rome for a dispensation', detail: 'Rome may agree, for two years.' },
    { id: 'no', label: 'Decline, kindly', detail: 'They are grieved; some go to the Society of St. Pius X, outside full communion.' },
  ],
  fallback: (_ev, s) => (optionOf(s, 'latin-policy') === 'restrictive' ? 'no' : latin(s).sites.length ? 'welcome' : optionOf(s, 'latin-policy') === 'generous' ? 'rome' : 'no'),
  apply: (s, _ev, choice, rnd) => {
    if (choice === 'welcome') {
      const site = latin(s).sites[0];
      return addLog({ ...s, latinMass: { ...latin(s), sites: latin(s).sites.map((x) => (x === site ? { ...x, families: x.families + 40 } : x)) } }, `The new families join the Mass of 1962 at ${site.label}.`, 'good');
    }
    if (choice === 'no') return addLog(bump(s, { engagement: -0.6 }), 'You decline the new group’s request. Some of the families begin going to a chapel of the Society of St. Pius X.', 'bad');
    if (rnd() < romeOdds(s) - 0.15) {
      const c = freeChurches(s)[0];
      if (c) return addLog(addSite(s, { id: `tlm-${c.id}`, place: c.id, label: c.label, families: 40, since: s.weekStart, until: s.weekStart + 104 * 7 }), `Rome grants a two-year dispensation: the new group may have its Mass at ${c.label}.`, 'good');
    }
    return addLog(bump(s, { engagement: -0.4 }), 'Rome does not grant a dispensation for a new group.');
  },
});

registerOpener('tlm-renewal', (s) => openEvent(s, { kind: 'tlm-renewal', week: s.weekStart, due: s.weekStart + 28 }));
registerOpener('tlm-group', (s) => openEvent(s, { kind: 'tlm-group', week: s.weekStart, due: s.weekStart + 28 }));
registerOpener('tlm-priest', (s) => {
  const c = s.clergy.find((x) => x.traits.includes('traditional') && x.status === 'active') ?? s.clergy.find((x) => isPriest(x) && x.status === 'active');
  return c ? openEvent(s, { kind: 'tlm-priest', week: s.weekStart, due: s.weekStart + 28, data: { priest: c.id } }) : s;
});

// ---- Each week ----

export function advanceLatinMass(state: GameState): GameState {
  let seed = state.rngSeed;
  const rnd = () => {
    const [v, n] = randomRange(seed, 0, 1);
    seed = n;
    return v;
  };
  let s = state;
  const L = latin(s);
  // The existing group at St. Thérèse: its dispensation runs out in the spring of 2026.
  if (!L.started && s.weekStart >= dn(2026, 1, 1) && s.parishes.some((p) => p.id === 'st-therese')) {
    s = openEvent({ ...s, latinMass: { ...L, started: true } }, { kind: 'tlm-renewal', week: s.weekStart, due: s.weekStart + 8 * 7 });
    s = addLog(s, `A letter about the Latin Mass at ${s.parishes.find((p) => p.id === 'st-therese')?.name}. See your agenda.`);
  }
  // Now and then a priest asks, or a new group (rare: once in a few years each).
  const trad = s.clergy.filter((c) => isPriest(c) && c.status === 'active' && c.traits.includes('traditional') && !latin(s).priests?.includes(c.id));
  if (trad.length && rnd() < 0.006 && !s.events?.some((e) => e.kind === 'tlm-priest')) s = openEvent(s, { kind: 'tlm-priest', week: s.weekStart, due: s.weekStart + 6 * 7, data: { priest: trad[0].id } });
  if (rnd() < 0.004 && !s.events?.some((e) => e.kind === 'tlm-group')) s = openEvent(s, { kind: 'tlm-group', week: s.weekStart, due: s.weekStart + 6 * 7 });
  // Dispensations that end: renew them, or the Mass must move.
  for (const site of latin(s).sites.filter((x) => x.until && s.weekStart >= x.until)) {
    const granted = rnd() < romeOdds(s) + 0.1;
    s = { ...s, latinMass: { ...latin(s), sites: latin(s).sites.map((x) => (x === site ? { ...x, until: undefined } : x)) } };
    s = schedule(addLog(s, `The dispensation for ${site.label} has run its two years; the chancery asks Rome to renew it.`), { week: s.weekStart + 6 * 7, kind: 'tlm-rome', data: { site: site.id, granted: granted ? 1 : 0 } });
  }
  // Its fruits: the families attached to it are engaged; some young men hear a call there.
  const fam = attached(s);
  if (fam) s = { ...s, resources: { ...s.resources, engagement: clamp(s.resources.engagement + fam * 0.00002, 0, 100), faith: clamp(s.resources.faith + fam * 0.00001, 0, 100) } };
  return { ...s, rngSeed: seed };
}

/** Its draw on vocations: young men from the families attached to it. */
export const latinVocations = (s: GameState) => 1 + Math.min(0.15, attached(s) / 1500);

