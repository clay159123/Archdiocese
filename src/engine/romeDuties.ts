import type { GameState } from '../types';
import { DICASTERIES, EXTRAORDINARY, MISSIONS, SYNOD_TOPICS, dicasteryOf, type RomeQuestion } from '../data/rome';
import { THEMES, type Leaning } from '../data/conclave';
import { setTheme } from './conclave';
import { addLog, clamp, formatMoney } from './log';
import { bump, decideEvent, openEvent, registerEvent, registerOpener, registerScheduled, schedule } from './events';
import { randomRange } from './rng';
import { effectiveSkills } from './archbishop';
import { dutyMode, practise, registerDuty, type Scene, type SceneChoice, type SceneNode } from './scenes';
import { isCardinal, romeOf } from './cardinal';
import { shortDate } from './time';

// Stage 11b: a cardinal's duties to the Pope. The dicasteries' plenaries, extraordinary consistories, and missions as
// his special envoy (c. 349, 353, 356, 358). Each is a summons: go to Rome in person, or send a written opinion (or, for
// a mission, decline). While you are away the curia carries the see by your delegation.

import { taskTitle, type RomeTask, type RomeTaskKind } from '../data/rome';
export { taskTitle, type RomeTask, type RomeTaskKind };

const W = 7;
export const TRAVEL = 8_000;
const WEEKS_AWAY: Record<RomeTaskKind, number> = { plenary: 1, extraordinary: 2, legation: 1, congregation: 2, synod: 3, visit: 1 };

export const influenceOf = (s: GameState) => romeOf(s).influence ?? 30;
export const isAway = (s: GameState) => { const a = romeOf(s).away; return !!a && s.weekStart < a.until; };
export const awayUntil = (s: GameState) => romeOf(s).away?.until;

const withRome = (s: GameState, patch: Partial<ReturnType<typeof romeOf>>): GameState => ({ ...s, rome: { ...romeOf(s), ...patch } });
const raise = (s: GameState, d: number) => withRome(s, { influence: Math.round(clamp(influenceOf(s) + d, 0, 100) * 10) / 10 });

/** The two dicasteries the Holy Father names you to: where your gifts are. */
export function chooseDicasteries(s: GameState): string[] {
  const k = effectiveSkills(s.archbishop!);
  return [...DICASTERIES].sort((a, b) => k[b.skill] - k[a.skill] || a.id.localeCompare(b.id)).slice(0, 2).map((d) => d.id);
}



