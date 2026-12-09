// Questions about the faith (12c), from children, catechumens, teenagers, skeptics, and reporters. Each has an answer
// that is true and pastoral, one that is true but cold or technical, and one that is wrong or misleading.

export interface Answer { text: string; note: string }
export interface FaithQuestion {
  id: string;
  asker: 'child' | 'catechumen' | 'teen' | 'skeptic' | 'reporter';
  who: string;
  asks: string;
  /** Where it is asked, if not the usual place for this kind of asker. */
  where?: string;
  good: Answer;
  cold: Answer;
  wrong: Answer;
  hint: string;
}

export const QUESTIONS: FaithQuestion[] = [
  {
    id: 'dog', asker: 'child', who: 'A girl of seven, very serious', asks: 'Will my dog be in heaven?',
    good: { text: '“God loves everything He made, and heaven will be perfectly happy. We can trust Him with your dog.”', note: 'True without claiming more than the Church knows; she hugs you. (CCC 2416, 1024)' },
    cold: { text: '“Animals do not have immortal souls, so no.”', note: 'Not wrong as theology, but she bursts into tears; there was a kinder way to be truthful.' },
    wrong: { text: '“Yes, every dog goes to heaven.”', note: 'Comforting, but more than the Church teaches.' },
    hint: 'Be truthful without claiming more than revealed, and remember who is asking (CCC 1024).',
  },
  {
    id: 'confession', asker: 'catechumen', who: 'A catechumen preparing for Easter', asks: 'Why do Catholics confess to a priest instead of just to God?',
    good: { text: '“Because Christ gave His apostles the power to forgive sins in His name (Jn 20:22-23). In the priest, Christ Himself forgives you, and you hear it said aloud.”', note: 'He nods: “I would like to hear that.” (CCC 1461, 1442)' },
    cold: { text: '“Canon 960 makes individual confession the ordinary means of reconciliation.”', note: 'Correct, and no help at all to him.' },
    wrong: { text: '“It’s an old tradition; you could just tell God.”', note: 'It is not just a tradition; it is the sacrament Christ gave (CCC 1440-1442).' },
    hint: 'Root it in Christ’s own words (Jn 20:22-23; CCC 1461).',
  },
  {
    id: 'science', asker: 'skeptic', who: 'A physics student at the university', asks: 'Hasn’t science disproved God?',
    good: { text: '“Science studies how the world works; it cannot say why there is a world at all. Faith and reason come from the same God and cannot truly conflict. Many great scientists were believers; a priest proposed the Big Bang.”', note: 'He is surprised about Lemaître, and stays to talk. (CCC 159; Fides et ratio)' },
    cold: { text: '“Read Fides et ratio, chapter four.”', note: 'A good document, and a dismissal.' },
    wrong: { text: '“Science and faith are about different things, so it doesn’t matter what science finds.”', note: 'Too easy: truth is one, and the Church cares what science finds (CCC 159).' },
    hint: 'Faith and reason cannot contradict; both come from God (CCC 159). Georges Lemaître, a priest, proposed the Big Bang.',
  },
  {
    id: 'women-priests', where: 'a press interview', asker: 'reporter', who: 'A newspaper reporter', asks: 'Will the Church ever ordain women as priests?',
    good: { text: '“The Church has taught definitively that she has no authority to do so (Ordinatio sacerdotalis, 1994), following Christ’s own choice of the Twelve. Women’s gifts are vital to the Church in countless other ways, and I see them every day.”', note: 'Clear, and not defensive; the quote is fair in the paper. (CCC 1577)' },
    cold: { text: '“No. Next question.”', note: 'True, and it reads badly in tomorrow’s paper.' },
    wrong: { text: '“Perhaps someday; things change.”', note: 'Contrary to what the Church has taught definitively (Ordinatio sacerdotalis 4).' },
    hint: 'The teaching is definitive (Ordinatio sacerdotalis, 1994; CCC 1577). Be clear and gracious.',
  },
  {
    id: 'mary', asker: 'catechumen', who: 'A catechumen raised Baptist', asks: 'Do Catholics worship Mary?',
    good: { text: '“No: worship belongs to God alone. We honor Mary as Christ’s mother and ask her prayers, as you might ask a friend to pray for you. Everything she does points to her Son.”', note: '“That’s different from what I was told,” she says. (CCC 971, 2132)' },
    cold: { text: '“We give her hyperdulia, not latria.”', note: 'Precise, and meaningless to her.' },
    wrong: { text: '“A little, but it’s fine.”', note: 'No: adoration is for God alone (CCC 2132).' },
    hint: 'Veneration is not worship; Mary always points to Christ (CCC 971).',
  },
  {
    id: 'see-god', where: 'a school visit', asker: 'child', who: 'A boy at a school visit', asks: 'Why can’t I see God?',
    good: { text: '“Because God is bigger than anything our eyes can hold. But Jesus showed us His face, and one day in heaven we will see God face to face.”', note: 'He thinks about it hard, and smiles. (Jn 14:9; CCC 1023)' },
    cold: { text: '“God is pure spirit and has no body.”', note: 'True, and over his head.' },
    wrong: { text: '“Because He is hiding from us.”', note: 'God does not hide from us; He made Himself known in Christ.' },
    hint: 'Jesus shows us the Father (Jn 14:9); in heaven we will see God (CCC 1023).',
  },
  {
    id: 'mass-home', asker: 'teen', who: 'A high school junior', asks: 'Why do I have to go to Mass if I can pray at home?',
    good: { text: '“Prayer at home is good. But at Mass Jesus gives you Himself in the Eucharist, and we come together as His family. You can’t get that at home.”', note: 'She shrugs, but she is listening. (CCC 2181-2182)' },
    cold: { text: '“Because it is a precept of the Church.”', note: 'True, and the least persuasive answer for her.' },
    wrong: { text: '“If you pray at home, that’s just as good.”', note: 'It is not: the Eucharist is the source and summit (CCC 1324).' },
    hint: 'The Eucharist is what home prayer cannot give (CCC 1324, 2181-2182).',
  },
  {
    id: 'suffering', where: 'a radio call-in', asker: 'skeptic', who: 'A caller on the radio, his voice tight', asks: 'If God is good, why did my son get cancer?',
    good: { text: '“I don’t have an answer that makes it make sense, and I won’t pretend to. I can tell you God did not abandon your son; He entered our suffering on the Cross, and He is with you both now. Can I pray for you?”', note: 'Silence, then: “Yes. Please.” (CCC 309, 272)' },
    cold: { text: '“God permits evil to bring a greater good.”', note: 'True (CCC 312), and not what a grieving father needs first.' },
    wrong: { text: '“Perhaps it is a punishment for something.”', note: 'No. Christ rejected that idea (Jn 9:3).' },
    hint: 'There is no simple answer (CCC 309); begin with presence and the Cross.',
  },
  {
    id: 'consecration', asker: 'catechumen', who: 'A catechumen, an engineer', asks: 'What actually happens to the bread at Mass?',
    good: { text: '“By the power of the Holy Spirit and Christ’s words, the whole substance of the bread becomes His Body: it still looks and tastes like bread, but it is Jesus Himself. We call it transubstantiation.”', note: '“So it isn’t a symbol.” “No.” (CCC 1376)' },
    cold: { text: '“The substance changes; the accidents remain.”', note: 'Correct, and you lost her at “accidents”.' },
    wrong: { text: '“It becomes a symbol of Jesus.”', note: 'No: it is truly, really, and substantially His Body (CCC 1374).' },
    hint: 'The Real Presence: transubstantiation (CCC 1374-1376).',
  },
  {
    id: 'infallible', where: 'a radio call-in', asker: 'reporter', who: 'A radio host', asks: 'Catholics believe the Pope is infallible about everything, right?',
    good: { text: '“No. Only when he solemnly defines a teaching on faith or morals for the whole Church, which is rare. He can be wrong about the weather or a football game like anyone.”', note: 'The host laughs. (CCC 891; Pastor aeternus)' },
    cold: { text: '“Only ex cathedra definitions under the conditions of Pastor aeternus.”', note: 'Correct; the listeners did not follow.' },
    wrong: { text: '“Yes, everything he says is infallible.”', note: 'No: infallibility is narrow (CCC 891).' },
    hint: 'Papal infallibility is limited to solemn definitions of faith and morals (CCC 891).',
  },
  {
    id: 'purgatory', asker: 'catechumen', who: 'A catechumen', asks: 'What is purgatory?',
    good: { text: '“It is God’s mercy finishing what He began: those who die in His friendship but still need purifying are made ready for the joy of heaven. That is why we pray for the dead.”', note: '“So it’s hopeful.” “Very.” (CCC 1030-1032)' },
    cold: { text: '“The temporal punishment due to sin, expiated after death.”', note: 'True, and frightening without the mercy.' },
    wrong: { text: '“A second chance for those who rejected God.”', note: 'No: purgatory is for those who die in God’s friendship (CCC 1030).' },
    hint: 'Purification of those who die in God’s friendship (CCC 1030-1032).',
  },
  {
    id: 'bible', asker: 'skeptic', who: 'A history student', asks: 'Didn’t the Church just invent the Bible?',
    good: { text: '“The Church did not invent the Scriptures; she recognized which books were inspired, guided by the Holy Spirit. The New Testament grew out of the Church’s life and was received by it.”', note: 'He takes notes. (CCC 120, 105)' },
    cold: { text: '“See the Council of Rome, 382, and the Council of Trent.”', note: 'Dates without understanding.' },
    wrong: { text: '“Yes, the bishops chose books they liked.”', note: 'No: the canon was discerned, not invented (CCC 120).' },
    hint: 'The Church discerned the canon of inspired books (CCC 120).',
  },
  {
    id: 'angels', asker: 'child', who: 'A girl at a parish school', asks: 'Do I really have a guardian angel?',
    good: { text: '“Yes! God gives each of us an angel to watch over us and help us to Him. You can talk to your angel any time.”', note: 'She beams. (CCC 328, 336)' },
    cold: { text: '“The existence of angels is a truth of faith.”', note: 'True, and she wanted to hear about hers.' },
    wrong: { text: '“That’s just a nice story.”', note: 'No: angels are real, and the Church teaches each of us has a guardian (CCC 336).' },
    hint: 'Angels exist (CCC 328), and each of us has a guardian (CCC 336).',
  },
  {
    id: 'doubt', asker: 'teen', who: 'A confirmation student', asks: 'Is it bad that I have doubts?',
    good: { text: '“Questions are not a failure of faith; they are part of growing in it. Bring them to God and to people who can help. Saints had them too.”', note: 'Relief on his face. (CCC 2088; Mk 9:24)' },
    cold: { text: '“Involuntary doubt is not sinful; voluntary doubt is.”', note: 'Accurate; he still feels alone with it.' },
    wrong: { text: '“Yes; real Catholics never doubt.”', note: 'Untrue, and it drives questions underground (CCC 2088).' },
    hint: 'Honest questions are not sin; willful doubt is (CCC 2088).',
  },
];

export const ASKER_SETTING: Record<FaithQuestion['asker'], string> = {
  child: 'a parish school', catechumen: 'the catechumens’ evening', teen: 'the Confirmation retreat', skeptic: 'the university’s Newman Center', reporter: 'a press interview',
};
