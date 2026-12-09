import type { GameState } from '../types';
import { registerDuty, dutyMode, practise, type Scene, type SceneChoice, type SceneNode } from './scenes';
import { addLog, clamp } from './log';
import { effectiveSkills } from './archbishop';
import { dimsOf } from './formation';
import { titularOf } from '../data/cardinal';
import { endTenure, resignationOf } from './resignation';
import { bury } from './tomb';

// 12d: teaching, and the great rites. Teaching: a catechesis for those to be confirmed, a talk to the seminarians (which
// helps their formation), or a lecture at the university, once a week. The great rites follow the game's own events:
// after the June ordinations, the rite of ordination of priests (Rites of Ordination, 2nd typical ed., 1989/2021);
// after the dedication of the new cathedral, the Order of the Dedication of a Church and an Altar (1977; 2018 English).
// The event itself has happened; the scene is how well you celebrated it.

export interface PendingRite { kind: 'ordination' | 'dedication' | 'abbatial' | 'consistory' | 'possession' | 'farewell' | 'funeral'; week: number; names?: string; relics?: boolean; abbess?: boolean }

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
  // The funeral: he is buried (Stage 11 extras).
  if (sc.data.rite === 'funeral') {
    const next = bury({ ...s, duties: { ...s.duties, pendingRite: undefined }, resources: { ...s.resources, faith: Math.round(clamp(s.resources.faith + ratio, 0, 100) * 10) / 10 } });
    return played ? practise(next, 'liturgy', 2) : next;
  }
  // The farewell ends your tenure (11d).
  if (sc.data.rite === 'farewell') return endTenure({ ...s, duties: { ...s.duties, pendingRite: undefined } }, ratio * 1.5);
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
  if (played) next = practise(next, sc.data.rite === 'consistory' || sc.data.rite === 'possession' ? 'diplomacy' : 'liturgy', 3);
  if (sc.data.rite === 'consistory') return addLog(next, `The consistory: ${ratio >= 0.85 ? 'you received the scarlet with a grace your people saw and will remember' : ratio >= 0.6 ? 'a great day, well kept' : 'you stumbled through the ceremonies, but the Holy Father only smiled'}.`, 'good');
  if (sc.data.rite === 'possession') return addLog(next, `You take possession of your titular church: ${ratio >= 0.85 ? 'its people adopt you as their own' : ratio >= 0.6 ? 'a warm welcome' : 'polite, if a little puzzled'}.`, 'good');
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


// ---- The consistory (11a): the creation of new cardinals, in St. Peter's ----

const CONSISTORY_STEPS = [
  { label: 'The Holy Father’s greeting and the opening prayer', note: 'The Holy Father greets the College and the new cardinals; a short Liturgy of the Word follows.' },
  { label: 'The address of the first of the new cardinals', note: 'One of the new cardinals thanks the Holy Father in the name of all.' },
  { label: 'The Holy Father’s allocution', note: 'He speaks of the scarlet: a sign of readiness to give one’s life for Christ and his Church.' },
  { label: 'The formula of creation', note: 'By the authority of Almighty God, of the holy Apostles Peter and Paul, and his own, he creates and solemnly publishes the new cardinals, reading each name and order.' },
  { label: 'The profession of faith and the oath', note: 'The new cardinals say the Creed together, then swear fidelity and obedience to Peter and his successors.' },
  { label: 'The scarlet biretta', note: 'Kneeling before the Holy Father: “…accipe biretum rubrum, Cardinalatus dignitatis insigne, per quod significatur usque ad sanguinis effusionem… te ipsum intrepidum exhibere debere”: even to the shedding of blood.' },
  { label: 'The ring', note: '“Accipe anulum de manu Petri…”: from the hand of Peter, a sign that your love for the Church is strengthened by the love of the Prince of the Apostles.' },
  { label: 'The assignment of the title', note: 'He hands you the bull assigning your titular church in Rome: you are now one of the clergy of Rome.' },
  { label: 'The kiss of peace', note: 'With the Holy Father, then with the cardinals of the College, who welcome you among them.' },
];

