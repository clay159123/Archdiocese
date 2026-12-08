// Traits of the clergy: each shows itself over time. Their effects on parishes come with assignments (5b).

export interface Trait {
  id: string;
  label: string;
  description: string;
  /** Good, bad, or mixed, for how it is shown. */
  tone: 'good' | 'bad' | 'mixed';
}

export const TRAITS: Trait[] = [
  { id: 'builder', label: 'Builder', description: 'Loves a project: roofs mended, halls built, debts paid off.', tone: 'good' },
  { id: 'youth', label: 'Beloved by the young', description: 'Teenagers and young families seek him out; his youth groups fill.', tone: 'good' },
  { id: 'confessor', label: 'A gentle confessor', description: 'People drive across the city to confess to him.', tone: 'good' },
  { id: 'devout', label: 'A man of prayer', description: 'Hours before the Blessed Sacrament; his people notice.', tone: 'good' },
  { id: 'charity', label: 'Friend of the poor', description: 'Knows every family in need by name; the St. Vincent de Paul conference thrives.', tone: 'good' },
  { id: 'scholar', label: 'Scholar', description: 'Reads the Fathers in Greek; better in a classroom or a tribunal than a parish office.', tone: 'mixed' },
  { id: 'traditional', label: 'Drawn to tradition', description: 'Loves chant, Latin, and the old devotions; some parishioners love him for it, some do not.', tone: 'mixed' },
  { id: 'workaholic', label: 'Never rests', description: 'Does everything himself, and is wearing himself out.', tone: 'mixed' },
  { id: 'finances', label: 'Struggles with money', description: 'The parish books are a mystery to him.', tone: 'bad' },
  { id: 'abrasive', label: 'Abrasive', description: 'Means well, but staff and parish councils clash with him.', tone: 'bad' },
  { id: 'lonely', label: 'Lonely', description: 'Lives alone in a large rectory and finds it hard.', tone: 'bad' },
];

export const traitById = (id: string) => TRAITS.find((t) => t.id === id);