/** Each week: the summonses, and the trip when it comes. */
export function advanceRomeDuties(state: GameState): GameState {
  if (!state.archbishop || state.staffingSetup || state.ended) return state;
  let s = advanceTrips(state);
  if (!isCardinal(s)) return s;
  let rome = romeOf(s);
  if (!rome.dicasteries) {
    const ds = chooseDicasteries(s);
    const next: Record<string, number> = {};
    ds.forEach((d, i) => { next[d] = s.weekStart + (20 + i * 22) * W; });
    s = withRome(s, { dicasteries: ds, plenaries: next, nextExtraordinary: s.weekStart + 120 * W, nextLegation: s.weekStart + 60 * W, influence: rome.influence ?? 30 });
    s = addLog(s, `The Holy Father names you a member of the ${ds.map((d) => dicasteryOf(d)!.name).join(' and the ')} (c. 356).`, 'good');
    rome = romeOf(s);
  }
  // A summons: plenaries yearly, an extraordinary consistory every few years, a mission now and then.
  const summon = (kind: RomeTaskKind, ref: string) => openEvent(s, { kind: 'rome-summons', week: s.weekStart, due: s.weekStart + 4 * W, id: `rome-${kind}-${ref}-${s.weekStart}`, data: { kind, ref, day: s.weekStart + 6 * W } });
  for (const d of rome.dicasteries ?? []) {
    if (s.weekStart >= (rome.plenaries?.[d] ?? Infinity)) {
      const [gap, seed] = randomRange(s.rngSeed, 46, 60);
      s = withRome({ ...s, rngSeed: seed }, { plenaries: { ...romeOf(s).plenaries, [d]: s.weekStart + Math.round(gap) * W } });
      s = summon('plenary', d);
    }
  }
  if (s.weekStart >= (romeOf(s).nextExtraordinary ?? Infinity)) {
    const [v, seed] = randomRange(s.rngSeed, 0, 1);
    const [gap, seed2] = randomRange(seed, 150, 250);
    s = withRome({ ...s, rngSeed: seed2 }, { nextExtraordinary: s.weekStart + Math.round(gap) * W });
    s = summon('extraordinary', EXTRAORDINARY[Math.floor(v * EXTRAORDINARY.length)].id);
  }
  if (s.weekStart >= (romeOf(s).nextLegation ?? Infinity)) {
    const [v, seed] = randomRange(s.rngSeed, 0, 1);
    const [gap, seed2] = randomRange(seed, 90, 180);
    s = withRome({ ...s, rngSeed: seed2 }, { nextLegation: s.weekStart + Math.round(gap) * W });
    s = summon('legation', MISSIONS[Math.floor(v * MISSIONS.length)].id);
  }
  // By your settings, some summonses are answered at once.
  const mode = dutyMode(s, 'rome');
  for (const ev of s.events ?? []) {
    if (ev.kind !== 'rome-summons' || ev.week !== s.weekStart) continue;
    const kind = ev.data?.kind as RomeTaskKind;
    if (mode === 'auto' || (mode === 'important' && kind === 'plenary')) s = decideEvent(s, ev.id, kind === 'plenary' ? 'votum' : 'go');
  }
  return s;
}

/** For every archbishop: home again; a task left unplayed; the Synod of Bishops and a papal visit, now and then. */
function advanceTrips(state: GameState): GameState {
  let s = state;
  const rome = romeOf(s);
  if (rome.away && s.weekStart >= rome.away.until) {
    s = withRome(s, { away: undefined });
    s = addLog(s, 'You are home again.');
  }
  // The task, left unplayed, takes its course from your gifts when you come home (a visit at home, the next week).
  const t = romeOf(s).task;
  if (t && (!isAway(s) || t.kind === 'congregation' || t.kind === 'visit') && s.weekStart > t.week) s = romeOutcome(s, autoScene(t), autoRatio(s, t), false);
  // An assembly of the Synod of Bishops every three or four years; a papal visit to the country about once a decade.
  const next = romeOf(s);
  if (next.nextSynod === undefined) s = withRome(s, { nextSynod: s.weekStart + 90 * W, nextVisit: s.weekStart + 200 * W });
  if (s.weekStart >= (romeOf(s).nextSynod ?? Infinity)) {
    const [v, seed] = randomRange(s.rngSeed, 0, 1);
    const [gap, seed2] = randomRange(seed, 150, 210);
    s = withRome({ ...s, rngSeed: seed2 }, { nextSynod: s.weekStart + Math.round(gap) * W });
    // A cardinal is named by the Pope; otherwise the bishops' conference elects some of its members (c. 346 §1).
    if (isCardinal(s) || v < 0.45) {
      const topic = SYNOD_TOPICS[Math.floor(v * 1000) % SYNOD_TOPICS.length].id;
      s = openEvent(s, { kind: 'rome-synod', week: s.weekStart, due: s.weekStart + 6 * W, data: { ref: topic, day: s.weekStart + 10 * W, how: isCardinal(s) ? 'named' : 'elected' } });
    }
  }
  if (s.weekStart >= (romeOf(s).nextVisit ?? Infinity)) {
    const [v, seed] = randomRange(s.rngSeed, 0, 1);
    const [gap, seed2] = randomRange(seed, 450, 650);
    s = withRome({ ...s, rngSeed: seed2 }, { nextVisit: s.weekStart + Math.round(gap) * W });
    // Your city is more likely to be chosen if you are a cardinal, or if the Pope was once its archbishop.
    const host = v < (romeOf(s).pope?.yours ? 0.9 : isCardinal(s) ? 0.5 : 0.25);
    s = openEvent(s, { kind: 'papal-visit', week: s.weekStart, due: s.weekStart + 6 * W, data: { host: host ? 1 : 0, day: s.weekStart + 26 * W } });
  }
  return s;
}

