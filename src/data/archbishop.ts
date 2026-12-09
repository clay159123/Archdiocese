import type { Appearance } from '../types';

// The Archbishop (5g): who he is, his path to the miter, his gifts. Every choice gains something and costs something.
// A bishop must be at least 35, five years a priest, of good reputation, and hold a licentiate or doctorate in
// Scripture, theology, or canon law, or be truly expert in them (c. 378 §1). He offers his resignation at 75 (c. 401 §1).

export type BishopSkill = 'preaching' | 'pastoral' | 'administration' | 'liturgy' | 'governance' | 'diplomacy';

export const BISHOP_SKILLS: { id: BishopSkill; label: string; tip: string }[] = [
  { id: 'preaching', label: 'Preaching', tip: 'Your homilies at the cathedral and on visits: Mass attendance, and the faith of the archdiocese.' },
  { id: 'pastoral', label: 'Pastoral care', tip: 'Care for your priests: their morale, and how illness, burnout, and doubts turn out.' },
  { id: 'administration', label: 'Administration', tip: 'Budgets, buildings, and the chancery: expenses, the building project, the curia.' },
  { id: 'liturgy', label: 'Liturgy', tip: 'The great ceremonies: ordinations, the Chrism Mass, the dedication, Holy Week at the cathedral.' },
  { id: 'governance', label: 'Governance and canon law', tip: 'The tribunal, decrees, and hard cases (laicizations, disputes, appeals) handled rightly and quickly.' },
  { id: 'diplomacy', label: 'Diplomacy', tip: 'Rome, the nuncio, other bishops, the press: petitions answered sooner, your candidates for bishop taken seriously.' },
];

export type Skills6 = Record<BishopSkill, number>;

/** What it costs to raise a skill to this level: cheap to 6, dearer to 8, dear to 10. */
export const stepCost = (to: number) => (to <= 6 ? 1 : to <= 8 ? 2 : 3);
export const SKILL_MIN = 2;
export const SKILL_MAX = 10;

/** Points to spend, by age: an older man brings more experience, and has fewer years before he offers his resignation at 75. */
export const pointsForAge = (age: number) => 8 + Math.floor((age - 40) / 4);
export const AGE_MIN = 40;
export const AGE_MAX = 72;

export interface Background {
  id: string;
  label: string;
  /** Years a bishop before coming here (0 for a priest named straight to the see). */
  yearsBishop: number;
  skills: Skills6;
  languages?: string[];
  gain: string;
  cost: string;
  /** Only for a religious. */
  religiousOnly?: boolean;
  /** Starting effects. */
  start?: { clergyMorale?: number; engagement?: number; faith?: number };
}

const sk = (preaching: number, pastoral: number, administration: number, liturgy: number, governance: number, diplomacy: number): Skills6 => ({ preaching, pastoral, administration, liturgy, governance, diplomacy });