function buildConsistory(r: PendingRite): Scene {
  const t = titularOf(r.names);
  const seed = r.week + 17;
  const hint = 'Greeting, address, allocution, the formula of creation, the Creed and oath, the biretta, the ring, the title, the kiss of peace.';
  const nodes: Record<string, SceneNode> = {
    intro: {
      text: 'St. Peter’s Basilica, before the Altar of the Confession. The College of Cardinals in scarlet; the new cardinals in the front row, in red cassock and rochet, waiting. Behind you somewhere, your family and your people.',
      hint,
      choices: [{ label: 'Begin', next: 'k0' }],
    },
    ...orderNodes(CONSISTORY_STEPS, 'k', seed, 'order', hint),
    order: {
      text: 'At the reception afterward a journalist asks: “Which of the three orders of cardinals are you now?”',
      hint: 'There are three orders: bishops, priests, and deacons (c. 350 §1). A residential archbishop is ordinarily made a Cardinal Priest, with a title in Rome.',
      choices: shuffle<SceneChoice>([
        { label: `“A Cardinal Priest, with the title of ${t?.name ?? 'a church in Rome'}.”`, score: 1, note: 'Exactly so: the order of priests, with a title (c. 350 §2).', next: 'visits' },
        { label: '“A Cardinal Bishop, since I am already a bishop.”', score: 0, note: 'Not so: the order of bishops is a handful of cardinals with suburbicarian sees and the Eastern patriarchs (c. 350 §1, §3). You are a Cardinal Priest.', next: 'visits' },
        { label: '“A Cardinal Deacon: every new cardinal begins as a deacon.”', score: 0, note: 'Not so: cardinal deacons are usually officials of the Curia, with a deaconry. You are a Cardinal Priest.', next: 'visits' },
      ], seed + 3),
    },
    visits: {
      text: 'In the afternoon, the courtesy visits: in the halls of the Apostolic Palace each new cardinal receives whoever comes. Your pilgrims, Romans, diplomats, strangers queue for an hour.',
      hint: 'They came a long way; they are the reason for the honor.',
      choices: [
        { label: 'Greet every one, as long as it takes', score: 1, note: 'You are the last to leave the hall. Your pilgrims will talk of it for years.' },
        { label: 'Greet the dignitaries; leave the rest to your secretary', score: 0, note: 'The ambassador is pleased; a woman from one of your parishes who saved for a year to come goes home without a word from you.' },
      ],
    },
  };
  return { kind: 'rites', title: 'The consistory', nodes, node: 'intro', score: 0, max: CONSISTORY_STEPS.length + 2, transcript: [nodes.intro.text], data: { rite: 'consistory' } };
}

// ---- Taking possession of the titular church (11a; c. 357 §1) ----

function buildPossession(r: PendingRite): Scene {
  const t = titularOf(r.names);
  const name = t?.name ?? 'your titular church';
  const seed = r.week + 23;
  const steps = [
    { label: 'Received at the door by the rector', note: 'The rector offers you the crucifix to kiss.' },
    { label: 'The sprinkling with holy water', note: 'You sprinkle yourself and the people, remembering baptism.' },
    { label: 'A prayer before the Blessed Sacrament', note: 'You kneel a while in the chapel of the Blessed Sacrament.' },
    { label: 'The reading of the papal bull', note: `The bull is read: you are given the Title of ${name}.` },
    { label: 'The Mass, with your homily', note: 'You celebrate the Mass with its people.' },
  ];
  const hint = 'The door and the crucifix, holy water, the Blessed Sacrament, the bull, then the Mass.';
  const nodes: Record<string, SceneNode> = {
    intro: { text: `Some weeks later, in Rome: ${name}. ${t?.about ?? ''} Its parishioners and your pilgrims fill the nave.`, hint, choices: [{ label: 'Arrive at the door', next: 'p0' }] },
    ...orderNodes(steps, 'p', seed, 'homily', hint),
    homily: {
      text: 'Your homily: what do you preach on?',
      hint: 'A guest preaching in someone else’s house: honor the house and its saints, and join it to your own people.',
      choices: shuffle<SceneChoice>([
        { label: `The church’s own saints and history, and the bond it makes between Rome and your people at home`, score: 1, note: 'The Romans are moved that you know their church; your pilgrims see why they came.', next: 'governance' },
        { label: 'Your own archdiocese and its needs', score: 0, note: 'Earnest, but the Romans hear a stranger talking about himself.', next: 'governance' },
        { label: 'A general homily on the Gospel of the day', score: 0, note: 'Sound, but it might have been given anywhere.', next: 'governance' },
      ], seed + 5),
    },
    governance: {
      text: 'At the reception the rector asks, a little anxiously: “What will you decide for the parish, Eminence?”',
      hint: 'c. 357 §1: a cardinal is to promote the good of his title by counsel and patronage, but has no power of governance over it.',
      choices: shuffle<SceneChoice>([
        { label: '“Nothing: it is in your hands and the Vicar of Rome’s. I will help by counsel, prayer, and patronage.”', score: 1, note: 'The rector relaxes; you will be a friend, not a master (c. 357 §1).', next: 'arms' },
        { label: '“I will review your accounts and your appointments.”', score: 0, note: 'Not so: a cardinal has no power of governance over his title (c. 357 §1). The rector is politely alarmed.', next: 'arms' },
      ], seed + 7),
    },
    arms: {
      text: 'Before you leave, workmen raise a painted shield over the door.',
      hint: 'By custom the cardinal’s arms go up at the entrance, beside the Holy Father’s.',
      choices: [
        { label: 'Your arms, beside the Holy Father’s, under the red hat', score: 1, note: 'There they will stay as long as you live.' },
        { label: 'The arms of your archdiocese alone', score: 0, note: 'The rector gently corrects you: it is your own arms, beside the Holy Father’s.' },
      ],
    },
  };
  return { kind: 'rites', title: `Taking possession of ${name}`, nodes, node: 'intro', score: 0, max: steps.length + 3, transcript: [nodes.intro.text], data: { rite: 'possession' } };
}

