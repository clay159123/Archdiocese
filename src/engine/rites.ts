import type { GameState } from '../types';
import { registerDuty, dutyMode, practise, type Scene, type SceneChoice, type SceneNode } from './scenes';
import { addLog, clamp } from './log';
import { effectiveSkills } from './archbishop';
import { dimsOf } from './formation';

// 12d: teaching, and the great rites. Teaching: a catechesis for those to be confirmed, a talk to the seminarians (which
// helps their formation), or a lecture at the university, once a week. The great rites follow the game's own events:
// after the June ordinations, the rite of ordination of priests (Rites of Ordination, 2nd typical ed., 1989/2021);
// after the dedication of the new cathedral, the Order of the Dedication of a Church and an Altar (1977; 2018 English).
// The event itself has happened; the scene is how well you celebrated it.

export interface PendingRite { kind: 'ordination' | 'dedication' | 'abbatial'; week: number; names?: string; relics?: boolean; abbess?: boolean }

function shuffle<T>(xs: T[], seed: number): T[] {
  const a = [...xs];
  let x = seed || 3;
  for (let i = a.length - 1; i > 0; i--) {
    x = (x * 1103515245 + 12345) & 0x7fffffff;
    const j = x % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Steps of a rite in order: at each, "what comes next?" among the right one and two others still to come. */
function orderNodes(steps: { label: string; note: string }[], prefix: string, seed: number, end: string, hint: string): Record<string, SceneNode> {
  const nodes: Record<string, SceneNode> = {};
  steps.forEach((st, i) => {
    const later = steps.slice(i + 1);
    const decoys = shuffle(later.length >= 2 ? later : [...later, ...steps.slice(0, i)], seed + i).slice(0, 2);
    const next = i + 1 < steps.length ? `${prefix}${i + 1}` : end;
    nodes[`${prefix}${i}`] = {
      text: i === 0 ? 'What comes first?' : 'What comes next?',
      hint: `${hint} Next: ${st.label.toLowerCase()}.`,
      choices: shuffle<SceneChoice>([
        { label: st.label, score: 1, note: st.note, next },
        ...decoys.map((d) => ({ label: d.label, score: 0, note: `Not yet: the master of ceremonies leads you instead to ${st.label.toLowerCase()}. ${st.note}`, next })),
      ], seed * 7 + i),
    };
  });
  return nodes;
}

// ---- The rite of ordination of priests ----

const ORDINATION_STEPS = [
  { label: 'The calling and presentation of the elect', note: '“Let those who are to be ordained priests come forward.” Asked whether they are worthy, the priest presenting them answers; you choose them for the Order of the Priesthood.' },
  { label: 'The homily', note: 'You preach to the elect and to the people.' },
  { label: 'The promises of the elect', note: 'They promise to serve, to preach, to celebrate the mysteries; and, their hands in yours, respect and obedience to you and your successors.' },
  { label: 'The Litany of the Saints, the elect lying prostrate', note: 'The whole Church in heaven is called upon, as they lie face down before the altar.' },
  { label: 'The laying on of hands', note: 'In silence you lay your hands on the head of each; then every priest present does the same.' },
  { label: 'The Prayer of Ordination', note: 'With hands outstretched, you pray the essential words, asking the Father to give these his servants the dignity of the priesthood and renew in them the Spirit of holiness.' },
  { label: 'Vesting with the stole and chasuble', note: 'The stole now worn as a priest wears it, and the chasuble.' },
  { label: 'The anointing of their hands', note: 'With sacred chrism you anoint the palms of each new priest.' },
  { label: 'The handing over of the bread and wine', note: '“Accipe oblationem plebis sanctae Deo offerendam. Agnosce quod agis, imitare quod tractabis, et vitam tuam mysterio dominicae crucis conforma”: understand what you do, imitate what you celebrate, conform your life to the Cross.' },
  { label: 'The fraternal kiss of peace', note: 'You embrace each new priest; the priests present welcome them into the presbyterate.' },
];

function buildOrdination(_s: GameState, r: PendingRite): Scene {
  const seed = r.week;
  const nodes: Record<string, SceneNode> = {
    intro: {
      text: `The cathedral is full: families, seminarians, nearly every priest of the archdiocese. Today you ordain ${r.names ?? 'the new priests'} to the priesthood, within the Mass.`,
      hint: 'The Rites of Ordination give the order: the calling, homily, promises, litany, laying on of hands, Prayer of Ordination, vesting, anointing, handing over, and the kiss of peace.',
      choices: [{ label: 'Process in and begin', next: 'o0' }],
    },
    ...orderNodes(ORDINATION_STEPS.slice(0, 5), 'o', seed, 'silence', 'The calling, homily, promises, litany, and laying on of hands.'),
    silence: {
      text: 'You stand before the first of the elect to lay hands on him. What do you say?',
      hint: 'The laying on of hands is done in silence, as in the earliest rites; the words come in the Prayer of Ordination that follows.',
      choices: shuffle<SceneChoice>([
        { label: 'Nothing: lay hands on him in silence', score: 1, note: 'The silence fills the cathedral. Then each priest present comes and does the same.', next: 'oil' },
        { label: '“Receive the Holy Spirit”', score: 0, note: 'In this rite the laying on of hands is done in silence; those words came at the end of the older rite of 1962. The words of ordination are in the Prayer that follows.', next: 'oil' },
        { label: 'A short prayer of your own', score: 0.2, note: 'Kindly meant; but the rite asks for silence here.', next: 'oil' },
      ], seed + 41),
    },
    oil: {
      text: 'With hands outstretched you pray the Prayer of Ordination, asking the Father to give them the dignity of the priesthood; the new priests are vested in the stole and chasuble. Then a deacon brings a vessel for the anointing of their hands. Which oil?',
      hint: 'The hands of a priest are anointed with sacred chrism, which you consecrated at the Chrism Mass.',
      choices: shuffle<SceneChoice>([
        { label: 'Sacred chrism', score: 1, note: 'You anoint their palms: “Dominus Iesus Christus, quem Pater unxit Spiritu Sancto et virtute, te custodiat…”: may Christ, whom the Father anointed, keep you for the sanctifying of his people.', next: 'gift' },
        { label: 'The oil of catechumens', score: 0, note: 'That oil is for those preparing for Baptism; the deacon quietly brings the chrism.', next: 'gift' },
        { label: 'The oil of the sick', score: 0, note: 'That is for the Anointing of the Sick; the deacon quietly brings the chrism.', next: 'gift' },
      ], seed + 43),
    },
    gift: {
      text: 'Then the people bring the bread and wine for the Mass. What do you do with them?',
      hint: 'You hand the paten and chalice to each new priest, with the words “Accipe oblationem plebis sanctae…”',
      choices: shuffle<SceneChoice>([
        { label: 'Hand the paten and chalice to each new priest, with the words of the rite', score: 1, note: '“Agnosce quod agis, imitare quod tractabis”: each kneels to receive them.', next: 'kiss' },
        { label: 'Bless them and place them on the altar yourself', score: 0, note: 'In this rite they are handed to the new priests; the master of ceremonies guides you back.', next: 'kiss' },
      ], seed + 47),
    },
    kiss: {
      text: 'And to close the rite of ordination?',
      hint: 'The fraternal kiss of peace: you, and then the priests, welcome the new priests.',
      choices: [
        { label: 'Embrace each new priest with the kiss of peace', score: 1, note: 'The priests of the archdiocese come forward one by one to welcome their new brothers. Then the Mass goes on, and they concelebrate with you for the first time.' },
        { label: 'Continue straight to the Eucharistic Prayer', score: 0, note: 'The priests in their stalls look at each other; the master of ceremonies whispers about the kiss of peace, and you go back.' },
      ],
    },
  };
  return { kind: 'rites', title: 'The ordination of priests', nodes, node: 'intro', score: 0, max: 9, transcript: [nodes.intro.text], data: { rite: 'ordination' } };
}

// ---- The dedication of the cathedral and its altar ----

const DEDICATION_STEPS = (relics: boolean) => [
  { label: 'The handing over of the building, and the opening of the doors', note: 'The architect and builders give you the church; you open its doors to the people.' },
  { label: 'The blessing and sprinkling of water', note: 'You bless water and sprinkle the people, the walls, and the altar.' },
  { label: 'The Liturgy of the Word, and the homily', note: 'The first reading is from Nehemiah, as the rite prescribes: Ezra reads the law to the people (Neh 8).' },
  { label: 'The Litany of the Saints', note: 'The saints are called upon, the Church on earth joining the Church in heaven.' },
  ...(relics ? [{ label: 'The deposition of the relics beneath the altar', note: 'The relics of the martyrs and saints are placed beneath the altar, not in its top.' }] : []),
  { label: 'The Prayer of Dedication', note: 'With hands outstretched, you pray the great prayer that dedicates this house to God for ever.' },
  { label: 'The anointing of the altar and the walls', note: 'You pour chrism on the altar and anoint it, then the walls at the crosses.' },
  { label: 'The incensing of the altar and the church', note: 'Incense burns on the altar itself; the church fills with its smoke.' },
  { label: 'The covering and lighting of the altar and the church', note: 'The altar is dressed; you hand a lighted candle to the deacon, “Lumen Christi in Ecclesia refulgeat”: may the light of Christ shine in the Church. Every light in the church is lit.' },
];

function buildDedication(_s: GameState, r: PendingRite): Scene {
  const seed = r.week + 5;
  const steps = DEDICATION_STEPS(!!r.relics);
  const nodes: Record<string, SceneNode> = {
    intro: {
      text: 'The day of dedication. The people gather outside the closed doors of the new cathedral; inside, the altar stands bare, the walls marked with crosses, the candles unlit.',
      hint: 'The Order of the Dedication of a Church and an Altar: the doors, the water, the Word, the litany, the relics, the prayer, the anointing, incense, and light.',
      choices: [{ label: 'Begin', next: 'd0' }],
    },
    ...orderNodes(steps, 'd', seed, 'chrism', 'The doors, the water, the Word, the litany, the relics, the prayer, the anointing, incense, and light.'),
    chrism: {
      text: 'Looking back on the anointing: with which oil did you anoint the altar?',
      hint: 'The altar and walls are anointed with sacred chrism: the altar becomes a symbol of Christ, the Anointed One.',
      choices: shuffle<SceneChoice>([
        { label: 'Sacred chrism', score: 1, note: 'Rightly: the altar is a sign of Christ, the Anointed One.', next: 'crosses' },
        { label: 'The oil of the sick', score: 0, note: 'Not that oil; it is chrism that anoints an altar.', next: 'crosses' },
        { label: 'Holy water', score: 0, note: 'Water was for the sprinkling; the anointing is with chrism.', next: 'crosses' },
      ], seed + 53),
    },
    crosses: {
      text: 'And the walls: how many crosses did you anoint?',
      hint: 'The rite allows twelve crosses (for the twelve apostles) or four.',
      choices: shuffle<SceneChoice>([
        { label: 'Twelve, for the twelve apostles (or four, as the rite allows)', score: 1, note: 'Each with a candle beneath it, to be lit every year on the anniversary.' },
        { label: 'One, at the entrance', score: 0, note: 'The rite asks for twelve, or four.' },
        { label: 'Seven, one for each sacrament', score: 0, note: 'A lovely thought; the rite asks for twelve, or four.' },
      ], seed + 59),
    },
  };
  return { kind: 'rites', title: 'The dedication of the cathedral', nodes, node: 'intro', score: 0, max: steps.length + 2, transcript: [nodes.intro.text], data: { rite: 'dedication' } };
}

function riteOutcome(s: GameState, sc: Scene, ratio: number, played: boolean): GameState {
  const ord = sc.data.rite === 'ordination';
  let next: GameState = {
    ...s,
    duties: { ...s.duties, pendingRite: undefined },
    resources: { ...s.resources, faith: Math.round(clamp(s.resources.faith + ratio * (ord ? 1 : 1.5), 0, 100) * 10) / 10, engagement: Math.round(clamp(s.resources.engagement + ratio * 0.8, 0, 100) * 10) / 10 },
  };
  if (ord) {
    // The newly ordained remember the day.
    const year = new Date(s.weekStart * 86_400_000).getUTCFullYear();
    next = { ...next, clergy: next.clergy.map((c) => (c.ordained === year && c.kind === 'diocesan' ? { ...c, morale: clamp(c.morale + ratio * 6, 0, 100) } : c)) };
  }
  if (played) next = practise(next, 'liturgy', 3);
  if (sc.data.rite === 'abbatial') return addLog(next, `The abbatial blessing ${ratio >= 0.85 ? 'is celebrated with great beauty; the community will remember it' : ratio >= 0.6 ? 'is celebrated well' : 'has its stumbles, though the blessing is no less given'}.`, 'good');
  return addLog(next, ord
    ? `The ordination ${ratio >= 0.85 ? 'is celebrated beautifully; the new priests will remember it all their lives' : ratio >= 0.6 ? 'is celebrated well' : 'has its stumbles, though the new priests are no less priests'}.`
    : `The dedication ${ratio >= 0.85 ? 'is celebrated with a splendor the city will long remember' : ratio >= 0.6 ? 'is celebrated well' : 'has its stumbles; the cathedral is no less dedicated'}.`, 'good');
}


// ---- The blessing of an abbot or abbess (Ordo benedictionis abbatis et abbatissae, 1970) ----

function buildAbbatial(r: PendingRite): Scene {
  const abbess = !!r.abbess;
  const who = abbess ? 'abbess' : 'abbot';
  const steps = [
    { label: `The presentation of the ${who}-elect`, note: `Two members of the community present their newly elected ${who} to you.` },
    { label: 'The homily', note: `You preach on the ${who} as one who holds the place of Christ in the monastery, as the Rule says.` },
    { label: 'The examination', note: `The elect promises to keep the Rule, to guide the community by word and example, and to be faithful to the Church.` },
    { label: 'The Litany of the Saints', note: 'The elect kneels, or lies prostrate, as the saints are called upon.' },
    { label: 'The prayer of blessing', note: `With hands outstretched, you pray that the Spirit give the ${who} wisdom to govern.` },
    { label: 'The giving of the Rule', note: `You hand the ${who} the Rule, “to guide and keep those whom God entrusts to you.”` },
    { label: abbess ? 'The ring' : 'The ring, mitre, and pastoral staff', note: abbess ? 'The ring, sign of fidelity to Christ.' : 'The ring, the mitre, and the pastoral staff of a shepherd of his monks.' },
  ];
  const seed = r.week + 11;
  const nodes: Record<string, SceneNode> = {
    intro: {
      text: `In the church of the ${r.names ?? 'new abbey'}, the community and its friends gather for the blessing of its first ${who}, within the Mass.`,
      hint: 'The presentation, homily, examination, litany, prayer of blessing, the Rule, and the insignia.',
      choices: [{ label: 'Begin', next: 'a0' }],
    },
    ...orderNodes(steps, 'a', seed, 'nature', 'The presentation, homily, examination, litany, prayer of blessing, the Rule, and the insignia.'),
    nature: {
      text: `A visitor asks you afterward: “So the ${who} was ordained today?”`,
      hint: `It is a blessing, not an ordination: the ${who} receives no new holy order${abbess ? '' : '; an abbot remains a priest, not a bishop'}.`,
      choices: shuffle<SceneChoice>([
        { label: `“No: it is a blessing, not an ordination. The ${who} receives grace to govern the community, but no new holy order.”`, score: 1, note: 'The visitor nods; few know the difference.', next: 'kiss' },
        { label: `“Yes, ${abbess ? 'she' : 'he'} is now a bishop of the monastery.”`, score: 0, note: 'Not so: an abbatial blessing confers no holy order.', next: 'kiss' },
      ], seed + 7),
    },
    kiss: {
      text: 'And at the end of the rite?',
      hint: `You embrace the new ${who}; then the community comes forward in turn.`,
      choices: [
        { label: `Give the kiss of peace, and the community comes forward to greet their ${who}`, score: 1, note: `One by one they come, ${abbess ? 'the nuns' : 'the monks'} who chose her to lead them.`.replace(abbess ? '' : 'her', abbess ? 'her' : 'him') },
        { label: 'Go straight on with the Mass', score: 0, note: 'The master of ceremonies reminds you of the kiss of peace; you go back.' },
      ],
    },
  };
  return { kind: 'rites', title: `The blessing of an ${who}`, nodes, node: 'intro', score: 0, max: steps.length + 2, transcript: [nodes.intro.text], data: { rite: 'abbatial' } };
}

// ---- Teaching ----

const AUDIENCES = [
  {
    id: 'confirmandi', title: 'A catechesis for the confirmandi', where: 'A hall full of teenagers preparing for Confirmation, some interested, some not.',
    topic: { good: 'The Holy Spirit gives you gifts for a mission: your life matters to God', cold: 'The seven gifts of the Holy Spirit, defined one by one', wrong: 'Confirmation as a graduation from religious education' },
    method: { good: 'Tell your own story, then take their questions', mid: 'A clear talk with slides', poor: 'Read from the Catechism' },
    question: { asks: 'A boy at the back: “Why should I get confirmed if I’m not sure I believe?”', good: '“Because the Spirit you receive is the help you are asking for. Honest questions are welcome; bring them with you.”', cold: '“The Church requires it for full initiation.”', wrong: '“Don’t, then.”' },
    fx: 'youth',
  },
  {
    id: 'seminarians', title: 'A talk to the seminarians', where: 'The seminarians gather in the chapel to hear their Archbishop.',
    topic: { good: 'The priest as a man of prayer: everything else flows from it', cold: 'The canonical obligations of pastors', wrong: 'How to manage a parish budget' },
    method: { good: 'Speak from your own priesthood, frankly', mid: 'A reasoned conference', poor: 'Read a document aloud' },
    question: { asks: 'A first-year seminarian: “Were you ever afraid you weren’t good enough to be a priest?”', good: '“Every day. That is why it is grace, not our own strength. Stay close to Him.”', cold: '“The Church judges suitability through formation.”', wrong: '“Never.”' },
    fx: 'formation',
  },
  {
    id: 'university', title: 'A lecture at the university', where: 'A lecture hall at the state university: students, professors, a few critics.',
    topic: { good: 'Faith and reason: why the Church founded universities', cold: 'A survey of Thomist epistemology', wrong: 'Why students should avoid philosophy' },
    method: { good: 'A lecture, then open questions', mid: 'A lecture without questions', poor: 'A sermon' },
    question: { asks: 'A professor: “Doesn’t the Church just tell people what to think?”', good: '“The Church asks people to think, about everything, and trusts that truth cannot contradict truth. That is why she built the first universities.”', cold: '“The Magisterium has authority to teach.”', wrong: '“Yes, and that is a good thing.”' },
    fx: 'university',
  },
] as const;

function buildTeaching(s: GameState, target?: string): Scene | null {
  if (s.duties?.lastTeaching === s.weekStart) return null;
  const a = AUDIENCES.find((x) => x.id === target) ?? AUDIENCES[Math.floor(s.weekStart / 7) % AUDIENCES.length];
  const seed = s.weekStart + 17;
  const nodes: Record<string, SceneNode> = {
    intro: { text: a.where, choices: [{ label: 'Go to the lectern', next: 'topic' }] },
    topic: {
      text: 'What will you speak about?',
      hint: 'Fit the subject to the audience: what will help these people most?',
      choices: shuffle<SceneChoice>([
        { label: a.topic.good, score: 1, note: 'They lean forward.', next: 'method' },
        { label: a.topic.cold, score: 0.5, note: 'Sound, but not what they needed to hear first.', next: 'method' },
        { label: a.topic.wrong, score: 0, note: 'It misses the point; some stop listening.', next: 'method' },
      ], seed),
    },
    method: {
      text: 'How will you teach it?',
      hint: 'People remember what touches them, and what they could ask about.',
      choices: shuffle<SceneChoice>([
        { label: a.method.good, score: 1, note: 'They are with you all the way.', next: 'question' },
        { label: a.method.mid, score: 0.6, note: 'Clear, and a little distant.', next: 'question' },
        { label: a.method.poor, score: 0.1, note: 'Eyes glaze.', next: 'question' },
      ], seed + 3),
    },
    question: {
      text: a.question.asks,
      hint: 'Answer honestly, and from faith; a question is an opening.',
      choices: shuffle<SceneChoice>([
        { label: a.question.good, score: 1, note: 'The room goes quiet; then someone nods.' },
        { label: a.question.cold, score: 0.4, note: 'True, and it closes the conversation.' },
        { label: a.question.wrong, score: 0, note: 'Not the answer they will remember kindly.' },
      ], seed + 5),
    },
  };
  return { kind: 'teaching', title: a.title, nodes, node: 'intro', score: 0, max: 3, transcript: [nodes.intro.text], data: { audience: a.id } };
}

function teachingOutcome(s: GameState, sc: Scene, ratio: number, played = true): GameState {
  const aud = AUDIENCES.find((x) => x.id === sc.data.audience) ?? AUDIENCES[0];
  let next: GameState = { ...s, duties: { ...s.duties, lastTeaching: s.weekStart } };
  if (aud.fx === 'formation' && next.seminary) {
    next = { ...next, seminary: { ...next.seminary, seminarians: next.seminary.seminarians.map((m) => {
      const d = dimsOf(m);
      return { ...m, dims: { ...d, spiritual: Math.round(Math.min(10, d.spiritual + ratio * 0.3) * 10) / 10 } };
    }) } };
  }
  const eng = aud.fx === 'youth' ? 0.8 : aud.fx === 'university' ? 0.6 : 0.2;
  next = { ...next, resources: { ...next.resources, faith: Math.round(clamp(next.resources.faith + ratio * 0.4, 0, 100) * 10) / 10, engagement: Math.round(clamp(next.resources.engagement + ratio * eng, 0, 100) * 10) / 10 } };
  if (played) next = practise(practise(next, 'preaching', 1), aud.fx === 'university' ? 'diplomacy' : 'pastoral', 1);
  return addLog(next, `${aud.title}: ${ratio >= 0.85 ? 'it is talked about for weeks' : ratio >= 0.55 ? 'well received' : 'it falls a little flat'}${aud.fx === 'formation' ? '; the seminarians’ spiritual formation is the richer for it' : ''}.`, ratio >= 0.55 ? 'good' : 'neutral');
}

registerDuty('teaching', buildTeaching, (s, sc, r) => teachingOutcome(s, sc, r));
registerDuty('rites', (s) => {
  const r = s.duties?.pendingRite;
  if (!r) return null;
  return r.kind === 'ordination' ? buildOrdination(s, r) : r.kind === 'abbatial' ? buildAbbatial(r) : buildDedication(s, r);
}, (s, sc, r) => riteOutcome(s, sc, r, true));

/** A rite awaits: played, or (by your settings, or after a month) taken from your liturgical skill. Teaching, left
 *  to its course, now and then. */
export function advanceRites(s: GameState): GameState {
  if (!s.archbishop || s.staffingSetup) return s;
  let next = s;
  const r = s.duties?.pendingRite;
  if (r && (dutyMode(s, 'rites') === 'auto' || s.weekStart - r.week >= 4 * 7)) {
    const k = effectiveSkills(s.archbishop).liturgy;
    const ratio = clamp(0.45 + k * 0.04, 0.45, 0.85);
    const fake: Scene = { kind: 'rites', title: '', nodes: {}, node: '', score: 0, max: 1, transcript: [], data: { rite: r.kind } };
    next = riteOutcome(next, fake, ratio, false);
  }
  if (dutyMode(s, 'teaching') !== 'play' && new Date(s.weekStart * 86_400_000).getUTCDate() > 21) {
    const k = effectiveSkills(s.archbishop);
    const ratio = clamp(0.4 + (k.preaching + k.pastoral) * 0.02, 0.4, 0.8);
    const aud = AUDIENCES[Math.floor(s.weekStart / 7) % AUDIENCES.length];
    const fake: Scene = { kind: 'teaching', title: '', nodes: {}, node: '', score: 0, max: 1, transcript: [], data: { audience: aud.id } };
    next = teachingOutcome(next, fake, ratio * 0.8, false);
  }
  return next;
}

export const TEACHING_AUDIENCES = AUDIENCES.map((a) => ({ id: a.id, title: a.title }));