export const BACKGROUNDS: Background[] = [
  { id: 'suffragan', label: 'Bishop of a smaller diocese', yearsBishop: 8, skills: sk(5, 5, 6, 5, 5, 5), gain: 'The usual path: a seasoned bishop, steady in everything.', cost: 'Excellent at nothing in particular. A stranger to your priests.' },
  { id: 'auxiliary', label: 'Auxiliary bishop of a large archdiocese', yearsBishop: 5, skills: sk(6, 6, 4, 6, 4, 4), gain: 'Years of Confirmations and parish visits: a warm pastor and a sure celebrant.', cost: 'Has never run a diocese: weaker in administration and governance.' },
  { id: 'rector', label: 'Rector of a seminary', yearsBishop: 2, skills: sk(6, 6, 5, 6, 4, 3), gain: 'Formed a generation of priests: preaches well, and vocations come more readily.', cost: 'Little practice with money, lawyers, or Rome.', start: { clergyMorale: 2 } },
  { id: 'diplomat', label: 'A diplomat of the Holy See', yearsBishop: 9, skills: sk(4, 3, 5, 5, 6, 8), languages: ['Italian', 'French'], gain: 'Served in nunciatures abroad: Rome listens to him, and he speaks its languages.', cost: 'Has not been a pastor for decades. Your priests think him a stranger: their morale starts lower.', start: { clergyMorale: -5 } },
  { id: 'curia', label: 'An official of the Roman Curia', yearsBishop: 4, skills: sk(4, 4, 6, 5, 8, 6), languages: ['Italian'], gain: 'Years in a dicastery: knows the law and how Rome works.', cost: 'A desk man: plain preaching and little pastoral practice.', start: { clergyMorale: -2 } },
  { id: 'native', label: 'A son of this archdiocese', yearsBishop: 3, skills: sk(5, 7, 5, 5, 4, 3), gain: 'Pastor here, then Vicar General and auxiliary bishop: the priests know him, and the people welcome him home.', cost: 'Old frictions with some priests; little standing in Rome.', start: { clergyMorale: 4, engagement: 2 } },
  { id: 'pastor', label: 'A pastor named straight to the see', yearsBishop: 0, skills: sk(7, 7, 4, 5, 3, 3), gain: 'A beloved parish priest: preaches and shepherds better than anyone. Rare, and the people love it.', cost: 'Never a bishop: weak in governance and diplomacy, and he has much to learn.', start: { engagement: 3 } },
  { id: 'provincial', label: 'Superior of his order or society', yearsBishop: 0, skills: sk(6, 6, 5, 5, 5, 4), religiousOnly: true, gain: 'Governed his brothers for years: a good superior and a good preacher, with his order’s goodwill.', cost: 'Never a bishop, and not one of the diocesan priests.', start: { faith: 1 } },
];

export interface Order {
  id: string;
  name: string;
  postnominal: string;
  /** The color of the habit, for his everyday and choir dress (5g-3). None: the order has no habit. */
  habit?: string;
  habitLabel: string;
  tip: string;
  /** How the habit is girded, whether a scapular hangs over it, and the color of the hood and scapular. */
  belt?: 'cord' | 'leather' | 'cincture';
  scapular?: boolean;
  /** Color of the scapular and hood, if not the habit's own (the Dominicans' white scapular, the Carmelites' brown). */
  scapularColor?: string;
  /** How the hood is worn: on a short cape over the shoulders (Franciscans, Dominicans, Carmelites), or alone. */
  capuce?: 'cape' | 'hood';
  /** A society of apostolic life, not a religious order: no vows, no habit. */
  society?: boolean;
  /** A cloak worn over the habit, open in front: the Dominicans' black cappa, the Carmelites' white cloak. */
  cloak?: { color: string; label: string; when: string; /** Its own hood, over the habit's (the cappa's); else the habit's hood lies over the cloak. */ hood?: boolean };
}

