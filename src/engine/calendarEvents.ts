import type { GameEvent, GameState } from '../types';
import { dn, easter, toYMD } from './calendar/dates';
import { addLog, formatMoney } from './log';
import { allEvents, bump, cheer, nextStep, registerEvent, registerScheduled, schedule, type EventOption } from './events';
import { effectiveSkills } from './archbishop';
import { isPriest, parishRef, titleOf } from './clergy';
import { traitById } from '../data/clergy/traits';
import { holderOf } from './curia';
import { shortDate } from './time';

// The Archbishop's year (6a): the great liturgies and duties that come round on the calendar, each with a choice.
// Sources: the Roman Missal (Chrism Mass); RCIA/OCIA (Rite of Election); c. 882-884 and the USCCB norm on the age of
// Confirmation; c. 437 (the pallium); c. 399-400 (the quinquennial report and ad limina visit); c. 396-398 (visitation).

const year = (ev: GameEvent) => Number(ev.data?.year ?? 0);
const day = (ev: GameEvent) => Number(ev.data?.day ?? 0);
const preach = (s: GameState) => (s.archbishop ? effectiveSkills(s.archbishop).preaching : 5);
/** How much your preaching carries a homily: 0.6 at preaching 0, 1.0 at 4, 1.6 at 10. */
const voice = (s: GameState) => 0.6 + preach(s) / 10;
const seeCity = (s: GameState) => s.archdioceseName.replace(/^Archdiocese of /, '');
const families = (s: GameState) => s.parishes.reduce((n, p) => n + p.families, 0);
const attending = (s: GameState) => s.parishes.reduce((n, p) => n + p.families * (p.attendance / 100), 0);
const vg = (s: GameState) => {
  const h = holderOf(s, 'vicarGeneral');
  return h?.kind === 'cleric' ? titleOf(h.cleric) : 'the Vicar General';
};

// ---- The Chrism Mass ----

const HOMILIES: Record<string, { label: string; detail: string; morale: number; faith: number; engagement: number }> = {
  gratitude: { label: 'Gratitude for their priesthood', detail: 'You thank them, man by man in spirit, for their labors. Their spirits lift most.', morale: 4, faith: 0, engagement: 0 },
  holiness: { label: 'A call to holiness', detail: 'Prayer, celibacy, the confessional: demanding, and it deepens faith.', morale: 1.5, faith: 1, engagement: 0 },
  unity: { label: 'Unity among the presbyterate', detail: 'One priesthood with the bishop: you heal divisions among them.', morale: 3, faith: 0, engagement: 0.3 },
  mercy: { label: 'Mercy, and going out to the lost', detail: 'Confession, the poor, the fallen-away: the people hear of it too.', morale: 2, faith: 0.5, engagement: 0.8 },
};

registerEvent({
  kind: 'chrism',
  category: 'calendar',
  calendar: { day: (y) => easter(y) - 3, lead: 3 },
  title: (ev) => (ev.step ? 'The Chrism Mass: your homily' : 'The Chrism Mass'),
  text: (ev, s) =>
    ev.step
      ? `At the Chrism Mass the priests renew the promises they made at ordination, and you preach to them. What will you say? (Your preaching: ${preach(s)}.)`
      : `In Holy Week you bless the oil of the sick and the oil of catechumens and consecrate the sacred chrism, with your priests around you. The Missal sets it on Holy Thursday morning, but a bishop may move it to another day close to Easter so the clergy can come. ${shortDate(day(ev))} is Holy Thursday.`,
  options: (ev): EventOption[] =>
    ev.step
      ? Object.entries(HOMILIES).map(([id, h]) => ({ id, label: h.label, detail: h.detail }))
      : [
          { id: 'thursday', label: 'Holy Thursday morning, as the Missal sets it', detail: 'The ancient day. Some priests busy with their own Triduum cannot come.' },
          { id: 'tuesday', label: 'Tuesday of Holy Week, so all can come', detail: 'Common in the United States. The cathedral is full of priests and people.' },
        ],
  fallback: (ev) => (ev.step ? 'gratitude' : 'tuesday'),
  apply: (s, ev, choice) => {
    if (!ev.step) return nextStep(s, ev, 0, { when: choice });
    const h = HOMILIES[choice];
    const full = ev.data?.when === 'tuesday';
    const v = voice(s);
    let next = cheer(s, h.morale * v * (full ? 1 : 0.75));
    next = bump(next, { faith: h.faith * v + (full ? 0 : 0.3), engagement: h.engagement * v + (full ? 0.5 : 0) });
    return addLog(
      next,
      `The Chrism Mass${full ? ', on Tuesday of Holy Week, with nearly every priest of the archdiocese' : ', on the morning of Holy Thursday'}. You consecrate the chrism and bless the oils; the priests renew their promises, and you preach on ${h.label.toLowerCase()}. The oils go out to every parish for the year.`,
      'good',
    );
  },
});