function skillFor(t: RomeTask) {
  if (t.kind === 'plenary') return dicasteryOf(t.ref)?.skill ?? 'diplomacy';
  return t.kind === 'legation' ? 'preaching' : 'diplomacy';
}
function autoRatio(s: GameState, t: RomeTask): number {
  const k = effectiveSkills(s.archbishop!);
  return clamp(0.4 + (k[skillFor(t)] + k.diplomacy) * 0.025, 0.4, 0.85);
}
const autoScene = (t: RomeTask): Scene => ({ kind: 'rome', title: '', nodes: {}, node: '', score: 0, max: 1, transcript: [], data: { task: t.kind, ref: t.ref } });

registerOpener('rome-summons', (s) => {
  if (!isCardinal(s)) return addLog(s, 'Test: only a cardinal is summoned to Rome.');
  const d = romeOf(s).dicasteries?.[0] ?? 'clergy';
  return openEvent(s, { kind: 'rome-summons', week: s.weekStart, due: s.weekStart + 4 * W, id: `rome-plenary-${d}-${s.weekStart}`, data: { kind: 'plenary', ref: d, day: s.weekStart + W } });
});

registerEvent({
  kind: 'rome-summons', category: 'admin',
  title: (ev) => taskTitle({ kind: ev.data?.kind as RomeTaskKind, ref: String(ev.data?.ref), week: 0 }),
  text: (ev) => {
    const kind = ev.data?.kind as RomeTaskKind;
    const when = shortDate(Number(ev.data?.day));
    if (kind === 'plenary') return `The ${dicasteryOf(String(ev.data?.ref))?.name} meets in plenary session about ${when}. Members are to cooperate assiduously with the Holy Father (c. 356). Go to Rome, about a week away, or send your opinion in writing.`;
    if (kind === 'extraordinary') return `The Holy Father calls the College of Cardinals to an extraordinary consistory about ${when}, on ${EXTRAORDINARY.find((e) => e.id === ev.data?.ref)?.topic}. Cardinals called to Rome are bound to come (c. 353 §2, 356). About two weeks away.`;
    const m = MISSIONS.find((x) => x.id === ev.data?.ref);
    return `The Holy Father asks you to be his special envoy to ${m?.occasion}, in ${m?.place}, about ${when} (c. 358): to celebrate in his name and carry his greeting. About a week away.`;
  },
  options: (ev) => {
    const kind = ev.data?.kind as RomeTaskKind;
    const go = { id: 'go', label: kind === 'legation' ? 'Accept, and go' : 'Go to Rome', detail: `${formatMoney(TRAVEL)} for travel; ${WEEKS_AWAY[kind] === 1 ? 'a week' : `${WEEKS_AWAY[kind]} weeks`} away, the curia carrying the see by your delegation.` };
    if (kind === 'plenary') return [go, { id: 'votum', label: 'Send a written opinion', detail: 'You stay home; your opinion weighs less than your voice.' }];
    if (kind === 'extraordinary') return [go, { id: 'excuse', label: 'Ask to be excused for grave reason', detail: 'Noticed in Rome.' }];
    return [go, { id: 'decline', label: 'Decline with thanks', detail: 'Another cardinal will go.' }];
  },
  fallback: (ev) => ((ev.data?.kind as RomeTaskKind) === 'plenary' ? 'votum' : 'go'),
  apply: (s, ev, choice) => {
    const kind = ev.data?.kind as RomeTaskKind;
    const ref = String(ev.data?.ref);
    const day = Number(ev.data?.day);
    if (choice === 'go') {
      return addLog(schedule(bump(s, { treasury: -TRAVEL }), { week: Math.max(day, s.weekStart + W), kind: 'rome-trip', data: { kind, ref } }), `You will go to Rome about ${shortDate(day)}.`);
    }
    if (choice === 'votum') {
      const k = effectiveSkills(s.archbishop!);
      const q = clamp(0.3 + k[dicasteryOf(ref)?.skill ?? 'diplomacy'] * 0.05, 0.3, 0.8);
      return addLog(raise(practise(s, 'governance', 1), q * 2.5), `You send the ${dicasteryOf(ref)?.name} your opinion in writing; ${q >= 0.6 ? 'it is read with attention' : 'it is filed with the others'}.`);
    }
    if (choice === 'excuse') return addLog(raise(s, -4), 'You ask to be excused. It is granted; it is also noticed.');
    return addLog(raise(s, -1.5), 'You decline with thanks; another cardinal goes as envoy.');
  },
});

