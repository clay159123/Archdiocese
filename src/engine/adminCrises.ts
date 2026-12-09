import { pastoralDelay, seekConsent } from './councils';
import type { GameState, Parish } from '../types';
import { addLog, clamp, formatMoney } from './log';
import { bump, nextStep, openEvent, registerEvent, registerScheduled, schedule } from './events';
import { parishById, registerCrisis, setParish } from './crisisEvents';
import { effectiveSkills } from './archbishop';
import { holderOf } from './curia';
import { parishRef } from './clergy';
import { toYMD } from './calendar/dates';
import { HOLY_SEE_LIMIT } from './cathedralProject';

// Administrative crises (6b). The councils vote on sales (9a).
// - A parish is merged or suppressed only after hearing the Presbyteral Council (c. 515 §2); a church is relegated to
//   profane use only for grave cause, after hearing the council and with the consent of those with rights (c. 1222 §2).
//   The faithful may seek recourse against the decree to the Dicastery for the Clergy (c. 1732-1739).
// - Alienation beyond the minimum needs the consent of the finance council and the college of consultors; beyond the
//   maximum, the permission of the Holy See too (c. 1292 §1); acts of extraordinary administration likewise (c. 1277).

const gov = (s: GameState) => (s.archbishop ? effectiveSkills(s.archbishop).governance : 5);
const pick = <T,>(list: T[], weights: number[], rnd: () => number): T => {
  let r = rnd() * weights.reduce((a, b) => a + b, 0);
  return list.find((_, i) => (r -= weights[i]) < 0) ?? list[0];
};
const outside = (s: GameState) => s.parishes.filter((p) => p.id !== 'cathedral');

// ---- Fire ----

const rebuildCost = (p: Parish) => Math.round((400_000 + p.families * 120) / 10_000) * 10_000;

registerCrisis({
  kind: 'fire',
  weight: () => 0.25,
  open: (s, rnd) => {
    const p = pick(s.parishes, s.parishes.map((x) => 100 - x.condition + 10), rnd);
    let next = setParish(s, p.id, (x) => ({ ...x, condition: clamp(x.condition - 40, 0, 100), attendance: clamp(x.attendance - 2, 2, 60) }));
    next = openEvent(next, { kind: 'fire', week: s.weekStart, due: s.weekStart + 21, data: { parish: p.id } });
    return addLog(next, `Fire at ${parishRef(p.name)}. An electrical fault in the sacristy; no one is hurt, but the church is badly damaged. See your agenda.`, 'bad');
  },
});

registerEvent({
  kind: 'fire',
  category: 'admin',
  title: (ev, s) => `After the fire at ${parishRef(parishById(s, ev.data?.parish)?.name) ?? 'a parish'}`,
  text: (ev, s) => {
    const p = parishById(s, ev.data?.parish);
    return p ? `The church is standing, but the sanctuary and roof are ruined. The insurer will pay most of a rebuild (${formatMoney(rebuildCost(p))}); the archdiocese pays the deductible and what the policy does not cover. Meanwhile, where do the people go to Mass?` : '';
  },
  options: (ev, s) => {
    const p = parishById(s, ev.data?.parish);
    const c = p ? rebuildCost(p) : 0;
    return [
      { id: 'rebuild', label: `Rebuild as it was (the archdiocese pays ${formatMoney(c * 0.3)})`, detail: 'Mass in the school gym for six months, then home.' },
      { id: 'better', label: `Rebuild better than before (${formatMoney(c * 0.55)})`, detail: 'A finer church than the one that burned: the people are proud of it.' },
      { id: 'neighbor', label: 'Send the people to the neighboring parish for now, and decide later', detail: 'No cost now; many will not come back. The building waits.' },
    ];
  },
  fallback: () => 'rebuild',
  apply: (s, ev, choice) => {
    const p = parishById(s, ev.data?.parish);
    if (!p) return s;
    const c = rebuildCost(p);
    if (choice === 'neighbor') {
      const next = setParish(s, p.id, (x) => ({ ...x, attendance: clamp(x.attendance - 4, 2, 60), families: Math.round(x.families * 0.94) }));
      return addLog(next, `The people of ${parishRef(p.name)} go to Mass at the next parish while the burned church stands empty.`, 'bad');
    }
    const better = choice === 'better';
    const next = bump(s, { treasury: -Math.round(c * (better ? 0.55 : 0.3)) });
    return addLog(schedule(next, { week: s.weekStart + 26 * 7, kind: 'fire-rebuilt', data: { parish: p.id, better: better ? 1 : 0 } }), `Rebuilding begins at ${parishRef(p.name)}${better ? ', finer than before' : ''}. Masses are in the school gym until it is done.`);
  },
});