// ---- The Rite of Election ----

const catechumens = (s: GameState) => Math.max(3, Math.round(attending(s) * 0.004 * (0.6 + s.resources.engagement / 100)));

registerEvent({
  kind: 'election',
  category: 'calendar',
  calendar: { day: (y) => easter(y) - 42, lead: 2 },
  title: () => 'The Rite of Election',
  text: (ev, s) =>
    `On the First Sunday of Lent (${shortDate(day(ev))}) the catechumens of every parish, about ${catechumens(s)} this year, come before the bishop, who declares them elect for the sacraments of initiation at the Easter Vigil. Candidates already baptized come to be welcomed too.`,
  options: (_ev, s) => [
    { id: 'cathedral', label: 'One celebration at the cathedral', detail: 'You preside; godparents and families fill the church.' },
    { id: 'regional', label: 'Two celebrations, in the north and the south', detail: `Easier for families to come, and more do: a few more are received at Easter. Costs ${formatMoney(3000)}.` },
    { id: 'delegate', label: `Ask ${vg(s)} to preside`, detail: 'It happens without you; the families notice.' },
  ],
  fallback: () => 'cathedral',
  apply: (s, ev, choice) => {
    const base = catechumens(s);
    const count = Math.round(base * (choice === 'regional' ? 1.1 : choice === 'delegate' ? 0.95 : 1));
    let next = bump(s, { engagement: choice === 'regional' ? 1.4 : choice === 'cathedral' ? 0.8 : 0.1, treasury: choice === 'regional' ? -3000 : 0 });
    next = schedule(next, { week: easter(year(ev)) - 1, kind: 'easter-vigil', data: { count } });
    return addLog(next, `The Rite of Election: ${count} catechumens are declared elect${choice === 'delegate' ? `, with ${vg(s)} presiding` : choice === 'regional' ? ', at two celebrations' : ' at the cathedral'}. They will be baptized at the Easter Vigil.`, 'good');
  },
});

registerScheduled('easter-vigil', (s, e) => {
  const count = Number(e.data?.count ?? 0);
  const y = toYMD(s.weekStart).year;
  // New Catholics join families in the parishes: a household for every two or so.
  const add = Math.round(count / 2);
  const parishes = s.parishes.map((p, i) => (i === (y % s.parishes.length) ? { ...p, families: p.families + add } : p));
  const next = bump({ ...s, parishes, converts: [...(s.converts ?? []).filter((c) => c.year !== y), { year: y, count }] }, { faith: 0.5 });
  return addLog(next, `At the Easter Vigil, ${count} men, women, and children are baptized, confirmed, and receive their first Holy Communion across the archdiocese.`, 'good');
});

// ---- Confirmation ----

const AGES: Record<string, { label: string; detail: string; share: number }> = {
  restored: { label: 'Before First Communion, about age 7 (the "restored order")', detail: 'Baptism, Confirmation, Eucharist in their ancient order, as several US dioceses now do. Nearly every child is confirmed; faith rises, but youth programs lose their milestone.', share: 0.95 },
  middle: { label: 'In middle school, about 13', detail: 'The most common US practice, within the bishops’ norm (the age of discretion to about 16).', share: 0.8 },
  high: { label: 'In high school, about 16', detail: 'A mature choice by the young, and strong youth ministry; but more drift away before they are confirmed.', share: 0.62 },
};
const confirmands = (s: GameState) => Math.round(families(s) * 0.11 * AGES[s.confirmationAge ?? 'middle'].share);

