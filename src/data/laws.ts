// The particular laws of the archdiocese (9e): made by the Archbishop, the sole legislator (c. 391, 466), in a diocesan
// synod or by decree. None may contradict universal law (c. 135 §2). Each law has options; the first is how things
// stand until you legislate. Every change has a cost as well as a gain.

export type LawArea = 'Sacraments' | 'Clergy' | 'Parishes' | 'Liturgy' | 'The Latin Mass' | 'Schools' | 'Evangelization';

/** Weekly effects of an option. Multipliers default to 1, additions to 0. */
export interface LawFx {
  income?: number;
  expenses?: number;
  engagement?: number;
  faith?: number;
  /** Clergy morale, per week. */
  morale?: number;
  /** Mass attendance, added to every parish's target. */
  attendance?: number;
  vocations?: number;
  enrollment?: number;
}

export interface LawOption { id: string; label: string; detail: string; fx: LawFx }

/** How each group of a synod's members tends to receive the change, -1 to +1. */
export interface Leanings { priests: number; religious: number; laity: number }

export interface LawDef {
  id: string;
  area: LawArea;
  title: string;
  /** What the law is about, and its canonical ground. */
  about: string;
  options: LawOption[];
  leanings: Leanings;
}

export const LAWS: LawDef[] = [
  {
    id: 'confirmation', area: 'Sacraments', title: 'The age of Confirmation',
    about: 'The conference allows Confirmation between the age of discretion and about sixteen (c. 891). Some dioceses have restored the ancient order: Confirmation before First Communion, at about seven.',
    options: [
      { id: 'teen', label: 'In the teens, as most US dioceses do', detail: 'A milestone for teenagers.', fx: {} },
      { id: 'restored', label: 'The restored order: Confirmation, then First Communion, at about seven', detail: 'The sacraments of initiation in their ancient order; teenagers lose a reason to stay.', fx: { faith: 0.01, engagement: -0.01 } },
    ],
    leanings: { priests: 0.1, religious: 0.2, laity: -0.3 },
  },
  {
    id: 'marriage-prep', area: 'Sacraments', title: 'Preparation for marriage',
    about: 'The bishop sees that couples are prepared for marriage (c. 1063-1064).',
    options: [
      { id: 'short', label: 'A few months, as each parish arranges', detail: '', fx: {} },
      { id: 'six-months', label: 'Six months, with a course and a mentor couple', detail: 'Stronger marriages; some couples go elsewhere.', fx: { faith: 0.008, engagement: -0.006 } },
    ],
    leanings: { priests: 0.4, religious: 0.4, laity: -0.2 },
  },
  {
    id: 'baptism-prep', area: 'Sacraments', title: 'Preparation for infant Baptism',
    about: 'Parents and godparents are to be instructed in the meaning of the sacrament (c. 851 2°).',
    options: [
      { id: 'none', label: 'A conversation with the priest', detail: '', fx: {} },
      { id: 'classes', label: 'Classes for parents and godparents', detail: 'Better prepared; some families find it a burden.', fx: { faith: 0.006, engagement: -0.004 } },
    ],
    leanings: { priests: 0.2, religious: 0.3, laity: -0.2 },
  },
  {
    id: 'retreat', area: 'Clergy', title: 'Retreat and continuing formation for priests',
    about: 'Clerics are to make spiritual retreats and continue their studies after ordination (c. 276 §2 4°, 279).',
    options: [
      { id: 'none', label: 'As each priest arranges', detail: '', fx: {} },
      { id: 'yearly', label: 'A yearly retreat and study days, paid for', detail: 'Rested, better priests; a cost.', fx: { morale: 0.05, expenses: 600 } },
    ],
    leanings: { priests: 0.6, religious: 0.4, laity: 0.2 },
  },
  {
    id: 'pastor-terms', area: 'Clergy', title: 'Terms for pastors',
    about: 'Pastors have stability (c. 522), but the US conference permits terms of six years, renewable.',
    options: [
      { id: 'open', label: 'Without a set term', detail: '', fx: {} },
      { id: 'six-year', label: 'Six-year terms, renewable', detail: 'Fresh energy in the parishes; pastors feel less secure.', fx: { morale: -0.02, engagement: 0.006 } },
    ],
    leanings: { priests: -0.5, religious: 0, laity: 0.3 },
  },
  {
    id: 'day-off', area: 'Clergy', title: 'A weekly day off',
    about: 'Clerics are entitled to due rest and vacation (c. 283 §2).',
    options: [
      { id: 'none', label: 'As each priest manages', detail: '', fx: {} },
      { id: 'weekly', label: 'A day off every week, kept free', detail: 'Healthier priests; fewer weekday Masses.', fx: { morale: 0.04, attendance: -0.1 } },
    ],
    leanings: { priests: 0.5, religious: 0.1, laity: -0.1 },
  },
  {
    id: 'sunday-masses', area: 'Clergy', title: 'Sunday Masses per priest',
    about: 'A priest may celebrate more than once a day only with the bishop’s permission and for a just cause (c. 905).',
    options: [
      { id: 'open', label: 'As many as the parishes need', detail: '', fx: {} },
      { id: 'three', label: 'No more than three on a Sunday', detail: 'Priests not worn out; fewer Mass times.', fx: { morale: 0.04, attendance: -0.2 } },
    ],
    leanings: { priests: 0.5, religious: 0.1, laity: -0.4 },
  },
  {
    id: 'parish-councils', area: 'Parishes', title: 'Parish pastoral councils',
    about: 'The bishop may make pastoral councils obligatory in every parish, after hearing the Presbyteral Council (c. 536).',
    options: [
      { id: 'optional', label: 'As each pastor judges', detail: '', fx: {} },
      { id: 'required', label: 'Required in every parish', detail: 'The laity heard; pastors have more meetings.', fx: { engagement: 0.03, morale: -0.01 } },
    ],
    leanings: { priests: -0.3, religious: 0.2, laity: 0.6 },
  },
  {
    id: 'missions', area: 'Parishes', title: 'Parish missions',
    about: 'Pastors are to arrange missions and other forms of preaching (c. 770).',
    options: [
      { id: 'as-needed', label: 'When a pastor or you call one', detail: '', fx: {} },
      { id: 'every-three', label: 'Every parish, every three years', detail: 'Faith renewed across the archdiocese; a cost.', fx: { faith: 0.02, expenses: 1_500 } },
    ],
    leanings: { priests: 0.2, religious: 0.5, laity: 0.2 },
  },
  {
    id: 'charities-tithe', area: 'Parishes', title: 'Parishes give to Catholic Charities',
    about: 'The faithful are bound to assist the poor (c. 222 §2).',
    options: [
      { id: 'none', label: 'As each parish gives', detail: '', fx: {} },
      { id: 'one-percent', label: 'One percent of every collection', detail: 'More good done; a little less for the archdiocese.', fx: { income: 0.99, engagement: 0.02 } },
    ],
    leanings: { priests: 0, religious: 0.6, laity: 0.4 },
  },
  {
    id: 'sacred-music', area: 'Liturgy', title: 'Sacred music',
    about: 'Gregorian chant has pride of place, and the bishop regulates sacred music (Sacrosanctum Concilium 116; c. 838).',
    options: [
      { id: 'none', label: 'As each parish chooses', detail: '', fx: {} },
      { id: 'standards', label: 'Standards, and a trained musician in every parish', detail: 'Beauty draws people; a cost.', fx: { faith: 0.01, attendance: 0.1, expenses: 800 } },
    ],
    leanings: { priests: 0.1, religious: 0.3, laity: 0 },
  },
  {
    id: 'adoration', area: 'Liturgy', title: 'Perpetual adoration',
    about: 'The bishop is to promote Eucharistic adoration (c. 942).',
    options: [
      { id: 'none', label: 'As each parish arranges', detail: '', fx: {} },
      { id: 'chapels', label: 'A perpetual adoration chapel in every deanery', detail: 'Prayer, and vocations from it; a small cost.', fx: { faith: 0.015, vocations: 1.15, expenses: 400 } },
    ],
    leanings: { priests: 0.3, religious: 0.6, laity: 0.2 },
  },
  {
    id: 'latin-policy', area: 'The Latin Mass', title: 'A policy for the Mass of 1962',
    about: 'Within Traditionis custodes, which no particular law may loosen (c. 135 §2): how you will usually answer requests. The requests still come to you; this sets what happens if you let one pass.',
    options: [
      { id: 'case', label: 'Case by case', detail: '', fx: {} },
      { id: 'generous', label: 'Generous within the law', detail: 'Its faithful feel welcome; some priests are uneasy.', fx: { engagement: 0.008, morale: -0.005 } },
      { id: 'restrictive', label: 'Restrictive', detail: 'Unity of the rite, as the decree intends; its faithful are grieved.', fx: { engagement: -0.008, morale: 0.005 } },
    ],
    leanings: { priests: 0, religious: 0, laity: 0 },
  },
  {
    id: 'catechists', area: 'Schools', title: 'Certification for religion teachers',
    about: 'The bishop sees that religion teachers are outstanding in true doctrine and teaching skill (c. 804 §2).',
    options: [
      { id: 'none', label: 'As each school requires', detail: '', fx: {} },
      { id: 'required', label: 'Catechetical certification for every religion teacher', detail: 'Better taught; the schools pay for the courses.', fx: { faith: 0.008, expenses: 500 } },
    ],
    leanings: { priests: 0.3, religious: 0.5, laity: 0 },
  },
  {
    id: 'tuition-fund', area: 'Schools', title: 'A tuition-assistance fund',
    about: 'Parents have the right to choose a Catholic education for their children (c. 793, 797).',
    options: [
      { id: 'none', label: 'Each school its own', detail: '', fx: {} },
      { id: 'fund', label: 'A fund from the assessment, for families who cannot pay', detail: 'Fuller schools; a little less for the archdiocese.', fx: { income: 0.985, enrollment: 1.08 } },
    ],
    leanings: { priests: 0.2, religious: 0.4, laity: 0.5 },
  },
  {
    id: 'youth-office', area: 'Evangelization', title: 'An office for youth and young adults',
    about: 'The young are to be formed in the faith (c. 794-795, 1063).',
    options: [
      { id: 'none', label: 'Left to the parishes', detail: '', fx: {} },
      { id: 'office', label: 'An archdiocesan office, with a director', detail: 'The young drawn in, and vocations; a cost.', fx: { engagement: 0.015, vocations: 1.1, expenses: 700 } },
    ],
    leanings: { priests: 0.3, religious: 0.4, laity: 0.5 },
  },
  {
    id: 'stewardship', area: 'Evangelization', title: 'Stewardship',
    about: 'The faithful are bound to provide for the needs of the Church (c. 222 §1).',
    options: [
      { id: 'none', label: 'An appeal now and then', detail: '', fx: {} },
      { id: 'teaching', label: 'Stewardship taught in every parish: time, talent, treasure', detail: 'More given; some feel it is all about money.', fx: { income: 1.03, engagement: -0.005 } },
    ],
    leanings: { priests: 0.1, religious: 0, laity: -0.2 },
  },
];

export const lawDef = (id: string) => LAWS.find((l) => l.id === id);