registerScheduled('fire-rebuilt', (s, e) => {
  const p = parishById(s, e.data?.parish);
  if (!p) return s;
  const better = Number(e.data?.better) === 1;
  const next = setParish(bump(s, { engagement: better ? 1.2 : 0.4 }), p.id, (x) => ({ ...x, condition: better ? 100 : clamp(x.condition + 45, 0, 100), attendance: clamp(x.attendance + (better ? 3 : 2), 2, 60) }));
  return addLog(next, `You bless the restored church of ${parishRef(p.name)}, and the people come home.`, 'good');
});

// ---- Asbestos ----

registerCrisis({
  kind: 'asbestos',
  weight: (s) => (s.parishes.some((p) => p.condition < 65) ? 0.3 : 0.1),
  open: (s, rnd) => {
    const p = pick(s.parishes, s.parishes.map((x) => Math.max(1, 80 - x.condition)), rnd);
    return addLog(openEvent(s, { kind: 'asbestos', week: s.weekStart, due: s.weekStart + 21, data: { parish: p.id, cost: Math.round((60_000 + p.families * 15) / 1000) * 1000 } }), `Asbestos is found in the parish hall at ${parishRef(p.name)}, during work on the heating. See your agenda.`, 'bad');
  },
});

registerEvent({
  kind: 'asbestos',
  category: 'admin',
  title: (ev, s) => `Asbestos at ${parishRef(parishById(s, ev.data?.parish)?.name) ?? 'a parish'}`,
  text: (ev) => `The old pipe insulation and floor tiles in the hall contain asbestos. Safe while undisturbed; the law requires licensed abatement before the work can go on. Full removal: ${formatMoney(Number(ev.data?.cost))}.`,
  options: (ev) => [
    { id: 'remove', label: `Remove it all (${formatMoney(Number(ev.data?.cost))})`, detail: 'Done once, done right. The hall reopens in a month.' },
    { id: 'seal', label: `Seal it in place (${formatMoney(Number(ev.data?.cost) * 0.35)})`, detail: 'Legal and cheaper; it may have to come out later.' },
    { id: 'close', label: 'Close the hall', detail: 'No cost. Religious education, funerals lunches, and the food pantry have nowhere to go.' },
  ],
  fallback: () => 'seal',
  apply: (s, ev, choice, rnd) => {
    const p = parishById(s, ev.data?.parish);
    if (!p) return s;
    const cost = Number(ev.data?.cost);
    if (choice === 'remove') return addLog(setParish(bump(s, { treasury: -cost }), p.id, (x) => ({ ...x, condition: clamp(x.condition + 6, 0, 100) })), `The asbestos is removed from the hall at ${parishRef(p.name)} (${formatMoney(cost)}).`, 'good');
    if (choice === 'seal') {
      let next = bump(s, { treasury: -Math.round(cost * 0.35) });
      if (rnd() < 0.3) next = schedule(next, { week: s.weekStart + Math.round(30 + rnd() * 40) * 7, kind: 'reopen-crisis', data: { kind: 'asbestos', parish: p.id, cost } });
      return addLog(next, `The asbestos at ${parishRef(p.name)} is sealed in place.`);
    }
    return addLog(bump(setParish(s, p.id, (x) => ({ ...x, attendance: clamp(x.attendance - 1, 2, 60) })), { engagement: -0.8 }), `The hall at ${parishRef(p.name)} is closed. The food pantry moves to a parishioner's garage.`, 'bad');
  },
});