export const ORDERS: Order[] = [
  { id: 'ofm', name: 'Order of Friars Minor (Franciscans)', postnominal: 'OFM', habit: '#5e4630', capuce: 'cape', belt: 'cord', habitLabel: 'brown habit, white cord', tip: 'The friars who staff St. Brigid: his brothers are close at hand, and less likely to be recalled.' },
  { id: 'cap', name: 'Order of Friars Minor Capuchin', postnominal: 'OFM Cap.', habit: '#5a3a22', belt: 'cord', habitLabel: 'brown habit, long hood, beard by custom', tip: 'Known for simplicity and the poor: the people admire it.' },
  { id: 'op', name: 'Order of Preachers (Dominicans)', postnominal: 'OP', habit: '#f2efe6', capuce: 'cape', belt: 'leather', scapular: true, cloak: { color: '#16161a', hood: true, label: 'the black cappa', when: 'Worn over the white habit in choir (traditionally from All Saints to Easter), outdoors, and when preaching.' }, habitLabel: 'white habit, scapular, and hood, with the black cappa', tip: 'An order of preachers and teachers: a gift for preaching and for doctrine.' },
  { id: 'osb', name: 'Order of Saint Benedict (Benedictines)', postnominal: 'OSB', habit: '#1d1b1a', belt: 'leather', scapular: true, habitLabel: 'black habit and scapular', tip: 'Monks of prayer and the liturgy: stability and the Divine Office.' },
  { id: 'ocarm', name: 'Order of Carmelites', postnominal: 'O.Carm.', habit: '#5b4232', capuce: 'cape', belt: 'leather', scapular: true, cloak: { color: '#f2efe6', label: 'the white cloak', when: 'Worn over the brown habit at solemn liturgies and in choir.' }, habitLabel: 'brown habit and scapular, with the white cloak', tip: 'Contemplatives and friends of the Blessed Virgin.' },
  { id: 'sj', name: 'Society of Jesus (Jesuits)', postnominal: 'SJ', habitLabel: 'no habit: the clerical cassock', tip: 'Scholars, teachers, and missionaries; Jesuits dress as diocesan priests do.' },
  { id: 'cssr', name: 'Redemptorists', postnominal: 'C.Ss.R.', habit: '#1d1b1a', belt: 'cincture', habitLabel: 'black habit with a rosary at the belt', tip: 'Preachers of parish missions, friends of the abandoned poor.' },
  // Societies of apostolic life devoted to the 1962 liturgical books (erected under Ecclesia Dei). Their priests are not
  // religious and wear the cassock. None has yet been made a diocesan bishop, as far as is known: a what-if.
  { id: 'fssp', name: 'Priestly Fraternity of Saint Peter', postnominal: 'FSSP', habitLabel: 'no habit: the clerical cassock', society: true, tip: 'A society of priests devoted to the traditional Latin liturgy (founded 1988). Those attached to the old Mass trust you; some others are wary.' },
  { id: 'icksp', name: 'Institute of Christ the King Sovereign Priest', postnominal: 'ICKSP', habitLabel: 'no habit: the cassock (its canons wear blue in choir)', society: true, tip: 'A society of canons devoted to the traditional liturgy and its beauty (founded 1990). Those attached to the old Mass trust you; some others are wary.' },
];

export interface Birthplace {
  id: string;
  label: string;
  languages: string[];
  tip: string;
  start?: { engagement?: number };
}

export const BIRTHPLACES: Birthplace[] = [
  { id: 'here', label: 'Here, in the archdiocese', languages: [], tip: 'A local boy: the people take to him at once.', start: { engagement: 1 } },
  { id: 'boston', label: 'Boston, Massachusetts', languages: [], tip: 'An old Catholic city of parishes and schools.' },
  { id: 'chicago', label: 'Chicago, Illinois (a Polish parish)', languages: ['Polish'], tip: 'Grew up speaking Polish at home: Polish-speaking Catholics are glad of him.' },
  { id: 'sanantonio', label: 'San Antonio, Texas', languages: ['Spanish'], tip: 'Spanish from childhood: a great help with Hispanic parishes.' },
  { id: 'losangeles', label: 'Los Angeles, California', languages: ['Spanish'], tip: 'A city of many peoples: Spanish from his parish school.' },
  { id: 'guadalajara', label: 'Guadalajara, Mexico', languages: ['Spanish'], tip: 'Mexican-born: Spanish is his first language; English came later.' },
  { id: 'manila', label: 'Manila, Philippines', languages: ['Tagalog'], tip: 'Filipino-born: Tagalog, and the devotion of the Philippines.' },
  { id: 'saigon', label: 'Ho Chi Minh City, Vietnam', languages: ['Vietnamese'], tip: 'Came as a boy after his family fled: Vietnamese Catholics are proud of him.' },
  { id: 'krakow', label: 'Kraków, Poland', languages: ['Polish'], tip: 'Polish-born, formed in the Church of St. John Paul II.' },
  { id: 'enugu', label: 'Enugu, Nigeria', languages: ['Igbo'], tip: 'Nigerian-born: Igbo, and a Church full of vocations.' },
  { id: 'dublin', label: 'Dublin, Ireland', languages: [], tip: 'Irish-born, as so many American bishops once were.' },
  { id: 'seoul', label: 'Seoul, South Korea', languages: ['Korean'], tip: 'Korean-born: the Church of the martyrs.' },
];