// ---- The funeral of your predecessor (Stage 11 extras; the Order of Christian Funerals) ----

function buildFuneral(s: GameState, r: PendingRite): Scene {
  const p = s.predecessorInfo;
  const who = p?.style ?? 'your predecessor';
  const steps = [
    { label: 'Receiving the body at the door of the cathedral', note: 'You sprinkle the coffin with holy water, remembering his baptism; the white pall is laid over it.' },
    { label: 'The Liturgy of the Word', note: 'Readings of the resurrection; the faithful pray for him.' },
    { label: 'Your homily', note: 'Not a eulogy, but the hope of the resurrection, and thanks for his years among you.' },
    { label: 'The Liturgy of the Eucharist', note: 'The Mass offered for him.' },
    { label: 'The final commendation and farewell', note: 'Incense and holy water; the Subvenite: “Subvenite, Sancti Dei, occurrite, Angeli Domini.”' },
    { label: 'The procession to the place of burial', note: 'The In paradisum: “In paradisum deducant te Angeli.”' },
  ];
  const seed = r.week + 31;
  const hint = 'Reception at the door, the Word, the homily, the Eucharist, the commendation, the procession to the tomb.';
  const nodes: Record<string, SceneNode> = {
    intro: { text: `The cathedral in mourning. ${who} lies in the coffin before the altar, vested as for Mass, the mitre on his head${p?.cardinal ? ', the scarlet beneath' : ''}. Bishops of the province, his priests and yours, the city.`, hint, choices: [{ label: 'Begin', next: 'f0' }] },
    ...orderNodes(steps, 'f', seed, 'place', hint),
    place: {
      text: 'Where is he laid to rest?',
      hint: 'c. 1242: no one is buried in a church, except the Roman Pontiff, cardinals, and diocesan bishops, even retired, in their own church.',
      choices: shuffle<SceneChoice>([
        { label: p?.tomb?.place === 'cemetery' ? 'In the archdiocesan cemetery, as he wished' : 'In his own cathedral, as the law allows a diocesan bishop (c. 1242)', score: 1, note: 'As it should be.', next: p?.cardinal ? 'galero' : undefined },
        { label: 'In the parish church of his childhood, under the nave', score: 0, note: 'Not permitted: only in his own church (c. 1242).', next: p?.cardinal ? 'galero' : undefined },
      ], seed + 9),
    },
    ...(p?.cardinal ? {
      galero: {
        text: 'And his red galero, the hat of a cardinal?',
        hint: 'By an old custom it hangs from the vault above a cardinal’s tomb, until it falls of itself.',
        choices: [
          { label: 'Hang it from the vault above him, to stay until it falls', score: 1, note: 'It goes up on a long cord, high in the shadows.' },
          { label: 'Put it in a glass case in the museum', score: 0.5, note: 'Safe, but the old custom is lost.' },
        ],
      },
    } : {}),
  };
  return { kind: 'rites', title: `The funeral of ${who}`, nodes, node: 'intro', score: 0, max: steps.length + 1 + (p?.cardinal ? 1 : 0), transcript: [nodes.intro.text], data: { rite: 'funeral' } };
}