registerEvent({
  kind: 'confirmation',
  category: 'calendar',
  calendar: { day: (y) => easter(y) + 14, lead: 4 },
  title: (ev, s) => (!s.confirmationAge && !ev.step ? 'Confirmation: the age, and the spring visits' : 'Confirmations this spring'),
  text: (ev, s) =>
    !s.confirmationAge && !ev.step
      ? 'The bishop is the ordinary minister of Confirmation (c. 882). In the United States each bishop sets the age, between the age of discretion and about sixteen. What will it be in your archdiocese? (You can change it in a later year.)'
      : `This spring about ${confirmands(s)} young people will be confirmed (${AGES[s.confirmationAge ?? 'middle'].label.split(' (')[0].toLowerCase()}). You may confirm them yourself, or give the faculty to priests (c. 884 §1).`,
  options: (ev, s) =>
    !s.confirmationAge && !ev.step
      ? Object.entries(AGES).map(([id, a]) => ({ id, label: a.label, detail: a.detail }))
      : [
          { id: 'all', label: 'Visit every parish and confirm them yourself', detail: `The bishop among his people, parish by parish: the most engagement and faith. Costs ${formatMoney(6000)} in travel and receptions.` },
          { id: 'cathedral', label: 'Several large Confirmation Masses at the cathedral', detail: `Families come to the mother church. Costs ${formatMoney(2000)}.` },
          { id: 'priests', label: 'Give the faculty to the pastors (c. 884 §1)', detail: 'Pastors confirm their own young people, and like it; you are not seen.' },
        ],
  fallback: (ev, s) => (!s.confirmationAge && !ev.step ? 'middle' : 'cathedral'),
  apply: (s, ev, choice) => {
    if (!s.confirmationAge && !ev.step) {
      const next = addLog({ ...s, confirmationAge: choice as 'restored' | 'middle' | 'high' }, `You set the age for Confirmation in the archdiocese: ${AGES[choice].label.toLowerCase()}.`);
      return nextStep(next, ev);
    }
    const n = confirmands(s);
    const age = s.confirmationAge ?? 'middle';
    const ageFx = age === 'restored' ? { faith: 0.6, engagement: -0.3 } : age === 'high' ? { faith: 0, engagement: 0.6 } : { faith: 0.3, engagement: 0.3 };
    let next = bump(s, { faith: ageFx.faith, engagement: ageFx.engagement });
    if (choice === 'all') next = bump(next, { engagement: 2, faith: 0.6, treasury: -6000 });
    if (choice === 'cathedral') next = bump(next, { engagement: 0.9, faith: 0.3, treasury: -2000 });
    if (choice === 'priests') next = cheer(next, 1);
    return addLog(next, `Confirmations: ${n} young people are sealed with the gift of the Holy Spirit${choice === 'all' ? ', in every parish, by your own hand' : choice === 'cathedral' ? ' at the cathedral' : ' by their pastors'}.`, 'good');
  },
});

// ---- The pallium ----

registerEvent({
  kind: 'pallium',
  category: 'calendar',
  // Only in the first June after your installation: a new metropolitan receives it within months (c. 437).
  calendar: { day: (y, s) => (y === (s.archbishop?.installed ?? 2025) + 1 ? dn(y, 5, 29) : null), lead: 8, dueBefore: 2 },
  title: () => 'The pallium, in Rome',
  text: (ev) =>
    `On the Solemnity of Sts. Peter and Paul (${shortDate(day(ev))}) the Pope blesses the pallia and places them himself on the new metropolitan archbishops, in St. Peter’s, as Pope Leo XIV restored in 2025. It is the sign of your communion with Peter and your charge over the province (c. 437). Who goes with you?`,
  options: () => [
    { id: 'pilgrimage', label: 'Lead a pilgrimage of the faithful to Rome', detail: `Hundreds come with you; the archdiocese feels it. Costs ${formatMoney(15000)} (help for those who cannot pay).` },
    { id: 'priests', label: 'Go with a few of your priests', detail: `They will not forget it. Costs ${formatMoney(8000)}.` },
    { id: 'alone', label: 'Go quietly, with your secretary', detail: `Costs ${formatMoney(4000)}.` },
  ],
  fallback: () => 'alone',
  apply: (s, ev, choice) => {
    let next = bump(s, { treasury: choice === 'pilgrimage' ? -15000 : choice === 'priests' ? -8000 : -4000 });
    next = schedule(next, { week: day(ev) - 2, kind: 'pallium-given', data: { with: choice } });
    return addLog(next, choice === 'pilgrimage' ? 'You announce a pilgrimage to Rome for the pallium; parishes fill buses and planes.' : choice === 'priests' ? 'A few of your priests will come with you to Rome.' : 'You will go to Rome for the pallium with your secretary.');
  },
});