export interface BishopSeminary {
  id: string;
  label: string;
  bonus?: Partial<Skills6>;
  languages?: string[];
  tip: string;
  religiousOnly?: boolean;
}

export const BISHOP_SEMINARIES: BishopSeminary[] = [
  { id: 'nac', label: 'Pontifical North American College (Rome)', bonus: { diplomacy: 1 }, languages: ['Italian', 'Latin'], tip: 'Theology in Rome: Italian and Latin, and friends who now work in the Curia. +1 diplomacy.' },
  { id: 'mundelein', label: 'Mundelein Seminary (Chicago)', bonus: { pastoral: 1 }, languages: ['Spanish'], tip: 'Strong pastoral formation and Spanish. +1 pastoral care.' },
  { id: 'mount', label: 'Mount St. Mary’s Seminary (Emmitsburg)', bonus: { liturgy: 1 }, tip: 'One of the oldest seminaries in the country, careful with the liturgy. +1 liturgy.' },
  { id: 'kenrick', label: 'Kenrick-Glennon Seminary (St. Louis)', bonus: { administration: 1 }, tip: 'Practical, with formation in parish administration. +1 administration.' },
  { id: 'josephinum', label: 'Pontifical College Josephinum (Columbus)', bonus: { preaching: 1 }, tip: 'Known for preaching. +1 preaching.' },
  { id: 'borromeo', label: 'St. Charles Borromeo Seminary (Philadelphia)', bonus: { governance: 1 }, tip: 'A classic diocesan formation, strong in doctrine and law. +1 governance.' },
  { id: 'order', label: 'His order’s house of studies', bonus: { preaching: 1 }, religiousOnly: true, tip: 'Formed with his brothers in the order’s own tradition. +1 preaching.' },
];

export interface Degree {
  id: string;
  label: string;
  /** Points it costs. */
  cost: number;
  bonus: Partial<Skills6>;
  requires?: string;
  /** A licentiate or doctorate in a sacred science (c. 378 §1). */
  sacred?: boolean;
  tip: string;
}

export const DEGREES: Degree[] = [
  { id: 'STL', label: 'STL: licentiate in sacred theology', cost: 1, bonus: { preaching: 1 }, sacred: true, tip: 'Two years of theology after ordination. +1 preaching.' },
  { id: 'STD', label: 'STD: doctorate in sacred theology', cost: 2, bonus: { preaching: 1, governance: 1 }, requires: 'STL', sacred: true, tip: 'A dissertation and years of teaching. +1 preaching, +1 governance.' },
  { id: 'SSL', label: 'SSL: licentiate in Sacred Scripture', cost: 1, bonus: { preaching: 1 }, sacred: true, tip: 'The Biblicum in Rome: Greek and Hebrew. +1 preaching.' },
  { id: 'JCL', label: 'JCL: licentiate in canon law', cost: 1, bonus: { governance: 1 }, sacred: true, tip: 'The law of the Church. +1 governance.' },
  { id: 'JCD', label: 'JCD: doctorate in canon law', cost: 2, bonus: { governance: 1, diplomacy: 1 }, requires: 'JCL', sacred: true, tip: 'A canonist whom Rome consults. +1 governance, +1 diplomacy.' },
  { id: 'MBA', label: 'MBA, before seminary', cost: 1, bonus: { administration: 1 }, tip: 'A career in business before his vocation. +1 administration.' },
  { id: 'MSW', label: 'Master of social work', cost: 1, bonus: { pastoral: 1 }, tip: 'Years in Catholic Charities. +1 pastoral care.' },
];

