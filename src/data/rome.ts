// Stage 11b: a cardinal's duties to the Pope. Cardinals assist him collegially in consistories and individually in
// offices (c. 349, 353); they are members of the dicasteries (c. 356) and may be sent as his legate or special envoy
// (c. 358). A residential cardinal goes to Rome when called and otherwise stays in his see. Dicasteries as named in
// Praedicate Evangelium (2022). The questions are the game's own; no real deliberation is portrayed.

export type RomeSkill = 'preaching' | 'pastoral' | 'administration' | 'liturgy' | 'governance' | 'diplomacy';

export interface RomeOption { label: string; score: number; note: string }
export interface RomeQuestion { text: string; hint: string; options: RomeOption[] }

export interface Dicastery { id: string; name: string; skill: RomeSkill; about: string; questions: RomeQuestion[] }

export const DICASTERIES: Dicastery[] = [
  {
    id: 'worship', name: 'Dicastery for Divine Worship and the Discipline of the Sacraments', skill: 'liturgy',
    about: 'The liturgy and the sacraments: translations, the discipline of the sacraments, the rites.',
    questions: [
      {
        text: 'The plenary considers a draft instruction on the care of churches no longer needed for worship. What do you urge?',
        hint: 'c. 1222: a church may be reduced to profane but not sordid use, for grave reasons, after the bishop hears the council of priests.',
        options: [
          { label: 'Keep the canon’s safeguards: grave reasons, the council of priests heard, a use that is not sordid, the sacred objects removed with care', score: 1, note: 'The prefect thanks you: the draft is tightened along those lines.' },
          { label: 'Let each bishop sell as he thinks best, with no further rule', score: 0, note: 'Several members object that the law already asks more (c. 1222 §2).' },
          { label: 'Forbid any church ever being sold', score: 0, note: 'Unworkable where congregations have gone; the members pass over it.' },
        ],
      },
      {
        text: 'A bishops’ conference asks approval for a new translation of a rite. The draft is fluent but loose with the Latin. Your view?',
        hint: 'Liturgiam authenticam (2001) and Magnum principium (2017): the conference prepares and approves; the Apostolic See confirms, attending to fidelity.',
        options: [
          { label: 'Ask for revisions where the meaning departs from the typical edition, then confirm it', score: 1, note: 'Faithful and pastoral: the members agree.' },
          { label: 'Confirm it as it stands: the conference knows its people', score: 0.5, note: 'Some members worry about fidelity; it goes back for a few changes.' },
          { label: 'Refuse it outright and impose Rome’s own translation', score: 0, note: 'Not the dicastery’s role since 2017; the members are uneasy.' },
        ],
      },
    ],
  },
  {
    id: 'clergy', name: 'Dicastery for the Clergy', skill: 'pastoral',
    about: 'Priests and deacons, their life and ministry, and the seminaries.',
    questions: [
      {
        text: 'The plenary discusses priests worn out by too many parishes. What do you propose?',
        hint: 'A priest is to have rest and a yearly retreat (c. 276, 283 §2); bishops are to care for their priests (c. 384).',
        options: [
          { label: 'Guidelines on rest, fraternity, spiritual direction, and realistic assignments, with bishops made responsible', score: 1, note: 'Practical and humane; it goes into the final text.' },
          { label: 'Ordain more quickly and shorten formation', score: 0, note: 'The members recall the Ratio fundamentalis (2016): formation is not to be cut short.' },
          { label: 'Nothing: each priest must manage his own burdens', score: 0, note: 'Several members point to c. 384: the bishop must care for his priests.' },
        ],
      },
      {
        text: 'Some seminaries report few candidates and fewer formators. What do you urge?',
        hint: 'The Ratio fundamentalis (2016) allows seminaries to be joined across dioceses, for a real community and good formators.',
        options: [
          { label: 'Join small seminaries into regional ones with good formators and a real community', score: 1, note: 'The members agree; it is what the Ratio foresees.' },
          { label: 'Keep every seminary open whatever the cost', score: 0, note: 'A seminary of three men and one formator forms no one well.' },
          { label: 'Form men online and in parishes alone', score: 0, note: 'The Ratio asks for a community of formation; the members decline.' },
        ],
      },
    ],
  },
  {
    id: 'bishops', name: 'Dicastery for Bishops', skill: 'governance',
    about: 'The selection of bishops for the Latin Church, and the governance of dioceses.',
    questions: [
      {
        text: 'The members weigh the list for a troubled diocese. One candidate is brilliant but has never governed; another is a steady pastor of long experience. Your view?',
        hint: 'c. 378 §1: outstanding in faith, morals, piety, zeal, wisdom, prudence, and human virtues, with good repute.',
        options: [
          { label: 'The experienced pastor: a troubled diocese needs a steady hand and proven prudence', score: 1, note: 'The members agree; the brilliant priest is kept in mind for later.' },
          { label: 'The brilliant one: troubles need new ideas', score: 0.5, note: 'A respectable view, but the members prefer experience here.' },
          { label: 'Whoever the local politicians prefer', score: 0, note: 'c. 377 §5: no rights or privileges of election or presentation are granted to civil authorities. The members are cool.' },
        ],
      },
      {
        text: 'A bishop has let a scandal fester for years. What do you urge?',
        hint: 'Vos estis lux mundi (2019/2023) provides for investigating bishops’ actions and omissions.',
        options: [
          { label: 'An investigation under Vos estis lux mundi, fairly conducted, with the Holy Father to decide', score: 1, note: 'Just and in order; the members concur.' },
          { label: 'Move him quietly to another diocese', score: 0, note: 'The members recall where that has led before.' },
          { label: 'Ask the press to judge', score: 0, note: 'Not a procedure; the members pass over it.' },
        ],
      },
    ],
  },
  {
    id: 'evangelization', name: 'Dicastery for Evangelization', skill: 'preaching',
    about: 'The proclamation of the Gospel and the young Churches of the mission lands.',
    questions: [
      {
        text: 'The plenary considers how to reach young adults who have drifted away. What do you propose?',
        hint: 'Christus vivit (2019): meet the young where they are, with the kerygma, accompaniment, and community.',
        options: [
          { label: 'The plain proclamation of Christ, with friendship, accompaniment, and real communities to belong to', score: 1, note: 'The members take it up; several share what works in their dioceses.' },
          { label: 'Better marketing: a new logo and slogan', score: 0, note: 'The members are polite.' },
          { label: 'Wait for them to come back of their own accord', score: 0, note: 'The members disagree: the Church goes out.' },
        ],
      },
      {
        text: 'A young diocese in mission lands asks for priests. What do you offer?',
        hint: 'c. 271: a bishop may allow his priests to serve where there is grave shortage; a written agreement settles their rights.',
        options: [
          { label: 'A priest of your own, for some years, by written agreement with the bishop there (c. 271)', score: 1, note: 'The prefect thanks you warmly; it is noticed.' },
          { label: 'Money only', score: 0.5, note: 'Welcome, but men were asked for.' },
          { label: 'Nothing: your own priests are too few', score: 0, note: 'True perhaps, but the members had hoped for generosity.' },
        ],
      },
    ],
  },
  {
    id: 'unity', name: 'Dicastery for Promoting Christian Unity', skill: 'diplomacy',
    about: 'Dialogue with the Orthodox and the other Christian communities.',
    questions: [
      {
        text: 'A dialogue with an Orthodox Church stalls over the role of the Bishop of Rome. What do you urge?',
        hint: 'Ut unum sint (1995) invited a patient common search for a way of exercising the primacy open to a new situation.',
        options: [
          { label: 'Patience, prayer, and study together of the first millennium, as Ut unum sint invited', score: 1, note: 'The members agree: the dialogue continues.' },
          { label: 'Give up the primacy to reach agreement', score: 0, note: 'Not possible: it belongs to the faith (Pastor aeternus; Lumen gentium 22).' },
          { label: 'End the dialogue', score: 0, note: 'Unity is Christ’s own prayer (Jn 17:21). The members decline.' },
        ],
      },
      {
        text: 'A joint commemoration is proposed with other Christians. How far should Catholics take part?',
        hint: 'Common prayer is encouraged; Eucharistic communion follows the Directory for Ecumenism (1993) and c. 844.',
        options: [
          { label: 'A common service of the Word and prayer, while not sharing the Eucharist beyond what c. 844 allows', score: 1, note: 'Generous and faithful; the members agree.' },
          { label: 'A shared Eucharist for all', score: 0, note: 'Contrary to c. 844 and the Directory; the members object.' },
          { label: 'No part at all', score: 0, note: 'Common prayer is encouraged (Unitatis redintegratio 8); the members disagree.' },
        ],
      },
    ],
  },
  {
    id: 'doctrine', name: 'Dicastery for the Doctrine of the Faith', skill: 'preaching',
    about: 'Safeguarding the faith and morals; the gravest delicts.',
    questions: [
      {
        text: 'A popular theologian’s book is said to deny the Resurrection of the body. What do you urge?',
        hint: 'The Regulations for Doctrinal Examination (1997): a careful study, the author heard, a chance to clarify.',
        options: [
          { label: 'A careful study of the text, the author heard and invited to clarify, before any judgment', score: 1, note: 'Fair and in order; the members agree.' },
          { label: 'An immediate public condemnation', score: 0, note: 'The procedures require the author be heard first.' },
          { label: 'Nothing: theologians must be free', score: 0, note: 'The Resurrection of the body is of the faith; the members disagree.' },
        ],
      },
      {
        text: 'The plenary considers a guide for bishops on artificial intelligence. What should it stress?',
        hint: 'Antiqua et nova (2025): human dignity, the person’s own judgment and responsibility, and the common good.',
        options: [
          { label: 'Human dignity, human judgment and responsibility, and the good of the poor and the worker', score: 1, note: 'The members take it up.' },
          { label: 'A ban on any use of it', score: 0, note: 'The members think it unrealistic.' },
          { label: 'Leave it to the engineers', score: 0, note: 'The members disagree: it is a moral question.' },
        ],
      },
    ],
  },
];

