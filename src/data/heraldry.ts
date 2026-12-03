import type { Arms, Division, Tincture } from '../types';

// Ecclesiastical heraldry. An archbishop's achievement: the shield, the archiepiscopal (double-
// barred) cross behind it, and the green galero with ten tassels on each side (Instruction
// Ut sive sollicite, 1969, n. 28-29, which also removed the mitre and crosier from bishops' arms).
// A metropolitan may add the pallium below the shield (a custom since the 2000s). A diocesan
// bishop usually impales his personal arms with the arms of his see: the see's on the viewer's
// left (dexter), his own on the right (sinister).

export const TINCTURES: Record<Tincture, { name: string; css: string; metal: boolean }> = {
  or: { name: 'Or (gold)', css: '#e2b43c', metal: true },
  argent: { name: 'Argent (silver)', css: '#f3f3f1', metal: true },
  gules: { name: 'Gules (red)', css: '#c8102e', metal: false },
  azure: { name: 'Azure (blue)', css: '#1f4e9c', metal: false },
  vert: { name: 'Vert (green)', css: '#2f7d32', metal: false },
  purpure: { name: 'Purpure (purple)', css: '#6a2c8e', metal: false },
  sable: { name: 'Sable (black)', css: '#1c1c1c', metal: false },
};

export const DIVISIONS: Record<Division, string> = {
  plain: 'Plain field',
  'per-pale': 'Per pale (divided down the middle)',
  'per-fess': 'Per fess (divided across)',
  'per-bend': 'Per bend (divided diagonally)',
  quarterly: 'Quarterly',
  chevron: 'A chevron',
  chief: 'A chief (band across the top)',
};

export interface ChargeDef {
  id: string;
  name: string;
  meaning: string;
}

export const CHARGES: ChargeDef[] = [
  { id: 'cross', name: 'Latin cross', meaning: 'Christ crucified.' },
  { id: 'mullet', name: 'Star (mullet)', meaning: 'The Blessed Virgin, Star of the Sea; or guidance.' },
  { id: 'fleur', name: 'Fleur-de-lis', meaning: 'The Blessed Virgin; purity.' },
  { id: 'crescent', name: 'Crescent', meaning: 'The Immaculate Conception (the woman with the moon under her feet, Rev 12:1).' },
  { id: 'heart', name: 'Heart', meaning: 'Love; the Sacred Heart.' },
  { id: 'crown', name: 'Crown', meaning: 'Christ the King; the crown of life.' },
  { id: 'escallop', name: 'Scallop shell', meaning: 'Baptism; pilgrimage; St. James.' },
  { id: 'book', name: 'Open book', meaning: 'The Gospel; teaching.' },
  { id: 'key', name: 'Key', meaning: 'St. Peter; the power of the keys.' },
  { id: 'anchor', name: 'Anchor', meaning: 'Hope (Heb 6:19).' },
  { id: 'tower', name: 'Tower', meaning: 'The Church; the Blessed Virgin, Tower of David.' },
  { id: 'rose', name: 'Rose', meaning: 'The Blessed Virgin, Mystical Rose.' },
];

export const DEFAULT_ARMS: Arms = {
  field: 'azure',
  division: 'chief',
  second: 'argent',
  charge: 'crescent',
  chargeTincture: 'argent',
  count: 1,
  motto: 'Fiat voluntas tua',
};

/** The arms of the Archdiocese of Port Saint Clare: Azure, a monstrance Or (St. Clare's emblem). */
export const SEE_ARMS = { field: 'azure' as Tincture, charge: 'monstrance', tincture: 'or' as Tincture };

/**
 * The rule of tincture: no metal on metal, no color on color. A heraldic convention, not Church law,
 * but well-designed ecclesiastical arms keep it.
 */
export function tinctureProblems(a: Arms): string[] {
  const problems: string[] = [];
  const metal = (t: Tincture) => TINCTURES[t].metal;
  const clash = (x: Tincture, y: Tincture) => metal(x) === metal(y) && x !== y;
  const same = (x: Tincture, y: Tincture) => x === y;
  // The charge sits on the field (or, for a chief, on the field below it).
  if (same(a.chargeTincture, a.field) || clash(a.chargeTincture, a.field)) {
    problems.push(
      `The charge (${TINCTURES[a.chargeTincture].name}) is on a field of ${TINCTURES[a.field].name}: ${
        same(a.chargeTincture, a.field) ? 'it would be invisible' : metal(a.field) ? 'metal on metal' : 'color on color'
      }.`,
    );
  }
  if ((a.division === 'chevron' || a.division === 'chief') && (same(a.second, a.field) || clash(a.second, a.field))) {
    problems.push(`The ${a.division} (${TINCTURES[a.second].name}) on ${TINCTURES[a.field].name}: ${metal(a.field) ? 'metal on metal' : 'color on color'}.`);
  }
  if (a.division !== 'plain' && a.division !== 'chevron' && a.division !== 'chief' && same(a.second, a.field)) {
    problems.push('Both halves of the divided field are the same tincture.');
  }
  return problems;
}