registerScheduled('rome-trip', (s, e) => {
  const kind = e.data?.kind as RomeTaskKind;
  const task: RomeTask = { kind, ref: String(e.data?.ref), week: s.weekStart };
  const next = withRome(s, { away: { until: s.weekStart + WEEKS_AWAY[kind] * W, why: taskTitle(task) }, task });
  return addLog(next, `You leave for ${kind === 'legation' ? 'your mission' : 'Rome'}: ${taskTitle(task).toLowerCase().replace(/^the /, 'the ')}. The vicar general and the curia carry the see.`);
});

/** Delegation while away: what you would have decided goes to those you delegated it to. */

// ---- The scenes ----

function questionNode(q: RomeQuestion, next: string | undefined, seed: number): SceneNode {
  const choices: SceneChoice[] = q.options.map((o) => ({ label: o.label, score: o.score, note: o.note, next }));
  // A steady, seeded shuffle, so the best answer is not always first.
  const order = choices.map((c, i) => ({ c, k: (seed * 31 + i * 17) % 7 })).sort((a, b) => a.k - b.k).map((x) => x.c);
  return { text: q.text, hint: q.hint, choices: order };
}

function buildRome(s: GameState): Scene | null {
  const t = romeOf(s).task;
  if (!t || (!isAway(s) && !(t.kind === 'visit' && t.ref === 'host'))) return null;
  const seed = t.week / 7;
  const nodes: Record<string, SceneNode> = {};
  let max = 0;
  if (t.kind === 'synod') {
    const x = SYNOD_TOPICS.find((y) => y.id === t.ref)!;
    nodes.intro = { text: `The Synod Hall: bishops from every continent, auditors, fraternal delegates, the Holy Father at the head table. The theme: ${x.theme}.`, hint: 'Small groups by language, then interventions in the hall, then a vote on each paragraph of the final document.', choices: [{ label: 'Take your seat', next: 'q0' }] };
    nodes.q0 = questionNode(x.questions[0], 'speech', seed);
    nodes.speech = {
      text: 'Your intervention in the hall: four minutes, by the clock. How do you use them?',
      hint: 'Interventions are timed; the wise bishop makes one point well.',
      choices: [
        { label: 'One point, drawn from your own people, made well within the time', score: 1, note: 'Several bishops quote it afterward.', next: 'q1' },
        { label: 'Everything you can fit in, until the microphone is cut', score: 0, note: 'The moderator cuts you off mid-sentence.', next: 'q1' },
      ],
    };
    nodes.q1 = questionNode(x.questions[1], 'time', seed + 1);
    max = 3;
  } else if (t.kind === 'visit') {
    const p = romeOf(s).pope;
    const who = p?.name ? `Pope ${p.name}` : 'the Holy Father';
    const home = p?.yours;
    if (t.ref === 'host') {
      nodes.intro = { text: `${home ? `${who}, once your predecessor here, comes home.` : `${who} lands at your city’s airport.`} The nuncio, the governor, the mayor, and you at the foot of the steps; the bands, the children with flowers.`, hint: 'You are his host: welcome him in the name of the local Church, and let him meet your people.', choices: [{ label: 'Go forward to greet him', next: 'welcome' }] };
      nodes.welcome = {
        text: 'At the start of the Mass, the local Ordinary greets the Holy Father. What do you say?',
        hint: 'A short greeting: the welcome of the local Church, a word about its people, gratitude for his coming.',
        choices: [
          { label: 'A short welcome in the name of your people, with a word of their faith and their struggles', score: 1, note: 'He clasps your hands; the crowd roars.', next: 'gift' },
          { label: 'A long account of the archdiocese’s achievements', score: 0, note: 'The master of ceremonies glances at his watch.', next: 'gift' },
        ],
      };
      nodes.gift = {
        text: 'The archdiocese’s gift to the Holy Father:',
        hint: 'A gift of the local Church, made by its people, means more than anything bought.',
        choices: [
          { label: 'A chalice made by local craftsmen, and an envelope for his charities from the people’s collection', score: 1, note: 'He holds the chalice up for the people to see.', next: 'private' },
          { label: 'An expensive watch', score: 0, note: 'He thanks you politely, and gives it to the poor that evening.', next: 'private' },
        ],
      };
      nodes.private = {
        text: 'In the car afterward, a few minutes alone. What do you speak of?',
        hint: 'Tell him of your people and their needs; ask his prayers. It is not the moment to ask anything for yourself.',
        choices: [
          { label: 'Your people, your priests, their needs; you ask his prayers', score: 1, note: 'He promises to pray for them by name.', next: 'time' },
          { label: 'Your hopes for a red hat', score: 0, note: 'He smiles and changes the subject.', next: 'time' },
        ],
      };
      max = 3;
    } else {
      nodes.intro = { text: `With a pilgrimage of your people you join ${who} in another city: a vast Mass, the bishops of the country around the altar.`, hint: 'You are a guest here, with your people.', choices: [{ label: 'Take your place', next: 'people' }] };
      nodes.people = {
        text: 'Afterward, a few minutes when the Holy Father greets the bishops. What do you do?',
        hint: 'Bring your people with you, as you can.',
        choices: [
          { label: 'Bring forward a family from your pilgrimage to meet him', score: 1, note: 'They will tell their grandchildren.', next: 'time' },
          { label: 'Greet him yourself and step back', score: 0.5, note: 'A warm word.', next: 'time' },
        ],
      };
      max = 1;
    }
  } else if (t.kind === 'congregation') {
    nodes.intro = { text: 'The New Synod Hall. The See is vacant; the cardinals, electors and those over eighty alike, meet each morning in General Congregation (UDG 7-13). Each may speak of what the Church needs in her next Pope.', hint: 'What you stress helps the candidates who share it, in the votes to come.', choices: [{ label: 'Take your seat', next: 'oath' }] };
    nodes.oath = {
      text: 'First, each cardinal swears to keep the norms of the constitution and its secrecy (UDG 12). Then the matters before the College:',
      hint: 'During a vacancy the College governs only ordinary business and what cannot be put off; it may change nothing in the Church’s law, nor anything the Pope alone may do (UDG 1-2).',
      choices: [
        { label: 'Leave the great decisions to the new Pope; deal only with what cannot wait', score: 1, note: 'As the constitution requires (UDG 2).', next: 'speak' },
        { label: 'Propose that the College settle a long-disputed question while it can', score: 0, note: 'The camerlengo reminds you: the College may not do what belongs to the Pope alone (UDG 1).', next: 'speak' },
      ],
    };
    nodes.speak = {
      text: 'Your turn to speak. What do you say the Church most needs?',
      hint: 'No answer is wrong: each speaks to a real need, and each favors different men.',
      choices: (Object.keys(THEMES) as (keyof typeof THEMES)[]).map((k) => ({ label: `Above all, ${THEMES[k]}`, score: 1, note: 'Heads nod; some cardinals seek you out at the coffee break.', next: 'time', text: `#theme:${k}` })),
    };
    max = 2;
  } else if (t.kind === 'plenary') {
    const d = dicasteryOf(t.ref)!;
    nodes.intro = { text: `The plenary of the ${d.name}: the prefect presides; the members, cardinals and bishops from every continent, sit around a long table. ${d.about}`, hint: 'Each member speaks briefly to each question.', choices: [{ label: 'Take your seat', next: 'q0' }] };
    nodes.q0 = questionNode(d.questions[0], 'q1', seed);
    nodes.q1 = questionNode(d.questions[1], 'time', seed + 1);
    max = 3;
  } else if (t.kind === 'extraordinary') {
    const x = EXTRAORDINARY.find((e) => e.id === t.ref)!;
    nodes.intro = { text: `The Synod Hall, the College of Cardinals in scarlet. The Holy Father opens the consistory on ${x.topic}.`, hint: 'You speak in turn, briefly; what is said in the hall stays in the hall.', choices: [{ label: 'Listen to the opening', next: 'q0' }] };
    nodes.q0 = questionNode(x.question, 'press', seed);
    nodes.press = {
      text: 'At the door a journalist asks what the cardinals said behind closed doors.',
      hint: 'The interventions are reserved; the Holy See speaks for the consistory.',
      choices: [
        { label: '“The Holy See will tell you what can be told. I can tell you we prayed, and listened.”', score: 1, note: 'Courteous and discreet.', next: 'time' },
        { label: 'Tell the journalist who said what', score: 0, note: 'It is in the papers by evening; Rome is not pleased.', next: 'time' },
      ],
    };
    max = 3;
  } else {
    const m = MISSIONS.find((x) => x.id === t.ref)!;
    nodes.intro = { text: `${m.place[0].toUpperCase()}${m.place.slice(1)}: ${m.occasion}. The square is full; the local bishop greets you as the Holy Father’s envoy.`, hint: 'You come in the Pope’s name, not your own.', choices: [{ label: 'Begin', next: 'letter' }] };
    nodes.letter = {
      text: 'At the start of the Mass, what is read?',
      hint: 'The envoy’s letter of appointment is read, so the people know whom he represents (c. 358).',
      choices: [
        { label: 'The Holy Father’s letter naming you his special envoy', score: 1, note: 'Read in the local tongue; the crowd applauds the Pope’s name.', next: 'homily' },
        { label: 'Nothing: they know who you are', score: 0, note: 'The master of ceremonies hands you the letter anyway.', next: 'homily' },
      ],
    };
    nodes.homily = {
      text: 'Your homily:',
      hint: 'Carry the Holy Father’s greeting, honor the local Church and its saints, and preach Christ.',
      choices: [
        { label: 'The Holy Father’s greeting, the local Church’s own story and saints, and Christ at the center', score: 1, note: 'The bishop embraces you afterward.', next: 'blessing' },
        { label: 'Your own archdiocese and its achievements', score: 0, note: 'Polite applause.', next: 'blessing' },
        { label: 'A learned lecture on ecclesiology', score: 0.5, note: 'Correct, and long.', next: 'blessing' },
      ],
    };
    nodes.blessing = {
      text: 'At the end:',
      hint: 'An envoy is often given the faculty to impart the Apostolic Blessing in the Pope’s name.',
      choices: [
        { label: 'Impart the Apostolic Blessing, as the Holy Father has granted', score: 1, note: 'The crowd kneels on the stones.', next: 'time' },
        { label: 'Give your own blessing and leave', score: 0.5, note: 'The bishop reminds you afterward of the faculty you were given.', next: 'time' },
      ],
    };
    max = 4;
  }
  nodes.time = {
    text: t.kind === 'legation' || t.kind === 'visit' ? 'The evening, when it is over.' : 'An evening free in Rome.',
    hint: 'A cardinal looks after his titular church; Rome is also where you are known.',
    choices: [
      { label: t.kind === 'legation' ? 'Dine with the local bishop and his priests' : t.kind === 'visit' ? 'Thank the volunteers, the police, and the choirs' : isCardinal(s) ? 'Visit your titular church and its people' : 'Pray at the tomb of St. Peter', score: 1, note: 'Remembered with gratitude.' },
      { label: 'Rest at your hotel', score: 0.5, note: 'You needed it.' },
    ],
  };
  max += 1;
  return { kind: 'rome', title: taskTitle(t), nodes, node: 'intro', score: 0, max, transcript: [nodes.intro.text], data: { task: t.kind, ref: t.ref } };
}