export interface BishopTrait {
  id: string;
  label: string;
  gain: string;
  cost: string;
  kind: 'strength' | 'weakness';
}

export const BISHOP_TRAITS: BishopTrait[] = [
  { id: 'shepherd', label: 'A shepherd to his priests', kind: 'strength', gain: 'His priests’ spirits rest higher.', cost: 'He spends his days with them, and the chancery runs a little less tightly (expenses +1%).' },
  { id: 'builder', label: 'A builder', kind: 'strength', gain: 'Churches across the archdiocese are kept up: buildings wear a fifth more slowly.', cost: 'He is tempted to spend on them (expenses +2%).' },
  { id: 'scholar', label: 'A scholar', kind: 'strength', gain: 'The tribunal does better, and Rome reads his letters.', cost: 'His homilies can go over people’s heads: faith a little lower.' },
  { id: 'reformer', label: 'A reformer', kind: 'strength', gain: 'Faith rises as he sets things right.', cost: 'Change stirs resistance: his priests’ spirits rest lower.' },
  { id: 'prayer', label: 'A man of prayer', kind: 'strength', gain: 'Faith in the archdiocese rises steadily.', cost: 'Slow to act in public: engagement a little lower (he does take a week longer over personal matters).' },
  { id: 'poor', label: 'Friend of the poor', kind: 'strength', gain: 'Charities and engagement flourish.', cost: 'He gives freely, and the treasury feels it (expenses +3%).' },
  { id: 'evangelist', label: 'An evangelist', kind: 'strength', gain: 'Parish missions and outreach do 30% more.', cost: 'Less patient with the routine of administration (expenses +1%).' },
  { id: 'abrasive', label: 'Abrasive', kind: 'weakness', gain: 'Gets to the point.', cost: 'Priests and staff clash with him: their morale suffers.' },
  { id: 'money', label: 'Poor with money', kind: 'weakness', gain: 'Never stingy.', cost: 'Expenses run higher.' },
  { id: 'workaholic', label: 'Never rests', kind: 'weakness', gain: 'Gets a great deal done himself (expenses −1%).', cost: 'Drives his priests hard: their spirits dip a little.' },
  { id: 'aloof', label: 'Aloof', kind: 'weakness', gain: 'Calm under pressure.', cost: 'Seems distant: engagement, his priests’ spirits, and the Annual Appeal all a little lower.' },
  { id: 'impatient', label: 'Impatient', kind: 'weakness', gain: 'Decides quickly.', cost: 'Personal matters take the usual course a week sooner if he has not decided.' },
  { id: 'shy', label: 'Shy in public', kind: 'weakness', gain: 'A good listener in private.', cost: 'The press and the crowds are hard for him: engagement, the cathedral’s crowds, and the Annual Appeal all lower.' },
];

export interface Patron {
  id: string;
  name: string;
  /** Feast day in the General Roman Calendar (or the US proper calendar). 0 = January. */
  month: number;
  day: number;
  /** A charge for his arms, from the heraldry list, if fitting. */
  charge?: string;
  tip: string;
}