registerScheduled('pallium-given', (s, e) => {
  const w = e.data?.with;
  let next = bump(s, { faith: w === 'pilgrimage' ? 1 : 0.4, engagement: w === 'pilgrimage' ? 2.5 : 0.3 });
  if (w === 'priests') next = cheer(next, 3);
  return addLog(next, `In St. Peter’s Basilica, on the feast of the Apostles, Pope Leo XIV places the pallium on your shoulders: a band of white wool marked with black crosses, the yoke of a shepherd.${w === 'pilgrimage' ? ` Pilgrims from ${seeCity(s)} cheer in the nave.` : ''}`, 'good');
});

// ---- The quinquennial report and ad limina visit ----

registerEvent({
  kind: 'adlimina',
  category: 'calendar',
  // Every five years by region; for this province, in the winter of 2028, then every five years.
  calendar: { day: (y) => ((y - 2028) % 5 === 0 && y >= 2028 ? dn(y, 1, 9) : null), lead: 10, dueBefore: 4 },
  title: (ev) => (ev.step ? 'The ad limina visit: in Rome' : 'The quinquennial report'),
  text: (ev, s) =>
    ev.step
      ? 'With the bishops of your region you pray at the tombs of Peter and Paul and meet the Pope and the dicasteries. What will you raise with them?'
      : `Every five years a diocesan bishop reports to the Pope on the state of his diocese (c. 399) and makes the visit ad limina Apostolorum (c. 400). The report is due before your visit on ${shortDate(day(ev))}. ${holderOf(s, 'chancellor') ? 'Your Chancellor can prepare it.' : 'You have no Chancellor to prepare it.'}`,
  options: (ev, s) =>
    ev.step
      ? [
          { id: 'vocations', label: 'Vocations and priestly formation', detail: 'The Dicastery for the Clergy shares what works elsewhere.' },
          { id: 'money', label: 'The finances of the archdiocese', detail: 'Frank counsel on the books, and a little goodwill.' },
          { id: 'pope', label: 'Simply listen to the Holy Father', detail: 'You bring his words home to your priests.' },
        ]
      : [
          { id: 'thorough', label: 'A thorough, honest report', detail: `${holderOf(s, 'chancellor') ? 'Your Chancellor gathers the numbers.' : 'You do much of it yourself.'} Rome reads it closely. Costs ${formatMoney(5000)}.` },
          { id: 'brief', label: 'A brief report', detail: 'It meets the obligation, no more.' },
        ],
  fallback: (ev) => (ev.step ? 'pope' : 'brief'),
  apply: (s, ev, choice) => {
    if (!ev.step) {
      const next = choice === 'thorough' ? bump(s, { treasury: -5000 }) : s;
      return nextStep(addLog(next, choice === 'thorough' ? 'You send Rome a thorough account of the archdiocese: its parishes, clergy, finances, and troubles.' : 'You send Rome a brief report.'), ev, 0, { report: choice });
    }
    const thorough = ev.data?.report === 'thorough';
    let next = bump(s, { faith: thorough ? 0.8 : 0.3 });
    if (choice === 'vocations') next = bump(next, { engagement: 0.5 });
    if (choice === 'money') next = bump(next, { treasury: thorough ? 20000 : 5000 });
    if (choice === 'pope') next = cheer(next, 2);
    return addLog(next, `Your ad limina visit: you pray at the tombs of the Apostles and meet the Holy Father with the bishops of your region.${choice === 'money' ? ` A foundation you meet in Rome offers ${formatMoney(thorough ? 20000 : 5000)} for the archdiocese.` : ''}`, 'good');
  },
});

