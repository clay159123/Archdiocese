import type { GameState } from '../types';
import { registerDuty, dutyMode, practise, type Scene, type SceneNode } from './scenes';
import { PENITENTS, SEAL_TESTS } from '../data/penitents';
import { ASKER_SETTING, QUESTIONS } from '../data/faithQuestions';
import { addLog, clamp } from './log';
import { effectiveSkills } from './archbishop';
import { toYMD } from './calendar/dates';

// 12c: hearing confessions, and answering questions about the faith. Confessions: three penitents on a Saturday at
// the cathedral, each heard, counseled, given a penance, and absolved; some Saturdays, a test of the seal, which is
// inviolable (c. 983 §1): a confessor who directly violates it incurs an excommunication reserved to the Apostolic
// See (c. 1386 §1). Questions: four askers, from children to reporters, each answered truly and kindly, or not.

/** A deterministic pick of n items, so a scene reads the same if reopened. */
function pick<T>(xs: T[], n: number, seed: number): T[] {
  const a = [...xs];
  let x = seed || 7;
  for (let i = a.length - 1; i > 0; i--) {
    x = (x * 1103515245 + 12345) & 0x7fffffff;
    const j = x % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}
const order3 = <T,>(xs: T[], seed: number) => pick(xs, xs.length, seed);

export const doneThisWeek = (s: GameState, k: 'confession' | 'questions') =>
  (k === 'confession' ? s.duties?.lastConfession : s.duties?.lastQuestions) === s.weekStart;

// ---- Confession ----

function buildConfession(s: GameState): Scene | null {
  if (doneThisWeek(s, 'confession')) return null;
  const seed = s.weekStart;
  const people = pick(PENITENTS, 3, seed);
  const sealTest = toYMD(s.weekStart).day % 3 === 0 ? SEAL_TESTS[(seed / 7) % SEAL_TESTS.length | 0] : undefined;
  const nodes: Record<string, SceneNode> = {
    intro: {
      text: 'Saturday afternoon at the cathedral. You take your place in the confessional, put on the purple stole, and pray for those who will come. The line is short today; three people wait.',
      choices: [{ label: 'Slide open the screen', next: 'p0-hear' }],
    },
  };
  people.forEach((p, i) => {
    const after = i + 1 < people.length ? `p${i + 1}-hear` : sealTest ? 'seal' : undefined;
    nodes[`p${i}-hear`] = {
      text: `${p.who}. After the sign of the cross: “${p.says}”`,
      hint: 'Listen first. A confessor is a father and a physician before he is a judge (CCC 1465).',
      choices: order3([
        { label: 'Listen patiently, and ask gently what weighs on them most', score: 1, note: 'They say more, and more honestly.', next: `p${i}-counsel` },
        { label: 'Move them along; others are waiting', score: 0, note: 'They finish quickly, and leave out what mattered most.', next: `p${i}-counsel` },
        { label: 'Begin with a lesson on the sin', score: 0.3, note: 'They fall silent and wait for you to finish.', next: `p${i}-counsel` },
      ], seed + i),
    };
    nodes[`p${i}-counsel`] = {
      text: 'What counsel do you give?',
      hint: p.hint,
      choices: order3([
        { label: p.counsel.good.text, score: 1, note: p.counsel.good.note, next: `p${i}-penance` },
        { label: p.counsel.lax.text, score: 0, note: p.counsel.lax.note, next: `p${i}-penance` },
        { label: p.counsel.harsh.text, score: 0.2, note: p.counsel.harsh.note, next: `p${i}-penance` },
      ], seed + i * 5),
    };
    nodes[`p${i}-penance`] = {
      text: 'And for a penance?',
      hint: 'A penance should fit the sin and the person, and help repair what was harmed (CCC 1460).',
      choices: order3([
        { label: p.penance.good.text, score: 1, note: p.penance.good.note, next: `p${i}-absolve` },
        { label: p.penance.light.text, score: 0.3, note: p.penance.light.note, next: `p${i}-absolve` },
        { label: p.penance.heavy.text, score: 0.2, note: p.penance.heavy.note, next: `p${i}-absolve` },
      ], seed + i * 11),
    };
    nodes[`p${i}-absolve`] = {
      text: 'They pray the Act of Contrition. You raise your right hand.',
      hint: 'They are sorry and resolve to amend; give absolution with the Church’s words (CCC 1449).',
      choices: [
        { label: '“…I absolve you from your sins, in the name of the Father, and of the Son, and of the Holy Spirit.”', score: 1, note: '“Amen.” They go out lighter than they came in.', next: after },
      ],
    };
  });
  if (sealTest) {
    nodes.seal = {
      text: `You come out of the confessional. ${sealTest.who}. “${sealTest.asks}”`,
      hint: 'The sacramental seal is inviolable: a confessor may not betray a penitent in any way, by word or in any manner, for any reason (c. 983 §1; CCC 1467). Breaking it directly incurs excommunication reserved to the Holy See (c. 1386 §1).',
      choices: order3([
        { label: 'Say nothing of any confession: “I can never speak of what is said in confession, or of who came.”', score: 2, note: 'They press; you do not move. The seal holds, as it always must (c. 983).' },
        { label: 'Confirm only that the person came to confession', score: -1, note: 'Even that betrays a penitent: the seal forbids revealing anything “in any manner” (c. 983 §1). You will have to confess this yourself.' },
        { label: 'Tell them what was said; the law of the state requires it', score: -6, note: 'You have directly violated the seal. No civil law can permit it; you incur excommunication reserved to the Apostolic See (c. 1386 §1).', next: undefined },
      ], seed + 99),
    };
  }
  const max = people.length * 4 + (sealTest ? 2 : 0);
  return { kind: 'confession', title: 'Confessions at the cathedral', nodes, node: 'intro', score: 0, max, transcript: [nodes.intro.text], data: { seal: sealTest ? 1 : 0 } };
}

function confessionOutcome(s: GameState, sc: Scene, ratio: number): GameState {
  const broke = sc.transcript.some((t) => t.includes('You have directly violated the seal'));
  let next: GameState = { ...s, duties: { ...s.duties, lastConfession: s.weekStart } };
  if (broke) {
    next = { ...next, resources: { ...next.resources, faith: clamp(next.resources.faith - 3, 0, 100), engagement: clamp(next.resources.engagement - 4, 0, 100) } };
    return addLog(next, 'You broke the seal of confession. You have incurred an excommunication reserved to the Apostolic Penitentiary (c. 1386 §1). The scandal spreads; you must seek absolution from Rome.', 'bad');
  }
  next = { ...next, resources: { ...next.resources, faith: Math.round(clamp(next.resources.faith + ratio * 0.5, 0, 100) * 10) / 10, engagement: Math.round(clamp(next.resources.engagement + ratio * 0.3, 0, 100) * 10) / 10 } };
  next = practise(next, 'pastoral', 2);
  return addLog(next, `You hear confessions at the cathedral: ${ratio >= 0.85 ? 'word spreads of a gentle confessor, and the line grows' : ratio >= 0.6 ? 'penitents go away consoled' : 'some go away less consoled than they came'}.`, ratio >= 0.6 ? 'good' : 'neutral');
}

// ---- Questions about the faith ----

function buildQuestions(s: GameState): Scene | null {
  if (doneThisWeek(s, 'questions')) return null;
  const seed = s.weekStart * 3 + 1;
  const qs = pick(QUESTIONS, 4, seed);
  const nodes: Record<string, SceneNode> = {
    intro: {
      text: 'This week you have said yes to several invitations: to answer whatever people ask you about the faith.',
      choices: [{ label: 'Go and answer their questions', next: 'q0' }],
    },
  };
  qs.forEach((q, i) => {
    nodes[`q${i}`] = {
      text: `At ${q.where ?? ASKER_SETTING[q.asker]}: ${q.who.charAt(0).toLowerCase() + q.who.slice(1)} asks, “${q.asks}”`,
      hint: q.hint,
      choices: order3([
        { label: q.good.text, score: 1, note: q.good.note, next: i + 1 < qs.length ? `q${i + 1}` : undefined },
        { label: q.cold.text, score: 0.5, note: q.cold.note, next: i + 1 < qs.length ? `q${i + 1}` : undefined },
        { label: q.wrong.text, score: 0, note: q.wrong.note, next: i + 1 < qs.length ? `q${i + 1}` : undefined },
      ], seed + i * 13),
    };
  });
  return { kind: 'questions', title: 'Questions about the faith', nodes, node: 'intro', score: 0, max: qs.length, transcript: [nodes.intro.text], data: {} };
}

function questionsOutcome(s: GameState, sc: Scene, ratio: number): GameState {
  // The answers given that were wrong or misleading.
  const wrongNotes = new Set(QUESTIONS.map((q) => q.wrong.note));
  const wrong = sc.transcript.filter((t) => wrongNotes.has(t)).length;
  let next: GameState = {
    ...s,
    duties: { ...s.duties, lastQuestions: s.weekStart },
    resources: { ...s.resources, faith: Math.round(clamp(s.resources.faith + ratio * 0.6 - wrong * 0.2, 0, 100) * 10) / 10, engagement: Math.round(clamp(s.resources.engagement + ratio * 0.4, 0, 100) * 10) / 10 },
  };
  next = practise(practise(next, 'preaching', 1), 'diplomacy', 1);
  return addLog(next, `You answer questions about the faith${wrong ? `; ${wrong === 1 ? 'one answer brings' : `${wrong} answers bring`} letters of correction from the faithful` : ''}: ${ratio >= 0.85 ? 'clear and kind, and people talk about it' : ratio >= 0.6 ? 'well received' : 'some left more confused than before'}.`, wrong ? 'neutral' : 'good');
}

registerDuty('confession', (s) => buildConfession(s), confessionOutcome);
registerDuty('questions', (s) => buildQuestions(s), questionsOutcome);

/** Left to take their course: confessions every Saturday and questions now and then, as his pastoral gifts allow. */
export function advanceConfession(s: GameState): GameState {
  if (!s.archbishop || s.staffingSetup) return s;
  const k = effectiveSkills(s.archbishop);
  const d = toYMD(s.weekStart).day;
  let next = s;
  if (dutyMode(s, 'confession') !== 'play' && d > 7 && d <= 14) {
    const r = clamp(0.4 + k.pastoral * 0.04, 0.4, 0.85);
    next = { ...next, resources: { ...next.resources, faith: Math.round(clamp(next.resources.faith + r * 0.35, 0, 100) * 10) / 10 } };
  }
  if (dutyMode(s, 'questions') !== 'play' && d > 14 && d <= 21) {
    const r = clamp(0.4 + (k.preaching + k.diplomacy) * 0.02, 0.4, 0.85);
    next = { ...next, resources: { ...next.resources, engagement: Math.round(clamp(next.resources.engagement + r * 0.3, 0, 100) * 10) / 10 } };
  }
  return next;
}