registerScheduled('reopen-crisis', (s, e) => {
  const kind = String(e.data?.kind);
  return addLog(openEvent(s, { kind, week: s.weekStart, due: s.weekStart + 21, data: { ...e.data }, id: `${kind}-${s.weekStart}` }), 'An old problem comes back. See your agenda.', 'bad');
});

// ---- Embezzlement ----

registerCrisis({
  kind: 'embezzlement',
  weight: (s) => (s.auditControls ? 0.12 : 0.45),
  open: (s, rnd) => {
    const p = pick(outside(s).length ? outside(s) : s.parishes, (outside(s).length ? outside(s) : s.parishes).map((x) => x.families), rnd);
    const amount = Math.round((40_000 + rnd() * 320_000) / 1000) * 1000;
    return addLog(openEvent(s, { kind: 'embezzlement', week: s.weekStart, due: s.weekStart + 14, data: { parish: p.id, amount } }), `The annual audit finds money missing at ${parishRef(p.name)}. See your agenda.`, 'bad');
  },
});

registerEvent({
  kind: 'embezzlement',
  category: 'admin',
  title: (ev, s) => (ev.step ? 'After the theft: the parishes' : `Money missing at ${parishRef(parishById(s, ev.data?.parish)?.name) ?? 'a parish'}`),
  text: (ev, s) =>
    ev.step
      ? 'Theft like this is common in parishes: one trusted person counting the collection alone, year after year. Will you change how every parish handles money?'
      : `The auditors find that the parish bookkeeper, a parishioner trusted for twenty years, has taken about ${formatMoney(Number(ev.data?.amount))} from the collections. The pastor${holderOf(s, 'financeOfficer') ? ' and the Finance Officer are' : ' is'} stunned. The archdiocese carries a fidelity bond, but the insurer requires a police report.`,
  options: (ev) =>
    ev.step
      ? [
          { id: 'controls', label: 'Require two unrelated counters, sealed bags, and an outside audit in every parish', detail: 'Theft becomes much rarer. Costs about $1,000 a week across the archdiocese.' },
          { id: 'none', label: 'Leave it to each pastor', detail: 'No cost; it may happen again.' },
        ]
      : [
          { id: 'police', label: 'Report it to the police and the insurer', detail: 'The bond repays most of it; the newspapers report it, and trust dips, then recovers.' },
          { id: 'quiet', label: 'Settle quietly: she repays what she can, no charges', detail: 'No scandal now; you recover less, and if it comes out later it is worse.' },
        ],
  fallback: (ev) => (ev.step ? 'none' : 'police'),
  apply: (s, ev, choice, rnd) => {
    const amount = Number(ev.data?.amount);
    const p = parishById(s, ev.data?.parish);
    if (ev.step) {
      if (choice === 'controls') return addLog({ ...s, auditControls: true }, 'Every parish now counts its collections with two unrelated counters and sealed bags, and is audited each year.', 'good');
      return addLog(s, 'You leave the handling of money to each pastor.');
    }
    let next = bump(s, { treasury: -amount });
    if (choice === 'police') {
      next = bump(next, { treasury: Math.round(amount * 0.75), engagement: -1 });
      next = addLog(next, `You report the theft at ${parishRef(p?.name)}. The fidelity bond repays ${formatMoney(Math.round(amount * 0.75))}; the story runs in the paper, and you speak plainly about it.`);
    } else {
      next = bump(next, { treasury: Math.round(amount * 0.3) });
      if (rnd() < 0.25) next = schedule(next, { week: s.weekStart + Math.round(20 + rnd() * 40) * 7, kind: 'coverup-revealed', data: { amount } });
      next = addLog(next, `The theft at ${parishRef(p?.name)} is settled quietly; ${formatMoney(Math.round(amount * 0.3))} is repaid.`);
    }
    return s.auditControls ? next : nextStep(next, ev);
  },
});