// ---- Canonical visitation ----

const lastVisit = (s: GameState, id: string) => s.visitations?.[id];

registerEvent({
  kind: 'visitation',
  category: 'calendar',
  calendar: { day: (y) => dn(y, 9, 1), lead: 3 },
  title: () => 'Canonical visitation',
  text: (ev, s) => {
    const y = year(ev);
    const overdue = s.parishes.filter((p) => !p.church && (lastVisit(s, p.id) ?? y - 6) <= y - 5);
    return `A bishop must visit his diocese each year, so that all of it is visited at least every five years (c. 396 §1). You meet the clergy and people, see the books and the buildings, and celebrate Mass. Which parish this autumn?${overdue.length ? ` Not visited in five years: ${overdue.map((p) => p.name).join(', ')}.` : ''}`;
  },
  options: (_ev, s) =>
    s.parishes.filter((p) => !p.church).map((p) => {
      const last = lastVisit(s, p.id);
      return { id: p.id, label: p.name, detail: `${last ? `Last visited ${last}` : 'Not yet visited by you'} · ${p.families.toLocaleString('en-US')} families, building ${Math.round(p.condition)}` };
    }),
  fallback: (_ev, s) => [...s.parishes.filter((p) => !p.church)].sort((a, b) => (lastVisit(s, a.id) ?? 0) - (lastVisit(s, b.id) ?? 0))[0].id,
  apply: (s, ev, choice) => {
    const p = s.parishes.find((x) => x.id === choice);
    if (!p) return s;
    // You come to know the men there: one hidden trait of each shows itself.
    const learned: string[] = [];
    const clergy = s.clergy.map((c) => {
      if (c.assignment.parishId !== p.id || c.status !== 'active') return c;
      const hidden = c.traits.filter((t) => !c.known.includes(t));
      if (!hidden.length) return c;
      learned.push(`${titleOf(c)}: ${traitById(hidden[0])?.label.toLowerCase()}`);
      return { ...c, known: [...c.known, hidden[0]] };
    });
    let next: GameState = {
      ...s,
      clergy,
      visitations: { ...s.visitations, [p.id]: year(ev) },
      parishes: s.parishes.map((x) => (x.id === p.id ? { ...x, attendance: Math.min(60, Math.round((x.attendance + 0.8) * 10) / 10) } : x)),
    };
    next = bump(next, { engagement: 0.6 });
    next = cheer(next, 2, (id) => s.clergy.find((c) => c.id === id)?.assignment.parishId === p.id);
    return addLog(next, `Your canonical visitation of ${parishRef(p.name)}: Mass with the people, an evening with the parish council, the books and the buildings.${learned.length ? ` You come to know your priests better. ${learned.join('; ')}.` : ''}${p.condition < 40 ? ' The building needs work.' : ''}`, 'good');
  },
});

// ---- The Red Mass ----

registerEvent({
  kind: 'redmass',
  category: 'calendar',
  // The Sunday before the first Monday of October, when the courts open.
  calendar: { day: (y) => { const oct1 = dn(y, 9, 1); const firstMonday = oct1 + ((8 - new Date(Date.UTC(y, 9, 1)).getUTCDay()) % 7); return firstMonday - 1; }, lead: 2 },
  title: () => 'The Red Mass',
  text: () => 'Judges, lawyers, and public officials come to the cathedral to pray for the gift of wisdom as the courts open, in red vestments of the Holy Spirit. You preach. On what?',
  options: () => [
    { id: 'liberty', label: 'Religious liberty', detail: 'Applauded by many; the press takes note.' },
    { id: 'life', label: 'The dignity of human life', detail: 'Faithful and firm; some in the pews bristle.' },
    { id: 'justice', label: 'Justice for the poor and the stranger', detail: 'The lawyers who serve the poor are grateful.' },
    { id: 'decline', label: `Ask the Vicar General to preach`, detail: 'A quieter year.' },
  ],
  fallback: () => 'decline',
  apply: (s, _ev, choice) => {
    const v = voice(s);
    const fx: Record<string, { faith: number; engagement: number }> = { liberty: { faith: 0.2, engagement: 0.9 }, life: { faith: 0.8, engagement: -0.2 }, justice: { faith: 0.3, engagement: 1 }, decline: { faith: 0, engagement: 0 } };
    const next = bump(s, { faith: fx[choice].faith * v, engagement: fx[choice].engagement * v });
    return addLog(next, choice === 'decline' ? 'The Red Mass is celebrated at the cathedral.' : `At the Red Mass you preach on ${choice === 'liberty' ? 'religious liberty' : choice === 'life' ? 'the dignity of every human life' : 'justice for the poor and the stranger'} before the judges and lawyers of ${seeCity(s)}.`, 'good');
  },
});

