import { SLOTS } from '../data/vestments/options';
import type {
  ClericalOrder,
  LiturgicalColor,
  LiturgicalDay,
  MitreKind,
  Rite,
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

export const RITE_NAMES: Record<Rite, string> = {
  mass: 'Mass',
  vespers: 'Vespers (Evening Prayer)',
  benediction: 'Exposition and Benediction',
  choir: 'Choir dress',
  house: 'Everyday dress',
};

export function vestFor(order: ClericalOrder, day: LiturgicalDay, opts: VestingOptions): Vesting {
  const rite: Rite = opts.rite ?? 'mass';
  // Benediction is always in white (HCWEOM 92).
  const colorOptions: LiturgicalColor[] = rite === 'benediction' ? ['white'] : permittedColors(day);
  const color = opts.color && (opts.anyColor || colorOptions.includes(opts.color)) ? opts.color : colorOptions[0];
  const isBishop = order === 'archbishop';
  const card = isBishop && !!opts.cardinal;
  const prelate = card ? 'Scarlet' : 'Violet';
  const notes: string[] = [];
  const g: VestedGarment[] = [];

  // Permanent deacons are not bound to clerical dress (c. 288); in most US dioceses they wear ordinary
  // clothes, and no cassock, under the alb. Transitional deacons, priests, and bishops are (c. 284).
  const habit = isBishop ? opts.habit : undefined;
  if (!(order === 'deacon' && (opts.deaconKind ?? 'permanent') === 'permanent')) {
    g.push({
      id: 'cassock', rule: 'CUSTOM',
      note: habit
        ? `His order’s habit (${habit.label}) in place of the cassock: religious bishops keep their habit, and vest over it for Mass.`
        : isBishop
        ? card ? 'Black with scarlet piping and buttons, as for a cardinal (Ut sive sollicite, 1969).' : 'Black with amaranth-red piping and buttons, as for a bishop.'
        : order === 'deacon'
          ? 'Black. A transitional deacon is a cleric bound to clerical dress (c. 284); the cassock is customary beneath the alb.'
          : opts.monsignor === 'chaplain'
            ? 'Black with violet piping and buttons, as a Chaplain of His Holiness.'
            : opts.monsignor === 'prelate'
              ? 'Black with red piping and buttons, as a Prelate of Honor.'
              : 'Black. Customary beneath the alb, though not itself a vestment.',
    });
  }
  if (isBishop && rite !== 'benediction') {
    g.push({ id: 'zucchetto', rule: 'LAW', note: rite === 'choir' || rite === 'house' ? `${prelate}${habit ? ', the color of his rank, worn with the habit' : ''}.` : `${prelate}. Worn under the mitre; removed from the Preface until after Communion.` });
  }
  // Everyday dress: what a cleric wears about his work (c. 284).
  if (rite === 'house') {
    if (isBishop) {
      if (!habit) g.push({ id: 'fascia', rule: 'CUSTOM', note: card ? 'Scarlet silk sash with the black cassock piped in scarlet (Ut sive sollicite, 1969).' : 'Violet sash with the black cassock piped in amaranth red (Ut sive sollicite, 1969).' });
      g.push({ id: 'pectoral-cross', rule: 'CUSTOM', note: 'On a chain, worn with everyday dress.' });
      g.push({ id: 'ring', rule: 'CUSTOM', note: 'The episcopal ring, always worn.' });
      if (habit) notes.push(`A religious bishop keeps his habit (${habit.label}); his rank shows in the zucchetto, the pectoral cross, and the ring.`);
    } else if (order === 'deacon' && (opts.deaconKind ?? 'permanent') === 'permanent') {
      notes.push('Permanent deacons are not bound to clerical dress (c. 288): in most US dioceses, ordinary clothes.');
    }
    return { order, occasion: RITE_NAMES.house, color, colorOptions, garments: g, mitre: undefined, notes, ...(card ? { scarlet: 'trim' as const } : {}) };
  }
  // Choir dress: worn by clergy who attend a liturgy without celebrating it, or at the Liturgy of the Hours in choir.
  if (rite === 'choir') {
    const permanentDeacon = order === 'deacon' && (opts.deaconKind ?? 'permanent') === 'permanent';
    if (isBishop && habit?.choir) {
      g.push({ id: 'pectoral-cross', rule: 'LAW', note: card ? 'On a cord of red and gold (Ut sive sollicite, 1969).' : 'On a cord of green and gold (CE 1199).' });
      if (habit.cloak) notes.push('Over the habit, his order’s cloak, open in front, as its members wear it in choir.');
      notes.push(`In choir he wears his habit (${habit.label}) with the zucchetto and pectoral cross, as many religious bishops have done since 1969; the older custom was the habit with a mozzetta and no rochet. The bishop’s choir dress (rochet, mozzetta) may be chosen instead.`);
    } else if (isBishop) {
      g.push({ id: 'fascia', rule: 'CUSTOM', note: card ? 'Scarlet silk sash with fringed ends (Ut sive sollicite, 1969).' : 'Violet silk sash with fringed ends (Ut sive sollicite, 1969; CE 1199).' });
      g.push({ id: 'rochet', rule: 'CUSTOM', note: 'The bishop’s white linen tunic with narrow sleeves, often with lace (CE 1199).' });
      if (opts.cappaMagna) {
        g.push({ id: 'cappa-magna', rule: 'CUSTOM', note: card ? 'Scarlet wool, without ermine (watered silk was given up in 1969), with its hooded cape and long train. Worn only outside Rome, on occasions of special solemnity (Ut sive sollicite, 1969).' : 'Violet wool, without ermine, with its hooded cape and long train. Permitted only within his own diocese, on the most solemn feasts (Ut sive sollicite, 1969).' });
        g.push({ id: 'pectoral-cross', rule: 'LAW', note: card ? 'Over the cappa’s cape, on a cord of red and gold.' : 'Over the cappa’s cape, on a cord of green and gold.' });
        notes.push('The cappa magna replaces the mozzetta. A train-bearer carries the train in procession; in choir it is spread around the seat. The winter cape of ermine was abolished in 1969, so the cape is lined with silk all year.');
      } else {
        g.push({ id: 'mozzetta', rule: 'CUSTOM', note: card ? 'Scarlet cape to the elbows, buttoned in front (Ut sive sollicite, 1969).' : 'Violet cape to the elbows, buttoned in front: worn by a bishop within his own diocese (CE 1199).' });
        g.push({ id: 'pectoral-cross', rule: 'LAW', note: card ? 'Over the mozzetta, on a cord of red and gold (Ut sive sollicite, 1969).' : 'Over the mozzetta, on a cord of green and gold (CE 1199).' });
      }
      g.push({ id: 'biretta', rule: 'CUSTOM', note: card ? 'Scarlet silk, without a tuft: the cardinal’s biretta (Ut sive sollicite, 1969).' : 'Violet, with a violet tuft (CE 1199).' });
      notes.push(card ? 'A cardinal’s choir cassock is scarlet, of wool or the like; scarlet is the color of the cardinal, a readiness to shed his blood for the faith, and is not liturgical red (Ut sive sollicite, 1969).' : 'In choir dress a bishop’s cassock is violet (CE 1199); shown here in black for clarity of drawing.');
    } else if (permanentDeacon) {
      g.push({ id: 'alb', rule: 'CUSTOM', note: 'In most US dioceses a permanent deacon in choir wears the alb rather than cassock and surplice.' });
      g.push({ id: 'cincture', rule: 'CUSTOM', note: 'With the alb.' });
    } else {
      if (order === 'priest' && opts.monsignor) {
        g.push({ id: 'fascia', rule: 'CUSTOM', note: opts.monsignor === 'chaplain' ? 'Violet sash of a Chaplain of His Holiness (Ut sive sollicite, 1969).' : 'Violet sash of a Prelate of Honor (Ut sive sollicite, 1969).' });
      }
      g.push({ id: 'surplice', rule: 'CUSTOM', note: 'White, wide-sleeved, worn over the cassock by clergy in choir.' });
      if (order === 'priest') g.push({ id: 'biretta', rule: 'CUSTOM', note: 'Black, optional. Worn seated and in procession.' });
    }
    return { order, occasion: RITE_NAMES.choir, color, colorOptions, garments: g, mitre: undefined, notes, ...(card ? { scarlet: (habit?.choir ? 'trim' : 'choir') as 'choir' | 'trim' } : {}) };
  }
  if (rite === 'mass' && opts.form === '1962') return vest1962(order, day, opts, color, colorOptions, g, notes);
  g.push({ id: 'amice', rule: 'LAW', note: 'Required when the alb does not cover the collar (GIRM 336).' });
  g.push({ id: 'alb', rule: 'LAW', note: 'Common vestment of all ministers (GIRM 336).' });
  g.push({ id: 'cincture', rule: 'LAW', note: 'Unless the alb is made to fit without one (GIRM 336).' });

  if (rite === 'mass') {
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
  } else {
    if (isBishop) g.push({ id: 'pectoral-cross', rule: 'LAW', note: 'Worn over the alb, visible beneath the open cope.' });
    g.push({
      id: 'stole', color, rule: 'LAW',
      note: order === 'deacon'
        ? 'Deacon’s manner, over the left shoulder. A deacon presiding wears the stole over the alb (GILOTH 255).'
        : 'Worn over the alb, beneath the cope.',
    });
    if (rite === 'vespers' && order === 'deacon') {
      notes.push('A deacon presiding at the Liturgy of the Hours wears the stole over the alb; the cope is for a priest or bishop (GILOTH 255).');
    } else {
      g.push({
        id: 'cope', color, rule: rite === 'benediction' ? 'LAW' : 'CUSTOM',
        note: rite === 'benediction'
          ? 'A white cope is worn to give the blessing with the monstrance (HCWEOM 92).'
          : isBishop
            ? 'The bishop presides at Vespers in the cope, with mitre and crosier (CE 192).'
            : 'A priest presiding at the Liturgy of the Hours may wear a cope over the alb (GILOTH 255).',
      });
    }
    if (rite === 'benediction') {
      g.push({ id: 'humeral-veil', color: 'white', rule: 'LAW', note: 'Put on for the blessing; the monstrance is held through its ends (HCWEOM 92).' });
      if (isBishop) notes.push('The bishop does not wear the mitre or zucchetto before the Blessed Sacrament exposed, and leaves the crosier aside.');
    }
  }

  let mitre: MitreKind | undefined;
  if (isBishop) {
    if (rite === 'mass' && opts.solemn) {
      g.push({ id: 'pallium', rule: 'LAW', note: 'Worn over the chasuble by the Metropolitan Archbishop within his own province at more solemn celebrations (CE 62).' });
    }
    if (rite !== 'benediction') {
      // The solemn-Mass setting is for Mass only; at Vespers the mitre follows the rank of the day.
      mitre = mitreFor(day, color, rite === 'mass' ? opts.solemn : defaultSolemn(day));
      g.push({ id: 'mitre', rule: 'CUSTOM', note: `The ${MITRE_NAMES[mitre]}. CE 60 asks only for one mitre, simple or ornate according to the celebration; this choice follows traditional custom.` });
      g.push({ id: 'crosier', rule: 'LAW', note: 'Carried in procession within his own archdiocese (CE 59).' });
    }
    g.push({ id: 'ring', rule: 'LAW', note: 'Always worn (CE 58).' });
  }

  if (!colorOptions.includes(color)) notes.push(`Shown in ${color} for designing; ${color} is not used on this day.`);
  if (color === 'rose') notes.push('Rose is permitted on Gaudete and Laetare Sundays (GIRM 346f).');
  if (color === 'gold') notes.push('Gold may be used on more solemn days in the dioceses of the United States in place of white, red, or green.');
  if (color === 'black') notes.push('Black is permitted for the dead (GIRM 346e).');
  if (rite === 'mass' && day.id === 'good-friday') notes.push('The priest and deacon wear red vestments as for Mass, though no Mass is celebrated.');
  if (rite === 'mass' && day.id === 'holy-saturday') notes.push('No Mass is celebrated during the day; these are the vestments of the Easter Vigil.');

  return { order, occasion: rite === 'mass' ? occasionFor(day) : RITE_NAMES[rite], color, colorOptions, garments: g, mitre, notes, ...(card ? { scarlet: 'trim' as const } : {}) };
}

/**
 * Mass in the Missal of 1962 (the extraordinary form). Ritus servandus I; Caeremoniale Episcoporum (1886) II, 8;
 * Code of Rubrics (1960). The archbishop's solemn Mass is a Pontifical Mass at the throne; otherwise a Low Mass.
 */
function vest1962(
  order: ClericalOrder, day: LiturgicalDay, opts: VestingOptions,
  color: LiturgicalColor, colorOptions: LiturgicalColor[], g: VestedGarment[], notes: string[],
): Vesting {
  const isBishop = order === 'archbishop';
  const pontifical = isBishop && opts.solemn;
  const dead = color === 'black';
  const style = SLOTS.chasubleCut.options.find((o) => o.id === opts.chasubleStyle)?.label ?? 'Gothic';
  // Buskins and sandals are put on first, over the stockings, before the amice.
  if (pontifical && !dead) {
    g.push({ id: 'buskins', color, rule: 'LAW', note: 'Silk buskins and sandals in the color of the day, put on over the cassock first, while the vesting psalms are said (CE 1886 II, 8).' });
  }
  g.push({ id: 'amice', rule: 'LAW', note: 'Put on first of the linens, laid briefly over the head (Ritus servandus I, 3).' });
  g.push({ id: 'alb', rule: 'LAW', note: 'Ritus servandus I, 3.' });
  g.push({ id: 'cincture', rule: 'LAW', note: 'Ritus servandus I, 3.' });
  if (isBishop) g.push({ id: 'pectoral-cross', rule: 'LAW', hidden: true, note: 'Over the alb, beneath the stole and chasuble.' });
  if (!pontifical) g.push({ id: 'maniple', color, rule: 'LAW', note: 'On the left forearm, put on before the stole (Ritus servandus I, 3).' });
  if (order === 'deacon') {
    g.push({ id: 'stole', color, rule: 'LAW', hidden: true, note: 'Over the left shoulder, tied at the right side.' });
    g.push({ id: 'dalmatic', color, rule: 'LAW', note: 'At a Solemn High Mass; the deacon serves with the celebrant and the subdeacon.' });
    if (color === 'violet' || color === 'black') {
      notes.push('Before 1960 the deacon wore a folded chasuble on penitential days, and the broad stole from the Gospel to the Communion. The Code of Rubrics of 1960 (n. 137), which the Missal of 1962 follows, abolished both, so he wears the dalmatic.');
    }
  } else {
    g.push({
      id: 'stole', color, rule: 'LAW', hidden: true,
      note: isBishop
        ? 'A bishop does not cross the stole: it hangs straight, since he wears the pectoral cross.'
        : 'Crossed over the breast and held by the cincture (Ritus servandus I, 3).',
    });
    if (pontifical) {
      g.push({ id: 'tunicle', color, rule: 'LAW', hidden: true, note: 'Beneath the dalmatic: the bishop holds every order (CE 1886 II, 8).' });
      g.push({ id: 'dalmatic', color, rule: 'LAW', hidden: true, note: 'Beneath the chasuble (CE 1886 II, 8).' });
    }
    g.push({ id: 'chasuble', color, rule: 'LAW', note: `${style} cut. Both the Roman and the fuller Gothic cut are used in the 1962 form.` });
  }
  if (pontifical && !dead) {
    g.push({ id: 'gloves', color, rule: 'LAW', note: 'Put on after the chasuble and worn until the Offertory, when he washes his hands (CE 1886 II, 8).' });
  }

  let mitre: MitreKind | undefined;
  if (pontifical) {
    if (!dead) g.push({ id: 'pallium', rule: 'LAW', note: 'On the days listed in the Pontifical, within his own province, put on over the chasuble at the throne.' });
    mitre = mitreFor(day, color, true);
    g.push({ id: 'mitre', rule: 'LAW', note: `The ${MITRE_NAMES[mitre]}. In the 1962 form the precious and gold mitres are both used, changed at set points of the rite.` });
    g.push({ id: 'crosier', rule: 'LAW', note: 'Carried in procession and held for the Gospel (CE 1886).' });
    g.push({ id: 'ring', rule: 'LAW', note: dead ? 'Always worn.' : 'Put on over the right glove.' });
    g.push({ id: 'maniple', color, rule: 'LAW', note: 'The bishop receives the maniple only at the foot of the altar, at the Indulgentiam after the Confiteor.' });
    if (dead) notes.push('At a Pontifical Requiem the bishop wears no buskins, sandals, or gloves, and no pallium.');
    notes.push('The Pontifical Mass at the throne: the bishop vests in the sanctuary while the psalms of preparation are said. Since 1968 the current form no longer requires buskins, gloves, or the tunicle; in the 1962 form they remain.');
  } else {
    if (isBishop) {
      g.push({ id: 'ring', rule: 'LAW', note: 'Always worn.' });
      notes.push('A Low Mass by a bishop: no mitre or crosier. He vests at the altar, and two chaplains assist him.');
    }
    if (g.some((x) => x.id === 'cassock')) {
      g.push({ id: 'biretta', rule: 'LAW', note: `${isBishop ? (opts.cardinal ? 'Scarlet, without a tuft. ' : 'Violet. ') : ''}Worn going to and from the altar, ${order === 'deacon' ? 'in procession behind the celebrant' : 'with the chalice in his hands'} (Ritus servandus II, 1).` });
    }
  }
  if (!colorOptions.includes(color)) notes.push(`Shown in ${color} for designing; ${color} is not used on this day in the calendar of 1962.`);
  if (color === 'gold') notes.push('In the 1962 form, cloth of gold may stand in for white, red, or green.');
  return { ...(isBishop && opts.cardinal ? { scarlet: 'trim' as const } : {}), order, occasion: pontifical ? 'Pontifical Mass (1962)' : opts.solemn && !isBishop ? 'Solemn High Mass (1962)' : 'Low Mass (1962)', color, colorOptions, garments: g, mitre, notes };
}