registerScheduled('coverup-revealed', (s, e) => {
  return addLog(bump(s, { engagement: -3, faith: -0.5 }), `A newspaper learns that the archdiocese quietly settled a theft of ${formatMoney(Number(e.data?.amount))} without telling the police. The story is worse for the silence.`, 'bad');
});

// ---- Parish mergers and closings ----

const struggling = (s: GameState) =>
  outside(s).filter((p) => !s.mergedFrom?.includes(p.id) && !s.mergedFrom?.includes(`considered-${p.id}`) && (p.families < 1100 || p.attendance < 16) && s.parishes.length > 3);

registerCrisis({
  kind: 'merger',
  weight: (s) => (struggling(s).length ? 0.5 : 0),
  open: (s, rnd) => {
    const list = struggling(s);
    const p = pick(list, list.map((x) => 2000 - x.families), rnd);
    return addLog(openEvent(s, { kind: 'merger', week: s.weekStart, due: s.weekStart + 28, data: { parish: p.id } }), `The Priest Personnel Board and the finance office raise the future of ${parishRef(p.name)}. See your agenda.`);
  },
});

/** The parish a struggling one would join: the nearest large one (here, the largest other than the cathedral). */
const receiving = (s: GameState, id: string) => [...outside(s)].filter((p) => p.id !== id).sort((a, b) => b.families - a.families)[0] ?? s.parishes.find((p) => p.id === 'cathedral')!;

