import type { CathedralDesign, CathedralOption, CathedralSlot, CathedralStyle } from './options';

// Music, bells, and the cornerstone. Sources: Sacrosanctum Concilium (SC) 112-121; General Instruction of the
// Roman Missal (GIRM) 393; Sing to the Lord (USCCB, 2007); Book of Blessings (BB), ch. 30 (bells); Order of
// the Dedication of a Church and an Altar (ODCA), ch. 1 (laying a foundation stone) and ch. 2 (dedication).
// rule: LAW (required, or the only permitted form), CUSTOM (traditional, optional), US (United States practice).

export type MusicKey =
  | 'organ'
  | 'organSize'
  | 'organCase'
  | 'dedicationMusic'
  | 'bells'
  | 'bellName'
  | 'cornerstone'
  | 'inscription'
  | 'capsule';

const o = (
  id: string, label: string, cost: number, beauty: number, description: string, rule: 'LAW' | 'CUSTOM' | 'US', suits?: CathedralStyle[], note?: string,
): CathedralOption => ({ id, label, cost, beauty, description, rule, suits, note });

const TRADITIONAL: CathedralStyle[] = ['gothic', 'romanesque', 'renaissance', 'baroque', 'neoclassical', 'mission', 'byzantine'];
const pipes = (d: CathedralDesign) => d.organ === 'pipe' || d.organ === 'restored';

