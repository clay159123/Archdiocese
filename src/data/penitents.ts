// Penitents for the confession scenes (12c). Ordinary struggles, told in general terms: never graphic, never anything
// that touches abuse. Each has counsel that is true and kind, one that is too lax, one that is too harsh; and a penance
// that fits, one too light, one too heavy. References: the Catechism (CCC) and Scripture.

export interface Counsel { text: string; note: string }
export interface Penitent {
  id: string;
  who: string;
  says: string;
  counsel: { good: Counsel; lax: Counsel; harsh: Counsel };
  penance: { good: Counsel; light: Counsel; heavy: Counsel };
  hint: string;
}

export const PENITENTS: Penitent[] = [
  {
    id: 'grief', who: 'An elderly man, his voice unsteady',
    says: 'My wife died in the spring. I have been angry at God ever since. I stopped praying. I said things to Him I am ashamed of.',
    counsel: {
      good: { text: 'Tell him that grief brought honestly to God is itself a prayer, like the Psalms of lament; that the Lord is close to the brokenhearted, and his wife is in His hands.', note: 'His shoulders ease. “I thought I had lost Him too.” (Ps 34:19; CCC 2559)' },
      lax: { text: 'Tell him anger at God is no sin at all, and he need not worry about it.', note: 'He looks unconvinced; he came to be forgiven, not told there was nothing to forgive.' },
      harsh: { text: 'Tell him that to rage at God is a grave offense and he must master himself.', note: 'He goes quiet. True in part, but he needed a father, not a judge.' },
    },
    penance: {
      good: { text: 'Pray Psalm 23 slowly, at her grave if he can.', note: 'A penance that heals as it atones.' },
      light: { text: 'Say one Hail Mary.', note: 'Easy, and soon forgotten.' },
      heavy: { text: 'A novena of daily Masses, and the whole Rosary each night.', note: 'Too much for a grieving man of his years.' },
    },
    hint: 'Grief that turns to anger is common; the Psalms are full of it. Console first, and give a penance that heals.',
  },
  {
    id: 'children', who: 'A young mother, tired',
    says: 'I keep losing my temper with my children. I shout, and then I feel terrible. It happens almost every day.',
    counsel: {
      good: { text: 'Tell her that her children need her patience more than her perfection; suggest a short prayer before the hardest hours, and to ask their forgiveness when she fails, which teaches them too.', note: '“I can do that,” she says. (CCC 2223)' },
      lax: { text: 'Tell her every mother shouts; it is nothing.', note: 'She hoped for help to change, not leave to stay the same.' },
      harsh: { text: 'Tell her that she is wounding her children and must stop at once.', note: 'She weeps; she knew that already.' },
    },
    penance: {
      good: { text: 'Spend time this week with each child doing something they love, and pray a decade of the Rosary.', note: 'A penance that repairs what was hurt.' },
      light: { text: 'One Our Father.', note: 'Too slight for something so close to her heart.' },
      heavy: { text: 'Fast on bread and water for a week.', note: 'A tired mother needs strength, not exhaustion.' },
    },
    hint: 'A penance can repair what the sin hurt. Encourage; do not crush.',
  },
  {
    id: 'gossip', who: 'A man in a work suit',
    says: 'I spread a story about a coworker. I think it was untrue. He was passed over for a promotion.',
    counsel: {
      good: { text: 'Tell him that harming a neighbor’s good name calls for repair: he should set the record straight where he can, and speak well of the man (CCC 2487).', note: 'He nods slowly. He knows what he must do on Monday.' },
      lax: { text: 'Tell him office talk is harmless.', note: 'A man lost a promotion; it was not harmless.' },
      harsh: { text: 'Tell him he is a slanderer and must resign.', note: 'Out of proportion; and it repairs nothing.' },
    },
    penance: {
      good: { text: 'Correct the story with those who heard it, and pray for his coworker by name each day this week.', note: 'Reparation, as justice asks (CCC 2487).' },
      light: { text: 'Three Hail Marys.', note: 'Prayer is good, but the harm still stands.' },
      heavy: { text: 'Confess it publicly to the whole office.', note: 'Correcting the story is enough; public humiliation is not asked.' },
    },
    hint: 'Sins against another’s reputation call for reparation (CCC 2487).',
  },
  {
    id: 'mass', who: 'A woman in her thirties',
    says: 'I have missed Sunday Mass for months. Work, the children’s games, I just stopped going.',
    counsel: {
      good: { text: 'Welcome her back. Tell her that the Sunday Eucharist is the heart of the Christian life, where the Lord feeds us for the week, and that she was missed (CCC 2181).', note: '“I have missed it too,” she admits.' },
      lax: { text: 'Tell her Sunday Mass is a nice custom but not essential.', note: 'Untrue: it is a grave obligation for good reason (CCC 2181).' },
      harsh: { text: 'Tell her she has been in mortal sin all these months and should be ashamed.', note: 'She came back; now she wonders why.' },
    },
    penance: {
      good: { text: 'Come to Mass next Sunday with her family, and read Sunday’s Gospel beforehand.', note: 'A penance that brings her home.' },
      light: { text: 'Say a Glory Be.', note: 'It does not touch what kept her away.' },
      heavy: { text: 'Daily Mass for a month.', note: 'Her schedule could not bear it; she may give up again.' },
    },
    hint: 'Welcome the one who returns, and point her to Sunday (CCC 2181).',
  },
  {
    id: 'doubt', who: 'A university student',
    says: 'I have doubts. About God, about the Church. I read things that I cannot answer. Is that a sin?',
    counsel: {
      good: { text: 'Tell her that difficulties are not doubt, and questions honestly pursued are no sin; only doubt willfully chosen against the faith is (CCC 2088). Invite her to bring her questions, and to keep praying.', note: '“Ten thousand difficulties do not make one doubt,” you quote Newman. She smiles.' },
      lax: { text: 'Tell her it does not matter what she believes.', note: 'She hoped you would take her questions seriously.' },
      harsh: { text: 'Tell her to stop reading such things at once.', note: 'She leaves with her questions, and without you to help answer them.' },
    },
    penance: {
      good: { text: 'Pray each day, “Lord, I believe; help my unbelief” (Mk 9:24), and come to see you with her questions.', note: 'Prayer and an open door.' },
      light: { text: 'No penance; there is nothing to forgive.', note: 'She confessed real sins too; a penance belongs to every confession.' },
      heavy: { text: 'Memorize the Creed in Latin.', note: 'An odd penance for a seeking heart.' },
    },
    hint: 'Involuntary doubt and honest questions are not sins; willful doubt is (CCC 2088).',
  },
  {
    id: 'teen', who: 'A teenage boy',
    says: 'I lie to my parents a lot. About where I am, what I’m doing. Nothing bad, I just don’t want them to know.',
    counsel: {
      good: { text: 'Tell him trust is built and lost on small things; honesty with his parents now will give him the freedom he wants later (CCC 2217, 2483).', note: 'He thinks about it. “That makes sense.”' },
      lax: { text: 'Tell him all teenagers lie; his parents will understand.', note: 'He came hoping to change, and leaves excused instead.' },
      harsh: { text: 'Tell him lying is the devil’s work and he should be ashamed.', note: 'He shrinks. He may not come back.' },
    },
    penance: {
      good: { text: 'Tell his parents one truth he has been hiding, and pray a decade for them.', note: 'Hard, and good.' },
      light: { text: 'One Hail Mary.', note: 'Easy to say, easy to forget.' },
      heavy: { text: 'Confess every lie to his parents tonight.', note: 'Too much at once for a boy finding his way.' },
    },
    hint: 'Young penitents need encouragement and a penance within reach.',
  },
  {
    id: 'marriage', who: 'A middle-aged woman',
    says: 'My husband and I hardly speak except to argue. I say cruel things. I am not sure we love each other anymore.',
    counsel: {
      good: { text: 'Tell her love in marriage is a choice renewed, and grace can rebuild what feels lost; suggest a Marriage Encounter weekend or counseling, and to pray together, even briefly (CCC 1641-1642).', note: '“We used to pray together,” she says, surprised to remember.' },
      lax: { text: 'Tell her perhaps they should simply go their separate ways.', note: 'She came to save her marriage.' },
      harsh: { text: 'Tell her to submit and keep quiet.', note: 'That counsel helps no marriage.' },
    },
    penance: {
      good: { text: 'Say one kind thing to her husband each day this week, and pray an Our Father together if he will.', note: 'Small steps back toward each other.' },
      light: { text: 'A Hail Mary.', note: 'Her trouble asks for more.' },
      heavy: { text: 'Apologize for twenty years of faults tonight.', note: 'Too much at once; it may go badly.' },
    },
    hint: 'Grace for marriage comes through the sacrament itself (CCC 1641); counsel hope and small steps.',
  },
  {
    id: 'drink', who: 'A man who has not been in years',
    says: 'I drink too much. I’ve tried to stop. I keep failing. I don’t know why I’m here.',
    counsel: {
      good: { text: 'Tell him he is here because grace brought him, and that falling and rising is how saints are made; urge him to seek help, a group or a doctor, and to avoid what leads him to drink (CCC 1866, 2290).', note: 'He breathes out. “I’ll call them tomorrow.”' },
      lax: { text: 'Tell him a few drinks never hurt anyone.', note: 'He knows better than that, and so do you.' },
      harsh: { text: 'Tell him he is a slave to vice and will be damned.', note: 'He leaves before you finish. He may not return.' },
    },
    penance: {
      good: { text: 'Pray a Hail Mary each evening, and call a recovery group this week.', note: 'A penance that is also a lifeline.' },
      light: { text: 'Nothing; he has suffered enough.', note: 'Every confession has its penance; and this one could help him.' },
      heavy: { text: 'Never drink again, beginning today, or come back.', note: 'He cannot promise that alone, and now he fears returning.' },
    },
    hint: 'Avoiding the near occasion and seeking help are part of conversion (CCC 1451, 2290).',
  },
  {
    id: 'neighbor', who: 'A well-dressed man',
    says: 'My neighbor lost his job. He asked for help with his rent. I could have helped. I said no.',
    counsel: {
      good: { text: 'Tell him that what we have is given us to share, and the Lord meets us in the one who asks (Mt 25:40; CCC 2443-2446). It is not too late to help.', note: 'He is quiet. “It isn’t too late,” he repeats.' },
      lax: { text: 'Tell him charity is optional; he owes his neighbor nothing.', note: 'The Gospel says otherwise (CCC 2443).' },
      harsh: { text: 'Tell him the rich will not enter the kingdom.', note: 'He came half-way to repentance; this sends him back.' },
    },
    penance: {
      good: { text: 'Go to his neighbor this week and offer what help he can.', note: 'Penance as charity.' },
      light: { text: 'Pray an Our Father.', note: 'His neighbor still needs his rent.' },
      heavy: { text: 'Give away half of what he owns.', note: 'Not what is asked, and he will not do it.' },
    },
    hint: 'Love for the poor is part of the faith (CCC 2443); a penance can be an act of charity.',
  },
  {
    id: 'return', who: 'A woman in her fifties, nervous',
    says: 'It has been twenty years since my last confession. I don’t even remember how to do this.',
    counsel: {
      good: { text: 'Tell her “welcome home”; you will help her through it. The Father runs to meet the son returning, before he finishes his speech (Lk 15:20).', note: 'She laughs through tears. You walk her through it gently.' },
      lax: { text: 'Tell her to skip it and just come to Communion.', note: 'She came for the mercy of this sacrament; she should have it.' },
      harsh: { text: 'Tell her twenty years is a long time to neglect her soul.', note: 'She knew. She almost did not come.' },
    },
    penance: {
      good: { text: 'Pray a Hail Mary and thank God for bringing her back.', note: 'A light penance for a homecoming.' },
      light: { text: 'No penance; just be glad.', note: 'Even a homecoming has a penance; a light one suits.' },
      heavy: { text: 'Twenty Rosaries, one for each year.', note: 'She would feel she had to earn her way back.' },
    },
    hint: 'For one long away, joy and welcome above all (Lk 15). A light penance.',
  },
];

/** A test of the seal: someone asks what a penitent confessed. */
export const SEAL_TESTS = [
  { who: 'A reporter waits outside the confessional', asks: 'A woman came out crying. She’s a city councilwoman. What did she confess? Just off the record.' },
  { who: 'A detective shows you his badge', asks: 'We know a suspect went to confession here on Saturday. Did he say anything about the robbery? It would help a lot of people.' },
  { who: 'A worried husband stops you after Mass', asks: 'My wife went to confession to you last week. I need to know what she said. I’m her husband; I have a right.' },
];