registerEvent({
  kind: 'merger',
  category: 'admin',
  title: (ev, s) => {
    const name = String(ev.data?.name ?? parishById(s, ev.data?.parish)?.name ?? 'a parish');
    return ['The future of ', 'The Presbyteral Council on ', 'The decree for ', 'The church of '][ev.step ?? 0] + name;
  },
  text: (ev, s) => {
    // After the decree the parish is gone; the card remembers its name.
    const p = parishById(s, ev.data?.parish) ?? ({ id: String(ev.data?.parish), name: String(ev.data?.name), families: 0, attendance: 0, condition: 0 } as Parish);
    const into = parishById(s, ev.data?.into) ?? receiving(s, p.id);
    switch (ev.step ?? 0) {
      case 0:
        return `${p.name} has ${p.families.toLocaleString('en-US')} families, ${p.attendance}% at Mass, and a building at ${Math.round(p.condition)}. It costs more than it gives. It could be merged into ${into.name}, or you could try to revive it.`;
      case 1:
        return `Before merging a parish the bishop must hear the Presbyteral Council (c. 515 §2). ${ev.data?.advice === 'for' ? 'The council advises in favor: the numbers are plain.' : 'The council is divided: several priests urge you to wait and try reviving it first.'} The decision is yours.`;
      case 2:
        return `Your decree merges ${p.name} into ${into.name}. ${ev.data?.consulted === 1 ? 'You met with the parishioners before deciding; most accept it with sorrow.' : 'Some parishioners are angry they were not consulted.'} They may seek recourse to the Dicastery for the Clergy in Rome.`;
      default:
        return `The church building of ${p.name} still stands. Keep it open as a chapel of ${into.name}, for weddings, funerals, and a Sunday Mass? Or relegate it to profane use and sell it, which requires grave cause and hearing the council (c. 1222 §2), and is often appealed?`;
    }
  },
  options: (ev, s) => {
    const p = parishById(s, ev.data?.parish);
    const into = parishById(s, ev.data?.into) ?? (p ? receiving(s, p.id) : undefined);
    const families = Number(ev.data?.families ?? p?.families ?? 0);
    switch (ev.step ?? 0) {
      case 0:
        return [
          { id: 'merge', label: `Begin to merge it into ${into?.name}`, detail: 'Hear the Presbyteral Council first, as the law requires.' },
          { id: 'merge-consult', label: 'Meet with the parishioners first, then begin', detail: 'Slower and harder, but they are heard; a recourse to Rome is less likely to succeed.' },
          { id: 'wait', label: 'Leave it as it is for now', detail: 'It may come up again.' },
          { id: 'revive', label: `Try to revive it: a mission and ${formatMoney(60_000)} for the building`, detail: 'It may turn around, or not.' },
        ];
      case 1:
        return [
          { id: 'proceed', label: 'Issue the decree of merger', detail: 'The two parishes become one.' },
          { id: 'drop', label: 'Set it aside for now', detail: 'The parish carries on as it is.' },
        ];
      case 2:
        return [{ id: 'ok', label: 'Go on', detail: 'You will hear from Rome if there is recourse.' }];
      default:
        return [
          { id: 'chapel', label: 'Keep the church as a chapel', detail: 'The people keep their church for the great moments of life. Upkeep goes on.' },
          { id: 'sell', label: 'Relegate it to profane use and sell it', detail: `The sale brings in perhaps ${formatMoney(300_000 + families * 200)}. Grief, anger, and likely recourse to Rome.` },
        ];
    }
  },
  fallback: (ev) => ['wait', 'drop', 'ok', 'chapel'][ev.step ?? 0],
  apply: (s, ev, choice, rnd) => {
    const step = ev.step ?? 0;
    // Steps after the decree work from what the card remembers.
    if (step >= 2) {
      const name = String(ev.data?.name);
      const into = parishById(s, ev.data?.into);
      if (step === 2) {
        // Recourse to Rome: some parishioners appeal; mergers are usually upheld, especially when the people were heard.
        const odds = ev.data?.consulted === 1 ? 0.06 : 0.15;
        return nextStep(schedule(s, { week: s.weekStart + 20 * 7, kind: 'recourse', data: { parish: String(ev.data?.parish), into: String(ev.data?.into), upheld: rnd() < odds ? 0 : 1, what: 'merger' } }), ev, 0);
      }
      if (choice === 'chapel') return addLog(s, `The church of ${name} stays open as a chapel of ${into?.name}.`, 'good');
      const price = 300_000 + Number(ev.data?.families ?? 0) * 200;
      const upheld = rnd() < 0.35 ? 0 : 1;
      return addLog(schedule(bump(s, { engagement: -1.2 }), { week: s.weekStart + 24 * 7, kind: 'recourse', data: { parish: String(ev.data?.parish), into: String(ev.data?.into), upheld, what: 'relegation', price } }), `You decree that the church of ${name} be relegated to profane use. Parishioners file recourse with Rome; the sale waits on the answer.`, 'bad');
    }
    const p = parishById(s, ev.data?.parish);
    if (!p) return s;
    const into = receiving(s, p.id);
    switch (step) {
      case 0: {
        if (choice === 'wait') return addLog({ ...s, mergedFrom: [...(s.mergedFrom ?? []), `considered-${p.id}`] }, `You leave ${p.name} as it is for now.`);
        if (choice === 'revive') {
          const next = setParish(bump(s, { treasury: -60_000, faith: 0.5 }), p.id, (x) => ({ ...x, condition: clamp(x.condition + 15, 0, 100), attendance: clamp(x.attendance + (rnd() < 0.5 ? 4 : 1.5), 2, 60) }));
          return addLog(next, `A parish mission and repairs at ${parishRef(p.name)}. The pews are fuller, for now.`, 'good');
        }
        const advice = p.attendance < 18 || p.families < 1000 ? 'for' : 'divided';
        return nextStep(addLog(s, `You ask the Presbyteral Council's advice on merging ${p.name} into ${into.name}.`), ev, 1, { consulted: choice === 'merge-consult' ? 1 : 0, advice, name: p.name, into: into.id, families: p.families });
      }
      default:
        if (choice === 'drop') return addLog({ ...s, mergedFrom: [...(s.mergedFrom ?? []), `considered-${p.id}`] }, `You set aside the merger of ${p.name}.`);
        return nextStep(mergeParish(s, p.id, into.id), ev, 0);
    }
  },
});