function romeOutcome(s: GameState, sc: Scene, ratio: number, played: boolean): GameState {
  const kind = sc.data.task as RomeTaskKind;
  if (kind === 'congregation') {
    const mark = (sc.doc ?? []).find((l) => l.startsWith('#theme:'));
    const k = effectiveSkills(s.archbishop!);
    const theme = (mark?.slice(7) as Leaning | undefined) ?? (k.liturgy >= k.pastoral ? 'tradition' : 'pastor');
    const next = withRome(setTheme(raise(s, ratio * 3), theme), { task: undefined });
    return addLog(next, `At the General Congregations you speak of ${THEMES[theme]}.`);
  }
  const gain = kind === 'extraordinary' ? 8 : kind === 'legation' ? 5 : kind === 'visit' ? 4 : 6;
  let next = withRome(raise(s, ratio * gain - 1), { task: undefined });
  if (kind === 'legation') next = bump(next, { engagement: ratio, faith: ratio * 0.5 });
  if (kind === 'visit') {
    const host = sc.data.ref === 'host';
    const grand = romeOf(s).visitGrand ? 1.4 : 1;
    next = bump(next, host ? { faith: 3 * ratio * grand, engagement: 4 * ratio * grand } : { faith: ratio, engagement: ratio });
  }
  if (played) next = practise(practise(next, 'diplomacy', 2), kind === 'legation' ? 'preaching' : 'governance', 1);
  const title = taskTitle({ kind, ref: String(sc.data.ref), week: 0 });
  return addLog(next, `${title}: ${ratio >= 0.85 ? 'your voice carried weight; Rome will remember it' : ratio >= 0.55 ? 'you served well' : 'you were there, and little more'}.`, ratio >= 0.55 ? 'good' : 'neutral');
}