// ---- Priests' jubilees ----

const jubilarians = (s: GameState, y: number) =>
  s.clergy.filter((c) => isPriest(c) && c.status !== 'leave' && [25, 40, 50, 60].includes(y - c.ordained));

registerEvent({
  kind: 'jubilee',
  category: 'calendar',
  calendar: { day: (y, s) => (jubilarians(s, y).length ? dn(y, 4, 20) : null), lead: 3 },
  title: () => 'The priests’ jubilees',
  text: (ev, s) => {
    const list = jubilarians(s, year(ev)).map((c) => `${titleOf(c)} (${year(ev) - c.ordained} years)`);
    return `This year ${list.join(', ')} ${list.length > 1 ? 'mark anniversaries' : 'marks an anniversary'} of ordination. How will the archdiocese honor ${list.length > 1 ? 'them' : 'him'}?`;
  },
  options: () => [
    { id: 'mass', label: 'A Mass at the cathedral and a reception', detail: `Their parishioners come; the whole presbyterate is honored. Costs ${formatMoney(6000)}.` },
    { id: 'dinner', label: 'A dinner for all the priests at your residence', detail: `Fraternity among the clergy. Costs ${formatMoney(3000)}.` },
    { id: 'letter', label: 'A personal letter to each', detail: 'Kind, and modest.' },
  ],
  fallback: () => 'letter',
  apply: (s, ev, choice) => {
    const ids = new Set(jubilarians(s, year(ev)).map((c) => c.id));
    let next = cheer(s, choice === 'mass' ? 10 : choice === 'dinner' ? 7 : 3, (id) => ids.has(id));
    if (choice === 'mass') next = bump(cheer(next, 1), { engagement: 0.6, treasury: -6000 });
    if (choice === 'dinner') next = bump(cheer(next, 2), { treasury: -3000 });
    // The retired too.
    next = { ...next, clergy: next.clergy.map((c) => (ids.has(c.id) && c.status === 'retired' ? { ...c, morale: Math.min(100, c.morale + (choice === 'letter' ? 3 : 8)) } : c)) };
    return addLog(next, choice === 'mass' ? 'A jubilee Mass at the cathedral: the jubilarians renew their promises, and their people fill the church.' : choice === 'dinner' ? 'You host the priests for dinner in honor of the jubilarians; the stories run late.' : 'You write to each jubilarian in your own hand.', 'good');
  },
});

/** Calendar events coming up, for the agenda: those not yet on it, by their day. */
export function comingUp(s: GameState, n = 4): { kind: string; title: string; day: number }[] {
  const y = toYMD(s.weekStart).year;
  const out: { kind: string; title: string; day: number }[] = [];
  for (const def of allEvents()) {
    if (!def.calendar || s.events?.some((e) => e.kind === def.kind)) continue;
    for (const yy of [y, y + 1]) {
      const d = def.calendar.day(yy, s);
      if (d !== null && d >= s.weekStart && (s.calendarDone?.[def.kind] ?? 0) < yy) {
        out.push({ kind: def.kind, title: def.title({ id: '', kind: def.kind, week: d, due: d, data: { year: yy, day: d } }, s), day: d });
        break;
      }
    }
  }
  return out.sort((a, b) => a.day - b.day).slice(0, n);
}