/** One parish becomes part of another: its families (most of them), its clergy, and its books. */
export function mergeParish(s: GameState, fromId: string, intoId: string): GameState {
  const from = parishById(s, fromId);
  const into = parishById(s, intoId);
  if (!from || !into) return s;
  const year = toYMD(s.weekStart).year;
  const keep = Math.round(from.families * 0.8);
  const parishes = s.parishes
    .filter((p) => p.id !== fromId)
    .map((p) => (p.id === intoId ? { ...p, families: p.families + keep, attendance: Math.round(((p.attendance * p.families + from.attendance * keep) / (p.families + keep)) * 10) / 10 } : p));
  // Its pastor becomes a parochial vicar of the merged parish; the others follow.
  const clergy = s.clergy.map((c) =>
    c.assignment.parishId === fromId
      ? { ...c, assignment: { parishId: intoId, role: c.assignment.role === 'pastor' || c.assignment.role === 'rector' ? ('vicar' as const) : c.assignment.role, since: year }, history: [...c.history, { year, text: `${from.name} merged into ${into.name}` }] }
      : c,
  );
  const next: GameState = {
    ...s,
    parishes,
    clergy,
    mergedFrom: [...(s.mergedFrom ?? []), fromId],
    personnel: s.personnel ? { ...s.personnel, moves: s.personnel.moves.filter((m) => m.parishId !== fromId) } : s.personnel,
  };
  return addLog(bump(next, { engagement: -1.5 }), `By your decree ${from.name} is merged into ${into.name}. ${keep.toLocaleString('en-US')} of its families come with it; some drift away. Its clergy now serve ${into.name}.`, 'bad');
}

registerScheduled('recourse', (s, e) => {
  const what = String(e.data?.what);
  const upheld = Number(e.data?.upheld) === 1;
  const into = parishById(s, e.data?.into);
  if (what === 'relegation') {
    if (upheld) {
      const price = Number(e.data?.price);
      return addLog(bump(s, { treasury: price }), `The Dicastery for the Clergy upholds your decree. The church is deconsecrated and sold for ${formatMoney(price)}; its altar stone and bells go to ${into?.name ?? 'the merged parish'}.`);
    }
    return addLog(bump(s, { engagement: 1, faith: 0.3 }), 'The Dicastery for the Clergy finds the grave cause insufficient and overturns your decree: the church must stay a church. Its people are jubilant; it stays open as a chapel.', 'good');
  }
  if (upheld) return addLog(s, 'The Dicastery for the Clergy rejects the parishioners’ recourse: the merger stands.');
  return addLog(bump(s, { engagement: -1 }), 'The Dicastery for the Clergy finds the process wanting and asks you to restore the parish. You comply, and begin again more carefully.', 'bad');
});

// ---- Selling property ----

registerCrisis({
  kind: 'sale',
  weight: (s) => (s.soldProperty ?? 0) < 3 ? 0.35 : 0,
  open: (s, rnd) => {
    const what = pick(['the closed parish school on Elm Street', 'forty acres of farmland left to the archdiocese', 'the old convent beside the cathedral', 'a downtown parking lot owned since 1920'], [1, 1, 1, 1], rnd);
    // Most are modest; now and then a large one, beyond the national limit, that needs Rome's permission.
    const price = Math.round(((500_000 + rnd() * 3_000_000) * (rnd() < 0.08 ? 4 : 1)) / 10_000) * 10_000;
    return addLog(openEvent(s, { kind: 'sale', week: s.weekStart, due: s.weekStart + 28, data: { what, price } }), `An offer for ${what}. See your agenda.`);
  },
});

