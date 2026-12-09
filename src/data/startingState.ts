import { defaultInstitutions } from '../engine/institutions';
import { NEW_GAME_CARE } from '../engine/parishCare';
import type { GameState, Parish } from '../types';
import { dn } from '../engine/calendar/dates';
import { startingSacristy } from '../engine/vestmentDesign';
import { DEFAULT_ARMS } from './heraldry';
import { startingClergy } from '../engine/clergy';
import { startingCuria } from '../engine/curia';
import { vacateAll } from '../engine/staffingSetup';
import { emptyCouncils } from '../engine/councils';
import type { NewGameOptions } from '../types';
import { startingSeminary } from '../engine/seminary';
import { newProject } from '../engine/cathedralProject';
import { ORIGINAL_NAMES, SEES, seeById, type SeePreset, type Slot } from './sees';

/** A see's Mass attendance, weighted by families. */
const attendanceOf = (p: SeePreset) => {
  const ps = Object.values(p.parishes);
  return Math.round((ps.reduce((n, x) => n + x.families * x.attendance, 0) / ps.reduce((n, x) => n + x.families, 0)) * 10) / 10;
};
import type { Cleric, SeeState } from '../types';

export const ACTIONS_PER_WEEK = 1;
export { MAX_LOG_ENTRIES } from '../engine/log';

const SLOTS: Slot[] = ['cathedral', 'st-brigid', 'st-joseph', 'ol-guadalupe', 'st-therese'];

/** "Saint Patrick" -> "Saint Patrick"; "the Immaculate Conception" stays as it is. */
const cleanTitle = (t: string) => t.trim().replace(/\s+/g, ' ');

/** The see you are sent to: its parishes, people, finances, patron, and arms; your own names if you gave them. */
export function seeSetup(options: NewGameOptions) {
  const preset = seeById(options.see?.preset);
  const city = options.see?.city?.trim() || preset.city;
  const title = options.see?.proCathedral ? cleanTitle(options.see.proCathedral) : preset.proCathedral;
  const parishes: Parish[] = SLOTS.map((id) => {
    const p = preset.parishes[id];
    return { id, name: id === 'cathedral' ? `Pro-Cathedral of ${title}` : p.name, families: p.families, attendance: p.attendance, condition: p.condition, ...(p.language ? { language: p.language } : {}) };
  });
  const name = `Archdiocese of ${city}`;
  const see: SeeState = {
    preset: preset.id, proCathedral: title, dedication: { ...preset.dedication }, giving: preset.giving, costs: preset.costs,
    attendanceBias: attendanceOf(preset) - attendanceOf(SEES[0]),
    patron: { ...preset.patron },
    ...(options.see?.cardinalSee ? { cardinalSee: options.see.cardinalSee } : {}),
  };
  // The starting clergy's records name the parishes of Port Saint Clare: rename them for this see.
  const short = (id: Slot) => parishes.find((p) => p.id === id)!.name.replace(/ Parish$/, '');
  const map = new Map(ORIGINAL_NAMES.map(([from, slot]) => [from, slot === 'see' ? name : short(slot)]));
  const pattern = new RegExp(ORIGINAL_NAMES.map(([f]) => f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
  const rename = (t: string) => (preset.id === 'port-saint-clare' && city === preset.city ? t : t.replace(pattern, (m) => map.get(m) ?? m));
  return { preset, name, parishes, see, rename };
}

/** A new game begins in the week of January 1, 2026 (Sunday, December 28, 2025, to Saturday, January 3). */
export function createStartingState(seed: number = Date.now(), options: NewGameOptions = {}): GameState {
  const { preset, name, parishes, see, rename } = seeSetup(options);
  const seminary = startingSeminary();
  return {
    version: 2,
    archdioceseName: name,
    see,
    weekStart: dn(2025, 11, 28),
    resources: { faith: preset.faith, treasury: preset.treasury, engagement: preset.engagement },
    parishes,
    actionsUsed: 0,
    lastAppealYear: null,
    lastMission: {},
    lastOutreach: null,
    lastReport: null,
    log: [
      {
        id: 0,
        date: 'Dec 28, 2025',
        text: 'You have been installed as Archbishop. The new year, 2026, begins this week with the Solemnity of Mary, the Holy Mother of God.',
        tone: 'neutral',
      },
    ],
    nextLogId: 1,
    rngSeed: seed >>> 0,
    designs: { colored: {}, linens: {}, insignia: {}, styles: {}, colorOverrides: {}, layout: 2 },
    sacristy: startingSacristy(),
    arms: { ...DEFAULT_ARMS, see: { ...preset.arms } },
    cathedral: newProject(),
    clergy: ((clergy: Cleric[]) => (options.staffing === 'choose' ? vacateAll(clergy) : clergy))(
      startingClergy().map((c: Cleric) => ({ ...c, community: c.community && rename(c.community), history: c.history.map((h) => ({ ...h, text: rename(h.text) })) })),
    ),
    curia: options.curia === 'empty' || options.staffing === 'choose' ? {} : startingCuria(),
    ...(options.staffing === 'choose' ? { staffingSetup: true as const, councils: emptyCouncils(), institutions: defaultInstitutions(true) } : {}),
    abuseOff: options.abuse === false ? true : undefined,
    // New games start Balanced: routine business goes to the Vicar General.
    delegation: { modes: { routine: 'delegate' } },
    // New games hand the week's parish decisions to the curia; you may take any yourself (9b).
    parishCare: NEW_GAME_CARE,
    seminary: { ...seminary, seminarians: seminary.seminarians.map((m) => ({ ...m, from: rename(m.from) })) },
  };
}
