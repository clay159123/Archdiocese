import { SLOTS } from '../data/vestments/options';
import type {
  ClericalOrder,
  LiturgicalColor,
  LiturgicalDay,
  MitreKind,
  VestedGarment,
  Vesting,
  VestingOptions,
} from '../types';

// What each order wears at the principal liturgy of a given day (Ordinary Form).
// GIRM 335-347; Ceremonial of Bishops 56-62. Shown as in the entrance procession.

/** Colors that may be used on this day: the proper color, any permitted alternates, and gold on solemn days (US). */
export function permittedColors(day: LiturgicalDay): LiturgicalColor[] {
  const colors = [day.color, ...day.altColors];
  const solemn = day.kind === 'SOLEMNITY' || day.kind === 'FEAST' || day.level <= 2;
  if (solemn && ['white', 'red', 'green'].includes(day.color) && day.id !== 'good-friday') colors.push('gold');
  return [...new Set(colors)].filter((c) => c !== 'none');
}

/** Sundays, solemnities, and feasts are celebrated more solemnly by default. */
export function defaultSolemn(day: LiturgicalDay): boolean {
  if (day.id === 'good-friday') return false;
  return day.weekday === 0 || day.level <= 8;
}

export function occasionFor(day: LiturgicalDay): string {
  if (day.id === 'good-friday') return 'Celebration of the Passion of the Lord';
  if (day.id === 'holy-saturday') return 'Easter Vigil in the Holy Night (after nightfall)';
  if (day.id === 'holy-thursday') return 'Evening Mass of the Lord’s Supper';
  return 'Mass';
}

/**
 * Mitre by occasion. CE 60 requires only that one mitre be used, simple or ornate according to the
 * character of the celebration; the pattern below is the traditional custom.
 */
export function mitreFor(day: LiturgicalDay, color: LiturgicalColor, solemn: boolean): MitreKind {
  if (day.id === 'good-friday' || color === 'black') return 'simplex';
  if (color === 'violet' || color === 'rose') return 'auriphrygiata';
  return solemn ? 'pretiosa' : 'auriphrygiata';
}

export const MITRE_NAMES: Record<MitreKind, string> = {
  simplex: 'simple mitre (white, unadorned)',
  auriphrygiata: 'gold-embroidered mitre (auriphrygiata)',
  pretiosa: 'precious mitre (pretiosa)',
};

export function vestFor(order: ClericalOrder, day: LiturgicalDay, opts: VestingOptions): Vesting {
  const colorOptions = permittedColors(day);
  const color = opts.color && (opts.anyColor || colorOptions.includes(opts.color)) ? opts.color : colorOptions[0];
  const isBishop = order === 'archbishop';
  const notes: string[] = [];
  const g: VestedGarment[] = [];

  g.push({
    id: 'cassock', rule: 'CUSTOM',
    note: isBishop
      ? 'Black with amaranth-red piping and buttons, as for a bishop.'
      : 'Black. Customary beneath the alb, though not itself a vestment.',
  });
  if (isBishop) {
    g.push({ id: 'zucchetto', rule: 'LAW', note: 'Violet. Worn under the mitre; removed from the Preface until after Communion.' });
  }
  g.push({ id: 'amice', rule: 'LAW', note: 'Required when the alb does not cover the collar (GIRM 336).' });
  g.push({ id: 'alb', rule: 'LAW', note: 'Common vestment of all ministers (GIRM 336).' });
  g.push({ id: 'cincture', rule: 'LAW', note: 'Unless the alb is made to fit without one (GIRM 336).' });
  if (isBishop) {
    g.push({ id: 'pectoral-cross', rule: 'LAW', hidden: true, note: 'Worn under the chasuble and dalmatic, not over them (CE 61).' });
  }

  if (order === 'deacon') {
    g.push({ id: 'stole', color, rule: 'LAW', hidden: true, note: 'Deacon’s manner: over the left shoulder, fastened at the right side (GIRM 340).' });
    g.push({ id: 'dalmatic', color, rule: 'LAW', note: 'The deacon’s proper vestment; may be omitted out of necessity or lesser solemnity (GIRM 338).' });
  } else {
    g.push({ id: 'stole', color, rule: 'LAW', hidden: true, note: 'Around the neck, hanging down in front, beneath the chasuble (GIRM 340).' });
    if (isBishop && opts.solemn) {
      g.push({ id: 'dalmatic', color, rule: 'CUSTOM', hidden: true, note: 'A bishop may wear a dalmatic under the chasuble at more solemn celebrations (CE 56).' });
    }
    g.push({
      id: 'chasuble', color, rule: 'LAW',
      note: `${SLOTS.chasubleCut.options.find((o) => o.id === opts.chasubleStyle)?.label ?? 'Gothic'} cut; every historical cut is permitted. Proper to the celebrant at Mass (GIRM 337).`,
    });
  }

  let mitre: MitreKind | undefined;
  if (isBishop) {
    if (opts.solemn) {
      g.push({ id: 'pallium', rule: 'LAW', note: 'Worn over the chasuble by the Metropolitan Archbishop within his own province at more solemn celebrations (CE 62).' });
    }
    mitre = mitreFor(day, color, opts.solemn);
    g.push({ id: 'mitre', rule: 'CUSTOM', note: `The ${MITRE_NAMES[mitre]}. CE 60 asks only for one mitre, simple or ornate according to the celebration; this choice follows traditional custom.` });
    g.push({ id: 'crosier', rule: 'LAW', note: 'Carried in procession within his own archdiocese (CE 59).' });
    g.push({ id: 'ring', rule: 'LAW', note: 'Always worn (CE 58).' });
  }

  if (!colorOptions.includes(color)) notes.push(`Shown in ${color} for designing; ${color} is not used on this day.`);
  if (color === 'rose') notes.push('Rose is permitted on Gaudete and Laetare Sundays (GIRM 346f).');
  if (color === 'gold') notes.push('Gold may be used on more solemn days in the dioceses of the United States in place of white, red, or green.');
  if (color === 'black') notes.push('Black is permitted for the dead (GIRM 346e).');
  if (day.id === 'good-friday') notes.push('The priest and deacon wear red vestments as for Mass, though no Mass is celebrated.');
  if (day.id === 'holy-saturday') notes.push('No Mass is celebrated during the day; these are the vestments of the Easter Vigil.');

  return { order, occasion: occasionFor(day), color, colorOptions, garments: g, mitre, notes };
}