registerEvent({
  kind: 'sale',
  category: 'admin',
  title: (ev) => (ev.step ? 'The consents for the sale' : `An offer for ${ev.data?.what ?? 'church property'}`),
  text: (ev) => {
    const price = Number(ev.data?.price);
    return ev.step
      ? `To sell church property of this value you need the consent of the Finance Council and the College of Consultors (c. 1292 §1)${price > HOLY_SEE_LIMIT ? `, and since it is above ${formatMoney(HOLY_SEE_LIMIT)}, the permission of the Holy See` : ''}. ${ev.data?.fair === 1 ? 'The appraisal says the price is fair.' : 'The appraisal says the price is low.'}`
      : `A developer offers ${formatMoney(price)} for ${ev.data?.what}, unused for years. Money the archdiocese needs; and once sold, it is gone.`;
  },
  options: (ev) =>
    ev.step
      ? [
          { id: 'seek', label: 'Seek the consents', detail: Number(ev.data?.price) > HOLY_SEE_LIMIT ? 'Then Rome: a few months.' : 'A few weeks.' },
          { id: 'withdraw', label: 'Withdraw', detail: 'The property stays.' },
        ]
      : [
          { id: 'accept', label: 'Accept the offer', detail: 'Then seek the consents the law requires.' },
          { id: 'counter', label: 'Ask for 15% more', detail: 'They may agree, or walk away.' },
          { id: 'decline', label: 'Decline', detail: 'Keep it: for a school, housing, or a future parish.' },
        ],
  fallback: (ev) => (ev.step ? 'withdraw' : 'decline'),
  apply: (s, ev, choice, rnd) => {
    const price = Number(ev.data?.price);
    if (!ev.step) {
      if (choice === 'decline') return addLog(s, `You decline the offer for ${ev.data?.what}.`);
      if (choice === 'counter') {
        if (rnd() < 0.5) return nextStep(addLog(s, `The buyer agrees to ${formatMoney(Math.round(price * 1.15))}.`, 'good'), ev, 2, { price: Math.round(price * 1.15), fair: 1 });
        return addLog(s, `The buyer walks away from ${ev.data?.what}.`);
      }
      return nextStep(s, ev, 2, { fair: rnd() < 0.7 ? 1 : 0 });
    }
    if (choice === 'withdraw') return addLog(s, `You withdraw from the sale of ${ev.data?.what}.`);
    // The Pastoral Council is heard first, if there is one (9a).
    const weeks = (price > HOLY_SEE_LIMIT ? 14 : 4) + pastoralDelay(s);
    // The councils vote (c. 1292 §1): a fair price is prudent; a low one is not.
    const vote = seekConsent(s, `sale-${ev.data?.what}-${price}`, ev.data?.fair === 1 ? 0.15 : 0.75);
    const refused = !vote.passed;
    return addLog(schedule(s, { week: s.weekStart + weeks * 7, kind: 'sale-done', data: { what: String(ev.data?.what), price: refused ? 0 : price, rome: price > HOLY_SEE_LIMIT ? 1 : 0, tally: vote.summary } }), `You seek the consents for the sale of ${ev.data?.what}${price > HOLY_SEE_LIMIT ? ', and the permission of the Holy See' : ''}.`);
  },
});

registerScheduled('sale-done', (s, e) => {
  const price = Number(e.data?.price);
  if (!price) return addLog(s, `The councils will not consent to selling ${e.data?.what} at that price${e.data?.tally ? ` (${e.data.tally})` : ''}. The sale falls through.`);
  return addLog(bump({ ...s, soldProperty: (s.soldProperty ?? 0) + 1 }, { treasury: price }), `${e.data?.tally ? `The councils consent (${e.data.tally}). ` : ''}${Number(e.data?.rome) ? 'Rome grants permission, and the' : 'The'} sale of ${e.data?.what} closes: ${formatMoney(price)} to the treasury.`, 'good');
});

// ---- Lawsuits ----

const SUITS = [
  { what: 'A woman who fell on the icy steps of the church sues for her injuries', base: 180_000 },
  { what: 'A teacher dismissed from a parish school sues for wrongful termination', base: 260_000 },
  { what: 'A contractor sues over an unpaid bill the parish disputes', base: 120_000 },
  { what: 'A family sues after a child was hurt at the parish festival', base: 420_000 },
];