export const dicasteryOf = (id?: string) => DICASTERIES.find((d) => d.id === id);

/** Questions put to an extraordinary consistory. */
export const EXTRAORDINARY: { id: string; topic: string; question: RomeQuestion }[] = [
  {
    id: 'finances', topic: 'the finances of the Holy See',
    question: {
      text: 'The Holy Father asks the cardinals how the Holy See’s finances can be put on a sound footing.',
      hint: 'Transparency, outside audit, and spending within means: what any sound institution needs.',
      options: [
        { label: 'Independent audits, published accounts, and a budget that lives within its means', score: 1, note: 'The Holy Father nods; several cardinals speak in the same sense.' },
        { label: 'Sell some of the Vatican’s art', score: 0, note: 'The patrimony of the Church is not for sale; there is a murmur.' },
        { label: 'Raise what the dioceses send each year', score: 0.5, note: 'Possible, but it does not answer the question.' },
      ],
    },
  },
  {
    id: 'family', topic: 'the pastoral care of families',
    question: {
      text: 'The Holy Father asks how the Church can better accompany families today.',
      hint: 'Familiaris consortio and Amoris laetitia: marriage preparation, accompaniment, the parish as a family of families, the Church’s teaching proposed whole and with mercy.',
      options: [
        { label: 'Better marriage preparation, accompaniment after the wedding, and parishes that welcome families, with the Church’s teaching proposed whole and with mercy', score: 1, note: 'A sound intervention; it is well received.' },
        { label: 'Change the teaching on marriage', score: 0, note: 'The indissolubility of marriage is not the Church’s to change (Mt 19:6); the hall is quiet.' },
        { label: 'Leave families to themselves', score: 0, note: 'The Holy Father looks disappointed.' },
      ],
    },
  },
  {
    id: 'jubilee', topic: 'the preparation of a Jubilee',
    question: {
      text: 'The Holy Father asks how a coming Jubilee can be a time of grace and not only of tourism.',
      hint: 'A Jubilee is pilgrimage, confession, the indulgence, and works of mercy.',
      options: [
        { label: 'Put confession, pilgrimage, the indulgence, and works of mercy at its heart, in every diocese as well as in Rome', score: 1, note: 'Several cardinals take up the point about the dioceses.' },
        { label: 'Concentrate on the events in Rome', score: 0.5, note: 'Important, but most of the faithful will not come to Rome.' },
        { label: 'A program of concerts', score: 0, note: 'The cardinals are unconvinced.' },
      ],
    },
  },
];

