import type { CathedralDesign } from './options';

// What can be added to the cathedral after its dedication, each a project of its own. Some change the design
// (and so every drawing of it); others are new buildings beside it.

export interface Addition {
  id: string;
  label: string;
  description: string;
  /** What it does once built, in a line. */
  effect: string;
  /** For a change to the design: the change, or null when it does not apply to this design. */
  change?: (d: CathedralDesign) => Partial<CathedralDesign> | null;
  /** For a new building: its cost, and what it costs each week to run. */
  cost?: number;
  weekly?: number;
  /** Why it cannot be built now, or null. */
  blocked?: (d: CathedralDesign, built: string[]) => string | null;
}

const NEXT_SIZE: Record<string, string> = { '800': '1500', '1500': '2500', '2500': '4000', '4000': '6000', '6000': '10000' };
const NEXT_ORGAN: Record<string, string> = { small: 'medium', medium: 'large', large: 'grand' };
const NEXT_BELLS: Record<string, string> = { none: 'one', one: 'three', three: 'ring', ring: 'carillon' };

/** The premium on building something into a finished church rather than with it. */
export const RETROFIT = 1.25;

export const ADDITIONS: Addition[] = [
  {
    id: 'chapels',
    label: 'Add side chapels',
    description: 'Open new chapels off the aisles or transepts, each with its altar and its devotion.',
    effect: 'More beauty; room for the Blessed Sacrament and the shrines',
    change: (d) => (d.chapels === 'none' ? { chapels: 'two' } : d.chapels === 'two' ? { chapels: 'four' } : null),
  },
  {
    id: 'chevet',
    label: 'Build a ring of chapels around the apse',
    description: 'Break through the apse wall for an ambulatory and five radiating chapels, as the cathedral builders of France did.',
    effect: 'Much more beauty; pilgrims walk the ambulatory',
    change: (d) => (d.chapels !== 'chevet' && (d.style === 'gothic' || d.style === 'romanesque') && d.plan !== 'centralized' && d.plan !== 'fan' ? { chapels: 'chevet' } : null),
  },
  {
    id: 'campanile',
    label: 'Raise a campanile',
    description: 'A free-standing bell tower beside the cathedral.',
    effect: 'Room for a ring of bells or a carillon; a landmark over the city',
    change: (d) => (d.towers === 'none' ? { towers: 'campanile' } : null),
  },
  {
    id: 'twin',
    label: 'Raise twin towers',
    description: 'Two towers framing the facade, as the first builders hoped.',
    effect: 'A grander facade; room for bells',
    change: (d) => (['none', 'single', 'campanile'].includes(d.towers) && d.style !== 'byzantine' ? { towers: 'twin' } : null),
  },
  {
    id: 'rose',
    label: 'Open a rose window',
    description: 'Cut a great round window into the facade and fill it with tracery and glass.',
    effect: 'More beauty; choose its subject in Windows & chapels',
    change: (d) => (d.rose === 'no' && !['baroque', 'neoclassical', 'modern', 'mission'].includes(d.style) ? { rose: 'yes' } : null),
  },
  {
    id: 'organ',
    label: 'Enlarge the organ',
    description: 'Add ranks and a keyboard, or replace a digital or rebuilt instrument with a new pipe organ.',
    effect: 'More beauty; better music for the liturgy',
    change: (d) => (d.organ !== 'pipe' ? { organ: 'pipe', organSize: 'medium' } : NEXT_ORGAN[d.organSize] ? { organSize: NEXT_ORGAN[d.organSize] } : null),
  },
  {
    id: 'bells',
    label: 'Add bells',
    description: 'Cast and hang more bells: each is blessed and named before it is raised.',
    effect: 'More beauty; the city hears the cathedral',
    change: (d) => {
      const next = NEXT_BELLS[d.bells];
      if (!next) return null;
      return { bells: next };
    },
    blocked: (d) => ((NEXT_BELLS[d.bells] === 'ring' || NEXT_BELLS[d.bells] === 'carillon') && d.towers === 'none' ? 'A ring of bells needs a tower: raise one first.' : null),
  },
  {
    id: 'crypt',
    label: 'Open a crypt church',
    description: 'Excavate beneath the sanctuary for a crypt church with its own altar, where the archbishops of the see lie.',
    effect: 'More beauty; a chapel for weekday Masses and burials of the archbishops',
    change: (d) => (d.crypt !== 'church' ? { crypt: 'church' } : null),
  },
  {
    id: 'cloister',
    label: 'Build a cloister',
    description: 'A garden enclosed by arcaded walks beside the church.',
    effect: 'More beauty; quiet for prayer and processions',
    change: (d) => (d.forecourt !== 'cloister' ? { forecourt: 'cloister' } : null),
  },
  {
    id: 'enlarge',
    label: 'Lengthen the nave',
    description: 'Extend the nave by several bays toward the street, for the crowds at Christmas and Easter and the great diocesan Masses.',
    effect: 'More seats; more visitors',
    change: (d) => (NEXT_SIZE[d.size] ? { size: NEXT_SIZE[d.size] } : null),
  },
  {
    id: 'museum',
    label: 'A museum and treasury',
    description: 'Galleries for the archdiocese’s chalices, vestments, reliquaries, and archives, open to the public.',
    effect: 'About 20% more visitors, and $1.50 more from each; $3,000 a week to staff',
    cost: 9_000_000,
    weekly: 3_000,
  },
  {
    id: 'pilgrim',
    label: 'A pilgrim center',
    description: 'A hall to welcome groups, with a chapel for confessions, rooms for catechesis, and a place to eat.',
    effect: 'With a pilgrim program: about 25% more visitors; Faith up; $2,000 a week',
    cost: 6_000_000,
    weekly: 2_000,
  },
  {
    id: 'choirSchool',
    label: 'A choir school',
    description: 'A day school for the boys’ and girls’ choirs, who sing the cathedral’s daily liturgy, as at Westminster and Washington.',
    effect: 'Faith and Engagement up; more vocations; $8,000 a week',
    cost: 7_000_000,
    weekly: 8_000,
  },
  {
    id: 'mausoleum',
    label: 'A mausoleum for the faithful',
    description:
      'Burial in the church itself is reserved to the Pope, cardinals, and diocesan bishops (c. 1242). A mausoleum beneath the cathedral, apart from the church proper, gives the faithful a place to rest near their mother church, as at Los Angeles.',
    effect: 'Crypts and niches sold bring in about $10,000 a week',
    cost: 12_000_000,
    weekly: -10_000,
  },
];

/** The former archbishops of the see, buried in the old cemetery until a crypt can receive them. */
export const FORMER_ARCHBISHOPS = [
  'Patrick Callan (1868–1891)',
  'Thomas Reilly (1891–1917)',
  'Joseph Morrow (1917–1944)',
  'Francis Xavier Dunne (1944–1969)',
  'Edward Kowalczyk (1969–1994)',
];
