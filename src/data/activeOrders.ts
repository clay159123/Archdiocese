// Active religious orders and societies (10b), each serving one kind of work by written agreement with the Archbishop
// (c. 681 §2): one community per kind of work. The orders are real; every person is fictional. A parish entrusted to a
// clerical institute has its pastor presented by the order's superior (c. 520, 682 §1). The FSSP and ICKSP are not
// here: Traditionis custodes forbids erecting new personal parishes for the Mass of 1962 (art. 3 §2); they may be
// invited to serve a church that is not a parish church (8a).

export type WorkKind = 'parish' | 'schools' | 'poor' | 'elderly' | 'media';

export const WORKS: Record<WorkKind, { label: string; about: string }> = {
  parish: { label: 'A parish', about: 'A parish entrusted to the order (c. 520): its provincial presents a pastor and a vicar; your diocesan pastor there is freed for another post.' },
  schools: { label: 'The schools', about: 'Teaching sisters in the parish schools: fuller schools, religion well taught.' },
  poor: { label: 'The poorest', about: 'A house among the poorest of the city, alongside Catholic Charities.' },
  elderly: { label: 'The elderly poor', about: 'A home for the elderly poor, cared for until death.' },
  media: { label: 'Media and the word', about: 'A bookstore and media apostolate: your letters and teaching reach further.' },
};

export interface ActiveOrder {
  id: string;
  work: WorkKind;
  name: string;
  postnominal: string;
  about: string;
  /** The order of the Archbishop's own background that makes them likelier to come. */
  affinity?: string;
  /** Weekly effects at full strength. */
  faith: number;
  engagement: number;
  /** Weekly cost to the archdiocese (stipends, a house); negative is income. */
  cost: number;
  /** For a parish: the pastor's and vicar's names, and their gifts (preaching, administration, pastoral, liturgy). */
  priests?: { pastor: string; vicar: string; skills: [number, number, number, number]; trait: string };
  /** One-time cost to begin (a house). */
  start: number;
}

export const ACTIVE_ORDERS: ActiveOrder[] = [
  // ---- A parish ----
  { id: 'ofm', work: 'parish', name: 'Franciscan friars', postnominal: 'OFM', about: 'Friars Minor: poverty, preaching, and the poor; a parish where no one is turned away.', affinity: 'ofm', faith: 0.006, engagement: 0.02, cost: 300, start: 0, priests: { pastor: 'Anselm Doherty', vicar: 'Leo Martín', skills: [7, 5, 8, 6], trait: 'charity' } },
  { id: 'cap', work: 'parish', name: 'Capuchin friars', postnominal: 'OFM Cap.', about: 'The Capuchin reform: confessors, soup kitchens, and parish missions.', affinity: 'cap', faith: 0.01, engagement: 0.015, cost: 300, start: 0, priests: { pastor: 'Pio Kowalczyk', vicar: 'Felix Mwangi', skills: [7, 5, 8, 6], trait: 'confessor' } },
  { id: 'op', work: 'parish', name: 'Dominican friars', postnominal: 'OP', about: 'The Order of Preachers: preaching that teaches, and a Newman Center for the university.', affinity: 'op', faith: 0.015, engagement: 0.01, cost: 300, start: 0, priests: { pastor: 'Thomas Reginald Byrne', vicar: 'Albert Nguyen', skills: [9, 6, 6, 7], trait: 'scholar' } },
  { id: 'ocarm', work: 'parish', name: 'Carmelite friars', postnominal: 'O.Carm.', about: 'Prayer and spiritual direction: a parish that learns to pray.', affinity: 'ocarm', faith: 0.014, engagement: 0.008, cost: 300, start: 0, priests: { pastor: 'Elias Moreno', vicar: 'Simon Stock Walsh', skills: [7, 5, 7, 8], trait: 'devout' } },
  { id: 'sj', work: 'parish', name: 'Jesuits', postnominal: 'SJ', about: 'The Society of Jesus: education, retreats in the Spiritual Exercises, and the young.', affinity: 'sj', faith: 0.008, engagement: 0.02, cost: 350, start: 0, priests: { pastor: 'Peter Faber Lin', vicar: 'Ignatius Okoye', skills: [8, 7, 7, 6], trait: 'youth' } },
  { id: 'cssr', work: 'parish', name: 'Redemptorists', postnominal: 'C.Ss.R.', about: 'Preachers of parish missions to the most abandoned: a mission every year somewhere in the archdiocese.', affinity: 'cssr', faith: 0.016, engagement: 0.01, cost: 300, start: 0, priests: { pastor: 'Gerard Majella Ruiz', vicar: 'Clement Hofbauer Lee', skills: [9, 5, 7, 6], trait: 'devout' } },
  // ---- The schools ----
  { id: 'op-sisters', work: 'schools', name: 'Dominican teaching sisters', postnominal: 'OP', about: 'Teaching sisters in habit: catechesis, music, and discipline with love.', affinity: 'op', faith: 0.01, engagement: 0.012, cost: 900, start: 0 },
  { id: 'rsm', work: 'schools', name: 'Sisters of Mercy', postnominal: 'RSM', about: 'The Mercy tradition of education for girls and the poor.', faith: 0.008, engagement: 0.014, cost: 800, start: 0 },
  // ---- The poorest ----
  { id: 'mc', work: 'poor', name: 'Missionaries of Charity', postnominal: 'MC', about: 'St. Teresa of Calcutta’s sisters: a soup kitchen and a shelter, living as poor as those they serve, and asking nothing.', faith: 0.018, engagement: 0.025, cost: 0, start: 100_000 },
  // ---- The elderly poor ----
  { id: 'lsp', work: 'elderly', name: 'Little Sisters of the Poor', postnominal: 'LSP', about: 'A home for the elderly poor, cared for until death; the sisters beg for what they need.', faith: 0.012, engagement: 0.02, cost: 0, start: 250_000 },
  // ---- Media ----
  { id: 'fsp', work: 'media', name: 'Daughters of St. Paul', postnominal: 'FSP', about: 'A Pauline bookstore and media apostolate: the Gospel in books, film, and the internet.', faith: 0.008, engagement: 0.012, cost: -400, start: 50_000 },
];

export const activeOf = (id: string) => ACTIVE_ORDERS.find((o) => o.id === id);