/** Missions as the Holy Father's special envoy (c. 358). Places are described, not named. */
export const MISSIONS: { id: string; occasion: string; place: string }[] = [
  { id: 'congress', occasion: 'a national Eucharistic congress', place: 'a Catholic nation of Central Europe' },
  { id: 'shrine', occasion: 'the four-hundredth anniversary of a Marian shrine', place: 'the Andes' },
  { id: 'cathedral', occasion: 'the dedication of a new cathedral in a young diocese', place: 'East Africa' },
  { id: 'jubilee', occasion: 'the close of a jubilee year in an ancient see', place: 'the Levant' },
  { id: 'martyrs', occasion: 'the beatification of martyrs', place: 'Southeast Asia' },
];

export type RomeTaskKind = 'plenary' | 'extraordinary' | 'legation' | 'congregation' | 'synod' | 'visit';
export interface RomeTask { kind: RomeTaskKind; ref: string; week: number }

export function taskTitle(t: RomeTask): string {
  if (t.kind === 'congregation') return 'The General Congregations of the College of Cardinals';
  if (t.kind === 'synod') return `The Synod of Bishops, on ${SYNOD_TOPICS.find((x) => x.id === t.ref)?.theme ?? 'the life of the Church'}`;
  if (t.kind === 'visit') return t.ref === 'host' ? 'The Holy Father comes to your city' : 'The Holy Father’s visit to your country';
  if (t.kind === 'plenary') return `The plenary of the ${dicasteryOf(t.ref)?.name ?? 'dicastery'}`;
  if (t.kind === 'extraordinary') return `An extraordinary consistory on ${EXTRAORDINARY.find((e) => e.id === t.ref)?.topic ?? 'a grave question'}`;
  const m = MISSIONS.find((x) => x.id === t.ref);
  return `Special envoy to ${m?.occasion ?? 'a celebration'}${m ? `, in ${m.place}` : ''}`;
}