export const PATRONS: Patron[] = [
  { id: 'joseph', name: 'St. Joseph', month: 2, day: 19, tip: 'Spouse of the Virgin Mary, patron of the universal Church and of a happy death.' },
  { id: 'peter', name: 'St. Peter', month: 5, day: 29, charge: 'key', tip: 'Prince of the Apostles: the keys. His feast is also the day the pallium is given.' },
  { id: 'paul', name: 'St. Paul', month: 5, day: 29, charge: 'book', tip: 'Apostle to the nations: the sword and the book.' },
  { id: 'andrew', name: 'St. Andrew', month: 10, day: 30, tip: 'The first called, brother of Peter.' },
  { id: 'james', name: 'St. James the Greater', month: 6, day: 25, charge: 'escallop', tip: 'Apostle and pilgrim: the scallop shell.' },
  { id: 'john', name: 'St. John the Apostle', month: 11, day: 27, charge: 'book', tip: 'The beloved disciple, the evangelist.' },
  { id: 'matthew', name: 'St. Matthew', month: 8, day: 21, charge: 'book', tip: 'Apostle and evangelist, once a tax collector.' },
  { id: 'michael', name: 'St. Michael the Archangel', month: 8, day: 29, tip: 'Defender in battle.' },
  { id: 'patrick', name: 'St. Patrick', month: 2, day: 17, tip: 'Bishop and apostle of Ireland.' },
  { id: 'augustine', name: 'St. Augustine', month: 7, day: 28, charge: 'heart', tip: 'Bishop of Hippo and Doctor of the Church: the burning heart.' },
  { id: 'ambrose', name: 'St. Ambrose', month: 11, day: 7, tip: 'Bishop of Milan and Doctor of the Church.' },
  { id: 'gregory', name: 'St. Gregory the Great', month: 8, day: 3, tip: 'Pope and Doctor, servant of the servants of God.' },
  { id: 'martin', name: 'St. Martin of Tours', month: 10, day: 11, tip: 'Soldier, monk, and bishop who shared his cloak.' },
  { id: 'benedict', name: 'St. Benedict', month: 6, day: 11, tip: 'Father of Western monks.' },
  { id: 'dominic', name: 'St. Dominic', month: 7, day: 8, charge: 'mullet', tip: 'Founder of the Order of Preachers: the star.' },
  { id: 'francis', name: 'St. Francis of Assisi', month: 9, day: 4, tip: 'The poor man of Assisi.' },
  { id: 'anthony', name: 'St. Anthony of Padua', month: 5, day: 13, charge: 'fleur', tip: 'Franciscan preacher and Doctor: the lily.' },
  { id: 'thomas', name: 'St. Thomas Aquinas', month: 0, day: 28, charge: 'mullet', tip: 'The Angelic Doctor: the sun on his breast.' },
  { id: 'ignatius', name: 'St. Ignatius of Loyola', month: 6, day: 31, tip: 'Founder of the Jesuits.' },
  { id: 'charles', name: 'St. Charles Borromeo', month: 10, day: 4, tip: 'Archbishop of Milan, reformer of seminaries after Trent.' },
  { id: 'francisdesales', name: 'St. Francis de Sales', month: 0, day: 24, charge: 'heart', tip: 'Bishop of Geneva and gentle Doctor.' },
  { id: 'vianney', name: 'St. John Vianney', month: 7, day: 4, tip: 'The Curé of Ars, patron of parish priests.' },
  { id: 'vincent', name: 'St. Vincent de Paul', month: 8, day: 27, tip: 'Apostle of charity to the poor.' },
  { id: 'jp2', name: 'St. John Paul II', month: 9, day: 22, tip: 'Pope of the new evangelization: Totus tuus.' },
  { id: 'thomasmore', name: 'St. Thomas More', month: 5, day: 22, tip: 'Statesman and martyr: the king’s good servant, but God’s first.' },
  { id: 'juandiego', name: 'St. Juan Diego', month: 11, day: 9, charge: 'rose', tip: 'The visionary of Guadalupe: roses in December.' },
  { id: 'damien', name: 'St. Damien of Molokai', month: 4, day: 10, tip: 'Priest to the lepers (US proper calendar).' },
  { id: 'stephen', name: 'St. Stephen', month: 11, day: 26, tip: 'Deacon and first martyr.' },
  { id: 'lawrence', name: 'St. Lawrence', month: 7, day: 10, tip: 'Deacon and martyr, keeper of the Church’s treasures: the poor.' },
  { id: 'pius', name: 'St. Pius X', month: 7, day: 21, tip: 'The pope of frequent Communion and children’s First Communion.' },
];

export interface Motto {
  latin: string;
  english: string;
  source: string;
}