export const MUSIC_SLOTS: Record<MusicKey, CathedralSlot> = {
  organ: {
    key: 'organ',
    label: 'Organ',
    help: 'The pipe organ is to be held in high esteem in the Latin Church, for it adds a wonderful splendor to the Church’s ceremonies (SC 120). Other instruments may be admitted with the bishop’s consent. In the United States, electronic organs are allowed, but a pipe organ is preferred (Sing to the Lord 87-88).',
    options: [
      o('digital', 'A digital organ', 250_000, 4, 'An electronic instrument with speakers in the walls: much cheaper, and it never needs tuning.', 'US', ['modern']),
      o('restored', 'A historic organ, rebuilt', 900_000, 7, 'A fine nineteenth-century pipe organ from a closed church, restored and enlarged by an organ builder.', 'CUSTOM'),
      o('pipe', 'A new pipe organ', 1_000_000, 8, 'A new instrument built for the cathedral. Its size and case are chosen below.', 'CUSTOM'),
    ],
  },
  organSize: {
    key: 'organSize',
    label: 'Size of the new organ',
    help: 'Measured in ranks: one rank is a row of pipes of one tone color. If the choir has two organs (see the floor plan), the chancel organ adds about 40%.',
    showIf: (d) => d.organ === 'pipe',
    options: [
      o('small', '25 ranks', 1_200_000, 6, 'Two keyboards and pedals: enough to lead a congregation of a thousand.', 'CUSTOM'),
      o('medium', '50 ranks', 2_800_000, 8, 'Three keyboards, with the reeds and mixtures for the great feasts.', 'CUSTOM'),
      o('large', '80 ranks', 5_000_000, 9, 'Four keyboards, a thirty-two-foot stop in the pedal, and a solo division.', 'CUSTOM'),
      o('grand', '120 ranks', 9_000_000, 10, 'Five keyboards, an antiphonal organ at the far end of the church, and trumpets mounted horizontally that blaze over the nave.', 'CUSTOM'),
    ],
  },
  organCase: {
    key: 'organCase',
    label: 'Organ case',
    help: 'The case that frames the pipes.',
    showIf: pipes,
    options: [
      o('exposed', 'Pipes without a case', 0, 6, 'The pipes standing in the open, arranged as sculpture.', 'CUSTOM', ['modern', 'neoclassical']),
      o('simple', 'A plain wooden case', 150_000, 7, 'Oak, with the pipes in towers and flats.', 'CUSTOM'),
      o('carved', 'A carved Gothic case', 600_000, 9, 'Carved pinnacles and tracery over the pipe towers.', 'CUSTOM', ['gothic', 'romanesque']),
      o('gilded', 'A gilded case with angels', 900_000, 9, 'A painted and gilded case crowned with trumpeting angels.', 'CUSTOM', ['baroque', 'renaissance', 'mission', 'byzantine']),
    ],
  },
  dedicationMusic: {
    key: 'dedicationMusic',
    label: 'Music for the dedication',
    help: 'Gregorian chant has pride of place in the Roman liturgy; sacred polyphony is by no means excluded (SC 116). The Litany of the Saints is sung at every dedication.',
    options: [
      o('chant', 'Gregorian chant', 0, 7, 'The chants of the Roman Gradual and the Missa de Angelis.', 'CUSTOM'),
      o('polyphony', 'Renaissance polyphony', 60_000, 8, 'A guest choir sings Palestrina’s Missa Papae Marcelli and Victoria’s motets.', 'CUSTOM', TRADITIONAL),
      o('commission', 'A new Mass commissioned', 180_000, 9, 'A composer writes a Mass setting for the dedication, to be sung on its anniversaries after.', 'CUSTOM'),
    ],
  },
  bells: {
    key: 'bells',
    label: 'Bells',
    help: 'Bells call the people to Mass and ring the Angelus, for funerals, and for the death of a pope. They are blessed before they are hung (BB, ch. 30). A ring or a carillon needs a tower.',
    options: [
      o('none', 'No bells', 0, 3, 'No bells: the cathedral is silent over the city.', 'CUSTOM', ['modern']),
      o('one', 'A single bell', 120_000, 5, 'One great bell, rung for Mass and the Angelus.', 'CUSTOM'),
      o('three', 'Three bells', 350_000, 7, 'Three tuned bells, rung together on feasts and alone for a funeral.', 'CUSTOM'),
      o('ring', 'A ring of eight', 1_200_000, 8, 'Eight bells hung for change ringing, rung full circle by a band of ringers, in the English way.', 'CUSTOM', ['gothic', 'romanesque', 'neoclassical']),
      o('carillon', 'A carillon of 49 bells', 4_000_000, 9, 'Forty-nine bells played from a keyboard: hymns over the city on Sunday afternoons.', 'CUSTOM', ['gothic', 'modern', 'neoclassical', 'renaissance']),
    ],
  },
  bellName: {
    key: 'bellName',
    label: 'Name of the great bell',
    help: 'By old custom each bell receives a name at its blessing, often of a saint, and an inscription is cast into it.',
    showIf: (d) => d.bells !== 'none',
    options: [
      o('maria', 'Maria', 0, 7, 'For Our Lady.', 'CUSTOM'),
      o('joseph', 'Joseph', 0, 7, 'For the protector of the Church.', 'CUSTOM'),
      o('michael', 'Michael', 0, 7, 'For the archangel who defends us in battle.', 'CUSTOM'),
      o('clare', 'Clare', 0, 7, 'For the principal patron of the archdiocese.', 'CUSTOM'),
      o('gabriel', 'Gabriel', 0, 7, 'For the angel of the Annunciation: the Angelus bell.', 'CUSTOM'),
    ],
  },
  cornerstone: {
    key: 'cornerstone',
    label: 'Cornerstone',
    help: 'Building begins with the blessing of the site and the laying of the foundation stone, a sign of Christ the cornerstone (ODCA, ch. 1). It is blessed, sprinkled with holy water, and set in place.',
    options: [
      o('plain', 'A granite block', 15_000, 5, 'Polished granite with the year.', 'CUSTOM'),
      o('carved', 'Carved with a cross and your arms', 60_000, 7, 'Limestone carved with a cross and your coat of arms.', 'CUSTOM'),
      o('rome', 'A stone from Rome', 120_000, 9, 'A stone from near the tomb of Saint Peter, blessed by the Pope and sent for the foundations, as Popes have done for great churches.', 'CUSTOM'),
    ],
  },
  inscription: {
    key: 'inscription',
    label: 'Inscription on the stone',
    help: 'The stone may bear the name of the church’s titular, the name of the bishop, and the year (ODCA, ch. 1).',
    options: [
      o('date', 'The title, your name, and the year', 0, 6, 'In English.', 'CUSTOM'),
      o('cornerstone', '“Christ Jesus the cornerstone”', 0, 8, 'IPSO SUMMO ANGULARI LAPIDE CHRISTO IESU (Ephesians 2:20), with the year.', 'CUSTOM'),
      o('nisi', '“Unless the Lord build the house”', 0, 8, 'NISI DOMINUS AEDIFICAVERIT DOMUM (Psalm 127), with the year.', 'CUSTOM'),
    ],
  },
  capsule: {
    key: 'capsule',
    label: 'Time capsule',
    help: 'Sealed in a hollow in the cornerstone.',
    options: [
      o('none', 'None', 0, 5, 'A solid stone.', 'CUSTOM'),
      o('capsule', 'A time capsule', 20_000, 6, 'Letters from every parish, the day’s newspaper, coins of the year, and the record of the laying of the stone.', 'CUSTOM'),
    ],
  },
};

/** The words cut into the cornerstone. */
export function inscriptionText(d: CathedralDesign, title: string, archbishop: string, year: number): string[] {
  const roman = toRoman(year);
  switch (d.inscription) {
    case 'cornerstone':
      return ['IPSO SUMMO ANGULARI', 'LAPIDE CHRISTO IESU', `A.D. ${roman}`];
    case 'nisi':
      return ['NISI DOMINUS', 'AEDIFICAVERIT DOMUM', `A.D. ${roman}`];
    default:
      return [title.toUpperCase(), archbishop.toUpperCase(), String(year)];
  }
}

function toRoman(n: number): string {
  const map: [number, string][] = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let out = '';
  for (const [v, s] of map) while (n >= v) {
    out += s;
    n -= v;
  }
  return out;
}