// ---- The farewell Mass (11d) ----

function buildFarewell(s: GameState, r: PendingRite): Scene {
  const c = resignationOf(s).coadjutor;
  const successor = c?.here ? `Bishop ${c.given} ${c.surname}, your coadjutor` : 'your successor, whoever he will be';
  const seed = r.week + 29;
  const nodes: Record<string, SceneNode> = {
    intro: { text: 'The cathedral, full to the doors. Your priests concelebrate; the deacons, the religious, the schools, the parishes with their banners. Your last Mass as their archbishop.', hint: 'A farewell: gratitude, and making room for the one who comes after.', choices: [{ label: 'Begin', next: 'homily' }] },
    homily: {
      text: 'Your homily:',
      hint: 'Thank God and the people; commend them to your successor; preach Christ, who remains when bishops pass.',
      choices: shuffle<SceneChoice>([
        { label: 'Thanksgiving: for the people, the priests, the years; and Christ, who stays when bishops go', score: 1, note: 'Many are in tears; it is quoted for years.', next: 'priests' },
        { label: 'A review of what you accomplished', score: 0, note: 'True, and a little long; it sounds like a report.', next: 'priests' },
        { label: 'What you were not allowed to do, and who stood in the way', score: 0, note: 'The cathedral goes quiet in the wrong way.', next: 'priests' },
      ], seed),
    },
    priests: {
      text: 'Afterward, your priests come forward one by one. What do you say to them?',
      hint: 'A bishop is a father to his priests (c. 384); a farewell is a time to thank, and to ask pardon.',
      choices: shuffle<SceneChoice>([
        { label: 'Thank each by name, and ask their pardon for your failings', score: 1, note: 'An old pastor embraces you. Even those you clashed with soften.', next: 'successor' },
        { label: 'A word of general thanks to all', score: 0.5, note: 'Warm enough.', next: 'successor' },
      ], seed + 1),
    },
    successor: {
      text: `A reporter asks: what will you do for ${successor}?`,
      hint: 'The emeritus keeps his title but no governance; the wise one supports his successor quietly and does not stand in his light (c. 402).',
      choices: shuffle<SceneChoice>([
        { label: '“Pray for him, help when he asks, and otherwise keep out of his way.”', score: 1, note: 'Exactly what an emeritus should say (c. 402).', next: 'home' },
        { label: '“I will go on advising the curia, of course.”', score: 0, note: 'The curia exchanges glances: they will have one archbishop, not two.', next: 'home' },
      ], seed + 2),
    },
    home: {
      text: 'Where will you live?',
      hint: 'An emeritus may keep a residence in the diocese (c. 402 §1); the diocese provides for him (§2). The archbishop’s house is your successor’s.',
      choices: shuffle<SceneChoice>([
        { label: 'A modest house near a parish, helping with confirmations when asked', score: 1, note: 'The parish is delighted to have you.' },
        { label: 'Stay on in the archbishop’s residence', score: 0, note: 'It is your successor’s; the chancellor gently finds you somewhere else.' },
        ...(s.religious?.houses.monks || s.religious?.houses.nuns ? [{ label: 'Retire to the monastery you founded, to pray', score: 1, note: 'The community welcomes its founder home.' }] : []),
      ], seed + 3),
    },
  };
  return { kind: 'rites', title: 'Your farewell Mass', nodes, node: 'intro', score: 0, max: 4, transcript: [nodes.intro.text], data: { rite: 'farewell' } };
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
  return r.kind === 'ordination' ? buildOrdination(s, r) : r.kind === 'abbatial' ? buildAbbatial(r) : r.kind === 'consistory' ? buildConsistory(r) : r.kind === 'possession' ? buildPossession(r) : r.kind === 'farewell' ? buildFarewell(s, r) : r.kind === 'funeral' ? buildFuneral(s, r) : buildDedication(s, r);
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