export const MOTTOS: Motto[] = [
  { latin: 'Fiat voluntas tua', english: 'Thy will be done', source: 'Matthew 6:10' },
  { latin: 'Duc in altum', english: 'Put out into the deep', source: 'Luke 5:4' },
  { latin: 'Pasce oves meas', english: 'Feed my sheep', source: 'John 21:17' },
  { latin: 'Ut unum sint', english: 'That they may be one', source: 'John 17:21' },
  { latin: 'Caritas Christi urget nos', english: 'The love of Christ impels us', source: '2 Corinthians 5:14' },
  { latin: 'Veritatem facientes in caritate', english: 'Doing the truth in love', source: 'Ephesians 4:15' },
  { latin: 'Servire Domino in laetitia', english: 'To serve the Lord with gladness', source: 'Psalm 100:2' },
  { latin: 'Dominus illuminatio mea', english: 'The Lord is my light', source: 'Psalm 27:1' },
  { latin: 'Sufficit tibi gratia mea', english: 'My grace is sufficient for you', source: '2 Corinthians 12:9' },
  { latin: 'Gratia Dei sum id quod sum', english: 'By the grace of God I am what I am', source: '1 Corinthians 15:10' },
  { latin: 'In nomine Domini', english: 'In the name of the Lord', source: 'Psalm 118:26' },
  { latin: 'Ecce ego, mitte me', english: 'Here I am, send me', source: 'Isaiah 6:8' },
  { latin: 'Quodcumque dixerit vobis, facite', english: 'Do whatever he tells you', source: 'John 2:5' },
  { latin: 'Spe salvi', english: 'Saved in hope', source: 'Romans 8:24' },
  { latin: 'Deus caritas est', english: 'God is love', source: '1 John 4:8' },
  { latin: 'Ego sum pastor bonus', english: 'I am the good shepherd', source: 'John 10:11' },
  { latin: 'Euntes docete', english: 'Go and teach', source: 'Matthew 28:19' },
  { latin: 'Praedica verbum', english: 'Preach the word', source: '2 Timothy 4:2' },
  { latin: 'Omnia omnibus', english: 'All things to all', source: '1 Corinthians 9:22' },
  { latin: 'Non ministrari sed ministrare', english: 'Not to be served but to serve', source: 'Mark 10:45' },
  { latin: 'Christus in vobis spes gloriae', english: 'Christ in you, the hope of glory', source: 'Colossians 1:27' },
  { latin: 'Mihi vivere Christus est', english: 'For me to live is Christ', source: 'Philippians 1:21' },
  { latin: 'In te, Domine, speravi', english: 'In you, Lord, I have hoped', source: 'Psalm 31:2; the Te Deum' },
  { latin: 'Ad Iesum per Mariam', english: 'To Jesus through Mary', source: 'A Marian devotion (St. Louis de Montfort)' },
  { latin: 'Totus tuus', english: 'Totally yours', source: 'St. Louis de Montfort; St. John Paul II' },
  { latin: 'Ut vitam habeant', english: 'That they may have life', source: 'John 10:10' },
  { latin: 'Pax et bonum', english: 'Peace and all good', source: 'The Franciscan greeting' },
  { latin: 'Veritas', english: 'Truth', source: 'The Dominican motto' },
  { latin: 'Ora et labora', english: 'Pray and work', source: 'The Benedictine tradition' },
  { latin: 'Ad maiorem Dei gloriam', english: 'For the greater glory of God', source: 'The Jesuit motto' },
  { latin: 'Copiosa apud eum redemptio', english: 'With him is plenteous redemption', source: 'Psalm 130:7; the Redemptorist motto' },
  { latin: 'Fortes in fide', english: 'Strong in faith', source: '1 Peter 5:9' },
];

export const DEFAULT_LOOK: Appearance = { skin: 'light', hair: 'gray', hairStyle: 'receding', beard: 'none', glasses: 'none' };