registerDuty('rome', buildRome, (s, sc, r) => romeOutcome(s, sc, r, true));

// ---- The Synod of Bishops, and a papal visit (Stage 11 extras) ----

registerOpener('rome-synod', (s) => openEvent(s, { kind: 'rome-synod', week: s.weekStart, due: s.weekStart + 6 * W, data: { ref: SYNOD_TOPICS[0].id, day: s.weekStart + W, how: isCardinal(s) ? 'named' : 'elected' } }));
registerEvent({
  kind: 'rome-synod', category: 'admin',
  title: () => 'The Synod of Bishops',
  text: (ev) => `${ev.data?.how === 'named' ? 'The Holy Father names you' : 'The bishops of your country elect you'} a member of the coming assembly of the Synod of Bishops, on ${SYNOD_TOPICS.find((x) => x.id === ev.data?.ref)?.theme}, about ${shortDate(Number(ev.data?.day))} (c. 346 §1). The assembly lasts about three weeks in Rome.`,
  options: () => [
    { id: 'go', label: 'Accept, and go to Rome', detail: `${formatMoney(TRAVEL)} for travel; three weeks away, the curia carrying the see.` },
    { id: 'decline', label: 'Excuse yourself: the archdiocese needs you', detail: 'Another bishop goes in your place.' },
  ],
  fallback: () => 'go',
  apply: (s, ev, choice) => {
    if (choice === 'decline') return addLog(raise(s, -1), 'You excuse yourself from the Synod; another bishop goes in your place.');
    const day = Number(ev.data?.day);
    return addLog(schedule(bump(s, { treasury: -TRAVEL }), { week: Math.max(day, s.weekStart + W), kind: 'rome-trip', data: { kind: 'synod', ref: String(ev.data?.ref) } }), `You will go to Rome for the Synod about ${shortDate(day)}.`);
  },
});

