// Stage 11: the red hat. The Pope creates cardinals freely (c. 351 §1), by decree published before the College in a
// consistory (§2). A residential archbishop is created a Cardinal Priest and given a titular church in Rome, which he
// helps by counsel and patronage but does not govern (c. 357 §1). The Holy Father is never named; nor is any cardinal
// who holds these titles in life.

export type CardinalSee = 'traditional' | 'sometimes' | 'rarely';

export const CARDINAL_SEES: Record<CardinalSee, { label: string; about: string; base: number }> = {
  traditional: { label: 'Traditionally a cardinal’s see', about: 'Its archbishops have usually been created cardinals; still, it is never certain.', base: 0.42 },
  sometimes: { label: 'Sometimes', about: 'Some of its archbishops have been cardinals; it depends on the man and the moment.', base: 0.16 },
  rarely: { label: 'Rarely', about: 'A red hat here would be a surprise, and a mark of the Holy Father’s own esteem.', base: 0.05 },
};

/** Each preset's own tradition; the new-game dialog may change it. */
export const SEE_TRADITION: Record<string, CardinalSee> = {
  'port-saint-clare': 'sometimes',
  kingsbridge: 'traditional',
  'san-antonio': 'sometimes',
  'new-bremen': 'rarely',
  'mission-bay': 'sometimes',
};

/** Presbyteral titles: real churches of Rome. */
export const TITULAR_CHURCHES: { id: string; name: string; latin: string; about: string }[] = [
  { id: 'trastevere', name: 'Santa Maria in Trastevere', latin: 'S. MARIAE TRANS TIBERIM', about: 'Perhaps the first church in Rome dedicated to Our Lady; its apse glitters with twelfth-century mosaics.' },
  { id: 'lucina', name: 'San Lorenzo in Lucina', latin: 'S. LAVRENTII IN LVCINA', about: 'Built over the house of the Roman matron Lucina; the gridiron of St. Lawrence is kept beneath its altar.' },
  { id: 'sabina', name: 'Santa Sabina all’Aventino', latin: 'S. SABINAE', about: 'A fifth-century basilica on the Aventine, home of the Dominicans, with the oldest carved wooden doors in Rome.' },
  { id: 'prassede', name: 'Santa Prassede', latin: 'S. PRAXEDIS', about: 'Its Chapel of St. Zeno, all gold mosaic, keeps a fragment of the column of the scourging.' },
  { id: 'clemente', name: 'San Clemente', latin: 'S. CLEMENTIS', about: 'A twelfth-century church on a fourth-century one on a Roman house: three layers of the city’s faith.' },
  { id: 'coronati', name: 'Santi Quattro Coronati', latin: 'SS. QVATVOR CORONATORVM', about: 'A fortified basilica on the Caelian, with a cloister kept by Augustinian nuns.' },
  { id: 'cecilia', name: 'Santa Cecilia in Trastevere', latin: 'S. CAECILIAE', about: 'Over the house of the martyr, whose marble image lies beneath the altar as she was found.' },
  { id: 'vincoli', name: 'San Pietro in Vincoli', latin: 'S. PETRI AD VINCVLA', about: 'Keeper of the chains of St. Peter, and of Michelangelo’s Moses.' },
  { id: 'croce', name: 'Santa Croce in Gerusalemme', latin: 'S. CRVCIS IN HIERVSALEM', about: 'Founded by St. Helena to keep the relics of the Passion she brought from Jerusalem.' },
  { id: 'minerva', name: 'Santa Maria sopra Minerva', latin: 'S. MARIAE SVPRA MINERVAM', about: 'Rome’s Gothic church, where St. Catherine of Siena lies beneath the high altar.' },
  { id: 'agnese', name: 'Sant’Agnese fuori le mura', latin: 'S. AGNETIS EXTRA MOENIA', about: 'Over the catacomb of St. Agnes; on her feast the lambs whose wool will make the pallia are blessed here.' },
  { id: 'marcello', name: 'San Marcello al Corso', latin: 'S. MARCELLI', about: 'Its wooden crucifix survived a fire in 1519 and was carried through Rome in the plague of 1522.' },
  { id: 'pudenziana', name: 'Santa Pudenziana', latin: 'S. PVDENTIANAE', about: 'Its apse mosaic of Christ among the apostles is among the oldest in Rome.' },
  { id: 'giovanni-paolo', name: 'Santi Giovanni e Paolo', latin: 'SS. IOANNIS ET PAVLI', about: 'Over the house of two Roman martyrs, on the Caelian hill; its houses can still be walked beneath.' },
  { id: 'crisogono', name: 'San Crisogono', latin: 'S. CHRYSOGONI', about: 'A medieval church in Trastevere over a fifth-century one, kept by the Trinitarians.' },
  { id: 'prisca', name: 'Santa Prisca', latin: 'S. PRISCAE', about: 'On the Aventine, by tradition the house of Aquila and Priscilla, where St. Peter baptized.' },
  { id: 'susanna', name: 'Santa Susanna', latin: 'S. SVSANNAE', about: 'A Roman martyr’s house, with an early Baroque façade by Maderno.' },
  { id: 'anastasia', name: 'Sant’Anastasia al Palatino', latin: 'S. ANASTASIAE', about: 'At the foot of the Palatine, where the Popes once said the second Mass of Christmas.' },
];

export const titularOf = (id?: string) => TITULAR_CHURCHES.find((t) => t.id === id);