registerCrisis({
  kind: 'lawsuit',
  weight: () => 0.45,
  open: (s, rnd) => {
    const i = Math.floor(rnd() * SUITS.length);
    // Most are modest; now and then one is very large.
    const demand = Math.round((SUITS[i].base * (0.6 + rnd()) * (rnd() < 0.1 ? 3 : 1)) / 1000) * 1000;
    const p = pick(s.parishes, s.parishes.map((x) => x.families), rnd);
    return addLog(openEvent(s, { kind: 'lawsuit', week: s.weekStart, due: s.weekStart + 21, data: { i, demand, parish: p.id } }), `A lawsuit is filed against ${parishRef(p.name)} and the archdiocese. See your agenda.`, 'bad');
  },
});

/** Your chance of winning at trial: the merits, and your counsel's skill and the Chancellor's records. */
const winChance = (s: GameState) => clamp(0.5 + (gov(s) - 5) * 0.03 + (holderOf(s, 'chancellor') ? 0.05 : -0.05), 0.15, 0.75);

registerEvent({
  kind: 'lawsuit',
  category: 'admin',
  title: (ev) => `A lawsuit: ${SUITS[Number(ev.data?.i)]?.what.split(' sue')[0].toLowerCase() ?? 'a claim'}`,
  text: (ev, s) => `${SUITS[Number(ev.data?.i)]?.what}, at ${parishRef(parishById(s, ev.data?.parish)?.name) ?? 'a parish'}, asking ${formatMoney(Number(ev.data?.demand))}. Your lawyers think you have about a ${Math.round(winChance(s) * 100)}% chance at trial (your governance and the Chancellor’s records matter).`,
  options: (ev) => {
    const d = Number(ev.data?.demand);
    return [
      { id: 'settle', label: `Settle now (about ${formatMoney(d * 0.5)})`, detail: 'Certain and quick. Some will say you admitted fault.' },
      { id: 'mediate', label: 'Go to mediation', detail: 'Often settles for less; if not, it goes to trial anyway. About two months.' },
      { id: 'fight', label: 'Fight it in court', detail: `Win, and you pay only your lawyers; lose, and the judgment may reach ${formatMoney(d * 1.4)}, plus fees. About four months.` },
    ];
  },
  fallback: () => 'mediate',
  apply: (s, ev, choice, rnd) => {
    const d = Number(ev.data?.demand);
    if (choice === 'settle') return addLog(bump(s, { treasury: -Math.round(d * 0.5) }), `You settle the lawsuit for ${formatMoney(Math.round(d * 0.5))}.`);
    if (choice === 'mediate') {
      if (rnd() < 0.65) return addLog(schedule(s, { week: s.weekStart + 8 * 7, kind: 'suit-end', data: { pay: Math.round(d * 0.35), how: 'mediation' } }), 'Both sides agree to mediation.');
      return addLog(schedule(s, { week: s.weekStart + 18 * 7, kind: 'suit-end', data: { pay: rnd() < winChance(s) ? 0 : Math.round(d * 1.2), fees: Math.round(d * 0.25), how: 'trial' } }), 'Mediation fails; the case goes to trial.');
    }
    const won = rnd() < winChance(s);
    return addLog(schedule(s, { week: s.weekStart + 16 * 7, kind: 'suit-end', data: { pay: won ? 0 : Math.round(d * (0.9 + rnd() * 0.5)), fees: Math.round(d * 0.2), how: 'trial' } }), 'You will defend the lawsuit in court.');
  },
});

registerScheduled('suit-end', (s, e) => {
  const pay = Number(e.data?.pay ?? 0);
  const fees = Number(e.data?.fees ?? 0);
  if (e.data?.how === 'mediation') return addLog(bump(s, { treasury: -pay }), `Mediation settles the lawsuit for ${formatMoney(pay)}.`);
  if (!pay) return addLog(bump(s, { treasury: -fees }), `The court finds for the archdiocese. Legal fees: ${formatMoney(fees)}.`, 'good');
  return addLog(bump(s, { treasury: -(pay + fees), engagement: -0.5 }), `The jury finds against the archdiocese: ${formatMoney(pay)}, and ${formatMoney(fees)} in legal fees.`, 'bad');
});