const VISIT = {
  grand: { label: 'A great open-air Mass in the stadium, with every parish', cost: 650_000, fx: 1.4 },
  modest: { label: 'Mass at the cathedral and a visit to the poor', cost: 180_000, fx: 1 },
} as const;

registerOpener('papal-visit', (s) => openEvent(s, { kind: 'papal-visit', week: s.weekStart, due: s.weekStart + 6 * W, data: { host: 1, day: s.weekStart + W } }));
registerEvent({
  kind: 'papal-visit', category: 'admin',
  title: (ev) => (ev.data?.host ? 'The Holy Father will come to your city' : 'The Holy Father will visit your country'),
  text: (ev, s) => {
    const p = romeOf(s).pope;
    const who = p?.yours ? `Pope ${p.name}, once Archbishop here,` : p?.name ? `Pope ${p.name}` : 'The Holy Father';
    return ev.data?.host
      ? `${who} will make an apostolic journey to the country about ${shortDate(Number(ev.data?.day))}, and your city is on it. You are his host. How will the archdiocese receive him?`
      : `${who} will make an apostolic journey to the country about ${shortDate(Number(ev.data?.day))}, to other cities. You may join him there.`;
  },
  options: (ev) => ev.data?.host
    ? (Object.keys(VISIT) as (keyof typeof VISIT)[]).map((k) => ({ id: k, label: VISIT[k].label, detail: `${formatMoney(VISIT[k].cost)} for the preparations, security, and the altar.` }))
    : [
      { id: 'join', label: 'Join him, with a pilgrimage from the archdiocese', detail: `${formatMoney(TRAVEL)}; a week away.` },
      { id: 'home', label: 'Stay, and follow it with your people', detail: 'A Mass of thanksgiving at the cathedral.' },
    ],
  fallback: (ev) => (ev.data?.host ? 'modest' : 'join'),
  apply: (s, ev, choice) => {
    const day = Number(ev.data?.day);
    if (choice === 'home') return addLog(bump(s, { faith: 0.5 }), 'You will follow the visit with your people, with a Mass of thanksgiving at the cathedral.');
    const v = VISIT[choice as keyof typeof VISIT];
    const next = bump(s, { treasury: -(v?.cost ?? TRAVEL) });
    return addLog(schedule(next, { week: Math.max(day, s.weekStart + W), kind: 'papal-visit-day', data: { ref: ev.data?.host ? 'host' : 'guest', grand: choice === 'grand' ? 1 : 0 } }), v ? 'The preparations begin: committees, security, the altar, the choirs.' : 'You will join the Holy Father, with a pilgrimage from the archdiocese.');
  },
});

registerScheduled('papal-visit-day', (s, e) => {
  const host = e.data?.ref === 'host';
  const task: RomeTask = { kind: 'visit', ref: host ? 'host' : 'guest', week: s.weekStart };
  const next = withRome(s, { task, visitGrand: e.data?.grand ? 1 : 0, ...(host ? {} : { away: { until: s.weekStart + W, why: 'The Holy Father’s visit to the country' } }) });
  return addLog(next, host ? 'The Holy Father arrives in your city.' : 'You join the Holy Father on his journey.', 'good');
});