/** Assemblies of the Synod of Bishops (c. 342-348; Episcopalis communio, 2018): a theme, and what is put to the members. */
export const SYNOD_TOPICS: { id: string; theme: string; questions: RomeQuestion[] }[] = [
  {
    id: 'eucharist', theme: 'the Eucharist, source and summit of the Church’s life',
    questions: [
      {
        text: 'In your small group, the moderator asks why so many Catholics no longer believe Christ is truly present in the Eucharist. What do you say?',
        hint: 'Catechesis, the beauty and reverence of the liturgy, and adoration, as the National Eucharistic Revival in the United States tried.',
        options: [
          { label: 'Teach it plainly, celebrate it reverently, and give people time before the Blessed Sacrament', score: 1, note: 'The group puts it into its report.' },
          { label: 'Stop speaking of the Real Presence, since it confuses people', score: 0, note: 'The group is aghast: it is the faith of the Church (CCC 1374).' },
          { label: 'Leave it to the theologians', score: 0, note: 'The group moves on.' },
        ],
      },
      {
        text: 'A paragraph of the final document on Sunday Mass is put to the vote. It needs two-thirds. How do you vote?',
        hint: 'The paragraph restates the Sunday obligation (c. 1247) and asks pastors to make Sunday Mass worth coming to.',
        options: [
          { label: 'Placet: it is sound and pastoral', score: 1, note: 'It passes with a large majority.' },
          { label: 'Non placet: it should drop the obligation', score: 0, note: 'The obligation is the Church’s law (c. 1247); your vote is in a small minority.' },
        ],
      },
    ],
  },
  {
    id: 'young', theme: 'young people, the faith, and vocational discernment',
    questions: [
      {
        text: 'In your small group: what keeps young people in the Church?',
        hint: 'Christus vivit (2019): friendship with Christ, real community, mentors, and a mission to give themselves to.',
        options: [
          { label: 'Friendship with Christ, a real community, adults who walk with them, and something worth giving their lives to', score: 1, note: 'The young auditors in the hall applaud.' },
          { label: 'Entertainment, to compete with their phones', score: 0, note: 'The young auditors look unconvinced.' },
          { label: 'Stricter rules', score: 0, note: 'The group is doubtful.' },
        ],
      },
      {
        text: 'A paragraph on vocations to the priesthood and religious life is put to the vote. How do you vote?',
        hint: 'It asks every parish to pray for vocations and propose them openly; most bishops support it.',
        options: [
          { label: 'Placet', score: 1, note: 'It passes.' },
          { label: 'Non placet: vocations are a private matter', score: 0, note: 'A small minority votes with you.' },
        ],
      },
    ],
  },
  {
    id: 'mission', theme: 'the mission of the Church in a secular age',
    questions: [
      {
        text: 'In your small group: how should the Church speak to a culture that no longer shares her assumptions?',
        hint: 'Evangelii nuntiandi and Evangelii gaudium: the witness of life, the plain proclamation of Christ, and dialogue without losing the Gospel.',
        options: [
          { label: 'With the witness of lives changed by Christ, the plain proclamation, and respectful dialogue', score: 1, note: 'Your phrase is taken up in the report.' },
          { label: 'By adopting the culture’s views to seem relevant', score: 0, note: 'The group objects: salt that loses its taste (Mt 5:13).' },
          { label: 'By withdrawing from public life', score: 0, note: 'The group objects: the Church is sent (Mt 28:19).' },
        ],
      },
      {
        text: 'A paragraph urging every diocese to form lay missionaries is put to the vote. How do you vote?',
        hint: 'The laity share in the Church’s mission by baptism (c. 225).',
        options: [
          { label: 'Placet', score: 1, note: 'It passes easily.' },
          { label: 'Non placet: mission belongs to the clergy', score: 0, note: 'c. 225: all the baptized are called to it. Your vote is noted.' },
        ],
      },
    ],
  },
];
