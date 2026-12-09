// Contemplative communities that may be invited to found a house in the archdiocese (10a): one of monks, one of nuns.
// The orders and their rules are real; every house and person is fictional. `affinity`: the order of the Archbishop's
// own background (data/archbishop.ts ORDERS) that makes this family likelier to come.

export type ReligiousKind = 'monks' | 'nuns';
export interface ContemplativeOrder {
  id: string;
  kind: ReligiousKind;
  name: string;
  postnominal: string;
  rule: string;
  about: string;
  /** What they make and sell, through the cathedral shop and their own. */
  goods: string;
  /** Weekly income from their goods at full strength. */
  income: number;
  /** They make altar breads for every parish. */
  hosts?: boolean;
  /** A guesthouse for retreats. */
  retreat: boolean;
  /** They need the countryside: an old city church will not do. */
  rural: boolean;
  /** Governed in the end by an abbot or abbess (blessed by you); otherwise by a prior, prioress, or superior. */
  abbey: boolean;
  head: string;
  /** Keep the liturgical books of 1962. */
  form1962?: boolean;
  affinity?: string;
  /** Prayer's weight in the archdiocese's Faith, relative to others. */
  prayer: number;
}

export const CONTEMPLATIVES: ContemplativeOrder[] = [
  // ---- Monks ----
  { id: 'osb', kind: 'monks', name: 'Benedictine monks', postnominal: 'OSB', rule: 'the Rule of St. Benedict', about: 'Prayer and work: the Divine Office sung through the day, and a guesthouse open to all, received as Christ.', goods: 'honey, bread, and chant recordings', income: 1_200, retreat: true, rural: false, abbey: true, head: 'Abbot', affinity: 'osb', prayer: 1 },
  { id: 'osb-1962', kind: 'monks', name: 'Benedictine monks of the traditional observance', postnominal: 'OSB', rule: 'the Rule of St. Benedict, with the liturgical books of 1962', about: 'The Office and Mass sung in Latin by the books of 1962; farmers and teachers of chant. Young families come from far for their Masses.', goods: 'cheese and chant recordings', income: 1_000, retreat: true, rural: true, abbey: true, head: 'Abbot', form1962: true, affinity: 'osb', prayer: 1 },
  { id: 'ocist', kind: 'monks', name: 'Cistercian monks', postnominal: 'O.Cist.', rule: 'the Rule of St. Benedict, as read at Cîteaux (the Charter of Charity)', about: 'Simplicity and manual labor; the Office in a bare and beautiful church.', goods: 'beer and baked goods', income: 1_300, retreat: true, rural: true, abbey: true, head: 'Abbot', prayer: 1 },
  { id: 'ocso', kind: 'monks', name: 'Trappist monks', postnominal: 'OCSO', rule: 'the Rule of St. Benedict, in the Strict Observance', about: 'Silence, the night Office, and the work of their hands; a few guests in retreat.', goods: 'Trappist ale, cheese, and fruitcake', income: 1_800, retreat: true, rural: true, abbey: true, head: 'Abbot', prayer: 1.2 },
  { id: 'ocart', kind: 'monks', name: 'Carthusian monks', postnominal: 'O.Cart.', rule: 'the Carthusian Statutes', about: 'Hermits in community, each in his own cell; they never preach and rarely receive guests, but their prayer holds up the Church.', goods: 'herbal liqueur', income: 1_500, retreat: false, rural: true, abbey: false, head: 'Prior', prayer: 1.6 },
  // ---- Nuns ----
  { id: 'osb-nuns', kind: 'nuns', name: 'Benedictine nuns', postnominal: 'OSB', rule: 'the Rule of St. Benedict', about: 'The Office sung through the day, and fine needlework for the altar.', goods: 'vestments and altar linens', income: 900, retreat: true, rural: false, abbey: true, head: 'Abbess', affinity: 'osb', prayer: 1 },
  { id: 'osb-nuns-1962', kind: 'nuns', name: 'Benedictine nuns of the traditional observance', postnominal: 'OSB', rule: 'the Rule of St. Benedict, with the liturgical books of 1962', about: 'The Office and Mass in Latin by the books of 1962; their chant is known far beyond the archdiocese.', goods: 'vestments and chant recordings', income: 1_000, retreat: true, rural: true, abbey: true, head: 'Abbess', form1962: true, affinity: 'osb', prayer: 1 },
  { id: 'osc', kind: 'nuns', name: 'Poor Clares', postnominal: 'OSC', rule: 'the Rule of St. Clare', about: 'Franciscan poverty in enclosure, living on alms and the work of their hands.', goods: 'altar breads for every parish', income: 400, hosts: true, retreat: false, rural: false, abbey: true, head: 'Abbess', affinity: 'ofm', prayer: 1.2 },
  { id: 'osc-cap', kind: 'nuns', name: 'Capuchin Poor Clares', postnominal: 'OSC Cap.', rule: 'the Rule of St. Clare, with the Capuchin Constitutions', about: 'The poverty of the Capuchin reform, in enclosure; altar breads and candles.', goods: 'altar breads and candles', income: 500, hosts: true, retreat: false, rural: false, abbey: true, head: 'Abbess', affinity: 'cap', prayer: 1.2 },
  { id: 'op-nuns', kind: 'nuns', name: 'Dominican nuns', postnominal: 'OP', rule: 'the Rule of St. Augustine and the Constitutions of the Order of Preachers', about: 'Contemplatives of the Order of Preachers: their prayer and study hold up the friars who preach.', goods: 'rosaries and prayer cards', income: 600, retreat: false, rural: false, abbey: false, head: 'Prioress', affinity: 'op', prayer: 1.1 },
  { id: 'ocd', kind: 'nuns', name: 'Discalced Carmelite nuns', postnominal: 'OCD', rule: 'the Rule of St. Albert, with the Constitutions of St. Teresa', about: 'St. Teresa’s reform: a small community, silence, two hours of mental prayer a day.', goods: 'altar breads and soap', income: 500, hosts: true, retreat: false, rural: false, abbey: false, head: 'Prioress', affinity: 'ocarm', prayer: 1.3 },
  { id: 'ocarm-nuns', kind: 'nuns', name: 'Carmelite nuns of the Ancient Observance', postnominal: 'O.Carm.', rule: 'the Rule of St. Albert', about: 'The older Carmelite tradition: prayer, and a welcome at the turn for any who come.', goods: 'icons and candles', income: 600, retreat: false, rural: false, abbey: false, head: 'Prioress', affinity: 'ocarm', prayer: 1.2 },
  { id: 'vhm', kind: 'nuns', name: 'Visitation nuns', postnominal: 'VHM', rule: 'the Rule of St. Augustine, with the Constitutions of St. Francis de Sales', about: 'Gentleness and humility, as St. Francis de Sales taught them; devotion to the Sacred Heart.', goods: 'embroidery and baked goods', income: 600, retreat: true, rural: false, abbey: false, head: 'Superior', prayer: 1 },
];

export const contemplativeOf = (id: string) => CONTEMPLATIVES.find((o) => o.id === id);

export type SiteKind = 'church' | 'land' | 'gift';
export const SITES: Record<SiteKind, { label: string; cost: number; about: string }> = {
  church: { label: 'An old church and rectory left by a merger', cost: 50_000, about: 'In the city; ready after repairs. Orders that need the countryside will not take it.' },
  land: { label: 'Rural land, offered by the archdiocese', cost: 300_000, about: 'A farm outside the city: the archdiocese gives the land; the order builds with its own funds and its benefactors.' },
  gift: { label: 'A benefactor’s farm, offered as a gift', cost: 0, about: 'Free, if a benefactor can be found: the faithful must be generous (engagement 55 or more).' },
};

export const FOUNDERS = 5;
